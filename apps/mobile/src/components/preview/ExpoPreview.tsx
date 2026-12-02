import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Linking from 'expo-linking';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  Copy,
  Check,
  Smartphone,
  Rocket,
  ChevronRight,
  RotateCw,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';

interface ExpoPreviewProps {
  tunnelUrl: string;
  expoUrl?: string | null;
  isRefreshing?: boolean;
  onReload?: () => void;
  onOpenBuilds?: () => void;
}

export function ExpoPreview({
  tunnelUrl,
  expoUrl,
  isRefreshing = false,
  onReload,
  onOpenBuilds,
}: ExpoPreviewProps) {
  const { colors, isDark } = useTheme();
  const [copied, setCopied] = useState(false);

  const targetExpoScheme =
    expoUrl ||
    (tunnelUrl.startsWith('https://')
      ? tunnelUrl.replace(/^https:\/\//, 'exps://')
      : tunnelUrl.replace(/^http:\/\//, 'exp://'));

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleOpenExpoGo = async () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await Linking.openURL(targetExpoScheme);
    } catch {
      Alert.alert(
        'Expo Go Not Found',
        'Install the Expo Go app from the App Store or Google Play to open this preview.'
      );
    }
  };

  const handleCopy = async () => {
    triggerHaptic();
    try {
      await Clipboard.setStringAsync(targetExpoScheme);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleReload = () => {
    if (isRefreshing || !onReload) return;
    triggerHaptic();
    onReload();
  };

  const monoFont = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.canvas}
      showsVerticalScrollIndicator={false}
      refreshControl={
        onReload ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleReload}
            tintColor={colors.primary}
          />
        ) : undefined
      }
    >
      <View style={styles.centerGroup}>
        <View
          style={[
            styles.qrFrame,
            {
              backgroundColor: '#FFFFFF',
              borderColor: isDark ? 'rgba(255,255,255,0.08)' : colors.border,
            },
          ]}
        >
          <QRCode
            value={targetExpoScheme}
            size={192}
            backgroundColor="#FFFFFF"
            color="#09090B"
          />
        </View>

        <Text style={[styles.hintText, { color: colors.textSecondary }]}>
          Scan QR or launch directly in Expo Go
        </Text>

        <View style={styles.actionsStack}>
          <Pressable
            onPress={handleOpenExpoGo}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: colors.primary },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Smartphone
              size={16}
              color={colors.primaryText}
              strokeWidth={2.1}
            />
            <Text style={[styles.primaryBtnText, { color: colors.primaryText }]}>
              Open in Expo Go
            </Text>
          </Pressable>

          <View style={styles.urlRow}>
            <Pressable
              onPress={handleCopy}
              style={({ pressed }) => [
                styles.urlPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: copied
                    ? 'rgba(16, 185, 129, 0.45)'
                    : colors.border,
                },
                pressed && { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Text
                style={[
                  styles.urlText,
                  { color: colors.textSecondary, fontFamily: monoFont },
                ]}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {targetExpoScheme}
              </Text>
              {copied ? (
                <Check size={13.5} color="#10B981" strokeWidth={2.4} />
              ) : (
                <Copy size={13.5} color={colors.textMuted} strokeWidth={1.8} />
              )}
            </Pressable>

            {onReload && (
              <Pressable
                onPress={handleReload}
                disabled={isRefreshing}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.refreshBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && { backgroundColor: colors.surfaceElevated },
                ]}
              >
                {isRefreshing ? (
                  <ActivityIndicator size="small" color={colors.textSecondary} />
                ) : (
                  <RotateCw
                    size={15}
                    color={colors.textSecondary}
                    strokeWidth={1.9}
                  />
                )}
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {onOpenBuilds && (
        <Pressable
          onPress={() => {
            triggerHaptic();
            onOpenBuilds();
          }}
          style={({ pressed }) => [
            styles.buildsLink,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
        >
          <Rocket size={14} color="#818CF8" strokeWidth={2} />
          <Text style={[styles.buildsLinkText, { color: colors.text }]}>
            Deploy Standalone APK / AAB
          </Text>
          <ChevronRight size={14} color={colors.textMuted} />
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  canvas: {
    flexGrow: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
    gap: Spacing.lg,
  },
  centerGroup: {
    flex: 1,
    width: '100%',
    maxWidth: 280,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  qrFrame: {
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  hintText: {
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 2,
  },
  actionsStack: {
    width: '100%',
    gap: 10,
    marginTop: 4,
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13.5,
    borderRadius: Radius.lg,
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  urlRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  urlPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  urlText: {
    flex: 1,
    fontSize: 11.5,
  },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buildsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  buildsLinkText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
