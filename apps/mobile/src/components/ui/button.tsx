import React from 'react';
import {
  Pressable,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors, Radius, Typography, Spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
  themeOverride?: 'light' | 'dark';
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
  themeOverride,
}: ButtonProps) {
  const { colors: contextColors, isDark: contextIsDark } = useTheme();

  const activeColors = themeOverride
    ? Colors[themeOverride]
    : contextColors;
  const isDark = themeOverride ? themeOverride === 'dark' : contextIsDark;

  const handlePress = () => {
    if (disabled || loading) return;
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
    }
    onPress();
  };

  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  const isGhost = variant === 'ghost';
  const isDanger = variant === 'danger';

  const isDisabled = disabled || loading;

  const getVariantStyle = () => {
    if (isPrimary) {
      if (isDisabled) {
        return {
          backgroundColor: isDark ? '#202026' : '#E2E2E6',
          borderWidth: 1,
          borderColor: isDark ? '#2A2A32' : '#D1D1D6',
        };
      }
      return {
        backgroundColor: activeColors.primary,
      };
    }
    if (isSecondary) {
      return {
        backgroundColor: activeColors.secondaryButton,
        borderWidth: 1,
        borderColor: activeColors.border,
      };
    }
    if (isGhost) {
      return {
        backgroundColor: 'transparent',
      };
    }
    if (isDanger) {
      return {
        backgroundColor: activeColors.dangerBg,
        borderWidth: 1,
        borderColor: activeColors.dangerBorder,
      };
    }
    return {};
  };

  const getTextStyle = () => {
    if (isPrimary) {
      if (isDisabled) {
        return { color: activeColors.textMuted };
      }
      return { color: activeColors.primaryText };
    }
    if (isSecondary) {
      return { color: activeColors.text };
    }
    if (isGhost) {
      return { color: activeColors.textSecondary };
    }
    if (isDanger) {
      return { color: activeColors.danger };
    }
    return { color: activeColors.text };
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        styles[size],
        getVariantStyle(),
        pressed && !isDisabled && styles.pressed,
        !isPrimary && isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={isPrimary ? activeColors.primaryText : activeColors.text}
        />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.textBase,
              getTextStyle(),
              size === 'sm' && styles.textSm,
              size === 'lg' && styles.textLg,
              icon ? { marginLeft: Spacing.sm } : null,
              textStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  sm: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    minHeight: 36,
  },
  md: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    minHeight: 48,
  },
  lg: {
    paddingVertical: 15,
    paddingHorizontal: 24,
    minHeight: 52,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.45,
  },
  textBase: {
    ...Typography.subtitle,
    fontSize: 15,
    fontWeight: '600',
  },
  textSm: {
    fontSize: 13,
  },
  textLg: {
    fontSize: 16,
  },
});
