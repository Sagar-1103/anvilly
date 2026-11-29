import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { AlertCircle, X } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { useFileExplorer } from '../../hooks/use-file-explorer';
import { Radius, Spacing } from '../../constants/theme';
import { FileTree } from './FileTree';
import { CodeViewer } from './CodeViewer';

interface CodeContainerProps {
  projectId: string;
}

export function CodeContainer({ projectId }: CodeContainerProps) {
  const { colors } = useTheme();

  const {
    fileTree,
    expandedFolders,
    activeFile,
    isLoadingTree,
    isLoadingContent,
    error,
    refreshFiles,
    selectFile,
    toggleFolder,
    closeActiveFile,
  } = useFileExplorer(projectId);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Error Banner */}
      {error && (
        <View
          style={[
            styles.errorBanner,
            {
              backgroundColor: colors.dangerBg,
              borderColor: colors.dangerBorder,
            },
          ]}
        >
          <View style={styles.errorContent}>
            <AlertCircle size={15} color={colors.danger} strokeWidth={2} />
            <Text
              style={[styles.errorText, { color: colors.danger }]}
              numberOfLines={2}
            >
              {error}
            </Text>
          </View>
        </View>
      )}

      {activeFile ? (
        <CodeViewer
          filePath={activeFile.path}
          code={activeFile.content}
          isLoading={isLoadingContent}
          onBack={closeActiveFile}
        />
      ) : (
        <FileTree
          tree={fileTree}
          expandedFolders={expandedFolders}
          isLoading={isLoadingTree}
          onToggleFolder={toggleFolder}
          onSelectFile={selectFile}
          onRefresh={refreshFiles}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  errorBanner: {
    margin: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  errorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    flex: 1,
  },
});
