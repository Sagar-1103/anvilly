import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, MessageSquare } from 'lucide-react-native';
import { useProjectStore } from '../../stores/project-store';
import { Radius, Spacing, Typography } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';

export default function ProjectDetailShell() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const project = useProjectStore((s) => s.projects.find((p) => p.id === id));
  const { colors, isDark } = useTheme();

  const isMobile = project?.template === 'node_react_native_expo';

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View
        style={[
          styles.header,
          {
            borderBottomColor: colors.border,
            backgroundColor: colors.surface,
          },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
            pressed && { opacity: 0.6 },
          ]}
        >
          <ArrowLeft size={18} color={colors.text} strokeWidth={1.8} />
        </Pressable>

        <View style={styles.headerInfo}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}
          >
            {project?.title || 'Project workspace'}
          </Text>
          <Text
            style={[styles.badge, { color: colors.textSecondary }]}
          >
            {isMobile ? 'Mobile' : 'Web'}
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        {project?.prompt ? (
          <View
            style={[
              styles.promptCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[styles.promptLabel, { color: colors.textSecondary }]}
            >
              Initial prompt
            </Text>
            <Text
              style={[styles.promptText, { color: colors.text }]}
            >
              {project.prompt}
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.placeholderCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <MessageSquare
              size={22}
              color={colors.text}
              strokeWidth={1.75}
            />
          </View>
          <Text
            style={[styles.placeholderTitle, { color: colors.text }]}
          >
            Agent chat & live preview
          </Text>
          <Text
            style={[styles.placeholderDesc, { color: colors.textSecondary }]}
          >
            Real-time SSE agent streaming, tool cards, and interactive Q&A arrive in Phase 3.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 4,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  title: {
    ...Typography.subtitle,
  },
  badge: {
    fontSize: 12,
    marginTop: 1,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  promptCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  promptLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  promptText: {
    ...Typography.body,
    fontSize: 14,
  },
  placeholderCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  placeholderTitle: {
    ...Typography.subtitle,
    marginBottom: Spacing.xs,
  },
  placeholderDesc: {
    ...Typography.body,
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 260,
  },
});
