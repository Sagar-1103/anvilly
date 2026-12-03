import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WifiOff } from 'lucide-react-native';
import { useNetwork } from '../../hooks/use-network';
import { useTheme } from '../../hooks/use-theme';
import { Spacing } from '../../constants/theme';

export function OfflineBanner() {
  const { isConnected } = useNetwork();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const progress = useSharedValue(isConnected ? 0 : 1);

  useEffect(() => {
    progress.value = withTiming(isConnected ? 0 : 1, { duration: 220 });
  }, [isConnected, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * -12 }],
  }));

  if (isConnected) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        animatedStyle,
        {
          paddingTop: insets.top + 6,
          backgroundColor: isDark ? '#271A12' : '#FEF3C7',
          borderBottomColor: isDark
            ? 'rgba(229, 141, 53, 0.35)'
            : 'rgba(217, 119, 6, 0.3)',
        },
      ]}
    >
      <View style={styles.row}>
        <WifiOff size={15} color={colors.accentAmber} strokeWidth={2.2} />
        <View style={styles.textWrap}>
          <Text style={[styles.title, { color: colors.text }]}>
            No internet connection
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Showing cached data · Prompts will queue automatically
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 10,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
});
