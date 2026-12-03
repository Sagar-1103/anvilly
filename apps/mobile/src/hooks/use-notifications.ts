import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { router, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useAuthStore } from '../stores/auth-store';
import { useNotificationStore } from '../stores/notification-store';
import {
  getNotificationRoute,
  type NotificationPayloadData,
} from '../lib/notifications';

function isViewingNotificationTarget(
  pathname: string,
  data?: NotificationPayloadData
): boolean {
  const projectId = typeof data?.projectId === 'string' ? data.projectId : undefined;
  if (!projectId) return false;

  const targetRoute = getNotificationRoute(data);
  if (pathname === targetRoute) return true;

  // Also suppress build alerts if user is currently inside that project's workspace
  if (
    (data?.type === 'build_complete' || data?.type === 'build_failed') &&
    pathname === `/project/${projectId}`
  ) {
    return false;
  }

  return false;
}

export function useNotificationListeners() {
  const { isAuthenticated, isLoading } = useAuthStore();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const handledResponseIdsRef = useRef<Set<string>>(new Set());

  const lastNotificationResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (isLoading || !isAuthenticated || Platform.OS === 'web') return;

    const store = useNotificationStore.getState();
    void store.registerDeviceToken();
    void store.loadPreferences();
  }, [isAuthenticated, isLoading]);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void useNotificationStore.getState().refreshPermissionStatus();
      }
    });

    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body, data } = notification.request.content;
      const payload = (data ?? {}) as NotificationPayloadData;

      if (isViewingNotificationTarget(pathnameRef.current, payload)) {
        return;
      }

      useNotificationStore.getState().showBanner({
        title: title || 'Anvilly',
        body: body || '',
        type: typeof payload.type === 'string' ? payload.type : undefined,
        projectId: typeof payload.projectId === 'string' ? payload.projectId : undefined,
        buildId: typeof payload.buildId === 'string' ? payload.buildId : undefined,
      });
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const id = response.notification.request.identifier;
      if (handledResponseIdsRef.current.has(id)) return;
      handledResponseIdsRef.current.add(id);

      const payload = (response.notification.request.content.data ?? {}) as NotificationPayloadData;
      const target = getNotificationRoute(payload);
      useNotificationStore.getState().dismissBanner();
      router.push(target as any);
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, []);

  // Handle cold-start notification tap once auth hydration has settled
  useEffect(() => {
    if (isLoading || !isAuthenticated || Platform.OS === 'web') return;
    if (!lastNotificationResponse) return;
    if (
      lastNotificationResponse.actionIdentifier !==
      Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
      return;
    }

    const id = lastNotificationResponse.notification.request.identifier;
    if (handledResponseIdsRef.current.has(id)) return;
    handledResponseIdsRef.current.add(id);

    const payload = (lastNotificationResponse.notification.request.content.data ??
      {}) as NotificationPayloadData;
    const target = getNotificationRoute(payload);
    router.push(target as any);
  }, [isAuthenticated, isLoading, lastNotificationResponse]);
}
