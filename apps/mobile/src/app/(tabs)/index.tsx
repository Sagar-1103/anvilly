import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
  Image,
  TextInput as NativeTextInput,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Search, X, Folder, Plus, CloudUpload, Globe, Smartphone } from 'lucide-react-native';
import { useProjectStore } from '../../stores/project-store';
import { offlineQueue, useOfflineQueueStore } from '../../lib/queue';
import { ProjectCard } from '../../components/projects/ProjectCard';
import { ProjectEditModal } from '../../components/projects/ProjectEditModal';
import { DeleteConfirmModal } from '../../components/projects/DeleteConfirmModal';
import { ProjectActionSheet } from '../../components/projects/ProjectActionSheet';
import { ProjectShareSheet } from '../../components/projects/ProjectShareSheet';
import { useProjectShare } from '../../hooks/use-project-share';
import { AppAlert, type AppAlertConfig } from '../../components/ui/AppAlert';
import { Button } from '../../components/ui/button';
import type { Project, Template } from '../../types/project';
import { Radius, Spacing, Typography } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';
import { useNetwork } from '../../hooks/use-network';

const FILTERS: Array<{ label: string; value: Template | 'all' }> = [
  { label: 'All', value: 'all' },
  { label: 'Web', value: 'bun_react_shadcn' },
  { label: 'Mobile', value: 'node_react_native_expo' },
];

export default function ProjectsDashboardScreen() {
  const {
    projects,
    isLoading,
    isRefreshing,
    error,
    searchQuery,
    templateFilter,
    fetchProjects,
    updateProjectMetadata,
    refreshProjectThumbnail,
    deleteProject,
    setSearchQuery,
    setTemplateFilter,
  } = useProjectStore();

  const [showSearch, setShowSearch] = useState(false);
  const [actionProject, setActionProject] = useState<Project | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [refreshingProjectId, setRefreshingProjectId] = useState<string | null>(null);
  const [appAlert, setAppAlert] = useState<AppAlertConfig | null>(null);
  const { shareProject, closeShareSheet, handleShareProject } =
    useProjectShare(setAppAlert);

  const handleRefreshThumbnail = async (target: Project) => {
    if (refreshingProjectId) return;
    setRefreshingProjectId(target.id);
    try {
      await refreshProjectThumbnail(target.id);
    } catch (err: any) {
      setAppAlert({
        kind: 'error',
        title: 'Refresh failed',
        message: err?.message || 'Could not capture live preview screenshot.',
        buttons: [{ label: 'OK', onPress: () => {} }],
      });
    } finally {
      setRefreshingProjectId(null);
    }
  };

  const { colors, isDark } = useTheme();
  const { isConnected } = useNetwork();
  const queueItems = useOfflineQueueStore((s) => s.items);
  const activeActionId = useOfflineQueueStore((s) => s.activeActionId);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const filteredQueuedCreations = useMemo(() => {
    return queueItems.filter((item) => {
      if (item.type !== 'create_project') return false;
      if (templateFilter !== 'all' && item.template !== templateFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        return item.prompt
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase());
      }
      return true;
    });
  }, [queueItems, templateFilter, searchQuery]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (templateFilter !== 'all' && p.template !== templateFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = (p.title || '').toLowerCase().includes(q);
        const descMatch = (p.description || '').toLowerCase().includes(q);
        const promptMatch = p.prompt.toLowerCase().includes(q);
        return titleMatch || descMatch || promptMatch;
      }
      return true;
    });
  }, [projects, templateFilter, searchQuery]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Projects</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Your cloud sandboxes
            </Text>
          </View>

          <Pressable
            onPress={() => {
              if (showSearch) setSearchQuery('');
              setShowSearch(!showSearch);
            }}
            hitSlop={10}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              pressed && { opacity: 0.6 },
            ]}
          >
            {showSearch ? (
              <X size={18} color={colors.text} strokeWidth={1.8} />
            ) : (
              <Search size={18} color={colors.text} strokeWidth={1.8} />
            )}
          </Pressable>
        </View>

        {/* Search Input */}
        {showSearch && (
          <View
            style={[
              styles.searchWrap,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Search size={15} color={colors.textMuted} />
            <NativeTextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search projects..."
              placeholderTextColor={colors.textMuted}
              autoFocus
              style={[styles.searchInput, { color: colors.text }]}
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                <X size={15} color={colors.textSecondary} />
              </Pressable>
            ) : null}
          </View>
        )}
      </View>

      {/* Filter Pills */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = templateFilter === f.value;
          return (
            <Pressable
              key={f.value}
              onPress={() => setTemplateFilter(f.value)}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active
                    ? colors.primary
                    : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color: active
                      ? colors.primaryText
                      : colors.textSecondary,
                  },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Content */}
      {isLoading && projects.length === 0 ? (
        <View style={styles.listContent}>
          {[1, 2, 3].map((i) => (
            <View
              key={i}
              style={[
                styles.skeletonCard,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <View
                style={[
                  styles.skeletonThumb,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              />
              <View style={styles.skeletonBody}>
                <View
                  style={[
                    styles.skeletonLine,
                    {
                      width: '55%',
                      backgroundColor: colors.surfaceHover,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.skeletonLine,
                    {
                      width: '85%',
                      height: 12,
                      backgroundColor: colors.surfaceHover,
                    },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>
      ) : error && projects.length === 0 ? (
        <View style={styles.centerState}>
          <Text style={[styles.stateTitle, { color: colors.text }]}>Unable to load projects</Text>
          <Text style={[styles.stateDesc, { color: colors.textSecondary }]}>{error}</Text>
          <Button
            title="Retry"
            variant="secondary"
            size="sm"
            onPress={() => fetchProjects()}
            style={{ marginTop: Spacing.md }}
          />
        </View>
      ) : (
        <FlatList
          data={filteredProjects}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => fetchProjects(true)}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            filteredQueuedCreations.length > 0 ? (
              <View style={styles.queuedHeaderList}>
                {filteredQueuedCreations.map((q) => {
                  if (q.type !== 'create_project') return null;
                  const isMobileProj = q.template === 'node_react_native_expo';
                  const isCreatingNow = activeActionId === q.id;
                  return (
                    <View
                      key={q.id}
                      style={[
                        styles.queuedProjectCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.queuedIconBox,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        {isMobileProj ? (
                          <Smartphone
                            size={18}
                            color={colors.textSecondary}
                            strokeWidth={1.7}
                          />
                        ) : (
                          <Globe
                            size={18}
                            color={colors.textSecondary}
                            strokeWidth={1.7}
                          />
                        )}
                      </View>
                      <View style={styles.queuedTextCol}>
                        <Text
                          style={[styles.queuedTitle, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {q.prompt}
                        </Text>
                        <View style={styles.queuedSubRow}>
                          <Text
                            style={[
                              styles.queuedTypeText,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {isMobileProj ? 'Mobile' : 'Web'}
                          </Text>
                          <CloudUpload
                            size={11.5}
                            color={colors.accentAmber}
                            strokeWidth={2}
                          />
                          <Text
                            style={[
                              styles.queuedStatusText,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {isCreatingNow ? 'Creating...' : 'Queued'}
                          </Text>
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
                          <X
                            size={16}
                            color={colors.textMuted}
                            strokeWidth={1.8}
                          />
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <ProjectCard
              project={item}
              isRefreshingThumbnail={refreshingProjectId === item.id}
              onPress={() => router.push(`/project/${item.id}` as any)}
              onMenuPress={() => setActionProject(item)}
            />
          )}
          ListEmptyComponent={
            filteredQueuedCreations.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Folder size={22} color={colors.textSecondary} strokeWidth={1.75} />
              </View>
              <Text style={[styles.stateTitle, { color: colors.text }]}>
                {searchQuery || templateFilter !== 'all'
                  ? 'No matching projects'
                  : 'No projects yet'}
              </Text>
              <Text style={[styles.stateDesc, { color: colors.textSecondary }]}>
                {searchQuery || templateFilter !== 'all'
                  ? 'Try clearing your search or template filter.'
                  : 'Describe an app to generate your first cloud sandbox.'}
              </Text>
              {!searchQuery && templateFilter === 'all' && (
                <Button
                  title="Create project"
                  size="sm"
                  icon={<Plus size={15} color={colors.primaryText} strokeWidth={2.2} />}
                  onPress={() => router.push('/(tabs)/create' as any)}
                  style={{ marginTop: Spacing.md }}
                />
              )}
            </View>
            ) : undefined
          }
        />
      )}

      {/* Action Sheet Modal */}
      <ProjectActionSheet
        project={actionProject}
        onClose={() => setActionProject(null)}
        onEdit={(target) => setEditingProject(target)}
        onShare={(target) => {
          void handleShareProject(target);
        }}
        onRefreshThumbnail={handleRefreshThumbnail}
        onDelete={(target) => setDeletingProject(target)}
      />

      {shareProject && (
        <ProjectShareSheet
          visible={!!shareProject}
          onClose={closeShareSheet}
          projectId={shareProject.id}
          projectTitle={shareProject.title || undefined}
          tunnelUrl={shareProject.tunnelUrl}
          onOpenBuilds={() => {
            const targetId = shareProject.id;
            closeShareSheet();
            router.push(`/project/${targetId}/builds` as any);
          }}
        />
      )}

      <ProjectEditModal
        project={editingProject}
        isOffline={!isConnected}
        onClose={() => setEditingProject(null)}
        onSave={updateProjectMetadata}
      />

      <DeleteConfirmModal
        project={deletingProject}
        onClose={() => setDeletingProject(null)}
        onConfirm={deleteProject}
      />

      <AppAlert config={appAlert} onDismiss={() => setAppAlert(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13.5,
    marginTop: 2,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
  skeletonCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  skeletonThumb: {
    height: 120,
  },
  skeletonBody: {
    padding: Spacing.md,
    gap: 8,
  },
  skeletonLine: {
    height: 16,
    borderRadius: 4,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  stateTitle: {
    ...Typography.subtitle,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  stateDesc: {
    ...Typography.body,
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 260,
  },
  queuedHeaderList: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  queuedProjectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  queuedIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queuedTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  queuedTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  queuedSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  queuedTypeText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  queuedStatusText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
});
