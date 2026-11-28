import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
} from 'react-native';
import { AlertTriangle, Info, CheckCircle } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';

export interface AppAlertButton {
  label: string;
  onPress: () => void;
  variant?: 'default' | 'destructive' | 'cancel';
}

export interface AppAlertConfig {
  kind?: 'confirm' | 'info' | 'error';
  title: string;
  message: string;
  buttons: AppAlertButton[];
}

interface AppAlertProps {
  config: AppAlertConfig | null;
  onDismiss: () => void;
}

export function AppAlert({ config, onDismiss }: AppAlertProps) {
  const { colors, isDark } = useTheme();

  if (!config) return null;

  const { kind = 'confirm', title, message, buttons } = config;

  const iconColor =
    kind === 'error' ? colors.danger :
    kind === 'info'  ? colors.primary :
    colors.textSecondary;

  const iconBg =
    kind === 'error' ? colors.dangerBg :
    kind === 'info'  ? colors.surfaceElevated :
    colors.surfaceElevated;

  const iconBorder =
    kind === 'error' ? colors.dangerBorder : colors.border;

  const Icon =
    kind === 'error'   ? AlertTriangle :
    kind === 'info'    ? Info :
    CheckCircle;

  return (
    <Modal
      visible={!!config}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      {/* Full-screen backdrop */}
      <Pressable style={styles.backdrop} onPress={onDismiss} />

      {/* Centred card */}
      <View style={styles.centreWrapper} pointerEvents="box-none">
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: isDark ? '#000' : '#09090B',
            },
          ]}
        >
          {/* Icon */}
          <View
            style={[
              styles.iconWrap,
              { backgroundColor: iconBg, borderColor: iconBorder },
            ]}
          >
            <Icon size={22} color={iconColor} strokeWidth={1.75} />
          </View>

          {/* Text */}
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            {message}
          </Text>

          {/* Buttons */}
          <View style={[styles.buttonRow, buttons.length === 1 && styles.buttonRowSingle]}>
            {buttons.map((btn, i) => {
              const isDestructive = btn.variant === 'destructive';
              const isCancel = btn.variant === 'cancel';

              return (
                <Pressable
                  key={i}
                  onPress={() => {
                    onDismiss();
                    btn.onPress();
                  }}
                  style={({ pressed }) => [
                    styles.btn,
                    buttons.length === 1 && styles.btnFull,
                    {
                      backgroundColor: isDestructive
                        ? colors.danger
                        : isCancel
                        ? colors.surfaceElevated
                        : colors.surfaceElevated,
                      borderColor: isDestructive
                        ? colors.dangerBorder
                        : colors.border,
                    },
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <Text
                    style={[
                      styles.btnText,
                      {
                        color: isDestructive
                          ? '#FFFFFF'
                          : isCancel
                          ? colors.textSecondary
                          : colors.text,
                        fontWeight: isDestructive ? '600' : '500',
                      },
                    ]}
                  >
                    {btn.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  centreWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 24,
    borderWidth: 1,
    padding: Spacing.lg,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  message: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  buttonRowSingle: {
    justifyContent: 'center',
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnFull: {
    flex: 1,
  },
  btnText: {
    fontSize: 14,
  },
});
