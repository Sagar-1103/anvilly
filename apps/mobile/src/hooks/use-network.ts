import { useNetworkStore } from '../lib/network';

export function useNetwork() {
  const isConnected = useNetworkStore((s) => s.isConnected);
  const connectionType = useNetworkStore((s) => s.connectionType);
  const isInitialized = useNetworkStore((s) => s.isInitialized);

  return {
    isConnected,
    connectionType,
    isInitialized,
  };
}
