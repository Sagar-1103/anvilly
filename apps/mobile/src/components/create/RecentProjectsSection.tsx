import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import {
  Folder,
  ChevronRight,
  Globe,
  Smartphone,
  MoreHorizontal,
  CloudUpload,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { offlineQueue, useOfflineQueueStore } from '../../lib/queue';
import { Spacing } from '../../constants/theme';
import type { Project } from '../../types/project';

export interface RecentProjectsSectionProps {
  projects: Project[];
  refreshingProjectId?: string | null;
  onSelectProject: (projectId: string) => void;
  onMenuPress?: (project: Project) => void;
  onViewAll: () => void;
}

function formatRelativeTime(dateString?: string | null): string {
  if (!dateString) return 'Recently';
  const diffMs = Date.now() - new Date(dateString).getTime();
  if (isNaN(diffMs) || diffMs < 0) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function RecentProjectsSection({
  projects,
  refreshingProjectId,
  onSelectProject,
  onMenuPress,
  onViewAll,
}: RecentProjectsSectionProps) {
  const { colors } = useTheme();
  const queueItems = useOfflineQueueStore((s) => s.items);
  const activeActionId = useOfflineQueueStore((s) => s.activeActionId);
  const queuedCreations = queueItems.filter(
    (item) => item.type === 'create_project'
  );
  const totalCount = projects.length + queuedCreations.length;

  return (
    <View style={styles.projectsSection}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionHeaderLeft}>
          <Folder
            size={14}
            color={colors.textSecondary}
            strokeWidth={2}
          />
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.textSecondary },
            ]}
          >
            Your Projects
          </Text>
        </View>

        {totalCount > 0 && (
          <Pressable
            onPress={onViewAll}
            hitSlop={8}
            style={styles.viewAllBtn}
          >
            <Text
              style={[styles.viewAllText, { color: colors.textSecondary }]}
            >
              View all ({totalCount})
            </Text>
            <ChevronRight
              size={13}
              color={colors.textSecondary}
              strokeWidth={2}
            />
          </Pressable>
        )}
      </View>

      {totalCount > 0 ? (
        <View style={styles.projectsStack}>
          {queuedCreations.map((q) => {
            const isProjectMobile = q.template === 'node_react_native_expo';
            const isCreatingNow = activeActionId === q.id;
            return (
              <View
                key={q.id}
                style={[
                  styles.projectRowCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: 0.9,
                  },
                ]}
              >
                <View
                  style={[
                    styles.projectThumbnailWrap,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {isCreatingNow ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : isProjectMobile ? (
                    <Smartphone
                      size={16}
                      color={colors.textSecondary}
                      strokeWidth={1.8}
                    />
                  ) : (
                    <Globe
                      size={16}
                      color={colors.textSecondary}
                      strokeWidth={1.8}
                    />
                  )}
                </View>

                <View style={styles.projectInfoCol}>
                  <Text
                    style={[styles.projectTitleText, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {q.prompt}
                  </Text>
                  <View style={styles.projectMetaRow}>
                    <View
                      style={[
                        styles.projectBadge,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.projectBadgeText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {isProjectMobile ? 'Mobile' : 'Web'}
                      </Text>
                    </View>
                    <View style={styles.queuedMeta}>
                      <CloudUpload
                        size={11.5}
                        color={colors.accentAmber}
                        strokeWidth={2}
                      />
                      <Text
                        style={[
                          styles.projectTimeText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {isCreatingNow ? 'Creating...' : 'Queued'}
                      </Text>
                    </View>
                  </View>
                </View>

                {!isCreatingNow && (
                  <Pressable
                    onPress={() => offlineQueue.dequeue(q.id)}
                    hitSlop={10}
                    style={({ pressed }) => [
                      { padding: 4 },
                      pressed && { opacity: 0.5 },
                    ]}
                  >
                    <X size={16} color={colors.textMuted} strokeWidth={1.8} />
                  </Pressable>
                )}
              </View>
            );
          })}

          {projects.slice(0, Math.max(0, 4 - queuedCreations.length)).map((p) => {
            const isProjectMobile =
              p.template === 'node_react_native_expo';
            return (
              <Pressable
                key={p.id}
                onPress={() => onSelectProject(p.id)}
                onLongPress={() => onMenuPress?.(p)}
                style={({ pressed }) => [
                  styles.projectRowCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && {
                    backgroundColor: colors.surfaceHover,
                  },
                ]}
              >
                <View
                  style={[
                    styles.projectThumbnailWrap,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {refreshingProjectId === p.id ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : p.previewImage ? (
                    <Image
                      source={{ uri: p.previewImage }}
                      style={styles.projectThumbnailImg}
                      contentFit="cover"
                      transition={200}
                    />
                  ) : isProjectMobile ? (
                    <Smartphone
                      size={16}
                      color={colors.textSecondary}
                      strokeWidth={1.8}
                    />
                  ) : (
                    <Globe
                      size={16}
                      color={colors.textSecondary}
                      strokeWidth={1.8}
                    />
                  )}
                </View>

                <View style={styles.projectInfoCol}>
                  <Text
                    style={[
                      styles.projectTitleText,
                      { color: colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    {p.title || 'Untitled Project'}
                  </Text>
                  <View style={styles.projectMetaRow}>
                    <View
                      style={[
                        styles.projectBadge,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.projectBadgeText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {isProjectMobile ? 'Mobile' : 'Web'}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.projectTimeText,
                        { color: colors.textMuted },
                      ]}
                    >
                      {formatRelativeTime(p.updatedAt || p.createdAt)}
                    </Text>
                  </View>
                </View>

                {onMenuPress ? (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      onMenuPress(p);
                    }}
                    hitSlop={10}
                    style={({ pressed }) => [
                      { padding: 4 },
                      pressed && { opacity: 0.5 },
                    ]}
                  >
                    <MoreHorizontal
                      size={16}
                      color={colors.textSecondary}
                      strokeWidth={1.8}
                    />
                  </Pressable>
                ) : (
                  <ChevronRight
                    size={16}
                    color={colors.textMuted}
                    strokeWidth={1.8}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View
          style={[
            styles.emptyProjectsCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.emptyProjectsIconBox,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Folder
              size={20}
              color={colors.textMuted}
              strokeWidth={1.75}
            />
          </View>
          <Text
            style={[styles.emptyProjectsTitle, { color: colors.text }]}>
            No projects created yet
          </Text>
          <Text
            style={[
              styles.emptyProjectsDesc,
              { color: colors.textMuted },
            ]}
          >
            Type a prompt above to forge and preview your first full-stack app.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  projectsSection: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '600',
  },
  projectsStack: {
    gap: 10,
  },
  projectRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  projectThumbnailWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectThumbnailImg: {
    width: '100%',
    height: '100%',
  },
  projectInfoCol: {
    flex: 1,
    gap: 3,
  },
  projectTitleText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  projectMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  projectBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  projectBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  projectTimeText: {
    fontSize: 11,
  },
  queuedMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  emptyProjectsCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  emptyProjectsIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyProjectsTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyProjectsDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
  },
});
