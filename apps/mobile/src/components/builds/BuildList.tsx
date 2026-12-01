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
          Build History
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
                { width: '70%', height: 12, backgroundColor: colors.surfaceElevated },
              ]}
            />
          </View>
        ))}
      </View>
    );
  }

  if (builds.length === 0) {
    return (
      <View
        style={[
          styles.emptyContainer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconBox,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <PackageOpen size={24} color={colors.textSecondary} strokeWidth={1.75} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          No Cloud Builds Yet
        </Text>
        <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
          Trigger an APK or AAB build above to compile your app and download ready-to-test binaries.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Build History ({builds.length})
        </Text>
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
    gap: 12,
  },
  titleRow: {
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  listStack: {
    gap: 12,
  },
  skeletonCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 12,
    height: 120,
    justifyContent: 'center',
  },
  skeletonLine: {
    height: 16,
    borderRadius: 6,
  },
  emptyContainer: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 6,
  },
  emptyIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
});
