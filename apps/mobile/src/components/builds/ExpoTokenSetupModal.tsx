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
  Alert,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  Key,
  ExternalLink,
  Eye,
  EyeOff,
  Trash2,
  X,
  ShieldCheck,
  Check,
  ClipboardPaste,
  AlertCircle,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { useBuildStore } from '../../stores/build-store';

export interface ExpoTokenSetupModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ExpoTokenSetupModal({
  visible,
  onClose,
}: ExpoTokenSetupModalProps) {
  const { colors, isDark } = useTheme();
  const {
    expoToken,
    isLoadingToken,
    tokenError,
    saveExpoToken,
    deleteExpoToken,
    fetchExpoToken,
    clearBuildError,
  } = useBuildStore();

  const [tokenInput, setTokenInput] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const slideAnim = useRef(new Animated.Value(300)).current;

  useEffect(() => {
    if (visible) {
      clearBuildError();
      fetchExpoToken();
      setIsEditing(false);
      setTokenInput('');
      setShowSecret(false);

      slideAnim.setValue(300);
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 240,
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

  const handleOpenExpoSettings = () => {
    triggerHaptic();
    Linking.openURL('https://expo.dev/settings/access-tokens');
  };

  const handlePaste = async () => {
    triggerHaptic();
    try {
      const text = await Clipboard.getStringAsync();
      if (text?.trim()) {
        setTokenInput(text.trim());
        if (tokenError) clearBuildError();
      }
    } catch {}
  };

  const handleSave = async () => {
    if (!tokenInput.trim() || isLoadingToken) return;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    const success = await saveExpoToken(tokenInput.trim());
    if (success) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
      setIsEditing(false);
      setTokenInput('');
    }
  };

  const handleDelete = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    const doDelete = async () => {
      const success = await deleteExpoToken();
      if (success) {
        setIsEditing(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Remove your Expo access token?')) {
        doDelete();
      }
    } else {
      Alert.alert(
        'Remove Expo Token',
        'Are you sure you want to remove your Expo Access Token? You will need to re-add it to start new cloud builds.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: doDelete },
        ]
      );
    }
  };

  const canSave = tokenInput.trim().length > 0 && !isLoadingToken;
  const monoFont = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.handleBarWrap}>
            <View
              style={[styles.handleBar, { backgroundColor: colors.border }]}
            />
          </View>

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: isDark
                      ? 'rgba(99, 102, 241, 0.14)'
                      : 'rgba(79, 70, 229, 0.08)',
                    borderColor: isDark
                      ? 'rgba(129, 140, 248, 0.3)'
                      : 'rgba(79, 70, 229, 0.22)',
                  },
                ]}
              >
                <Key size={17} color="#818CF8" strokeWidth={1.9} />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={[styles.title, { color: colors.text }]}>
                  Expo Access Token
                </Text>
                <Text
                  style={[styles.subtitle, { color: colors.textSecondary }]}
                >
                  Encrypted vault for EAS cloud builds
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          </View>

          {isLoadingToken && !expoToken && !isEditing ? (
            <View style={styles.loadingSection}>
              <ActivityIndicator size="small" color="#818CF8" />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Checking Expo token status...
              </Text>
            </View>
          ) : expoToken && !isEditing ? (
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
                <View style={styles.savedCardHeader}>
                  <View style={styles.securePill}>
                    <ShieldCheck size={13.5} color={colors.success} />
                    <Text
                      style={[styles.securePillText, { color: colors.success }]}
                    >
                      Connected & Encrypted
                    </Text>
                  </View>
                  <Text style={[styles.tokenDate, { color: colors.textMuted }]}>
                    AES-256
                  </Text>
                </View>

                <View style={styles.tokenDataRow}>
                  <Text
                    style={[styles.dataLabel, { color: colors.textSecondary }]}
                  >
                    Token
                  </Text>
                  <Text
                    style={[
                      styles.dataValueMono,
                      { color: colors.text, fontFamily: monoFont },
                    ]}
                  >
                    {expoToken.tokenPreview}
                  </Text>
                </View>

                {expoToken.username ? (
                  <View style={styles.tokenDataRow}>
                    <Text
                      style={[styles.dataLabel, { color: colors.textSecondary }]}
                    >
                      Expo Account
                    </Text>
                    <Text style={[styles.dataValue, { color: colors.text }]}>
                      @{expoToken.username}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.buttonActionRow}>
                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    setIsEditing(true);
                  }}
                  style={({ pressed }) => [
                    styles.replaceBtn,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text style={[styles.replaceBtnText, { color: colors.text }]}>
                    Replace Token
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleDelete}
                  disabled={isLoadingToken}
                  style={({ pressed }) => [
                    styles.deleteBtn,
                    {
                      backgroundColor: colors.dangerBg,
                      borderColor: colors.dangerBorder,
                    },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  {isLoadingToken ? (
                    <ActivityIndicator size="small" color={colors.danger} />
                  ) : (
                    <>
                      <Trash2 size={14.5} color={colors.danger} />
                      <Text
                        style={[styles.deleteBtnText, { color: colors.danger }]}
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
                style={({ pressed }) => [
                  styles.guideRow,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                  pressed && { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <View style={styles.guideTextWrap}>
                  <Text style={[styles.guideTitle, { color: colors.text }]}>
                    Generate a token on expo.dev
                  </Text>
                  <Text
                    style={[styles.guideSub, { color: colors.textSecondary }]}
                  >
                    Account Settings → Access Tokens → Create
                  </Text>
                </View>
                <View
                  style={[
                    styles.externalBadge,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <ExternalLink size={13} color="#818CF8" strokeWidth={2} />
                </View>
              </Pressable>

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
                  <Text style={[styles.errorText, { color: colors.danger }]}>
                    {tokenError}
                  </Text>
                </View>
              )}

              {/* Token Input */}
              <View style={styles.inputGroup}>
                <Text
                  style={[styles.inputLabel, { color: colors.textSecondary }]}
                >
                  Personal Access Token
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: colors.background,
                      borderColor: isFocused ? '#818CF8' : colors.border,
                    },
                  ]}
                >
                  <TextInput
                    value={tokenInput}
                    onChangeText={(t) => {
                      setTokenInput(t);
                      if (tokenError) clearBuildError();
                    }}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    placeholder="Paste expo_tok_..."
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showSecret}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[
                      styles.inputField,
                      { color: colors.text, fontFamily: monoFont },
                    ]}
                  />

                  {!tokenInput && (
                    <Pressable
                      onPress={handlePaste}
                      hitSlop={6}
                      style={({ pressed }) => [
                        styles.pasteBtn,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                        pressed && { opacity: 0.65 },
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
                  )}

                  <Pressable
                    onPress={() => setShowSecret((v) => !v)}
                    hitSlop={8}
                    style={styles.eyeBtn}
                  >
                    {showSecret ? (
                      <EyeOff size={16} color={colors.textMuted} />
                    ) : (
                      <Eye size={16} color={colors.textMuted} />
                    )}
                  </Pressable>
                </View>
              </View>

              {/* Actions */}
              <View style={styles.formActionRow}>
                {expoToken && (
                  <Pressable
                    onPress={() => {
                      triggerHaptic();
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
                    <Text style={[styles.cancelBtnText, { color: colors.text }]}>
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
                    pressed && canSave && { opacity: 0.85 },
                  ]}
                >
                  {isLoadingToken ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primaryText}
                    />
                  ) : (
                    <>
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
                        Verify & Save Token
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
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
    paddingBottom: Platform.OS === 'ios' ? 38 : Spacing.xl,
    gap: 14,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1.5,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  configuredSection: {
    gap: 14,
  },
  loadingSection: {
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  savedCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 12,
  },
  savedCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  securePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  securePillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tokenDate: {
    fontSize: 11,
    fontWeight: '500',
  },
  tokenDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dataLabel: {
    fontSize: 13,
  },
  dataValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  dataValueMono: {
    fontSize: 13,
    fontWeight: '600',
  },
  buttonActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  replaceBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replaceBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
  },
  deleteBtnText: {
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
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  guideTextWrap: {
    flex: 1,
  },
  guideTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  guideSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  externalBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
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
    borderRadius: Radius.lg,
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
  eyeBtn: {
    padding: 6,
  },
  formActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  cancelBtn: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: Radius.md + 2,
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
    height: 46,
    borderRadius: Radius.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
