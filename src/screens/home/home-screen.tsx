import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Shadows, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export function HomeScreen() {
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

  const firstName = profile?.fullName?.split(' ')[0] ?? 'Student';
  const metaParts = [
    profile?.classLevel ? `Class ${profile.classLevel}` : null,
    profile?.board ?? null,
    profile?.age ? `Age ${profile.age}` : null,
  ].filter(Boolean);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.background }]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingTop: insets.top + Spacing.xl,
          paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xl,
        },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View style={styles.greeting}>
            <ThemedText variant="title">Hi, {firstName}</ThemedText>
            {metaParts.length > 0 ? (
              <ThemedText variant="subhead" themeColor="textSecondary">
                {metaParts.join(' · ')}
              </ThemedText>
            ) : null}
          </View>

          <Button
            title="Sign Out"
            variant="ghost"
            size="sm"
            leftIcon="logout"
            loading={signingOut}
            onPress={handleLogout}
          />
        </View>

        {profile ? (
          <View
            style={[
              styles.panel,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                boxShadow: Shadows.card,
              },
            ]}>
            <View style={styles.panelRow}>
              <AppIcon name="student" size={26} color={theme.primary} />
              <View style={styles.panelBody}>
                <ThemedText variant="headline">{profile.schoolName}</ThemedText>
                <ThemedText variant="subhead" themeColor="textSecondary">
                  {[profile.schoolCity, profile.schoolState].filter(Boolean).join(', ') ||
                    'School profile verified'}
                </ThemedText>
              </View>
            </View>

            {profile.academicInterests.length > 0 ? (
              <View style={[styles.sectionDivider, { borderTopColor: theme.border }]}>
                <ThemedText variant="caption" themeColor="textSecondary">
                  SUBJECTS
                </ThemedText>
                <View style={styles.chipsRow}>
                  {profile.academicInterests.map((item) => (
                    <View
                      key={item}
                      style={[styles.tagChip, { backgroundColor: theme.primaryTint }]}>
                      <ThemedText variant="caption" style={{ color: theme.primary }}>
                        {item}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {profile.careerInterests.length > 0 ? (
              <View style={[styles.sectionDivider, { borderTopColor: theme.border }]}>
                <ThemedText variant="caption" themeColor="textSecondary">
                  CAREER EXPLORATION
                </ThemedText>
                <View style={styles.chipsRow}>
                  {profile.careerInterests.map((item) => (
                    <View
                      key={item}
                      style={[styles.tagChip, { backgroundColor: theme.accentTint }]}>
                      <ThemedText variant="caption" style={{ color: theme.accentText }}>
                        {item}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {user ? (
          <View
            style={[
              styles.panel,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}>
            <ThemedText variant="subheadMedium">Signed-in account</ThemedText>
            <View style={styles.accountRows}>
              {user.phone ? (
                <View style={styles.accountRow}>
                  <AppIcon name="phone" size={16} color={theme.textSecondary} />
                  <ThemedText selectable variant="subhead" themeColor="textSecondary">
                    {user.phone}
                  </ThemedText>
                  {user.phoneVerified ? (
                    <AppIcon name="verified" size={16} color={theme.success} />
                  ) : null}
                </View>
              ) : null}
              {user.email ? (
                <View style={styles.accountRow}>
                  <AppIcon name="email" size={16} color={theme.textSecondary} />
                  <ThemedText selectable variant="subhead" themeColor="textSecondary">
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
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  greeting: {
    flex: 1,
    gap: Spacing.xs,
  },
  panel: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    gap: Spacing.base,
  },
  panelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  panelBody: {
    flex: 1,
    gap: 2,
  },
  sectionDivider: {
    paddingTop: Spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tagChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  accountRows: {
    gap: Spacing.sm,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
