import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Sun, Moon, Laptop } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Spacing } from '../../constants/theme';
import type { ThemeMode } from '../../stores/theme-store';

export interface ThemeAppearanceCardProps {
  themeMode: ThemeMode;
  onSelectTheme: (mode: ThemeMode) => void;
}

export function ThemeAppearanceCard({
  themeMode,
  onSelectTheme,
}: ThemeAppearanceCardProps) {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={[
        styles.groupedCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          padding: Spacing.md,
        },
      ]}
    >
      <View style={styles.appearanceHeaderRow}>
        <View
          style={[
            styles.iconSquare,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          {themeMode === 'light' ? (
            <Sun size={17} color={colors.text} strokeWidth={1.8} />
          ) : (
            <Moon size={17} color={colors.text} strokeWidth={1.8} />
          )}
        </View>
        <View style={styles.itemTextWrap}>
          <Text style={[styles.itemTitle, { color: colors.text }]}>
            Display Theme
          </Text>
          <Text style={[styles.itemSubtitle, { color: colors.textMuted }]}>
            {themeMode === 'system'
              ? 'System default'
              : themeMode === 'light'
              ? 'Light theme'
              : 'Dark theme'}
          </Text>
        </View>
      </View>

      {/* Apple 3-segment switcher */}
      <View
        style={[
          styles.themeSegmentTrack,
          { backgroundColor: colors.surfaceElevated },
        ]}
      >
        <Pressable
          onPress={() => onSelectTheme('system')}
          style={[
            styles.themeSegmentBtn,
            themeMode === 'system' && {
              backgroundColor: colors.surface,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: isDark ? 0.35 : 0.08,
              shadowRadius: 2,
              elevation: 1,
            },
          ]}
        >
          <Laptop
            size={14}
            color={
              themeMode === 'system'
                ? colors.text
                : colors.textSecondary
            }
            strokeWidth={2}
          />
          <Text
            style={[
              styles.themeSegmentText,
              {
                color:
                  themeMode === 'system'
                    ? colors.text
                    : colors.textSecondary,
                fontWeight: themeMode === 'system' ? '600' : '500',
              },
            ]}
          >
            System
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onSelectTheme('light')}
          style={[
            styles.themeSegmentBtn,
            themeMode === 'light' && {
              backgroundColor: colors.surface,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: isDark ? 0.35 : 0.08,
              shadowRadius: 2,
              elevation: 1,
            },
          ]}
        >
          <Sun
            size={14}
            color={
              themeMode === 'light' ? colors.text : colors.textSecondary
            }
            strokeWidth={2}
          />
          <Text
            style={[
              styles.themeSegmentText,
              {
                color:
                  themeMode === 'light'
                    ? colors.text
                    : colors.textSecondary,
                fontWeight: themeMode === 'light' ? '600' : '500',
              },
            ]}
          >
            Light
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onSelectTheme('dark')}
          style={[
            styles.themeSegmentBtn,
            themeMode === 'dark' && {
              backgroundColor: colors.surface,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: isDark ? 0.35 : 0.08,
              shadowRadius: 2,
              elevation: 1,
            },
          ]}
        >
          <Moon
            size={14}
            color={
              themeMode === 'dark' ? colors.text : colors.textSecondary
            }
            strokeWidth={2}
          />
          <Text
            style={[
              styles.themeSegmentText,
              {
                color:
                  themeMode === 'dark'
                    ? colors.text
                    : colors.textSecondary,
                fontWeight: themeMode === 'dark' ? '600' : '500',
              },
            ]}
          >
            Dark
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  groupedCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  appearanceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconSquare: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  itemTextWrap: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  itemSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  themeSegmentTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    marginTop: 14,
  },
  themeSegmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 9,
    gap: 6,
  },
  themeSegmentText: {
    fontSize: 12.5,
  },
});
