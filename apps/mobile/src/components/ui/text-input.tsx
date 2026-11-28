import React, { useState } from 'react';
import {
  View,
  TextInput as NativeTextInput,
  Text,
  StyleSheet,
  TextInputProps,
  Pressable,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { Colors, Radius, Typography, Spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  themeOverride?: 'light' | 'dark';
}

export function TextInput({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  secureTextEntry,
  style,
  themeOverride,
  ...props
}: InputProps) {
  const { colors: contextColors } = useTheme();
  const activeColors = themeOverride ? Colors[themeOverride] : contextColors;

  const [isFocused, setIsFocused] = useState(false);
  const [isSecure, setIsSecure] = useState(secureTextEntry);

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, { color: activeColors.textSecondary }]}>
          {label}
        </Text>
      )}
      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: activeColors.surfaceElevated,
            borderColor: activeColors.border,
          },
          isFocused && {
            borderColor: activeColors.borderFocus,
            backgroundColor: activeColors.surface,
          },
          error ? { borderColor: activeColors.danger } : null,
        ]}
      >
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
        <NativeTextInput
          placeholderTextColor={activeColors.textMuted}
          secureTextEntry={isSecure}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[styles.input, { color: activeColors.text }, style]}
          {...props}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setIsSecure(!isSecure)}
            hitSlop={8}
            style={styles.rightButton}
          >
            {isSecure ? (
              <EyeOff size={17} color={activeColors.textMuted} strokeWidth={1.8} />
            ) : (
              <Eye size={17} color={activeColors.textSecondary} strokeWidth={1.8} />
            )}
          </Pressable>
        ) : rightIcon ? (
          <View style={styles.rightIcon}>{rightIcon}</View>
        ) : null}
      </View>
      {error ? (
        <Text style={[styles.errorText, { color: activeColors.danger }]}>
          {error}
        </Text>
      ) : helperText ? (
        <Text style={[styles.helperText, { color: activeColors.textMuted }]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  label: {
    ...Typography.caption,
    fontWeight: '500',
    marginBottom: Spacing.xs + 2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
  },
  leftIcon: {
    marginRight: Spacing.sm + 2,
  },
  input: {
    flex: 1,
    ...Typography.body,
    paddingVertical: 10,
  },
  rightButton: {
    paddingLeft: Spacing.sm,
    paddingVertical: 4,
  },
  rightIcon: {
    paddingLeft: Spacing.sm,
  },
  errorText: {
    ...Typography.caption,
    marginTop: Spacing.xs,
  },
  helperText: {
    ...Typography.caption,
    marginTop: Spacing.xs,
  },
});
