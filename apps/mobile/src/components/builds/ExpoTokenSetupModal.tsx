import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
  Linking,
  Platform,
  KeyboardAvoidingView,
  Animated,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  ExternalLink,
  Eye,
  EyeOff,
  Trash2,
  X,
  Check,
  ClipboardPaste,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { useNetwork } from '../../hooks/use-network';
import { Radius, Spacing } from '../../constants/theme';
import { useBuildStore } from '../../stores/build-store';
import { AppAlert, type AppAlertConfig } from '../ui/AppAlert';

export interface ExpoTokenSetupModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ExpoTokenSetupModal({
  visible,
  onClose,
}: ExpoTokenSetupModalProps) {
  const { colors, isDark } = useTheme();
  const { isConnected } = useNetwork();
  const insets = useSafeAreaInsets();
  const isOffline = !isConnected;
  const {
    expoToken,
    isSavingToken,
    isDeletingToken,
    tokenError,
    saveExpoToken,
    deleteExpoToken,
    clearBuildError,
  } = useBuildStore();

  const [tokenInput, setTokenInput] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [appAlert, setAppAlert] = useState<AppAlertConfig | null>(null);
  const slideAnim = useRef(new Animated.Value(300)).current;

  const isMutating = isSavingToken || isDeletingToken;

  useEffect(() => {
    if (visible) {
      clearBuildError();
      setIsEditing(false);
      setTokenInput('');
      setShowSecret(false);
      setIsFocused(false);
      setAppAlert(null);

      slideAnim.setValue(300);
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 28,
        stiffness: 280,
        mass: 0.9,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleRequestClose = () => {
    if (isMutating) return;
    onClose();
  };

  const handleOpenExpoSettings = () => {
    if (isOffline || isMutating) return;
    triggerHaptic();
    Linking.openURL('https://expo.dev/settings/access-tokens');
  };

  const handlePaste = async () => {
    if (isOffline || isMutating) return;
    triggerHaptic();
    try {
      const text = await Clipboard.getStringAsync();
      if (text?.trim()) {
        setTokenInput(text.trim());
        if (tokenError) clearBuildError();
      }
    } catch {}
  };

  const handleClearInput = () => {
    if (isOffline || isMutating) return;
    triggerHaptic();
    setTokenInput('');
    if (tokenError) clearBuildError();
  };

  const handleSave = async () => {
    if (isOffline || !tokenInput.trim() || isMutating) return;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    const success = await saveExpoToken(tokenInput.trim());
    if (success) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
      setIsEditing(false);
      setTokenInput('');
      onClose();
    }
  };

  const handleDelete = () => {
    if (isOffline || isMutating) return;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setAppAlert({
      kind: 'confirm',
      title: 'Remove Expo Token',
      message:
        'Are you sure you want to remove your Expo Access Token? You will need to re-add it to start new cloud builds.',
      buttons: [
        { label: 'Cancel', variant: 'cancel', onPress: () => {} },
        {
          label: 'Remove',
          variant: 'destructive',
          onPress: async () => {
            const success = await deleteExpoToken();
            if (success) {
              triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
              setIsEditing(false);
              onClose();
            }
          },
        },
      ],
    });
  };

  const canSave = !isOffline && tokenInput.trim().length > 0 && !isMutating;
  const monoFont = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
  const showConfigured = !!expoToken && !isEditing;

  return (
    <>
      <Modal
        visible={visible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={handleRequestClose}
      >
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable style={styles.backdrop} onPress={handleRequestClose} />
          <Animated.View
            style={[
              styles.sheetContainer,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                paddingBottom: Math.max(insets.bottom, 16) + 12,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Drag Handle */}
            <View style={styles.handleBarWrap}>
              <View
                style={[styles.handleBar, { backgroundColor: colors.border }]}
              />
            </View>

            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.headerTextWrap}>
                <Text style={[styles.title, { color: colors.text }]}>
                  Expo Access Token
                </Text>
                <Text
                  style={[
                    styles.subtitle,
                    {
                      color: isOffline
                        ? colors.accentAmber
                        : colors.textSecondary,
                    },
                  ]}
                >
                  {isOffline
                    ? showConfigured
                      ? 'Connect to internet to replace or remove token'
                      : 'Connect to internet to save an Expo token'
                    : showConfigured
                    ? 'Connected to your Expo account for EAS cloud builds'
                    : 'Connect your expo.dev account to build APKs and AABs'}
                </Text>
              </View>
              <Pressable
                onPress={handleRequestClose}
                disabled={isMutating}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={({ pressed }) => [
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceElevated },
                  isMutating && { opacity: 0.45 },
                  pressed && !isMutating && { opacity: 0.7 },
                ]}
              >
                <X size={17} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
              contentContainerStyle={styles.scrollBody}
            >
              {isMutating ? (
                <View style={styles.loadingSection}>
                  <ActivityIndicator size="small" color={colors.text} />
                  <Text style={[styles.loadingTitle, { color: colors.text }]}>
                    {isDeletingToken
                      ? 'Removing Expo token...'
                      : 'Verifying with Expo...'}
                  </Text>
                  <Text
                    style={[styles.loadingSub, { color: colors.textMuted }]}
                  >
                    {isDeletingToken
                      ? 'Disconnecting your Expo account from this vault'
                      : 'Validating and encrypting your access token'}
                  </Text>
                </View>
              ) : showConfigured ? (
                <View style={styles.configuredSection}>
                  <View
                    style={[
                      styles.savedCard,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {/* Account header */}
                    <View style={styles.savedHeader}>
                      <View style={styles.avatarCircleWrap}>
                        <View
                          style={[
                            styles.avatarCircle,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.avatarLetter,
                              { color: colors.text },
                            ]}
                          >
                            {(expoToken.username?.[0] || 'E').toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.accountTextBlock}>
                          <Text
                            style={[styles.savedAccount, { color: colors.text }]}
                            numberOfLines={1}
                          >
                            {expoToken.username
                              ? `@${expoToken.username}`
                              : 'Expo Account'}
                          </Text>
                          <Text
                            style={[
                              styles.savedSub,
                              { color: colors.textMuted },
                            ]}
                          >
                            EAS Cloud Builds
                          </Text>
                        </View>
                      </View>

                      <View
                        style={[
                          styles.activePill,
                          {
                            backgroundColor: colors.successBg,
                            borderColor: isDark
                              ? 'rgba(74, 222, 128, 0.28)'
                              : 'rgba(22, 163, 74, 0.24)',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: colors.success },
                          ]}
                        />
                        <Text
                          style={[
                            styles.activePillText,
                            { color: colors.success },
                          ]}
                        >
                          Active
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.cardDivider,
                        { backgroundColor: colors.border },
                      ]}
                    />

                    {/* Token details */}
                    <View style={styles.detailRows}>
                      <View style={styles.detailRow}>
                        <Text
                          style={[
                            styles.detailLabel,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Access Token
                        </Text>
                        <View
                          style={[
                            styles.tokenChip,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.savedPreview,
                              { color: colors.text, fontFamily: monoFont },
                            ]}
                          >
                            {expoToken.tokenPreview}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.detailRow}>
                        <Text
                          style={[
                            styles.detailLabel,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Encryption
                        </Text>
                        <View style={styles.encryptionValue}>
                          <ShieldCheck
                            size={13.5}
                            color={colors.textMuted}
                            strokeWidth={2}
                          />
                          <Text
                            style={[
                              styles.savedMeta,
                              { color: colors.textSecondary },
                            ]}
                          >
                            AES-256 Vault
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {tokenError && (
                    <View
                      style={[
                        styles.errorBanner,
                        {
                          backgroundColor: colors.dangerBg,
                          borderColor: colors.dangerBorder,
                        },
                      ]}
                    >
                      <AlertCircle size={14.5} color={colors.danger} />
                      <Text
                        style={[styles.errorText, { color: colors.danger }]}
                      >
                        {tokenError}
                      </Text>
                    </View>
                  )}

                  <View style={styles.configuredActions}>
                    <Pressable
                      onPress={() => {
                        if (isOffline) return;
                        triggerHaptic();
                        clearBuildError();
                        setIsEditing(true);
                      }}
                      disabled={isOffline || isDeletingToken}
                      style={({ pressed }) => [
                        styles.replaceBtn,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                        isOffline && { opacity: 0.42 },
                        pressed &&
                          !isOffline && {
                            opacity: 0.8,
                            transform: [{ scale: 0.985 }],
                          },
                      ]}
                    >
                      <RefreshCw
                        size={14.5}
                        color={colors.text}
                        strokeWidth={2}
                      />
                      <Text
                        style={[styles.replaceBtnText, { color: colors.text }]}
                      >
                        Replace Token
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={handleDelete}
                      disabled={isOffline || isDeletingToken}
                      accessibilityRole="button"
                      accessibilityLabel="Remove Expo Access Token"
                      style={({ pressed }) => [
                        styles.removeBtn,
                        {
                          backgroundColor: colors.dangerBg,
                          borderColor: colors.dangerBorder,
                        },
                        isOffline && { opacity: 0.42 },
                        pressed &&
                          !isOffline && {
                            opacity: 0.8,
                            transform: [{ scale: 0.985 }],
                          },
                      ]}
                    >
                      {isDeletingToken ? (
                        <ActivityIndicator size="small" color={colors.danger} />
                      ) : (
                        <>
                          <Trash2
                            size={14.5}
                            color={colors.danger}
                            strokeWidth={2}
                          />
                          <Text
                            style={[
                              styles.removeBtnText,
                              { color: colors.danger },
                            ]}
                          >
                            Remove
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.formSection}>
                  {/* Create Token Guide Row */}
                  <Pressable
                    onPress={handleOpenExpoSettings}
                    disabled={isOffline || isMutating}
                    style={({ pressed }) => [
                      styles.guideRow,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                      isOffline && { opacity: 0.5 },
                      pressed &&
                        !isOffline && {
                          backgroundColor: colors.surfaceElevated,
                        },
                    ]}
                  >
                    <View style={styles.guideTextWrap}>
                      <Text style={[styles.guideTitle, { color: colors.text }]}>
                        Generate a token on expo.dev
                      </Text>
                      <Text
                        style={[styles.guideSub, { color: colors.textMuted }]}
                      >
                        Account Settings → Access Tokens → Create
                      </Text>
                    </View>
                    <ExternalLink
                      size={15}
                      color={colors.textSecondary}
                      strokeWidth={1.9}
                    />
                  </Pressable>

                  {/* Token Input */}
                  <View style={styles.inputGroup}>
                    <Text
                      style={[
                        styles.inputLabel,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Personal Access Token
                    </Text>
                    <View
                      style={[
                        styles.inputWrapper,
                        {
                          backgroundColor: colors.background,
                          borderColor: tokenError
                            ? colors.dangerBorder
                            : isFocused
                              ? colors.textSecondary
                              : colors.border,
                          opacity: isOffline ? 0.55 : 1,
                        },
                      ]}
                    >
                      <TextInput
                        value={tokenInput}
                        onChangeText={(t) => {
                          setTokenInput(t);
                          if (tokenError) clearBuildError();
                        }}
                        editable={!isOffline && !isMutating}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                        onSubmitEditing={handleSave}
                        returnKeyType="done"
                        placeholder="Paste expo_tok_..."
                        placeholderTextColor={colors.textMuted}
                        secureTextEntry={!showSecret}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="off"
                        textContentType="password"
                        selectionColor={colors.primary}
                        style={[
                          styles.inputField,
                          { color: colors.text, fontFamily: monoFont },
                        ]}
                      />

                      {!tokenInput ? (
                        <Pressable
                          onPress={handlePaste}
                          disabled={isOffline || isMutating}
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.pasteBtn,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.border,
                            },
                            pressed && !isOffline && { opacity: 0.65 },
                          ]}
                        >
                          <ClipboardPaste
                            size={12}
                            color={colors.textSecondary}
                          />
                          <Text
                            style={[
                              styles.pasteText,
                              { color: colors.textSecondary },
                            ]}
                          >
                            Paste
                          </Text>
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={handleClearInput}
                          hitSlop={8}
                          accessibilityLabel="Clear token input"
                          style={styles.clearInputBtn}
                        >
                          <X size={14} color={colors.textMuted} />
                        </Pressable>
                      )}

                      <Pressable
                        onPress={() => setShowSecret((v) => !v)}
                        hitSlop={8}
                        accessibilityLabel={
                          showSecret ? 'Hide token' : 'Show token'
                        }
                        style={styles.eyeBtn}
                      >
                        {showSecret ? (
                          <EyeOff size={16} color={colors.textMuted} />
                        ) : (
                          <Eye size={16} color={colors.textMuted} />
                        )}
                      </Pressable>
                    </View>

                    {tokenError ? (
                      <View
                        style={[
                          styles.errorBanner,
                          {
                            backgroundColor: colors.dangerBg,
                            borderColor: colors.dangerBorder,
                          },
                        ]}
                      >
                        <AlertCircle size={14} color={colors.danger} />
                        <Text
                          style={[styles.errorText, { color: colors.danger }]}
                        >
                          {tokenError}
                        </Text>
                      </View>
                    ) : (
                      <Text
                        style={[
                          styles.helperNote,
                          {
                            color: isOffline
                              ? colors.accentAmber
                              : colors.textMuted,
                          },
                        ]}
                      >
                        {isOffline
                          ? 'Connect to the internet to verify & save token.'
                          : 'Verified directly with Expo and encrypted with AES-256.'}
                      </Text>
                    )}
                  </View>

                  {/* Actions */}
                  <View style={styles.formActionRow}>
                    {expoToken && (
                      <Pressable
                        onPress={() => {
                          triggerHaptic();
                          clearBuildError();
                          setIsEditing(false);
                        }}
                        style={({ pressed }) => [
                          styles.cancelBtn,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <Text
                          style={[styles.cancelBtnText, { color: colors.text }]}
                        >
                          Cancel
                        </Text>
                      </Pressable>
                    )}

                    <Pressable
                      onPress={handleSave}
                      disabled={!canSave}
                      style={({ pressed }) => [
                        styles.saveBtn,
                        canSave
                          ? { backgroundColor: colors.primary }
                          : {
                              backgroundColor: colors.surfaceElevated,
                              borderWidth: 1,
                              borderColor: colors.border,
                            },
                        pressed &&
                          canSave && {
                            opacity: 0.88,
                            transform: [{ scale: 0.985 }],
                          },
                      ]}
                    >
                      <Check
                        size={15}
                        color={canSave ? colors.primaryText : colors.textMuted}
                        strokeWidth={2.2}
                      />
                      <Text
                        style={[
                          styles.saveBtnText,
                          {
                            color: canSave
                              ? colors.primaryText
                              : colors.textMuted,
                          },
                        ]}
                      >
                        {isOffline ? 'Connect to Save' : 'Verify & Save'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>

      <AppAlert config={appAlert} onDismiss={() => setAppAlert(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.58)',
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    maxHeight: '88%',
    gap: 16,
  },
  scrollBody: {
    paddingBottom: 2,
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.35,
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 17,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingSection: {
    paddingVertical: Spacing.xl + 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    marginTop: 4,
  },
  loadingSub: {
    fontSize: 12.5,
  },
  configuredSection: {
    gap: 14,
  },
  savedCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 14,
  },
  savedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  avatarCircleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    minWidth: 0,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 15,
    fontWeight: '700',
  },
  accountTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  savedAccount: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  savedSub: {
    fontSize: 12,
    marginTop: 1,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statusDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
  },
  activePillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
  },
  detailRows: {
    gap: 11,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailLabel: {
    fontSize: 13,
  },
  tokenChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  savedPreview: {
    fontSize: 12,
    fontWeight: '600',
  },
  encryptionValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  savedMeta: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  configuredActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  replaceBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  replaceBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  removeBtn: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  removeBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  formSection: {
    gap: 14,
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  guideTextWrap: {
    flex: 1,
  },
  guideTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  guideSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 2,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
    lineHeight: 17,
  },
  inputGroup: {
    gap: 7,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingLeft: 13,
    paddingRight: 8,
    gap: 6,
  },
  inputField: {
    flex: 1,
    fontSize: 13,
    height: '100%',
  },
  pasteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  pasteText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  clearInputBtn: {
    padding: 6,
  },
  eyeBtn: {
    padding: 6,
  },
  helperNote: {
    fontSize: 11.5,
    paddingHorizontal: 2,
  },
  formActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  cancelBtn: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
  },
});
