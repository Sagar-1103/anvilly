import { AppState } from 'react-native';
import { create } from 'zustand';
import { request, config, isNetworkError, isNotFoundError } from '../lib/api';
import { networkManager } from '../lib/network';
import { offlineQueue, registerQueueHandlers } from '../lib/queue';
import { createSSEClient, type SSEClient } from '../lib/sse';
import {
  CACHE_KEYS,
  invalidateProjectCache,
  mmkv,
} from '../lib/storage';
import type {
  ChatMessage,
  QnAQuestion,
  ToolCallEvent,
  SSEErrorPayload,
} from '../types/chat';

interface ProjectDetails {
  title?: string;
  description?: string;
  template?: string;
  url?: string;
  expoUrl?: string;
  tunnelUrl?: string;
  hasDevServerStarted?: boolean;
}

interface SendPromptOptions {
  provider?: string;
  credentialId?: string;
  model?: string;
  throwOnError?: boolean;
}

interface ChatState {
  currentProjectId: string | null;
  projectDetails: ProjectDetails | null;
  messages: ChatMessage[];
  streamingText: string;
  activeToolCalls: ToolCallEvent[];
  pendingQuestion: QnAQuestion | null;
  isBusy: boolean;
  isLoadingHistory: boolean;
  isReconciling: boolean;
  isStale: boolean;
  lastFetchedAt: number | null;
  wasBusyWhenBackgrounded: boolean;
  error: string | null;
  activeClient: SSEClient | null;

  loadProjectAndHistory: (
    projectId: string,
    options?: { silent?: boolean }
  ) => Promise<void>;
  sendPrompt: (prompt: string, options?: SendPromptOptions) => Promise<void>;
  answerQuestion: (questionId: string, answer: string) => Promise<void>;
  updateLocalProjectDetails: (details: Partial<ProjectDetails>) => void;
  markBackgrounded: () => void;
  handleForegroundResume: (projectId: string) => Promise<void>;
  abortStreaming: () => void;
  clearError: () => void;
  reset: () => void;
}

const STALE_AUTO_REFRESH_MS = 60 * 60 * 1000;

function persistChatState(
  projectId: string,
  details: ProjectDetails | null,
  messages: ChatMessage[]
): number {
  const now = Date.now();
  if (details) {
    mmkv.setObject(CACHE_KEYS.projectDetail(projectId), details);
  }
  mmkv.setObject(CACHE_KEYS.chatHistory(projectId), messages);
  mmkv.setTimestamp(`chat:${projectId}`, now);
  return now;
}

export const useChatStore = create<ChatState>((set, get) => ({
  currentProjectId: null,
  projectDetails: null,
  messages: [],
  streamingText: '',
  activeToolCalls: [],
  pendingQuestion: null,
  isBusy: false,
  isLoadingHistory: false,
  isReconciling: false,
  isStale: false,
  lastFetchedAt: null,
  wasBusyWhenBackgrounded: false,
  error: null,
  activeClient: null,

  loadProjectAndHistory: async (projectId: string, options = {}) => {
    const cachedDetails = mmkv.getObject<ProjectDetails>(
      CACHE_KEYS.projectDetail(projectId)
    );
    const cachedMessages = mmkv.getObject<ChatMessage[]>(
      CACHE_KEYS.chatHistory(projectId)
    );
    const cachedTs = mmkv.getTimestamp(`chat:${projectId}`);
    const hasCached = Array.isArray(cachedMessages);

    if (get().currentProjectId !== projectId) {
      get().abortStreaming();
      set({
        currentProjectId: projectId,
        projectDetails: cachedDetails,
        messages: cachedMessages || [],
        streamingText: '',
        activeToolCalls: [],
        pendingQuestion: null,
        isBusy: false,
        isReconciling: false,
        wasBusyWhenBackgrounded: false,
        isStale: hasCached && !networkManager.getIsOnline(),
        lastFetchedAt: cachedTs,
        error: null,
        isLoadingHistory: !hasCached,
      });
    } else if (!options.silent) {
      set({
        isLoadingHistory: get().messages.length === 0 && !hasCached,
        error: null,
      });
    }

    if (!networkManager.getIsOnline()) {
      if (hasCached || cachedDetails) {
        set({
          projectDetails: get().projectDetails ?? cachedDetails,
          messages:
            get().messages.length > 0 ? get().messages : cachedMessages || [],
          isLoadingHistory: false,
          isReconciling: false,
          isStale: true,
          lastFetchedAt: cachedTs,
          error: null,
        });
      } else {
        set({
          isLoadingHistory: false,
          isReconciling: false,
          error: 'No internet connection',
        });
      }
      return;
    }

    try {
      const { data } = await request<{
        success: boolean;
        data: {
          title?: string;
          description?: string;
          url?: string;
          expoUrl?: string;
          tunnelUrl?: string;
          template?: string;
          userPrompt?: string;
          hasDevServerStarted?: boolean;
          messages?: any[];
        };
      }>({
        endpoint: `/api/projects/${projectId}`,
        baseUrl: config.backendUrl,
        method: 'GET',
      });

      if (get().currentProjectId !== projectId) return;

      if (data && data.data) {
        const payload = data.data;

        // Transform backend client messages into ChatMessage format
        const loadedMessages: ChatMessage[] = (payload.messages || []).map(
          (m, idx) => {
            let parsedArgs = m.arguments;
            let parsedResult = m.result;

            if (!parsedArgs && typeof m.content === 'string' && m.type === 'TOOL_CALL') {
              try {
                const parsedContent = JSON.parse(m.content);
                parsedArgs = parsedContent?.arguments || parsedContent?.args;
                parsedResult = parsedContent?.result ?? parsedResult;
              } catch {}
            }
            if (typeof parsedArgs === 'string') {
              try {
                parsedArgs = JSON.parse(parsedArgs);
              } catch {}
            }

            const normalizedName = String(m.name || '').toLowerCase();
            const isQna = m.type === 'TOOL_CALL' && normalizedName === 'qna_tool';
            const selectedAnswer =
              isQna && typeof parsedResult === 'string' && parsedResult.trim()
                ? parsedResult
                : undefined;

            return {
              id: m.callId || `hist-${idx}-${Date.now()}`,
              role: m.role === 'USER' ? 'USER' : 'AI',
              type: m.type === 'TOOL_CALL' ? 'TOOL_CALL' : 'TEXT',
              content: m.content || '',
              name: m.name,
              arguments: parsedArgs,
              result: parsedResult,
              status: 'complete',
              reasoning_content: m.reasoning_content,
              ...(isQna && parsedArgs?.question
                ? {
                    questionData: {
                      questionId: m.callId || `hist-q-${idx}`,
                      question: parsedArgs.question,
                      options: Array.isArray(parsedArgs.options) ? parsedArgs.options : [],
                      recommended: parsedArgs.recommended,
                      answered: Boolean(selectedAnswer),
                      selectedAnswer,
                    },
                    answered: Boolean(selectedAnswer),
                    selectedAnswer,
                  }
                : {}),
            };
          }
        );

        const nextDetails: ProjectDetails = {
          title: payload.title,
          description: payload.description,
          template: payload.template,
          url: payload.url,
          expoUrl: payload.expoUrl,
          tunnelUrl: payload.tunnelUrl,
          hasDevServerStarted: payload.hasDevServerStarted,
        };
        const fetchedAt = persistChatState(projectId, nextDetails, loadedMessages);

        set({
          projectDetails: nextDetails,
          messages: loadedMessages,
          isLoadingHistory: false,
          isReconciling: false,
          wasBusyWhenBackgrounded: false,
          isStale: false,
          lastFetchedAt: fetchedAt,
          error: null,
        });
      }
    } catch (err: any) {
      if (get().currentProjectId !== projectId) return;

      if (isNotFoundError(err)) {
        invalidateProjectCache(projectId);
        offlineQueue.removeForProject(projectId);
      } else if (isNetworkError(err) && hasCached) {
        set({
          projectDetails: get().projectDetails ?? cachedDetails,
          messages:
            get().messages.length > 0 ? get().messages : cachedMessages || [],
          isLoadingHistory: false,
          isReconciling: false,
          isStale: true,
          lastFetchedAt: cachedTs,
          error: null,
        });
        return;
      }

      set({
        isLoadingHistory: false,
        isReconciling: false,
        error: err.message || 'Failed to load project history',
      });
    }
  },

  sendPrompt: async (prompt: string, options = {}) => {
    const { currentProjectId, isBusy } = get();
    const trimmed = prompt.trim();
    if (!currentProjectId || !trimmed || isBusy) return;

    if (!networkManager.getIsOnline()) {
      offlineQueue.enqueue({
        type: 'send_prompt',
        projectId: currentProjectId,
        prompt: trimmed,
        provider: options.provider,
        credentialId: options.credentialId,
        model: options.model,
      });
      return;
    }

    const projectId = currentProjectId;

    // 1. Optimistic User Bubble
    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'USER',
      type: 'TEXT',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    set((state) => ({
      messages: [...state.messages, userMsg],
      isBusy: true,
      streamingText: '',
      activeToolCalls: [],
      pendingQuestion: null,
      wasBusyWhenBackgrounded: false,
      error: null,
    }));

    // 2. Start SSE Stream
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const finishOk = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      const finishErr = (err: Error) => {
        if (settled) return;
        settled = true;
        if (options.throwOnError) {
          reject(err);
        } else {
          resolve();
        }
      };

      void createSSEClient({
        url: `${config.backendUrl}/api/projects/${projectId}`,
        method: 'POST',
        body: {
          userPrompt: trimmed,
          provider: options.provider,
          credentialId: options.credentialId,
          model: options.model,
        },
        onEvent: (event: string, eventData: any) => {
          if (get().currentProjectId !== projectId) return;

          if (event === 'text') {
            const chunk =
              typeof eventData === 'string'
                ? eventData
                : eventData?.text || JSON.stringify(eventData);
            set((state) => ({
              streamingText: state.streamingText + chunk,
            }));
          } else if (event === 'question') {
            const qData = eventData;
            if (!qData?.questionId) return;

            const answerText = qData.selectedAnswer || qData.answer;
            const isAnswered = Boolean(qData.answered || answerText);
            const questionObj: QnAQuestion = {
              questionId: qData.questionId,
              question: qData.question || 'Action needed:',
              options: Array.isArray(qData.options) ? qData.options : [],
              recommended: qData.recommended,
              answered: isAnswered,
              selectedAnswer: answerText,
            };

            set((state) => {
              const msgId = `q-${qData.questionId}`;
              const existing = state.messages.some((m) => m.id === msgId);
              if (existing) {
                return {
                  messages: state.messages.map((m) =>
                    m.id === msgId
                      ? {
                          ...m,
                          questionData: questionObj,
                          answered: isAnswered,
                          selectedAnswer: answerText,
                        }
                      : m
                  ),
                };
              }

              const qMsg: ChatMessage = {
                id: msgId,
                role: 'AI',
                type: 'TOOL_CALL',
                name: 'qna_tool',
                content: questionObj.question,
                arguments: {
                  question: questionObj.question,
                  options: questionObj.options,
                  recommended: questionObj.recommended,
                },
                questionData: questionObj,
                answered: isAnswered,
                selectedAnswer: answerText,
                status: isAnswered ? 'complete' : 'running',
              };

              return {
                messages: [...state.messages, qMsg],
                pendingQuestion: isAnswered ? state.pendingQuestion : questionObj,
              };
            });
          } else if (event === 'tool_call') {
            const toolName = eventData?.name || 'unknown_tool';
            const toolArgs = eventData?.arguments || {};

            // Q&A is rendered via the dedicated `question` event instead of a generic ToolCallCard
            if (toolName.toLowerCase() === 'qna_tool') {
              return;
            }

            set((state) => {
              const existingIdx = state.activeToolCalls.findIndex(
                (t) => t.name === toolName && t.status === 'running'
              );
              if (existingIdx >= 0) {
                const updated = [...state.activeToolCalls];
                updated[existingIdx] = {
                  ...updated[existingIdx],
                  arguments: toolArgs,
                };
                return { activeToolCalls: updated };
              }
              return {
                activeToolCalls: [
                  ...state.activeToolCalls,
                  {
                    name: toolName,
                    arguments: toolArgs,
                    status: 'running',
                  },
                ],
              };
            });
          } else if (event === 'tool_call_end') {
            const toolName = eventData?.name;
            if (String(toolName || '').toLowerCase() === 'qna_tool') {
              return;
            }
            set((state) => ({
              activeToolCalls: state.activeToolCalls.map((t) =>
                t.name === toolName && t.status === 'running'
                  ? { ...t, status: 'complete' }
                  : t
              ),
            }));
          } else if (event === 'error') {
            const errPayload = eventData as SSEErrorPayload;
            set({
              error:
                errPayload?.markdownMessage ||
                errPayload?.rawMessage ||
                'An error occurred during agent execution.',
            });
          } else if (event === 'done') {
            // Commit in-flight items to permanent messages array
            const { streamingText, activeToolCalls, messages, projectDetails } = get();
            const committed: ChatMessage[] = [...messages];

            // Commit completed tool calls (skip qna_tool, which lives in messages via `question` event)
            for (const t of activeToolCalls) {
              if (String(t.name || '').toLowerCase() === 'qna_tool') continue;
              committed.push({
                id: `tool-${Date.now()}-${Math.random()}`,
                role: 'AI',
                type: 'TOOL_CALL',
                name: t.name,
                arguments: t.arguments,
                status: t.status,
                content: '',
              });
            }

            // Commit assistant text
            if (streamingText.trim()) {
              committed.push({
                id: `ai-${Date.now()}`,
                role: 'AI',
                type: 'TEXT',
                content: streamingText,
                createdAt: new Date().toISOString(),
              });
            }

            const fetchedAt = persistChatState(projectId, projectDetails, committed);

            set({
              messages: committed,
              streamingText: '',
              activeToolCalls: [],
              isBusy: false,
              wasBusyWhenBackgrounded: false,
              isStale: false,
              lastFetchedAt: fetchedAt,
              activeClient: null,
            });
          }
        },
        onError: (err: Error & { status?: number }) => {
          const backgroundDrop =
            AppState.currentState !== 'active' || get().wasBusyWhenBackgrounded;

          // If backgrounded mid-stream, defer cleanly and reconcile on foreground resume
          if (backgroundDrop && !options.throwOnError) {
            set({
              isBusy: false,
              wasBusyWhenBackgrounded: true,
              activeClient: null,
            });
            finishOk();
            return;
          }

          // Roll back unsent optimistic bubble when queued dispatch retries on network/lock error
          const shouldRollbackOptimistic =
            Boolean(options.throwOnError) &&
            !get().streamingText &&
            get().activeToolCalls.length === 0;

          set((state) => ({
            messages: shouldRollbackOptimistic
              ? state.messages.filter((m) => m.id !== userMsg.id)
              : state.messages,
            isBusy: false,
            error: options.throwOnError
              ? state.error
              : err.message || 'Connection lost during streaming',
            activeClient: null,
          }));
          finishErr(err);
        },
        onDone: () => {
          set({
            isBusy: false,
            wasBusyWhenBackgrounded: false,
            activeClient: null,
          });
          finishOk();
        },
      })
        .then((client) => {
          if (get().currentProjectId === projectId) {
            set({ activeClient: client });
          } else {
            client.abort();
            finishOk();
          }
        })
        .catch((err: any) => {
          set((state) => ({
            messages: options.throwOnError
              ? state.messages.filter((m) => m.id !== userMsg.id)
              : state.messages,
            isBusy: false,
            error: options.throwOnError
              ? state.error
              : err.message || 'Failed to start agent stream',
            activeClient: null,
          }));
          finishErr(err instanceof Error ? err : new Error('Failed to start agent stream'));
        });
    });
  },

  answerQuestion: async (questionId: string, answer: string) => {
    try {
      await request({
        endpoint: '/api/projects/answer',
        baseUrl: config.backendUrl,
        method: 'POST',
        body: JSON.stringify({ questionId, answer }),
      });

      set((state) => {
        const updatedMessages = state.messages.map((m) =>
          m.id === `q-${questionId}` || m.questionData?.questionId === questionId
            ? {
                ...m,
                result: answer,
                answered: true,
                selectedAnswer: answer,
                status: 'complete' as const,
                questionData: m.questionData
                  ? { ...m.questionData, answered: true, selectedAnswer: answer }
                  : undefined,
              }
            : m
        );
        if (state.currentProjectId) {
          persistChatState(
            state.currentProjectId,
            state.projectDetails,
            updatedMessages
          );
        }
        return {
          messages: updatedMessages,
          pendingQuestion:
            state.pendingQuestion?.questionId === questionId
              ? null
              : state.pendingQuestion,
        };
      });
    } catch (err: any) {
      set({
        error: err.message || 'Failed to send answer',
      });
    }
  },

  updateLocalProjectDetails: (details) => {
    set((state) => {
      const next = state.projectDetails
        ? { ...state.projectDetails, ...details }
        : { ...details };
      if (state.currentProjectId) {
        mmkv.setObject(CACHE_KEYS.projectDetail(state.currentProjectId), next);
      }
      return { projectDetails: next };
    });
  },

  markBackgrounded: () => {
    if (get().isBusy) {
      set({ wasBusyWhenBackgrounded: true });
    }
  },

  handleForegroundResume: async (projectId: string) => {
    const state = get();
    if (state.currentProjectId !== projectId) return;

    const isAged =
      state.lastFetchedAt !== null &&
      Date.now() - state.lastFetchedAt > STALE_AUTO_REFRESH_MS;

    if (state.wasBusyWhenBackgrounded || state.isStale || isAged) {
      if (state.wasBusyWhenBackgrounded) {
        set({ isReconciling: true });
      }
      await get().loadProjectAndHistory(projectId, { silent: true });
    }
  },

  abortStreaming: () => {
    const { activeClient } = get();
    if (activeClient) {
      activeClient.abort();
      set({ activeClient: null, isBusy: false });
    }
  },

  clearError: () => set({ error: null }),

  reset: () => {
    get().abortStreaming();
    set({
      currentProjectId: null,
      projectDetails: null,
      messages: [],
      streamingText: '',
      activeToolCalls: [],
      pendingQuestion: null,
      isBusy: false,
      isLoadingHistory: false,
      isReconciling: false,
      isStale: false,
      lastFetchedAt: null,
      wasBusyWhenBackgrounded: false,
      error: null,
      activeClient: null,
    });
  },
}));

registerQueueHandlers({
  dispatchIfActive: async (action) => {
    const state = useChatStore.getState();
    if (state.currentProjectId !== action.projectId || state.isBusy) {
      return false;
    }

    await state.sendPrompt(action.prompt, {
      provider: action.provider,
      credentialId: action.credentialId,
      model: action.model,
      throwOnError: true,
    });
    return true;
  },
  onSettled: (projectId) => {
    const state = useChatStore.getState();
    if (state.currentProjectId === projectId && !state.isBusy) {
      void state.loadProjectAndHistory(projectId, { silent: true });
    }
  },
});
