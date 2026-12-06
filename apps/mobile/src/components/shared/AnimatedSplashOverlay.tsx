import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import {
  Colors,
  HeaderHorizonGradient,
  HeaderHorizonLocations,
  Radius,
  Spacing,
} from '../../constants/theme';

// Smooth cubic/quintic deceleration matching anti-slop motion laws
const EASE_SMOOTH = Easing.bezier(0.22, 1, 0.36, 1);
const MIN_DISPLAY_MS = 1180;
const EXIT_DURATION_MS = 380;

const BADGE_SIZE = 80;
const INNER_RING_SIZE = 128;
const OUTER_RING_SIZE = 176;
const TRACK_WIDTH = 64;
const PILL_WIDTH = 22;

interface AnimatedSplashOverlayProps {
  isReady: boolean;
  onFinished: () => void;
  onReadyToHideNative?: () => void;
}

export function AnimatedSplashOverlay({
  isReady,
  onFinished,
  onReadyToHideNative,
}: AnimatedSplashOverlayProps) {
  const [sequenceStarted, setSequenceStarted] = useState(false);
  const [minBeatDone, setMinBeatDone] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const hasTriggeredStartRef = useRef(false);
  const hasStartedExitRef = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const onReadyToHideNativeRef = useRef(onReadyToHideNative);
  onReadyToHideNativeRef.current = onReadyToHideNative;

  // Frame 0 matches the native Android/iOS splash screen 1:1 (centered white mark on #111114)
  const overlayOpacity = useSharedValue(1);
  const horizonOpacity = useSharedValue(0);

  const badgeOpacity = useSharedValue(0);
  const badgeScale = useSharedValue(0.88);
  const markScale = useSharedValue(1);

  const innerRingOpacity = useSharedValue(0);
  const innerRingScale = useSharedValue(0.82);
  const outerRingOpacity = useSharedValue(0);
  const outerRingScale = useSharedValue(0.76);

  const wordmarkOpacity = useSharedValue(0);
  const wordmarkTranslateY = useSharedValue(10);

  const trackOpacity = useSharedValue(0);
  const pillTranslateX = useSharedValue(-PILL_WIDTH);

  const startSequence = useCallback(() => {
    if (hasTriggeredStartRef.current) return;
    hasTriggeredStartRef.current = true;

    // Wait one animation frame so the painted mark is committed before hiding native splash
    requestAnimationFrame(() => {
      onReadyToHideNativeRef.current?.();
      setSequenceStarted(true);
    });
  }, []);

  // Safety guard if onLoad is missed on any platform
  useEffect(() => {
    const fallback = setTimeout(startSequence, 350);
    return () => clearTimeout(fallback);
  }, [startSequence]);

  useEffect(() => {
    if (!sequenceStarted) return;

    let active = true;
    let beatTimer: ReturnType<typeof setTimeout> | undefined;

    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((prefersReduced) => {
        if (!active) return;
        setReduceMotion(prefersReduced);

        if (prefersReduced) {
          horizonOpacity.value = 0.2;
          badgeOpacity.value = 1;
          badgeScale.value = 1;
          markScale.value = 0.94;
          innerRingOpacity.value = 0.7;
          innerRingScale.value = 1;
          outerRingOpacity.value = 0.5;
          outerRingScale.value = 1;
          wordmarkOpacity.value = 1;
          wordmarkTranslateY.value = 0;

          beatTimer = setTimeout(() => {
            if (active) setMinBeatDone(true);
          }, 360);
          return;
        }

        // Phase 1: Horizon wash + architectural monochrome rings + squircle badge lock-in
        horizonOpacity.value = withTiming(0.22, {
          duration: 620,
          easing: EASE_SMOOTH,
        });

        badgeOpacity.value = withTiming(1, {
          duration: 460,
          easing: EASE_SMOOTH,
        });
        badgeScale.value = withTiming(1, {
          duration: 520,
          easing: EASE_SMOOTH,
        });
        markScale.value = withTiming(0.94, {
          duration: 520,
          easing: EASE_SMOOTH,
        });

        innerRingOpacity.value = withDelay(
          70,
          withTiming(1, { duration: 480, easing: EASE_SMOOTH })
        );
        innerRingScale.value = withDelay(
          70,
          withTiming(1, { duration: 580, easing: EASE_SMOOTH })
        );

        outerRingOpacity.value = withDelay(
          140,
          withTiming(1, { duration: 520, easing: EASE_SMOOTH })
        );
        outerRingScale.value = withDelay(
          140,
          withTiming(1, { duration: 640, easing: EASE_SMOOTH })
        );

        // Phase 2: Editorial wordmark + subtle precision hairline sweep
        wordmarkOpacity.value = withDelay(
          240,
          withTiming(1, { duration: 440, easing: EASE_SMOOTH })
        );
        wordmarkTranslateY.value = withDelay(
          240,
          withTiming(0, { duration: 480, easing: EASE_SMOOTH })
        );

        trackOpacity.value = withDelay(
          340,
          withTiming(1, { duration: 280, easing: EASE_SMOOTH })
        );
        pillTranslateX.value = withDelay(
          360,
          withTiming(TRACK_WIDTH + 4, {
            duration: 680,
            easing: EASE_SMOOTH,
          })
        );

        beatTimer = setTimeout(() => {
          if (active) setMinBeatDone(true);
        }, MIN_DISPLAY_MS);
      });

    return () => {
      active = false;
      if (beatTimer) clearTimeout(beatTimer);
    };
  }, [
    badgeOpacity,
    badgeScale,
    horizonOpacity,
    innerRingOpacity,
    innerRingScale,
    markScale,
    outerRingOpacity,
    outerRingScale,
    pillTranslateX,
    sequenceStarted,
    trackOpacity,
    wordmarkOpacity,
    wordmarkTranslateY,
  ]);

  // Phase 3: Clean cohesive exit once both entrance choreography & hydration complete
  useEffect(() => {
    if (!sequenceStarted || !isReady || !minBeatDone || hasStartedExitRef.current) {
      return;
    }
    hasStartedExitRef.current = true;

    const exitDuration = reduceMotion ? 220 : EXIT_DURATION_MS;

    if (!reduceMotion) {
      horizonOpacity.value = withTiming(0, {
        duration: 280,
        easing: EASE_SMOOTH,
      });
      innerRingOpacity.value = withTiming(0, {
        duration: 260,
        easing: EASE_SMOOTH,
      });
      innerRingScale.value = withTiming(1.05, {
        duration: 300,
        easing: EASE_SMOOTH,
      });
      outerRingOpacity.value = withTiming(0, {
        duration: 240,
        easing: EASE_SMOOTH,
      });
      outerRingScale.value = withTiming(1.08, {
        duration: 320,
        easing: EASE_SMOOTH,
      });

      badgeScale.value = withTiming(0.96, {
        duration: 320,
        easing: EASE_SMOOTH,
      });
      markScale.value = withTiming(0.9, {
        duration: 320,
        easing: EASE_SMOOTH,
      });
      wordmarkOpacity.value = withTiming(0, {
        duration: 240,
        easing: EASE_SMOOTH,
      });
      wordmarkTranslateY.value = withTiming(-4, {
        duration: 260,
        easing: EASE_SMOOTH,
      });
      trackOpacity.value = withTiming(0, {
        duration: 180,
        easing: EASE_SMOOTH,
      });
    }

    overlayOpacity.value = withTiming(0, {
      duration: exitDuration,
      easing: EASE_SMOOTH,
    });

    const unmountTimer = setTimeout(() => {
      onFinishedRef.current();
    }, exitDuration + 30);

    return () => {
      clearTimeout(unmountTimer);
    };
  }, [
    badgeScale,
    horizonOpacity,
    innerRingOpacity,
    innerRingScale,
    isReady,
    markScale,
    minBeatDone,
    outerRingOpacity,
    outerRingScale,
    overlayOpacity,
    reduceMotion,
    sequenceStarted,
    trackOpacity,
    wordmarkOpacity,
    wordmarkTranslateY,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const horizonStyle = useAnimatedStyle(() => ({
    opacity: horizonOpacity.value,
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
    transform: [{ scale: badgeScale.value }],
  }));

  const markStyle = useAnimatedStyle(() => ({
    transform: [{ scale: markScale.value }],
  }));

  const innerRingStyle = useAnimatedStyle(() => ({
    opacity: innerRingOpacity.value,
    transform: [{ scale: innerRingScale.value }],
  }));

  const outerRingStyle = useAnimatedStyle(() => ({
    opacity: outerRingOpacity.value,
    transform: [{ scale: outerRingScale.value }],
  }));

  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmarkOpacity.value,
    transform: [{ translateY: wordmarkTranslateY.value }],
  }));

  const trackStyle = useAnimatedStyle(() => ({
    opacity: trackOpacity.value,
  }));

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillTranslateX.value }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.overlay, overlayStyle]}>
      {/* Whisper-subtle Horizon atmosphere tying into Onboarding & Auth */}
      <Animated.View style={[styles.horizonTop, horizonStyle]}>
        <LinearGradient
          colors={[...HeaderHorizonGradient]}
          locations={[...HeaderHorizonLocations]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Center anchor stays locked at exact native splash coordinates (50%, 50%) */}
      <View style={styles.centerAnchor}>
        <Animated.View style={[styles.outerRing, outerRingStyle]} />
        <Animated.View style={[styles.innerRing, innerRingStyle]} />

        <View style={styles.badgeSlot}>
          <Animated.View style={[styles.badgeSurface, badgeStyle]} />
          <Animated.Image
            source={require('../../../assets/images/anvilly-mark.png')}
            onLoad={startSequence}
            onError={startSequence}
            style={[styles.markImage, markStyle]}
          />
        </View>

        <View style={styles.captionAnchor}>
          <Animated.Text style={[styles.wordmark, wordmarkStyle]}>
            Anvilly
          </Animated.Text>

          <Animated.View style={[styles.progressTrack, trackStyle]}>
            <Animated.View style={[styles.progressPill, pillStyle]} />
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.dark.background,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
  },
  horizonTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 260,
  },
  centerAnchor: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
    width: OUTER_RING_SIZE,
    height: OUTER_RING_SIZE,
    borderRadius: OUTER_RING_SIZE / 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.055)',
  },
  innerRing: {
    position: 'absolute',
    width: INNER_RING_SIZE,
    height: INNER_RING_SIZE,
    borderRadius: INNER_RING_SIZE / 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(17, 17, 20, 0.24)',
  },
  badgeSlot: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSurface: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radius.xl,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.42,
    shadowRadius: 20,
    elevation: 9,
  },
  markImage: {
    width: 48,
    height: 52,
    resizeMode: 'contain',
  },
  captionAnchor: {
    position: 'absolute',
    top: (BADGE_SIZE + OUTER_RING_SIZE) / 2 + Spacing.md,
    width: 220,
    alignItems: 'center',
  },
  wordmark: {
    fontSize: 27,
    fontWeight: '700',
    color: Colors.dark.text,
    letterSpacing: -0.7,
    marginBottom: Spacing.sm + 4,
  },
  progressTrack: {
    width: TRACK_WIDTH,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    overflow: 'hidden',
  },
  progressPill: {
    width: PILL_WIDTH,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(244, 244, 245, 0.85)',
  },
});
