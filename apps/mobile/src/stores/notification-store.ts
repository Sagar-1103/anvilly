import { Platform } from 'react-native';
import { create } from 'zustand';
import { config, request } from '../lib/api';
import {
  getNotificationPermissionState,
  NotificationPermissionState,
  registerForPushNotifications,
  unregisterPushNotifications,
} from '../lib/notifications';
import { secureStore } from '../lib/secure-store';

export interface NotificationPreferences {
  buildComplete: boolean;
  buildFailed: boolean;
  agentDone: boolean;
}

export interface ActiveNotificationBanner {
  id: string;
  title: string;
  body: string;
  type?: string;
  projectId?: string;
  buildId?: string;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  buildComplete: true,
  buildFailed: true,
  agentDone: true,
};

interface NotificationState {
  pushToken: string | null;
  permissionStatus: NotificationPermissionState;
  preferences: NotificationPreferences;
  isLoadingPreferences: boolean;
  activeBanner: ActiveNotificationBanner | null;

  refreshPermissionStatus: () => Promise<NotificationPermissionState>;
  registerDeviceToken: () => Promise<string | null>;
  unregisterDeviceToken: () => Promise<void>;
  loadPreferences: () => Promise<void>;
  updatePreference: (key: keyof NotificationPreferences, value: boolean) => Promise<void>;
  showBanner: (banner: Omit<ActiveNotificationBanner, 'id'>) => void;
  dismissBanner: () => void;
  reset: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  pushToken: null,
  permissionStatus: 'undetermined',
  preferences: DEFAULT_PREFERENCES,
  isLoadingPreferences: false,
  activeBanner: null,

  refreshPermissionStatus: async () => {
    const status = await getNotificationPermissionState();
    set({ permissionStatus: status });
    return status;
  },

  registerDeviceToken: async () => {
    const { token, status } = await registerForPushNotifications();
    set({ permissionStatus: status });

    if (!token) return null;

    set({ pushToken: token });

    try {
      await request({
        endpoint: '/api/notifications/register',
        baseUrl: config.backendUrl,
        method: 'POST',
        body: JSON.stringify({
          token,
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
        }),
      });
    } catch (err) {
      console.warn('[notification-store] Backend token sync failed:', err);
    }

    return token;
  },

  unregisterDeviceToken: async () => {
    const token = get().pushToken;
    set({ pushToken: null });
    if (token) {
      await unregisterPushNotifications(token);
    }
  },

  loadPreferences: async () => {
    set({ isLoadingPreferences: true });
    try {
      const cached = await secureStore.getNotificationPrefs();
      if (cached) {
        set({ preferences: cached });
      }

      const { data } = await request<{
        success: boolean;
        preferences?: NotificationPreferences;
      }>({
        endpoint: '/api/notifications/preferences',
        baseUrl: config.backendUrl,
      });

      if (data.success && data.preferences) {
        const synced: NotificationPreferences = {
          buildComplete: Boolean(data.preferences.buildComplete),
          buildFailed: Boolean(data.preferences.buildFailed),
          agentDone: Boolean(data.preferences.agentDone),
        };
        set({ preferences: synced });
        await secureStore.setNotificationPrefs(synced);
      }
    } catch (err) {
      console.warn('[notification-store] Failed to load preferences:', err);
    } finally {
      set({ isLoadingPreferences: false });
    }
  },

  updatePreference: async (key, value) => {
    const previous = get().preferences;
    const optimistic: NotificationPreferences = {
      ...previous,
      [key]: value,
    };

    set({ preferences: optimistic });
    await secureStore.setNotificationPrefs(optimistic);

    try {
      const { data } = await request<{
        success: boolean;
        preferences?: NotificationPreferences;
      }>({
        endpoint: '/api/notifications/preferences',
        baseUrl: config.backendUrl,
        method: 'PATCH',
        body: JSON.stringify({ [key]: value }),
      });

      if (!data.success) {
        throw new Error('Failed to update preference');
      }

      if (data.preferences) {
        const serverPrefs: NotificationPreferences = {
          buildComplete: Boolean(data.preferences.buildComplete),
          buildFailed: Boolean(data.preferences.buildFailed),
          agentDone: Boolean(data.preferences.agentDone),
        };
        set({ preferences: serverPrefs });
        await secureStore.setNotificationPrefs(serverPrefs);
      }
    } catch (err) {
      console.warn('[notification-store] Rolling back preference change:', err);
      set({ preferences: previous });
      await secureStore.setNotificationPrefs(previous);
    }
  },

  showBanner: (banner) => {
    set({
      activeBanner: {
        ...banner,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      },
    });
  },

  dismissBanner: () => set({ activeBanner: null }),

  reset: () => set({ pushToken: null, activeBanner: null }),
}));
