import React, { useEffect, useRef, useState } from 'react';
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
  FileEdit,
  FileCode2,
  Trash2,
  Terminal,
  Hammer,
  Rocket,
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

interface ToolMeta {
  Icon: typeof FileEdit;
  color: string;
  activeVerb: string;
  doneVerb: string;
  target: string;
  isCodeTarget: boolean;
}

function cleanSandboxPath(raw: unknown): string {
  return String(raw || '')
    .replace(/^\/home\/user\/app\//, '')
    .replace(/^\//, '')
    .trim();
}

function getToolMeta(
  name: string,
  args: Record<string, any> = {},
  colors: any
): ToolMeta {
  const normalized = (name || '').toLowerCase().replace(/_/g, '');

  if (
    normalized.includes('writefile') ||
    normalized.includes('createfile') ||
    normalized.includes('updatefile')
  ) {
    const target = cleanSandboxPath(
      args.filepath || args.filePath || args.path || args.location || args.fileName
    );
    return {
      Icon: FileEdit,
      color: '#818CF8',
      activeVerb: 'Writing',
      doneVerb: 'Wrote',
      target: target || 'file',
      isCodeTarget: Boolean(target),
    };
  }

  if (normalized.includes('readfile')) {
    const target = cleanSandboxPath(
      args.filepath || args.filePath || args.path || args.location
    );
    return {
      Icon: FileCode2,
      color: '#38BDF8',
      activeVerb: 'Reading',
      doneVerb: 'Read',
      target: target || 'file',
      isCodeTarget: Boolean(target),
    };
  }

  if (normalized.includes('deletefile')) {
    const target = cleanSandboxPath(
      args.filepath || args.filePath || args.path || args.location
    );
    return {
      Icon: Trash2,
      color: colors.danger,
      activeVerb: 'Deleting',
      doneVerb: 'Deleted',
      target: target || 'file',
      isCodeTarget: Boolean(target),
    };
  }

  if (normalized.includes('bash')) {
    const cmd = String(args.command || '')
      .trim()
      .replace(/^cd\s+\/home\/user\/app\s*(?:&&|;)\s*/i, '');
    return {
      Icon: Terminal,
      color: '#FBBF24',
      activeVerb: 'Running',
      doneVerb: 'Ran',
      target: cmd || 'command',
      isCodeTarget: Boolean(cmd),
    };
  }

  if (normalized.includes('build')) {
    return {
      Icon: Hammer,
      color: '#A78BFA',
      activeVerb: 'Building',
      doneVerb: 'Built',
      target: 'project',
      isCodeTarget: false,
    };
  }

  if (normalized.includes('run')) {
    return {
      Icon: Rocket,
      color: '#34D399',
      activeVerb: 'Restarting',
      doneVerb: 'Restarted',
      target: 'dev server',
      isCodeTarget: false,
    };
  }

  const readable = (name || 'action')
    .replace(/_tool$/i, '')
    .replace(/_/g, ' ')
    .trim();
  return {
    Icon: Wrench,
    color: colors.textSecondary,
    activeVerb: 'Running',
    doneVerb: 'Ran',
    target: readable || 'action',
    isCodeTarget: false,
  };
}

export function ActionGroupCard({
  actions,
  isCurrentTurn = false,
}: ActionGroupCardProps) {
  const { colors, isDark } = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);
  const listRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const isAnyRunning = actions.some((a) => a.status === 'running');
  const isLive = isCurrentTurn || isAnyRunning;
  const runningAction = [...actions].reverse().find((a) => a.status === 'running');
  const completedCount = actions.filter((a) => a.status !== 'running').length;

  useEffect(() => {
    if (isExpanded && actions.length > 0) {
      const timer = setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [actions.length, isExpanded]);

  if (actions.length === 0) return null;

  const uniqueKinds: string[] = [];
  for (const a of actions) {
    const key = (a.name || '').toLowerCase();
    if (!uniqueKinds.includes(key)) uniqueKinds.push(key);
  }

  const monoFont = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

  const pillBg = isDark ? '#2C2C32' : '#EEF0F4';
  const pillBorder = isDark ? '#3E3E48' : '#DCDFE6';
  const activeRowBg = isDark ? '#2B2B31' : '#F4F4F8';
  const cardBg = isDark ? '#242429' : colors.surface;
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.1)' : colors.border;

  const toggleExpand = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.selectionAsync();
      } catch {}
    }
    setIsExpanded((v) => !v);
  };

  const renderVerbTarget = (
    meta: ToolMeta,
    isDone: boolean,
    compact = false
  ) => {
    const verb = isDone ? meta.doneVerb : meta.activeVerb;
    return (
      <View style={styles.verbTargetRow}>
        <Text
          style={[
            styles.verbText,
            { color: isDone ? colors.textSecondary : colors.text },
          ]}
        >
          {verb}
        </Text>
        {meta.isCodeTarget ? (
          <View
            style={[
              styles.targetPill,
              {
                backgroundColor: pillBg,
                borderColor: pillBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.targetPillText,
                {
                  color: isDone ? colors.textSecondary : colors.text,
                  fontFamily: monoFont,
                },
              ]}
              numberOfLines={1}
              ellipsizeMode={compact ? 'tail' : 'middle'}
            >
              {meta.target}
            </Text>
          </View>
        ) : (
          <Text
            style={[
              styles.plainTargetText,
              { color: isDone ? colors.textSecondary : colors.text },
            ]}
            numberOfLines={1}
          >
            {meta.target}
          </Text>
        )}
      </View>
    );
  };

  if (!isExpanded) {
    if (isLive) {
      const activeMeta = runningAction
        ? getToolMeta(runningAction.name, runningAction.arguments, colors)
        : null;
      const ActiveIcon = activeMeta?.Icon;

      return (
        <Pressable
          onPress={toggleExpand}
          style={({ pressed }) => [
            styles.livePillCard,
            {
              backgroundColor: cardBg,
              borderColor: isDark
                ? 'rgba(99, 102, 241, 0.32)'
                : 'rgba(99, 102, 241, 0.25)',
            },
            pressed && { opacity: 0.85 },
          ]}
        >
          <View style={styles.liveLeft}>
            <ActivityIndicator size="small" color="#6366F1" />
            {activeMeta && ActiveIcon ? (
              <>
                <ActiveIcon size={14} color={activeMeta.color} strokeWidth={2} />
                {renderVerbTarget(activeMeta, false, true)}
              </>
            ) : (
              <Text
                style={[styles.plainTargetText, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                Planning next step...
              </Text>
            )}
          </View>

          <View style={styles.liveRight}>
            <View
              style={[
                styles.countPill,
                {
                  backgroundColor: pillBg,
                  borderColor: pillBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.countText,
                  { color: colors.textSecondary, fontFamily: monoFont },
                ]}
              >
                {actions.length} {actions.length === 1 ? 'action' : 'actions'}
              </Text>
            </View>
            <ChevronDown size={14} color={colors.textMuted} />
          </View>
        </Pressable>
      );
    }

    // Completed history state — clean minimal row matching Web ActionGroup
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
            <Text
              style={[
                styles.moreIconsText,
                { color: colors.textMuted, fontFamily: monoFont },
              ]}
            >
              +{uniqueKinds.length - 4}
            </Text>
          )}
        </View>
        <Text style={[styles.historyLabel, { color: colors.textSecondary }]}>
          {actions.length} {actions.length === 1 ? 'action' : 'actions'}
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
          backgroundColor: cardBg,
          borderColor: cardBorder,
        },
      ]}
    >
      <Pressable
        onPress={toggleExpand}
        style={[
          styles.expandedHeader,
          {
            borderBottomColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : colors.border,
          },
        ]}
      >
        <View style={styles.expandedHeaderLeft}>
          {isAnyRunning ? (
            <ActivityIndicator size="small" color="#6366F1" />
          ) : isCurrentTurn ? (
            <ActivityIndicator size="small" color="#6366F1" />
          ) : (
            <Check size={14} color="#10B981" strokeWidth={2.4} />
          )}
          <Text style={[styles.expandedTitle, { color: colors.text }]}>
            {isAnyRunning
              ? `Executing actions (${completedCount}/${actions.length})`
              : isCurrentTurn
                ? 'Planning next step...'
                : `${actions.length} ${actions.length === 1 ? 'action' : 'actions'} completed`}
          </Text>
        </View>

        <View style={styles.collapseRow}>
          <Text style={[styles.collapseText, { color: colors.textMuted }]}>
            Show less
          </Text>
          <ChevronUp size={13} color={colors.textMuted} />
        </View>
      </Pressable>

      <ScrollView
        ref={listRef}
        style={styles.expandedList}
        contentContainerStyle={styles.expandedListContent}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
      >
        {actions.map((action, idx) => {
          const meta = getToolMeta(action.name, action.arguments, colors);
          const Icon = meta.Icon;
          const isRunning = action.status === 'running';
          const isFailed = action.status === 'failed';
          const isDone = !isRunning && !isFailed;

          return (
            <View
              key={action.id || idx}
              style={[
                styles.actionRow,
                isRunning && [
                  styles.actionRowActive,
                  {
                    backgroundColor: activeRowBg,
                    borderColor: isDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : colors.border,
                  },
                ],
              ]}
            >
              <View style={styles.actionRowLeft}>
                {isRunning ? (
                  <ActivityIndicator size="small" color="#6366F1" />
                ) : (
                  <Icon
                    size={13.5}
                    color={meta.color}
                    strokeWidth={2}
                  />
                )}
                {renderVerbTarget(meta, isDone)}
              </View>

              <View style={styles.actionRowRight}>
                {isRunning ? (
                  <View
                    style={[
                      styles.runningBadge,
                      {
                        backgroundColor: cardBg,
                        borderColor: cardBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.runningBadgeText,
                        { color: colors.textSecondary, fontFamily: monoFont },
                      ]}
                    >
                      running
                    </Text>
                  </View>
                ) : isFailed ? (
                  <AlertCircle size={13.5} color={colors.danger} />
                ) : (
                  <Check size={13} color="#10B981" strokeWidth={2.4} />
                )}
              </View>
            </View>
          );
        })}

        {isCurrentTurn && !runningAction && (
          <View
            style={[
              styles.actionRow,
              styles.actionRowActive,
              {
                backgroundColor: activeRowBg,
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : colors.border,
              },
            ]}
          >
            <View style={styles.actionRowLeft}>
              <ActivityIndicator size="small" color="#6366F1" />
              <Text
                style={[styles.plainTargetText, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                Planning next step...
              </Text>
            </View>
          </View>
        )}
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
    paddingVertical: 9,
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
  liveRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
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
    opacity: 0.8,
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
    flex: 1,
    minWidth: 0,
  },
  expandedTitle: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  collapseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  collapseText: {
    fontSize: 11,
    fontWeight: '500',
  },
  expandedList: {
    maxHeight: 240,
  },
  expandedListContent: {
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 5.5,
    borderRadius: 8,
    marginBottom: 2,
  },
  actionRowActive: {
    borderWidth: 1,
  },
  actionRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  actionRowRight: {
    flexShrink: 0,
    marginLeft: 4,
  },
  verbTargetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  verbText: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 0,
  },
  targetPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  targetPillText: {
    fontSize: 11,
  },
  plainTargetText: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
  },
  runningBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  runningBadgeText: {
    fontSize: 10,
  },
});
