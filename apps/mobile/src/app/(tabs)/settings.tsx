import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Switch,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import {
  Key,
  LogOut,
  ChevronRight,
  Rocket,
  Bell,
  BellOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Trash2,
  DownloadCloud,
} from 'lucide-react-native';
import { useAuthStore } from '../../stores/auth-store';
import { useProjectStore } from '../../stores/project-store';
import { useBuildStore } from '../../stores/build-store';
import { clearUserCache, mmkv } from '../../lib/storage';
import { offlineQueue } from '../../lib/queue';
import {
  canRunOtaUpdates,
  getUpdateChannelLabel,
  useUpdateStore,
} from '../../lib/updates';
import {
  useNotificationStore,
  type NotificationPreferences,
} from '../../stores/notification-store';
import { useTheme } from '../../hooks/use-theme';
import { useNetwork } from '../../hooks/use-network';
import { Radius, Spacing } from '../../constants/theme';
import type { ThemeMode } from '../../stores/theme-store';
import { AppAlert } from '../../components/ui/AppAlert';
import type { AppAlertConfig } from '../../components/ui/AppAlert';
import { getProviderDisplayName } from '../../constants/providers';
import { ModelVaultModal } from '../../components/modals/ModelVaultModal';
import { ProfileHeaderCard } from '../../components/settings/ProfileHeaderCard';
import { ThemeAppearanceCard } from '../../components/settings/ThemeAppearanceCard';
import { ExpoTokenSetupModal } from '../../components/builds/ExpoTokenSetupModal';

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();
  const {
    credentials,
    fetchCredentials,
    activeProvider,
    activeModel,
  } = useProjectStore();
  const { expoToken, fetchExpoToken } = useBuildStore();
  const {
    permissionStatus,
    preferences,
    refreshPermissionStatus,
    registerDeviceToken,
    loadPreferences,
    updatePreference,
  } = useNotificationStore();

  const { colors, isDark, themeMode, setThemeMode } = useTheme();
  const { isConnected } = useNetwork();
  const isOffline = !isConnected;
  const {
    isChecking: isCheckingUpdate,
    isUpdateReady,
    lastCheckStatus,
    checkForUpdate,
    openModal: openUpdateModal,
  } = useUpdateStore();

  const appVersion = Constants.expoConfig?.version || '1.0.0';
  const updateChannel = getUpdateChannelLabel();
  const canCheckOta = canRunOtaUpdates();
  const updateRowDisabled = isCheckingUpdate || (isOffline && !isUpdateReady) || (!canCheckOta && !isUpdateReady);

  const updateStatusLabel = isUpdateReady
    ? 'Restart'
    : isOffline
      ? 'Offline'
      : !canCheckOta
        ? 'Dev build'
        : lastCheckStatus === 'up-to-date'
          ? 'Up to date'
          : lastCheckStatus === 'error'
            ? 'Retry'
            : 'Check';

  const [showKeysModal, setShowKeysModal] = useState(false);
  const [showExpoTokenModal, setShowExpoTokenModal] = useState(false);
  const [modalView, setModalView] = useState<'picker' | 'vault' | 'add'>('vault');
  const [appAlert, setAppAlert] = useState<AppAlertConfig | null>(null);
  const [cacheStats, setCacheStats] = useState(() => mmkv.getStats());

  useFocusEffect(
    useCallback(() => {
      fetchCredentials();
      fetchExpoToken();
      void refreshPermissionStatus();
      void loadPreferences();
      setCacheStats(mmkv.getStats());
    }, [fetchCredentials, fetchExpoToken, loadPreferences, refreshPermissionStatus])
  );

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleSelectTheme = (mode: ThemeMode) => {
    triggerHaptic();
    setThemeMode(mode);
  };

  const handleOpenKeysModal = (view: 'picker' | 'vault' | 'add' = 'vault') => {
    triggerHaptic();
    setModalView(view);
    setShowKeysModal(true);
  };

  const handleLogout = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setAppAlert({
      kind: 'confirm',
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of Anvilly on this device?',
      buttons: [
        { label: 'Cancel', variant: 'cancel', onPress: () => {} },
        {
          label: 'Sign Out',
          variant: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ],
    });
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Manage your account
            </Text>
          </View>
        </View>

        {/* Top Profile Banner Card */}
        <ProfileHeaderCard user={user} />

        {/* Section: Account */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            Account
          </Text>
          <View
            style={[
              styles.groupedCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {/* API Key Vault Row */}
            <Pressable
              disabled={isOffline && credentials.length === 0}
              onPress={() => handleOpenKeysModal('picker')}
              style={({ pressed }) => [
                styles.itemRow,
                isOffline && credentials.length === 0 && { opacity: 0.5 },
                pressed &&
                  !(isOffline && credentials.length === 0) && {
                    backgroundColor: colors.surfaceHover,
                  },
              ]}
            >
              <View
                style={[
                  styles.iconSquare,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Key size={17} color={colors.text} strokeWidth={1.8} />
              </View>
              <View style={styles.itemTextWrap}>
                <Text
                  style={[styles.itemTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  AI Model & API Keys
                </Text>
                <Text
                  style={[styles.itemSubtitle, { color: colors.textMuted }]}
                  numberOfLines={1}
                >
                  {credentials.length > 0
                    ? `${getProviderDisplayName(activeProvider)} · ${activeModel}`
                    : 'OpenAI, DeepSeek, OpenRouter'}
                </Text>
              </View>
              <View style={styles.itemRight}>
                <Text style={[styles.itemValue, { color: colors.textSecondary }]}>
                  {credentials.length > 0
                    ? `${credentials.length} ${credentials.length === 1 ? 'key' : 'keys'}`
                    : isOffline
                    ? 'Offline'
                    : 'Set up'}
                </Text>
                <ChevronRight
                  size={16}
                  color={colors.textMuted}
                  strokeWidth={1.8}
                />
              </View>
            </Pressable>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            {/* Expo Access Token Row */}
            <Pressable
              disabled={isOffline && !expoToken}
              onPress={() => {
                if (isOffline && !expoToken) return;
                triggerHaptic();
                setShowExpoTokenModal(true);
              }}
              style={({ pressed }) => [
                styles.itemRow,
                isOffline && !expoToken && { opacity: 0.5 },
                pressed &&
                  !(isOffline && !expoToken) && {
                    backgroundColor: colors.surfaceHover,
                  },
              ]}
            >
              <View
                style={[
                  styles.iconSquare,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Rocket size={17} color={colors.text} strokeWidth={1.8} />
              </View>
              <View style={styles.itemTextWrap}>
                <Text
                  style={[styles.itemTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Expo Access Token
                </Text>
                <Text
                  style={[styles.itemSubtitle, { color: colors.textMuted }]}
                  numberOfLines={1}
                >
                  {expoToken
                    ? (expoToken.username
                        ? `@${expoToken.username} · ${expoToken.tokenPreview}`
                        : expoToken.tokenPreview)
                    : 'Required for Android APK & AAB builds'}
                </Text>
              </View>
              <View style={styles.itemRight}>
                <Text style={[styles.itemValue, { color: colors.textSecondary }]}>
                  {expoToken ? 'Connected' : isOffline ? 'Offline' : 'Set up'}
                </Text>
                <ChevronRight
                  size={16}
                  color={colors.textMuted}
                  strokeWidth={1.8}
                />
              </View>
            </Pressable>
          </View>
        </View>

        {/* Section: Appearance */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            Appearance
          </Text>
          <ThemeAppearanceCard
            themeMode={themeMode}
            onSelectTheme={handleSelectTheme}
          />
        </View>

        {/* Section: Notifications */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            Notifications
          </Text>
          <View
            style={[
              styles.groupedCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {permissionStatus === 'denied' && (
              <>
                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    void Linking.openSettings();
                  }}
                  style={({ pressed }) => [
                    styles.itemRow,
                    pressed && { backgroundColor: colors.surfaceHover },
                  ]}
                >
                  <View
                    style={[
                      styles.iconSquare,
                      {
                        backgroundColor: colors.dangerBg,
                        borderColor: colors.dangerBorder,
                      },
                    ]}
                  >
                    <BellOff size={17} color={colors.danger} strokeWidth={1.8} />
                  </View>
                  <View style={styles.itemTextWrap}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>
                      Notifications Disabled
                    </Text>
                    <Text style={[styles.itemSubtitle, { color: colors.textMuted }]}>
                      Enable push alerts in System Settings
                    </Text>
                  </View>
                  <ChevronRight
                    size={16}
                    color={colors.textMuted}
                    strokeWidth={1.8}
                  />
                </Pressable>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
              </>
            )}

            {permissionStatus === 'undetermined' && Platform.OS !== 'web' && (
              <>
                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    void registerDeviceToken();
                  }}
                  style={({ pressed }) => [
                    styles.itemRow,
                    pressed && { backgroundColor: colors.surfaceHover },
                  ]}
                >
                  <View
                    style={[
                      styles.iconSquare,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Bell size={17} color={colors.text} strokeWidth={1.8} />
                  </View>
                  <View style={styles.itemTextWrap}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>
                      Enable Push Alerts
                    </Text>
                    <Text style={[styles.itemSubtitle, { color: colors.textMuted }]}>
                      Get notified when builds and agent tasks finish
                    </Text>
                  </View>
                  <ChevronRight
                    size={16}
                    color={colors.textMuted}
                    strokeWidth={1.8}
                  />
                </Pressable>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
              </>
            )}

            {(
              [
                {
                  key: 'buildComplete',
                  title: 'Build Completed',
                  subtitle: 'Notify when an APK or AAB build is ready',
                  Icon: CheckCircle2,
                },
                {
                  key: 'buildFailed',
                  title: 'Build Failed',
                  subtitle: 'Notify if an EAS cloud build errors',
                  Icon: AlertCircle,
                },
                {
                  key: 'agentDone',
                  title: 'AI Agent Updates',
                  subtitle: 'Notify when generation finishes or asks a question',
                  Icon: Sparkles,
                },
              ] as const satisfies ReadonlyArray<{
                key: keyof NotificationPreferences;
                title: string;
                subtitle: string;
                Icon: typeof CheckCircle2;
              }>
            ).map((item, idx) => {
              const Icon = item.Icon;
              const enabled = preferences[item.key];
              return (
                <React.Fragment key={item.key}>
                  {idx > 0 && (
                    <View
                      style={[styles.divider, { backgroundColor: colors.border }]}
                    />
                  )}
                  <View style={styles.itemRow}>
                    <View
                      style={[
                        styles.iconSquare,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Icon size={17} color={colors.text} strokeWidth={1.8} />
                    </View>
                    <View style={styles.itemTextWrap}>
                      <Text style={[styles.itemTitle, { color: colors.text }]}>
                        {item.title}
                      </Text>
                      <Text
                        style={[styles.itemSubtitle, { color: colors.textMuted }]}
                      >
                        {item.subtitle}
                      </Text>
                    </View>
                    <Switch
                      value={enabled}
                      onValueChange={(val) => {
                        triggerHaptic();
                        void updatePreference(item.key, val);
                      }}
                      trackColor={{
                        false: isDark ? '#27272E' : '#D4D4D8',
                        true: isDark ? '#52525B' : '#18181B',
                      }}
                      thumbColor={
                        enabled ? '#FFFFFF' : isDark ? '#A1A1AA' : '#FFFFFF'
                      }
                    />
                  </View>
                </React.Fragment>
              );
            })}
          </View>
        </View>

        {/* Section: Storage & Cache */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            Storage & Cache
          </Text>
          <View
            style={[
              styles.groupedCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Pressable
              onPress={() => {
                triggerHaptic();
                setAppAlert({
                  kind: 'confirm',
                  title: 'Clear Offline Cache',
                  message:
                    'Remove cached project lists, chat histories, and any queued offline prompts?',
                  buttons: [
                    { label: 'Cancel', variant: 'cancel', onPress: () => {} },
                    {
                      label: 'Clear Cache',
                      variant: 'destructive',
                      onPress: () => {
                        offlineQueue.clear();
                        clearUserCache();
                        setCacheStats(mmkv.getStats());
                      },
                    },
                  ],
                });
              }}
              style={({ pressed }) => [
                styles.itemRow,
                pressed && { backgroundColor: colors.surfaceHover },
              ]}
            >
              <View
                style={[
                  styles.iconSquare,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Trash2 size={17} color={colors.text} strokeWidth={1.8} />
              </View>
              <View style={styles.itemTextWrap}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>
                  Clear Offline Cache
                </Text>
                <Text style={[styles.itemSubtitle, { color: colors.textMuted }]}>
                  {cacheStats.keyCount === 0
                    ? 'No cached data stored'
                    : `${cacheStats.keyCount} cached entries · ${Math.max(
                        1,
                        Math.round(cacheStats.byteSize / 1024)
                      )} KB`}
                </Text>
              </View>
              <ChevronRight
                size={16}
                color={colors.textMuted}
                strokeWidth={1.8}
              />
            </Pressable>
          </View>
        </View>

        {/* Section: About */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            About
          </Text>
          <View
            style={[
              styles.groupedCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Pressable
              disabled={updateRowDisabled}
              onPress={() => {
                triggerHaptic();
                if (isUpdateReady) {
                  openUpdateModal();
                } else {
                  void checkForUpdate({ manual: true });
                }
              }}
              style={({ pressed }) => [
                styles.itemRow,
                !isUpdateReady && isOffline && { opacity: 0.5 },
                pressed &&
                  !updateRowDisabled && {
                    backgroundColor: colors.surfaceHover,
                  },
              ]}
            >
              <View
                style={[
                  styles.iconSquare,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <DownloadCloud size={17} color={colors.text} strokeWidth={1.8} />
              </View>
              <View style={styles.itemTextWrap}>
                <Text
                  style={[styles.itemTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Anvilly v{appVersion}
                </Text>
                <Text
                  style={[styles.itemSubtitle, { color: colors.textMuted }]}
                  numberOfLines={1}
                >
                  Channel: {updateChannel}
                </Text>
              </View>
              <View style={styles.itemRight}>
                {isCheckingUpdate ? (
                  <ActivityIndicator size="small" color={colors.textMuted} />
                ) : (
                  <Text
                    style={[
                      styles.itemValue,
                      {
                        color: isUpdateReady
                          ? colors.accentBlue
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {updateStatusLabel}
                  </Text>
                )}
                {canCheckOta || isUpdateReady ? (
                  <ChevronRight
                    size={16}
                    color={colors.textMuted}
                    strokeWidth={1.8}
                  />
                ) : null}
              </View>
            </Pressable>
          </View>
        </View>

        {/* Section: Session */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            Session
          </Text>
          <View
            style={[
              styles.groupedCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [
                styles.itemRow,
                pressed && { backgroundColor: colors.surfaceHover },
              ]}
            >
              <View
                style={[
                  styles.iconSquare,
                  {
                    backgroundColor: colors.dangerBg,
                    borderColor: colors.dangerBorder,
                  },
                ]}
              >
                <LogOut size={17} color={colors.danger} strokeWidth={1.8} />
              </View>
              <View style={styles.itemTextWrap}>
                <Text style={[styles.itemTitle, { color: colors.danger }]}>
                  Sign Out
                </Text>
                <Text style={[styles.itemSubtitle, { color: colors.textMuted }]}>
                  Log out of this device
                </Text>
              </View>
              <ChevronRight
                size={16}
                color={colors.textMuted}
                strokeWidth={1.8}
              />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* App Alert */}
      <AppAlert config={appAlert} onDismiss={() => setAppAlert(null)} />

      {/* ======================================================== */}
      {/* NATIVE MOBILE MODEL & VAULT MODAL */}
      {/* ======================================================== */}
      <ModelVaultModal
        visible={showKeysModal}
        onClose={() => setShowKeysModal(false)}
        initialView={modalView}
      />

      {/* Expo Token Setup Modal */}
      <ExpoTokenSetupModal
        visible={showExpoTokenModal}
        onClose={() => setShowExpoTokenModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 80,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13.5,
    marginTop: 2,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    fontSize: 13.5,
    fontWeight: '600',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  groupedCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: Spacing.md,
    minHeight: 60,
  },
  iconSquare: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  itemTextWrap: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  itemSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  itemValue: {
    fontSize: 13,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 68,
  },
});
