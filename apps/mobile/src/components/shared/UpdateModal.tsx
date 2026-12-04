import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { DownloadCloud, RefreshCw } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { useUpdateStore } from '../../lib/updates';
import { Radius, Spacing, Typography } from '../../constants/theme';
import { Button } from '../ui/button';

export function UpdateModal() {
  const { colors, isDark } = useTheme();
  const {
    isModalVisible,
    isCritical,
    isApplying,
    releaseNotes,
    applyUpdate,
    dismissModal,
  } = useUpdateStore();

  if (!isModalVisible) {
    return null;
  }

  return (
    <Modal
      visible={isModalVisible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={() => {
        if (!isCritical && !isApplying) {
          dismissModal();
        }
      }}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={() => {
            if (!isCritical && !isApplying) {
              dismissModal();
            }
          }}
        />
        <View
          style={[
            styles.dialog,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark
                  ? 'rgba(129, 140, 248, 0.14)'
                  : 'rgba(79, 70, 229, 0.08)',
                borderColor: isDark
                  ? 'rgba(129, 140, 248, 0.28)'
                  : 'rgba(79, 70, 229, 0.22)',
              },
            ]}
          >
            {isCritical ? (
              <RefreshCw size={20} color="#818CF8" strokeWidth={2} />
            ) : (
              <DownloadCloud size={20} color="#818CF8" strokeWidth={2} />
            )}
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            {isCritical ? 'Required Update Ready' : 'Update Available'}
          </Text>

          <Text style={[styles.body, { color: colors.textSecondary }]}>
            {releaseNotes ||
              (isCritical
                ? 'A critical update has been downloaded and is required to continue using Anvilly.'
                : 'A new version of Anvilly has been downloaded. Restart now to apply the latest improvements.')}
          </Text>

          <View style={styles.actions}>
            {!isCritical && (
              <Button
                title="Later"
                variant="secondary"
                disabled={isApplying}
                onPress={dismissModal}
                style={{ flex: 1 }}
              />
            )}
            <Button
              title={isCritical ? 'Restart to Update' : 'Restart Now'}
              onPress={() => void applyUpdate()}
              loading={isApplying}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(9, 9, 11, 0.65)',
  },
  dialog: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.subtitle,
    fontSize: 18,
    marginBottom: Spacing.xs,
  },
  body: {
    ...Typography.body,
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
});
