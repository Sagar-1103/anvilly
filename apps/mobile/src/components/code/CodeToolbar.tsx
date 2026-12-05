import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import {
  ArrowLeft,
  Copy,
  Check,
  Search,
  WrapText,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { FileTypeIcon } from './FileTypeIcon';

interface CodeToolbarProps {
  filePath: string;
  code: string;
  isLoading?: boolean;
  wordWrap: boolean;
  showSearch: boolean;
  onToggleWordWrap: () => void;
  onToggleSearch: () => void;
  onBack: () => void;
}

export function CodeToolbar({
  filePath,
  code,
  isLoading = false,
  wordWrap,
  showSearch,
  onToggleWordWrap,
  onToggleSearch,
  onBack,
}: CodeToolbarProps) {
  const { colors, isDark } = useTheme();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (isLoading || !code) return;
    try {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      await Clipboard.setStringAsync(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const fileName = filePath.split('/').pop() || filePath;

  return (
    <View
      style={[
        styles.toolbar,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.left}>
        <Pressable
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
            pressed && { opacity: 0.6 },
          ]}
        >
          <ArrowLeft
            size={14}
            color={colors.textSecondary}
            strokeWidth={2}
          />
        </Pressable>

        <FileTypeIcon fileName={fileName} size={14} />

        <View style={styles.titleWrap}>
          <Text
            style={[styles.fileName, { color: colors.text }]}
            numberOfLines={1}
          >
            {fileName}
          </Text>
          <Text
            style={[styles.filePath, { color: colors.textMuted }]}
            numberOfLines={1}
            ellipsizeMode="middle"
          >
            {filePath}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={onToggleSearch}
          disabled={isLoading}
          hitSlop={6}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: showSearch
                ? isDark
                  ? 'rgba(139, 92, 246, 0.18)'
                  : 'rgba(124, 58, 237, 0.1)'
                : colors.surfaceElevated,
              borderColor: showSearch
                ? isDark
                  ? 'rgba(139, 92, 246, 0.4)'
                  : 'rgba(124, 58, 237, 0.3)'
                : colors.border,
              opacity: isLoading ? 0.45 : 1,
            },
            pressed && !isLoading && { opacity: 0.65 },
          ]}
        >
          <Search
            size={13.5}
            color={showSearch ? '#A78BFA' : colors.textSecondary}
            strokeWidth={1.9}
          />
        </Pressable>

        <Pressable
          onPress={onToggleWordWrap}
          disabled={isLoading}
          hitSlop={6}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: wordWrap
                ? isDark
                  ? 'rgba(139, 92, 246, 0.18)'
                  : 'rgba(124, 58, 237, 0.1)'
                : colors.surfaceElevated,
              borderColor: wordWrap
                ? isDark
                  ? 'rgba(139, 92, 246, 0.4)'
                  : 'rgba(124, 58, 237, 0.3)'
                : colors.border,
              opacity: isLoading ? 0.45 : 1,
            },
            pressed && !isLoading && { opacity: 0.65 },
          ]}
        >
          <WrapText
            size={13.5}
            color={wordWrap ? '#A78BFA' : colors.textSecondary}
            strokeWidth={1.9}
          />
        </Pressable>

        <Pressable
          onPress={handleCopy}
          disabled={isLoading}
          hitSlop={6}
          style={({ pressed }) => [
            styles.copyBtn,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: copied
                ? 'rgba(16, 185, 129, 0.45)'
                : colors.border,
              opacity: isLoading ? 0.45 : 1,
            },
            pressed && { opacity: 0.65 },
          ]}
        >
          {copied ? (
            <>
              <Check size={12.5} color="#10B981" strokeWidth={2.4} />
              <Text style={[styles.copyText, { color: '#10B981' }]}>Copied</Text>
            </>
          ) : (
            <>
              <Copy size={12.5} color={colors.textSecondary} strokeWidth={1.8} />
              <Text style={[styles.copyText, { color: colors.textSecondary }]}>
                Copy
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingRight: 8,
  },
  backBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
  },
  fileName: {
    fontSize: 13,
    fontWeight: '600',
  },
  filePath: {
    fontSize: 10.5,
    marginTop: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  copyText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
