import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import { ChevronDown, ChevronRight, Brain } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { MarkdownRenderer } from './MarkdownRenderer';
import type { ChatMessage } from '../../types/chat';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const { colors, isDark } = useTheme();
  const [showReasoning, setShowReasoning] = useState(false);

  const isUser = message.role === 'USER';

  if (isUser) {
    return (
      <View style={[styles.wrapper, styles.userWrapper]}>
        <View
          style={[
            styles.userBubble,
            {
              backgroundColor: isDark ? '#27272A' : '#F4F4F5',
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.userText, { color: colors.text }]}>
            {message.content}
          </Text>
        </View>
      </View>
    );
  }

  // AI Message
  return (
    <View style={[styles.wrapper, styles.aiWrapper]}>
      <View style={styles.aiContainer}>
        {/* Collapsible Reasoning Content */}
        {message.reasoning_content ? (
          <View
            style={[
              styles.reasoningBox,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Pressable
              onPress={() => setShowReasoning(!showReasoning)}
              style={styles.reasoningHeader}
            >
              <View style={styles.reasoningTitleRow}>
                <Brain size={13} color={colors.textSecondary} />
                <Text
                  style={[
                    styles.reasoningTitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  Thinking Process
                </Text>
              </View>
              {showReasoning ? (
                <ChevronDown size={14} color={colors.textSecondary} />
              ) : (
                <ChevronRight size={14} color={colors.textSecondary} />
              )}
            </Pressable>

            {showReasoning ? (
              <Text
                style={[
                  styles.reasoningText,
                  { color: colors.textSecondary },
                ]}
              >
                {message.reasoning_content}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Text Body */}
        {message.content ? (
          <View
            style={[
              styles.aiBubble,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <MarkdownRenderer content={message.content} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 4,
    width: '100%',
  },
  userWrapper: {
    alignItems: 'flex-end',
  },
  aiWrapper: {
    alignItems: 'flex-start',
  },
  userBubble: {
    maxWidth: '82%',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 20,
    borderWidth: 1,
  },
  userText: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  aiContainer: {
    maxWidth: '96%',
    gap: 6,
  },
  aiBubble: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  reasoningBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  reasoningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  reasoningTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reasoningTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  reasoningText: {
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 12,
    paddingBottom: 10,
    fontStyle: 'italic',
  },
});
