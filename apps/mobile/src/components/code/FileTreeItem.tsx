import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight, ChevronDown, Folder, FolderOpen } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius } from '../../constants/theme';
import { FileTypeIcon } from './FileTypeIcon';
import type { FileNode } from '../../types/files';

interface FileTreeItemProps {
  node: FileNode;
  depth?: number;
  expandedFolders: Set<string>;
  activeFilePath?: string | null;
  openFilePaths?: Set<string>;
  onToggleFolder: (path: string) => void;
  onSelectFile: (path: string) => void;
}

export function FileTreeItem({
  node,
  depth = 0,
  expandedFolders,
  activeFilePath,
  openFilePaths,
  onToggleFolder,
  onSelectFile,
}: FileTreeItemProps) {
  const { colors, isDark } = useTheme();

  const isFolder = node.type === 'folder';
  const isExpanded = expandedFolders.has(node.path);
  const isActive = activeFilePath === node.path;
  const isOpenInTab = !isFolder && openFilePaths?.has(node.path);

  const handlePress = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.selectionAsync();
      } catch {}
    }
    if (isFolder) {
      onToggleFolder(node.path);
    } else {
      onSelectFile(node.path);
    }
  };

  return (
    <View>
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          styles.row,
          isActive && {
            backgroundColor: isDark
              ? 'rgba(139, 92, 246, 0.14)'
              : 'rgba(124, 58, 237, 0.08)',
          },
          pressed && {
            backgroundColor: colors.surfaceElevated,
          },
        ]}
      >
        {isFolder ? (
          <View style={styles.chevronBox}>
            {isExpanded ? (
              <ChevronDown size={13.5} color={colors.textMuted} strokeWidth={2} />
            ) : (
              <ChevronRight size={13.5} color={colors.textMuted} strokeWidth={2} />
            )}
          </View>
        ) : (
          <View style={styles.indentSpacer} />
        )}

        <View style={styles.iconBox}>
          {isFolder ? (
            isExpanded ? (
              <FolderOpen size={15.5} color="#F59E0B" strokeWidth={1.8} />
            ) : (
              <Folder size={15.5} color="#F59E0B" strokeWidth={1.8} />
            )
          ) : (
            <FileTypeIcon fileName={node.name} />
          )}
        </View>

        <Text
          style={[
            styles.name,
            {
              color: isActive
                ? colors.text
                : isFolder
                  ? colors.text
                  : colors.textSecondary,
              fontWeight: isActive ? '600' : isFolder ? '500' : '400',
            },
          ]}
          numberOfLines={1}
        >
          {node.name}
        </Text>

        {isOpenInTab && (
          <View
            style={[
              styles.openDot,
              {
                backgroundColor: isActive ? '#8B5CF6' : colors.textMuted,
              },
            ]}
          />
        )}
      </Pressable>

      {/* Nested Children with vertical guide line */}
      {isFolder && isExpanded && node.children && (
        <View
          style={[
            styles.childrenWrap,
            { borderLeftColor: colors.border },
          ]}
        >
          {node.children.map((child) => (
            <FileTreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              expandedFolders={expandedFolders}
              activeFilePath={activeFilePath}
              openFilePaths={openFilePaths}
              onToggleFolder={onToggleFolder}
              onSelectFile={onSelectFile}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 10,
    paddingRight: 12,
    borderRadius: Radius.sm,
    marginHorizontal: 4,
  },
  chevronBox: {
    width: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  indentSpacer: {
    width: 10,
    marginRight: 4,
  },
  iconBox: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 7,
  },
  name: {
    fontSize: 13.5,
    flex: 1,
  },
  openDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 8,
  },
  childrenWrap: {
    borderLeftWidth: 1,
    marginLeft: 22,
  },
});
