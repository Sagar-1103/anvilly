import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, AlertCircle, X, RotateCw, WifiOff } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../../hooks/use-theme';
import { useNetwork } from '../../../hooks/use-network';
import { Radius, Spacing } from '../../../constants/theme';
import { useProjectStore } from '../../../stores/project-store';
import { useChatStore } from '../../../stores/chat-store';
import { useBuilds } from '../../../hooks/use-builds';
import { BuildTrigger } from '../../../components/builds/BuildTrigger';
import { BuildList } from '../../../components/builds/BuildList';
import { ExpoTokenSetupModal } from '../../../components/builds/ExpoTokenSetupModal';

export default function ProjectBuildsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const projectId = (id || '') as string;

  const project = useProjectStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );
  const projectDetails = useChatStore((s) => s.projectDetails);
  const projectName =
    projectDetails?.title || project?.title || 'Expo Mobile Project';

  const { colors, isDark } = useTheme();
  const { isConnected } = useNetwork();
  const {
    builds,
    isLoadingBuilds,
    isTriggeringBuild,
    cancelingBuildId,
    buildError,
    expoToken,
    isLoadingToken,
    triggerBuild,
    cancelBuild,
    refresh,
    clearBuildError,
  } = useBuilds(projectId);

  const [showTokenModal, setShowTokenModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  const hasActiveBuild = builds.some(
    (b) => b.status === 'QUEUED' || b.status === 'IN_PROGRESS'
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Top Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={() => {
            triggerHaptic();
            router.back();
          }}
          hitSlop={10}
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
            pressed && { opacity: 0.6 },
          ]}
        >
          <ArrowLeft size={18} color={colors.text} strokeWidth={1.8} />
        </Pressable>

        <View style={styles.headerInfo}>
          <Text
            style={[styles.screenTitle, { color: colors.text }]}
            numberOfLines={1}
          >
            Cloud Builds
          </Text>
          <View style={styles.headerMetaRow}>
            <Text
              style={[styles.projectName, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {projectName}
            </Text>
            {!isConnected && (
              <View style={styles.offlineInline}>
                <Text style={[styles.offlineDot, { color: colors.textMuted }]}>
                  ·
                </Text>
                <WifiOff
                  size={10.5}
                  color={colors.accentAmber}
                  strokeWidth={2.2}
                />
                <Text style={[styles.offlineText, { color: colors.accentAmber }]}>
                  Offline
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {buildError && (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor: colors.dangerBg,
                borderColor: colors.dangerBorder,
              },
            ]}
          >
            <View style={styles.errorBannerLeft}>
              <AlertCircle size={15} color={colors.danger} />
              <Text style={[styles.errorBannerText, { color: colors.danger }]}>
                {buildError}
              </Text>
            </View>
            <View style={styles.errorActions}>
              <Pressable onPress={handleRefresh} hitSlop={8}>
                <RotateCw size={14} color={colors.danger} />
              </Pressable>
              <Pressable onPress={clearBuildError} hitSlop={8}>
                <X size={15} color={colors.danger} />
              </Pressable>
            </View>
          </View>
        )}

        <BuildTrigger
          expoToken={expoToken}
          isLoadingToken={isLoadingToken}
          hasActiveBuild={hasActiveBuild}
          isTriggering={isTriggeringBuild}
          isOffline={!isConnected}
          onTriggerBuild={(type) => triggerBuild(type)}
          onOpenTokenSetup={() => setShowTokenModal(true)}
        />

        <BuildList
          builds={builds}
          isLoading={isLoadingBuilds}
          onCancelBuild={(buildId) => {
            if (!isConnected) return;
            void cancelBuild(buildId);
          }}
          cancelingBuildId={cancelingBuildId}
        />
      </ScrollView>

      <ExpoTokenSetupModal
        visible={showTokenModal}
        onClose={() => setShowTokenModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
    minWidth: 0,
  },
  screenTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
    minHeight: 15,
  },
  projectName: {
    fontSize: 11.5,
    flexShrink: 1,
  },
  offlineInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  offlineDot: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  offlineText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 48,
    gap: Spacing.lg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 10,
  },
  errorBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  errorBannerText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
  },
  errorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
