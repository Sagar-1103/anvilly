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
  Sparkles,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { BuildType } from '../../types/build';

export interface BuildTriggerProps {
  hasToken: boolean;
  hasActiveBuild: boolean;
  isTriggering: boolean;
  onTriggerBuild: (type: BuildType) => void;
  onOpenTokenSetup: () => void;
}

export function BuildTrigger({
  hasToken,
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
      {/* Title & Badge Row */}
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Rocket size={18} color={colors.text} strokeWidth={1.8} />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>
              Deploy to Android
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Cloud EAS compilation with zero local setup
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.platformBadge,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.platformBadgeText, { color: colors.textSecondary }]}>
            Android
          </Text>
        </View>
      </View>

      {/* Build Type Segmented Switcher */}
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
            strokeWidth={isApk ? 2.2 : 1.8}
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
            APK (Preview)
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
            strokeWidth={!isApk ? 2.2 : 1.8}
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
            AAB (Google Play)
          </Text>
        </Pressable>
      </View>

      {/* Explanatory Info Card */}
      <View
        style={[
          styles.infoCard,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.infoText, { color: colors.textSecondary }]}>
          {isApk
            ? 'Produces a standalone .apk package ready for immediate sideloading and testing on physical Android devices.'
            : 'Produces an optimized Android App Bundle (.aab) ready to submit directly to Google Play Store.'}
        </Text>
      </View>

      {/* Missing Token Banner */}
      {!hasToken && (
        <View
          style={[
            styles.warningCard,
            {
              backgroundColor: isDark
                ? 'rgba(234, 179, 8, 0.1)'
                : 'rgba(234, 179, 8, 0.08)',
              borderColor: isDark
                ? 'rgba(234, 179, 8, 0.28)'
                : 'rgba(234, 179, 8, 0.2)',
            },
          ]}
        >
          <View style={styles.warningLeft}>
            <Key size={16} color="#EAB308" />
            <Text style={[styles.warningText, { color: '#EAB308' }]}>
              Expo Access Token required to run cloud builds.
            </Text>
          </View>
          <Pressable
            onPress={() => {
              triggerHaptic();
              onOpenTokenSetup();
            }}
            style={[styles.setupTokenBtn, { backgroundColor: '#EAB308' }]}
          >
            <Text style={styles.setupTokenBtnText}>Set Up</Text>
          </Pressable>
        </View>
      )}

      {/* Active Build Banner */}
      {hasActiveBuild && (
        <View
          style={[
            styles.activeBuildBanner,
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
          <Clock size={15} color="#3B82F6" />
          <Text style={[styles.activeBuildText, { color: '#3B82F6' }]}>
            A cloud build is currently compiling. Only one build can run at a time per project.
          </Text>
        </View>
      )}

      {/* Primary CTA */}
      <Pressable
        onPress={handleStartBuild}
        disabled={!hasToken || hasActiveBuild || isTriggering}
        style={[
          styles.ctaBtn,
          {
            backgroundColor:
              hasToken && !hasActiveBuild && !isTriggering
                ? colors.primary
                : colors.surfaceElevated,
            opacity: hasToken && !hasActiveBuild && !isTriggering ? 1 : 0.6,
          },
        ]}
      >
        {isTriggering ? (
          <ActivityIndicator size="small" color={colors.primaryText} />
        ) : (
          <>
            <Sparkles size={16} color={colors.primaryText} strokeWidth={2.2} />
            <Text style={[styles.ctaBtnText, { color: colors.primaryText }]}>
              {isApk ? 'Start APK Build' : 'Start AAB Build'}
            </Text>
          </>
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
    justifyContent: 'space-between',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  platformBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  platformBadgeText: {
    fontSize: 11.5,
    fontWeight: '600',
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
    gap: 7,
  },
  segmentBtnText: {
    fontSize: 13,
  },
  infoCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  infoText: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  warningLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  warningText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  setupTokenBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  setupTokenBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#000000',
  },
  activeBuildBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  activeBuildText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
    lineHeight: 16,
  },
  ctaBtn: {
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});
