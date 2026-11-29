import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { AlertCircle, X, Sparkles } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { useChatStore } from '../../stores/chat-store';
import { Radius, Spacing } from '../../constants/theme';
import { MessageBubble } from './MessageBubble';
import { ToolCallCard } from './ToolCallCard';
import { QnACard } from './QnACard';
import { AgentThinking } from './AgentThinking';
import { ChatInput } from './ChatInput';

export function ChatView() {
  const { colors } = useTheme();
  const listRef = useRef<FlatList>(null);

  const {
    messages,
    streamingText,
    activeToolCalls,
    pendingQuestion,
    isBusy,
    isLoadingHistory,
    error,
    sendPrompt,
    answerQuestion,
    abortStreaming,
    clearError,
  } = useChatStore();

  const scrollToBottom = () => {
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, streamingText, activeToolCalls.length, pendingQuestion]);

  if (isLoadingHistory && messages.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Loading project workspace...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboardContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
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
            <AlertCircle size={16} color={colors.danger} strokeWidth={2} />
            <Text
              style={[styles.errorText, { color: colors.danger }]}
              numberOfLines={3}
            >
              {error}
            </Text>
          </View>
          <Pressable onPress={clearError} hitSlop={10}>
            <X size={16} color={colors.danger} />
          </Pressable>
        </View>
      )}

      {/* Messages Timeline */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          if (item.type === 'TOOL_CALL') {
            return (
              <ToolCallCard
                name={item.name || 'tool'}
                arguments={item.arguments}
                status={item.status || 'complete'}
              />
            );
          }
          return <MessageBubble message={item} />;
        }}
        ListFooterComponent={
          <View style={styles.footerWrap}>
            {/* Active In-flight Tool Calls */}
            {activeToolCalls.map((t, idx) => (
              <ToolCallCard
                key={`active-${t.name}-${idx}`}
                name={t.name}
                arguments={t.arguments}
                status={t.status}
              />
            ))}

            {/* In-flight Q&A card */}
            {pendingQuestion && (
              <QnACard
                question={pendingQuestion}
                onAnswer={async (ans) => {
                  await answerQuestion(pendingQuestion.questionId, ans);
                }}
              />
            )}

            {/* In-flight live streaming text */}
            {streamingText ? (
              <MessageBubble
                message={{
                  id: 'live-streaming',
                  role: 'AI',
                  type: 'TEXT',
                  content: streamingText,
                }}
              />
            ) : null}

            {/* Waiting indicator */}
            {isBusy && !streamingText && activeToolCalls.length === 0 && !pendingQuestion ? (
              <AgentThinking />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View
              style={[
                styles.emptyIconBox,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Sparkles size={24} color={colors.textSecondary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              Workspace Initialized
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Send a message below to build features, adjust styling, or inspect code.
            </Text>
          </View>
        }
      />

      {/* Bottom Input Bar */}
      <ChatInput
        onSend={(prompt) => sendPrompt(prompt)}
        onStop={abortStreaming}
        isBusy={isBusy}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  footerWrap: {
    gap: 4,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  errorContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 8,
  },
  errorText: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
  },
  emptyIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
  },
});
