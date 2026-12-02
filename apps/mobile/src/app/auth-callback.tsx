import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useAuthStore } from '../stores/auth-store';
import { Colors } from '../constants/theme';

WebBrowser.maybeCompleteAuthSession();

// Handles deep-link fallback if OS routes anvilly://auth-callback directly
export default function AuthCallbackScreen() {
  const { isAuthenticated, oauthProvider } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/(tabs)' as any);
      return;
    }

    if (!oauthProvider) {
      router.replace('/(auth)' as any);
    }
  }, [isAuthenticated, oauthProvider]);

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
