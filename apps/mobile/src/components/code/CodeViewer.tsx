import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Pressable,
  TextInput,
} from 'react-native';
import { X, ChevronUp, ChevronDown } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { CodeToolbar } from './CodeToolbar';
import { FileTypeIcon, getLanguageLabel } from './FileTypeIcon';
import type { ActiveCodeFile } from '../../hooks/use-file-explorer';

interface CodeViewerProps {
  filePath: string;
  code: string;
  openTabs?: ActiveCodeFile[];
  isLoading?: boolean;
  onSelectTab?: (path: string) => void;
  onCloseTab?: (path: string) => void;
  onBack: () => void;
}

const JS_KEYWORDS = new Set([
  'import', 'export', 'from', 'default', 'function', 'const', 'let', 'var',
  'return', 'if', 'else', 'for', 'while', 'switch', 'case', 'break', 'continue',
  'async', 'await', 'try', 'catch', 'finally', 'throw', 'new', 'type', 'interface',
  'extends', 'implements', 'true', 'false', 'null', 'undefined', 'as', 'in', 'of',
  'typeof', 'keyof', 'void', 'class', 'this',
]);

function formatByteSize(text: string): string {
  const bytes = text.length;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function renderWithQueryHighlight(
  text: string,
  color: string,
  queryLower: string,
  isActiveLine: boolean,
  isDark: boolean,
  keyPrefix: string
): React.ReactNode {
  if (!queryLower) {
    return (
      <Text key={keyPrefix} style={{ color }}>
        {text}
      </Text>
    );
  }

  const lower = text.toLowerCase();
  if (!lower.includes(queryLower)) {
    return (
      <Text key={keyPrefix} style={{ color }}>
        {text}
      </Text>
    );
  }

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let idx = lower.indexOf(queryLower, cursor);
  let partIdx = 0;

  while (idx !== -1) {
    if (idx > cursor) {
      nodes.push(
        <Text key={`${keyPrefix}-t-${partIdx++}`} style={{ color }}>
          {text.slice(cursor, idx)}
        </Text>
      );
    }
    nodes.push(
      <Text
        key={`${keyPrefix}-m-${partIdx++}`}
        style={{
          color: isDark ? '#FEF08A' : '#713F12',
          backgroundColor: isActiveLine
            ? 'rgba(245, 158, 11, 0.55)'
            : 'rgba(245, 158, 11, 0.25)',
          fontWeight: '700',
        }}
      >
        {text.slice(idx, idx + queryLower.length)}
      </Text>
    );
    cursor = idx + queryLower.length;
    idx = lower.indexOf(queryLower, cursor);
  }

  if (cursor < text.length) {
    nodes.push(
      <Text key={`${keyPrefix}-e-${partIdx++}`} style={{ color }}>
        {text.slice(cursor)}
      </Text>
    );
  }

  return nodes;
}

function renderHighlightedLine(
  line: string,
  filePath: string,
  isDark: boolean,
  defaultColor: string,
  queryLower: string,
  isActiveMatchLine: boolean
): React.ReactNode {
  const trimmed = line.trim();
  if (!trimmed) return ' ';

  const commentColor = isDark ? '#6B7280' : '#64748B';
  const keywordColor = isDark ? '#C084FC' : '#7C3AED';
  const stringColor = isDark ? '#34D399' : '#059669';
  const tagColor = isDark ? '#60A5FA' : '#2563EB';
  const numberColor = isDark ? '#FBBF24' : '#D97706';
  const propColor = isDark ? '#38BDF8' : '#0284C7';
  const typeColor = isDark ? '#FDE047' : '#B45309';

  const ext = filePath.split('.').pop()?.toLowerCase() || '';

  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('/*') ||
    trimmed.startsWith('*') ||
    trimmed.startsWith('<!--') ||
    (ext === 'md' && trimmed.startsWith('#'))
  ) {
    return renderWithQueryHighlight(
      line,
      ext === 'md' && trimmed.startsWith('#') ? tagColor : commentColor,
      queryLower,
      isActiveMatchLine,
      isDark,
      'c'
    );
  }

  // Unified multi-language regex: strings, inline comments, JSX/HTML tags, JSON/CSS keys, hex colors, words, numbers
  const tokenRegex =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/.*$|#(?:[0-9a-fA-F]{3,8})\b|<\/?[A-Za-z][A-Za-z0-9.-]*|\b[A-Za-z_][A-Za-z0-9_]*\b(?=\s*:)|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw)?\b)/g;

  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(
        renderWithQueryHighlight(
          line.slice(lastIdx, match.index),
          defaultColor,
          queryLower,
          isActiveMatchLine,
          isDark,
          `p-${key++}`
        )
      );
    }

    const token = match[0];
    let color = defaultColor;

    if (token.startsWith('//')) {
      color = commentColor;
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith('`')
    ) {
      // JSON property key detection
      const after = line.slice(match.index + token.length).trimStart();
      color = ext === 'json' && after.startsWith(':') ? propColor : stringColor;
    } else if (token.startsWith('<')) {
      color = tagColor;
    } else if (token.startsWith('#')) {
      color = numberColor;
    } else if (JS_KEYWORDS.has(token)) {
      color = keywordColor;
    } else if (/^\d/.test(token)) {
      color = numberColor;
    } else if (
      (ext === 'css' || ext === 'scss') &&
      line.slice(match.index + token.length).trimStart().startsWith(':')
    ) {
      color = propColor;
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(token) && token.length > 1) {
      color = typeColor;
    }

    parts.push(
      renderWithQueryHighlight(
        token,
        color,
        queryLower,
        isActiveMatchLine,
        isDark,
        `t-${key++}`
      )
    );
    lastIdx = match.index + token.length;
  }

  if (lastIdx < line.length) {
    parts.push(
      renderWithQueryHighlight(
        line.slice(lastIdx),
        defaultColor,
        queryLower,
        isActiveMatchLine,
        isDark,
        `e-${key++}`
      )
    );
  }

  return parts.length > 0 ? parts : line;
}

const SKELETON_WIDTHS = ['58%', '82%', '44%', '76%', '90%', '64%', '50%', '72%'];

export function CodeViewer({
  filePath,
  code,
  openTabs = [],
  isLoading = false,
  onSelectTab,
  onCloseTab,
  onBack,
}: CodeViewerProps) {
  const { colors, isDark } = useTheme();
  const verticalScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [wordWrap, setWordWrap] = useState(true);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchCursor, setActiveMatchCursor] = useState(0);

  const fileName = filePath.split('/').pop() || filePath;
  const lines = useMemo(() => (code ? code.split('\n') : ['']), [code]);
  const monoFont = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

  const queryLower = showSearch ? searchQuery.trim().toLowerCase() : '';

  const matchingLineIndices = useMemo(() => {
    if (!queryLower) return [];
    const indices: number[] = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].toLowerCase().includes(queryLower)) {
        indices.push(i);
      }
    }
    return indices;
  }, [lines, queryLower]);

  useEffect(() => {
    setActiveMatchCursor(0);
  }, [queryLower, filePath]);

  const activeMatchLine =
    matchingLineIndices.length > 0
      ? matchingLineIndices[activeMatchCursor % matchingLineIndices.length]
      : -1;

  const jumpToMatch = (nextIdx: number) => {
    if (matchingLineIndices.length === 0) return;
    const normalized =
      (nextIdx + matchingLineIndices.length) % matchingLineIndices.length;
    setActiveMatchCursor(normalized);
    const targetLine = matchingLineIndices[normalized];
    verticalScrollRef.current?.scrollTo({
      y: Math.max(0, targetLine * 20 - 80),
      animated: true,
    });
  };

  const lineDigits = Math.max(2, String(lines.length).length);
  const gutterWidth = lineDigits * 9 + 18;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <CodeToolbar
        filePath={filePath}
        code={code}
        isLoading={isLoading}
        wordWrap={wordWrap}
        showSearch={showSearch}
        onToggleWordWrap={() => setWordWrap((v) => !v)}
        onToggleSearch={() => {
          setShowSearch((v) => {
            if (v) setSearchQuery('');
            return !v;
          });
        }}
        onBack={onBack}
      />

      {/* Open Tabs Strip */}
      {openTabs.length > 0 && (
        <View
          style={[
            styles.tabsStrip,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsContent}
          >
            {openTabs.map((tab) => {
              const tabName = tab.path.split('/').pop() || tab.path;
              const isActive = tab.path === filePath;
              return (
                <View
                  key={tab.path}
                  style={[
                    styles.tabChip,
                    {
                      backgroundColor: isActive
                        ? colors.surfaceElevated
                        : 'transparent',
                      borderColor: isActive ? colors.border : 'transparent',
                    },
                  ]}
                >
                  <Pressable
                    onPress={() => onSelectTab?.(tab.path)}
                    style={({ pressed }) => [
                      styles.tabSelectBtn,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <FileTypeIcon fileName={tabName} size={12} />
                    <Text
                      style={[
                        styles.tabName,
                        {
                          color: isActive ? colors.text : colors.textSecondary,
                          fontWeight: isActive ? '600' : '400',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {tabName}
                    </Text>
                  </Pressable>
                  {onCloseTab && openTabs.length > 1 && (
                    <Pressable
                      onPress={() => onCloseTab(tab.path)}
                      hitSlop={6}
                      style={({ pressed }) => [
                        styles.tabCloseBtn,
                        pressed && { opacity: 0.6 },
                      ]}
                    >
                      <X size={11} color={colors.textMuted} />
                    </Pressable>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Find-in-file Bar */}
      {showSearch && !isLoading && (
        <View
          style={[
            styles.findBar,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.findInputBox,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Find in file..."
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              style={[styles.findInput, { color: colors.text }]}
            />
            {queryLower.length > 0 && (
              <Text style={[styles.matchCount, { color: colors.textMuted }]}>
                {matchingLineIndices.length > 0
                  ? `${(activeMatchCursor % matchingLineIndices.length) + 1}/${matchingLineIndices.length}`
                  : '0'}
              </Text>
            )}
          </View>

          <Pressable
            onPress={() => jumpToMatch(activeMatchCursor - 1)}
            disabled={matchingLineIndices.length === 0}
            hitSlop={6}
            style={[
              styles.navMatchBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                opacity: matchingLineIndices.length === 0 ? 0.45 : 1,
              },
            ]}
          >
            <ChevronUp size={14} color={colors.textSecondary} />
          </Pressable>

          <Pressable
            onPress={() => jumpToMatch(activeMatchCursor + 1)}
            disabled={matchingLineIndices.length === 0}
            hitSlop={6}
            style={[
              styles.navMatchBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                opacity: matchingLineIndices.length === 0 ? 0.45 : 1,
              },
            ]}
          >
            <ChevronDown size={14} color={colors.textSecondary} />
          </Pressable>
        </View>
      )}

      {/* Loading State (shown immediately upon tapping a file) */}
      {isLoading ? (
        <View style={styles.loadingWrap}>
          <View style={styles.skeletonLayer}>
            {SKELETON_WIDTHS.map((w, idx) => (
              <View key={idx} style={styles.skeletonRow}>
                <View
                  style={[
                    styles.skeletonNum,
                    { backgroundColor: colors.surfaceElevated },
                  ]}
                />
                <View
                  style={[
                    styles.skeletonLine,
                    {
                      width: w as any,
                      backgroundColor: colors.surfaceElevated,
                    },
                  ]}
                />
              </View>
            ))}
          </View>

          <View
            style={[
              styles.loadingPill,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Reading {fileName}...
            </Text>
          </View>
        </View>
      ) : (
        <>
          <ScrollView
            ref={verticalScrollRef}
            style={styles.verticalScroll}
            showsVerticalScrollIndicator={true}
          >
            {wordWrap ? (
              <View style={styles.wrappedList}>
                {lines.map((line, idx) => {
                  const isMatched = idx === activeMatchLine;
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.wrappedRow,
                        isMatched && {
                          backgroundColor: isDark
                            ? 'rgba(245, 158, 11, 0.08)'
                            : 'rgba(245, 158, 11, 0.12)',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.wrappedGutter,
                          {
                            width: gutterWidth,
                            backgroundColor: colors.surfaceElevated,
                            borderRightColor: colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.lineNumber,
                            {
                              color: isMatched ? '#F59E0B' : colors.textMuted,
                              fontFamily: monoFont,
                            },
                          ]}
                        >
                          {idx + 1}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.wrappedCodeText,
                          {
                            color: colors.text,
                            fontFamily: monoFont,
                          },
                        ]}
                        selectable
                      >
                        {renderHighlightedLine(
                          line,
                          filePath,
                          isDark,
                          colors.text,
                          queryLower,
                          isMatched
                        )}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={true}
                contentContainerStyle={styles.horizontalContent}
              >
                <View style={styles.codeRow}>
                  <View
                    style={[
                      styles.lineNumbersColumn,
                      {
                        minWidth: gutterWidth,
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
                            color:
                              idx === activeMatchLine
                                ? '#F59E0B'
                                : colors.textMuted,
                            fontFamily: monoFont,
                          },
                        ]}
                      >
                        {idx + 1}
                      </Text>
                    ))}
                  </View>

                  <View style={styles.codeColumn}>
                    {lines.map((line, idx) => (
                      <Text
                        key={idx}
                        style={[
                          styles.codeLine,
                          {
                            color: colors.text,
                            fontFamily: monoFont,
                          },
                        ]}
                        selectable
                      >
                        {renderHighlightedLine(
                          line,
                          filePath,
                          isDark,
                          colors.text,
                          queryLower,
                          idx === activeMatchLine
                        )}
                      </Text>
                    ))}
                  </View>
                </View>
              </ScrollView>
            )}
          </ScrollView>

          {/* Bottom Editor Status Bar (matches Web EditorStatusBar) */}
          <View
            style={[
              styles.statusBar,
              {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
              },
            ]}
          >
            <View style={styles.statusLeft}>
              <View style={styles.statusDot} />
              <Text
                style={[styles.statusPath, { color: colors.textMuted }]}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {filePath}
              </Text>
            </View>
            <View style={styles.statusRight}>
              <Text style={[styles.statusMeta, { color: colors.textMuted }]}>
                {lines.length}L
              </Text>
              <Text style={[styles.statusMeta, { color: colors.textMuted }]}>
                {formatByteSize(code)}
              </Text>
              <Text style={[styles.statusLang, { color: colors.textSecondary }]}>
                {getLanguageLabel(filePath)}
              </Text>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  tabsStrip: {
    borderBottomWidth: 1,
    paddingVertical: 5,
  },
  tabsContent: {
    paddingHorizontal: Spacing.sm,
    gap: 6,
  },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 9,
    paddingRight: 7,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
    maxWidth: 175,
  },
  tabSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  tabName: {
    fontSize: 12,
    flexShrink: 1,
  },
  tabCloseBtn: {
    marginLeft: 2,
    padding: 1,
  },
  findBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  findInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 6 : 3,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: 6,
  },
  findInput: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 0,
  },
  matchCount: {
    fontSize: 11,
    fontWeight: '600',
  },
  navMatchBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingWrap: {
    flex: 1,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonLayer: {
    ...StyleSheet.absoluteFill,
    padding: 18,
    gap: 14,
    opacity: 0.55,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skeletonNum: {
    width: 20,
    height: 11,
    borderRadius: 4,
  },
  skeletonLine: {
    height: 12,
    borderRadius: 5,
  },
  loadingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  loadingText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  verticalScroll: {
    flex: 1,
  },
  wrappedList: {
    paddingVertical: 8,
  },
  wrappedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  wrappedGutter: {
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRightWidth: 1,
    alignItems: 'flex-end',
  },
  wrappedCodeText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 20,
    paddingHorizontal: 12,
    paddingVertical: 1,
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
    fontSize: 11.5,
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
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderTopWidth: 1,
    gap: 10,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  statusPath: {
    fontSize: 10.5,
    flex: 1,
  },
  statusRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusMeta: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  statusLang: {
    fontSize: 10.5,
    fontWeight: '600',
  },
});
