import { create } from 'zustand';
import { config } from './api';
import { networkManager } from './network';
import { createSSEClient } from './sse';
import { CACHE_KEYS, mmkv } from './storage';
import { useNotificationStore } from '../stores/notification-store';
import type { CreateProjectPayload, Project, Template } from '../types/project';

export interface QueuedPromptAction {
  id: string;
  type: 'send_prompt';
  projectId: string;
  prompt: string;
  provider?: string;
  credentialId?: string;
  model?: string;
  createdAt: number;
}

export interface QueuedCreateProjectAction {
  id: string;
  type: 'create_project';
  prompt: string;
  template: Template;
  provider?: string;
  credentialId?: string;
  model?: string;
  createdAt: number;
}

export type QueuedAction = QueuedPromptAction | QueuedCreateProjectAction;

export type QueuedActionInput =
  | Omit<QueuedPromptAction, 'id' | 'createdAt'>
  | Omit<QueuedCreateProjectAction, 'id' | 'createdAt'>;

const MAX_QUEUE_SIZE = 20;

export type ActiveChatDispatcher = (action: QueuedPromptAction) => Promise<boolean>;
export type ProjectCreationRunner = (payload: CreateProjectPayload) => Promise<Project>;

let activeChatDispatcher: ActiveChatDispatcher | null = null;
let onProjectQueueSettled: ((projectId: string) => void) | null = null;
let projectCreationRunner: ProjectCreationRunner | null = null;

export function registerQueueHandlers(handlers: {
  dispatchIfActive: ActiveChatDispatcher;
  onSettled: (projectId: string) => void;
}): void {
  activeChatDispatcher = handlers.dispatchIfActive;
  onProjectQueueSettled = handlers.onSettled;
}

export function registerProjectQueueRunner(runner: ProjectCreationRunner): void {
  projectCreationRunner = runner;
}

function readStoredQueue(): QueuedAction[] {
  const raw = mmkv.getObject<QueuedAction[]>(CACHE_KEYS.offlineQueue);
  return Array.isArray(raw) ? raw : [];
}

function writeStoredQueue(items: QueuedAction[]): void {
  mmkv.setObject(CACHE_KEYS.offlineQueue, items);
}

interface OfflineQueueState {
  items: QueuedAction[];
  isProcessing: boolean;
  activeActionId: string | null;
  syncFromStorage: () => void;
  setItems: (items: QueuedAction[]) => void;
  setProcessing: (isProcessing: boolean) => void;
  setActiveActionId: (id: string | null) => void;
}

export const useOfflineQueueStore = create<OfflineQueueState>((set) => ({
  items: readStoredQueue(),
  isProcessing: false,
  activeActionId: null,
  syncFromStorage: () => set({ items: readStoredQueue() }),
  setItems: (items) => set({ items }),
  setProcessing: (isProcessing) => set({ isProcessing }),
  setActiveActionId: (activeActionId) => set({ activeActionId }),
}));

async function sendHeadlessPrompt(action: QueuedPromptAction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    void createSSEClient({
      url: `${config.backendUrl}/api/projects/${action.projectId}`,
      method: 'POST',
      body: {
        userPrompt: action.prompt,
        provider: action.provider,
        credentialId: action.credentialId,
        model: action.model,
      },
      onEvent: () => {},
      onError: (err) => reject(err),
      onDone: () => resolve(),
    }).catch(reject);
  });
}

class OfflineQueue {
  enqueue(input: QueuedActionInput): QueuedAction {
    const current = readStoredQueue();
    const last = current[current.length - 1];
    const trimmedPrompt = input.prompt.trim();

    if (
      last &&
      last.type === input.type &&
      last.prompt.trim() === trimmedPrompt &&
      ((last.type === 'send_prompt' &&
        input.type === 'send_prompt' &&
        last.projectId === input.projectId) ||
        (last.type === 'create_project' &&
          input.type === 'create_project' &&
          last.template === input.template))
    ) {
      return last;
    }

    const action: QueuedAction = {
      ...input,
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      prompt: trimmedPrompt,
      createdAt: Date.now(),
    } as QueuedAction;

    const next = [...current.slice(-(MAX_QUEUE_SIZE - 1)), action];
    writeStoredQueue(next);
    useOfflineQueueStore.getState().setItems(next);
    return action;
  }

  dequeue(id: string): void {
    const next = readStoredQueue().filter((a) => a.id !== id);
    writeStoredQueue(next);
    useOfflineQueueStore.getState().setItems(next);
  }

  removeForProject(projectId: string): void {
    const next = readStoredQueue().filter(
      (a) => !(a.type === 'send_prompt' && a.projectId === projectId)
    );
    writeStoredQueue(next);
    useOfflineQueueStore.getState().setItems(next);
  }

  clear(): void {
    mmkv.remove(CACHE_KEYS.offlineQueue);
    useOfflineQueueStore.getState().setItems([]);
  }

  async processQueue(): Promise<void> {
    const store = useOfflineQueueStore.getState();
    if (store.isProcessing) return;

    const initialQueue = readStoredQueue();
    if (initialQueue.length === 0) return;
    if (!networkManager.getIsOnline()) return;

    store.setProcessing(true);

    try {
      for (const action of initialQueue) {
        if (!networkManager.getIsOnline()) break;

        try {
          useOfflineQueueStore.getState().setActiveActionId(action.id);

          if (action.type === 'create_project') {
            if (!projectCreationRunner) {
              continue;
            }

            const newProject = await projectCreationRunner({
              userPrompt: action.prompt,
              template: action.template,
              provider: action.provider,
              credentialId: action.credentialId,
              model: action.model,
            });

            // Remove creation entry immediately so it never duplicates if generation drops
            this.dequeue(action.id);

            let promptQueued = false;
            try {
              await sendHeadlessPrompt({
                id: `${action.id}-init`,
                type: 'send_prompt',
                projectId: newProject.id,
                prompt: action.prompt,
                provider: action.provider,
                credentialId: action.credentialId,
                model: action.model,
                createdAt: Date.now(),
              });
              onProjectQueueSettled?.(newProject.id);
            } catch {
              promptQueued = true;
              this.enqueue({
                type: 'send_prompt',
                projectId: newProject.id,
                prompt: action.prompt,
                provider: action.provider,
                credentialId: action.credentialId,
                model: action.model,
              });
            }

            useNotificationStore.getState().showBanner({
              title: promptQueued ? 'Project Created' : 'Project Ready',
              body:
                newProject.title ||
                (promptQueued
                  ? 'Sandbox created. Prompt queued to run.'
                  : 'Your queued project finished generating.'),
              type: 'agent_done',
              projectId: newProject.id,
            });
          } else {
            const handledInOpenChat = activeChatDispatcher
              ? await activeChatDispatcher(action)
              : false;

            if (!handledInOpenChat) {
              await sendHeadlessPrompt(action);
              onProjectQueueSettled?.(action.projectId);
            }

            this.dequeue(action.id);
          }
        } catch (err: any) {
          const status = typeof err?.status === 'number' ? err.status : 0;

          if (
            status === 0 ||
            status === 409 ||
            status >= 500 ||
            !networkManager.getIsOnline()
          ) {
            break;
          }

          this.dequeue(action.id);
          useNotificationStore.getState().showBanner({
            title:
              action.type === 'create_project'
                ? 'Queued project failed'
                : 'Queued prompt failed',
            body: err?.message || 'Unable to complete queued action.',
            type: 'build_failed',
            ...(action.type === 'send_prompt'
              ? { projectId: action.projectId }
              : {}),
          });
        } finally {
          useOfflineQueueStore.getState().setActiveActionId(null);
        }
      }
    } finally {
      useOfflineQueueStore.getState().setProcessing(false);
    }
  }
}

export const offlineQueue = new OfflineQueue();
