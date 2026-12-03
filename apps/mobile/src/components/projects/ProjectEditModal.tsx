import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import type { Project } from '../../types/project';
import { Button } from '../ui/button';
import { TextInput } from '../ui/text-input';
import { Radius, Spacing, Typography } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';

interface ProjectEditModalProps {
  project: Project | null;
  isOffline?: boolean;
  onClose: () => void;
  onSave: (id: string, title: string, description: string) => Promise<void>;
}

export function ProjectEditModal({
  project,
  isOffline = false,
  onClose,
  onSave,
}: ProjectEditModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (project) {
      setTitle(project.title || '');
      setDescription(project.description || '');
      setError(null);
    }
  }, [project]);

  const handleSave = async () => {
    if (!project || isOffline) return;
    if (!title.trim()) {
      setError('Title cannot be empty.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(project.id, title.trim(), description.trim());
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={!!project}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16) + 12,
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Edit project</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          {error ? (
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {error}
            </Text>
          ) : isOffline ? (
            <Text style={[styles.errorText, { color: colors.accentAmber }]}>
              Connect to the internet to save metadata changes.
            </Text>
          ) : null}

          <TextInput
            label="Title"
            placeholder="Project name"
            value={title}
            onChangeText={setTitle}
            editable={!isOffline && !saving}
            maxLength={100}
            style={isOffline ? { opacity: 0.6 } : undefined}
          />

          <TextInput
            label="Description"
            placeholder="Short summary of your app"
            value={description}
            onChangeText={setDescription}
            editable={!isOffline && !saving}
            multiline
            numberOfLines={3}
            maxLength={500}
            style={[
              { minHeight: 80, textAlignVertical: 'top' },
              isOffline ? { opacity: 0.6 } : undefined,
            ]}
          />

          <View style={styles.actions}>
            <Button
              title="Cancel"
              variant="secondary"
              onPress={onClose}
              style={{ flex: 1 }}
            />
            <Button
              title={isOffline ? 'Offline' : 'Save changes'}
              onPress={handleSave}
              disabled={isOffline}
              loading={saving}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(9, 9, 11, 0.55)',
  },
  sheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.subtitle,
    fontSize: 18,
  },
  errorText: {
    ...Typography.caption,
    marginBottom: Spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
});
