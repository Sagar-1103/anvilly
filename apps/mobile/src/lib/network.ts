import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { create } from 'zustand';

const OFFLINE_DEBOUNCE_MS = 400;

interface NetworkStoreState {
  isConnected: boolean;
  connectionType: string;
  isInitialized: boolean;
  setNetworkState: (isConnected: boolean, connectionType: string) => void;
}

export const useNetworkStore = create<NetworkStoreState>((set) => ({
  isConnected: true,
  connectionType: 'unknown',
  isInitialized: false,
  setNetworkState: (isConnected, connectionType) =>
    set({ isConnected, connectionType, isInitialized: true }),
}));

function computeIsOnline(state: NetInfoState): boolean {
  if (state.isConnected === false) return false;
  if (state.isInternetReachable === false) return false;
  return true;
}

let unsubscribeNetInfo: (() => void) | null = null;
let offlineTimer: ReturnType<typeof setTimeout> | null = null;

function applyNetInfoState(state: NetInfoState): void {
  const online = computeIsOnline(state);
  const type = state.type || 'unknown';

  if (online) {
    if (offlineTimer) {
      clearTimeout(offlineTimer);
      offlineTimer = null;
    }
    useNetworkStore.getState().setNetworkState(true, type);
    return;
  }

  // Debounce brief handoffs (e.g. Wi-Fi to cellular) before marking offline
  if (!offlineTimer) {
    offlineTimer = setTimeout(() => {
      offlineTimer = null;
      useNetworkStore.getState().setNetworkState(false, type);
    }, OFFLINE_DEBOUNCE_MS);
  }
}

export const networkManager = {
  start(): void {
    if (unsubscribeNetInfo) return;

    NetInfo.fetch()
      .then((state) => {
        const online = computeIsOnline(state);
        useNetworkStore.getState().setNetworkState(online, state.type || 'unknown');
      })
      .catch(() => {});

    unsubscribeNetInfo = NetInfo.addEventListener(applyNetInfoState);
  },

  stop(): void {
    if (offlineTimer) {
      clearTimeout(offlineTimer);
      offlineTimer = null;
    }
    if (unsubscribeNetInfo) {
      unsubscribeNetInfo();
      unsubscribeNetInfo = null;
    }
  },

  async refresh(): Promise<boolean> {
    try {
      const state = await NetInfo.fetch();
      const online = computeIsOnline(state);
      useNetworkStore.getState().setNetworkState(online, state.type || 'unknown');
      return online;
    } catch {
      return useNetworkStore.getState().isConnected;
    }
  },

  getIsOnline(): boolean {
    return useNetworkStore.getState().isConnected;
  },

  getConnectionType(): string {
    return useNetworkStore.getState().connectionType;
  },
};
