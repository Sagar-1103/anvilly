import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
  TextInput,
  Platform,
  RefreshControl,
} from 'react-native';
import {
  RotateCw,
  Files,
  Search,
  X,
  ChevronsDownUp,
  ChevronsUpDown,
  Code2,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { FileTreeItem } from './FileTreeItem';
import { FileTypeIcon } from './FileTypeIcon';
import type { FileNode } from '../../types/files';
import type { ActiveCodeFile } from '../../hooks/use-file-explorer';

interface FileTreeProps {
  tree: FileNode[];
  flatFiles?: string[];
  expandedFolders: Set<string>;
  activeFilePath?: string | null;
  openTabs?: ActiveCodeFile[];
  isLoading?: boolean;
  onToggleFolder: (path: string) => void;
  onExpandAll?: () => void;
  onCollapseAll?: () => void;
  onSelectFile: (path: string) => void;
  onRefresh?: () => void;
}

export function FileTree({
  tree,
  flatFiles = [],
  expandedFolders,
  activeFilePath,
  openTabs = [],
  isLoading = false,
  onToggleFolder,
  onExpandAll,
  onCollapseAll,
  onSelectFile,
  onRefresh,
}: FileTreeProps) {
  const { colors, isDark } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return flatFiles.filter((f) => f.toLowerCase().includes(q));
  }, [flatFiles, searchQuery]);

  const openFilePaths = useMemo(
    () => new Set(openTabs.map((t) => t.path)),
    [openTabs]
  );

  const totalFilesCount = flatFiles.length;
  const hasExpandedAny = expandedFolders.size > 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header Bar */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <Files size={14.5} color={colors.textSecondary} strokeWidth={2} />
          <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>
            Explorer
          </Text>
          {totalFilesCount > 0 && (
            <View
              style={[
                styles.countBadge,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.countText, { color: colors.textMuted }]}>
                {totalFilesCount}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.headerActions}>
          {onExpandAll && onCollapseAll && tree.length > 0 && (
            <Pressable
              onPress={hasExpandedAny ? onCollapseAll : onExpandAll}
              disabled={isLoading}
              hitSlop={8}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  opacity: isLoading ? 0.4 : 1,
                },
                pressed && !isLoading && { opacity: 0.6 },
              ]}
            >
              {hasExpandedAny ? (
                <ChevronsDownUp
                  size={13}
                  color={colors.textSecondary}
                  strokeWidth={1.8}
                />
              ) : (
                <ChevronsUpDown
                  size={13}
                  color={colors.textSecondary}
                  strokeWidth={1.8}
                />
              )}
            </Pressable>
          )}

          <Pressable
            onPress={() => {
              if (showSearch) setSearchQuery('');
              setShowSearch((v) => !v);
            }}
            disabled={isLoading}
            hitSlop={8}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: showSearch
                  ? colors.surfaceHover
                  : colors.surfaceElevated,
                borderColor: colors.border,
                opacity: isLoading ? 0.4 : 1,
              },
              pressed && !isLoading && { opacity: 0.6 },
            ]}
          >
            {showSearch ? (
              <X size={13} color={colors.text} strokeWidth={2} />
            ) : (
              <Search size={13} color={colors.textSecondary} strokeWidth={1.8} />
            )}
          </Pressable>

          {onRefresh && (
            <Pressable
              onPress={onRefresh}
              disabled={isLoading}
              hitSlop={8}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  opacity: isLoading ? 0.4 : 1,
                },
                pressed && !isLoading && { opacity: 0.6 },
              ]}
            >
              <RotateCw
                size={13}
                color={colors.textSecondary}
                strokeWidth={1.8}
              />
            </Pressable>
          )}
        </View>
      </View>

      {/* Open Tabs Quick-Jump Strip */}
      {openTabs.length > 0 && !showSearch && (
        <View
          style={[
            styles.recentStripWrap,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentStripContent}
          >
            {openTabs.map((tab) => {
              const name = tab.path.split('/').pop() || tab.path;
              const isLast = activeFilePath === tab.path;
              return (
                <Pressable
                  key={tab.path}
                  onPress={() => onSelectFile(tab.path)}
                  style={({ pressed }) => [
                    styles.recentChip,
                    {
                      backgroundColor: isLast
                        ? isDark
                          ? 'rgba(139, 92, 246, 0.16)'
                          : 'rgba(124, 58, 237, 0.08)'
                        : colors.surfaceElevated,
                      borderColor: isLast
                        ? isDark
                          ? 'rgba(139, 92, 246, 0.4)'
                          : 'rgba(124, 58, 237, 0.3)'
                        : colors.border,
                    },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <FileTypeIcon fileName={name} size={12} />
                  <Text
                    style={[styles.recentChipText, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Search Input */}
      {showSearch && (
        <View
          style={[
            styles.searchBarWrap,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Search size={13.5} color={colors.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Filter files by name or path..."
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              style={[styles.searchInput, { color: colors.text }]}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                <X size={13.5} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Tree or Search Results */}
      {isLoading && tree.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading project files...
          </Text>
        </View>
      ) : searchQuery.trim() ? (
        filteredFiles.length === 0 ? (
          <View style={styles.centerContainer}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No files match &ldquo;{searchQuery.trim()}&rdquo;
            </Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {filteredFiles.map((filePath) => {
              const name = filePath.split('/').pop() || filePath;
              return (
                <Pressable
                  key={filePath}
                  onPress={() => onSelectFile(filePath)}
                  style={({ pressed }) => [
                    styles.searchResultRow,
                    pressed && { backgroundColor: colors.surfaceElevated },
                  ]}
                >
                  <FileTypeIcon fileName={name} size={15} />
                  <View style={styles.searchResultText}>
                    <Text
                      style={[styles.resultName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {name}
                    </Text>
                    <Text
                      style={[
                        styles.resultPath,
                        {
                          color: colors.textMuted,
                          fontFamily:
                            Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                        },
                      ]}
                      numberOfLines={1}
                      ellipsizeMode="middle"
                    >
                      {filePath}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )
      ) : tree.length === 0 ? (
        <View style={styles.centerContainer}>
          <View
            style={[
              styles.emptyIconBox,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Code2 size={24} color={colors.textMuted} strokeWidth={1.6} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Waiting for code generation
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Files will appear here as the AI builds your project.
          </Text>
          {onRefresh && (
            <Pressable
              onPress={onRefresh}
              style={({ pressed }) => [
                styles.emptyRefreshBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
                pressed && { opacity: 0.7 },
              ]}
            >
              <RotateCw size={13} color={colors.textSecondary} />
              <Text style={[styles.emptyRefreshText, { color: colors.text }]}>
                Refresh Files
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={isLoading}
                onRefresh={onRefresh}
                tintColor={colors.primary}
              />
            ) : undefined
          }
        >
          {tree.map((node) => (
            <FileTreeItem
              key={node.path}
              node={node}
              depth={0}
              expandedFolders={expandedFolders}
              activeFilePath={activeFilePath}
              openFilePaths={openFilePaths}
              onToggleFolder={onToggleFolder}
              onSelectFile={onSelectFile}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  countText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentStripWrap: {
    borderBottomWidth: 1,
    paddingVertical: 7,
  },
  recentStripContent: {
    paddingHorizontal: Spacing.md,
    gap: 7,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
    maxWidth: 170,
  },
  recentChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  searchBarWrap: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 8 : 5,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 6,
    paddingHorizontal: 4,
    paddingBottom: 24,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radius.sm,
  },
  searchResultText: {
    flex: 1,
  },
  resultName: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  resultPath: {
    fontSize: 11,
    marginTop: 1,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 32,
  },
  emptyIconBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  emptySubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 18,
  },
  emptyRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginTop: 4,
  },
  emptyRefreshText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  loadingText: {
    fontSize: 13,
  },
  emptyText: {
    fontSize: 13,
  },
});
