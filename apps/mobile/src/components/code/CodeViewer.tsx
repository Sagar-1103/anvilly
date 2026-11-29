import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../../hooks/use-theme';
import { CodeToolbar } from './CodeToolbar';

interface CodeViewerProps {
  filePath: string;
  code: string;
  isLoading?: boolean;
  onBack: () => void;
}

export function CodeViewer({
  filePath,
  code,
  isLoading = false,
  onBack,
}: CodeViewerProps) {
  const { colors } = useTheme();

  if (isLoading) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <CodeToolbar filePath={filePath} code={code} onBack={onBack} />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Reading file...
          </Text>
        </View>
      </View>
    );
  }

  const lines = code.split('\n');

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <CodeToolbar filePath={filePath} code={code} onBack={onBack} />

      <ScrollView
        style={styles.verticalScroll}
        showsVerticalScrollIndicator={true}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={true}
          contentContainerStyle={styles.horizontalContent}
        >
          <View style={styles.codeRow}>
            {/* Line Numbers Column */}
            <View
              style={[
                styles.lineNumbersColumn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderRightColor: colors.border,
                },
              ]}
            >
              {lines.map((_, idx) => (
                <Text
                  key={idx}
                  style={[
                    styles.lineNumber,
                    {
                      color: colors.textMuted,
                      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                    },
                  ]}
                >
                  {idx + 1}
                </Text>
              ))}
            </View>

            {/* Code Text Column */}
            <View style={styles.codeColumn}>
              {lines.map((line, idx) => (
                <Text
                  key={idx}
                  style={[
                    styles.codeLine,
                    {
                      color: colors.text,
                      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                    },
                  ]}
                  selectable
                >
                  {line || ' '}
                </Text>
              ))}
            </View>
          </View>
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  verticalScroll: {
    flex: 1,
  },
  horizontalContent: {
    minWidth: '100%',
  },
  codeRow: {
    flexDirection: 'row',
  },
  lineNumbersColumn: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRightWidth: 1,
    alignItems: 'flex-end',
  },
  lineNumber: {
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'right',
  },
  codeColumn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  codeLine: {
    fontSize: 12.5,
    lineHeight: 20,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
  },
});
