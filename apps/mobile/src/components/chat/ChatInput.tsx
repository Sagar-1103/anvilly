import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { ArrowUp, Square } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';

interface ChatInputProps {
  onSend: (prompt: string) => void;
  onStop?: () => void;
  isBusy: boolean;
  disabled?: boolean;
}

export function ChatInput({
  onSend,
  onStop,
  isBusy,
  disabled = false,
}: ChatInputProps) {
  const { colors } = useTheme();
  const [text, setText] = useState('');

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || isBusy || disabled) return;

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}

    onSend(trimmed);
    setText('');
  };

  const handleStop = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    if (onStop) onStop();
  };

  const canSend = text.trim().length > 0 && !isBusy && !disabled;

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
          styles.inputContainer,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={isBusy ? 'Agent is working...' : 'Ask follow-up or request changes...'}
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={2000}
          editable={!isBusy && !disabled}
          style={[styles.input, { color: colors.text }]}
        />

        {isBusy ? (
          <Pressable
            onPress={handleStop}
            hitSlop={8}
            style={[
              styles.actionBtn,
              { backgroundColor: colors.danger },
            ]}
          >
            <Square size={13} color="#FFFFFF" fill="#FFFFFF" />
          </Pressable>
        ) : (
          <Pressable
            onPress={handleSend}
            disabled={!canSend}
            hitSlop={8}
            style={[
              styles.actionBtn,
              {
                backgroundColor: canSend ? colors.primary : colors.surface,
                borderColor: canSend ? colors.primary : colors.border,
              },
            ]}
          >
            <ArrowUp
              size={16}
              color={canSend ? colors.primaryText : colors.textMuted}
              strokeWidth={2.4}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs + 2,
    paddingBottom: Platform.OS === 'ios' ? Spacing.sm : Spacing.md,
    borderTopWidth: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 46,
    maxHeight: 120,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 20,
    paddingTop: 6,
    paddingBottom: 6,
    maxHeight: 100,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    borderWidth: 1,
  },
});
