import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
  Share,
  Animated,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  X,
  Smartphone,
  Download,
  Copy,
  Check,
  Share2,
  Rocket,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { request, config } from '../../lib/api';

interface ProjectShareSheetProps {
  visible: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle?: string;
  expoUrl?: string | null;
  tunnelUrl?: string | null;
  onUrlResolved?: (details: {
    url?: string;
    tunnelUrl?: string;
    expoUrl?: string;
  }) => void;
  onOpenBuilds?: () => void;
}

export function ProjectShareSheet({
  visible,
  onClose,
  projectId,
  projectTitle,
  expoUrl,
  tunnelUrl,
  onUrlResolved,
  onOpenBuilds,
}: ProjectShareSheetProps) {
  const { colors, isDark } = useTheme();
  const slideAnim = useRef(new Animated.Value(280)).current;

  const [resolvedExpoUrl, setResolvedExpoUrl] = useState<string | null>(
    expoUrl || null
  );
  const [resolvedTunnelUrl, setResolvedTunnelUrl] = useState<string | null>(
    tunnelUrl || null
  );
  const [resolvingTunnel, setResolvingTunnel] = useState(false);

  const [apkUrl, setApkUrl] = useState<string | null>(null);
  const [fetchingApk, setFetchingApk] = useState(false);
  const [noBuildFound, setNoBuildFound] = useState(false);

  const [copiedType, setCopiedType] = useState<'expo' | 'apk' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    setResolvedExpoUrl(expoUrl || null);
    setResolvedTunnelUrl(tunnelUrl || null);
  }, [expoUrl, tunnelUrl]);

  useEffect(() => {
    if (!visible) return;

    setCopiedType(null);
    setStatusMessage(null);
    setNoBuildFound(false);

    slideAnim.setValue(280);
    Animated.spring(slideAnim, {
      toValue: 0,
      damping: 24,
      stiffness: 240,
      mass: 0.9,
      useNativeDriver: true,
    }).start();

    // Auto-resolve Expo tunnel URL if missing so sharing works from any tab
    if (!expoUrl && !tunnelUrl && projectId) {
      let cancelled = false;
      setResolvingTunnel(true);
      request<{
        success: boolean;
        url?: string;
        expoUrl?: string;
        tunnelUrl?: string;
      }>({
        endpoint: `/api/projects/ping/${projectId}`,
        baseUrl: config.backendUrl,
        method: 'GET',
      })
        .then(({ data }) => {
          if (cancelled || !data) return;
          if (data.expoUrl) setResolvedExpoUrl(data.expoUrl);
          if (data.tunnelUrl) setResolvedTunnelUrl(data.tunnelUrl);
          if (data.url || data.tunnelUrl || data.expoUrl) {
            onUrlResolved?.({
              ...(data.url ? { url: data.url } : {}),
              ...(data.tunnelUrl ? { tunnelUrl: data.tunnelUrl } : {}),
              ...(data.expoUrl ? { expoUrl: data.expoUrl } : {}),
            });
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setResolvingTunnel(false);
        });

      return () => {
        cancelled = true;
      };
    }
  }, [visible, projectId]);

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const openNativeShare = async (link: string, shareTitle: string) => {
    try {
      await Share.share(
        Platform.OS === 'ios'
          ? { title: shareTitle, url: link }
          : { title: shareTitle, message: link }
      );
    } catch {}
  };

  const copyLink = async (
    link: string,
    type: 'expo' | 'apk',
    confirmMsg: string
  ) => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    await Clipboard.setStringAsync(link);
    setCopiedType(type);
    setStatusMessage(confirmMsg);
    setTimeout(() => {
      setCopiedType((prev) => (prev === type ? null : prev));
    }, 2000);
  };

  const activeExpoLink = resolvedExpoUrl || resolvedTunnelUrl;

  const handleExpoAction = async (mode: 'copy' | 'share') => {
    if (resolvingTunnel) return;
    if (!activeExpoLink) {
      setStatusMessage(
        'Expo dev server is still starting. Try again in a moment or check Preview.'
      );
      return;
    }

    if (mode === 'copy') {
      await copyLink(activeExpoLink, 'expo', 'Expo Go link copied to clipboard.');
    } else {
      triggerHaptic();
      await openNativeShare(
        activeExpoLink,
        projectTitle || 'Anvilly Expo App'
      );
    }
  };

  const resolveApkUrl = async (): Promise<string | null> => {
    if (apkUrl) return apkUrl;
    if (fetchingApk) return null;

    setFetchingApk(true);
    setStatusMessage(null);
    setNoBuildFound(false);

    try {
      const { data } = await request<{ success: boolean; builds?: any[] }>({
        endpoint: `/api/projects/${projectId}/builds`,
        baseUrl: config.backendUrl,
        method: 'GET',
      });

      if (data.success && Array.isArray(data.builds)) {
        const finished = data.builds.find(
          (b) => b.status === 'FINISHED' && b.artifactUrl
        );
        if (finished?.artifactUrl) {
          setApkUrl(finished.artifactUrl);
          return finished.artifactUrl;
        }

        const active = data.builds.some(
          (b) => b.status === 'IN_PROGRESS' || b.status === 'QUEUED'
        );
        if (active) {
          setStatusMessage(
            'An APK build is currently in progress. Check Deployments shortly.'
          );
          setNoBuildFound(true);
          return null;
        }
      }

      setStatusMessage(
        'No finished APK build found yet. Start a cloud build to share an APK.'
      );
      setNoBuildFound(true);
      return null;
    } catch {
      setStatusMessage('Could not check cloud builds right now.');
      return null;
    } finally {
      setFetchingApk(false);
    }
  };

  const handleApkAction = async (mode: 'copy' | 'share') => {
    if (fetchingApk) return;
    const link = await resolveApkUrl();
    if (!link) return;

    if (mode === 'copy') {
      await copyLink(link, 'apk', 'APK download link copied to clipboard.');
    } else {
      triggerHaptic();
      await openNativeShare(link, `${projectTitle || 'Anvilly App'} (APK)`);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.handleBarWrap}>
            <View
              style={[styles.handleBar, { backgroundColor: colors.border }]}
            />
          </View>

          <View style={styles.headerRow}>
            <View style={styles.headerTextWrap}>
              <Text style={[styles.title, { color: colors.text }]}>
                Share Mobile App
              </Text>
              <Text
                style={[styles.subtitle, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {projectTitle || 'Expo React Native project'}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          </View>

          {statusMessage && (
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.statusText, { color: colors.textSecondary }]}>
                {statusMessage}
              </Text>
              {noBuildFound && onOpenBuilds && (
                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    onOpenBuilds();
                  }}
                  style={[
                    styles.buildsShortcutBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(129, 140, 248, 0.16)'
                        : 'rgba(79, 70, 229, 0.1)',
                      borderColor: isDark
                        ? 'rgba(129, 140, 248, 0.35)'
                        : 'rgba(79, 70, 229, 0.25)',
                    },
                  ]}
                >
                  <Rocket size={12} color="#818CF8" />
                  <Text style={styles.buildsShortcutText}>Deployments</Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Option 1: Expo Go Link */}
          <View
            style={[
              styles.optionCard,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.optionIcon,
                {
                  backgroundColor: isDark
                    ? 'rgba(168, 85, 247, 0.14)'
                    : 'rgba(147, 51, 234, 0.08)',
                  borderColor: isDark
                    ? 'rgba(168, 85, 247, 0.3)'
                    : 'rgba(147, 51, 234, 0.25)',
                },
              ]}
            >
              {resolvingTunnel ? (
                <ActivityIndicator size="small" color="#A855F7" />
              ) : (
                <Smartphone size={17} color="#A855F7" strokeWidth={1.8} />
              )}
            </View>
            <View style={styles.optionTextWrap}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>
                Expo Go Link
              </Text>
              <Text
                style={[styles.optionSub, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {resolvingTunnel
                  ? 'Checking tunnel...'
                  : activeExpoLink || 'Test live in Expo Go app'}
              </Text>
            </View>
            <View style={styles.optionActions}>
              <Pressable
                onPress={() => handleExpoAction('copy')}
                disabled={resolvingTunnel}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.actionIconBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor:
                      copiedType === 'expo'
                        ? 'rgba(16, 185, 129, 0.45)'
                        : colors.border,
                  },
                  pressed && { opacity: 0.65 },
                ]}
              >
                {copiedType === 'expo' ? (
                  <Check size={14} color="#10B981" strokeWidth={2.4} />
                ) : (
                  <Copy size={14} color={colors.textSecondary} />
                )}
              </Pressable>

              {Platform.OS !== 'web' && (
                <Pressable
                  onPress={() => handleExpoAction('share')}
                  disabled={resolvingTunnel}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.actionIconBtn,
                    {
                      backgroundColor: colors.primary,
                      borderColor: colors.primary,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Share2 size={14} color={colors.primaryText} strokeWidth={2} />
                </Pressable>
              )}
            </View>
          </View>

          {/* Option 2: Download APK Link */}
          <View
            style={[
              styles.optionCard,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.optionIcon,
                {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.14)'
                    : 'rgba(16, 185, 129, 0.08)',
                  borderColor: isDark
                    ? 'rgba(16, 185, 129, 0.3)'
                    : 'rgba(16, 185, 129, 0.25)',
                },
              ]}
            >
              {fetchingApk ? (
                <ActivityIndicator size="small" color="#10B981" />
              ) : (
                <Download size={17} color="#10B981" strokeWidth={1.8} />
              )}
            </View>
            <View style={styles.optionTextWrap}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>
                Download APK Link
              </Text>
              <Text
                style={[styles.optionSub, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {apkUrl
                  ? 'Installable Android package ready'
                  : 'Share or copy Android APK URL'}
              </Text>
            </View>
            <View style={styles.optionActions}>
              <Pressable
                onPress={() => handleApkAction('copy')}
                disabled={fetchingApk}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.actionIconBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor:
                      copiedType === 'apk'
                        ? 'rgba(16, 185, 129, 0.45)'
                        : colors.border,
                  },
                  pressed && { opacity: 0.65 },
                ]}
              >
                {copiedType === 'apk' ? (
                  <Check size={14} color="#10B981" strokeWidth={2.4} />
                ) : (
                  <Copy size={14} color={colors.textSecondary} />
                )}
              </Pressable>

              {Platform.OS !== 'web' && (
                <Pressable
                  onPress={() => handleApkAction('share')}
                  disabled={fetchingApk}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.actionIconBtn,
                    {
                      backgroundColor: colors.primary,
                      borderColor: colors.primary,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Share2 size={14} color={colors.primaryText} strokeWidth={2} />
                </Pressable>
              )}
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: Radius.xl + 4,
    borderTopRightRadius: Radius.xl + 4,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 38 : Spacing.xl,
    gap: 12,
  },
  handleBarWrap: {
    alignItems: 'center',
    paddingBottom: 2,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 2,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
    lineHeight: 17,
  },
  buildsShortcutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  buildsShortcutText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#A5B4FC',
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  optionIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  optionSub: {
    fontSize: 12,
    marginTop: 1.5,
  },
  optionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
