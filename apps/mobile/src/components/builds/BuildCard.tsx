import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Linking,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Smartphone,
  Package,
  Download,
  ExternalLink,
  XCircle,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Share2,
} from 'lucide-react-native';
import { Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { ProjectBuild } from '../../types/build';
import { BuildStatusBadge } from './BuildStatusBadge';

export interface BuildCardProps {
  build: ProjectBuild;
  onCancel: (buildId: string) => void;
  isCanceling?: boolean;
}

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / (1000 * 60));
    const diffHour = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHour / 24);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    return `${diffDays}d ago`;
  } catch {
    return 'Recently';
  }
}

export function BuildCard({ build, onCancel, isCanceling = false }: BuildCardProps) {
  const { colors, isDark } = useTheme();
  const [showError, setShowError] = useState(false);
  const [copiedError, setCopiedError] = useState(false);

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleDownload = () => {
    if (!build.artifactUrl) return;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    Linking.openURL(build.artifactUrl);
  };

  const handleOpenDashboard = () => {
    const dashboardUrl =
      build.expoBuildUrl ||
      (build.expoBuildId
        ? `https://expo.dev/builds/${build.expoBuildId}`
        : null);
    if (!dashboardUrl) return;
    triggerHaptic();
    Linking.openURL(dashboardUrl);
  };

  const handleShareArtifact = async () => {
    if (!build.artifactUrl) return;
    triggerHaptic();
    if (Platform.OS === 'web') {
      await Clipboard.setStringAsync(build.artifactUrl);
      return;
    }
    try {
      await Share.share(
        Platform.OS === 'ios'
          ? { title: `Download ${build.buildType}`, url: build.artifactUrl }
          : { title: `Download ${build.buildType}`, message: build.artifactUrl }
      );
    } catch {}
  };

  const handleCancel = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS === 'web') {
      if (window.confirm('Cancel this in-progress EAS build?')) {
        onCancel(build.id);
      }
    } else {
      Alert.alert(
        'Cancel Build',
        'Are you sure you want to cancel this EAS Cloud Build? This will stop worker machine compilation.',
        [
          { text: 'Keep Building', style: 'cancel' },
          {
            text: 'Cancel Build',
            style: 'destructive',
            onPress: () => onCancel(build.id),
          },
        ]
      );
    }
  };

  const handleCopyError = async () => {
    if (!build.errorDetails) return;
    triggerHaptic();
    await Clipboard.setStringAsync(build.errorDetails);
    setCopiedError(true);
    setTimeout(() => setCopiedError(false), 2000);
  };

  const isApk = build.buildType === 'APK';
  const isFinished = build.status === 'FINISHED';
  const isErrored = build.status === 'ERRORED';
  const isActive = build.status === 'QUEUED' || build.status === 'IN_PROGRESS';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isActive
            ? isDark
              ? 'rgba(59, 130, 246, 0.45)'
              : 'rgba(59, 130, 246, 0.35)'
            : colors.border,
        },
      ]}
    >
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            {isApk ? (
              <Smartphone size={17} color={colors.text} strokeWidth={1.8} />
            ) : (
              <Package size={17} color={colors.text} strokeWidth={1.8} />
            )}
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>
              {isApk ? 'Android APK' : 'Android App Bundle (AAB)'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {build.profile === 'PREVIEW'
                ? 'Preview profile · Standalone install'
                : 'Production profile · Google Play'}
            </Text>
          </View>
        </View>
        <BuildStatusBadge status={build.status} />
      </View>

      {/* Meta Row: Timestamp & Cloud details */}
      <View style={styles.metaRow}>
        <Text style={[styles.metaText, { color: colors.textMuted }]}>
          Started {formatRelativeTime(build.createdAt)}
        </Text>
        {build.expoBuildId && (
          <Text style={[styles.metaTextMono, { color: colors.textMuted }]}>
            ID: {build.expoBuildId.substring(0, 8)}
          </Text>
        )}
      </View>

      {/* In-Progress Info Box */}
      {isActive && (
        <View
          style={[
            styles.inProgressBox,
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
          <ActivityIndicator size="small" color="#3B82F6" />
          <Text style={[styles.inProgressText, { color: '#3B82F6' }]}>
            {build.status === 'QUEUED'
              ? 'Waiting for available EAS builder VM...'
              : 'Compiling native dependencies & assembling APK...'}
          </Text>
        </View>
      )}

      {/* Errored Callout Box */}
      {isErrored && build.errorDetails && (
        <View
          style={[
            styles.errorBox,
            {
              backgroundColor: colors.dangerBg,
              borderColor: colors.dangerBorder,
            },
          ]}
        >
          <Pressable
            onPress={() => setShowError(!showError)}
            style={styles.errorHeader}
          >
            <Text style={[styles.errorTitle, { color: colors.danger }]}>
              Build Compilation Error
            </Text>
            {showError ? (
              <ChevronUp size={15} color={colors.danger} />
            ) : (
              <ChevronDown size={15} color={colors.danger} />
            )}
          </Pressable>

          {showError && (
            <View style={styles.errorBody}>
              <Text
                style={[
                  styles.errorDetails,
                  { color: colors.textSecondary },
                ]}
              >
                {build.errorDetails}
              </Text>
              <Pressable
                onPress={handleCopyError}
                style={[
                  styles.copyErrorBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                {copiedError ? (
                  <>
                    <Check size={13} color={colors.success} />
                    <Text
                      style={[
                        styles.copyErrorText,
                        { color: colors.success },
                      ]}
                    >
                      Copied!
                    </Text>
                  </>
                ) : (
                  <>
                    <Copy size={13} color={colors.textSecondary} />
                    <Text
                      style={[
                        styles.copyErrorText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Copy Error
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        {isFinished && build.artifactUrl && (
          <>
            <Pressable
              onPress={handleDownload}
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.primary },
              ]}
            >
              <Download
                size={15}
                color={colors.primaryText}
                strokeWidth={2.2}
              />
              <Text
                style={[styles.primaryBtnText, { color: colors.primaryText }]}
              >
                Download {isApk ? 'APK' : 'Bundle'}
              </Text>
            </Pressable>

            {Platform.OS !== 'web' && (
              <Pressable
                onPress={handleShareArtifact}
                hitSlop={6}
                style={[
                  styles.iconActionBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Share2
                  size={15}
                  color={colors.textSecondary}
                  strokeWidth={1.9}
                />
              </Pressable>
            )}
          </>
        )}

        {(build.expoBuildUrl || build.expoBuildId) && (
          <Pressable
            onPress={handleOpenDashboard}
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <ExternalLink
              size={14}
              color={colors.textSecondary}
              strokeWidth={1.8}
            />
            <Text
              style={[
                styles.secondaryBtnText,
                { color: colors.textSecondary },
              ]}
            >
              EAS Logs
            </Text>
          </Pressable>
        )}

        {isActive && (
          <Pressable
            onPress={handleCancel}
            disabled={isCanceling}
            style={[
              styles.cancelBtn,
              {
                backgroundColor: colors.dangerBg,
                borderColor: colors.dangerBorder,
              },
            ]}
          >
            {isCanceling ? (
              <ActivityIndicator size="small" color={colors.danger} />
            ) : (
              <>
                <XCircle size={14} color={colors.danger} />
                <Text
                  style={[styles.cancelBtnText, { color: colors.danger }]}
                >
                  Cancel Build
                </Text>
              </>
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  metaText: {
    fontSize: 12,
  },
  metaTextMono: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  inProgressBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  inProgressText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
  },
  errorBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorTitle: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  errorBody: {
    gap: 8,
    paddingTop: 4,
  },
  errorDetails: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  copyErrorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  copyErrorText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  primaryBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  secondaryBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '500',
  },
  cancelBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
