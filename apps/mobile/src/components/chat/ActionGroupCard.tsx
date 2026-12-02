import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  ScrollView,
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
  ChevronDown,
  ChevronUp,
  Wrench,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius } from '../../constants/theme';
import type { ToolCallStatus } from '../../types/chat';

export interface GroupedActionItem {
  id: string;
  name: string;
  arguments?: Record<string, any>;
  status?: ToolCallStatus;
}

interface ActionGroupCardProps {
  actions: GroupedActionItem[];
  isCurrentTurn?: boolean;
}

function getToolMeta(
  name: string,
  args: Record<string, any> = {},
  colors: any
) {
  const normalized = (name || '').toLowerCase().replace(/_/g, '');
  if (normalized.includes('writefile') || normalized.includes('createfile') || normalized.includes('updatefile')) {
    const target = args.filepath || args.path || args.location || args.fileName || '';
    const short = String(target).replace(/^\/home\/user\/app\//, '').replace(/^\//, '');
    return {
      Icon: FileCode,
      color: '#818CF8',
      label: short ? `Writing ${short}` : 'Writing file',
    };
  }
  if (normalized.includes('readfile')) {
    const target = args.filepath || args.path || args.location || '';
    const short = String(target).replace(/^\/home\/user\/app\//, '').replace(/^\//, '');
    return {
      Icon: Eye,
      color: '#38BDF8',
      label: short ? `Reading ${short}` : 'Reading file',
    };
  }
  if (normalized.includes('deletefile')) {
    const target = args.filepath || args.path || args.location || '';
    const short = String(target).replace(/^\/home\/user\/app\//, '').replace(/^\//, '');
    return {
      Icon: Trash2,
      color: colors.danger,
      label: short ? `Deleting ${short}` : 'Deleting file',
    };
  }
  if (normalized.includes('bash')) {
    const cmd = String(args.command || '').trim();
    return {
      Icon: Terminal,
      color: '#FBBF24',
      label: cmd ? `Running ${cmd.slice(0, 48)}` : 'Running command',
    };
  }
  if (normalized.includes('build')) {
    return {
      Icon: Hammer,
      color: '#A78BFA',
      label: 'Building project',
    };
  }
  if (normalized.includes('run')) {
    return {
      Icon: Play,
      color: '#34D399',
      label: 'Restarting dev server',
    };
  }
  return {
    Icon: Wrench,
    color: colors.textSecondary,
    label: (name || 'Action').replace(/_tool$/i, '').replace(/_/g, ' '),
  };
}

export function ActionGroupCard({
  actions,
  isCurrentTurn = false,
}: ActionGroupCardProps) {
  const { colors, isDark } = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);

  if (actions.length === 0) return null;

  const isAnyRunning = actions.some((a) => a.status === 'running');
  const isLive = isCurrentTurn || isAnyRunning;
  const activeAction = [...actions].reverse().find((a) => a.status === 'running') || actions[actions.length - 1];
  const completedCount = actions.filter((a) => a.status !== 'running').length;

  const uniqueKinds: string[] = [];
  for (const a of actions) {
    const key = (a.name || '').toLowerCase();
    if (!uniqueKinds.includes(key)) uniqueKinds.push(key);
  }

  const toggleExpand = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.selectionAsync();
      } catch {}
    }
    setIsExpanded((v) => !v);
  };

  if (!isExpanded) {
    if (isLive) {
      const activeMeta = getToolMeta(activeAction.name, activeAction.arguments, colors);
      const ActiveIcon = activeMeta.Icon;

      return (
        <Pressable
          onPress={toggleExpand}
          style={({ pressed }) => [
            styles.livePillCard,
            {
              backgroundColor: colors.surface,
              borderColor: isDark ? 'rgba(99, 102, 241, 0.35)' : 'rgba(99, 102, 241, 0.28)',
            },
            pressed && { opacity: 0.8 },
          ]}
        >
          <View style={styles.liveLeft}>
            <ActivityIndicator size="small" color="#6366F1" />
            <ActiveIcon size={14} color={activeMeta.color} strokeWidth={2} />
            <Text
              style={[styles.liveText, { color: colors.text }]}
              numberOfLines={1}
              ellipsizeMode="middle"
            >
              {activeMeta.label}
            </Text>
          </View>

          <View style={styles.liveRight}>
            <View
              style={[
                styles.countPill,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.countText, { color: colors.textSecondary }]}>
                {actions.length} {actions.length === 1 ? 'action' : 'actions'}
              </Text>
            </View>
            <ChevronDown size={14} color={colors.textMuted} />
          </View>
        </Pressable>
      );
    }

    // Completed history state — clean unobtrusive row matching Web ActionGroup
    return (
      <Pressable
        onPress={toggleExpand}
        style={({ pressed }) => [
          styles.historyRow,
          pressed && { opacity: 0.65 },
        ]}
      >
        <View style={styles.historyIcons}>
          {uniqueKinds.slice(0, 4).map((kind, i) => {
            const meta = getToolMeta(kind, {}, colors);
            const Icon = meta.Icon;
            return <Icon key={i} size={13} color={meta.color} strokeWidth={2} />;
          })}
          {uniqueKinds.length > 4 && (
            <Text style={[styles.moreIconsText, { color: colors.textMuted }]}>
              +{uniqueKinds.length - 4}
            </Text>
          )}
        </View>
        <Text style={[styles.historyLabel, { color: colors.textSecondary }]}>
          {actions.length} {actions.length === 1 ? 'action' : 'actions'} completed
        </Text>
        <ChevronDown size={13} color={colors.textMuted} />
      </Pressable>
    );
  }

  // Expanded Card
  return (
    <View
      style={[
        styles.expandedCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Pressable
        onPress={toggleExpand}
        style={[
          styles.expandedHeader,
          { borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.expandedHeaderLeft}>
          {isAnyRunning ? (
            <ActivityIndicator size="small" color="#6366F1" />
          ) : (
            <Check size={14} color="#10B981" strokeWidth={2.4} />
          )}
          <Text style={[styles.expandedTitle, { color: colors.text }]}>
            {isAnyRunning
              ? `Executing actions (${completedCount}/${actions.length})`
              : `${actions.length} ${actions.length === 1 ? 'action' : 'actions'} completed`}
          </Text>
        </View>

        <View style={styles.collapseRow}>
          <Text style={[styles.collapseText, { color: colors.textMuted }]}>
            Hide
          </Text>
          <ChevronUp size={13} color={colors.textMuted} />
        </View>
      </Pressable>

      <ScrollView
        style={styles.expandedList}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
      >
        {actions.map((action, idx) => {
          const meta = getToolMeta(action.name, action.arguments, colors);
          const Icon = meta.Icon;
          const isRunning = action.status === 'running';
          const isFailed = action.status === 'failed';

          return (
            <View key={action.id || idx} style={styles.actionRow}>
              <Icon size={13.5} color={meta.color} strokeWidth={2} />
              <Text
                style={[
                  styles.actionLabel,
                  {
                    color: colors.textSecondary,
                    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                  },
                ]}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {meta.label}
              </Text>
              {isRunning ? (
                <ActivityIndicator size="small" color="#6366F1" />
              ) : isFailed ? (
                <AlertCircle size={13} color={colors.danger} />
              ) : (
                <Check size={12.5} color="#10B981" strokeWidth={2.3} />
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  livePillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md + 2,
    borderWidth: 1,
    marginVertical: 5,
  },
  liveLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  liveText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
  },
  liveRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  countText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginVertical: 3,
  },
  historyIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    opacity: 0.85,
  },
  moreIconsText: {
    fontSize: 10,
    fontWeight: '600',
  },
  historyLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  expandedCard: {
    borderRadius: Radius.md + 2,
    borderWidth: 1,
    marginVertical: 5,
    overflow: 'hidden',
  },
  expandedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  expandedHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expandedTitle: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  collapseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  collapseText: {
    fontSize: 11,
    fontWeight: '500',
  },
  expandedList: {
    maxHeight: 220,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
  },
  actionLabel: {
    fontSize: 11.5,
    flex: 1,
  },
});
