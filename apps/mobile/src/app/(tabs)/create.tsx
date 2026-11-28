import React, { useEffect, useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Globe,
  Smartphone,
  ChevronDown,
  Check,
  Sparkles,
  ArrowUp,
} from 'lucide-react-native';
import { useProjectStore } from '../../stores/project-store';
import type { Template, UserCredential } from '../../types/project';
import { Radius, Spacing, Typography } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';

export default function CreateProjectScreen() {
  const { credentials, fetchCredentials, createProject } = useProjectStore();
  const { colors, isDark } = useTheme();

  const [prompt, setPrompt] = useState('');
  const [template, setTemplate] = useState<Template>('bun_react_shadcn');
  const [selectedCred, setSelectedCred] = useState<UserCredential | null>(null);
  const [showModelModal, setShowModelModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCredentials();
  }, [fetchCredentials]);

  useEffect(() => {
    if (!selectedCred && credentials.length > 0) {
      setSelectedCred(credentials[0]);
    }
  }, [credentials, selectedCred]);

  const handleCreate = async () => {
    if (!prompt.trim() || creating) return;
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}
    }

    setCreating(true);
    setError(null);

    try {
      const project = await createProject({
        userPrompt: prompt.trim(),
        template,
        ...(selectedCred
          ? {
              provider: selectedCred.provider,
              credentialId: selectedCred.id,
              model: selectedCred.model || undefined,
            }
          : {}),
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
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Prompt</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Describe your app to spin up an isolated sandbox.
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

          {/* Command Prompt Box */}
          <View
            style={[
              styles.promptBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Top Context / Platform Pills */}
            <View style={styles.contextRow}>
              <Pressable
                onPress={() => setTemplate('bun_react_shadcn')}
                style={[
                  styles.contextPill,
                  {
                    backgroundColor:
                      template === 'bun_react_shadcn'
                        ? colors.primary
                        : colors.surfaceElevated,
                    borderColor:
                      template === 'bun_react_shadcn'
                        ? colors.primary
                        : colors.border,
                  },
                ]}
              >
                <Globe
                  size={12}
                  color={
                    template === 'bun_react_shadcn'
                      ? colors.primaryText
                      : colors.textMuted
                  }
                />
                <Text
                  style={[
                    styles.contextPillText,
                    {
                      color:
                        template === 'bun_react_shadcn'
                          ? colors.primaryText
                          : colors.textSecondary,
                      fontWeight:
                        template === 'bun_react_shadcn' ? '600' : '500',
                    },
                  ]}
                >
                  @ web
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setTemplate('node_react_native_expo')}
                style={[
                  styles.contextPill,
                  {
                    backgroundColor:
                      template === 'node_react_native_expo'
                        ? colors.primary
                        : colors.surfaceElevated,
                    borderColor:
                      template === 'node_react_native_expo'
                        ? colors.primary
                        : colors.border,
                  },
                ]}
              >
                <Smartphone
                  size={12}
                  color={
                    template === 'node_react_native_expo'
                      ? colors.primaryText
                      : colors.textMuted
                  }
                />
                <Text
                  style={[
                    styles.contextPillText,
                    {
                      color:
                        template === 'node_react_native_expo'
                          ? colors.primaryText
                          : colors.textSecondary,
                      fontWeight:
                        template === 'node_react_native_expo' ? '600' : '500',
                    },
                  ]}
                >
                  @ mobile
                </Text>
              </Pressable>
            </View>

            {/* Prompt Text Area */}
            <NativeTextInput
              value={prompt}
              onChangeText={(t) => {
                if (error) setError(null);
                setPrompt(t);
              }}
              placeholder="Plan, search, build anything..."
              placeholderTextColor={colors.textMuted}
              multiline
              style={[styles.promptInput, { color: colors.text }]}
            />

            {/* Bottom Toolbar Inside Prompt Box */}
            <View style={styles.toolbar}>
              <Pressable
                onPress={() => setShowModelModal(true)}
                style={({ pressed }) => [
                  styles.agentChip,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                  pressed && { opacity: 0.75 },
                ]}
              >
                <Sparkles size={13} color={colors.textSecondary} />
                <Text
                  style={[styles.agentChipText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {selectedCred
                    ? selectedCred.model || selectedCred.provider
                    : 'Agent'}
                </Text>
                <ChevronDown size={13} color={colors.textSecondary} />
              </Pressable>

              <Pressable
                onPress={handleCreate}
                disabled={!canSend}
                style={({ pressed }) => [
                  styles.sendBtn,
                  {
                    backgroundColor: canSend
                      ? colors.primary
                      : colors.surfaceElevated,
                  },
                  pressed &&
                    canSend && {
                      opacity: 0.85,
                      transform: [{ scale: 0.96 }],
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
                    size={18}
                    color={canSend ? colors.primaryText : colors.textMuted}
                    strokeWidth={2.2}
                  />
                )}
              </Pressable>
            </View>
          </View>

          <Text style={[styles.helperNote, { color: colors.textMuted }]}>
            {template === 'bun_react_shadcn'
              ? 'Target: React 19 + Bun + Tailwind CSS + shadcn/ui'
              : 'Target: React Native + Expo SDK 54 + Expo Router'}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Model Selector Modal */}
      <Modal
        visible={showModelModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModelModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowModelModal(false)}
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
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Select API key & model
            </Text>
            {credentials.length === 0 ? (
              <Text style={[styles.emptyCredsText, { color: colors.textSecondary }]}>
                No active API keys found. Configure an API key in Account Settings on the web app.
              </Text>
            ) : (
              credentials.map((cred) => {
                const isSelected = selectedCred?.id === cred.id;
                return (
                  <Pressable
                    key={cred.id}
                    onPress={() => {
                      setSelectedCred(cred);
                      setShowModelModal(false);
                    }}
                    style={[
                      styles.credRow,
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
                    <View>
                      <Text style={[styles.credProvider, { color: colors.text }]}>
                        {cred.provider}
                        {cred.label ? ` (${cred.label})` : ''}
                      </Text>
                      <Text style={[styles.credModel, { color: colors.textSecondary }]}>
                        {cred.model || 'Default model'} · {cred.keyPreview}
                      </Text>
                    </View>
                    {isSelected && (
                      <Check size={16} color={colors.primary} strokeWidth={2.2} />
                    )}
                  </Pressable>
                );
              })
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
    flexGrow: 1,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.title,
  },
  subtitle: {
    ...Typography.body,
    fontSize: 14,
    marginTop: 4,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
  },
  promptBox: {
    borderWidth: 1,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    minHeight: 190,
    justifyContent: 'space-between',
  },
  contextRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  contextPillText: {
    fontSize: 12,
    fontWeight: '500',
  },
  promptInput: {
    ...Typography.body,
    minHeight: 88,
    textAlignVertical: 'top',
    marginVertical: Spacing.xs,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
  },
  agentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    maxWidth: 210,
  },
  agentChipText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperNote: {
    fontSize: 12,
    marginTop: Spacing.md,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(9, 9, 11, 0.55)',
  },
  modalSheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    padding: Spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? 36 : Spacing.lg,
    gap: Spacing.sm,
  },
  modalTitle: {
    ...Typography.subtitle,
    marginBottom: Spacing.xs,
  },
  emptyCredsText: {
    ...Typography.body,
    fontSize: 14,
    paddingVertical: Spacing.md,
  },
  credRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  credProvider: {
    ...Typography.subtitle,
    fontSize: 14.5,
    textTransform: 'capitalize',
  },
  credModel: {
    fontSize: 12,
    marginTop: 2,
  },
});
