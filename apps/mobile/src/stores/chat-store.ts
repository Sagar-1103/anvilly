import { create } from 'zustand';
import { request, config } from '../lib/api';
import { createSSEClient, type SSEClient } from '../lib/sse';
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

interface ChatState {
  currentProjectId: string | null;
  projectDetails: ProjectDetails | null;
  messages: ChatMessage[];
  streamingText: string;
  activeToolCalls: ToolCallEvent[];
  pendingQuestion: QnAQuestion | null;
  isBusy: boolean;
  isLoadingHistory: boolean;
  error: string | null;
  activeClient: SSEClient | null;

  loadProjectAndHistory: (projectId: string) => Promise<void>;
  sendPrompt: (
    prompt: string,
    options?: {
      provider?: string;
      credentialId?: string;
      model?: string;
    }
  ) => Promise<void>;
  answerQuestion: (questionId: string, answer: string) => Promise<void>;
  abortStreaming: () => void;
  clearError: () => void;
  reset: () => void;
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
  error: null,
  activeClient: null,

  loadProjectAndHistory: async (projectId: string) => {
    // If switching projects, reset state
    if (get().currentProjectId !== projectId) {
      get().abortStreaming();
      set({
        currentProjectId: projectId,
        projectDetails: null,
        messages: [],
        streamingText: '',
        activeToolCalls: [],
        pendingQuestion: null,
        isBusy: false,
        error: null,
        isLoadingHistory: true,
      });
    } else {
      set({ isLoadingHistory: true, error: null });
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

      if (data && data.data) {
        const payload = data.data;

        // Transform backend client messages into ChatMessage format
        const loadedMessages: ChatMessage[] = (payload.messages || []).map(
          (m, idx) => ({
            id: m.callId || `hist-${idx}-${Date.now()}`,
            role: m.role === 'USER' ? 'USER' : 'AI',
            type: m.type === 'TOOL_CALL' ? 'TOOL_CALL' : 'TEXT',
            content: m.content || '',
            name: m.name,
            arguments: m.arguments,
            result: m.result,
            status: 'complete',
            reasoning_content: m.reasoning_content,
          })
        );

        set({
          projectDetails: {
            title: payload.title,
            description: payload.description,
            template: payload.template,
            url: payload.url,
            expoUrl: payload.expoUrl,
            tunnelUrl: payload.tunnelUrl,
            hasDevServerStarted: payload.hasDevServerStarted,
          },
          messages: loadedMessages,
          isLoadingHistory: false,
          error: null,
        });
      }
    } catch (err: any) {
      set({
        isLoadingHistory: false,
        error: err.message || 'Failed to load project history',
      });
    }
  },

  sendPrompt: async (prompt: string, options = {}) => {
    const { currentProjectId, isBusy } = get();
    const trimmed = prompt.trim();
    if (!currentProjectId || !trimmed || isBusy) return;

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
      error: null,
    }));

    // 2. Start SSE Stream
    try {
      const client = await createSSEClient({
        url: `${config.backendUrl}/api/projects/${currentProjectId}`,
        method: 'POST',
        body: {
          userPrompt: trimmed,
          provider: options.provider,
          credentialId: options.credentialId,
          model: options.model,
        },
        onEvent: (event: string, eventData: any) => {
          if (event === 'text') {
            const chunk =
              typeof eventData === 'string'
                ? eventData
                : eventData?.text || JSON.stringify(eventData);
            set((state) => ({
              streamingText: state.streamingText + chunk,
            }));
          } else if (event === 'tool_call') {
            const toolName = eventData?.name || 'unknown_tool';
            const toolArgs = eventData?.arguments || {};

            // Intercept Q&A tool call for interactive display
            if (toolName === 'qna_tool' && toolArgs.questionId) {
              set({
                pendingQuestion: {
                  questionId: toolArgs.questionId,
                  question: toolArgs.question || 'Action needed:',
                  options: toolArgs.options || [],
                  recommended: toolArgs.recommended,
                },
              });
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
            const { streamingText, activeToolCalls, messages } = get();
            const committed: ChatMessage[] = [...messages];

            // Commit completed tool calls
            for (const t of activeToolCalls) {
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

            set({
              messages: committed,
              streamingText: '',
              activeToolCalls: [],
              isBusy: false,
              activeClient: null,
            });
          }
        },
        onError: (err: Error) => {
          set({
            isBusy: false,
            error: err.message || 'Connection lost during streaming',
            activeClient: null,
          });
        },
        onDone: () => {
          set({ isBusy: false, activeClient: null });
        },
      });

      set({ activeClient: client });
    } catch (err: any) {
      set({
        isBusy: false,
        error: err.message || 'Failed to start agent stream',
        activeClient: null,
      });
    }
  },

  answerQuestion: async (questionId: string, answer: string) => {
    try {
      await request({
        endpoint: '/api/projects/answer',
        baseUrl: config.backendUrl,
        method: 'POST',
        body: JSON.stringify({ questionId, answer }),
      });

      set((state) => ({
        pendingQuestion: state.pendingQuestion
          ? { ...state.pendingQuestion, selectedAnswer: answer }
          : null,
      }));
    } catch (err: any) {
      set({
        error: err.message || 'Failed to send answer',
      });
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
      error: null,
      activeClient: null,
    });
  },
}));
