import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { config, request } from './api';
import { networkManager } from './network';
import { CACHE_KEYS, mmkv } from './storage';

interface CachedProjectDetail {
  url?: string;
  tunnelUrl?: string;
  expoUrl?: string;
}

export async function shareWebProject(options: {
  projectId: string;
  title?: string | null;
  initialUrl?: string | null;
  onUrlResolved?: (details: CachedProjectDetail) => void;
}): Promise<{
  status: 'shared' | 'copied' | 'not_ready' | 'offline';
  url?: string;
}> {
  const cachedDetail = mmkv.getObject<CachedProjectDetail>(
    CACHE_KEYS.projectDetail(options.projectId)
  );
  let rawUrl =
    options.initialUrl || cachedDetail?.url || cachedDetail?.tunnelUrl || null;

  if (!rawUrl && networkManager.getIsOnline()) {
    try {
      const { data } = await request<{
        success: boolean;
        url?: string;
        expoUrl?: string;
        tunnelUrl?: string;
      }>({
        endpoint: `/api/projects/ping/${options.projectId}`,
        baseUrl: config.backendUrl,
        method: 'GET',
      });
      if (data?.url) {
        rawUrl = data.url;
        const resolved = {
          url: data.url,
          ...(data.tunnelUrl ? { tunnelUrl: data.tunnelUrl } : {}),
          ...(data.expoUrl ? { expoUrl: data.expoUrl } : {}),
        };
        mmkv.setObject(CACHE_KEYS.projectDetail(options.projectId), {
          ...cachedDetail,
          ...resolved,
        });
        options.onUrlResolved?.(resolved);
      }
    } catch {}
  }

  if (!rawUrl) {
    return { status: networkManager.getIsOnline() ? 'not_ready' : 'offline' };
  }

  const safeUrl =
    rawUrl.startsWith('http://') && rawUrl.includes('.e2b.app')
      ? rawUrl.replace(/^http:\/\//i, 'https://')
      : rawUrl;

  if (Platform.OS === 'web') {
    await Clipboard.setStringAsync(safeUrl);
    return { status: 'copied', url: safeUrl };
  }

  await Share.share(
    Platform.OS === 'ios'
      ? { title: options.title || 'Anvilly Web App', url: safeUrl }
      : { title: options.title || 'Anvilly Web App', message: safeUrl }
  );

  return { status: 'shared', url: safeUrl };
}
