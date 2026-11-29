import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Modal,
  TextInput as NativeTextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import {
  Globe,
  Smartphone,
  ChevronDown,
  ArrowUp,
  X,
  Wand2,
  ChevronRight,
  ChevronLeft,
  Folder,
  Key,
  Plus,
  Eye,
  EyeOff,
  Trash2,
} from 'lucide-react-native';
import { useProjectStore } from '../../stores/project-store';
import type { Template, UserCredential, Project } from '../../types/project';
import { Radius, Spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';
import {
  PROVIDERS,
  getProviderConfig,
  getProviderDisplayName,
  getProviderDefaultModel,
} from '../../constants/providers';
import { ModelSelectorList } from '../../components/ui/ModelSelectorList';

interface SuggestionItem {
  label: string;
  prompt: string;
}

const WEB_SUGGESTIONS: SuggestionItem[] = [
  {
    label: 'Portfolio & Showcase',
    prompt:
      'Build a modern developer portfolio website with an about section, an interactive project showcase with category filters, a skills grid, and a dark mode contact form.',
  },
  {
    label: 'Kanban Task Board',
    prompt:
      'Build a task management Kanban board with columns for To Do, In Progress, and Completed, task priority tags, search filters, and an interactive modal to edit tasks.',
  },
  {
    label: 'Expense & Budget Tracker',
    prompt:
      'Build a personal finance dashboard with monthly budget progress bars, category breakdown charts, an interactive transaction list, and an expense entry form.',
  },
  {
    label: 'Pomodoro Focus Timer',
    prompt:
      'Build a Pomodoro productivity timer with custom work and break intervals, session progress counter, and a clean daily task checklist.',
  },
];

const MOBILE_SUGGESTIONS: SuggestionItem[] = [
  {
    label: 'Habit & Streak Tracker',
    prompt:
      'Build a mobile habit tracker app with daily completion checkmarks, streak day counters, weekly progress rings, habit category tags, and an add habit modal.',
  },
  {
    label: 'Personal Expense Tracker',
    prompt:
      'Build a mobile expense tracker with account balance summary cards, quick transaction entry form with category icons, and a monthly spending breakdown chart.',
  },
  {
    label: 'Fitness Workout Logger',
    prompt:
      'Build a mobile workout tracker with exercise routine cards, set and rep counters, an interactive rest timer between sets, and workout history summary.',
  },
  {
    label: 'Daily Focus Timer',
    prompt:
      'Build a mobile focus timer app with customizable work sprints, ambient sound selection, session streak statistics, and a minimalist dark aesthetic.',
  },
];

function formatRelativeTime(dateString?: string | null): string {
  if (!dateString) return 'Recently';
  const diffMs = Date.now() - new Date(dateString).getTime();
  if (isNaN(diffMs) || diffMs < 0) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 3600000);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 86400000);
  if (days < 30) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export default function CreateProjectScreen() {
  const {
    projects,
    credentials,
    fetchProjects,
    fetchCredentials,
    createProject,
    addCredential,
    deleteCredential,
    activeProvider,
    activeModel,
    setActiveProvider,
    setActiveModel,
  } = useProjectStore();
  const { colors, isDark } = useTheme();

  const [prompt, setPrompt] = useState('');
  const [template, setTemplate] = useState<Template>('bun_react_shadcn');
  const [selectedCred, setSelectedCred] = useState<UserCredential | null>(null);

  // Modal controls
  const [showModal, setShowModal] = useState(false);
  const [modalView, setModalView] = useState<'picker' | 'vault' | 'add'>('picker');
  const [pickerProvider, setPickerProvider] = useState<string>('openai');

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add Key Form state
  const [addProvider, setAddProvider] = useState<string>('openai');
  const [addModel, setAddModel] = useState<string>('gpt-4o');
  const [addApiKey, setAddApiKey] = useState<string>('');
  const [addLabel, setAddLabel] = useState<string>('');
  const [showAddKeySecret, setShowAddKeySecret] = useState<boolean>(false);
  const [isSavingKey, setIsSavingKey] = useState<boolean>(false);
  const [saveKeyError, setSaveKeyError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchCredentials();
      fetchProjects();
    }, [fetchCredentials, fetchProjects])
  );

  useEffect(() => {
    if (credentials.length > 0) {
      const activeCred = credentials.find((c) => c.provider === activeProvider) || credentials[0];
      setSelectedCred(activeCred);
      setPickerProvider(activeCred.provider);
      if (!activeModel) {
        setActiveModel(activeCred.model || getProviderDefaultModel(activeCred.provider));
      }
    } else {
      setSelectedCred(null);
    }
  }, [credentials, activeProvider, activeModel]);

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleSelectTemplate = (t: Template) => {
    triggerHaptic();
    setTemplate(t);
  };

  const handleApplySuggestion = (itemPrompt: string) => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setPrompt(itemPrompt);
    if (error) setError(null);
  };

  const handleRandomize = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    const pool = template === 'bun_react_shadcn' ? WEB_SUGGESTIONS : MOBILE_SUGGESTIONS;
    const randomItem = pool[Math.floor(Math.random() * pool.length)];
    if (randomItem) {
      setPrompt(randomItem.prompt);
      if (error) setError(null);
    }
  };

  const handleOpenModal = (view: 'picker' | 'vault' | 'add' = 'picker') => {
    triggerHaptic();
    setSaveKeyError(null);
    if (credentials.length === 0) {
      setModalView('add');
      setAddProvider('openai');
      setAddModel(getProviderDefaultModel('openai'));
    } else {
      setModalView(view);
      setPickerProvider(selectedCred?.provider || 'openai');
    }
    setShowModal(true);
  };

  const handleSelectPickerProvider = (pId: string) => {
    triggerHaptic();
    setPickerProvider(pId);
    const matchingCred = credentials.find((c) => c.provider === pId);
    if (matchingCred) {
      setSelectedCred(matchingCred);
      setActiveProvider(pId);
      setActiveModel(matchingCred.model || getProviderDefaultModel(pId));
    }
  };

  const handleProviderChangeInAdd = (pId: string) => {
    triggerHaptic();
    setAddProvider(pId);
    setAddModel(getProviderDefaultModel(pId));
    setSaveKeyError(null);
  };

  const handleSaveKey = async () => {
    if (!addApiKey.trim()) {
      setSaveKeyError('Please enter an API key');
      return;
    }

    setIsSavingKey(true);
    setSaveKeyError(null);

    try {
      await addCredential({
        provider: addProvider,
        apiKey: addApiKey.trim(),
        model: addModel || undefined,
        label: addLabel.trim() || undefined,
      });

      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setAddApiKey('');
      setAddLabel('');

      await fetchCredentials();
      const updatedCreds = useProjectStore.getState().credentials;
      const newlyAdded =
        updatedCreds.find((c) => c.provider === addProvider) || updatedCreds[0];
      if (newlyAdded) {
        setSelectedCred(newlyAdded);
        setActiveProvider(newlyAdded.provider);
        setPickerProvider(newlyAdded.provider);
        setActiveModel(addModel || newlyAdded.model || getProviderDefaultModel(newlyAdded.provider));
      }

      setShowModal(false);
    } catch (err: any) {
      setSaveKeyError(err.message || 'Failed to save key to Vault');
    } finally {
      setIsSavingKey(false);
    }
  };

  const handleDeleteCred = (id: string, providerName: string) => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    const executeDelete = async () => {
      setDeletingId(id);
      try {
        await deleteCredential(id);
        triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
        await fetchCredentials();
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to delete key');
      } finally {
        setDeletingId(null);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Remove ${providerName} key from your vault?`)) {
        executeDelete();
      }
    } else {
      Alert.alert(
        'Delete API Key',
        `Remove this ${providerName} key from your vault?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: executeDelete },
        ]
      );
    }
  };

  const handleSelectModel = (modelId: string) => {
    triggerHaptic();
    setActiveModel(modelId);
    setShowModal(false);
  };

  const handleSwitchSavedCredential = (cred: UserCredential) => {
    triggerHaptic();
    setSelectedCred(cred);
    setActiveModel(cred.model || getProviderDefaultModel(cred.provider));
  };

  const handleCreate = async () => {
    if (!prompt.trim() || creating) return;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);

    if (!selectedCred) {
      setError('Please add an API key before creating your project.');
      handleOpenModal('add');
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const project = await createProject({
        userPrompt: prompt.trim(),
        template,
        provider: selectedCred.provider,
        credentialId: selectedCred.id,
        model: activeModel || selectedCred.model || undefined,
      });

      setPrompt('');
      router.push(`/project/${project.id}` as any);
    } catch (err: any) {
      setError(err.message || 'Could not create project.');
    } finally {
      setCreating(false);
    }
  };

  const canSend = prompt.trim().length > 0 && !creating;
  const isWeb = template === 'bun_react_shadcn';
  const currentSuggestions = isWeb ? WEB_SUGGESTIONS : MOBILE_SUGGESTIONS;

  const placeholderText = isWeb
    ? 'Build a modern developer portfolio with an interactive project showcase...'
    : 'Build a mobile habit tracker app with streak calendar and daily goals...';

  const currentAddProviderConfig = getProviderConfig(addProvider);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Create</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Forge full-stack web and mobile apps with Anvilly
            </Text>
          </View>

          {error ? (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: colors.dangerBg,
                  borderColor: colors.dangerBorder,
                },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {error}
              </Text>
            </View>
          ) : null}

          {/* Creation Canvas */}
          <View style={styles.canvasWrapper}>
            {/* Main Prompt Card */}
            <View
              style={[
                styles.promptCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {/* Integrated Top Bar: Platform Selector & Randomizer */}
              <View
                style={[
                  styles.cardHeader,
                  { borderBottomColor: colors.border },
                ]}
              >
                <View
                  style={[
                    styles.platformPillGroup,
                    { backgroundColor: colors.surfaceElevated },
                  ]}
                >
                  <Pressable
                    onPress={() => handleSelectTemplate('bun_react_shadcn')}
                    style={[
                      styles.platformPill,
                      isWeb && [
                        styles.platformPillActive,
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
                    <Globe
                      size={12}
                      color={isWeb ? colors.text : colors.textSecondary}
                      strokeWidth={isWeb ? 2.2 : 1.8}
                    />
                    <Text
                      style={[
                        styles.platformPillText,
                        {
                          color: isWeb ? colors.text : colors.textSecondary,
                          fontWeight: isWeb ? '600' : '500',
                        },
                      ]}
                    >
                      Web App
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleSelectTemplate('node_react_native_expo')}
                    style={[
                      styles.platformPill,
                      !isWeb && [
                        styles.platformPillActive,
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
                    <Smartphone
                      size={12}
                      color={!isWeb ? colors.text : colors.textSecondary}
                      strokeWidth={!isWeb ? 2.2 : 1.8}
                    />
                    <Text
                      style={[
                        styles.platformPillText,
                        {
                          color: !isWeb ? colors.text : colors.textSecondary,
                          fontWeight: !isWeb ? '600' : '500',
                        },
                      ]}
                    >
                      Mobile App
                    </Text>
                  </Pressable>
                </View>

                {/* Randomize / Surprise me Button */}
                <Pressable
                  onPress={handleRandomize}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.randomBtn,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <Wand2 size={13} color={colors.textSecondary} />
                </Pressable>
              </View>

              {/* Prompt Text Input */}
              <NativeTextInput
                value={prompt}
                onChangeText={(t) => {
                  if (error) setError(null);
                  setPrompt(t);
                }}
                placeholder={placeholderText}
                placeholderTextColor={colors.textMuted}
                multiline
                textAlignVertical="top"
                style={[styles.promptInput, { color: colors.text }]}
              />

              {/* Clean Quick Suggestion Chips */}
              {!prompt.trim() && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.suggestionChipsRow}
                >
                  {currentSuggestions.map((item, idx) => (
                    <Pressable
                      key={idx}
                      onPress={() => handleApplySuggestion(item.prompt)}
                      style={({ pressed }) => [
                        styles.suggestionChip,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                        pressed && { opacity: 0.7 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.suggestionChipText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}

              {/* Bottom Toolbar Inside Card */}
              <View
                style={[
                  styles.toolbar,
                  { borderTopColor: colors.border },
                ]}
              >
                <View style={styles.toolbarLeft}>
                  {/* Model Selector Chip - Native Mobile App Styling */}
                  {!selectedCred ? (
                    <Pressable
                      onPress={() => handleOpenModal('add')}
                      style={({ pressed }) => [
                        styles.agentChip,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                        pressed && { opacity: 0.75 },
                      ]}
                    >
                      <Key size={13} color={colors.textSecondary} strokeWidth={1.8} />
                      <Text style={[styles.agentChipText, { color: colors.text }]}>
                        Add API Key
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => handleOpenModal('picker')}
                      style={({ pressed }) => [
                        styles.agentChip,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                        pressed && { opacity: 0.75 },
                      ]}
                    >
                      <Text
                        style={[styles.agentChipText, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {getProviderDisplayName(selectedCred.provider)} · {activeModel}
                      </Text>
                      <ChevronDown size={13} color={colors.textSecondary} />
                    </Pressable>
                  )}

                  {/* Clear prompt button */}
                  {prompt.trim().length > 0 && (
                    <Pressable
                      onPress={() => {
                        triggerHaptic();
                        setPrompt('');
                      }}
                      hitSlop={8}
                      style={styles.clearBtn}
                    >
                      <Text
                        style={[
                          styles.clearBtnText,
                          { color: colors.textMuted },
                        ]}
                      >
                        Clear
                      </Text>
                    </Pressable>
                  )}
                </View>

                {/* Send Button */}
                <Pressable
                  onPress={handleCreate}
                  disabled={!canSend}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.sendBtn,
                    {
                      backgroundColor: canSend
                        ? colors.primary
                        : colors.surfaceElevated,
                      borderColor: canSend ? colors.primary : colors.border,
                    },
                    pressed &&
                      canSend && {
                        opacity: 0.85,
                        transform: [{ scale: 0.94 }],
                      },
                  ]}
                >
                  {creating ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primaryText}
                    />
                  ) : (
                    <ArrowUp
                      size={16}
                      color={canSend ? colors.primaryText : colors.textMuted}
                      strokeWidth={2.4}
                    />
                  )}
                </Pressable>
              </View>
            </View>
          </View>

          {/* Dedicated "Your Projects" Section */}
          <View style={styles.projectsSection}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <Folder
                  size={14}
                  color={colors.textSecondary}
                  strokeWidth={2}
                />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  Your Projects
                </Text>
              </View>

              {projects.length > 0 && (
                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    router.push('/(tabs)' as any);
                  }}
                  hitSlop={8}
                  style={styles.viewAllBtn}
                >
                  <Text
                    style={[styles.viewAllText, { color: colors.textSecondary }]}
                  >
                    View all ({projects.length})
                  </Text>
                  <ChevronRight
                    size={13}
                    color={colors.textSecondary}
                    strokeWidth={2}
                  />
                </Pressable>
              )}
            </View>

            {projects.length > 0 ? (
              <View style={styles.projectsStack}>
                {projects.slice(0, 4).map((p) => {
                  const isProjectMobile =
                    p.template === 'node_react_native_expo';
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => {
                        triggerHaptic();
                        router.push(`/project/${p.id}` as any);
                      }}
                      style={({ pressed }) => [
                        styles.projectRowCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                        pressed && {
                          backgroundColor: colors.surfaceHover,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.projectThumbnailWrap,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        {p.previewImage ? (
                          <Image
                            source={{ uri: p.previewImage }}
                            style={styles.projectThumbnailImg}
                            contentFit="cover"
                            transition={200}
                          />
                        ) : isProjectMobile ? (
                          <Smartphone
                            size={16}
                            color={colors.textSecondary}
                            strokeWidth={1.8}
                          />
                        ) : (
                          <Globe
                            size={16}
                            color={colors.textSecondary}
                            strokeWidth={1.8}
                          />
                        )}
                      </View>

                      <View style={styles.projectInfoCol}>
                        <Text
                          style={[
                            styles.projectTitleText,
                            { color: colors.text },
                          ]}
                          numberOfLines={1}
                        >
                          {p.title || 'Untitled Project'}
                        </Text>
                        <View style={styles.projectMetaRow}>
                          <View
                            style={[
                              styles.projectBadge,
                              {
                                backgroundColor: colors.surfaceElevated,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.projectBadgeText,
                                { color: colors.textSecondary },
                              ]}
                            >
                              {isProjectMobile ? 'Mobile App' : 'Web App'}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.projectTimeText,
                              { color: colors.textMuted },
                            ]}
                          >
                            {formatRelativeTime(p.updatedAt || p.createdAt)}
                          </Text>
                        </View>
                      </View>

                      <ChevronRight
                        size={16}
                        color={colors.textMuted}
                        strokeWidth={1.8}
                      />
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View
                style={[
                  styles.emptyProjectsCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.emptyProjectsIconBox,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Folder
                    size={20}
                    color={colors.textMuted}
                    strokeWidth={1.75}
                  />
                </View>
                <Text
                  style={[styles.emptyProjectsTitle, { color: colors.text }]}>
                  No projects created yet
                </Text>
                <Text
                  style={[
                    styles.emptyProjectsDesc,
                    { color: colors.textMuted },
                  ]}
                >
                  Type a prompt above to forge and preview your first full-stack app.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ======================================================== */}
      {/* NATIVE MOBILE MODEL & VAULT MODAL */}
      {/* ======================================================== */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowModal(false)}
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

            {/* Modal Header */}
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
                  style={[
                    styles.modalSubtitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  {modalView === 'picker'
                    ? 'Choose an active model to generate projects'
                    : modalView === 'vault'
                    ? 'Manage your encrypted provider keys'
                    : `Enter your ${getProviderDisplayName(addProvider)} API key`}
                </Text>
              </View>

              <Pressable
                onPress={() => setShowModal(false)}
                hitSlop={10}
                style={[
                  styles.modalCloseBtn,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <X size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Modal Scroll Body */}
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
                  {selectedCred && selectedCred.provider === pickerProvider ? (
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
                          Key: {selectedCred.keyPreview}
                          {selectedCred.label ? ` (${selectedCred.label})` : ''}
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
                          setAddProvider(pickerProvider);
                          setAddModel(getProviderDefaultModel(pickerProvider));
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
                        setAddProvider('openai');
                        setAddModel(getProviderDefaultModel('openai'));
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
                            handleDeleteCred(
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
                  {saveKeyError ? (
                    <View
                      style={[
                        styles.errorBox,
                        {
                          backgroundColor: colors.dangerBg,
                          borderColor: colors.dangerBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.errorText, { color: colors.danger }]}
                      >
                        {saveKeyError}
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
                      const isSelected = addProvider === p.id;
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => handleProviderChangeInAdd(p.id)}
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
                    providerId={addProvider}
                    selectedModel={addModel}
                    onSelectModel={setAddModel}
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
                      value={addApiKey}
                      onChangeText={(t) => {
                        setAddApiKey(t);
                        if (saveKeyError) setSaveKeyError(null);
                      }}
                      placeholder={currentAddProviderConfig.placeholder}
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!showAddKeySecret}
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={[styles.input, { color: colors.text }]}
                    />
                    <Pressable
                      onPress={() => setShowAddKeySecret(!showAddKeySecret)}
                      hitSlop={8}
                      style={styles.eyeBtn}
                    >
                      {showAddKeySecret ? (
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
                      value={addLabel}
                      onChangeText={setAddLabel}
                      placeholder="e.g. Personal Key, Work Account"
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="words"
                      style={[styles.input, { color: colors.text }]}
                    />
                  </View>

                  {/* Save Button */}
                  <Pressable
                    onPress={handleSaveKey}
                    disabled={isSavingKey || !addApiKey.trim()}
                    style={[
                      styles.saveKeyBtn,
                      { backgroundColor: colors.primary },
                      (isSavingKey || !addApiKey.trim()) &&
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
    paddingBottom: Spacing.xxl + 24,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 13.5,
    marginTop: 3,
    lineHeight: 19,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: 12.5,
  },
  canvasWrapper: {
    position: 'relative',
    marginBottom: Spacing.xl,
  },
  promptCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: Spacing.md,
    minHeight: 200,
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  platformPillGroup: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 2,
    gap: 2,
  },
  platformPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  platformPillActive: {},
  platformPillText: {
    fontSize: 12,
  },
  randomBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptInput: {
    fontSize: 14.5,
    lineHeight: 22,
    minHeight: 85,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  suggestionChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
  },
  suggestionChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  suggestionChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 6,
  },
  toolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  agentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    maxWidth: 220,
  },
  agentChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  clearBtn: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  clearBtnText: {
    fontSize: 12,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectsSection: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '600',
  },
  projectsStack: {
    gap: 10,
  },
  projectRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  projectThumbnailWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectThumbnailImg: {
    width: '100%',
    height: '100%',
  },
  projectInfoCol: {
    flex: 1,
    gap: 3,
  },
  projectTitleText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  projectMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  projectBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  projectBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  projectTimeText: {
    fontSize: 11,
  },
  emptyProjectsCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  emptyProjectsIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyProjectsTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyProjectsDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
  },

  // Modal Native Mobile Styles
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
});
