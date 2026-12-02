import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PackageOpen } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';
import { Radius, Spacing } from '../../constants/theme';
import type { ProjectBuild } from '../../types/build';
import { BuildCard } from './BuildCard';

export interface BuildListProps {
  builds: ProjectBuild[];
  isLoading: boolean;
  onCancelBuild: (buildId: string) => void;
  cancelingBuildId: string | null;
}

export function BuildList({
  builds,
  isLoading,
  onCancelBuild,
  cancelingBuildId,
}: BuildListProps) {
  const { colors } = useTheme();

  if (isLoading && builds.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Recent Builds
        </Text>
        {[1, 2].map((i) => (
          <View
            key={i}
            style={[
              styles.skeletonCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.skeletonLine,
                { width: '45%', backgroundColor: colors.surfaceElevated },
              ]}
            />
            <View
              style={[
                styles.skeletonLine,
                {
                  width: '70%',
                  height: 12,
                  backgroundColor: colors.surfaceElevated,
                },
              ]}
            />
          </View>
        ))}
      </View>
    );
  }

  if (builds.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <View
          style={[
            styles.emptyIconBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <PackageOpen size={22} color={colors.textMuted} strokeWidth={1.7} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          No Cloud Builds Yet
        </Text>
        <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
          Triggered APK and AAB builds will appear here with download links and live status.
        </Text>
      </View>
    );
  }

  const hasActive = builds.some(
    (b) => b.status === 'QUEUED' || b.status === 'IN_PROGRESS'
  );

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Build History
        </Text>
        <View style={styles.titleMeta}>
          {hasActive && <View style={styles.liveDot} />}
          <View
            style={[
              styles.countBadge,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.countText, { color: colors.textMuted }]}>
              {builds.length}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.listStack}>
        {builds.map((build) => (
          <BuildCard
            key={build.id}
            build={build}
            onCancel={onCancelBuild}
            isCanceling={cancelingBuildId === build.id}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  titleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3B82F6',
  },
  countBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  countText: {
    fontSize: 11,
    fontWeight: '600',
  },
  listStack: {
    gap: 10,
  },
  skeletonCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 12,
    height: 110,
    justifyContent: 'center',
  },
  skeletonLine: {
    height: 15,
    borderRadius: 6,
  },
  emptyWrap: {
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  emptySubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 270,
  },
});
