import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useBuildStore } from '../stores/build-store';
import { useNetwork } from './use-network';
import { useAppState } from './use-app-state';

const POLL_INTERVAL_MS = 10_000; // 10 seconds

export function useBuilds(projectId: string) {
  const {
    builds,
    isStale,
    lastFetchedAt,
    isLoadingBuilds,
    isTriggeringBuild,
    cancelingBuildId,
    buildError,
    expoToken,
    isLoadingToken,
    isSavingToken,
    isDeletingToken,
    tokenError,
    fetchExpoToken,
    saveExpoToken,
    deleteExpoToken,
    fetchBuilds,
    triggerBuild,
    cancelBuild,
    clearBuildError,
  } = useBuildStore();

  const { isConnected } = useNetwork();
  const [isForeground, setIsForeground] = useState(
    () => AppState.currentState === 'active'
  );
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wasOfflineRef = useRef(!isConnected);

  const stopPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const startPolling = () => {
    stopPolling();
    intervalRef.current = setInterval(() => {
      fetchBuilds(projectId, true);
    }, POLL_INTERVAL_MS);
  };

  useAppState(
    () => {
      setIsForeground(true);
      if (projectId && isConnected) {
        void fetchBuilds(projectId, true);
      }
    },
    () => {
      setIsForeground(false);
      stopPolling();
    }
  );

  // Initial load
  useEffect(() => {
    if (!projectId) return;

    fetchExpoToken();
    fetchBuilds(projectId);

    return () => {
      stopPolling();
    };
  }, [projectId]);

  // Reload builds and token when returning online
  useEffect(() => {
    if (!isConnected) {
      wasOfflineRef.current = true;
      return;
    }
    if (wasOfflineRef.current && projectId) {
      wasOfflineRef.current = false;
      void fetchExpoToken();
      void fetchBuilds(projectId, true);
    }
  }, [isConnected, projectId, fetchExpoToken, fetchBuilds]);

  // Monitor active builds, foreground state, and connectivity before polling
  useEffect(() => {
    const hasActiveBuild = builds.some(
      (b) => b.status === 'QUEUED' || b.status === 'IN_PROGRESS'
    );

    if (hasActiveBuild && isForeground && isConnected) {
      if (!intervalRef.current) {
        startPolling();
      }
    } else {
      stopPolling();
    }
  }, [builds, isForeground, isConnected, projectId]);

  return {
    builds,
    isStale,
    lastFetchedAt,
    isLoadingBuilds,
    isTriggeringBuild,
    cancelingBuildId,
    buildError,
    expoToken,
    isLoadingToken,
    isSavingToken,
    isDeletingToken,
    tokenError,
    fetchExpoToken,
    saveExpoToken,
    deleteExpoToken,
    triggerBuild: (type: 'APK' | 'AAB') => triggerBuild(projectId, type),
    cancelBuild: (buildId: string) => cancelBuild(projectId, buildId),
    refresh: () => fetchBuilds(projectId),
    clearBuildError,
  };
}
