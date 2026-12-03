import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pencil, RefreshCw, Share2, Trash2, WifiOff } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { useNetwork } from '../../hooks/use-network';
import { Spacing } from '../../constants/theme';
import type { Project } from '../../types/project';

export interface ProjectActionSheetProps {
  project: Project | null;
  onClose: () => void;
  onEdit: (project: Project) => void;
  onShare?: (project: Project) => void;
  onRefreshThumbnail?: (project: Project) => void;
  onDelete: (project: Project) => void;
}

export function ProjectActionSheet({
  project,
  onClose,
  onEdit,
  onShare,
  onRefreshThumbnail,
  onDelete,
}: ProjectActionSheetProps) {
  const { colors, isDark } = useTheme();
  const { isConnected } = useNetwork();
  const insets = useSafeAreaInsets();

  if (!project) return null;
  const isMobile = project.template === 'node_react_native_expo';
  const isOffline = !isConnected;

  return (
    <Modal
      visible={!!project}
      transparent
      statusBarTranslucent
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
              paddingBottom: Math.max(insets.bottom, 16) + 14,
            },
          ]}
        >
          <View style={styles.handleBarWrap}>
            <View
              style={[styles.handleBar, { backgroundColor: colors.border }]}
            />
          </View>

          <View style={styles.sheetHeaderRow}>
            <Text
              style={[styles.sheetTitle, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {project.title || 'Untitled project'}
            </Text>
            {isOffline && (
              <View
                style={[
                  styles.offlineBadge,
                  {
                    backgroundColor: isDark
                      ? 'rgba(229, 141, 53, 0.12)'
                      : 'rgba(217, 119, 6, 0.08)',
                    borderColor: isDark
                      ? 'rgba(229, 141, 53, 0.28)'
                      : 'rgba(217, 119, 6, 0.22)',
                  },
                ]}
              >
                <WifiOff
                  size={10.5}
                  color={colors.accentAmber}
                  strokeWidth={2.2}
                />
                <Text
                  style={[
                    styles.offlineBadgeText,
                    { color: colors.accentAmber },
                  ]}
                >
                  Offline
                </Text>
              </View>
            )}
          </View>

          <Pressable
            disabled={isOffline}
            onPress={() => {
              if (isOffline) return;
              const target = project;
              onClose();
              if (target) onEdit(target);
            }}
            style={({ pressed }) => [
              styles.sheetItem,
              isOffline && styles.sheetItemDisabled,
              pressed && !isOffline && { backgroundColor: colors.surfaceHover },
            ]}
          >
            <Pencil size={17} color={colors.text} strokeWidth={1.75} />
            <Text style={[styles.sheetItemText, { color: colors.text }]}>
              Edit details
            </Text>
          </Pressable>

          {!isMobile && onRefreshThumbnail && (
            <Pressable
              disabled={isOffline}
              onPress={() => {
                if (isOffline) return;
                const target = project;
                onClose();
                if (target) onRefreshThumbnail(target);
              }}
              style={({ pressed }) => [
                styles.sheetItem,
                isOffline && styles.sheetItemDisabled,
                pressed && !isOffline && { backgroundColor: colors.surfaceHover },
              ]}
            >
              <RefreshCw size={17} color={colors.text} strokeWidth={1.75} />
              <Text style={[styles.sheetItemText, { color: colors.text }]}>
                Refresh thumbnail
              </Text>
            </Pressable>
          )}

          {onShare && (
            <Pressable
              onPress={() => {
                const target = project;
                onClose();
                if (target) onShare(target);
              }}
              style={({ pressed }) => [
                styles.sheetItem,
                pressed && { backgroundColor: colors.surfaceHover },
              ]}
            >
              <Share2 size={17} color={colors.text} strokeWidth={1.75} />
              <Text style={[styles.sheetItemText, { color: colors.text }]}>
                Share
              </Text>
            </Pressable>
          )}

          <Pressable
            disabled={isOffline}
            onPress={() => {
              if (isOffline) return;
              const target = project;
              onClose();
              if (target) onDelete(target);
            }}
            style={({ pressed }) => [
              styles.sheetItem,
              isOffline && styles.sheetItemDisabled,
              pressed && !isOffline && { backgroundColor: colors.dangerBg },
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
    paddingTop: 10,
    gap: 4,
  },
  handleBarWrap: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sheetTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    borderWidth: 1,
  },
  offlineBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: Spacing.md,
    borderRadius: 14,
  },
  sheetItemDisabled: {
    opacity: 0.36,
  },
  sheetItemText: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
});
