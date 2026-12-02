import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { RotateCw, ExternalLink } from 'lucide-react-native';
import * as Linking from 'expo-linking';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';

interface PreviewToolbarProps {
  url?: string | null;
  onReload?: () => void;
}

export function PreviewToolbar({ url, onReload }: PreviewToolbarProps) {
  const { colors } = useTheme();

  const handleOpenExternal = async () => {
    if (!url) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await Linking.openURL(url);
    } catch {}
  };

  const handleReload = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    if (onReload) onReload();
  };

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
      <View style={styles.actions}>
        {onReload && (
          <Pressable
            onPress={handleReload}
            hitSlop={8}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
              pressed && { opacity: 0.6 },
            ]}
          >
            <RotateCw
              size={14}
              color={colors.textSecondary}
              strokeWidth={1.8}
            />
          </Pressable>
        )}

        {url && (
          <Pressable
            onPress={handleOpenExternal}
            hitSlop={8}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
              pressed && { opacity: 0.6 },
            ]}
          >
            <ExternalLink
              size={14}
              color={colors.textSecondary}
              strokeWidth={1.8}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm + 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
