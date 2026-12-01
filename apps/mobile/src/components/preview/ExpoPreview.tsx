import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Linking from 'expo-linking';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Copy, Check, Smartphone, QrCode, Rocket, ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { PreviewToolbar } from './PreviewToolbar';

interface ExpoPreviewProps {
  tunnelUrl: string;
  expoUrl?: string | null;
  projectId?: string;
  onReload?: () => void;
  onOpenBuilds?: () => void;
}

export function ExpoPreview({
  tunnelUrl,
  expoUrl,
  projectId,
  onReload,
  onOpenBuilds,
}: ExpoPreviewProps) {
  const { colors, isDark } = useTheme();
  const [copied, setCopied] = useState(false);

  const targetExpoScheme =
    expoUrl || tunnelUrl.replace(/^https?:\/\//, 'exp://');

  const handleOpenExpoGo = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await Linking.openURL(targetExpoScheme);
    } catch {}
  };

  const handleCopy = async () => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await Clipboard.setStringAsync(tunnelUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <PreviewToolbar
        url={tunnelUrl}
        onReload={onReload}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* QR Code Container */}
        <View
          style={[
            styles.qrCard,
            {
              backgroundColor: '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          <QRCode
            value={tunnelUrl}
            size={190}
            backgroundColor="#FFFFFF"
            color="#000000"
          />
        </View>

        {/* Action Button: Open in Expo Go */}
        <Pressable
          onPress={handleOpenExpoGo}
          style={({ pressed }) => [
            styles.openBtn,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Smartphone size={16} color={colors.primaryText} strokeWidth={2.2} />
          <Text style={[styles.openBtnText, { color: colors.primaryText }]}>
            Open in Expo Go
          </Text>
        </Pressable>

        {/* Copy Tunnel URL Pill */}
        <Pressable
          onPress={handleCopy}
          style={({ pressed }) => [
            styles.urlPill,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
        >
          <Text
            style={[
              styles.urlText,
              {
                color: colors.textSecondary,
                fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
              },
            ]}
            numberOfLines={1}
            ellipsizeMode="middle"
          >
            {tunnelUrl}
          </Text>
          {copied ? (
            <Check size={14} color="#10B981" strokeWidth={2.4} />
          ) : (
            <Copy size={14} color={colors.textMuted} strokeWidth={1.8} />
          )}
        </Pressable>

        {/* Instructions Box */}
        <View
          style={[
            styles.instructionCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.instructHeader}>
            <QrCode size={14} color={colors.textSecondary} strokeWidth={2} />
            <Text
              style={[styles.instructTitle, { color: colors.textSecondary }]}
            >
              How to preview on phone
            </Text>
          </View>
          <Text style={[styles.instructStep, { color: colors.text }]}>
            1. Install the <Text style={{ fontWeight: '700' }}>Expo Go</Text> app
            from App Store or Google Play.
          </Text>
          <Text style={[styles.instructStep, { color: colors.text }]}>
            2. On iOS, scan the QR code using your Camera app. On Android, scan
            directly inside the Expo Go app.
          </Text>
        </View>

        {/* EAS Cloud Builds Action Card */}
        {onOpenBuilds && (
          <Pressable
            onPress={() => {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } catch {}
              onOpenBuilds();
            }}
            style={({ pressed }) => [
              styles.deployCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              pressed && { backgroundColor: colors.surfaceElevated },
            ]}
          >
            <View style={styles.deployCardLeft}>
              <View
                style={[
                  styles.deployIconBox,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Rocket size={17} color={colors.text} strokeWidth={1.8} />
              </View>
              <View style={styles.deployTextWrap}>
                <Text style={[styles.deployTitle, { color: colors.text }]}>
                  Deploy Standalone APK / AAB
                </Text>
                <Text
                  style={[styles.deploySubtitle, { color: colors.textSecondary }]}
                >
                  Compile installable binaries with EAS Cloud
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.textSecondary} />
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  qrCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
    marginTop: Spacing.sm,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    maxWidth: 280,
    paddingVertical: 13,
    borderRadius: Radius.md,
  },
  openBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  urlPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 280,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  urlText: {
    fontSize: 12,
    flex: 1,
    paddingRight: 8,
  },
  instructionCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 8,
    marginTop: Spacing.sm,
  },
  instructHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  instructTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  instructStep: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  deployCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
  },
  deployCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  deployIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deployTextWrap: {
    flex: 1,
  },
  deployTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  deploySubtitle: {
    fontSize: 11.5,
    marginTop: 1.5,
  },
});
