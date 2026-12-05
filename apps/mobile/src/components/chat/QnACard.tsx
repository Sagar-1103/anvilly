import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  TextInput,
  Platform,
} from 'react-native';
import { HelpCircle, Check, Star, ArrowRight } from 'lucide-react-native';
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

  const [selectedIndex, setSelectedIndex] = useState<number | 'custom' | null>(
    typeof question.recommended === 'number' && options[question.recommended]
      ? question.recommended
      : null
  );
  const [customText, setCustomText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedIndex(
      typeof question.recommended === 'number' && options[question.recommended]
        ? question.recommended
        : null
    );
    setCustomText('');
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

  const palette = isDark
    ? {
        cardBg: '#242429',
        cardBorder: 'rgba(88, 86, 214, 0.38)',
        headerBadgeBg: 'rgba(88, 28, 135, 0.52)',
        headerBadgeBorder: 'rgba(168, 85, 247, 0.35)',
        accentText: '#D8B4FE',
        questionTitle: '#FFFFFF',
        questionSubtle: '#A1A1AA',
        divider: 'rgba(255, 255, 255, 0.08)',
        optionBg: '#232328',
        optionBorder: 'rgba(255, 255, 255, 0.10)',
        optionRecommendedBg: '#28282E',
        optionRecommendedBorder: 'rgba(168, 85, 247, 0.42)',
        optionSelectedBg: '#391E66',
        optionSelectedBorder: '#6366F1',
        optionText: '#D4D4D8',
        optionSelectedText: '#F3E8FF',
        recBadgeBg: 'rgba(88, 28, 135, 0.65)',
        recBadgeBorder: 'rgba(168, 85, 247, 0.42)',
        recBadgeText: '#E9D5FF',
        inputBg: '#18181B',
        inputBorder: 'rgba(255, 255, 255, 0.15)',
        inputText: '#FFFFFF',
        inputPlaceholder: '#71717A',
        radioBorder: '#71717A',
        submitBg: '#5856D6',
        submitText: '#FFFFFF',
      }
    : {
        cardBg: '#F5F3FF',
        cardBorder: 'rgba(99, 102, 241, 0.32)',
        headerBadgeBg: '#EDE9FE',
        headerBadgeBorder: 'rgba(124, 58, 237, 0.28)',
        accentText: '#6D28D9',
        questionTitle: '#1E1B4B',
        questionSubtle: '#4C1D95',
        divider: 'rgba(99, 102, 241, 0.15)',
        optionBg: '#FFFFFF',
        optionBorder: 'rgba(99, 102, 241, 0.18)',
        optionRecommendedBg: '#FAF5FF',
        optionRecommendedBorder: 'rgba(139, 92, 246, 0.42)',
        optionSelectedBg: '#EDE9FE',
        optionSelectedBorder: '#6366F1',
        optionText: '#312E81',
        optionSelectedText: '#2E1065',
        recBadgeBg: '#EDE9FE',
        recBadgeBorder: 'rgba(139, 92, 246, 0.35)',
        recBadgeText: '#5B21B6',
        inputBg: '#FFFFFF',
        inputBorder: 'rgba(99, 102, 241, 0.3)',
        inputText: '#1E1B4B',
        inputPlaceholder: '#6B7280',
        radioBorder: '#9CA3AF',
        submitBg: '#5856D6',
        submitText: '#FFFFFF',
      };

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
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

  // Expired / closed state (e.g. timed out or aborted before answering)
  if (isExpired) {
    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.cardBg,
            borderColor: palette.cardBorder,
            opacity: 0.78,
          },
        ]}
      >
        <View style={styles.answeredHeaderRow}>
          <HelpCircle size={14} color={palette.accentText} strokeWidth={2.2} />
          <Text style={[styles.answeredHeaderText, { color: palette.accentText }]}>
            Clarification Closed
          </Text>
        </View>

        <Text style={[styles.answeredQuestionText, { color: palette.questionSubtle }]}>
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

  // Answered state — matches Web's Clarification Answered card
  if (isAnswered) {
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
        <View style={styles.answeredHeaderRow}>
          <Check size={14} color={palette.accentText} strokeWidth={2.5} />
          <Text style={[styles.answeredHeaderText, { color: palette.accentText }]}>
            Clarification Answered
          </Text>
        </View>

        <Text style={[styles.answeredQuestionText, { color: palette.questionSubtle }]}>
          {question.question}
        </Text>

        <View
          style={[
            styles.answeredBox,
            {
              backgroundColor: palette.optionSelectedBg,
              borderColor: palette.optionSelectedBorder,
            },
          ]}
        >
          <Text
            style={[
              styles.answeredValueText,
              { color: palette.optionSelectedText },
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
      {/* Header Badge */}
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
          <HelpCircle size={13} color={palette.accentText} strokeWidth={2.2} />
          <Text
            style={[
              styles.askingBadgeText,
              {
                color: palette.accentText,
                fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
              },
            ]}
          >
            Design Decision Needed
          </Text>
        </View>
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
              onPress={() => {
                if (isSubmitting) return;
                triggerHaptic();
                setSelectedIndex(idx);
              }}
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
                pressed && !isSubmitting && { opacity: 0.8 },
              ]}
            >
              <View style={styles.optionLeft}>
                <View
                  style={[
                    styles.radioOuter,
                    {
                      borderColor: isSelected
                        ? palette.accentText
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

        {/* Custom Answer Option */}
        <Pressable
          onPress={() => {
            if (isSubmitting) return;
            triggerHaptic();
            setSelectedIndex('custom');
          }}
          disabled={isSubmitting}
          style={[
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
          ]}
        >
          <View style={styles.optionLeft}>
            <View
              style={[
                styles.radioOuter,
                {
                  borderColor:
                    selectedIndex === 'custom'
                      ? palette.accentText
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
            <Text
              style={[
                styles.optionText,
                {
                  color:
                    selectedIndex === 'custom'
                      ? palette.optionSelectedText
                      : palette.optionText,
                  fontWeight: '500',
                },
              ]}
            >
              Other (Custom Answer)
            </Text>
          </View>

          {selectedIndex === 'custom' && (
            <TextInput
              value={customText}
              onChangeText={setCustomText}
              onFocus={() => onCustomFocus?.()}
              editable={!isSubmitting}
              placeholder="Type your preferred design or requirement..."
              placeholderTextColor={palette.inputPlaceholder}
              style={[
                styles.customInput,
                {
                  backgroundColor: palette.inputBg,
                  borderColor: palette.inputBorder,
                  color: palette.inputText,
                },
              ]}
            />
          )}
        </Pressable>
      </View>

      {submitError ? (
        <Text style={[styles.submitErrorText, { color: '#F87171' }]}>
          {submitError}
        </Text>
      ) : null}

      {/* Submit Choice CTA */}
      <View style={styles.submitRow}>
        <Pressable
          onPress={handleSubmit}
          disabled={!canSubmit}
          style={({ pressed }) => [
            styles.submitBtn,
            {
              backgroundColor: palette.submitBg,
              opacity: canSubmit ? (pressed ? 0.85 : 1) : 0.45,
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
                size={13}
                color={palette.submitText}
                strokeWidth={2.5}
              />
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginVertical: 6,
    width: '100%',
    gap: 10,
  },
  answeredHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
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
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  answeredValueText: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 19,
  },
  askingHeaderRow: {
    paddingBottom: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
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
  questionText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  optionsWrap: {
    gap: 8,
  },
  optionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  radioOuter: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  optionTextCol: {
    flex: 1,
    gap: 6,
  },
  optionText: {
    fontSize: 13,
    lineHeight: 18,
  },
  recBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  recBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  customCard: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 10,
  },
  customInput: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 12.5,
    marginLeft: 27,
  },
  submitRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: 2,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  submitText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  submitErrorText: {
    fontSize: 12,
    lineHeight: 16,
  },
});
