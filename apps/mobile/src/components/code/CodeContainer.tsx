import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { useFileExplorer } from '../../hooks/use-file-explorer';
import { Radius, Spacing } from '../../constants/theme';
import { FileTree } from './FileTree';
import { CodeViewer } from './CodeViewer';

interface CodeContainerProps {
  projectId: string;
  isAgentBusy?: boolean;
}

export function CodeContainer({
  projectId,
  isAgentBusy = false,
}: CodeContainerProps) {
  const { colors } = useTheme();

  const {
    fileTree,
    flatFiles,
    expandedFolders,
    activeFile,
    openTabs,
    lastViewedPath,
    isLoadingTree,
    isLoadingContent,
    error,
    refreshFiles,
    selectFile,
    closeTab,
    toggleFolder,
    expandAll,
    collapseAll,
    closeActiveFile,
  } = useFileExplorer(projectId);

  const prevBusyRef = useRef(isAgentBusy);
  useEffect(() => {
    if (prevBusyRef.current && !isAgentBusy) {
      refreshFiles();
    }
    prevBusyRef.current = isAgentBusy;
  }, [isAgentBusy, refreshFiles]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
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
            <Pressable
              onPress={refreshFiles}
              hitSlop={8}
              style={[styles.retryBtn, { borderColor: colors.dangerBorder }]}
            >
              <Text style={[styles.retryText, { color: colors.danger }]}>
                Retry
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {activeFile ? (
        <CodeViewer
          filePath={activeFile.path}
          code={activeFile.content}
          openTabs={openTabs}
          isLoading={isLoadingContent}
          onSelectTab={selectFile}
          onCloseTab={closeTab}
          onBack={closeActiveFile}
        />
      ) : (
        <FileTree
          tree={fileTree}
          flatFiles={flatFiles}
          expandedFolders={expandedFolders}
          activeFilePath={lastViewedPath}
          openTabs={openTabs}
          isLoading={isLoadingTree}
          onToggleFolder={toggleFolder}
          onExpandAll={expandAll}
          onCollapseAll={collapseAll}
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
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  retryText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
