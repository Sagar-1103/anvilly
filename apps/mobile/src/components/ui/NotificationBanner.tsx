import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useNotificationStore } from '../../stores/notification-store';
import { useTheme } from '../../hooks/use-theme';
import { getNotificationRoute } from '../../lib/notifications';
import { Radius, Spacing } from '../../constants/theme';

const BANNER_TIMEOUT_MS = 4500;

export function NotificationBanner() {
  const { activeBanner, dismissBanner } = useNotificationStore();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const translateY = useRef(new Animated.Value(-110)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!activeBanner) return;

    translateY.setValue(-110);
    opacity.setValue(0);

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        damping: 20,
        stiffness: 220,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      dismissBanner();
    }, BANNER_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [activeBanner, dismissBanner, opacity, translateY]);

  if (!activeBanner) return null;

  const isFailure = activeBanner.type === 'build_failed';
  const isBuildSuccess = activeBanner.type === 'build_complete';

  const handlePress = () => {
    const route = getNotificationRoute({
      type: activeBanner.type,
      projectId: activeBanner.projectId,
      buildId: activeBanner.buildId,
    });
    dismissBanner();
    router.push(route as any);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: insets.top + 8 }]}
    >
      <Animated.View
        style={[
          styles.animatedWrap,
          {
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <Pressable
          onPress={handlePress}
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: isFailure ? colors.dangerBorder : colors.borderFocus,
              shadowColor: isDark ? '#000000' : '#09090B',
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isFailure
                  ? colors.dangerBg
                  : colors.surfaceElevated,
                borderColor: isFailure ? colors.dangerBorder : colors.border,
              },
            ]}
          >
            {isFailure ? (
              <AlertCircle size={18} color={colors.danger} strokeWidth={2} />
            ) : isBuildSuccess ? (
              <CheckCircle2 size={18} color={colors.success} strokeWidth={2} />
            ) : (
              <Sparkles size={18} color={colors.text} strokeWidth={2} />
            )}
          </View>

          <View style={styles.textWrap}>
            <Text
              numberOfLines={1}
              style={[styles.title, { color: colors.text }]}
            >
              {activeBanner.title}
            </Text>
            {activeBanner.body ? (
              <Text
                numberOfLines={2}
                style={[styles.body, { color: colors.textSecondary }]}
              >
                {activeBanner.body}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              dismissBanner();
            }}
            hitSlop={10}
            style={styles.closeBtn}
          >
            <X size={16} color={colors.textMuted} strokeWidth={2} />
          </Pressable>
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
    zIndex: 9999,
  },
  animatedWrap: {
    width: '100%',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: Radius.lg,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textWrap: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
  },
  body: {
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  closeBtn: {
    padding: 4,
  },
});
