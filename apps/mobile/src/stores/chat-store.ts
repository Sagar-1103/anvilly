import { AppState } from 'react-native';
import { create } from 'zustand';
import { request, config, isNetworkError, isNotFoundError } from '../lib/api';
import { networkManager } from '../lib/network';
import {
  offlineQueue,
  registerQueueHandlers,
  useOfflineQueueStore,
} from '../lib/queue';
import { createSSEClient, type SSEClient } from '../lib/sse';
import {
  CACHE_KEYS,
  invalidateProjectCache,
  mmkv,
} from '../lib/storage';
import { useProjectStore } from './project-store';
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

export interface SendPromptOptions {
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
  pendingInitialRuns: Record<string, SendPromptOptions>;
  autoStartedProjects: Record<string, boolean>;
  previewRefreshTick: number;
  isBusy: boolean;
  isLoadingHistory: boolean;
  isReconciling: boolean;
  isStale: boolean;
  lastFetchedAt: number | null;
  wasBusyWhenBackgrounded: boolean;
  error: string | null;
  activeClient: SSEClient | null;
  activeAbortController: AbortController | null;

  setPendingInitialRun: (projectId: string, options: SendPromptOptions) => void;
  loadProjectAndHistory: (
    projectId: string,
    options?: { silent?: boolean }
  ) => Promise<void>;
  sendPrompt: (prompt: string, options?: SendPromptOptions) => Promise<void>;
  answerQuestion: (questionId: string, answer: string) => Promise<void>;
  updateLocalProjectDetails: (details: Partial<ProjectDetails>) => void;
  markBackgrounded: () => void;
  handleForegroundResume: (projectId: string) => Promise<void>;
  abortStreaming: (options?: { cancelBackend?: boolean }) => void;
  clearError: () => void;
  reset: () => void;
}

const STALE_AUTO_REFRESH_MS = 60 * 60 * 1000;
const RECONCILE_POLL_MS = 3500;
const MAX_RECONCILE_ATTEMPTS = 18;

let reconcileTimer: ReturnType<typeof setTimeout> | null = null;
let reconcileAttempt = 0;

function stopReconcileTimer(): void {
  if (reconcileTimer) {
    clearTimeout(reconcileTimer);
    reconcileTimer = null;
  }
  reconcileAttempt = 0;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isQnaToolName(name?: string): boolean {
  return String(name || '').toLowerCase().replace(/_/g, '') === 'qnatool';
}

function appendToolsToMessages(
  messages: ChatMessage[],
  toolCalls: ToolCallEvent[]
): ChatMessage[] {
  const nonQna = toolCalls.filter((t) => !isQnaToolName(t.name));
  if (nonQna.length === 0) return messages;

  return [
    ...messages,
    ...nonQna.map((t) => ({
      id: makeId('tool'),
      role: 'AI' as const,
      type: 'TOOL_CALL' as const,
      name: t.name,
      arguments: t.arguments,
      callId: t.callId,
      status: t.status === 'running' ? ('complete' as const) : t.status,
      content: '',
    })),
  ];
}

function appendTextToMessages(
  messages: ChatMessage[],
  streamingText: string
): ChatMessage[] {
  if (!streamingText.trim()) return messages;
  return [
    ...messages,
    {
      id: makeId('ai'),
      role: 'AI',
      type: 'TEXT',
      content: streamingText,
      createdAt: new Date().toISOString(),
    },
  ];
}

function finalizeUnansweredQuestions(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((m) => {
    if (isQnaToolName(m.name) && m.status === 'running' && !m.answered) {
      return {
        ...m,
        status: 'complete',
        expired: true,
        questionData: m.questionData
          ? { ...m.questionData, expired: true }
          : undefined,
      };
    }
    return m;
  });
}

function resolveDefaultLaunchOptions(): SendPromptOptions {
  const { credentials, activeProvider, activeModel } = useProjectStore.getState();
  const matched =
    credentials.find((c) => c.provider === activeProvider) || credentials[0];
  if (!matched) return {};

  const model =
    matched.provider === activeProvider && activeModel
      ? activeModel
      : matched.model || undefined;

  return {
    provider: matched.provider,
    credentialId: matched.id,
    model,
  };
}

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
  pendingInitialRuns: {},
  autoStartedProjects: {},
  previewRefreshTick: 0,
  isBusy: false,
  isLoadingHistory: false,
  isReconciling: false,
  isStale: false,
  lastFetchedAt: null,
  wasBusyWhenBackgrounded: false,
  error: null,
  activeClient: null,
  activeAbortController: null,

  setPendingInitialRun: (projectId, options) => {
    set((state) => ({
      pendingInitialRuns: {
        ...state.pendingInitialRuns,
        [projectId]: options,
      },
    }));
  },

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
      stopReconcileTimer();
      get().abortStreaming({ cancelBackend: false });
      set({
        currentProjectId: projectId,
        projectDetails: cachedDetails,
        messages: cachedMessages || [],
        streamingText: '',
        activeToolCalls: [],
        pendingQuestion: null,
        previewRefreshTick: 0,
        isBusy: false,
        isReconciling: false,
        wasBusyWhenBackgrounded: false,
        isStale: hasCached && !networkManager.getIsOnline(),
        lastFetchedAt: cachedTs,
        error: null,
        isLoadingHistory: !hasCached,
        activeClient: null,
        activeAbortController: null,
      });
    } else if (!options.silent) {
      set({
        ...(get().isBusy
          ? {}
          : {
              streamingText: '',
              activeToolCalls: [],
              pendingQuestion: null,
            }),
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
          hasActiveSession?: boolean;
          activeSession?: {
            userPrompt?: string;
            pendingQuestion?: {
              questionId: string;
              question: string;
              options?: string[];
              recommended?: number;
            } | null;
          } | null;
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

        const nextDetails: ProjectDetails = {
          title: payload.title,
          description: payload.description,
          template: payload.template,
          url: payload.url,
          expoUrl: payload.expoUrl,
          tunnelUrl: payload.tunnelUrl,
          hasDevServerStarted: payload.hasDevServerStarted,
        };

        // Do not clobber live in-flight streaming state with older DB history
        if (get().isBusy) {
          mmkv.setObject(CACHE_KEYS.projectDetail(projectId), nextDetails);
          set({
            projectDetails: nextDetails,
            isLoadingHistory: false,
            isReconciling: false,
          });
          return;
        }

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

            const isQna = m.type === 'TOOL_CALL' && isQnaToolName(m.name);
            const selectedAnswer =
              isQna && typeof parsedResult === 'string' && parsedResult.trim()
                ? parsedResult
                : undefined;
            const isExpiredHistoricalQna = isQna && !selectedAnswer;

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
                      options: Array.isArray(parsedArgs.options)
                        ? parsedArgs.options
                        : [],
                      recommended: parsedArgs.recommended,
                      answered: Boolean(selectedAnswer),
                      selectedAnswer,
                      expired: isExpiredHistoricalQna,
                    },
                    answered: Boolean(selectedAnswer),
                    selectedAnswer,
                    expired: isExpiredHistoricalQna,
                  }
                : {}),
            };
          }
        );

        // If the backend has an active background session (e.g. after background drop or push tap),
        // surface its in-flight prompt and any pending clarification question.
        let hydratedMessages = loadedMessages;
        let restoredPendingQuestion: QnAQuestion | null = null;
        if (payload.hasActiveSession && payload.activeSession) {
          const activePrompt = payload.activeSession.userPrompt?.trim();
          const lastMsg = hydratedMessages[hydratedMessages.length - 1];
          if (
            activePrompt &&
            (!lastMsg || lastMsg.role !== 'USER' || lastMsg.content.trim() !== activePrompt)
          ) {
            hydratedMessages = [
              ...hydratedMessages,
              {
                id: makeId('usr-active'),
                role: 'USER',
                type: 'TEXT',
                content: activePrompt,
              },
            ];
          }

          const pq = payload.activeSession.pendingQuestion;
          if (pq?.questionId) {
            const qObj: QnAQuestion = {
              questionId: pq.questionId,
              question: pq.question || 'Action needed:',
              options: Array.isArray(pq.options) ? pq.options : [],
              recommended: pq.recommended,
              answered: false,
            };
            restoredPendingQuestion = qObj;
            const msgId = `q-${pq.questionId}`;
            if (!hydratedMessages.some((m) => m.id === msgId)) {
              hydratedMessages = [
                ...hydratedMessages,
                {
                  id: msgId,
                  role: 'AI',
                  type: 'TOOL_CALL',
                  name: 'qna_tool',
                  content: qObj.question,
                  arguments: {
                    question: qObj.question,
                    options: qObj.options,
                    recommended: qObj.recommended,
                  },
                  questionData: qObj,
                  answered: false,
                  status: 'running',
                },
              ];
            }
          }
        }

        const fetchedAt = persistChatState(projectId, nextDetails, hydratedMessages);

        set({
          projectDetails: nextDetails,
          messages: hydratedMessages,
          pendingQuestion: restoredPendingQuestion,
          isLoadingHistory: false,
          isReconciling: Boolean(payload.hasActiveSession),
          wasBusyWhenBackgrounded: false,
          isStale: false,
          lastFetchedAt: fetchedAt,
          error: null,
        });

        if (payload.hasActiveSession && reconcileAttempt < MAX_RECONCILE_ATTEMPTS) {
          if (reconcileTimer) clearTimeout(reconcileTimer);
          reconcileAttempt += 1;
          reconcileTimer = setTimeout(() => {
            reconcileTimer = null;
            const current = get();
            if (current.currentProjectId === projectId && !current.isBusy) {
              void current.loadProjectAndHistory(projectId, { silent: true });
            }
          }, RECONCILE_POLL_MS);
        } else {
          stopReconcileTimer();
        }

        // Auto-start initial prompt for freshly created projects (matches Web IDE flow)
        const initialPrompt = payload.userPrompt?.trim();
        const queueItems = useOfflineQueueStore.getState().items;
        const hasQueuedPromptForProject = queueItems.some(
          (q) => q.type === 'send_prompt' && q.projectId === projectId
        );

        if (
          loadedMessages.length === 0 &&
          initialPrompt &&
          !payload.hasActiveSession &&
          !get().autoStartedProjects[projectId] &&
          !hasQueuedPromptForProject
        ) {
          const pendingOpts = get().pendingInitialRuns[projectId];
          const launchOptions = pendingOpts ?? resolveDefaultLaunchOptions();

          set((state) => {
            const nextPending = { ...state.pendingInitialRuns };
            delete nextPending[projectId];
            return {
              pendingInitialRuns: nextPending,
              autoStartedProjects: {
                ...state.autoStartedProjects,
                [projectId]: true,
              },
            };
          });

          void get().sendPrompt(initialPrompt, launchOptions);
        }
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
    stopReconcileTimer();
    const controller = new AbortController();

    // 1. Optimistic User Bubble
    const userMsg: ChatMessage = {
      id: makeId('usr'),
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
      activeAbortController: controller,
      activeClient: null,
    }));

    // 2. Start SSE Stream
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      let finalizedTurn = false;
      let receivedStreamData = false;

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

      const finalizeTurnState = (preserveError = true) => {
        if (finalizedTurn) return;
        finalizedTurn = true;

        if (get().currentProjectId !== projectId) return;

        const { streamingText, activeToolCalls, messages, projectDetails } = get();
        let committed = finalizeUnansweredQuestions(messages);
        committed = appendToolsToMessages(committed, activeToolCalls);
        committed = appendTextToMessages(committed, streamingText);

        const fetchedAt = persistChatState(projectId, projectDetails, committed);

        set((state) => ({
          messages: committed,
          streamingText: '',
          activeToolCalls: [],
          pendingQuestion: null,
          isBusy: false,
          wasBusyWhenBackgrounded: false,
          isStale: false,
          lastFetchedAt: fetchedAt,
          activeClient: null,
          activeAbortController: null,
          ...(preserveError ? {} : { error: null }),
        }));
      };

      void createSSEClient({
        url: `${config.backendUrl}/api/projects/${projectId}`,
        method: 'POST',
        signal: controller.signal,
        body: {
          userPrompt: trimmed,
          provider: options.provider,
          credentialId: options.credentialId,
          model: options.model,
        },
        onEvent: (event: string, eventData: any) => {
          if (get().currentProjectId !== projectId) return;
          receivedStreamData = true;

          if (event === 'text') {
            const chunk =
              typeof eventData === 'string'
                ? eventData
                : eventData?.text || eventData?.content || JSON.stringify(eventData);
            if (!chunk) return;

            set((state) => {
              let nextMessages = state.messages;
              let nextToolCalls = state.activeToolCalls;

              // If tool calls ran before this text response, commit them above this text
              if (state.activeToolCalls.length > 0) {
                nextMessages = appendToolsToMessages(nextMessages, state.activeToolCalls);
                nextToolCalls = [];
              }

              const nextStreamingText = state.streamingText
                ? `${state.streamingText}\n\n${chunk}`
                : chunk;

              return {
                messages: nextMessages,
                activeToolCalls: nextToolCalls,
                streamingText: nextStreamingText,
              };
            });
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

              // Flush prior streaming text & completed tools chronologically before inserting Q&A card
              let nextMessages = appendTextToMessages(state.messages, state.streamingText);
              nextMessages = appendToolsToMessages(nextMessages, state.activeToolCalls);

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
                messages: [...nextMessages, qMsg],
                streamingText: '',
                activeToolCalls: [],
                pendingQuestion: isAnswered ? state.pendingQuestion : questionObj,
              };
            });
          } else if (event === 'tool_call') {
            if (!eventData?.name) return;
            const toolName = String(eventData.name);
            const toolArgs = eventData?.arguments || {};
            const callId = eventData?.callId;

            // Q&A is rendered via the dedicated `question` event instead of a generic ToolCallCard
            if (isQnaToolName(toolName)) {
              return;
            }

            set((state) => {
              // Commit preceding streaming text above the upcoming action group
              const nextMessages = state.streamingText.trim()
                ? appendTextToMessages(state.messages, state.streamingText)
                : state.messages;

              const existingIdx = callId
                ? state.activeToolCalls.findIndex(
                    (t) => t.callId === callId && t.status === 'running'
                  )
                : -1;

              if (existingIdx >= 0) {
                const updated = [...state.activeToolCalls];
                updated[existingIdx] = {
                  ...updated[existingIdx],
                  arguments: toolArgs,
                };
                return {
                  messages: nextMessages,
                  streamingText: '',
                  activeToolCalls: updated,
                };
              }

              return {
                messages: nextMessages,
                streamingText: '',
                activeToolCalls: [
                  ...state.activeToolCalls,
                  {
                    callId,
                    name: toolName,
                    arguments: toolArgs,
                    status: 'running',
                  },
                ],
              };
            });
          } else if (event === 'tool_call_end') {
            if (!eventData?.name) return;
            const toolName = String(eventData.name);
            const callId = eventData?.callId;
            if (isQnaToolName(toolName)) {
              return;
            }
            set((state) => {
              let updatedOne = false;
              return {
                activeToolCalls: state.activeToolCalls.map((t) => {
                  if (updatedOne || t.status !== 'running') return t;
                  const matches = callId ? t.callId === callId : t.name === toolName;
                  if (matches) {
                    updatedOne = true;
                    return { ...t, status: 'complete' };
                  }
                  return t;
                }),
              };
            });
          } else if (event === 'restart_project') {
            set((state) => ({
              previewRefreshTick: state.previewRefreshTick + 1,
            }));
          } else if (event === 'error') {
            const errPayload = eventData as SSEErrorPayload;
            const plainErr =
              errPayload?.toastMessage ||
              errPayload?.rawMessage ||
              (errPayload?.markdownMessage
                ? errPayload.markdownMessage.replace(/\*\*/g, '').replace(/`/g, '').trim()
                : '') ||
              'An error occurred during agent execution.';
            set({ error: plainErr });
          } else if (event === 'done') {
            finalizeTurnState(true);
          }
        },
        onError: (err: Error & { status?: number }) => {
          if (get().currentProjectId !== projectId) {
            finishErr(err);
            return;
          }

          const backgroundDrop =
            AppState.currentState !== 'active' || get().wasBusyWhenBackgrounded;

          // If backgrounded mid-stream, defer cleanly and reconcile on foreground resume
          if (backgroundDrop && !options.throwOnError) {
            set({
              isBusy: false,
              wasBusyWhenBackgrounded: true,
              activeClient: null,
              activeAbortController: null,
            });
            finishOk();
            return;
          }

          const shouldRollbackOptimistic =
            !receivedStreamData &&
            !get().streamingText &&
            get().activeToolCalls.length === 0;

          const canAutoReconcile =
            receivedStreamData &&
            !options.throwOnError &&
            (err.status === 0 || err.status === undefined);

          set((state) => ({
            messages: shouldRollbackOptimistic
              ? state.messages.filter((m) => m.id !== userMsg.id)
              : finalizeUnansweredQuestions(
                  appendToolsToMessages(
                    appendTextToMessages(state.messages, state.streamingText),
                    state.activeToolCalls
                  )
                ),
            streamingText: '',
            activeToolCalls: [],
            pendingQuestion: null,
            isBusy: false,
            isReconciling: canAutoReconcile,
            error: options.throwOnError || canAutoReconcile
              ? state.error
              : err.message || 'Connection lost during streaming',
            activeClient: null,
            activeAbortController: null,
          }));

          if (canAutoReconcile) {
            reconcileAttempt = 0;
            void get().loadProjectAndHistory(projectId, { silent: true });
          }

          finishErr(err);
        },
        onDone: () => {
          finalizeTurnState(true);
          finishOk();
        },
        onAbort: () => {
          finalizeTurnState(true);
          finishOk();
        },
      })
        .then((client) => {
          if (controller.signal.aborted || get().currentProjectId !== projectId) {
            client.abort();
            finishOk();
            return;
          }
          if (get().activeAbortController === controller) {
            set({ activeClient: client });
          } else {
            client.abort();
            finishOk();
          }
        })
        .catch((err: any) => {
          if (controller.signal.aborted) {
            finalizeTurnState(true);
            finishOk();
            return;
          }
          set((state) => ({
            messages: !receivedStreamData
              ? state.messages.filter((m) => m.id !== userMsg.id)
              : state.messages,
            streamingText: '',
            activeToolCalls: [],
            pendingQuestion: null,
            isBusy: false,
            error: options.throwOnError
              ? state.error
              : err?.message || 'Failed to start agent stream',
            activeClient: null,
            activeAbortController: null,
          }));
          finishErr(
            err instanceof Error ? err : new Error('Failed to start agent stream')
          );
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
                expired: false,
                status: 'complete' as const,
                questionData: m.questionData
                  ? {
                      ...m.questionData,
                      answered: true,
                      selectedAnswer: answer,
                      expired: false,
                    }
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
      if (isNotFoundError(err)) {
        const projectId = get().currentProjectId;
        set((state) => {
          const updatedMessages = state.messages.map((m) =>
            m.id === `q-${questionId}` || m.questionData?.questionId === questionId
              ? {
                  ...m,
                  expired: true,
                  status: 'complete' as const,
                  questionData: m.questionData
                    ? { ...m.questionData, expired: true }
                    : undefined,
                }
              : m
          );
          if (projectId) {
            persistChatState(projectId, state.projectDetails, updatedMessages);
          }
          return {
            messages: updatedMessages,
            pendingQuestion:
              state.pendingQuestion?.questionId === questionId
                ? null
                : state.pendingQuestion,
            error: err.message || 'Question timed out or was already closed.',
          };
        });
        if (projectId && !get().isBusy) {
          void get().loadProjectAndHistory(projectId, { silent: true });
        }
      } else {
        set({
          error: err.message || 'Failed to send answer',
        });
      }
      throw err;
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

    // If the SSE stream is still actively connected, do not overwrite live messages
    if (
      state.isBusy &&
      state.activeAbortController &&
      !state.activeAbortController.signal.aborted
    ) {
      return;
    }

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

  abortStreaming: (options = {}) => {
    stopReconcileTimer();
    const {
      activeAbortController,
      activeClient,
      currentProjectId,
      isBusy,
      streamingText,
      activeToolCalls,
      messages,
      projectDetails,
    } = get();

    const wasActive = Boolean(isBusy || activeAbortController || activeClient);
    activeAbortController?.abort();
    activeClient?.abort();

    if (
      options.cancelBackend !== false &&
      wasActive &&
      currentProjectId &&
      networkManager.getIsOnline()
    ) {
      void request({
        endpoint: `/api/projects/${currentProjectId}/abort`,
        baseUrl: config.backendUrl,
        method: 'POST',
      }).catch(() => {});
    }

    if (currentProjectId && (streamingText.trim() || activeToolCalls.length > 0)) {
      let committed = finalizeUnansweredQuestions(messages);
      committed = appendToolsToMessages(committed, activeToolCalls);
      committed = appendTextToMessages(committed, streamingText);
      const fetchedAt = persistChatState(currentProjectId, projectDetails, committed);
      set({
        messages: committed,
        streamingText: '',
        activeToolCalls: [],
        pendingQuestion: null,
        activeClient: null,
        activeAbortController: null,
        isBusy: false,
        wasBusyWhenBackgrounded: false,
        lastFetchedAt: fetchedAt,
      });
      return;
    }

    set((state) => ({
      messages: finalizeUnansweredQuestions(state.messages),
      streamingText: '',
      activeToolCalls: [],
      pendingQuestion: null,
      activeClient: null,
      activeAbortController: null,
      isBusy: false,
      wasBusyWhenBackgrounded: false,
    }));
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
      activeAbortController: null,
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
