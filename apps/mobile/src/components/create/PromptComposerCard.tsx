import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput as NativeTextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Globe,
  Smartphone,
  Wand2,
  Key,
  ChevronDown,
  ArrowUp,
} from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { Template, UserCredential } from '../../types/project';
import { getProviderDisplayName } from '../../constants/providers';
import { WEB_SUGGESTIONS, MOBILE_SUGGESTIONS } from '../../constants/suggestions';

export interface PromptComposerCardProps {
  template: Template;
  onSelectTemplate: (t: Template) => void;
  prompt: string;
  onChangePrompt: (text: string) => void;
  onRandomize: () => void;
  onApplySuggestion: (suggestionPrompt: string) => void;
  selectedCred: UserCredential | null;
  activeModel?: string;
  onOpenModelModal: (view: 'picker' | 'vault' | 'add') => void;
  onSubmit: () => void;
  isCreating: boolean;
  isOffline?: boolean;
}

export function PromptComposerCard({
  template,
  onSelectTemplate,
  prompt,
  onChangePrompt,
  onRandomize,
  onApplySuggestion,
  selectedCred,
  activeModel,
  onOpenModelModal,
  onSubmit,
  isCreating,
  isOffline = false,
}: PromptComposerCardProps) {
  const { colors, isDark } = useTheme();

  const isWeb = template === 'bun_react_shadcn';
  const currentSuggestions = isWeb ? WEB_SUGGESTIONS : MOBILE_SUGGESTIONS;
  const canSend = prompt.trim().length > 0 && !isCreating;

  const placeholderText = isWeb
    ? 'Build a modern developer portfolio with an interactive project showcase...'
    : 'Build a mobile habit tracker app with streak calendar and daily goals...';

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  return (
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
              onPress={() => onSelectTemplate('bun_react_shadcn')}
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
              onPress={() => onSelectTemplate('node_react_native_expo')}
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
            onPress={onRandomize}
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
          onChangeText={onChangePrompt}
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
                onPress={() => onApplySuggestion(item.prompt)}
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
            {/* Model Selector Chip */}
            {!selectedCred ? (
              <Pressable
                onPress={() => onOpenModelModal('add')}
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
                onPress={() => onOpenModelModal('picker')}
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
                  onChangePrompt('');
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

          {/* Send or Queue Button */}
          <Pressable
            onPress={onSubmit}
            disabled={!canSend}
            hitSlop={6}
            style={({ pressed }) => [
              styles.sendBtn,
              {
                backgroundColor: canSend
                  ? isOffline
                    ? colors.accentAmber
                    : colors.primary
                  : colors.surfaceElevated,
                borderColor: canSend
                  ? isOffline
                    ? colors.accentAmber
                    : colors.primary
                  : colors.border,
              },
              pressed &&
                canSend && {
                  opacity: 0.85,
                  transform: [{ scale: 0.94 }],
                },
            ]}
          >
            {isCreating ? (
              <ActivityIndicator
                size="small"
                color={colors.primaryText}
              />
            ) : (
              <ArrowUp
                size={16}
                color={
                  canSend
                    ? isOffline
                      ? isDark
                        ? '#111114'
                        : '#FFFFFF'
                      : colors.primaryText
                    : colors.textMuted
                }
                strokeWidth={2.4}
              />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 8,
  },
  agentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    flexShrink: 1,
  },
  agentChipText: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
  },
  clearBtn: {
    paddingHorizontal: 4,
    paddingVertical: 4,
    flexShrink: 0,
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
    flexShrink: 0,
  },
});
