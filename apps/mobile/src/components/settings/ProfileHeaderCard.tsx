import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../hooks/use-theme';
import { Spacing } from '../../constants/theme';

export interface ProfileHeaderCardProps {
  user: { email?: string } | null;
}

export function ProfileHeaderCard({ user }: ProfileHeaderCardProps) {
  const { colors } = useTheme();

  const userInitial = user?.email?.charAt(0).toUpperCase() || 'A';
  const userName = user?.email?.split('@')[0] || 'Developer';

  return (
    <View
      style={[
        styles.profileCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.profileLeft}>
        <View
          style={[
            styles.avatarSquircle,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.avatarInitial, { color: colors.text }]}>
            {userInitial}
          </Text>
        </View>
        <View style={styles.profileTextWrap}>
          <Text
            style={[styles.userName, { color: colors.text }]}
            numberOfLines={1}
          >
            {userName}
          </Text>
          <Text
            style={[styles.userEmail, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {user?.email || 'developer@anvilly.cloud'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  profileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarSquircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarInitial: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  profileTextWrap: {
    flex: 1,
  },
  userName: {
    fontSize: 16.5,
    fontWeight: '600',
  },
  userEmail: {
    fontSize: 13,
    marginTop: 2.5,
  },
});
