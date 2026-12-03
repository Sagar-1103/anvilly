import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'anvilly_auth_token';
const USER_KEY = 'anvilly_user_data';
const ONBOARDING_KEY = 'anvilly_onboarding_completed';
const HAPTICS_KEY = 'anvilly_haptics_enabled';
const DEFAULT_MODEL_KEY = 'anvilly_default_model';
const THEME_MODE_KEY = 'anvilly_theme_mode';
const NOTIFICATION_PREFS_KEY = 'anvilly_notification_prefs';

export interface StoredNotificationPrefs {
  buildComplete: boolean;
  buildFailed: boolean;
  agentDone: boolean;
}

// Web fallback memory cache if run on web simulator
let memoryStorage: Record<string, string> = {};

export const secureStore = {
  async getToken(): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        return localStorage.getItem(TOKEN_KEY) || memoryStorage[TOKEN_KEY] || null;
      }
      return await SecureStore.getItemAsync(TOKEN_KEY);
    } catch (e) {
      console.warn('[secureStore] getToken error:', e);
      return null;
    }
  },

  async setToken(token: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        localStorage.setItem(TOKEN_KEY, token);
        memoryStorage[TOKEN_KEY] = token;
        return;
      }
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } catch (e) {
      console.warn('[secureStore] setToken error:', e);
    }
  },

  async deleteToken(): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        localStorage.removeItem(TOKEN_KEY);
        delete memoryStorage[TOKEN_KEY];
        return;
      }
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch (e) {
      console.warn('[secureStore] deleteToken error:', e);
    }
  },

  async getUser<T>(): Promise<T | null> {
    try {
      let raw: string | null = null;
      if (Platform.OS === 'web') {
        raw = localStorage.getItem(USER_KEY) || memoryStorage[USER_KEY] || null;
      } else {
        raw = await SecureStore.getItemAsync(USER_KEY);
      }
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  async setUser(user: any): Promise<void> {
    try {
      const serialized = JSON.stringify(user);
      if (Platform.OS === 'web') {
        localStorage.setItem(USER_KEY, serialized);
        memoryStorage[USER_KEY] = serialized;
        return;
      }
      await SecureStore.setItemAsync(USER_KEY, serialized);
    } catch (e) {
      console.warn('[secureStore] setUser error:', e);
    }
  },

  async clearAll(): Promise<void> {
    await this.deleteToken();
    try {
      if (Platform.OS === 'web') {
        localStorage.removeItem(USER_KEY);
        delete memoryStorage[USER_KEY];
      } else {
        await SecureStore.deleteItemAsync(USER_KEY);
      }
    } catch (e) {
      console.warn('[secureStore] clearAll error:', e);
    }
  },

  async hasCompletedOnboarding(): Promise<boolean> {
    try {
      if (Platform.OS === 'web') {
        return (localStorage.getItem(ONBOARDING_KEY) || memoryStorage[ONBOARDING_KEY]) === 'true';
      }
      const val = await SecureStore.getItemAsync(ONBOARDING_KEY);
      return val === 'true';
    } catch {
      return false;
    }
  },

  async setCompletedOnboarding(completed: boolean = true): Promise<void> {
    try {
      const val = completed ? 'true' : 'false';
      if (Platform.OS === 'web') {
        localStorage.setItem(ONBOARDING_KEY, val);
        memoryStorage[ONBOARDING_KEY] = val;
        return;
      }
      await SecureStore.setItemAsync(ONBOARDING_KEY, val);
    } catch (e) {
      console.warn('[secureStore] setCompletedOnboarding error:', e);
    }
  },

  async getHapticsEnabled(): Promise<boolean> {
    try {
      if (Platform.OS === 'web') {
        const val = localStorage.getItem(HAPTICS_KEY) || memoryStorage[HAPTICS_KEY];
        return val !== 'false';
      }
      const val = await SecureStore.getItemAsync(HAPTICS_KEY);
      return val !== 'false';
    } catch {
      return true;
    }
  },

  async setHapticsEnabled(enabled: boolean): Promise<void> {
    try {
      const val = enabled ? 'true' : 'false';
      if (Platform.OS === 'web') {
        localStorage.setItem(HAPTICS_KEY, val);
        memoryStorage[HAPTICS_KEY] = val;
        return;
      }
      await SecureStore.setItemAsync(HAPTICS_KEY, val);
    } catch (e) {
      console.warn('[secureStore] setHapticsEnabled error:', e);
    }
  },

  async getDefaultModel(): Promise<string> {
    try {
      if (Platform.OS === 'web') {
        return localStorage.getItem(DEFAULT_MODEL_KEY) || memoryStorage[DEFAULT_MODEL_KEY] || 'claude-3-7-sonnet';
      }
      const val = await SecureStore.getItemAsync(DEFAULT_MODEL_KEY);
      return val || 'claude-3-7-sonnet';
    } catch {
      return 'claude-3-7-sonnet';
    }
  },

  async setDefaultModel(model: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        localStorage.setItem(DEFAULT_MODEL_KEY, model);
        memoryStorage[DEFAULT_MODEL_KEY] = model;
        return;
      }
      await SecureStore.setItemAsync(DEFAULT_MODEL_KEY, model);
    } catch (e) {
      console.warn('[secureStore] setDefaultModel error:', e);
    }
  },

  async getThemeMode(): Promise<'system' | 'light' | 'dark'> {
    try {
      if (Platform.OS === 'web') {
        return (localStorage.getItem(THEME_MODE_KEY) || memoryStorage[THEME_MODE_KEY] || 'dark') as any;
      }
      const val = await SecureStore.getItemAsync(THEME_MODE_KEY);
      return (val || 'dark') as any;
    } catch {
      return 'dark';
    }
  },

  async setThemeMode(mode: 'system' | 'light' | 'dark'): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        localStorage.setItem(THEME_MODE_KEY, mode);
        memoryStorage[THEME_MODE_KEY] = mode;
        return;
      }
      await SecureStore.setItemAsync(THEME_MODE_KEY, mode);
    } catch (e) {
      console.warn('[secureStore] setThemeMode error:', e);
    }
  },

  async getNotificationPrefs(): Promise<StoredNotificationPrefs | null> {
    try {
      const raw =
        Platform.OS === 'web'
          ? localStorage.getItem(NOTIFICATION_PREFS_KEY) || memoryStorage[NOTIFICATION_PREFS_KEY]
          : await SecureStore.getItemAsync(NOTIFICATION_PREFS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return {
        buildComplete: typeof parsed.buildComplete === 'boolean' ? parsed.buildComplete : true,
        buildFailed: typeof parsed.buildFailed === 'boolean' ? parsed.buildFailed : true,
        agentDone: typeof parsed.agentDone === 'boolean' ? parsed.agentDone : true,
      };
    } catch {
      return null;
    }
  },

  async setNotificationPrefs(prefs: StoredNotificationPrefs): Promise<void> {
    try {
      const json = JSON.stringify(prefs);
      if (Platform.OS === 'web') {
        localStorage.setItem(NOTIFICATION_PREFS_KEY, json);
        memoryStorage[NOTIFICATION_PREFS_KEY] = json;
        return;
      }
      await SecureStore.setItemAsync(NOTIFICATION_PREFS_KEY, json);
    } catch (e) {
      console.warn('[secureStore] setNotificationPrefs error:', e);
    }
  },
};
