import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  TextInput,
  Platform,
  Keyboard,
} from 'react-native';
import {
  HelpCircle,
  Check,
  Star,
  ArrowRight,
  PenLine,
  X,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { QnAQuestion } from '../../types/chat';

interface QnACardProps {
  question: QnAQuestion;
  isOffline?: boolean;
  onAnswer: (answer: string) => Promise<void>;
  onCustomFocus?: () => void;
}

export function QnACard({
  question,
  isOffline = false,
  onAnswer,
  onCustomFocus,
}: QnACardProps) {
  const { isDark } = useTheme();
  const options = Array.isArray(question.options) ? question.options : [];
  const resolvedAnswer = question.selectedAnswer || '';
  const isAnswered = Boolean(question.answered || resolvedAnswer);
  const isExpired = Boolean(question.expired) && !isAnswered;

  const customInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [selectedIndex, setSelectedIndex] = useState<number | 'custom' | null>(
    typeof question.recommended === 'number' && options[question.recommended]
      ? question.recommended
      : null
  );
  const [customText, setCustomText] = useState('');
  const [isCustomFocused, setIsCustomFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedIndex(
      typeof question.recommended === 'number' && options[question.recommended]
        ? question.recommended
        : null
    );
    setCustomText('');
    setIsCustomFocused(false);
    setSubmitError(null);
  }, [question.questionId]);

  useEffect(() => {
    if (
      typeof question.recommended === 'number' &&
      options[question.recommended] &&
      selectedIndex === null
    ) {
      setSelectedIndex(question.recommended);
    }
  }, [question.recommended, options.length]);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, []);

  const palette = isDark
    ? {
        cardBg: '#1D1D23',
        cardBorder: 'rgba(129, 140, 248, 0.28)',
        headerBadgeBg: 'rgba(99, 102, 241, 0.14)',
        headerBadgeBorder: 'rgba(129, 140, 248, 0.28)',
        accentText: '#C7D2FE',
        mutedLabel: '#71717A',
        questionTitle: '#FAFAFA',
        questionSubtle: '#A1A1AA',
        divider: 'rgba(255, 255, 255, 0.07)',
        optionBg: '#25252D',
        optionBorder: 'rgba(255, 255, 255, 0.08)',
        optionRecommendedBg: '#262630',
        optionRecommendedBorder: 'rgba(167, 139, 250, 0.34)',
        optionSelectedBg: 'rgba(99, 102, 241, 0.16)',
        optionSelectedBorder: '#6366F1',
        optionText: '#E4E4E7',
        optionSelectedText: '#FFFFFF',
        recBadgeBg: 'rgba(139, 92, 246, 0.18)',
        recBadgeBorder: 'rgba(167, 139, 250, 0.32)',
        recBadgeText: '#DDD6FE',
        inputBg: '#141418',
        inputBorder: 'rgba(255, 255, 255, 0.12)',
        inputFocusBorder: '#818CF8',
        inputText: '#FAFAFA',
        inputPlaceholder: '#71717A',
        clearBtnBg: 'rgba(255, 255, 255, 0.08)',
        radioBorder: '#52525B',
        submitBg: '#5856D6',
        submitText: '#FFFFFF',
        answeredChipBg: 'rgba(99, 102, 241, 0.14)',
        answeredChipBorder: 'rgba(129, 140, 248, 0.32)',
        answeredChipText: '#E0E7FF',
        successText: '#34D399',
      }
    : {
        cardBg: '#F8F7FF',
        cardBorder: 'rgba(99, 102, 241, 0.26)',
        headerBadgeBg: '#EEF2FF',
        headerBadgeBorder: 'rgba(99, 102, 241, 0.24)',
        accentText: '#4F46E5',
        mutedLabel: '#6B7280',
        questionTitle: '#18181B',
        questionSubtle: '#52525B',
        divider: 'rgba(99, 102, 241, 0.12)',
        optionBg: '#FFFFFF',
        optionBorder: '#E4E4E7',
        optionRecommendedBg: '#FAFAFF',
        optionRecommendedBorder: 'rgba(124, 58, 237, 0.32)',
        optionSelectedBg: '#EEF2FF',
        optionSelectedBorder: '#6366F1',
        optionText: '#27272A',
        optionSelectedText: '#1E1B4B',
        recBadgeBg: '#F3E8FF',
        recBadgeBorder: 'rgba(139, 92, 246, 0.28)',
        recBadgeText: '#6D28D9',
        inputBg: '#FFFFFF',
        inputBorder: '#D4D4D8',
        inputFocusBorder: '#6366F1',
        inputText: '#18181B',
        inputPlaceholder: '#9CA3AF',
        clearBtnBg: '#F4F4F5',
        radioBorder: '#A1A1AA',
        submitBg: '#5856D6',
        submitText: '#FFFFFF',
        answeredChipBg: '#EEF2FF',
        answeredChipBorder: 'rgba(99, 102, 241, 0.28)',
        answeredChipText: '#312E81',
        successText: '#059669',
      };

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleSelectOption = (idx: number) => {
    if (isSubmitting) return;
    triggerHaptic();
    if (selectedIndex === 'custom') {
      Keyboard.dismiss();
    }
    setSelectedIndex(idx);
    if (submitError) setSubmitError(null);
  };

  const handleSelectCustom = () => {
    if (isSubmitting) return;
    triggerHaptic();
    setSelectedIndex('custom');
    if (submitError) setSubmitError(null);
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => {
      customInputRef.current?.focus();
    }, 60);
  };

  const handleSubmit = async () => {
    if (isOffline || isSubmitting || isAnswered || isExpired) return;

    let answerText = '';
    if (selectedIndex === 'custom') {
      answerText = customText.trim();
    } else if (typeof selectedIndex === 'number' && options[selectedIndex]) {
      answerText = options[selectedIndex];
    }

    if (!answerText) return;

    Keyboard.dismiss();
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onAnswer(answerText);
    } catch (err: any) {
      setSubmitError(err?.message || 'Failed to submit answer. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Expired / closed state
  if (isExpired) {
    return (
      <View
        style={[
          styles.compactCard,
          {
            backgroundColor: palette.cardBg,
            borderColor: palette.cardBorder,
            opacity: 0.78,
          },
        ]}
      >
        <View style={styles.answeredHeaderRow}>
          <HelpCircle size={13.5} color={palette.accentText} strokeWidth={2.2} />
          <Text style={[styles.answeredHeaderText, { color: palette.accentText }]}>
            Clarification Closed
          </Text>
        </View>

        <Text
          style={[styles.answeredQuestionText, { color: palette.questionSubtle }]}
        >
          {question.question}
        </Text>

        <View
          style={[
            styles.answeredBox,
            {
              backgroundColor: palette.optionBg,
              borderColor: palette.optionBorder,
            },
          ]}
        >
          <Text
            style={[
              styles.answeredValueText,
              { color: palette.questionSubtle, fontWeight: '500' },
            ]}
          >
            No response recorded before session ended
          </Text>
        </View>
      </View>
    );
  }

  // Answered state — crisp, compact summary pill
  if (isAnswered) {
    return (
      <View
        style={[
          styles.compactCard,
          {
            backgroundColor: palette.cardBg,
            borderColor: palette.cardBorder,
          },
        ]}
      >
        <View style={styles.answeredHeaderRow}>
          <View
            style={[
              styles.answeredCheckCircle,
              { backgroundColor: 'rgba(16, 185, 129, 0.14)' },
            ]}
          >
            <Check size={11.5} color={palette.successText} strokeWidth={2.8} />
          </View>
          <Text style={[styles.answeredHeaderText, { color: palette.accentText }]}>
            Clarification Answered
          </Text>
        </View>

        <Text
          style={[styles.answeredQuestionText, { color: palette.questionSubtle }]}
        >
          {question.question}
        </Text>

        <View
          style={[
            styles.answeredBox,
            {
              backgroundColor: palette.answeredChipBg,
              borderColor: palette.answeredChipBorder,
            },
          ]}
        >
          <Text
            style={[
              styles.answeredValueText,
              { color: palette.answeredChipText },
            ]}
          >
            {resolvedAnswer || 'Submitted'}
          </Text>
        </View>
      </View>
    );
  }

  const canSubmit =
    !isOffline &&
    !isSubmitting &&
    selectedIndex !== null &&
    (selectedIndex !== 'custom' || customText.trim().length > 0);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.cardBg,
          borderColor: palette.cardBorder,
        },
      ]}
    >
      {/* Header Row */}
      <View
        style={[
          styles.askingHeaderRow,
          { borderBottomColor: palette.divider },
        ]}
      >
        <View
          style={[
            styles.askingBadge,
            {
              backgroundColor: palette.headerBadgeBg,
              borderColor: palette.headerBadgeBorder,
            },
          ]}
        >
          <HelpCircle size={12.5} color={palette.accentText} strokeWidth={2.2} />
          <Text
            style={[
              styles.askingBadgeText,
              {
                color: palette.accentText,
                fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
              },
            ]}
          >
            Design Decision
          </Text>
        </View>

        <Text style={[styles.hintCountText, { color: palette.mutedLabel }]}>
          Select one
        </Text>
      </View>

      {/* Question Prompt */}
      <Text style={[styles.questionText, { color: palette.questionTitle }]}>
        {question.question}
      </Text>

      {/* Options */}
      <View style={styles.optionsWrap}>
        {options.map((opt, idx) => {
          const isSelected = selectedIndex === idx;
          const isRecommended = question.recommended === idx;

          return (
            <Pressable
              key={idx}
              onPress={() => handleSelectOption(idx)}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.optionBtn,
                {
                  backgroundColor: isSelected
                    ? palette.optionSelectedBg
                    : isRecommended
                      ? palette.optionRecommendedBg
                      : palette.optionBg,
                  borderColor: isSelected
                    ? palette.optionSelectedBorder
                    : isRecommended
                      ? palette.optionRecommendedBorder
                      : palette.optionBorder,
                },
                pressed && !isSubmitting && { opacity: 0.82 },
              ]}
            >
              <View style={styles.optionLeft}>
                <View
                  style={[
                    styles.radioOuter,
                    {
                      borderColor: isSelected
                        ? palette.optionSelectedBorder
                        : palette.radioBorder,
                      backgroundColor: isSelected
                        ? palette.optionSelectedBorder
                        : 'transparent',
                    },
                  ]}
                >
                  {isSelected && <View style={styles.radioDot} />}
                </View>

                <View style={styles.optionTextCol}>
                  <Text
                    style={[
                      styles.optionText,
                      {
                        color: isSelected
                          ? palette.optionSelectedText
                          : palette.optionText,
                        fontWeight: isSelected ? '600' : '500',
                      },
                    ]}
                  >
                    {opt}
                  </Text>

                  {isRecommended && (
                    <View
                      style={[
                        styles.recBadge,
                        {
                          backgroundColor: palette.recBadgeBg,
                          borderColor: palette.recBadgeBorder,
                        },
                      ]}
                    >
                      <Star
                        size={9.5}
                        color={palette.recBadgeText}
                        fill={palette.recBadgeText}
                      />
                      <Text
                        style={[
                          styles.recBadgeText,
                          {
                            color: palette.recBadgeText,
                            fontFamily:
                              Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                          },
                        ]}
                      >
                        Recommended
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </Pressable>
          );
        })}

        {/* Custom Answer Option ("Other") */}
        <Pressable
          onPress={handleSelectCustom}
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.customCard,
            {
              backgroundColor:
                selectedIndex === 'custom'
                  ? palette.optionSelectedBg
                  : palette.optionBg,
              borderColor:
                selectedIndex === 'custom'
                  ? palette.optionSelectedBorder
                  : palette.optionBorder,
            },
            pressed && !isSubmitting && selectedIndex !== 'custom' && { opacity: 0.82 },
          ]}
        >
          <View style={styles.customHeaderRow}>
            <View
              style={[
                styles.radioOuter,
                {
                  borderColor:
                    selectedIndex === 'custom'
                      ? palette.optionSelectedBorder
                      : palette.radioBorder,
                  backgroundColor:
                    selectedIndex === 'custom'
                      ? palette.optionSelectedBorder
                      : 'transparent',
                },
              ]}
            >
              {selectedIndex === 'custom' && <View style={styles.radioDot} />}
            </View>
            <PenLine
              size={13.5}
              color={
                selectedIndex === 'custom'
                  ? palette.accentText
                  : palette.mutedLabel
              }
              strokeWidth={2}
            />
            <Text
              style={[
                styles.optionText,
                {
                  color:
                    selectedIndex === 'custom'
                      ? palette.optionSelectedText
                      : palette.optionText,
                  fontWeight: selectedIndex === 'custom' ? '600' : '500',
                },
              ]}
            >
              Other (Custom Answer)
            </Text>
          </View>

          {selectedIndex === 'custom' && (
            <View
              style={[
                styles.customInputBox,
                {
                  backgroundColor: palette.inputBg,
                  borderColor: isCustomFocused
                    ? palette.inputFocusBorder
                    : palette.inputBorder,
                },
              ]}
            >
              <TextInput
                ref={customInputRef}
                value={customText}
                onChangeText={(val) => {
                  setCustomText(val);
                  if (submitError) setSubmitError(null);
                }}
                onFocus={() => {
                  setIsCustomFocused(true);
                  onCustomFocus?.();
                }}
                onBlur={() => setIsCustomFocused(false)}
                editable={!isSubmitting}
                multiline
                maxLength={500}
                textAlignVertical="top"
                placeholder="Describe your preferred style, layout, or feature..."
                placeholderTextColor={palette.inputPlaceholder}
                style={[styles.customInput, { color: palette.inputText }]}
              />

              {customText.length > 0 && !isSubmitting && (
                <View style={styles.customInputFooter}>
                  <Text
                    style={[
                      styles.charCountText,
                      {
                        color:
                          customText.length > 420
                            ? '#F59E0B'
                            : palette.mutedLabel,
                      },
                    ]}
                  >
                    {customText.length}/500
                  </Text>
                  <Pressable
                    onPress={() => setCustomText('')}
                    hitSlop={8}
                    style={[
                      styles.clearInputBtn,
                      { backgroundColor: palette.clearBtnBg },
                    ]}
                  >
                    <X size={11.5} color={palette.mutedLabel} strokeWidth={2.2} />
                    <Text
                      style={[styles.clearInputText, { color: palette.mutedLabel }]}
                    >
                      Clear
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          )}
        </Pressable>
      </View>

      {submitError ? (
        <Text style={[styles.submitErrorText, { color: '#F87171' }]}>
          {submitError}
        </Text>
      ) : null}

      {/* Full-Width Primary Submit CTA */}
      <Pressable
        onPress={handleSubmit}
        disabled={!canSubmit}
        style={({ pressed }) => [
          styles.submitBtn,
          {
            backgroundColor: palette.submitBg,
            opacity: canSubmit ? (pressed ? 0.88 : 1) : 0.42,
          },
        ]}
      >
        {isSubmitting ? (
          <>
            <ActivityIndicator size="small" color={palette.submitText} />
            <Text style={[styles.submitText, { color: palette.submitText }]}>
              Submitting...
            </Text>
          </>
        ) : isOffline ? (
          <Text style={[styles.submitText, { color: palette.submitText }]}>
            Offline · Connect to answer
          </Text>
        ) : (
          <>
            <Text style={[styles.submitText, { color: palette.submitText }]}>
              Submit Choice
            </Text>
            <ArrowRight
              size={14}
              color={palette.submitText}
              strokeWidth={2.4}
            />
          </>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    borderRadius: Radius.lg + 2,
    borderWidth: 1,
    marginVertical: 6,
    width: '100%',
    gap: 12,
  },
  compactCard: {
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginVertical: 6,
    width: '100%',
    gap: 9,
  },
  answeredHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  answeredCheckCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answeredHeaderText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  answeredQuestionText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  answeredBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9.5,
  },
  answeredValueText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18.5,
  },
  askingHeaderRow: {
    paddingBottom: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  askingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  askingBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  hintCountText: {
    fontSize: 11,
    fontWeight: '500',
  },
  questionText: {
    fontSize: 14.5,
    fontWeight: '600',
    lineHeight: 20.5,
  },
  optionsWrap: {
    gap: 8,
  },
  optionBtn: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: Radius.md + 2,
    borderWidth: 1,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
    backgroundColor: '#FFFFFF',
  },
  optionTextCol: {
    flex: 1,
    gap: 6,
  },
  optionText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  recBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 7.5,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  recBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  customCard: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: Radius.md + 2,
    borderWidth: 1,
    gap: 10,
  },
  customHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  customInputBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 6,
  },
  customInput: {
    fontSize: 13.5,
    lineHeight: 19.5,
    minHeight: 48,
    maxHeight: 112,
    padding: 0,
  },
  customInputFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  charCountText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  clearInputBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: Radius.full,
  },
  clearInputText: {
    fontSize: 11,
    fontWeight: '500',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 11.5,
    borderRadius: Radius.md + 2,
  },
  submitText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  submitErrorText: {
    fontSize: 12,
    lineHeight: 16,
  },
});
