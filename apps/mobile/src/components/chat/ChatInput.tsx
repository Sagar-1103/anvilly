import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { ArrowUp, Square, Cpu, ChevronDown } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { getProviderDisplayName } from '../../constants/providers';
import type { UserCredential } from '../../types/project';

interface ChatInputProps {
  onSend: (prompt: string) => boolean | void;
  onStop?: () => void;
  onInputFocus?: () => void;
  isBusy: boolean;
  hasPendingQuestion?: boolean;
  isOffline?: boolean;
  disabled?: boolean;
  selectedCred?: UserCredential | null;
  activeModel?: string;
  onOpenModelModal?: () => void;
}

export function ChatInput({
  onSend,
  onStop,
  onInputFocus,
  isBusy,
  hasPendingQuestion = false,
  isOffline = false,
  disabled = false,
  selectedCred,
  activeModel,
  onOpenModelModal,
}: ChatInputProps) {
  const { colors, isDark } = useTheme();
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || isBusy || disabled) return;

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}

    const sent = onSend(trimmed);
    if (sent !== false) {
      setText('');
    }
  };

  const handleStop = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    if (onStop) onStop();
  };

  const canSend = text.trim().length > 0 && !isBusy && !disabled;
  const modelLabel = selectedCred
    ? `${getProviderDisplayName(selectedCred.provider)} · ${
        activeModel || selectedCred.model || 'Default'
      }`
    : 'Add API Key';

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.composerCard,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: isFocused
              ? 'rgba(99, 102, 241, 0.6)'
              : colors.border,
          },
        ]}
      >
        <TextInput
          value={text}
          onChangeText={setText}
          onFocus={() => {
            setIsFocused(true);
            onInputFocus?.();
          }}
          onBlur={() => setIsFocused(false)}
          placeholder={
            hasPendingQuestion
              ? 'Select or enter your answer above...'
              : isBusy
                ? 'Agent is working...'
                : isOffline
                  ? 'Queue a message...'
                  : 'Describe what to build or change...'
          }
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={2000}
          editable={!isBusy && !disabled}
          style={[styles.input, { color: colors.text }]}
        />

        {/* Bottom Toolbar inside Composer */}
        <View
          style={[
            styles.toolbarRow,
            { borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : colors.border },
          ]}
        >
          <View style={styles.toolbarLeft}>
            {onOpenModelModal ? (
              <Pressable
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    try {
                      Haptics.selectionAsync();
                    } catch {}
                  }
                  onOpenModelModal();
                }}
                style={({ pressed }) => [
                  styles.modelChip,
                  {
                    backgroundColor: colors.surface,
                    borderColor: selectedCred ? colors.border : colors.dangerBorder,
                  },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Cpu
                  size={12}
                  color={selectedCred ? '#A5B4FC' : colors.danger}
                  strokeWidth={2}
                />
                <Text
                  style={[
                    styles.modelChipText,
                    { color: selectedCred ? colors.textSecondary : colors.danger },
                  ]}
                  numberOfLines={1}
                >
                  {modelLabel}
                </Text>
                <ChevronDown size={11.5} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.toolbarRight}>
            {isBusy ? (
              <Pressable
                onPress={handleStop}
                hitSlop={8}
                style={[styles.actionBtn, { backgroundColor: colors.danger, borderColor: colors.danger }]}
              >
                <Square size={12} color="#FFFFFF" fill="#FFFFFF" />
              </Pressable>
            ) : (
              <Pressable
                onPress={handleSend}
                disabled={!canSend}
                hitSlop={8}
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: canSend
                      ? isOffline
                        ? colors.accentAmber
                        : '#5856D6'
                      : colors.surface,
                    borderColor: canSend
                      ? isOffline
                        ? colors.accentAmber
                        : '#6366F1'
                      : colors.border,
                    opacity: canSend ? 1 : 0.45,
                  },
                ]}
              >
                <ArrowUp
                  size={16}
                  color={
                    canSend
                      ? isOffline && isDark
                        ? '#111114'
                        : '#FFFFFF'
                      : colors.textMuted
                  }
                  strokeWidth={2.4}
                />
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs + 3,
    paddingBottom: Platform.OS === 'ios' ? Spacing.sm : Spacing.md,
    borderTopWidth: 1,
  },
  composerCard: {
    borderRadius: Radius.lg + 2,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
    gap: 6,
  },
  input: {
    fontSize: 14,
    lineHeight: 20,
    minHeight: 38,
    maxHeight: 110,
    paddingTop: 2,
    paddingBottom: 2,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 7,
    borderTopWidth: 1,
    gap: 8,
  },
  toolbarLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  toolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  modelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    flexShrink: 1,
  },
  modelChipText: {
    fontSize: 11.5,
    fontWeight: '500',
    flexShrink: 1,
  },
  actionBtn: {
    width: 31,
    height: 31,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
