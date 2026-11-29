import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { ArrowLeft, Copy, Check } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';

interface CodeToolbarProps {
  filePath: string;
  code: string;
  onBack: () => void;
}

export function CodeToolbar({ filePath, code, onBack }: CodeToolbarProps) {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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

      <Pressable
        onPress={handleCopy}
        hitSlop={8}
        style={({ pressed }) => [
          styles.copyBtn,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
          pressed && { opacity: 0.6 },
        ]}
      >
        {copied ? (
          <>
            <Check size={13} color="#10B981" strokeWidth={2.4} />
            <Text style={[styles.copyText, { color: '#10B981' }]}>Copied</Text>
          </>
        ) : (
          <>
            <Copy size={13} color={colors.textSecondary} strokeWidth={1.8} />
            <Text
              style={[styles.copyText, { color: colors.textSecondary }]}
            >
              Copy
            </Text>
          </>
        )}
      </Pressable>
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
    gap: 10,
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
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  copyText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
