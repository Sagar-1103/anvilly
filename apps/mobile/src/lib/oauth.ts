import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import type * as GoogleSignInModule from '@react-native-google-signin/google-signin';

WebBrowser.maybeCompleteAuthSession();

type GoogleModule = typeof GoogleSignInModule;

let googleConfigured = false;

function getGoogleModule(): GoogleModule | null {
  if (Constants.appOwnership === 'expo') {
    return null;
  }
  try {
    return require('@react-native-google-signin/google-signin') as GoogleModule;
  } catch {
    return null;
  }
}

export async function signInWithGoogleNative(): Promise<
  { cancelled: true } | { cancelled: false; idToken: string }
> {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

  if (!webClientId) {
    throw new Error('Google Sign-In is not configured (missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID).');
  }

  const google = getGoogleModule();
  if (!google) {
    throw new Error('Native Google Sign-In requires a Development Build (not Expo Go).');
  }

  const {
    GoogleSignin,
    isSuccessResponse,
    isCancelledResponse,
    isErrorWithCode,
    statusCodes,
  } = google;

  if (!googleConfigured) {
    GoogleSignin.configure({
      webClientId,
      ...(iosClientId ? { iosClientId } : {}),
    });
    googleConfigured = true;
  }

  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Clear any cached Google session so Android always opens the account picker
    try {
      await GoogleSignin.signOut();
    } catch {
      // Ignore if no Google account was previously cached
    }
    const response = await GoogleSignin.signIn();

    if (isCancelledResponse(response)) {
      return { cancelled: true };
    }

    if (!isSuccessResponse(response) || !response.data.idToken) {
      throw new Error('Google Sign-In did not return an ID token.');
    }

    return { cancelled: false, idToken: response.data.idToken };
  } catch (err: any) {
    if (isErrorWithCode(err)) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED) {
        return { cancelled: true };
      }
      if (err.code === statusCodes.IN_PROGRESS) {
        return { cancelled: true };
      }
      if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('Google Play Services is unavailable on this device.');
      }
    }
    throw new Error(err?.message || 'Google Sign-In failed.');
  }
}

export async function signOutGoogleNative(): Promise<void> {
  const google = getGoogleModule();
  if (!google) return;
  try {
    await google.GoogleSignin.signOut();
  } catch {
    // Ignore if user wasn't signed in with Google
  }
}

interface DirectProviderConfig {
  clientId?: string;
  authorizationEndpoint: string;
  scopes: string[];
  usePKCE: boolean;
  extraParams?: Record<string, string>;
}

const PROVIDER_CONFIGS: Record<'github' | 'discord', DirectProviderConfig> = {
  github: {
    clientId: process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID,
    authorizationEndpoint: 'https://github.com/login/oauth/authorize',
    scopes: ['read:user', 'user:email'],
    usePKCE: false,
  },
  discord: {
    clientId: process.env.EXPO_PUBLIC_DISCORD_CLIENT_ID,
    authorizationEndpoint: 'https://discord.com/api/oauth2/authorize',
    scopes: ['identify', 'email'],
    usePKCE: true,
    extraParams: { prompt: 'consent' },
  },
};

export async function signInWithDirectOAuth(
  provider: 'github' | 'discord'
): Promise<
  | { cancelled: true }
  | { cancelled: false; code: string; redirectUri: string; codeVerifier?: string }
> {
  const cfg = PROVIDER_CONFIGS[provider];
  if (!cfg.clientId) {
    throw new Error(
      `${provider === 'github' ? 'GitHub' : 'Discord'} Sign-In is not configured.`
    );
  }

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'anvilly',
    path: 'auth-callback',
  });

  const authRequest = new AuthSession.AuthRequest({
    clientId: cfg.clientId,
    scopes: cfg.scopes,
    redirectUri,
    usePKCE: cfg.usePKCE,
    ...(cfg.extraParams ? { extraParams: cfg.extraParams } : {}),
  });

  const result = await authRequest.promptAsync(
    { authorizationEndpoint: cfg.authorizationEndpoint },
    { preferEphemeralSession: true }
  );

  if (result.type === 'cancel' || result.type === 'dismiss') {
    return { cancelled: true };
  }

  if (result.type === 'error') {
    const errCode = result.params?.error;
    if (errCode === 'access_denied') {
      return { cancelled: true };
    }
    throw new Error(
      result.params?.error_description || 'Authentication failed. Please try again.'
    );
  }

  if (result.type !== 'success' || !result.params?.code) {
    throw new Error('Could not complete sign in. Please try again.');
  }

  return {
    cancelled: false,
    code: result.params.code,
    redirectUri,
    ...(authRequest.codeVerifier ? { codeVerifier: authRequest.codeVerifier } : {}),
  };
}
