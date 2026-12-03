import { Platform } from 'react-native';
import { createMMKV, type MMKV } from 'react-native-mmkv';

interface StorageBackend {
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
  remove: (key: string) => void;
  getAllKeys: () => string[];
  clearAll: () => void;
  getByteSize: () => number;
}

const memoryMap = new Map<string, string>();
const WEB_PREFIX = 'anvilly_cache:';

let cachedBackend: StorageBackend | null = null;

function createFallbackBackend(): StorageBackend {
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    return {
      getString: (key) => localStorage.getItem(WEB_PREFIX + key) ?? undefined,
      set: (key, value) => {
        try {
          localStorage.setItem(WEB_PREFIX + key, value);
        } catch {}
      },
      remove: (key) => {
        try {
          localStorage.removeItem(WEB_PREFIX + key);
        } catch {}
      },
      getAllKeys: () => {
        const keys: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(WEB_PREFIX)) {
            keys.push(k.slice(WEB_PREFIX.length));
          }
        }
        return keys;
      },
      clearAll: () => {
        for (const key of createFallbackBackend().getAllKeys()) {
          localStorage.removeItem(WEB_PREFIX + key);
        }
      },
      getByteSize: () => {
        let bytes = 0;
        for (const key of createFallbackBackend().getAllKeys()) {
          bytes += (localStorage.getItem(WEB_PREFIX + key) || '').length * 2;
        }
        return bytes;
      },
    };
  }

  return {
    getString: (key) => memoryMap.get(key),
    set: (key, value) => memoryMap.set(key, value),
    remove: (key) => {
      memoryMap.delete(key);
    },
    getAllKeys: () => Array.from(memoryMap.keys()),
    clearAll: () => memoryMap.clear(),
    getByteSize: () => {
      let bytes = 0;
      for (const value of memoryMap.values()) {
        bytes += value.length * 2;
      }
      return bytes;
    },
  };
}

function getBackend(): StorageBackend {
  if (cachedBackend) return cachedBackend;

  if (Platform.OS !== 'web') {
    try {
      const mmkvInstance: MMKV = createMMKV({ id: 'anvilly-cache' });
      cachedBackend = {
        getString: (key) => mmkvInstance.getString(key),
        set: (key, value) => mmkvInstance.set(key, value),
        remove: (key) => {
          mmkvInstance.remove(key);
        },
        getAllKeys: () => mmkvInstance.getAllKeys(),
        clearAll: () => mmkvInstance.clearAll(),
        getByteSize: () => mmkvInstance.byteSize,
      };
      return cachedBackend;
    } catch (err) {
      // Falls back safely if native NitroModules binary is not present yet
      console.warn('[storage] MMKV unavailable, using memory fallback:', err);
    }
  }

  cachedBackend = createFallbackBackend();
  return cachedBackend;
}

export const CACHE_KEYS = {
  projects: 'cache:projects',
  projectDetail: (id: string) => `cache:project:${id}`,
  chatHistory: (id: string) => `cache:chat:${id}`,
  builds: (id: string) => `cache:builds:${id}`,
  lastFetchTime: (scope: string) => `cache:time:${scope}`,
  offlineQueue: 'cache:offline-queue',
  credentials: 'cache:credentials',
  modelPrefs: 'cache:model-prefs',
  expoToken: 'cache:expo-token',
};

export const mmkv = {
  getString(key: string): string | undefined {
    try {
      return getBackend().getString(key);
    } catch {
      return undefined;
    }
  },

  setString(key: string, value: string): void {
    try {
      getBackend().set(key, value);
    } catch (err) {
      console.warn('[storage] setString error:', err);
    }
  },

  getObject<T>(key: string): T | null {
    const raw = mmkv.getString(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  setObject(key: string, value: unknown): void {
    try {
      mmkv.setString(key, JSON.stringify(value));
    } catch (err) {
      console.warn('[storage] setObject error:', err);
    }
  },

  getTimestamp(scope: string): number | null {
    const raw = mmkv.getString(CACHE_KEYS.lastFetchTime(scope));
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  },

  setTimestamp(scope: string, ts = Date.now()): void {
    mmkv.setString(CACHE_KEYS.lastFetchTime(scope), String(ts));
  },

  remove(key: string): void {
    try {
      getBackend().remove(key);
    } catch {}
  },

  clearAll(): void {
    try {
      getBackend().clearAll();
    } catch {}
  },

  getStats(): { keyCount: number; byteSize: number } {
    try {
      const backend = getBackend();
      return {
        keyCount: backend.getAllKeys().length,
        byteSize: backend.getByteSize(),
      };
    } catch {
      return { keyCount: 0, byteSize: 0 };
    }
  },
};

export function invalidateProjectCache(projectId: string): void {
  mmkv.remove(CACHE_KEYS.projectDetail(projectId));
  mmkv.remove(CACHE_KEYS.chatHistory(projectId));
  mmkv.remove(CACHE_KEYS.builds(projectId));
  mmkv.remove(CACHE_KEYS.lastFetchTime(`chat:${projectId}`));
  mmkv.remove(CACHE_KEYS.lastFetchTime(`builds:${projectId}`));
}

export function clearUserCache(): void {
  mmkv.clearAll();
}
