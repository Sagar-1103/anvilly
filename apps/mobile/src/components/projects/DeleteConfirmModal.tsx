import React, { useState } from 'react';
import { Modal, View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { Project } from '../../types/project';
import { Button } from '../ui/button';
import { Radius, Spacing, Typography } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';

interface DeleteConfirmModalProps {
  project: Project | null;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

export function DeleteConfirmModal({
  project,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  const { colors } = useTheme();
  const [deleting, setDeleting] = useState(false);

  const handleConfirm = async () => {
    if (!project) return;
    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } catch {}
    }
    setDeleting(true);
    try {
      await onConfirm(project.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      visible={!!project}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.dialog,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.title, { color: colors.text }]}>Delete project?</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            “{project?.title || 'Untitled project'}” and its cloud sandbox will be permanently removed.
          </Text>

          <View style={styles.actions}>
            <Button
              title="Cancel"
              variant="secondary"
              onPress={onClose}
              style={{ flex: 1 }}
            />
            <Button
              title="Delete"
              variant="danger"
              onPress={handleConfirm}
              loading={deleting}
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
    backgroundColor: 'rgba(9, 9, 11, 0.55)',
  },
  dialog: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  title: {
    ...Typography.subtitle,
    fontSize: 18,
    marginBottom: Spacing.xs,
  },
  body: {
    ...Typography.body,
    fontSize: 14,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
});
