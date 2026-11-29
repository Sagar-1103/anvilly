import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Smartphone, Tablet, Monitor } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../hooks/use-theme';
import { Radius } from '../../constants/theme';
import type { DeviceViewport } from '../../types/files';

interface DeviceSwitcherProps {
  current: DeviceViewport;
  onChange: (viewport: DeviceViewport) => void;
}

export function DeviceSwitcher({ current, onChange }: DeviceSwitcherProps) {
  const { colors, isDark } = useTheme();

  const handleSelect = (v: DeviceViewport) => {
    try {
      Haptics.selectionAsync();
    } catch {}
    onChange(v);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
      ]}
    >
      <Pressable
        onPress={() => handleSelect('mobile')}
        style={[
          styles.btn,
          current === 'mobile' && {
            backgroundColor: colors.surface,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: isDark ? 0.35 : 0.08,
            shadowRadius: 2,
            elevation: 1,
          },
        ]}
      >
        <Smartphone
          size={14}
          color={current === 'mobile' ? colors.text : colors.textMuted}
          strokeWidth={1.8}
        />
      </Pressable>

      <Pressable
        onPress={() => handleSelect('tablet')}
        style={[
          styles.btn,
          current === 'tablet' && {
            backgroundColor: colors.surface,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: isDark ? 0.35 : 0.08,
            shadowRadius: 2,
            elevation: 1,
          },
        ]}
      >
        <Tablet
          size={14}
          color={current === 'tablet' ? colors.text : colors.textMuted}
          strokeWidth={1.8}
        />
      </Pressable>

      <Pressable
        onPress={() => handleSelect('desktop')}
        style={[
          styles.btn,
          current === 'desktop' && {
            backgroundColor: colors.surface,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: isDark ? 0.35 : 0.08,
            shadowRadius: 2,
            elevation: 1,
          },
        ]}
      >
        <Monitor
          size={14}
          color={current === 'desktop' ? colors.text : colors.textMuted}
          strokeWidth={1.8}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.sm + 2,
    borderWidth: 1,
    padding: 2,
  },
  btn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
