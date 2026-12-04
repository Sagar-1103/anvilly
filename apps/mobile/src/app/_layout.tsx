import React, { useEffect, useRef, useState } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { ActivityIndicator, View, StyleSheet, Image } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { useAuthStore } from '../stores/auth-store';
import { useThemeStore } from '../stores/theme-store';
import { useProjectStore } from '../stores/project-store';
import { useTheme } from '../hooks/use-theme';
import { Colors } from '../constants/theme';
import { useNotificationListeners } from '../hooks/use-notifications';
import { useNetwork } from '../hooks/use-network';
import { useAppState } from '../hooks/use-app-state';
import { useOtaUpdates } from '../hooks/use-ota-updates';
import { networkManager } from '../lib/network';
import { offlineQueue } from '../lib/queue';
import { NotificationBanner } from '../components/ui/NotificationBanner';
import { OfflineBanner } from '../components/shared/OfflineBanner';
import { UpdateModal } from '../components/shared/UpdateModal';
import { AnimatedSplashOverlay } from '../components/shared/AnimatedSplashOverlay';

const STALE_PROJECT_REFRESH_MS = 60 * 60 * 1000;

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { isAuthenticated, isLoading, hasCompletedOnboarding, hydrate } = useAuthStore();
  const segments = useSegments();
  const { colors } = useTheme();
  const { isConnected } = useNetwork();
  const [showSplashOverlay, setShowSplashOverlay] = useState(true);
  const prevConnectedRef = useRef(isConnected);
  const didStartupFlushRef = useRef(false);

  useNotificationListeners();
  useOtaUpdates(!isLoading);

  useEffect(() => {
    networkManager.start();
    return () => {
      networkManager.stop();
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      didStartupFlushRef.current = false;
      return;
    }
    if (!isLoading && isConnected && !didStartupFlushRef.current) {
      didStartupFlushRef.current = true;
      void offlineQueue.processQueue();
    }
  }, [isAuthenticated, isLoading, isConnected]);

  useEffect(() => {
    const wasOffline = !prevConnectedRef.current;
    prevConnectedRef.current = isConnected;

    if (wasOffline && isConnected && isAuthenticated && !isLoading) {
      void offlineQueue.processQueue();
      const { isStale, lastFetchedAt, fetchProjects } = useProjectStore.getState();
      const isAged =
        lastFetchedAt !== null &&
        Date.now() - lastFetchedAt > STALE_PROJECT_REFRESH_MS;
      if (isStale || isAged) {
        void fetchProjects(true);
      }
    }
  }, [isConnected, isAuthenticated, isLoading]);

  useAppState(() => {
    if (!isAuthenticated || isLoading || !networkManager.getIsOnline()) return;

    void offlineQueue.processQueue();
    const { isStale, lastFetchedAt, fetchProjects } = useProjectStore.getState();
    const isAged =
      lastFetchedAt !== null &&
      Date.now() - lastFetchedAt > STALE_PROJECT_REFRESH_MS;
    if (isStale || isAged) {
      void fetchProjects(true);
    }
  });

  useEffect(() => {
    Promise.all([hydrate(), useThemeStore.getState().hydrateTheme()]).then(() => {
      SplashScreen.hideAsync().catch(() => {});
    });
  }, [hydrate]);

  useEffect(() => {
    if (isLoading) return;

    const inOnboardingGroup = segments[0] === '(onboarding)';
    const inAuthGroup = segments[0] === '(auth)';
    const inAuthCallback = (segments[0] as string) === 'auth-callback';

    if (inAuthCallback) return;

    if (!hasCompletedOnboarding && !inOnboardingGroup) {
      router.replace('/(onboarding)' as any);
    } else if (hasCompletedOnboarding && inOnboardingGroup) {
      if (isAuthenticated) {
        router.replace('/(tabs)' as any);
      } else {
        router.replace('/(auth)' as any);
      }
    } else if (hasCompletedOnboarding && !isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)' as any);
    } else if (hasCompletedOnboarding && isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)' as any);
    }
  }, [isAuthenticated, isLoading, hasCompletedOnboarding, segments]);

  if (isLoading) {
    return (
      <View style={styles.splashContainer}>
        <Image
          source={require('../../assets/images/splash-icon.png')}
          style={styles.splashLogo}
        />
        <ActivityIndicator
          size="small"
          color="#FFFFFF"
          style={styles.splashSpinner}
        />
      </View>
    );
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="project/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="project/[id]/builds" options={{ headerShown: false }} />
      </Stack>
      <OfflineBanner />
      <NotificationBanner />
      <UpdateModal />
      {showSplashOverlay && (
        <AnimatedSplashOverlay onFinished={() => setShowSplashOverlay(false)} />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#111114',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    width: 110,
    height: 110,
    resizeMode: 'contain',
    marginBottom: 16,
  },
  splashSpinner: {
    marginTop: 8,
  },
});
