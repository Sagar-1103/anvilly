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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  X,
  Smartphone,
  Download,
  Copy,
  Check,
  Share2,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { request, config } from '../../lib/api';
import { networkManager } from '../../lib/network';
import { CACHE_KEYS, mmkv } from '../../lib/storage';
import type { ProjectBuild } from '../../types/build';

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
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(280)).current;

  const [resolvedExpoUrl, setResolvedExpoUrl] = useState<string | null>(
    expoUrl || null
  );
  const [resolvedTunnelUrl, setResolvedTunnelUrl] = useState<string | null>(
    tunnelUrl || null
  );
  const [resolvingTunnel, setResolvingTunnel] = useState(false);

  const [apkUrl, setApkUrl] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'expo' | 'apk' | null>(null);
  const [expoHint, setExpoHint] = useState<string | null>(null);

  useEffect(() => {
    setResolvedExpoUrl(expoUrl || null);
    setResolvedTunnelUrl(tunnelUrl || null);
  }, [expoUrl, tunnelUrl]);

  useEffect(() => {
    if (!visible) return;

    let cancelled = false;
    setCopiedType(null);
    setExpoHint(null);

    const cachedDetail = projectId
      ? mmkv.getObject<{ expoUrl?: string; tunnelUrl?: string }>(
          CACHE_KEYS.projectDetail(projectId)
        )
      : null;
    const cachedBuilds = projectId
      ? mmkv.getObject<ProjectBuild[]>(CACHE_KEYS.builds(projectId))
      : null;

    const initialExpo = expoUrl || cachedDetail?.expoUrl || null;
    const initialTunnel = tunnelUrl || cachedDetail?.tunnelUrl || null;
    setResolvedExpoUrl(initialExpo);
    setResolvedTunnelUrl(initialTunnel);

    const findFinishedApk = (list?: ProjectBuild[] | null) =>
      Array.isArray(list)
        ? list.find(
            (b) =>
              b.status === 'FINISHED' &&
              Boolean(b.artifactUrl) &&
              (!b.buildType || b.buildType === 'APK')
          )
        : undefined;

    const cachedFinished = findFinishedApk(cachedBuilds);
    setApkUrl(cachedFinished?.artifactUrl || null);

    slideAnim.setValue(280);
    Animated.spring(slideAnim, {
      toValue: 0,
      damping: 24,
      stiffness: 240,
      mass: 0.9,
      useNativeDriver: true,
    }).start();

    if (projectId && networkManager.getIsOnline()) {
      // Auto-resolve Expo tunnel URL when online if not yet known
      if (!initialExpo && !initialTunnel) {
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
              const resolved = {
                ...(data.url ? { url: data.url } : {}),
                ...(data.tunnelUrl ? { tunnelUrl: data.tunnelUrl } : {}),
                ...(data.expoUrl ? { expoUrl: data.expoUrl } : {}),
              };
              mmkv.setObject(CACHE_KEYS.projectDetail(projectId), {
                ...cachedDetail,
                ...resolved,
              });
              onUrlResolved?.(resolved);
            }
          })
          .catch(() => {})
          .finally(() => {
            if (!cancelled) setResolvingTunnel(false);
          });
      }

      // Check builds so Download APK Link only renders when a finished APK exists
      request<{ success: boolean; builds?: ProjectBuild[] }>({
        endpoint: `/api/projects/${projectId}/builds`,
        baseUrl: config.backendUrl,
        method: 'GET',
      })
        .then(({ data }) => {
          if (cancelled || !data?.success || !Array.isArray(data.builds)) return;
          mmkv.setObject(CACHE_KEYS.builds(projectId), data.builds);
          mmkv.setTimestamp(`builds:${projectId}`);
          const finished = findFinishedApk(data.builds);
          setApkUrl(finished?.artifactUrl || null);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [visible, projectId, expoUrl, tunnelUrl]);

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

  const copyLink = async (link: string, type: 'expo' | 'apk') => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    await Clipboard.setStringAsync(link);
    setCopiedType(type);
    setTimeout(() => {
      setCopiedType((prev) => (prev === type ? null : prev));
    }, 2000);
  };

  const activeExpoLink = resolvedExpoUrl || resolvedTunnelUrl;

  const handleExpoAction = async (mode: 'copy' | 'share') => {
    if (resolvingTunnel) return;
    if (!activeExpoLink) {
      setExpoHint(
        networkManager.getIsOnline()
          ? 'Dev server still starting...'
          : 'Connect to load Expo link'
      );
      setTimeout(() => setExpoHint(null), 2200);
      return;
    }

    if (mode === 'copy') {
      await copyLink(activeExpoLink, 'expo');
    } else {
      triggerHaptic();
      await openNativeShare(
        activeExpoLink,
        projectTitle || 'Anvilly Expo App'
      );
    }
  };

  const handleApkAction = async (mode: 'copy' | 'share') => {
    if (!apkUrl) return;

    if (mode === 'copy') {
      await copyLink(apkUrl, 'apk');
    } else {
      triggerHaptic();
      await openNativeShare(apkUrl, `${projectTitle || 'Anvilly App'} (APK)`);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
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
              paddingBottom: Math.max(insets.bottom, 16) + 16,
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
                style={[
                  styles.optionSub,
                  {
                    color:
                      copiedType === 'expo'
                        ? colors.success
                        : expoHint
                          ? colors.accentAmber
                          : colors.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                {copiedType === 'expo'
                  ? 'Copied to clipboard'
                  : expoHint
                    ? expoHint
                    : resolvingTunnel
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
                    opacity: !activeExpoLink && !resolvingTunnel ? 0.55 : 1,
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
                      opacity: !activeExpoLink && !resolvingTunnel ? 0.55 : 1,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Share2 size={14} color={colors.primaryText} strokeWidth={2} />
                </Pressable>
              )}
            </View>
          </View>

          {/* Option 2: Download APK Link (only shown when a finished APK build exists) */}
          {apkUrl ? (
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
                <Download size={17} color="#10B981" strokeWidth={1.8} />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={[styles.optionTitle, { color: colors.text }]}>
                  Download APK Link
                </Text>
                <Text
                  style={[
                    styles.optionSub,
                    {
                      color:
                        copiedType === 'apk'
                          ? colors.success
                          : colors.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {copiedType === 'apk'
                    ? 'Copied to clipboard'
                    : 'Installable Android package ready'}
                </Text>
              </View>
              <View style={styles.optionActions}>
                <Pressable
                  onPress={() => handleApkAction('copy')}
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
          ) : null}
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
