import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable } from 'react-native';
import { Pencil, RefreshCw, Trash2 } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Spacing } from '../../constants/theme';
import type { Project } from '../../types/project';

export interface ProjectActionSheetProps {
  project: Project | null;
  onClose: () => void;
  onEdit: (project: Project) => void;
  onRefreshThumbnail?: (project: Project) => void;
  onDelete: (project: Project) => void;
}

export function ProjectActionSheet({
  project,
  onClose,
  onEdit,
  onRefreshThumbnail,
  onDelete,
}: ProjectActionSheetProps) {
  const { colors } = useTheme();

  if (!project) return null;
  const isMobile = project.template === 'node_react_native_expo';

  return (
    <Modal
      visible={!!project}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.sheetOverlay}>
        <Pressable style={styles.sheetBackdrop} onPress={onClose} />
        <View
          style={[
            styles.actionSheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text
            style={[styles.sheetTitle, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {project.title || 'Untitled project'}
          </Text>

          <Pressable
            onPress={() => {
              const target = project;
              onClose();
              if (target) onEdit(target);
            }}
            style={({ pressed }) => [
              styles.sheetItem,
              pressed && { backgroundColor: colors.surfaceHover },
            ]}
          >
            <Pencil size={17} color={colors.text} strokeWidth={1.75} />
            <Text style={[styles.sheetItemText, { color: colors.text }]}>
              Edit details
            </Text>
          </Pressable>

          {!isMobile && onRefreshThumbnail && (
            <Pressable
              onPress={() => {
                const target = project;
                onClose();
                if (target) onRefreshThumbnail(target);
              }}
              style={({ pressed }) => [
                styles.sheetItem,
                pressed && { backgroundColor: colors.surfaceHover },
              ]}
            >
              <RefreshCw size={17} color={colors.text} strokeWidth={1.75} />
              <Text style={[styles.sheetItemText, { color: colors.text }]}>
                Refresh thumbnail
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={() => {
              const target = project;
              onClose();
              if (target) onDelete(target);
            }}
            style={({ pressed }) => [
              styles.sheetItem,
              pressed && { backgroundColor: colors.dangerBg },
            ]}
          >
            <Trash2 size={17} color={colors.danger} strokeWidth={1.75} />
            <Text style={[styles.sheetItemText, { color: colors.danger }]}>
              Delete project
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheetBackdrop: {
    flex: 1,
  },
  actionSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: 4,
  },
  sheetTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: Spacing.md,
    borderRadius: 14,
  },
  sheetItemText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
