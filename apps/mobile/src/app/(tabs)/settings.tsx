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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import {
  Key,
  LogOut,
  Trash2,
  ChevronRight,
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

interface ProviderOption {
  id: string;
  name: string;
  defaultModel: string;
  placeholder: string;
  models: Array<{ id: string; name: string }>;
}

const PROVIDERS: ProviderOption[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    defaultModel: 'gpt-4o',
    placeholder: 'sk-proj-... or sk-...',
    models: [
      { id: 'gpt-4o', name: 'GPT-4o (Flagship)' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
      { id: 'o3-mini', name: 'o3-mini (Reasoning)' },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    placeholder: 'sk-...',
    models: [
      { id: 'deepseek-chat', name: 'DeepSeek-V3' },
      { id: 'deepseek-flash', name: 'DeepSeek Flash' },
      { id: 'deepseek-reasoner', name: 'DeepSeek-R1' },
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    defaultModel: 'deepseek/deepseek-chat',
    placeholder: 'sk-or-...',
    models: [
      { id: 'deepseek/deepseek-chat', name: 'DeepSeek V3' },
      { id: 'anthropic/claude-sonnet-4.5', name: 'Claude Sonnet 4.5' },
      { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
      { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B' },
    ],
  },
];

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();
  const {
    credentials,
    fetchCredentials,
    addCredential,
    deleteCredential,
  } = useProjectStore();

  const { colors, isDark, themeMode, setThemeMode } = useTheme();

  const [showKeysModal, setShowKeysModal] = useState(false);
  const [appAlert, setAppAlert] = useState<AppAlertConfig | null>(null);

  // Key Vault Modal State
  const [activeTab, setActiveTab] = useState<'list' | 'add'>('list');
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

  const handleOpenKeysModal = () => {
    triggerHaptic();
    setModalError(null);
    setActiveTab(credentials.length === 0 ? 'add' : 'list');
    setShowKeysModal(true);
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
      setActiveTab('list');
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
              onPress={handleOpenKeysModal}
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
                  API Key Vault
                </Text>
                <Text style={[styles.itemSubtitle, { color: colors.textMuted }]}>
                  OpenAI, DeepSeek, OpenRouter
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

      {/* API Key Vault Modal */}
      <Modal
        visible={showKeysModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowKeysModal(false)}
      >
        <View style={styles.modalOverlay}>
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
            {/* Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  API Key Vault
                </Text>
                <Text
                  style={[styles.modalSubtitle, { color: colors.textSecondary }]}
                >
                  Bring your own AI provider keys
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

            {/* Tabs */}
            <View
              style={[
                styles.tabsRow,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setActiveTab('list');
                  setModalError(null);
                }}
                style={[
                  styles.tabButton,
                  activeTab === 'list' && {
                    backgroundColor: colors.surface,
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: isDark ? 0.3 : 0.08,
                    shadowRadius: 2,
                    elevation: 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabButtonText,
                    {
                      color:
                        activeTab === 'list'
                          ? colors.text
                          : colors.textSecondary,
                      fontWeight: activeTab === 'list' ? '600' : '500',
                    },
                  ]}
                >
                  Saved Keys ({credentials.length})
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setActiveTab('add');
                  setModalError(null);
                }}
                style={[
                  styles.tabButton,
                  activeTab === 'add' && {
                    backgroundColor: colors.surface,
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: isDark ? 0.3 : 0.08,
                    shadowRadius: 2,
                    elevation: 1,
                  },
                ]}
              >
                <Plus
                  size={13}
                  color={
                    activeTab === 'add'
                      ? colors.text
                      : colors.textSecondary
                  }
                  strokeWidth={2.2}
                />
                <Text
                  style={[
                    styles.tabButtonText,
                    {
                      color:
                        activeTab === 'add'
                          ? colors.text
                          : colors.textSecondary,
                      fontWeight: activeTab === 'add' ? '600' : '500',
                    },
                  ]}
                >
                  Add Key
                </Text>
              </Pressable>
            </View>

            {modalError && (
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
            )}

            {/* TAB 1: Saved Keys List */}
            {activeTab === 'list' ? (
              <ScrollView style={styles.modalBody}>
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
                    <View
                      style={[
                        styles.emptyVaultIcon,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Key
                        size={20}
                        color={colors.textMuted}
                        strokeWidth={1.6}
                      />
                    </View>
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
                      Add your OpenAI, DeepSeek, or OpenRouter key to generate
                      cloud sandboxes from mobile.
                    </Text>
                    <Pressable
                      onPress={() => {
                        triggerHaptic();
                        setActiveTab('add');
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
                        styles.keyCard,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.keyTopRow}>
                        <View style={styles.keyBadge}>
                          <Text
                            style={[
                              styles.keyBadgeText,
                              { color: colors.text },
                            ]}
                          >
                            {cred.provider.toUpperCase()}
                          </Text>
                          {cred.label && (
                            <Text
                              style={[
                                styles.keyLabelText,
                                { color: colors.textSecondary },
                              ]}
                            >
                              ({cred.label})
                            </Text>
                          )}
                        </View>
                        <Pressable
                          onPress={() =>
                            handleDeleteCredential(cred.id, cred.provider)
                          }
                          disabled={deletingId === cred.id}
                          hitSlop={8}
                          style={styles.keyDeleteBtn}
                        >
                          {deletingId === cred.id ? (
                            <ActivityIndicator
                              size="small"
                              color={colors.danger}
                            />
                          ) : (
                            <Trash2
                              size={15}
                              color={colors.danger}
                              strokeWidth={1.75}
                            />
                          )}
                        </Pressable>
                      </View>
                      <Text
                        style={[
                          styles.keyPreviewText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {cred.keyPreview}
                      </Text>
                      {cred.model ? (
                        <Text
                          style={[
                            styles.keyModelText,
                            { color: colors.textMuted },
                          ]}
                        >
                          Default model: {cred.model}
                        </Text>
                      ) : null}
                    </View>
                  ))
                )}
              </ScrollView>
            ) : (
              /* TAB 2: Add Key Form */
              <ScrollView style={styles.modalBody}>
                {/* Provider Selector */}
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
                >
                  Provider
                </Text>
                <View style={styles.providerRow}>
                  {PROVIDERS.map((p) => {
                    const isSelected = selectedProvider === p.id;
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() => handleProviderChange(p.id)}
                        style={[
                          styles.providerChip,
                          {
                            backgroundColor: isSelected
                              ? colors.surfaceElevated
                              : colors.background,
                            borderColor: isSelected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.providerChipText,
                            {
                              color: isSelected
                                ? colors.text
                                : colors.textSecondary,
                              fontWeight: isSelected ? '600' : '500',
                            },
                          ]}
                        >
                          {p.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Model Selector */}
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
                >
                  Default Model
                </Text>
                <View style={styles.modelsGrid}>
                  {currentProviderConfig.models.map((m) => {
                    const isSelected = selectedModel === m.id;
                    return (
                      <Pressable
                        key={m.id}
                        onPress={() => {
                          triggerHaptic();
                          setSelectedModel(m.id);
                        }}
                        style={[
                          styles.modelChip,
                          {
                            backgroundColor: isSelected
                              ? colors.surfaceElevated
                              : colors.background,
                            borderColor: isSelected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        {isSelected && (
                          <Check
                            size={12}
                            color={colors.text}
                            strokeWidth={2.2}
                          />
                        )}
                        <Text
                          style={[
                            styles.modelChipText,
                            {
                              color: isSelected
                                ? colors.text
                                : colors.textSecondary,
                              fontWeight: isSelected ? '600' : '400',
                            },
                          ]}
                        >
                          {m.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* API Key Input */}
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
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
                    onChangeText={setApiKeyInput}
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

                {/* Key Label Input (Optional) */}
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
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
                    placeholder="e.g. Production Key, Work Account"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="words"
                    style={[styles.input, { color: colors.text }]}
                  />
                </View>

                {/* Save Key Button */}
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
                      Save to Vault
                    </Text>
                  )}
                </Pressable>
              </ScrollView>
            )}
          </View>
        </View>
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    padding: Spacing.lg,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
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
  tabsRow: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    padding: 3,
    marginBottom: Spacing.md,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: Radius.sm,
    gap: 6,
  },
  tabButtonText: {
    fontSize: 12,
  },
  modalErrorBox: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  modalErrorText: {
    fontSize: 12,
  },
  modalBody: {
    maxHeight: 380,
    marginBottom: Spacing.sm,
  },

  /* Stored Keys Tab */
  emptyVaultCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    marginVertical: Spacing.sm,
  },
  emptyVaultIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyVaultTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptyVaultDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
    marginBottom: Spacing.lg,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  emptyAddBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  keyCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 10,
  },
  keyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  keyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  keyBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  keyLabelText: {
    fontSize: 12,
  },
  keyDeleteBtn: {
    padding: 4,
  },
  keyPreviewText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 12.5,
    marginBottom: 4,
  },
  keyModelText: {
    fontSize: 11.5,
  },

  /* Add Key Form Tab */
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: Spacing.sm,
    marginBottom: 6,
  },
  providerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  providerChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerChipText: {
    fontSize: 12.5,
  },
  modelsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  modelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  modelChipText: {
    fontSize: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    height: 44,
  },
  input: {
    flex: 1,
    fontSize: 13.5,
  },
  eyeBtn: {
    padding: 4,
  },
  saveKeyBtn: {
    borderRadius: Radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  saveKeyBtnDisabled: {
    opacity: 0.4,
  },
  saveKeyBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
