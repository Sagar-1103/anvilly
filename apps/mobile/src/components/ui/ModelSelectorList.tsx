import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  TextInput,
} from 'react-native';
import { Check, Cpu } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import { getProviderPresets, ModelOption } from '../../constants/providers';

interface ModelSelectorListProps {
  providerId: string;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  showCustomOption?: boolean;
}

export function ModelSelectorList({
  providerId,
  selectedModel,
  onSelectModel,
  showCustomOption = true,
}: ModelSelectorListProps) {
  const { colors, isDark } = useTheme();
  const presets = getProviderPresets(providerId);

  const isPresetSelected = presets.some((p) => p.id === selectedModel);
  const isCustomActive = !isPresetSelected && !!selectedModel;

  const [showCustomInput, setShowCustomInput] = useState(isCustomActive);
  const [customText, setCustomText] = useState(isCustomActive ? selectedModel : '');

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
    }
  };

  const handleSelectPreset = (id: string) => {
    triggerHaptic();
    setShowCustomInput(false);
    onSelectModel(id);
  };

  const handleApplyCustom = () => {
    const trimmed = customText.trim();
    if (!trimmed) return;
    triggerHaptic();
    onSelectModel(trimmed);
  };

  return (
    <View style={styles.container}>
      {/* Preset Model Rows */}
      <View style={styles.listStack}>
        {presets.map((item: ModelOption) => {
          const isSelected = selectedModel === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => handleSelectPreset(item.id)}
              style={({ pressed }) => [
                styles.modelRow,
                {
                  backgroundColor: isSelected
                    ? isDark
                      ? 'rgba(255, 255, 255, 0.05)'
                      : 'rgba(0, 0, 0, 0.03)'
                    : colors.background,
                  borderColor: isSelected ? colors.text : colors.border,
                  borderWidth: isSelected ? 1.5 : 1,
                },
                pressed && { opacity: 0.75 },
              ]}
            >
              {/* Left Column: Metadata */}
              <View style={styles.modelLeft}>
                {/* Line 1: Model Name + Default Badge */}
                <View style={styles.titleLine}>
                  <Text
                    style={[
                      styles.modelTitle,
                      {
                        color: colors.text,
                        fontWeight: isSelected ? '700' : '600',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  {item.isDefault && (
                    <View
                      style={[
                        styles.badgeDefault,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'rgba(0, 0, 0, 0.05)',
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeDefaultText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Default
                      </Text>
                    </View>
                  )}
                </View>

                {/* Line 2: Monospace Technical Model ID */}
                <Text
                  style={[styles.monoId, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {item.id}
                </Text>
              </View>

              {/* Right: iOS Check Radio */}
              <View
                style={[
                  styles.radioCircle,
                  {
                    borderColor: isSelected ? colors.text : colors.border,
                    backgroundColor: isSelected ? colors.text : 'transparent',
                  },
                ]}
              >
                {isSelected && (
                  <Check
                    size={11}
                    color={colors.background}
                    strokeWidth={2.8}
                  />
                )}
              </View>
            </Pressable>
          );
        })}

        {/* Custom Model Card Option */}
        {showCustomOption && (
          <View
            style={[
              styles.customCard,
              {
                backgroundColor: isCustomActive
                  ? isDark
                    ? 'rgba(255, 255, 255, 0.05)'
                    : 'rgba(0, 0, 0, 0.03)'
                  : colors.background,
                borderColor: isCustomActive ? colors.text : colors.border,
                borderWidth: isCustomActive ? 1.5 : 1,
              },
            ]}
          >
            {/* Header Pressable */}
            <Pressable
              onPress={() => {
                triggerHaptic();
                setShowCustomInput(!showCustomInput);
                if (!showCustomInput && isCustomActive) {
                  setCustomText(selectedModel);
                }
              }}
              style={styles.customHeaderPressable}
            >
              <View style={styles.modelLeft}>
                <View style={styles.titleLine}>
                  <Cpu size={14} color={colors.textSecondary} strokeWidth={2} />
                  <Text
                    style={[
                      styles.modelTitle,
                      {
                        color: colors.text,
                        fontWeight: isCustomActive ? '700' : '600',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    Custom Model
                  </Text>
                  {isCustomActive && (
                    <View
                      style={[
                        styles.badgeDefault,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'rgba(0, 0, 0, 0.05)',
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeDefaultText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Active
                      </Text>
                    </View>
                  )}
                </View>

                <Text
                  style={[styles.monoId, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {isCustomActive
                    ? selectedModel
                    : 'Specify any custom provider model identifier'}
                </Text>
              </View>

              <View
                style={[
                  styles.radioCircle,
                  {
                    borderColor: isCustomActive ? colors.text : colors.border,
                    backgroundColor: isCustomActive ? colors.text : 'transparent',
                  },
                ]}
              >
                {isCustomActive && (
                  <Check
                    size={11}
                    color={colors.background}
                    strokeWidth={2.8}
                  />
                )}
              </View>
            </Pressable>

            {/* Expandable Inline Input */}
            {showCustomInput && (
              <View
                style={[
                  styles.customInputRow,
                  { borderTopColor: colors.border },
                ]}
              >
                <TextInput
                  value={customText}
                  onChangeText={setCustomText}
                  placeholder="e.g. gpt-4o-2024-08-06 or mistral-large"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={handleApplyCustom}
                  returnKeyType="done"
                  style={[
                    styles.customInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
                <Pressable
                  onPress={handleApplyCustom}
                  disabled={!customText.trim()}
                  style={[
                    styles.applyBtn,
                    {
                      backgroundColor: customText.trim()
                        ? colors.primary
                        : colors.surfaceElevated,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.applyBtnText,
                      {
                        color: customText.trim()
                          ? colors.primaryText
                          : colors.textMuted,
                      },
                    ]}
                  >
                    Set
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  listStack: {
    gap: 7,
  },
  modelRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: Radius.lg,
  },
  modelLeft: {
    flex: 1,
    marginRight: 10,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modelTitle: {
    fontSize: 13.5,
    letterSpacing: -0.2,
  },
  badgeDefault: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 1,
  },
  badgeDefaultText: {
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  monoId: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: -0.2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  customCard: {
    width: '100%',
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  customHeaderPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  customInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 10,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  applyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
