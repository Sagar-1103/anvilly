import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  FileCode,
  Braces,
  Palette,
  FileText,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius } from '../../constants/theme';
import type { FileNode } from '../../types/files';

interface FileTreeItemProps {
  node: FileNode;
  depth?: number;
  expandedFolders: Set<string>;
  activeFilePath?: string | null;
  onToggleFolder: (path: string) => void;
  onSelectFile: (path: string) => void;
}

export function FileTreeItem({
  node,
  depth = 0,
  expandedFolders,
  activeFilePath,
  onToggleFolder,
  onSelectFile,
}: FileTreeItemProps) {
  const { colors } = useTheme();

  const isFolder = node.type === 'folder';
  const isExpanded = expandedFolders.has(node.path);
  const isActive = activeFilePath === node.path;

  // Extension-based icon
  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['tsx', 'ts', 'jsx', 'js'].includes(ext || '')) {
      return <FileCode size={15} color={colors.primary} strokeWidth={1.8} />;
    }
    if (ext === 'json') {
      return <Braces size={15} color="#F59E0B" strokeWidth={1.8} />;
    }
    if (['css', 'scss'].includes(ext || '')) {
      return <Palette size={15} color="#3B82F6" strokeWidth={1.8} />;
    }
    return <FileText size={15} color={colors.textSecondary} strokeWidth={1.8} />;
  };

  const handlePress = () => {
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
          { paddingLeft: depth * 16 + 12 },
          isActive && { backgroundColor: colors.surfaceElevated },
          pressed && { opacity: 0.7 },
        ]}
      >
        {isFolder ? (
          <View style={styles.chevronBox}>
            {isExpanded ? (
              <ChevronDown
                size={14}
                color={colors.textMuted}
                strokeWidth={2}
              />
            ) : (
              <ChevronRight
                size={14}
                color={colors.textMuted}
                strokeWidth={2}
              />
            )}
          </View>
        ) : (
          <View style={styles.indentSpacer} />
        )}

        <View style={styles.iconBox}>
          {isFolder ? (
            isExpanded ? (
              <FolderOpen size={16} color={colors.text} strokeWidth={1.8} />
            ) : (
              <Folder size={16} color={colors.textSecondary} strokeWidth={1.8} />
            )
          ) : (
            getFileIcon(node.name)
          )}
        </View>

        <Text
          style={[
            styles.name,
            {
              color: isActive ? colors.text : colors.text,
              fontWeight: isActive ? '600' : isFolder ? '500' : '400',
            },
          ]}
          numberOfLines={1}
        >
          {node.name}
        </Text>
      </Pressable>

      {/* Render children if folder is expanded */}
      {isFolder && isExpanded && node.children && (
        <View>
          {node.children.map((child) => (
            <FileTreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              expandedFolders={expandedFolders}
              activeFilePath={activeFilePath}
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
    paddingVertical: 7,
    paddingRight: 12,
    borderRadius: Radius.sm,
  },
  chevronBox: {
    width: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indentSpacer: {
    width: 16,
  },
  iconBox: {
    marginHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 13.5,
    flex: 1,
  },
});
