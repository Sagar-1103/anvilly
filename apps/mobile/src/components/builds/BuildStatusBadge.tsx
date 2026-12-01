import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  Clock,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Ban,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import type { BuildStatus } from '../../types/build';

export interface BuildStatusBadgeProps {
  status: BuildStatus;
  size?: 'sm' | 'md';
}

export function BuildStatusBadge({
  status,
  size = 'md',
}: BuildStatusBadgeProps) {
  const { isDark } = useTheme();

  const getStatusConfig = () => {
    switch (status) {
      case 'QUEUED':
        return {
          label: 'Queued',
          color: '#EAB308',
          bgColor: isDark ? 'rgba(234, 179, 8, 0.14)' : 'rgba(234, 179, 8, 0.1)',
          borderColor: isDark ? 'rgba(234, 179, 8, 0.3)' : 'rgba(234, 179, 8, 0.25)',
          Icon: Clock,
        };
      case 'IN_PROGRESS':
        return {
          label: 'Building',
          color: '#3B82F6',
          bgColor: isDark ? 'rgba(59, 130, 246, 0.14)' : 'rgba(59, 130, 246, 0.1)',
          borderColor: isDark ? 'rgba(59, 130, 246, 0.35)' : 'rgba(59, 130, 246, 0.25)',
          Icon: Loader2,
        };
      case 'FINISHED':
        return {
          label: 'Success',
          color: '#10B981',
          bgColor: isDark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.1)',
          borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : 'rgba(16, 185, 129, 0.25)',
          Icon: CheckCircle2,
        };
      case 'ERRORED':
        return {
          label: 'Failed',
          color: '#EF4444',
          bgColor: isDark ? 'rgba(239, 68, 68, 0.14)' : 'rgba(239, 68, 68, 0.1)',
          borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : 'rgba(239, 68, 68, 0.25)',
          Icon: AlertTriangle,
        };
      case 'CANCELED':
      default:
        return {
          label: 'Canceled',
          color: '#71717A',
          bgColor: isDark ? 'rgba(113, 113, 122, 0.14)' : 'rgba(113, 113, 122, 0.08)',
          borderColor: isDark ? 'rgba(113, 113, 122, 0.25)' : 'rgba(113, 113, 122, 0.2)',
          Icon: Ban,
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.Icon;
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.bgColor,
          borderColor: config.borderColor,
          paddingVertical: isSmall ? 2.5 : 4,
          paddingHorizontal: isSmall ? 7 : 9,
        },
      ]}
    >
      <Icon
        size={isSmall ? 10 : 12}
        color={config.color}
        strokeWidth={2.2}
      />
      <Text
        style={[
          styles.label,
          {
            color: config.color,
            fontSize: isSmall ? 11 : 12,
          },
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontWeight: '600',
    letterSpacing: -0.2,
  },
});
