import React, { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  ActivityIndicator,
  Pressable,
  Alert,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, CloudUpload, X, Sparkles, WifiOff } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { useNetwork } from '../../hooks/use-network';
import { useChatStore } from '../../stores/chat-store';
import { useProjectStore } from '../../stores/project-store';
import { offlineQueue, useOfflineQueueStore } from '../../lib/queue';
import { Radius, Spacing } from '../../constants/theme';
import { MessageBubble } from './MessageBubble';
import { QnACard } from './QnACard';
import { ActionGroupCard, type GroupedActionItem } from './ActionGroupCard';
import { AgentThinking } from './AgentThinking';
import { ChatInput } from './ChatInput';
import { ModelVaultModal } from '../modals/ModelVaultModal';
import type { ChatMessage, QnAQuestion } from '../../types/chat';

type TimelineItem =
  | { kind: 'message'; id: string; message: ChatMessage }
  | { kind: 'action-group'; id: string; actions: GroupedActionItem[] };

export function ChatView() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<TimelineItem>>(null);
  const isNearBottomRef = useRef(true);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevMsgCountRef = useRef(0);
  const baselineHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const keyboardHeightRef = useRef(0);
  const [androidKeyboardOffset, setAndroidKeyboardOffset] = useState(0);

  const {
    currentProjectId,
    messages,
    streamingText,
    activeToolCalls,
    pendingQuestion,
    isBusy,
    isLoadingHistory,
    isReconciling,
    error,
    sendPrompt,
    answerQuestion,
    abortStreaming,
    clearError,
  } = useChatStore();

  const { isConnected } = useNetwork();
  const queueItems = useOfflineQueueStore((s) => s.items);
  const activeQueueActionId = useOfflineQueueStore((s) => s.activeActionId);
  const projectQueuedItems = useMemo(
    () =>
      queueItems.filter(
        (q) =>
          q.type === 'send_prompt' &&
          q.projectId === currentProjectId &&
          q.id !== activeQueueActionId
      ),
    [queueItems, currentProjectId, activeQueueActionId]
  );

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

  const resolvedModel =
    selectedCred && selectedCred.provider === activeProvider && activeModel
      ? activeModel
      : selectedCred?.model || undefined;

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

  const scrollToBottom = useCallback((force = false, delayMs = 80) => {
    if (!force && !isNearBottomRef.current) return;
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(() => {
      scrollTimerRef.current = null;
      listRef.current?.scrollToEnd({ animated: true });
    }, delayMs);
  }, []);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const computeAndroidOffset = (kbHeight: number) => {
      if (Platform.OS !== 'android') return 0;
      if (kbHeight <= 0) return 0;
      const shrankBy =
        baselineHeightRef.current > 0 && currentHeightRef.current > 0
          ? Math.max(0, baselineHeightRef.current - currentHeightRef.current)
          : 0;
      return Math.max(0, kbHeight - shrankBy);
    };

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const kbHeight = e.endCoordinates?.height ?? 0;
      keyboardHeightRef.current = kbHeight;
      if (Platform.OS === 'android') {
        setAndroidKeyboardOffset(computeAndroidOffset(kbHeight));
      }
      if (isNearBottomRef.current) {
        scrollToBottom(true, 60);
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      keyboardHeightRef.current = 0;
      if (Platform.OS === 'android') {
        setAndroidKeyboardOffset(0);
      }
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [scrollToBottom]);

  const handleContainerLayout = useCallback((e: LayoutChangeEvent) => {
    const height = e.nativeEvent.layout.height;
    currentHeightRef.current = height;
    if (keyboardHeightRef.current <= 0 && !Keyboard.isVisible()) {
      baselineHeightRef.current = height;
      return;
    }
    if (Platform.OS === 'android' && keyboardHeightRef.current > 0) {
      const shrankBy =
        baselineHeightRef.current > 0
          ? Math.max(0, baselineHeightRef.current - height)
          : 0;
      setAndroidKeyboardOffset(Math.max(0, keyboardHeightRef.current - shrankBy));
    }
  }, []);

  useEffect(() => {
    const prevCount = prevMsgCountRef.current;
    prevMsgCountRef.current = timelineItems.length;
    const lastMsg = messages[messages.length - 1];
    const hasNewUserMsg =
      timelineItems.length > prevCount && lastMsg?.role === 'USER';

    scrollToBottom(Boolean(hasNewUserMsg || pendingQuestion));
  }, [
    timelineItems.length,
    streamingText,
    liveActions.length,
    pendingQuestion,
    messages,
    scrollToBottom,
  ]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
      const distanceFromBottom =
        contentSize.height - (contentOffset.y + layoutMeasurement.height);
      isNearBottomRef.current = distanceFromBottom < 120;
    },
    []
  );

  const handleSend = (prompt: string): boolean => {
    if (!selectedCred) {
      if (!isConnected) {
        Alert.alert(
          'API Key Required',
          'Connect to the internet once to add an API key before queueing messages.'
        );
        return false;
      }
      setModelModalView('add');
      setShowModelModal(true);
      return false;
    }

    isNearBottomRef.current = true;
    void sendPrompt(prompt, {
      provider: selectedCred.provider,
      credentialId: selectedCred.id,
      model: resolvedModel,
    });
    return true;
  };

  const isOfflineUncached =
    !isConnected &&
    messages.length === 0 &&
    error === 'No internet connection';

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
      style={[
        styles.keyboardContainer,
        Platform.OS === 'android' && androidKeyboardOffset > 0
          ? { paddingBottom: androidKeyboardOffset }
          : null,
      ]}
      onLayout={handleContainerLayout}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 104 : 0}
    >
      {/* Error Banner */}
      {error && !isOfflineUncached && (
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
        keyboardShouldPersistTaps="handled"
        onScroll={handleScroll}
        scrollEventThrottle={100}
        renderItem={({ item }) => {
          if (item.kind === 'action-group') {
            return <ActionGroupCard actions={item.actions} />;
          }

          const msg = item.message;
          const normalizedName = String(msg.name || '')
            .toLowerCase()
            .replace(/_/g, '');

          if (msg.type === 'TOOL_CALL' && normalizedName === 'qnatool') {
            const qData: QnAQuestion | null = msg.questionData || (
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
                    expired: msg.expired ?? qData.expired,
                  }}
                  isOffline={!isConnected}
                  onCustomFocus={() => scrollToBottom(true, 220)}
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
                  isOffline={!isConnected}
                  onCustomFocus={() => scrollToBottom(true, 220)}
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

            {/* Background session reconciliation indicator */}
            {isReconciling && !isBusy ? (
              <View
                style={[
                  styles.syncPill,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <ActivityIndicator size="small" color={colors.textSecondary} />
                <Text style={[styles.syncText, { color: colors.textSecondary }]}>
                  Syncing latest AI response...
                </Text>
              </View>
            ) : null}

            {/* Offline queued prompts for this project */}
            {projectQueuedItems.map((q) => (
              <View
                key={q.id}
                style={[
                  styles.queuedBubble,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.queuedText, { color: colors.text }]}>
                  {q.prompt}
                </Text>
                <View style={styles.queuedMetaRow}>
                  <View style={styles.queuedBadge}>
                    <CloudUpload size={11.5} color={colors.accentAmber} strokeWidth={2} />
                    <Text
                      style={[
                        styles.queuedBadgeText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Queued
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => offlineQueue.dequeue(q.id)}
                    hitSlop={8}
                  >
                    <X size={13} color={colors.textMuted} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        }
        ListEmptyComponent={
          projectQueuedItems.length > 0 ? undefined : (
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
                {isOfflineUncached ? (
                  <WifiOff size={22} color={colors.textSecondary} strokeWidth={1.9} />
                ) : (
                  <Sparkles size={24} color="#A5B4FC" />
                )}
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {isOfflineUncached
                  ? 'Chat unavailable offline'
                  : 'Workspace Initialized'}
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                {isOfflineUncached
                  ? "Connect once to load this project's chat history. You can still queue prompts below."
                  : 'Send a message below to build features, adjust styling, or inspect code.'}
              </Text>
            </View>
          )
        }
      />

      {/* Bottom Input Bar with Model Switcher */}
      <ChatInput
        onSend={handleSend}
        onStop={abortStreaming}
        onInputFocus={() => scrollToBottom(true, 100)}
        isBusy={isBusy}
        hasPendingQuestion={Boolean(pendingQuestion)}
        isOffline={!isConnected}
        selectedCred={selectedCred}
        activeModel={resolvedModel}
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
    paddingBottom: Spacing.lg,
  },
  footerWrap: {
    gap: 6,
    paddingBottom: 4,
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
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  syncText: {
    fontSize: 12,
    fontWeight: '500',
  },
  queuedBubble: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginTop: 8,
    opacity: 0.88,
  },
  queuedText: {
    fontSize: 14,
    lineHeight: 20,
  },
  queuedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 10,
  },
  queuedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  queuedBadgeText: {
    fontSize: 11,
    fontWeight: '500',
  },
});
