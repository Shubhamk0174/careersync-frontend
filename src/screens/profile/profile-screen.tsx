import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

function getInitials(name?: string): string {
  if (!name) return 'S';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <View style={styles.detailRow}>
      <ThemedText variant="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText selectable variant="body">
        {value}
      </ThemedText>
    </View>
  );
}

export function ProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user, profile, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
      router.replace('/(auth)/login');
    } finally {
      setSigningOut(false);
    }
  };

  const location = [profile?.schoolCity, profile?.schoolState].filter(Boolean).join(', ');

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.background }]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingTop: insets.top + Spacing.xl,
          paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xxl,
        },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.container}>
        <ThemedText variant="hero">Profile</ThemedText>

        <View style={styles.identityRow}>
          <View style={[styles.avatar, { backgroundColor: theme.primaryTint }]}>
            <ThemedText variant="title" style={{ color: theme.primary }}>
              {getInitials(profile?.fullName)}
            </ThemedText>
          </View>
          <View style={styles.flex1}>
            <ThemedText variant="title" numberOfLines={1}>
              {profile?.fullName ?? 'Student'}
            </ThemedText>
            {profile?.classLevel ? (
              <ThemedText variant="subhead" themeColor="textSecondary">
                {[
                  `Class ${profile.classLevel}`,
                  profile.board,
                  profile.age ? `Age ${profile.age}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </ThemedText>
            ) : null}
          </View>
        </View>

        {profile ? (
          <View style={styles.section}>
            <ThemedText variant="subheadMedium" themeColor="textSecondary">
              Academic Details
            </ThemedText>
            <View
              style={[
                styles.group,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <DetailRow label="SCHOOL" value={profile.schoolName} />
              {profile.board ? (
                <>
                  <View style={[styles.divider, { backgroundColor: theme.border }]} />
                  <DetailRow label="BOARD" value={profile.board} />
                </>
              ) : null}
              {location ? (
                <>
                  <View style={[styles.divider, { backgroundColor: theme.border }]} />
                  <DetailRow label="LOCATION" value={location} />
                </>
              ) : null}
              {profile.preferredLanguage ? (
                <>
                  <View style={[styles.divider, { backgroundColor: theme.border }]} />
                  <DetailRow label="LANGUAGE" value={profile.preferredLanguage} />
                </>
              ) : null}
            </View>
          </View>
        ) : null}

        {user && (user.phone || user.email) ? (
          <View style={styles.section}>
            <ThemedText variant="subheadMedium" themeColor="textSecondary">
              Account
            </ThemedText>
            <View
              style={[
                styles.group,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              {user.phone ? (
                <View style={styles.accountRow}>
                  <AppIcon name="phone" size={18} color={theme.textSecondary} />
                  <ThemedText selectable variant="body" style={styles.flex1}>
                    {user.phone}
                  </ThemedText>
                  {user.phoneVerified ? (
                    <AppIcon name="verified" size={16} color={theme.success} />
                  ) : null}
                </View>
              ) : null}
              {user.phone && user.email ? (
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
              ) : null}
              {user.email ? (
                <View style={styles.accountRow}>
                  <AppIcon name="email" size={18} color={theme.textSecondary} />
                  <ThemedText selectable variant="body" style={styles.flex1}>
                    {user.email}
                  </ThemedText>
                  {user.emailVerified ? (
                    <AppIcon name="verified" size={16} color={theme.success} />
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        <Button
          title="Sign Out"
          variant="outline"
          leftIcon="logout"
          loading={signingOut}
          onPress={handleLogout}
          style={styles.logoutBtn}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.lg,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: { flex: 1, gap: 2 },
  section: { gap: Spacing.sm },
  group: {
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  detailRow: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    gap: 2,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    minHeight: 52,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.base,
  },
  logoutBtn: {
    marginTop: Spacing.sm,
  },
});
