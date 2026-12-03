import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Wifi, WifiOff } from 'lucide-react-native';
import { useSegments } from 'expo-router';
import { useNetwork } from '../../hooks/use-network';
import { useTheme } from '../../hooks/use-theme';
import { useNotificationStore } from '../../stores/notification-store';
import { Radius, Spacing } from '../../constants/theme';

const RECONNECT_FLASH_MS = 1500;

export function OfflineBanner() {
  const { isConnected } = useNetwork();
  const segments = useSegments();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const activeNotification = useNotificationStore((s) => s.activeBanner);

  const [dismissed, setDismissed] = useState(false);
  const [showReconnected, setShowReconnected] = useState(false);
  const wasOfflineRef = useRef(false);

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-16);

  useEffect(() => {
    if (!isConnected) {
      wasOfflineRef.current = true;
      setDismissed(false);
      setShowReconnected(false);
      return;
    }

    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setDismissed(false);
      setShowReconnected(true);
      const timer = setTimeout(() => {
        setShowReconnected(false);
      }, RECONNECT_FLASH_MS);
      return () => clearTimeout(timer);
    }
  }, [isConnected]);

  const onProjectRoute = segments[0] === 'project';
  const isVisible =
    !onProjectRoute &&
    !activeNotification &&
    ((!isConnected && !dismissed) || showReconnected);

  useEffect(() => {
    opacity.value = withTiming(isVisible ? 1 : 0, { duration: 180 });
    translateY.value = withTiming(isVisible ? 0 : -16, { duration: 200 });
  }, [isVisible, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!isVisible) {
    return null;
  }

  const isOnlineToast = showReconnected && isConnected;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: insets.top + 8 }]}
    >
      <Animated.View style={animatedStyle}>
        <Pressable
          onPress={() => {
            if (!isOnlineToast) setDismissed(true);
          }}
          style={({ pressed }) => [
            styles.pill,
            {
              backgroundColor: colors.surface,
              borderColor: isOnlineToast
                ? colors.borderFocus
                : colors.borderFocus,
              shadowColor: isDark ? '#000000' : '#09090B',
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          {isOnlineToast ? (
            <Wifi size={13} color={colors.success} strokeWidth={2.2} />
          ) : (
            <WifiOff size={13} color={colors.accentAmber} strokeWidth={2.2} />
          )}
          <Text style={[styles.text, { color: colors.text }]}>
            {isOnlineToast ? 'Back online' : 'Offline'}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 9990,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  text: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
