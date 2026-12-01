import React, { useState, useEffect } from 'react';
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
} from 'react-native';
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
  const [usernameInput, setUsernameInput] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (visible) {
      fetchExpoToken();
      clearBuildError();
      setIsEditing(!expoToken);
      setTokenInput('');
      setUsernameInput(expoToken?.username || '');
    }
  }, [visible, expoToken]);

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleOpenExpoSettings = () => {
    triggerHaptic();
    Linking.openURL('https://expo.dev/accounts/[user]/settings/access-tokens');
  };

  const handleSave = async () => {
    if (!tokenInput.trim()) return;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    const success = await saveExpoToken(tokenInput, usernameInput);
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
        setIsEditing(true);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to remove your Expo access token?')) {
        doDelete();
      }
    } else {
      Alert.alert(
        'Remove Expo Token',
        'Are you sure you want to remove your Expo Access Token? You will need to re-add it to trigger new cloud builds.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: doDelete },
        ]
      );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Key size={18} color={colors.text} strokeWidth={1.8} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>
                  Expo Access Token
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  EAS Cloud Builds & Distribution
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

          {/* Configured Token Banner */}
          {expoToken && !isEditing ? (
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
                    <ShieldCheck size={13} color={colors.success} />
                    <Text style={[styles.securePillText, { color: colors.success }]}>
                      Active & Encrypted
                    </Text>
                  </View>
                  <Text style={[styles.tokenDate, { color: colors.textMuted }]}>
                    AES-256 Vault
                  </Text>
                </View>

                <View style={styles.tokenDataRow}>
                  <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>
                    Key Preview
                  </Text>
                  <Text style={[styles.dataValueMono, { color: colors.text }]}>
                    {expoToken.keyPreview}
                  </Text>
                </View>

                {expoToken.username ? (
                  <View style={styles.tokenDataRow}>
                    <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>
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
                  style={[
                    styles.replaceBtn,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.replaceBtnText, { color: colors.text }]}>
                    Replace Token
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleDelete}
                  disabled={isLoadingToken}
                  style={[
                    styles.deleteBtn,
                    {
                      backgroundColor: colors.dangerBg,
                      borderColor: colors.dangerBorder,
                    },
                  ]}
                >
                  {isLoadingToken ? (
                    <ActivityIndicator size="small" color={colors.danger} />
                  ) : (
                    <>
                      <Trash2 size={15} color={colors.danger} />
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
            /* Input / Add Token Form */
            <View style={styles.formSection}>
              <Text style={[styles.formDesc, { color: colors.textSecondary }]}>
                Provide a personal access token generated from your Expo account. It is validated with EAS and encrypted in the vault.
              </Text>

              <Pressable
                onPress={handleOpenExpoSettings}
                style={styles.expoLinkRow}
              >
                <Text style={[styles.expoLinkText, { color: colors.primary }]}>
                  Generate token at expo.dev
                </Text>
                <ExternalLink size={13} color={colors.primary} />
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
                  <Text style={[styles.errorText, { color: colors.danger }]}>
                    {tokenError}
                  </Text>
                </View>
              )}

              {/* Token Input */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Expo Access Token *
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
                  <TextInput
                    value={tokenInput}
                    onChangeText={(t) => {
                      setTokenInput(t);
                      if (tokenError) clearBuildError();
                    }}
                    placeholder="expo_tok_..."
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showSecret}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[styles.inputField, { color: colors.text }]}
                  />
                  <Pressable
                    onPress={() => setShowSecret(!showSecret)}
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

              {/* Optional Username Input */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Expo Username or Organization (Optional)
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
                  <TextInput
                    value={usernameInput}
                    onChangeText={setUsernameInput}
                    placeholder="my-org or username"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[styles.inputField, { color: colors.text }]}
                  />
                </View>
              </View>

              {/* Save & Cancel Row */}
              <View style={styles.formActionRow}>
                {expoToken && (
                  <Pressable
                    onPress={() => {
                      triggerHaptic();
                      setIsEditing(false);
                    }}
                    style={[
                      styles.cancelBtn,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.cancelBtnText, { color: colors.text }]}>
                      Cancel
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={handleSave}
                  disabled={!tokenInput.trim() || isLoadingToken}
                  style={[
                    styles.saveBtn,
                    {
                      backgroundColor:
                        tokenInput.trim() && !isLoadingToken
                          ? colors.primary
                          : colors.surfaceElevated,
                      opacity: tokenInput.trim() && !isLoadingToken ? 1 : 0.6,
                    },
                  ]}
                >
                  {isLoadingToken ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primaryText}
                    />
                  ) : (
                    <>
                      <Check size={16} color={colors.primaryText} strokeWidth={2} />
                      <Text
                        style={[
                          styles.saveBtnText,
                          { color: colors.primaryText },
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
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 1,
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
    gap: Spacing.md,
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
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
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
  formDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  expoLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  expoLinkText: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  errorBanner: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 12.5,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  inputField: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  eyeBtn: {
    padding: 6,
  },
  formActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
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
