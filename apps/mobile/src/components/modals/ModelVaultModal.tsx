import React, { useState, useEffect } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  X,
  Plus,
  Key,
  ChevronRight,
  ChevronLeft,
  Eye,
  EyeOff,
  Trash2,
} from 'lucide-react-native';
import { useProjectStore } from '../../stores/project-store';
import { useTheme } from '../../hooks/use-theme';
import { useNetwork } from '../../hooks/use-network';
import { Radius, Spacing } from '../../constants/theme';
import {
  PROVIDERS,
  getProviderConfig,
  getProviderDisplayName,
  getProviderDefaultModel,
} from '../../constants/providers';
import { ModelSelectorList } from '../ui/ModelSelectorList';

export interface ModelVaultModalProps {
  visible: boolean;
  onClose: () => void;
  initialView?: 'picker' | 'vault' | 'add';
  onModelSelected?: (modelId: string, providerId: string) => void;
}

export function ModelVaultModal({
  visible,
  onClose,
  initialView = 'picker',
  onModelSelected,
}: ModelVaultModalProps) {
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

  const { colors, isDark } = useTheme();
  const { isConnected } = useNetwork();
  const insets = useSafeAreaInsets();
  const isOffline = !isConnected;

  const [modalView, setModalView] = useState<'picker' | 'vault' | 'add'>('picker');
  const [pickerProvider, setPickerProvider] = useState<string>('openai');

  // Add Key Form state
  const [addProvider, setAddProvider] = useState<string>('openai');
  const [addModel, setAddModel] = useState<string>('gpt-4o');
  const [addApiKey, setAddApiKey] = useState<string>('');
  const [addLabel, setAddLabel] = useState<string>('');
  const [showAddKeySecret, setShowAddKeySecret] = useState<boolean>(false);
  const [isSavingKey, setIsSavingKey] = useState<boolean>(false);
  const [saveKeyError, setSaveKeyError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Sync state whenever modal opens
  useEffect(() => {
    if (visible) {
      setSaveKeyError(null);
      if (credentials.length === 0) {
        setModalView('add');
        setAddProvider('openai');
        setAddModel(getProviderDefaultModel('openai'));
      } else {
        setModalView(initialView);
        const currentActive = activeProvider || credentials[0]?.provider || 'openai';
        setPickerProvider(currentActive);
      }
    }
  }, [visible, initialView, credentials, activeProvider]);

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const currentAddProviderConfig = getProviderConfig(addProvider);
  const selectedCred = credentials.find((c) => c.provider === pickerProvider);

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
    if (onModelSelected) {
      onModelSelected(modelId, pickerProvider);
    }
    onClose();
  };

  const handleProviderChangeInAdd = (pId: string) => {
    triggerHaptic();
    setAddProvider(pId);
    setAddModel(getProviderDefaultModel(pId));
    setSaveKeyError(null);
  };

  const handleSaveKey = async () => {
    if (isOffline) {
      setSaveKeyError('Connect to the internet to verify & save an API key.');
      return;
    }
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
      const newlyAdded = updatedCreds.find((c) => c.provider === addProvider);
      if (newlyAdded) {
        setActiveProvider(newlyAdded.provider);
        setPickerProvider(newlyAdded.provider);
        setActiveModel(addModel || newlyAdded.model || getProviderDefaultModel(newlyAdded.provider));
      }

      onClose();
    } catch (err: any) {
      setSaveKeyError(err.message || 'Failed to save key to Vault');
    } finally {
      setIsSavingKey(false);
    }
  };

  const handleDeleteCred = (id: string, providerName: string) => {
    if (isOffline) return;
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

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <Pressable style={styles.modalBackdrop} onPress={onClose} />
        <View
          style={[
            styles.modalSheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16) + 14,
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
                  {
                    color:
                      isOffline && modalView !== 'picker'
                        ? colors.accentAmber
                        : colors.textSecondary,
                  },
                ]}
              >
                {modalView === 'picker'
                  ? 'Choose an active model to generate projects'
                  : isOffline
                  ? 'Connect to internet to add or remove keys'
                  : modalView === 'vault'
                  ? 'Manage your encrypted provider keys'
                  : `Enter your ${getProviderDisplayName(addProvider)} API key`}
              </Text>
            </View>

            <Pressable
              onPress={onClose}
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

                    {/* Responsive Model Selector List */}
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
                      disabled={isOffline}
                      onPress={() => {
                        if (isOffline) return;
                        triggerHaptic();
                        setAddProvider(pickerProvider);
                        setAddModel(getProviderDefaultModel(pickerProvider));
                        setModalView('add');
                      }}
                      style={[
                        styles.missingKeyAddBtn,
                        { backgroundColor: colors.primary },
                        isOffline && { opacity: 0.45 },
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
                        {isOffline
                          ? 'Connect to add key'
                          : `Add ${getProviderDisplayName(pickerProvider)} Key`}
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
                    disabled={isOffline}
                    onPress={() => {
                      if (isOffline) return;
                      triggerHaptic();
                      setAddProvider('openai');
                      setAddModel(getProviderDefaultModel('openai'));
                      setModalView('add');
                    }}
                    hitSlop={8}
                    style={[
                      styles.vaultAddKeyLink,
                      isOffline && { opacity: 0.38 },
                    ]}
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
                      disabled={isOffline}
                      onPress={() => {
                        if (isOffline) return;
                        triggerHaptic();
                        setModalView('add');
                      }}
                      style={[
                        styles.emptyAddBtn,
                        { backgroundColor: colors.primary },
                        isOffline && { opacity: 0.45 },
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
                        {isOffline ? 'Connect to add key' : 'Add your first key'}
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
                        disabled={isOffline || deletingId === cred.id}
                        hitSlop={8}
                        style={[
                          styles.savedKeyDeleteBtn,
                          isOffline && { opacity: 0.35 },
                        ]}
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
                      opacity: isOffline ? 0.55 : 1,
                    },
                  ]}
                >
                  <NativeTextInput
                    value={addApiKey}
                    onChangeText={(t) => {
                      setAddApiKey(t);
                      if (saveKeyError) setSaveKeyError(null);
                    }}
                    editable={!isOffline && !isSavingKey}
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
                      opacity: isOffline ? 0.55 : 1,
                    },
                  ]}
                >
                  <NativeTextInput
                    value={addLabel}
                    onChangeText={setAddLabel}
                    editable={!isOffline && !isSavingKey}
                    placeholder="e.g. Personal Key, Work Account"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="words"
                    style={[styles.input, { color: colors.text }]}
                  />
                </View>

                {/* Save Button */}
                <Pressable
                  onPress={handleSaveKey}
                  disabled={isOffline || isSavingKey || !addApiKey.trim()}
                  style={[
                    styles.saveKeyBtn,
                    { backgroundColor: colors.primary },
                    (isOffline || isSavingKey || !addApiKey.trim()) &&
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
                      {isOffline ? 'Connect to Save Key' : 'Save & Activate Key'}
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
  );
}

const styles = StyleSheet.create({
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
  modalScrollContent: {
    paddingBottom: Spacing.md,
  },
  tabContentBlock: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    marginBottom: 6,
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
  addKeyFormContent: {
    gap: 8,
  },
  errorBox: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: Spacing.xs,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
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
