import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {
  FileCode,
  Eye,
  Trash2,
  Terminal,
  Hammer,
  Play,
  Check,
  AlertCircle,
  HelpCircle,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { ToolCallStatus } from '../../types/chat';

interface ToolCallCardProps {
  name: string;
  arguments?: Record<string, any>;
  status?: ToolCallStatus;
  result?: any;
}

export function ToolCallCard({
  name,
  arguments: args = {},
  status = 'complete',
  result,
}: ToolCallCardProps) {
  const { colors } = useTheme();

  // Determine tool title & target detail
  let icon = <FileCode size={15} color={colors.text} strokeWidth={1.8} />;
  let label = 'Tool execution';
  let detail = '';

  const normalized = (name || '').toLowerCase().replace(/_/g, '');

  if (normalized.includes('writefile')) {
    icon = <FileCode size={15} color={colors.text} strokeWidth={1.8} />;
    label = 'Writing file';
    detail = args.filepath || args.path || args.fileName || '';
  } else if (normalized.includes('readfile')) {
    icon = <Eye size={15} color={colors.text} strokeWidth={1.8} />;
    label = 'Reading file';
    detail = args.filepath || args.path || '';
  } else if (normalized.includes('deletefile')) {
    icon = <Trash2 size={15} color={colors.danger} strokeWidth={1.8} />;
    label = 'Deleting file';
    detail = args.filepath || args.path || '';
  } else if (normalized.includes('bash')) {
    icon = <Terminal size={15} color={colors.text} strokeWidth={1.8} />;
    label = 'Running command';
    detail = args.command || '';
  } else if (normalized.includes('build')) {
    icon = <Hammer size={15} color={colors.text} strokeWidth={1.8} />;
    label = 'Building project';
    detail = args.command || 'Checking build output';
  } else if (normalized.includes('run')) {
    icon = <Play size={15} color={colors.text} strokeWidth={1.8} />;
    label = 'Starting dev server';
    detail = args.command || '';
  } else if (normalized.includes('qna')) {
    const hasResult = typeof result === 'string' && result.trim().length > 0;
    icon = <HelpCircle size={15} color="#D8B4FE" strokeWidth={1.8} />;
    label = hasResult ? 'Clarification Answered' : 'Awaiting clarification';
    detail = hasResult ? result : args.question || '';
  }

  const isRunning = status === 'running';
  const isFailed = status === 'failed';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isFailed ? colors.dangerBorder : colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: isFailed
              ? colors.dangerBg
              : colors.surfaceElevated,
            borderColor: isFailed ? colors.dangerBorder : colors.border,
          },
        ]}
      >
        {icon}
      </View>

      <View style={styles.textContainer}>
        <View style={styles.titleRow}>
          <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
          {isRunning ? (
            <ActivityIndicator size="small" color={colors.textSecondary} />
          ) : isFailed ? (
            <AlertCircle size={14} color={colors.danger} strokeWidth={2} />
          ) : (
            <View
              style={[
                styles.successBadge,
                { backgroundColor: 'rgba(16, 185, 129, 0.15)' },
              ]}
            >
              <Check size={11} color="#10B981" strokeWidth={2.4} />
            </View>
          )}
        </View>

        {detail ? (
          <Text
            style={[
              styles.detail,
              {
                color: colors.textSecondary,
                fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
              },
            ]}
            numberOfLines={1}
            ellipsizeMode="middle"
          >
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginVertical: 4,
    maxWidth: '92%',
    alignSelf: 'flex-start',
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  detail: {
    fontSize: 11.5,
    marginTop: 2,
  },
  successBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
