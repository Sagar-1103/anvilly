import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { AlertCircle, RotateCw, Globe, WifiOff } from 'lucide-react-native';
import { router } from 'expo-router';
import { useTheme } from '../../hooks/use-theme';
import { useNetwork } from '../../hooks/use-network';
import { usePreview } from '../../hooks/use-preview';
import { Radius, Spacing } from '../../constants/theme';
import { WebPreview } from './WebPreview';
import { ExpoPreview } from './ExpoPreview';

interface PreviewContainerProps {
  projectId: string;
  template?: string;
  initialUrl?: string | null;
  initialTunnelUrl?: string | null;
  initialExpoUrl?: string | null;
  isActive?: boolean;
  refreshTick?: number;
}

export function PreviewContainer({
  projectId,
  template,
  initialUrl,
  initialTunnelUrl,
  initialExpoUrl,
  isActive = true,
  refreshTick = 0,
}: PreviewContainerProps) {
  const { colors } = useTheme();
  const { isConnected } = useNetwork();

  const {
    url,
    tunnelUrl,
    expoUrl,
    isLoading,
    isWaking,
    error,
    refreshPreview,
  } = usePreview({
    projectId,
    template,
    initialUrl,
    initialTunnelUrl,
    initialExpoUrl,
    isActive,
    refreshTick,
  });

  const isMobileTemplate = template === 'node_react_native_expo';

  if (!isConnected && !(isMobileTemplate && tunnelUrl)) {
    return (
      <View
        style={[
          styles.centerContainer,
          { backgroundColor: colors.background },
        ]}
      >
        <View
          style={[
            styles.emptyBox,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <WifiOff size={22} color={colors.textSecondary} strokeWidth={1.9} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>
          Preview unavailable offline
        </Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          Connect to the internet to wake and view your live sandbox.
        </Text>
      </View>
    );
  }

  // Connecting or waking sandbox state
  if ((isWaking || isLoading) && !url && !tunnelUrl) {
    return (
      <View
        style={[
          styles.centerContainer,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.title, { color: colors.text }]}>
          Connecting to sandbox...
        </Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          Waking up development server. This may take a few seconds.
        </Text>
      </View>
    );
  }

  // Error state (only if no URL could be determined)
  if (error && !url && !tunnelUrl) {
    return (
      <View
        style={[
          styles.centerContainer,
          { backgroundColor: colors.background },
        ]}
      >
        <View
          style={[
            styles.errorBox,
            {
              backgroundColor: colors.dangerBg,
              borderColor: colors.dangerBorder,
            },
          ]}
        >
          <AlertCircle size={24} color={colors.danger} strokeWidth={2} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>
          Unable to connect
        </Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          {error}
        </Text>
        <Pressable
          onPress={refreshPreview}
          style={[
            styles.retryBtn,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <RotateCw size={14} color={colors.text} strokeWidth={2} />
          <Text style={[styles.retryText, { color: colors.text }]}>Retry connection</Text>
        </Pressable>
      </View>
    );
  }

  // Mobile / Expo Preview
  if (isMobileTemplate && tunnelUrl) {
    return (
      <ExpoPreview
        tunnelUrl={tunnelUrl}
        expoUrl={expoUrl}
        isRefreshing={isLoading}
        onReload={refreshPreview}
        onOpenBuilds={() => router.push(`/project/${projectId}/builds` as any)}
      />
    );
  }

  // Web Preview
  if (url) {
    return (
      <WebPreview
        url={url}
        refreshTick={refreshTick}
        isActive={isActive}
      />
    );
  }

  // Fallback if neither URL is available yet
  return (
    <View
      style={[
        styles.centerContainer,
        { backgroundColor: colors.background },
      ]}
    >
      <View
        style={[
          styles.emptyBox,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        <Globe size={24} color={colors.textSecondary} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>
        Dev Server Not Ready
      </Text>
      <Text style={[styles.desc, { color: colors.textSecondary }]}>
        The dev server hasn't finished compiling yet. You can refresh or send a prompt in Chat.
      </Text>
      <Pressable
        onPress={refreshPreview}
        style={[
          styles.retryBtn,
          { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
        ]}
      >
        <RotateCw size={14} color={colors.text} strokeWidth={2} />
        <Text style={[styles.retryText, { color: colors.text }]}>Refresh</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  desc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
  errorBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginTop: Spacing.sm,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
