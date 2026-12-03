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
  ChevronRight,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { BuildType, UserExpoTokenInfo } from '../../types/build';

export interface BuildTriggerProps {
  expoToken: UserExpoTokenInfo | null;
  isLoadingToken?: boolean;
  hasActiveBuild: boolean;
  isTriggering: boolean;
  isOffline?: boolean;
  onTriggerBuild: (type: BuildType) => void;
  onOpenTokenSetup: () => void;
}

export function BuildTrigger({
  expoToken,
  hasActiveBuild,
  isTriggering,
  isOffline = false,
  onTriggerBuild,
  onOpenTokenSetup,
}: BuildTriggerProps) {
  const { colors, isDark } = useTheme();
  const [selectedType, setSelectedType] = useState<BuildType>('APK');

  const hasToken = !!expoToken;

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

  const handlePrimaryPress = () => {
    if (isOffline) return;
    if (!hasToken) {
      triggerHaptic();
      onOpenTokenSetup();
      return;
    }
    if (hasActiveBuild || isTriggering) return;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    onTriggerBuild(selectedType);
  };

  const isApk = selectedType === 'APK';
  const isBuildDisabled =
    isOffline || (hasToken && (hasActiveBuild || isTriggering));
  const monoFont = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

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
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <Rocket size={17} color={colors.text} strokeWidth={1.8} />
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

      {/* Connected account */}
      {expoToken && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Manage Expo Access Token"
          disabled={isOffline}
          onPress={() => {
            if (isOffline) return;
            triggerHaptic();
            onOpenTokenSetup();
          }}
          style={({ pressed }) => [
            styles.accountRow,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
            isOffline && { opacity: 0.5 },
            pressed && !isOffline && { backgroundColor: colors.surfaceElevated },
          ]}
        >
          <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
          <Text
            style={[styles.accountText, { color: colors.text }]}
            numberOfLines={1}
          >
            {expoToken.username ? `@${expoToken.username}` : 'Expo Account'}
          </Text>
          <Text
            style={[
              styles.accountToken,
              { color: colors.textMuted, fontFamily: monoFont },
            ]}
            numberOfLines={1}
          >
            {expoToken.tokenPreview}
          </Text>
          <ChevronRight size={15} color={colors.textMuted} strokeWidth={2} />
        </Pressable>
      )}

      {/* Active Build Notice */}
      {hasActiveBuild && (
        <View
          style={[
            styles.activeBanner,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          <Clock size={14} color={colors.accentBlue} />
          <Text style={[styles.activeText, { color: colors.textSecondary }]}>
            A cloud build is already running for this project.
          </Text>
        </View>
      )}

      {/* Primary CTA */}
      <View style={styles.ctaGroup}>
        <Pressable
          accessibilityRole="button"
          onPress={handlePrimaryPress}
          disabled={isBuildDisabled}
          style={({ pressed }) => [
            styles.ctaBtn,
            !isBuildDisabled
              ? { backgroundColor: colors.primary }
              : {
                  backgroundColor: colors.surfaceElevated,
                  borderWidth: 1,
                  borderColor: colors.border,
                },
            pressed &&
              !isBuildDisabled && {
                opacity: 0.88,
                transform: [{ scale: 0.985 }],
              },
          ]}
        >
          {isTriggering ? (
            <ActivityIndicator size="small" color={colors.primaryText} />
          ) : !hasToken ? (
            <View style={styles.ctaRow}>
              <Key
                size={15}
                color={!isBuildDisabled ? colors.primaryText : colors.textMuted}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.ctaBtnText,
                  {
                    color: !isBuildDisabled
                      ? colors.primaryText
                      : colors.textMuted,
                  },
                ]}
              >
                Connect Expo Token
              </Text>
            </View>
          ) : (
            <Text
              style={[
                styles.ctaBtnText,
                {
                  color: !isBuildDisabled
                    ? colors.primaryText
                    : colors.textMuted,
                },
              ]}
            >
              {isApk ? 'Start APK Build' : 'Start AAB Build'}
            </Text>
          )}
        </Pressable>

        {!hasToken ? (
          <Text
            style={[
              styles.ctaCaption,
              { color: isOffline ? colors.accentAmber : colors.textMuted },
            ]}
          >
            {isOffline
              ? 'Connect to internet to link an Expo token'
              : 'Requires an expo.dev personal access token'}
          </Text>
        ) : isOffline ? (
          <Text style={[styles.ctaCaption, { color: colors.textMuted }]}>
            Connect to internet to start a new build
          </Text>
        ) : null}
      </View>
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
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 1.5,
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
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 2,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  accountText: {
    fontSize: 13,
    fontWeight: '600',
  },
  accountToken: {
    flex: 1,
    fontSize: 12,
    textAlign: 'right',
    marginRight: 2,
  },
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  activeText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  ctaGroup: {
    gap: 8,
  },
  ctaBtn: {
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctaBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  ctaCaption: {
    fontSize: 12,
    textAlign: 'center',
  },
});
