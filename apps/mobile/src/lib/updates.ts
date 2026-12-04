import { Platform } from 'react-native';
import * as Updates from 'expo-updates';
import { create } from 'zustand';
import { networkManager } from './network';

export type UpdateCheckStatus =
  | 'idle'
  | 'up-to-date'
  | 'ready'
  | 'error'
  | 'unavailable';

interface UpdateMeta {
  isCritical: boolean;
  releaseNotes: string | null;
}

function extractUpdateMeta(manifest: unknown): UpdateMeta {
  const m = manifest as Record<string, any> | undefined;
  if (!m) {
    return { isCritical: false, releaseNotes: null };
  }

  const expoExtra = m.extra?.expoClient?.extra ?? m.extra ?? {};
  const metadata = m.metadata ?? {};

  const isCritical =
    expoExtra.forceUpdate === true ||
    metadata.forceUpdate === true ||
    metadata.forceUpdate === 'true';

  const rawNotes =
    typeof expoExtra.releaseNotes === 'string'
      ? expoExtra.releaseNotes
      : typeof metadata.releaseNotes === 'string'
        ? metadata.releaseNotes
        : null;

  return {
    isCritical,
    releaseNotes: rawNotes?.trim() || null,
  };
}

export function canRunOtaUpdates(): boolean {
  return Platform.OS !== 'web' && !__DEV__ && Boolean(Updates.isEnabled);
}

export function getUpdateChannelLabel(): string {
  if (Platform.OS === 'web') return 'Web';
  if (__DEV__ || !Updates.isEnabled) return 'Development';
  return Updates.channel || 'Production';
}

interface UpdateStoreState {
  isChecking: boolean;
  isApplying: boolean;
  isUpdateReady: boolean;
  isModalVisible: boolean;
  isCritical: boolean;
  releaseNotes: string | null;
  lastCheckStatus: UpdateCheckStatus;
  lastCheckedAt: number | null;

  checkForUpdate: (options?: { manual?: boolean }) => Promise<void>;
  applyUpdate: () => Promise<void>;
  dismissModal: () => void;
  openModal: () => void;
}

export const useUpdateStore = create<UpdateStoreState>((set, get) => ({
  isChecking: false,
  isApplying: false,
  isUpdateReady: false,
  isModalVisible: false,
  isCritical: false,
  releaseNotes: null,
  lastCheckStatus: 'idle',
  lastCheckedAt: null,

  checkForUpdate: async (options = {}) => {
    const { isChecking, isUpdateReady } = get();
    if (isChecking) return;

    if (isUpdateReady) {
      if (options.manual) {
        set({ isModalVisible: true });
      }
      return;
    }

    if (!canRunOtaUpdates()) {
      set({
        lastCheckStatus: options.manual ? 'unavailable' : 'idle',
      });
      return;
    }

    if (!networkManager.getIsOnline()) {
      set({
        lastCheckStatus: options.manual ? 'error' : get().lastCheckStatus,
      });
      return;
    }

    set({ isChecking: true });
    try {
      const check = await Updates.checkForUpdateAsync();
      const now = Date.now();

      if (!check.isAvailable) {
        set({
          isChecking: false,
          lastCheckStatus: 'up-to-date',
          lastCheckedAt: now,
        });
        return;
      }

      const fetchResult = await Updates.fetchUpdateAsync();
      if (fetchResult.isNew) {
        const meta = extractUpdateMeta(fetchResult.manifest ?? check.manifest);
        set({
          isChecking: false,
          isUpdateReady: true,
          isModalVisible: true,
          isCritical: meta.isCritical,
          releaseNotes: meta.releaseNotes,
          lastCheckStatus: 'ready',
          lastCheckedAt: Date.now(),
        });
        return;
      }

      set({
        isChecking: false,
        lastCheckStatus: 'up-to-date',
        lastCheckedAt: Date.now(),
      });
    } catch (err) {
      console.warn('[updates] checkForUpdate failed:', err);
      set({
        isChecking: false,
        lastCheckStatus: options.manual ? 'error' : get().lastCheckStatus,
      });
    }
  },

  applyUpdate: async () => {
    if (get().isApplying || !canRunOtaUpdates()) return;
    set({ isApplying: true });
    try {
      await Updates.reloadAsync();
    } catch (err) {
      console.warn('[updates] reloadAsync failed:', err);
      set({ isApplying: false });
    }
  },

  dismissModal: () => {
    if (get().isCritical) return;
    set({ isModalVisible: false });
  },

  openModal: () => {
    if (!get().isUpdateReady) return;
    set({ isModalVisible: true });
  },
}));
