import { create } from 'zustand';
import { config } from './api';
import { networkManager } from './network';
import { createSSEClient } from './sse';
import { CACHE_KEYS, mmkv } from './storage';
import { useNotificationStore } from '../stores/notification-store';

export interface QueuedAction {
  id: string;
  type: 'send_prompt';
  projectId: string;
  prompt: string;
  provider?: string;
  credentialId?: string;
  model?: string;
  createdAt: number;
}

const MAX_QUEUE_SIZE = 20;

export type ActiveChatDispatcher = (action: QueuedAction) => Promise<boolean>;

let activeChatDispatcher: ActiveChatDispatcher | null = null;
let onProjectQueueSettled: ((projectId: string) => void) | null = null;

export function registerQueueHandlers(handlers: {
  dispatchIfActive: ActiveChatDispatcher;
  onSettled: (projectId: string) => void;
}): void {
  activeChatDispatcher = handlers.dispatchIfActive;
  onProjectQueueSettled = handlers.onSettled;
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

async function sendHeadlessPrompt(action: QueuedAction): Promise<void> {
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
  enqueue(input: Omit<QueuedAction, 'id' | 'type' | 'createdAt'>): QueuedAction {
    const current = readStoredQueue();
    const last = current[current.length - 1];

    // Prevent accidental double-tap duplicates
    if (
      last &&
      last.projectId === input.projectId &&
      last.prompt.trim() === input.prompt.trim()
    ) {
      return last;
    }

    const action: QueuedAction = {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'send_prompt',
      projectId: input.projectId,
      prompt: input.prompt.trim(),
      provider: input.provider,
      credentialId: input.credentialId,
      model: input.model,
      createdAt: Date.now(),
    };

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
    const next = readStoredQueue().filter((a) => a.projectId !== projectId);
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
          const handledInOpenChat = activeChatDispatcher
            ? await activeChatDispatcher(action)
            : false;

          if (!handledInOpenChat) {
            await sendHeadlessPrompt(action);
            onProjectQueueSettled?.(action.projectId);
          }

          this.dequeue(action.id);
        } catch (err: any) {
          const status = typeof err?.status === 'number' ? err.status : 0;

          // Network outage, server 5xx, or active lock conflict (409): keep in queue for retry
          if (status === 0 || status === 409 || status >= 500 || !networkManager.getIsOnline()) {
            break;
          }

          // Permanent 4xx error (e.g. deleted project or missing credential): drop to unblock queue
          this.dequeue(action.id);
          useNotificationStore.getState().showBanner({
            title: 'Queued prompt failed',
            body: err?.message || 'Unable to send queued message.',
            type: 'build_failed',
            projectId: action.projectId,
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
