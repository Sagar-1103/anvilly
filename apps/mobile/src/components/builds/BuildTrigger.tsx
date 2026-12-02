import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Rocket,
  Smartphone,
  Package,
  Key,
  Clock,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { BuildType } from '../../types/build';

export interface BuildTriggerProps {
  hasToken: boolean;
  isLoadingToken?: boolean;
  hasActiveBuild: boolean;
  isTriggering: boolean;
  onTriggerBuild: (type: BuildType) => void;
  onOpenTokenSetup: () => void;
}

export function BuildTrigger({
  hasToken,
  isLoadingToken = false,
  hasActiveBuild,
  isTriggering,
  onTriggerBuild,
  onOpenTokenSetup,
}: BuildTriggerProps) {
  const { colors, isDark } = useTheme();
  const [selectedType, setSelectedType] = useState<BuildType>('APK');

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleSelectType = (type: BuildType) => {
    triggerHaptic();
    setSelectedType(type);
  };

  const handleStartBuild = () => {
    if (!hasToken || hasActiveBuild || isTriggering) return;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    onTriggerBuild(selectedType);
  };

  const isApk = selectedType === 'APK';
  const canStart = hasToken && !hasActiveBuild && !isTriggering;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Card Header */}
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: isDark
                ? 'rgba(99, 102, 241, 0.14)'
                : 'rgba(79, 70, 229, 0.08)',
              borderColor: isDark
                ? 'rgba(129, 140, 248, 0.3)'
                : 'rgba(79, 70, 229, 0.22)',
            },
          ]}
        >
          <Rocket size={17} color="#818CF8" strokeWidth={1.9} />
        </View>
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: colors.text }]}>
            Android Cloud Build
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Compile standalone binaries with EAS Cloud
          </Text>
        </View>
      </View>

      {/* Format Segmented Switcher */}
      <View
        style={[
          styles.segmentTrack,
          { backgroundColor: colors.surfaceElevated },
        ]}
      >
        <Pressable
          onPress={() => handleSelectType('APK')}
          style={[
            styles.segmentBtn,
            isApk && {
              backgroundColor: colors.surface,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: isDark ? 0.35 : 0.08,
              shadowRadius: 2,
              elevation: 1,
            },
          ]}
        >
          <Smartphone
            size={14}
            color={isApk ? colors.text : colors.textSecondary}
            strokeWidth={isApk ? 2.1 : 1.8}
          />
          <Text
            style={[
              styles.segmentBtnText,
              {
                color: isApk ? colors.text : colors.textSecondary,
                fontWeight: isApk ? '600' : '500',
              },
            ]}
          >
            APK · Install
          </Text>
        </Pressable>

        <Pressable
          onPress={() => handleSelectType('AAB')}
          style={[
            styles.segmentBtn,
            !isApk && {
              backgroundColor: colors.surface,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: isDark ? 0.35 : 0.08,
              shadowRadius: 2,
              elevation: 1,
            },
          ]}
        >
          <Package
            size={14}
            color={!isApk ? colors.text : colors.textSecondary}
            strokeWidth={!isApk ? 2.1 : 1.8}
          />
          <Text
            style={[
              styles.segmentBtnText,
              {
                color: !isApk ? colors.text : colors.textSecondary,
                fontWeight: !isApk ? '600' : '500',
              },
            ]}
          >
            AAB · Play Store
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.formatDesc, { color: colors.textSecondary }]}>
        {isApk
          ? 'Standalone .apk package ready to install and test directly on Android devices.'
          : 'Optimized Android App Bundle (.aab) ready for Google Play Console submission.'}
      </Text>

      {/* Missing Token Prompt */}
      {!hasToken && !isLoadingToken && (
        <Pressable
          onPress={() => {
            triggerHaptic();
            onOpenTokenSetup();
          }}
          style={({ pressed }) => [
            styles.tokenPrompt,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
        >
          <View style={styles.tokenPromptLeft}>
            <Key size={14} color="#EAB308" strokeWidth={2} />
            <Text style={[styles.tokenPromptText, { color: colors.text }]}>
              Expo Access Token required to build
            </Text>
          </View>
          <Text style={styles.tokenPromptAction}>Connect</Text>
        </Pressable>
      )}

      {/* Active Build Notice */}
      {hasActiveBuild && (
        <View
          style={[
            styles.activeBanner,
            {
              backgroundColor: isDark
                ? 'rgba(59, 130, 246, 0.08)'
                : 'rgba(59, 130, 246, 0.05)',
              borderColor: isDark
                ? 'rgba(59, 130, 246, 0.25)'
                : 'rgba(59, 130, 246, 0.2)',
            },
          ]}
        >
          <Clock size={14} color="#3B82F6" />
          <Text style={styles.activeText}>
            A cloud build is already running for this project.
          </Text>
        </View>
      )}

      {/* Primary CTA */}
      <Pressable
        onPress={handleStartBuild}
        disabled={!canStart}
        style={({ pressed }) => [
          styles.ctaBtn,
          canStart
            ? { backgroundColor: colors.primary }
            : {
                backgroundColor: colors.surfaceElevated,
                borderWidth: 1,
                borderColor: colors.border,
              },
          pressed && canStart && { opacity: 0.85 },
        ]}
      >
        {isTriggering ? (
          <ActivityIndicator size="small" color={colors.primaryText} />
        ) : (
          <Text
            style={[
              styles.ctaBtnText,
              {
                color: canStart ? colors.primaryText : colors.textMuted,
              },
            ]}
          >
            {isApk ? 'Start APK Build' : 'Start AAB Build'}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 9,
    gap: 6,
  },
  segmentBtnText: {
    fontSize: 13,
  },
  formatDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    paddingHorizontal: 2,
  },
  tokenPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 8,
  },
  tokenPromptLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  tokenPromptText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
  },
  tokenPromptAction: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#EAB308',
  },
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  activeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#3B82F6',
    flex: 1,
  },
  ctaBtn: {
    height: 46,
    borderRadius: Radius.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});
