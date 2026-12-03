import { create } from 'zustand';
import { secureStore } from '../lib/secure-store';
import { request, config } from '../lib/api';
import {
  signInWithDirectOAuth,
  signInWithGoogleNative,
  signOutGoogleNative,
} from '../lib/oauth';
import { useBuildStore } from './build-store';
import { useNotificationStore } from './notification-store';
import { useProjectStore } from './project-store';
import { useChatStore } from './chat-store';
import { offlineQueue } from '../lib/queue';
import { clearUserCache } from '../lib/storage';
import type { OAuthProvider } from '../components/auth/SocialAuthButtons';

export interface User {
  id: string;
  email: string;
  image?: string | null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;
  oauthProvider: OAuthProvider | null;
  error: string | null;

  hydrate: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string) => Promise<boolean>;
  oauthLogin: (provider: OAuthProvider) => Promise<boolean>;
  setAuthError: (message: string | null) => void;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  hasCompletedOnboarding: false,
  oauthProvider: null,
  error: null,

  hydrate: async () => {
    try {
      const [token, user] = await Promise.all([
        secureStore.getToken(),
        secureStore.getUser<User>(),
      ]);

      if (token && user) {
        set({
          token,
          user,
          isAuthenticated: true,
          hasCompletedOnboarding: true,
          isLoading: false,
          error: null,
        });
      } else {
        set({
          token: null,
          user: null,
          isAuthenticated: false,
          hasCompletedOnboarding: false,
          isLoading: false,
        });
      }
    } catch {
      set({
        token: null,
        user: null,
        isAuthenticated: false,
        hasCompletedOnboarding: false,
        isLoading: false,
      });
    }
  },

  completeOnboarding: async () => {
    set({ hasCompletedOnboarding: true });
  },

  login: async (email: string, password: string) => {
    set({ error: null });
    try {
      const { data } = await request<{
        success: boolean;
        token: string;
        user: User;
        message?: string;
      }>({
        endpoint: '/api/auth/mobile-login',
        baseUrl: config.webUrl,
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (data.success && data.token) {
        await secureStore.setToken(data.token);
        await secureStore.setUser(data.user);

        set({
          token: data.token,
          user: data.user,
          isAuthenticated: true,
          hasCompletedOnboarding: true,
          error: null,
        });
        return true;
      }

      set({ error: data.message || 'Login failed' });
      return false;
    } catch (err: any) {
      set({ error: err.message || 'Unable to connect to server' });
      return false;
    }
  },

  register: async (email: string, password: string) => {
    set({ error: null });
    try {
      await request<{ message?: string }>({
        endpoint: '/api/auth/register',
        baseUrl: config.webUrl,
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      return await get().login(email, password);
    } catch (err: any) {
      set({ error: err.message || 'Registration failed' });
      return false;
    }
  },

  oauthLogin: async (provider: OAuthProvider) => {
    if (get().oauthProvider) return false;

    set({ oauthProvider: provider, error: null });
    try {
      let endpoint: string;
      let payload: Record<string, unknown>;

      if (provider === 'google') {
        const googleRes = await signInWithGoogleNative();
        if (googleRes.cancelled) {
          set({ oauthProvider: null });
          return false;
        }
        endpoint = '/api/auth/oauth/google';
        payload = { idToken: googleRes.idToken };
      } else {
        const oauthRes = await signInWithDirectOAuth(provider);
        if (oauthRes.cancelled) {
          set({ oauthProvider: null });
          return false;
        }
        endpoint = `/api/auth/oauth/${provider}`;
        payload = {
          code: oauthRes.code,
          redirectUri: oauthRes.redirectUri,
          ...(oauthRes.codeVerifier ? { codeVerifier: oauthRes.codeVerifier } : {}),
        };
      }

      const { data } = await request<{
        success: boolean;
        token: string;
        user: User;
        message?: string;
      }>({
        endpoint,
        baseUrl: config.backendUrl,
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (data.success && data.token && data.user) {
        await secureStore.setToken(data.token);
        await secureStore.setUser(data.user);
        await secureStore.setCompletedOnboarding(true);

        set({
          token: data.token,
          user: data.user,
          isAuthenticated: true,
          hasCompletedOnboarding: true,
          oauthProvider: null,
          error: null,
        });
        return true;
      }

      set({
        oauthProvider: null,
        error: data.message || 'Sign in failed. Please try again.',
      });
      return false;
    } catch (err: any) {
      set({
        oauthProvider: null,
        error: err?.message || 'Unable to complete sign in.',
      });
      return false;
    }
  },

  setAuthError: (error) => set({ error }),

  logout: async () => {
    await useNotificationStore.getState().unregisterDeviceToken();
    await Promise.all([secureStore.clearAll(), signOutGoogleNative()]);
    offlineQueue.clear();
    clearUserCache();
    useNotificationStore.getState().reset();
    useProjectStore.getState().reset();
    useChatStore.getState().reset();
    useBuildStore.setState({
      builds: [],
      cachedProjectId: null,
      isStale: false,
      lastFetchedAt: null,
      expoToken: null,
      isLoadingBuilds: false,
      isTriggeringBuild: false,
      cancelingBuildId: null,
      buildError: null,
      isLoadingToken: false,
      isSavingToken: false,
      isDeletingToken: false,
      tokenError: null,
    });
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      hasCompletedOnboarding: false,
      oauthProvider: null,
      error: null,
    });
  },

  clearError: () => set({ error: null }),
}));
