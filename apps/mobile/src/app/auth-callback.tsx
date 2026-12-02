import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { formatOAuthError, useAuthStore } from '../stores/auth-store';
import { Colors } from '../constants/theme';

WebBrowser.maybeCompleteAuthSession();

export default function AuthCallbackScreen() {
  const { code, error } = useLocalSearchParams<{
    code?: string;
    error?: string;
  }>();
  const { isAuthenticated, exchangeOAuthCode, setAuthError } = useAuthStore();

  useEffect(() => {
    let cancelled = false;

    async function resolveCallback() {
      if (isAuthenticated) {
        router.replace('/(tabs)' as any);
        return;
      }

      if (typeof error === 'string' && error) {
        if (error !== 'cancelled' && error !== 'access_denied') {
          setAuthError(formatOAuthError(error));
        }
        router.replace('/(auth)' as any);
        return;
      }

      if (typeof code === 'string' && code) {
        const ok = await exchangeOAuthCode(code);
        if (cancelled) return;
        if (ok) {
          router.replace('/(tabs)' as any);
        } else {
          router.replace('/(auth)' as any);
        }
        return;
      }

      router.replace('/(auth)' as any);
    }

    resolveCallback();
    return () => {
      cancelled = true;
    };
  }, [code, error, isAuthenticated, exchangeOAuthCode, setAuthError]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="small" color={Colors.dark.text} />
      <Text style={styles.text}>Completing sign in...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  text: {
    fontSize: 13.5,
    fontWeight: '500',
    color: Colors.dark.textSecondary,
  },
});
