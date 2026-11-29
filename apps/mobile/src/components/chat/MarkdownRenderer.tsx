import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius } from '../../constants/theme';

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const { colors } = useTheme();

  if (!content) return null;

  // Split on fenced code blocks: ```[lang]\n[code]\n```
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const parts: Array<{ type: 'text' | 'code'; text: string; lang?: string }> = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        text: content.slice(lastIndex, match.index),
      });
    }
    parts.push({
      type: 'code',
      lang: match[1] || 'text',
      text: match[2].trim(),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push({
      type: 'text',
      text: content.slice(lastIndex),
    });
  }

  const renderInlineFormatted = (rawText: string) => {
    const lines = rawText.split('\n');

    return lines.map((line, lIdx) => {
      // Check for bullet points
      const isBullet = line.trim().startsWith('- ') || line.trim().startsWith('* ');
      const cleanLine = isBullet ? line.trim().slice(2) : line;

      // Parse inline backticks: `code`
      const inlineParts = cleanLine.split(/(`[^`]+`)/g);

      return (
        <View
          key={lIdx}
          style={[
            styles.lineRow,
            isBullet && styles.bulletRow,
          ]}
        >
          {isBullet && (
            <View
              style={[
                styles.bulletDot,
                { backgroundColor: colors.textSecondary },
              ]}
            />
          )}
          <Text style={[styles.bodyText, { color: colors.text }]}>
            {inlineParts.map((sub, sIdx) => {
              if (sub.startsWith('`') && sub.endsWith('`')) {
                return (
                  <Text
                    key={sIdx}
                    style={[
                      styles.inlineCode,
                      {
                        backgroundColor: colors.surfaceElevated,
                        color: colors.primary,
                        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                      },
                    ]}
                  >
                    {` ${sub.slice(1, -1)} `}
                  </Text>
                );
              }

              // Parse bold **text**
              const boldParts = sub.split(/(\*\*[^*]+\*\*)/g);
              return boldParts.map((b, bIdx) => {
                if (b.startsWith('**') && b.endsWith('**')) {
                  return (
                    <Text key={bIdx} style={styles.boldText}>
                      {b.slice(2, -2)}
                    </Text>
                  );
                }
                return b;
              });
            })}
          </Text>
        </View>
      );
    });
  };

  return (
    <View style={styles.container}>
      {parts.map((p, pIdx) => {
        if (p.type === 'code') {
          return (
            <View
              key={pIdx}
              style={[
                styles.codeBlock,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              {p.lang ? (
                <View
                  style={[
                    styles.codeHeader,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Text
                    style={[
                      styles.codeLang,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {p.lang.toUpperCase()}
                  </Text>
                </View>
              ) : null}
              <Text
                style={[
                  styles.codeText,
                  {
                    color: colors.text,
                    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                  },
                ]}
                selectable
              >
                {p.text}
              </Text>
            </View>
          );
        }

        return <View key={pIdx}>{renderInlineFormatted(p.text)}</View>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  lineRow: {
    marginVertical: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingLeft: 4,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 8,
  },
  bodyText: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  boldText: {
    fontWeight: '700',
  },
  inlineCode: {
    fontSize: 13,
    borderRadius: 4,
  },
  codeBlock: {
    borderRadius: Radius.md,
    borderWidth: 1,
    marginVertical: 6,
    overflow: 'hidden',
  },
  codeHeader: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  codeLang: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  codeText: {
    fontSize: 12.5,
    lineHeight: 18,
    padding: 12,
  },
});
