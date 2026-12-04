import { useEffect } from 'react';
import { canRunOtaUpdates, useUpdateStore } from '../lib/updates';
import { useNetwork } from './use-network';
import { useAppState } from './use-app-state';

const AUTO_CHECK_COOLDOWN_MS = 30 * 60 * 1000;

export function useOtaUpdates(isReady: boolean) {
  const { isConnected } = useNetwork();
  const checkForUpdate = useUpdateStore((s) => s.checkForUpdate);

  // Initial check once app startup hydration completes
  useEffect(() => {
    if (!isReady || !isConnected || !canRunOtaUpdates()) return;
    void checkForUpdate();
  }, [isReady, isConnected, checkForUpdate]);

  // Re-check periodically when returning to foreground
  useAppState(() => {
    if (!isReady || !isConnected || !canRunOtaUpdates()) return;
    const { lastCheckedAt, isUpdateReady } = useUpdateStore.getState();
    if (isUpdateReady) return;

    const isCooledDown =
      lastCheckedAt === null ||
      Date.now() - lastCheckedAt > AUTO_CHECK_COOLDOWN_MS;
    if (isCooledDown) {
      void checkForUpdate();
    }
  });
}
