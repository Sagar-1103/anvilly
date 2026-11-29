import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Platform,
  TextInput as NativeTextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import {
  Key,
  LogOut,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Check,
  X,
  Plus,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Laptop,
} from 'lucide-react-native';
import { useAuthStore } from '../../stores/auth-store';
import { useProjectStore } from '../../stores/project-store';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { ThemeMode } from '../../stores/theme-store';
import { AppAlert } from '../../components/ui/AppAlert';
import type { AppAlertConfig } from '../../components/ui/AppAlert';
import { ModelSelectorList } from '../../components/ui/ModelSelectorList';
import {
  PROVIDERS,
  ProviderOption,
  getProviderConfig,
  getProviderDisplayName,
  getProviderDefaultModel,
} from '../../constants/providers';

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();
  const {
    credentials,
    fetchCredentials,
    addCredential,
    deleteCredential,
    activeProvider,
    activeModel,
    setActiveProvider,
    setActiveModel,
  } = useProjectStore();

  const { colors, isDark, themeMode, setThemeMode } = useTheme();

  const [showKeysModal, setShowKeysModal] = useState(false);
  const [appAlert, setAppAlert] = useState<AppAlertConfig | null>(null);

  // Key Vault Modal State (matches Create screen views)
  const [modalView, setModalView] = useState<'picker' | 'vault' | 'add'>('picker');
  const [pickerProvider, setPickerProvider] = useState<string>('openai');
  const [selectedProvider, setSelectedProvider] = useState('openai');
  const [selectedModel, setSelectedModel] = useState('gpt-4o');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [showKeyText, setShowKeyText] = useState(false);
  const [isSavingKey, setIsSavingKey] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    fetchCredentials();
  }, [fetchCredentials]);

  useEffect(() => {
    if (activeProvider) {
      setPickerProvider(activeProvider);
    }
  }, [activeProvider]);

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

  const handleOpenKeysModal = (view: 'picker' | 'vault' | 'add' = 'picker') => {
    triggerHaptic();
    setModalError(null);
    if (credentials.length === 0) {
      setModalView('add');
      setSelectedProvider('openai');
      setSelectedModel(getProviderDefaultModel('openai'));
    } else {
      setModalView(view);
      setPickerProvider(activeProvider || credentials[0].provider);
    }
    setShowKeysModal(true);
  };

  const handleSelectPickerProvider = (pId: string) => {
    triggerHaptic();
    setPickerProvider(pId);
    const matchingCred = credentials.find((c) => c.provider === pId);
    if (matchingCred) {
      setActiveProvider(pId);
      setActiveModel(matchingCred.model || getProviderDefaultModel(pId));
    }
  };

  const handleSelectModel = (modelId: string) => {
    triggerHaptic();
    setActiveModel(modelId);
    setShowKeysModal(false);
  };

  const handleProviderChange = (providerId: string) => {
    triggerHaptic();
    setSelectedProvider(providerId);
    const p = PROVIDERS.find((item) => item.id === providerId) || PROVIDERS[0];
    setSelectedModel(p.defaultModel);
    setModalError(null);
  };

  const handleSaveCredential = async () => {
    if (!apiKeyInput.trim()) {
      setModalError('Please enter an API key');
      return;
    }

    setIsSavingKey(true);
    setModalError(null);

    try {
      await addCredential({
        provider: selectedProvider,
        apiKey: apiKeyInput.trim(),
        model: selectedModel || undefined,
        label: labelInput.trim() || undefined,
      });

      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setApiKeyInput('');
      setLabelInput('');
      setActiveProvider(selectedProvider);
      setActiveModel(selectedModel || getProviderDefaultModel(selectedProvider));
      setPickerProvider(selectedProvider);
      setShowKeysModal(false);
    } catch (err: any) {
      setModalError(err.message || 'Failed to save key to vault');
    } finally {
      setIsSavingKey(false);
    }
  };

  const handleDeleteCredential = (id: string, providerName: string) => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setAppAlert({
      kind: 'confirm',
      title: 'Delete API Key',
      message: `Remove this ${providerName} key from your vault? This cannot be undone.`,
      buttons: [
        { label: 'Cancel', variant: 'cancel', onPress: () => {} },
        {
          label: 'Delete',
          variant: 'destructive',
          onPress: async () => {
            setDeletingId(id);
            try {
              await deleteCredential(id);
              triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
            } catch (err: any) {
              setAppAlert({
                kind: 'error',
                title: 'Error',
                message: err.message || 'Failed to delete key',
                buttons: [{ label: 'OK', variant: 'cancel', onPress: () => {} }],
              });
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    });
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

  const userInitial = user?.email?.charAt(0).toUpperCase() || 'A';
  const userName = user?.email?.split('@')[0] || 'Developer';
  const currentProviderConfig =
    PROVIDERS.find((p) => p.id === selectedProvider) || PROVIDERS[0];
  const selectedCredForPicker = credentials.find(
    (c) => c.provider === pickerProvider
  );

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

        {/* Top Profile Banner Card (Initial Avatar + Name + Email) */}
        <View
          style={[
            styles.profileCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.profileLeft}>
            <View
              style={[
                styles.avatarSquircle,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.avatarInitial, { color: colors.text }]}>
                {userInitial}
              </Text>
            </View>
            <View style={styles.profileTextWrap}>
              <Text
                style={[styles.userName, { color: colors.text }]}
                numberOfLines={1}
              >
                {userName}
              </Text>
              <Text
                style={[styles.userEmail, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {user?.email || 'developer@anvilly.cloud'}
              </Text>
            </View>
          </View>
        </View>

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
              onPress={() => handleOpenKeysModal('picker')}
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
                <Key size={17} color={colors.text} strokeWidth={1.8} />
              </View>
              <View style={styles.itemTextWrap}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>
                  AI Model & API Keys
                </Text>
                <Text style={[styles.itemSubtitle, { color: colors.textMuted }]}>
                  {credentials.length > 0
                    ? `${getProviderDisplayName(activeProvider)} · ${activeModel}`
                    : 'OpenAI, DeepSeek, OpenRouter'}
                </Text>
              </View>
              <View style={styles.itemRight}>
                <Text style={[styles.itemValue, { color: colors.textSecondary }]}>
                  {credentials.length > 0
                    ? `${credentials.length} configured`
                    : 'Set up'}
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
          <View
            style={[
              styles.groupedCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                padding: Spacing.md,
              },
            ]}
          >
            <View style={styles.appearanceHeaderRow}>
              <View
                style={[
                  styles.iconSquare,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                {themeMode === 'light' ? (
                  <Sun size={17} color={colors.text} strokeWidth={1.8} />
                ) : (
                  <Moon size={17} color={colors.text} strokeWidth={1.8} />
                )}
              </View>
              <View style={styles.itemTextWrap}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>
                  Display Theme
                </Text>
                <Text style={[styles.itemSubtitle, { color: colors.textMuted }]}>
                  {themeMode === 'system'
                    ? 'System default'
                    : themeMode === 'light'
                    ? 'Light theme'
                    : 'Dark theme'}
                </Text>
              </View>
            </View>

            {/* Apple 3-segment switcher */}
            <View
              style={[
                styles.themeSegmentTrack,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Pressable
                onPress={() => handleSelectTheme('system')}
                style={[
                  styles.themeSegmentBtn,
                  themeMode === 'system' && {
                    backgroundColor: colors.surface,
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: isDark ? 0.35 : 0.08,
                    shadowRadius: 2,
                    elevation: 1,
                  },
                ]}
              >
                <Laptop
                  size={14}
                  color={
                    themeMode === 'system'
                      ? colors.text
                      : colors.textSecondary
                  }
                  strokeWidth={2}
                />
                <Text
                  style={[
                    styles.themeSegmentText,
                    {
                      color:
                        themeMode === 'system'
                          ? colors.text
                          : colors.textSecondary,
                      fontWeight: themeMode === 'system' ? '600' : '500',
                    },
                  ]}
                >
                  System
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleSelectTheme('light')}
                style={[
                  styles.themeSegmentBtn,
                  themeMode === 'light' && {
                    backgroundColor: colors.surface,
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: isDark ? 0.35 : 0.08,
                    shadowRadius: 2,
                    elevation: 1,
                  },
                ]}
              >
                <Sun
                  size={14}
                  color={
                    themeMode === 'light' ? colors.text : colors.textSecondary
                  }
                  strokeWidth={2}
                />
                <Text
                  style={[
                    styles.themeSegmentText,
                    {
                      color:
                        themeMode === 'light'
                          ? colors.text
                          : colors.textSecondary,
                      fontWeight: themeMode === 'light' ? '600' : '500',
                    },
                  ]}
                >
                  Light
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleSelectTheme('dark')}
                style={[
                  styles.themeSegmentBtn,
                  themeMode === 'dark' && {
                    backgroundColor: colors.surface,
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: isDark ? 0.35 : 0.08,
                    shadowRadius: 2,
                    elevation: 1,
                  },
                ]}
              >
                <Moon
                  size={14}
                  color={
                    themeMode === 'dark' ? colors.text : colors.textSecondary
                  }
                  strokeWidth={2}
                />
                <Text
                  style={[
                    styles.themeSegmentText,
                    {
                      color:
                        themeMode === 'dark'
                          ? colors.text
                          : colors.textSecondary,
                      fontWeight: themeMode === 'dark' ? '600' : '500',
                    },
                  ]}
                >
                  Dark
                </Text>
              </Pressable>
            </View>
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
      <Modal
        visible={showKeysModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowKeysModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowKeysModal(false)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Native Top Drag Handle */}
            <View style={styles.dragHandleWrap}>
              <View
                style={[
                  styles.dragHandle,
                  { backgroundColor: colors.border },
                ]}
              />
            </View>

            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleWrap}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  {modalView === 'picker'
                    ? 'AI Model & Provider'
                    : modalView === 'vault'
                    ? 'API Key Vault'
                    : 'Add API Key'}
                </Text>
                <Text
                  style={[styles.modalSubtitle, { color: colors.textSecondary }]}
                >
                  {modalView === 'picker'
                    ? 'Choose your active AI provider and model'
                    : modalView === 'vault'
                    ? 'Manage your encrypted provider keys'
                    : `Enter your ${getProviderDisplayName(selectedProvider)} API key`}
                </Text>
              </View>

              <Pressable
                onPress={() => setShowKeysModal(false)}
                hitSlop={10}
                style={[
                  styles.modalCloseBtn,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <X size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Modal Body */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              {/* VIEW 1: MODEL & PROVIDER PICKER */}
              {modalView === 'picker' && (
                <View style={styles.tabContentBlock}>
                  {/* Provider Segmented Switcher */}
                  <View
                    style={[
                      styles.providerSegmentTrack,
                      { backgroundColor: colors.surfaceElevated },
                    ]}
                  >
                    {PROVIDERS.map((p) => {
                      const isSelected = pickerProvider === p.id;
                      const hasKey = credentials.some((c) => c.provider === p.id);
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => handleSelectPickerProvider(p.id)}
                          style={[
                            styles.providerSegmentBtn,
                            isSelected && [
                              styles.providerSegmentBtnActive,
                              {
                                backgroundColor: colors.surface,
                                shadowColor: '#000000',
                                shadowOffset: { width: 0, height: 1 },
                                shadowOpacity: isDark ? 0.35 : 0.08,
                                shadowRadius: 2,
                                elevation: 1,
                              },
                            ],
                          ]}
                        >
                          <View style={styles.segmentTextRow}>
                            <Text
                              style={[
                                styles.providerSegmentText,
                                {
                                  color: isSelected
                                    ? colors.text
                                    : colors.textSecondary,
                                  fontWeight: isSelected ? '600' : '500',
                                },
                              ]}
                              numberOfLines={1}
                            >
                              {p.name}
                            </Text>
                            {hasKey && (
                              <View
                                style={[
                                  styles.keyDot,
                                  { backgroundColor: colors.success },
                                ]}
                              />
                            )}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* Active Key / Status Info */}
                  {selectedCredForPicker ? (
                    <>
                      <View
                        style={[
                          styles.activeKeyPillRow,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Key size={12} color={colors.textSecondary} />
                        <Text
                          style={[
                            styles.activeKeyText,
                            { color: colors.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          Key: {selectedCredForPicker.keyPreview}
                          {selectedCredForPicker.label
                            ? ` (${selectedCredForPicker.label})`
                            : ''}
                        </Text>
                      </View>

                      {/* Model List Header */}
                      <Text
                        style={[
                          styles.fieldLabel,
                          {
                            color: colors.textSecondary,
                            marginTop: Spacing.xs,
                          },
                        ]}
                      >
                        Select Model
                      </Text>

                      {/* Redesigned Responsive Model Selector List */}
                      <ModelSelectorList
                        providerId={pickerProvider}
                        selectedModel={activeModel}
                        onSelectModel={handleSelectModel}
                        showCustomOption={true}
                      />
                    </>
                  ) : (
                    /* Provider missing key */
                    <View
                      style={[
                        styles.missingKeyCard,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.missingKeyIconBox,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Key
                          size={18}
                          color={colors.textMuted}
                          strokeWidth={1.75}
                        />
                      </View>
                      <Text
                        style={[
                          styles.missingKeyTitle,
                          { color: colors.text },
                        ]}
                      >
                        No {getProviderDisplayName(pickerProvider)} Key
                      </Text>
                      <Text
                        style={[
                          styles.missingKeyDesc,
                          { color: colors.textMuted },
                        ]}
                      >
                        Add an API key for {getProviderDisplayName(pickerProvider)} to unlock its models and spin up isolated sandboxes.
                      </Text>
                      <Pressable
                        onPress={() => {
                          triggerHaptic();
                          setSelectedProvider(pickerProvider);
                          setSelectedModel(getProviderDefaultModel(pickerProvider));
                          setModalView('add');
                        }}
                        style={[
                          styles.missingKeyAddBtn,
                          { backgroundColor: colors.primary },
                        ]}
                      >
                        <Plus
                          size={14}
                          color={colors.primaryText}
                          strokeWidth={2.2}
                        />
                        <Text
                          style={[
                            styles.missingKeyAddBtnText,
                            { color: colors.primaryText },
                          ]}
                        >
                          Add {getProviderDisplayName(pickerProvider)} Key
                        </Text>
                      </Pressable>
                    </View>
                  )}

                  {/* Vault Footer Action */}
                  <Pressable
                    onPress={() => {
                      triggerHaptic();
                      setModalView('vault');
                    }}
                    style={styles.vaultFooterBtn}
                  >
                    <Key size={13} color={colors.textSecondary} />
                    <Text
                      style={[
                        styles.vaultFooterText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Manage API Key Vault ({credentials.length})
                    </Text>
                    <ChevronRight
                      size={13}
                      color={colors.textSecondary}
                      strokeWidth={2}
                    />
                  </Pressable>
                </View>
              )}

              {/* VIEW 2: VAULT LIST */}
              {modalView === 'vault' && (
                <View style={styles.tabContentBlock}>
                  <View style={styles.vaultHeaderRow}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Saved Provider Keys ({credentials.length})
                    </Text>
                    <Pressable
                      onPress={() => {
                        triggerHaptic();
                        setSelectedProvider('openai');
                        setSelectedModel(getProviderDefaultModel('openai'));
                        setModalView('add');
                      }}
                      hitSlop={8}
                      style={styles.vaultAddKeyLink}
                    >
                      <Plus size={13} color={colors.text} strokeWidth={2.2} />
                      <Text
                        style={[
                          styles.vaultAddKeyLinkText,
                          { color: colors.text },
                        ]}
                      >
                        Add Key
                      </Text>
                    </Pressable>
                  </View>

                  {credentials.length === 0 ? (
                    <View
                      style={[
                        styles.emptyVaultCard,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Key size={20} color={colors.textMuted} strokeWidth={1.6} />
                      <Text
                        style={[
                          styles.emptyVaultTitle,
                          { color: colors.text },
                        ]}
                      >
                        No API keys saved yet
                      </Text>
                      <Text
                        style={[
                          styles.emptyVaultDesc,
                          { color: colors.textMuted },
                        ]}
                      >
                        Add an API key from OpenAI, DeepSeek, or OpenRouter to forge apps.
                      </Text>
                      <Pressable
                        onPress={() => {
                          triggerHaptic();
                          setModalView('add');
                        }}
                        style={[
                          styles.emptyAddBtn,
                          { backgroundColor: colors.primary },
                        ]}
                      >
                        <Plus
                          size={15}
                          color={colors.primaryText}
                          strokeWidth={2}
                        />
                        <Text
                          style={[
                            styles.emptyAddBtnText,
                            { color: colors.primaryText },
                          ]}
                        >
                          Add your first key
                        </Text>
                      </Pressable>
                    </View>
                  ) : (
                    credentials.map((cred) => (
                      <View
                        key={cred.id}
                        style={[
                          styles.savedKeyItem,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <View style={styles.savedKeyLeft}>
                          <View style={styles.savedKeyHeaderRow}>
                            <Text
                              style={[
                                styles.savedKeyProvider,
                                { color: colors.text },
                              ]}
                            >
                              {getProviderDisplayName(cred.provider).toUpperCase()}
                            </Text>
                            {cred.label && (
                              <Text
                                style={[
                                  styles.savedKeyLabel,
                                  { color: colors.textSecondary },
                                ]}
                              >
                                ({cred.label})
                              </Text>
                            )}
                          </View>
                          <Text
                            style={[
                              styles.savedKeyPreview,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {cred.keyPreview}
                          </Text>
                          {cred.model && (
                            <Text
                              style={[
                                styles.savedKeyModel,
                                { color: colors.textMuted },
                              ]}
                            >
                              Default model: {cred.model}
                            </Text>
                          )}
                        </View>

                        <Pressable
                          onPress={() =>
                            handleDeleteCredential(
                              cred.id,
                              getProviderDisplayName(cred.provider)
                            )
                          }
                          disabled={deletingId === cred.id}
                          hitSlop={8}
                          style={styles.savedKeyDeleteBtn}
                        >
                          {deletingId === cred.id ? (
                            <ActivityIndicator
                              size="small"
                              color={colors.danger}
                            />
                          ) : (
                            <Trash2
                              size={16}
                              color={colors.danger}
                              strokeWidth={1.8}
                            />
                          )}
                        </Pressable>
                      </View>
                    ))
                  )}

                  {credentials.length > 0 && (
                    <Pressable
                      onPress={() => {
                        triggerHaptic();
                        setModalView('picker');
                      }}
                      style={styles.backToPickerBtn}
                    >
                      <View style={styles.backToPickerInner}>
                        <ChevronLeft
                          size={14}
                          color={colors.textSecondary}
                          strokeWidth={2.2}
                        />
                        <Text
                          style={[
                            styles.backToPickerText,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Back to Model Selection
                        </Text>
                      </View>
                    </Pressable>
                  )}
                </View>
              )}

              {/* VIEW 3: ADD KEY FORM */}
              {modalView === 'add' && (
                <View style={styles.addKeyFormContent}>
                  {modalError ? (
                    <View
                      style={[
                        styles.modalErrorBox,
                        {
                          backgroundColor: colors.dangerBg,
                          borderColor: colors.dangerBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.modalErrorText, { color: colors.danger }]}
                      >
                        {modalError}
                      </Text>
                    </View>
                  ) : null}

                  {/* Provider Selector */}
                  <Text
                    style={[styles.fieldLabel, { color: colors.textSecondary }]}
                  >
                    Select Provider
                  </Text>
                  <View
                    style={[
                      styles.providerSegmentTrack,
                      { backgroundColor: colors.surfaceElevated },
                    ]}
                  >
                    {PROVIDERS.map((p) => {
                      const isSelected = selectedProvider === p.id;
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => handleProviderChange(p.id)}
                          style={[
                            styles.providerSegmentBtn,
                            isSelected && [
                              styles.providerSegmentBtnActive,
                              {
                                backgroundColor: colors.surface,
                                shadowColor: '#000000',
                                shadowOffset: { width: 0, height: 1 },
                                shadowOpacity: isDark ? 0.35 : 0.08,
                                shadowRadius: 2,
                                elevation: 1,
                              },
                            ],
                          ]}
                        >
                          <Text
                            style={[
                              styles.providerSegmentText,
                              {
                                color: isSelected
                                  ? colors.text
                                  : colors.textSecondary,
                                fontWeight: isSelected ? '600' : '500',
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {p.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* Default Model Selector */}
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.textSecondary, marginTop: Spacing.xs },
                    ]}
                  >
                    Default Model
                  </Text>
                  <ModelSelectorList
                    providerId={selectedProvider}
                    selectedModel={selectedModel}
                    onSelectModel={setSelectedModel}
                    showCustomOption={true}
                  />

                  {/* API Key Input */}
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.textSecondary, marginTop: Spacing.xs },
                    ]}
                  >
                    API Key
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <NativeTextInput
                      value={apiKeyInput}
                      onChangeText={(t) => {
                        setApiKeyInput(t);
                        if (modalError) setModalError(null);
                      }}
                      placeholder={currentProviderConfig.placeholder}
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!showKeyText}
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={[styles.input, { color: colors.text }]}
                    />
                    <Pressable
                      onPress={() => setShowKeyText(!showKeyText)}
                      hitSlop={8}
                      style={styles.eyeBtn}
                    >
                      {showKeyText ? (
                        <EyeOff
                          size={16}
                          color={colors.textMuted}
                          strokeWidth={1.8}
                        />
                      ) : (
                        <Eye
                          size={16}
                          color={colors.textMuted}
                          strokeWidth={1.8}
                        />
                      )}
                    </Pressable>
                  </View>

                  {/* Optional Label */}
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.textSecondary, marginTop: Spacing.xs },
                    ]}
                  >
                    Label (Optional)
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <NativeTextInput
                      value={labelInput}
                      onChangeText={setLabelInput}
                      placeholder="e.g. Personal Key, Work Account"
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="words"
                      style={[styles.input, { color: colors.text }]}
                    />
                  </View>

                  {/* Save Button */}
                  <Pressable
                    onPress={handleSaveCredential}
                    disabled={isSavingKey || !apiKeyInput.trim()}
                    style={[
                      styles.saveKeyBtn,
                      { backgroundColor: colors.primary },
                      (isSavingKey || !apiKeyInput.trim()) &&
                        styles.saveKeyBtnDisabled,
                    ]}
                  >
                    {isSavingKey ? (
                      <ActivityIndicator
                        size="small"
                        color={colors.primaryText}
                      />
                    ) : (
                      <Text
                        style={[
                          styles.saveKeyBtnText,
                          { color: colors.primaryText },
                        ]}
                      >
                        Save & Activate Key
                      </Text>
                    )}
                  </Pressable>

                  {credentials.length > 0 && (
                    <Pressable
                      onPress={() => {
                        triggerHaptic();
                        setModalView('picker');
                      }}
                      style={styles.backToPickerBtn}
                    >
                      <View style={styles.backToPickerInner}>
                        <ChevronLeft
                          size={14}
                          color={colors.textSecondary}
                          strokeWidth={2.2}
                        />
                        <Text
                          style={[
                            styles.backToPickerText,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Back to Model Selection
                        </Text>
                      </View>
                    </Pressable>
                  )}
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  profileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarSquircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarInitial: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  profileTextWrap: {
    flex: 1,
  },
  userName: {
    fontSize: 16.5,
    fontWeight: '600',
  },
  userEmail: {
    fontSize: 13,
    marginTop: 2.5,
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
  },
  itemValue: {
    fontSize: 13,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 68,
  },
  appearanceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  themeSegmentTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    marginTop: 14,
  },
  themeSegmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 9,
    gap: 6,
  },
  themeSegmentText: {
    fontSize: 12.5,
  },

  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm + 4,
    maxHeight: '88%',
  },
  dragHandleWrap: {
    alignItems: 'center',
    marginBottom: 12,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  modalHeaderTitleWrap: {
    flex: 1,
    marginRight: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  modalSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerSegmentTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    marginBottom: Spacing.sm,
  },
  providerSegmentBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
  },
  providerSegmentBtnActive: {},
  providerSegmentText: {
    fontSize: 12.5,
  },
  segmentTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  keyDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  activeKeyPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: 6,
  },
  activeKeyText: {
    fontSize: 11.5,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    flex: 1,
  },
  missingKeyCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 6,
    marginVertical: Spacing.sm,
  },
  missingKeyIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  missingKeyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  missingKeyDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
  missingKeyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
    marginTop: 8,
  },
  missingKeyAddBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  vaultFooterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.md,
    paddingVertical: 10,
  },
  vaultFooterText: {
    fontSize: 12,
    fontWeight: '500',
  },
  vaultHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  vaultAddKeyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  vaultAddKeyLinkText: {
    fontSize: 12,
    fontWeight: '600',
  },
  backToPickerBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 6,
  },
  backToPickerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backToPickerText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  modalScrollContent: {
    paddingBottom: Spacing.xxl + 24,
  },
  tabContentBlock: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  emptyVaultCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  emptyVaultTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyVaultDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
    marginTop: 8,
  },
  emptyAddBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  savedKeyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: 8,
  },
  savedKeyLeft: {
    flex: 1,
    gap: 4,
  },
  savedKeyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  savedKeyProvider: {
    fontSize: 13,
    fontWeight: '700',
  },
  savedKeyLabel: {
    fontSize: 11.5,
  },
  savedKeyPreview: {
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  savedKeyModel: {
    fontSize: 11,
  },
  savedKeyDeleteBtn: {
    padding: 8,
  },

  // Add Key Form
  addKeyFormContent: {
    gap: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm + 2,
    marginBottom: 4,
  },
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 10,
  },
  eyeBtn: {
    padding: 6,
  },
  saveKeyBtn: {
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  saveKeyBtnDisabled: {
    opacity: 0.5,
  },
  saveKeyBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  modalErrorBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: 4,
  },
  modalErrorText: {
    fontSize: 12,
  },
});
