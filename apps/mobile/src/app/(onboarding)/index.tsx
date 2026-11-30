import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  Pressable,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight } from 'lucide-react-native';
import { useAuthStore } from '../../stores/auth-store';
import {
  Colors,
  HeaderHorizonGradient,
  HeaderHorizonLocations,
  Spacing,
  Radius,
} from '../../constants/theme';
import {
  WelcomeSlideContent,
  EditorSlideContent,
  SandboxSlideContent,
} from '../../components/onboarding/OnboardingSlides';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SlideData {
  id: string;
  type: 'welcome' | 'editor' | 'sandbox';
}

const SLIDES: SlideData[] = [
  { id: '1', type: 'welcome' },
  { id: '2', type: 'editor' },
  { id: '3', type: 'sandbox' },
];

export default function OnboardingScreen() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const { completeOnboarding } = useAuthStore();

  const finishOnboarding = async () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
    }
    await completeOnboarding();
  };

  const handleNext = async () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
    }

    if (currentIndex < SLIDES.length - 1) {
      const nextIndex = currentIndex + 1;
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setCurrentIndex(nextIndex);
    } else {
      await finishOnboarding();
    }
  };

  const isLast = currentIndex === SLIDES.length - 1;
  const ctaLabel =
    currentIndex === 0 ? 'Explore' : isLast ? 'Get Started' : 'Continue';

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Smooth Horizon Gradient Backdrop */}
      <LinearGradient
        colors={HeaderHorizonGradient}
        locations={HeaderHorizonLocations}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Fixed Top Bar */}
        <View style={styles.topSkipRow}>
          {!isLast ? (
            <Pressable
              onPress={finishOnboarding}
              hitSlop={12}
              style={({ pressed }) => [
                styles.skipPill,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text style={styles.skipLight}>Skip</Text>
            </Pressable>
          ) : (
            <View style={{ height: 30 }} />
          )}
        </View>

        {/* Carousel Slide Content */}
        <FlatList
          ref={flatListRef}
          data={SLIDES}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const newIndex = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
            setCurrentIndex(newIndex);
          }}
          renderItem={({ item }) => (
            <View style={styles.slide}>
              {item.type === 'welcome' && <WelcomeSlideContent />}
              {item.type === 'editor' && <EditorSlideContent />}
              {item.type === 'sandbox' && <SandboxSlideContent />}
            </View>
          )}
        />

        {/* Fixed Bottom Carousel Controls */}
        <View style={styles.bottomActionWrap}>
          <View style={styles.dotsRow}>
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={i === currentIndex ? styles.dotActive : styles.dotInactive}
              />
            ))}
          </View>

          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              isLast ? styles.primaryActionButton : styles.darkActionButton,
              pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
            ]}
          >
            <Text style={isLast ? styles.primaryActionText : styles.darkActionText}>
              {ctaLabel}
            </Text>
            <ArrowRight
              size={16}
              color={isLast ? '#111114' : '#F4F4F5'}
              strokeWidth={2.2}
            />
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: Spacing.lg,
  },
  topSkipRow: {
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  skipPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  skipLight: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  slide: {
    width: SCREEN_WIDTH,
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  bottomActionWrap: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dotActive: {
    width: 20,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#F4F4F5',
  },
  dotInactive: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#3F3F46',
  },
  darkActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#242429',
    borderWidth: 1,
    borderColor: '#32323A',
    borderRadius: Radius.md,
    paddingVertical: 15,
  },
  darkActionText: {
    fontSize: 15.5,
    fontWeight: '600',
    color: '#F4F4F5',
  },
  primaryActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F4F4F5',
    borderRadius: Radius.md,
    paddingVertical: 15,
  },
  primaryActionText: {
    fontSize: 15.5,
    fontWeight: '600',
    color: '#111114',
  },
});
