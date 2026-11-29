import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { HelpCircle, Check, Star } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { QnAQuestion } from '../../types/chat';

interface QnACardProps {
  question: QnAQuestion;
  onAnswer: (answer: string) => Promise<void>;
}

export function QnACard({ question, onAnswer }: QnACardProps) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<string | null>(
    question.selectedAnswer || null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelect = async (opt: string) => {
    if (selected || isSubmitting) return;

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}

    setSelected(opt);
    setIsSubmitting(true);
    try {
      await onAnswer(opt);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <HelpCircle size={15} color={colors.primary} strokeWidth={2} />
        </View>
        <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>
          Clarification Requested
        </Text>
      </View>

      <Text style={[styles.questionText, { color: colors.text }]}>
        {question.question}
      </Text>

      {/* Options */}
      <View style={styles.optionsWrap}>
        {question.options.map((opt, idx) => {
          const isChosen = selected === opt;
          const isRecommended = question.recommended === idx;
          const isDisabled = !!selected || isSubmitting;

          return (
            <Pressable
              key={idx}
              onPress={() => handleSelect(opt)}
              disabled={isDisabled}
              style={({ pressed }) => [
                styles.optionBtn,
                {
                  backgroundColor: isChosen
                    ? colors.surfaceElevated
                    : colors.background,
                  borderColor: isChosen
                    ? colors.primary
                    : isRecommended
                    ? colors.border
                    : colors.border,
                },
                pressed && !isDisabled && { opacity: 0.7 },
              ]}
            >
              <View style={styles.optionContent}>
                {isRecommended && !isChosen && (
                  <View style={styles.recommendedBadge}>
                    <Star size={10} color={colors.primary} strokeWidth={2.4} />
                    <Text
                      style={[
                        styles.recommendedText,
                        { color: colors.primary },
                      ]}
                    >
                      Recommended
                    </Text>
                  </View>
                )}
                <Text
                  style={[
                    styles.optionText,
                    {
                      color: isChosen ? colors.text : colors.textSecondary,
                      fontWeight: isChosen ? '600' : '400',
                    },
                  ]}
                >
                  {opt}
                </Text>
              </View>

              {isChosen && (
                <View
                  style={[
                    styles.selectedIndicator,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  {isSubmitting ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primaryText}
                    />
                  ) : (
                    <Check
                      size={12}
                      color={colors.primaryText}
                      strokeWidth={2.4}
                    />
                  )}
                </View>
              )}
            </Pressable>
          );
        })}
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
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  iconBox: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 11.5,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  questionText: {
    fontSize: 14.5,
    fontWeight: '600',
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  optionsWrap: {
    gap: 8,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  optionContent: {
    flex: 1,
    paddingRight: 8,
  },
  recommendedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  recommendedText: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  optionText: {
    fontSize: 13.5,
    lineHeight: 18,
  },
  selectedIndicator: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
