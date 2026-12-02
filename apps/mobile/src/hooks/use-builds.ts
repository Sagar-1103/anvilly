import { useEffect, useRef } from 'react';
import { useBuildStore } from '../stores/build-store';

const POLL_INTERVAL_MS = 10_000; // 10 seconds

export function useBuilds(projectId: string) {
  const {
    builds,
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

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  // Initial load
  useEffect(() => {
    if (!projectId) return;

    fetchExpoToken();
    fetchBuilds(projectId);

    return () => {
      stopPolling();
    };
  }, [projectId]);

  // Monitor active builds to start or stop polling dynamically
  useEffect(() => {
    const hasActiveBuild = builds.some(
      (b) => b.status === 'QUEUED' || b.status === 'IN_PROGRESS'
    );

    if (hasActiveBuild) {
      if (!intervalRef.current) {
        startPolling();
      }
    } else {
      stopPolling();
    }
  }, [builds]);

  return {
    builds,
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
