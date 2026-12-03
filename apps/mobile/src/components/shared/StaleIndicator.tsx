import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Clock, RefreshCw } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { useNetwork } from '../../hooks/use-network';
import { Radius, Spacing } from '../../constants/theme';

interface StaleIndicatorProps {
  lastFetchedAt: number | null;
  isStale?: boolean;
  onRefresh?: () => void;
  label?: string;
}

function formatRelativeTime(timestamp: number | null): string {
  if (!timestamp) return 'Cached';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function StaleIndicator({
  lastFetchedAt,
  isStale = false,
  onRefresh,
  label,
}: StaleIndicatorProps) {
  const { colors } = useTheme();
  const { isConnected } = useNetwork();

  if (!isStale && isConnected) {
    return null;
  }

  const timeText = formatRelativeTime(lastFetchedAt);
  const displayText =
    label || (isConnected ? `Updated ${timeText}` : `Cached · ${timeText}`);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.left}>
        <Clock size={12.5} color={colors.textMuted} strokeWidth={2} />
        <Text style={[styles.text, { color: colors.textSecondary }]}>
          {displayText}
        </Text>
      </View>

      {isConnected && onRefresh ? (
        <Pressable
          onPress={onRefresh}
          hitSlop={8}
          style={({ pressed }) => [
            styles.refreshBtn,
            pressed && { opacity: 0.6 },
          ]}
        >
          <RefreshCw size={12} color={colors.text} strokeWidth={2} />
          <Text style={[styles.refreshText, { color: colors.text }]}>
            Refresh
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
