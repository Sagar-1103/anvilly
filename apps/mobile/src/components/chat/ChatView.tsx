import React, { useRef, useEffect, useMemo, useState } from 'react';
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
import { useProjectStore } from '../../stores/project-store';
import { Radius, Spacing } from '../../constants/theme';
import { MessageBubble } from './MessageBubble';
import { QnACard } from './QnACard';
import { ActionGroupCard, type GroupedActionItem } from './ActionGroupCard';
import { AgentThinking } from './AgentThinking';
import { ChatInput } from './ChatInput';
import { ModelVaultModal } from '../modals/ModelVaultModal';
import type { ChatMessage } from '../../types/chat';

type TimelineItem =
  | { kind: 'message'; id: string; message: ChatMessage }
  | { kind: 'action-group'; id: string; actions: GroupedActionItem[] };

export function ChatView() {
  const { colors } = useTheme();
  const listRef = useRef<FlatList<TimelineItem>>(null);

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

  const {
    credentials,
    activeProvider,
    activeModel,
    fetchCredentials,
  } = useProjectStore();

  const [showModelModal, setShowModelModal] = useState(false);
  const [modelModalView, setModelModalView] = useState<'picker' | 'vault' | 'add'>('picker');

  useEffect(() => {
    if (credentials.length === 0) {
      fetchCredentials();
    }
  }, [credentials.length, fetchCredentials]);

  const selectedCred =
    credentials.find((c) => c.provider === activeProvider) ||
    credentials[0] ||
    null;

  // Group consecutive non-QnA tool calls into collapsible ActionGroupCards
  const timelineItems = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];
    let currentActions: GroupedActionItem[] = [];

    const flushActions = () => {
      if (currentActions.length > 0) {
        items.push({
          kind: 'action-group',
          id: `grp-${currentActions[0].id}`,
          actions: currentActions,
        });
        currentActions = [];
      }
    };

    for (const msg of messages) {
      const normalized = String(msg.name || '').toLowerCase().replace(/_/g, '');
      const isQna = msg.type === 'TOOL_CALL' && normalized === 'qnatool';

      if (msg.type === 'TOOL_CALL' && !isQna) {
        currentActions.push({
          id: msg.id,
          name: msg.name || 'tool',
          arguments: msg.arguments,
          status: msg.status || 'complete',
        });
      } else {
        flushActions();
        items.push({
          kind: 'message',
          id: msg.id,
          message: msg,
        });
      }
    }

    flushActions();
    return items;
  }, [messages]);

  const liveActions = useMemo<GroupedActionItem[]>(
    () =>
      activeToolCalls
        .filter((t) => String(t.name || '').toLowerCase().replace(/_/g, '') !== 'qnatool')
        .map((t, idx) => ({
          id: `live-${t.name}-${idx}`,
          name: t.name,
          arguments: t.arguments,
          status: t.status,
        })),
    [activeToolCalls]
  );

  const scrollToBottom = () => {
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [timelineItems.length, streamingText, liveActions.length, pendingQuestion]);

  const handleSend = (prompt: string) => {
    if (!selectedCred) {
      setModelModalView('add');
      setShowModelModal(true);
      return;
    }

    sendPrompt(prompt, {
      provider: selectedCred.provider,
      credentialId: selectedCred.id,
      model: activeModel || selectedCred.model || undefined,
    });
  };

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
        data={timelineItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          if (item.kind === 'action-group') {
            return <ActionGroupCard actions={item.actions} />;
          }

          const msg = item.message;
          const normalizedName = String(msg.name || '')
            .toLowerCase()
            .replace(/_/g, '');

          if (msg.type === 'TOOL_CALL' && normalizedName === 'qnatool') {
            const qData = msg.questionData || (
              msg.arguments?.question
                ? {
                    questionId: msg.callId || msg.id,
                    question: msg.arguments.question,
                    options: Array.isArray(msg.arguments.options)
                      ? msg.arguments.options
                      : [],
                    recommended: msg.arguments.recommended,
                  }
                : null
            );

            if (qData) {
              const selectedAns =
                msg.selectedAnswer ||
                msg.questionData?.selectedAnswer ||
                (typeof msg.result === 'string' && msg.result.trim()
                  ? msg.result
                  : undefined);
              const isAnswered = Boolean(msg.answered ?? selectedAns);

              return (
                <QnACard
                  question={{
                    ...qData,
                    answered: isAnswered,
                    selectedAnswer: selectedAns,
                  }}
                  onAnswer={async (ans) => {
                    await answerQuestion(qData.questionId, ans);
                  }}
                />
              );
            }
          }

          return <MessageBubble message={msg} />;
        }}
        ListFooterComponent={
          <View style={styles.footerWrap}>
            {/* Active In-flight Tool Calls grouped */}
            {liveActions.length > 0 && (
              <ActionGroupCard actions={liveActions} isCurrentTurn={true} />
            )}

            {/* Fallback in-flight Q&A card if not yet in timeline messages */}
            {pendingQuestion &&
              !messages.some(
                (m) => m.id === `q-${pendingQuestion.questionId}`
              ) && (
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
            {isBusy &&
            !streamingText &&
            liveActions.length === 0 &&
            !pendingQuestion ? (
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
              <Sparkles size={24} color="#A5B4FC" />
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

      {/* Bottom Input Bar with Model Switcher */}
      <ChatInput
        onSend={handleSend}
        onStop={abortStreaming}
        isBusy={isBusy}
        selectedCred={selectedCred}
        activeModel={activeModel}
        onOpenModelModal={() => {
          setModelModalView(selectedCred ? 'picker' : 'add');
          setShowModelModal(true);
        }}
      />

      {/* Model & Key Vault Modal */}
      <ModelVaultModal
        visible={showModelModal}
        onClose={() => setShowModelModal(false)}
        initialView={modelModalView}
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
    maxWidth: 260,
    lineHeight: 19,
  },
});
