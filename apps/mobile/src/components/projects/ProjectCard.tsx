import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { Globe, Smartphone, MoreHorizontal } from 'lucide-react-native';
import type { Project } from '../../types/project';
import { Radius, Spacing, Typography } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';

interface ProjectCardProps {
  project: Project;
  isRefreshingThumbnail?: boolean;
  onPress: () => void;
  onMenuPress: () => void;
}

function formatRelativeTime(dateString: string): string {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString();
}

export function ProjectCard({
  project,
  isRefreshingThumbnail = false,
  onPress,
  onMenuPress,
}: ProjectCardProps) {
  const isMobile = project.template === 'node_react_native_expo';
  const { colors, isDark } = useTheme();

  const handleMenu = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
    }
    onMenuPress();
  };

  return (
    <Pressable
      onPress={onPress}
      onLongPress={handleMenu}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        pressed && { backgroundColor: colors.surfaceHover },
      ]}
    >
      {/* Preview Thumbnail */}
      <View
        style={[
          styles.thumbnailWrap,
          {
            backgroundColor: colors.surfaceElevated,
            borderBottomColor: colors.border,
          },
        ]}
      >
        {project.previewImage ? (
          <Image
            source={{ uri: project.previewImage }}
            style={styles.thumbnail}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View
            style={[
              styles.placeholder,
              { backgroundColor: colors.surfaceElevated },
            ]}
          >
            <View
              style={[
                styles.placeholderIcon,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {isMobile ? (
                <Smartphone
                  size={20}
                  color={colors.textSecondary}
                  strokeWidth={1.6}
                />
              ) : (
                <Globe
                  size={20}
                  color={colors.textSecondary}
                  strokeWidth={1.6}
                />
              )}
            </View>
          </View>
        )}

        <View
          style={[
            styles.templatePill,
            {
              backgroundColor: isDark ? 'rgba(17, 17, 20, 0.85)' : 'rgba(255, 255, 255, 0.92)',
              borderColor: colors.border,
            },
          ]}
        >
          {isMobile ? (
            <Smartphone size={11} color={colors.text} strokeWidth={2} />
          ) : (
            <Globe size={11} color={colors.text} strokeWidth={2} />
          )}
          <Text style={[styles.templateText, { color: colors.text }]}>
            {isMobile ? 'Mobile' : 'Web'}
          </Text>
        </View>

        {isRefreshingThumbnail && (
          <View style={styles.refreshOverlay}>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.refreshOverlayText}>Refreshing thumbnail...</Text>
          </View>
        )}
      </View>

      {/* Content */}
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}
          >
            {project.title || 'Untitled project'}
          </Text>
          <Pressable
            onPress={handleMenu}
            hitSlop={10}
            style={({ pressed }) => [styles.menuBtn, pressed && { opacity: 0.5 }]}
          >
            <MoreHorizontal size={16} color={colors.textSecondary} />
          </Pressable>
        </View>

        <Text
          style={[styles.description, { color: colors.textSecondary }]}
          numberOfLines={2}
        >
          {project.description || project.prompt}
        </Text>

        <Text
          style={[styles.timestamp, { color: colors.textMuted }]}
        >
          {formatRelativeTime(project.updatedAt || project.createdAt)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  thumbnailWrap: {
    height: 136,
    borderBottomWidth: 1,
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templatePill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  templateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  refreshOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(9, 9, 11, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  refreshOverlayText: {
    color: '#F4F4F5',
    fontSize: 11.5,
    fontWeight: '600',
  },
  body: {
    padding: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  title: {
    ...Typography.subtitle,
    fontSize: 15.5,
    flex: 1,
  },
  menuBtn: {
    padding: 4,
  },
  description: {
    ...Typography.caption,
    marginTop: 4,
    lineHeight: 18,
  },
  timestamp: {
    fontSize: 11.5,
    marginTop: 10,
    fontWeight: '500',
  },
});
