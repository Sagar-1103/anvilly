import { create } from 'zustand';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { secureStore } from '../lib/secure-store';
import { request, config } from '../lib/api';
import { useBuildStore } from './build-store';
import type { OAuthProvider } from '../components/auth/SocialAuthButtons';

WebBrowser.maybeCompleteAuthSession();

export interface User {
  id: string;
  email: string;
  image?: string | null;
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied: 'Sign in was cancelled.',
  oauth_not_configured: 'This sign-in provider is not configured yet.',
  oauth_state_expired: 'Sign-in session expired. Please try again.',
  oauth_code_missing: 'Missing sign-in code. Please try again.',
  oauth_callback_failed: 'Authentication failed. Please try again.',
};

export function formatOAuthError(errorCode: string): string {
  return OAUTH_ERROR_MESSAGES[errorCode] || 'Authentication failed. Please try again.';
}

let inFlightCodeExchange: Promise<boolean> | null = null;
let lastAttemptedCode: string | null = null;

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
  exchangeOAuthCode: (code: string) => Promise<boolean>;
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

  exchangeOAuthCode: async (code: string) => {
    const cleanCode = code.trim();
    if (!cleanCode) return false;

    if (get().isAuthenticated) return true;
    if (inFlightCodeExchange && lastAttemptedCode === cleanCode) {
      return inFlightCodeExchange;
    }

    lastAttemptedCode = cleanCode;
    const promise = (async () => {
      try {
        const { data } = await request<{
          success: boolean;
          token: string;
          user: User;
          message?: string;
        }>({
          endpoint: '/api/auth/oauth/exchange',
          baseUrl: config.backendUrl,
          method: 'POST',
          body: JSON.stringify({ code: cleanCode }),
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
          error: data.message || 'OAuth sign in failed. Please try again.',
        });
        return false;
      } catch (err: any) {
        set({
          oauthProvider: null,
          error: err?.message || 'Unable to complete OAuth sign in.',
        });
        return false;
      } finally {
        inFlightCodeExchange = null;
      }
    })();

    inFlightCodeExchange = promise;
    return promise;
  },

  oauthLogin: async (provider: OAuthProvider) => {
    if (get().oauthProvider) return false;

    set({ oauthProvider: provider, error: null });
    try {
      const redirectUri = Linking.createURL('auth-callback');
      const authUrl = `${config.backendUrl.replace(/\/$/, '')}/api/auth/oauth/start/${encodeURIComponent(
        provider
      )}?redirect_uri=${encodeURIComponent(redirectUri)}`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri, {
        preferEphemeralSession: true,
      });

      if (result.type === 'cancel' || result.type === 'dismiss') {
        set({ oauthProvider: null });
        return false;
      }

      if (result.type !== 'success' || !result.url) {
        set({
          oauthProvider: null,
          error: 'Could not complete sign in. Please try again.',
        });
        return false;
      }

      const parsed = Linking.parse(result.url);
      const code =
        typeof parsed.queryParams?.code === 'string'
          ? parsed.queryParams.code
          : undefined;
      const oauthError =
        typeof parsed.queryParams?.error === 'string'
          ? parsed.queryParams.error
          : undefined;

      if (oauthError) {
        if (oauthError === 'cancelled' || oauthError === 'access_denied') {
          set({ oauthProvider: null });
          return false;
        }
        set({
          oauthProvider: null,
          error: formatOAuthError(oauthError),
        });
        return false;
      }

      if (!code) {
        set({
          oauthProvider: null,
          error: 'Missing authorization code from sign-in response.',
        });
        return false;
      }

      return await get().exchangeOAuthCode(code);
    } catch (err: any) {
      set({
        oauthProvider: null,
        error: err?.message || 'Unable to launch browser sign in.',
      });
      return false;
    }
  },

  setAuthError: (error) => set({ error }),

  logout: async () => {
    await secureStore.clearAll();
    lastAttemptedCode = null;
    inFlightCodeExchange = null;
    useBuildStore.setState({
      builds: [],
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
