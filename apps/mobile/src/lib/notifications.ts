import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { config, request } from './api';

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined';

export interface NotificationPayloadData {
  type?: 'build_complete' | 'build_failed' | 'agent_done' | 'agent_question' | string;
  projectId?: string;
  buildId?: string;
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      // Suppress OS heads-up banner in foreground; custom in-app banner handles it
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function setupAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync('builds', {
    name: 'Cloud Builds',
    description: 'Notifications when an EAS build finishes or fails',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync('agent', {
    name: 'AI Agent',
    description: 'Notifications when the AI agent finishes or needs your input',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
  });
}

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') return 'undetermined';
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return 'granted';
    if (status === 'denied') return 'denied';
    return 'undetermined';
  } catch {
    return 'undetermined';
  }
}

export async function registerForPushNotifications(): Promise<{
  token: string | null;
  status: NotificationPermissionState;
}> {
  if (Platform.OS === 'web') {
    return { token: null, status: 'undetermined' };
  }

  try {
    await setupAndroidNotificationChannels();

    const existing = await Notifications.getPermissionsAsync();
    let finalStatus = existing.status;

    if (finalStatus !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }

    const mappedStatus: NotificationPermissionState =
      finalStatus === 'granted'
        ? 'granted'
        : finalStatus === 'denied'
          ? 'denied'
          : 'undetermined';

    if (finalStatus !== 'granted') {
      return { token: null, status: mappedStatus };
    }

    if (!Device.isDevice && Platform.OS === 'ios') {
      console.warn('[notifications] Push tokens are unavailable on iOS Simulator.');
      return { token: null, status: mappedStatus };
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    if (!projectId) {
      console.warn('[notifications] Missing extra.eas.projectId; skipping token registration.');
      return { token: null, status: mappedStatus };
    }

    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    return { token: tokenRes.data, status: mappedStatus };
  } catch (err) {
    console.warn('[notifications] Failed to register push token:', err);
    const status = await getNotificationPermissionState();
    return { token: null, status };
  }
}

export async function unregisterPushNotifications(token: string): Promise<void> {
  if (!token) return;
  try {
    await request({
      endpoint: '/api/notifications/register',
      baseUrl: config.backendUrl,
      method: 'DELETE',
      body: JSON.stringify({ token }),
    });
  } catch (err) {
    console.warn('[notifications] Failed to unregister push token:', err);
  }
}

export function getNotificationRoute(data?: NotificationPayloadData): string {
  const projectId = typeof data?.projectId === 'string' ? data.projectId : undefined;
  const type = typeof data?.type === 'string' ? data.type : undefined;

  if (projectId && (type === 'build_complete' || type === 'build_failed')) {
    return `/project/${projectId}/builds`;
  }
  if (projectId) {
    return `/project/${projectId}`;
  }
  return '/(tabs)';
}

