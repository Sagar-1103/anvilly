import React, { useEffect, useRef } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

interface AnimatedSplashOverlayProps {
  onFinished: () => void;
}

export function AnimatedSplashOverlay({
  onFinished,
}: AnimatedSplashOverlayProps) {
  const containerOpacity = useSharedValue(1);
  const logoScale = useSharedValue(0.95);
  const logoOpacity = useSharedValue(0.9);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    logoScale.value = withSpring(1, { damping: 16, stiffness: 180 });
    logoOpacity.value = withTiming(1, { duration: 160 });

    const exitTimer = setTimeout(() => {
      containerOpacity.value = withTiming(0, {
        duration: 220,
        easing: Easing.out(Easing.cubic),
      });
      logoScale.value = withTiming(1.05, {
        duration: 220,
        easing: Easing.out(Easing.cubic),
      });
    }, 180);

    const unmountTimer = setTimeout(() => {
      onFinishedRef.current();
    }, 420);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(unmountTimer);
    };
  }, [containerOpacity, logoOpacity, logoScale]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.overlay, containerStyle]}
    >
      <Animated.View style={logoStyle}>
        <Image
          source={require('../../../assets/images/splash-icon.png')}
          style={styles.logo}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#111114',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
  },
  logo: {
    width: 110,
    height: 110,
    resizeMode: 'contain',
  },
});
