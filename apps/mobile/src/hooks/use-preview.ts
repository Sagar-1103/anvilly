import { useState, useEffect, useCallback, useRef } from 'react';
import { request, config } from '../lib/api';
import { networkManager } from '../lib/network';
import { useChatStore } from '../stores/chat-store';
import { useNetwork } from './use-network';

interface UsePreviewOptions {
  projectId: string;
  template?: string;
  initialUrl?: string | null;
  initialTunnelUrl?: string | null;
  initialExpoUrl?: string | null;
  isActive?: boolean;
  refreshTick?: number;
}

export function usePreview({
  projectId,
  template,
  initialUrl,
  initialTunnelUrl,
  initialExpoUrl,
  isActive = true,
  refreshTick = 0,
}: UsePreviewOptions) {
  const [url, setUrl] = useState<string | null>(initialUrl || null);
  const [tunnelUrl, setTunnelUrl] = useState<string | null>(
    initialTunnelUrl || null
  );
  const [expoUrl, setExpoUrl] = useState<string | null>(initialExpoUrl || null);
  const [isLoading, setIsLoading] = useState(false);
  const [isWaking, setIsWaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isConnected } = useNetwork();
  const wasOfflineRef = useRef(!isConnected);
  const lastHandledTickRef = useRef(refreshTick);

  useEffect(() => {
    if (initialUrl) setUrl((prev) => initialUrl || prev);
  }, [initialUrl]);

  useEffect(() => {
    if (initialTunnelUrl) setTunnelUrl((prev) => initialTunnelUrl || prev);
  }, [initialTunnelUrl]);

  useEffect(() => {
    if (initialExpoUrl) setExpoUrl((prev) => initialExpoUrl || prev);
  }, [initialExpoUrl]);

  const pingAndLoad = useCallback(
    async (isManualRefresh = false) => {
      if (!projectId) return;
      if (!networkManager.getIsOnline()) {
        setIsLoading(false);
        setIsWaking(false);
        return;
      }

      setIsLoading(true);
      setIsWaking(true);
      setError(null);

      try {
        const { data } = await request<{
          success: boolean;
          url?: string;
          expoUrl?: string;
          tunnelUrl?: string;
          message?: string;
        }>({
          endpoint: `/api/projects/ping/${projectId}`,
          baseUrl: config.backendUrl,
          method: 'GET',
        });

        if (data) {
          if (data.url) setUrl(data.url);
          if (data.tunnelUrl) setTunnelUrl(data.tunnelUrl);
          if (data.expoUrl) setExpoUrl(data.expoUrl);
          if (data.url || data.tunnelUrl || data.expoUrl) {
            useChatStore.getState().updateLocalProjectDetails({
              ...(data.url ? { url: data.url } : {}),
              ...(data.tunnelUrl ? { tunnelUrl: data.tunnelUrl } : {}),
              ...(data.expoUrl ? { expoUrl: data.expoUrl } : {}),
            });
          }
        }
      } catch (err: any) {
        // If we already have a URL and it's a refresh, don't wipe it completely
        if (!url && !tunnelUrl) {
          setError(
            err.message ||
              'Could not connect to sandbox. Dev server may be starting up.'
          );
        }
      } finally {
        setIsLoading(false);
        setIsWaking(false);
      }
    },
    [projectId, url, tunnelUrl]
  );

  useEffect(() => {
    if (!isConnected) {
      wasOfflineRef.current = true;
      return;
    }

    if (!isActive) {
      return;
    }

    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      if (!url && !tunnelUrl) {
        void pingAndLoad();
      }
      return;
    }

    if (!url && !tunnelUrl && isConnected) {
      void pingAndLoad();
    }
  }, [projectId, isConnected, isActive]);

  useEffect(() => {
    if (refreshTick <= lastHandledTickRef.current) return;
    if (!isActive || !isConnected) return;

    lastHandledTickRef.current = refreshTick;
    if (!url && !tunnelUrl) {
      void pingAndLoad();
    } else if (template === 'node_react_native_expo') {
      void pingAndLoad(true);
    }
  }, [refreshTick, isActive, isConnected, url, tunnelUrl, template, pingAndLoad]);

  return {
    url,
    tunnelUrl,
    expoUrl,
    isLoading,
    isWaking,
    error,
    refreshPreview: () => pingAndLoad(true),
  };
}
