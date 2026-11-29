import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { RotateCw, Files } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { FileTreeItem } from './FileTreeItem';
import type { FileNode } from '../../types/files';

interface FileTreeProps {
  tree: FileNode[];
  expandedFolders: Set<string>;
  activeFilePath?: string | null;
  isLoading?: boolean;
  onToggleFolder: (path: string) => void;
  onSelectFile: (path: string) => void;
  onRefresh?: () => void;
}

export function FileTree({
  tree,
  expandedFolders,
  activeFilePath,
  isLoading = false,
  onToggleFolder,
  onSelectFile,
  onRefresh,
}: FileTreeProps) {
  const { colors } = useTheme();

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
          <Files size={15} color={colors.textSecondary} strokeWidth={2} />
          <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>
            Project Files
          </Text>
        </View>

        {onRefresh && (
          <Pressable
            onPress={onRefresh}
            hitSlop={8}
            style={({ pressed }) => [
              styles.refreshBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
              pressed && { opacity: 0.6 },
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

      {/* Tree View */}
      {isLoading && tree.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading project files...
          </Text>
        </View>
      ) : tree.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No files found in sandbox
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {tree.map((node) => (
            <FileTreeItem
              key={node.path}
              node={node}
              depth={0}
              expandedFolders={expandedFolders}
              activeFilePath={activeFilePath}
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
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  refreshBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: Spacing.sm,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  loadingText: {
    fontSize: 13,
  },
  emptyText: {
    fontSize: 13,
  },
});
