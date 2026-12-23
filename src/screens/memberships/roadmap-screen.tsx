import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { membershipsApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { RoadmapWorkspaceData } from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { ScreenHeader } from '@/components/screen-header';
import { CenteredCardSkeleton } from '@/components/skeleton';
import { ErrorState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function RoadmapScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [workspace, setWorkspace] = useState<RoadmapWorkspaceData | null>(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    membershipsApi
      .getMyRoadmap()
      .then((data) => {
        if (!cancelled) {
          setWorkspace(data);
          setLocked(false);
          setError(null);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.code === 'PLAN_UPGRADE_REQUIRED') {
          setLocked(true);
          setError(null);
          return;
        }
        setError(
          err instanceof ApiClientError ? err.message : 'Could not verify roadmap access.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const checkAccess = useCallback(() => {
    setLoading(true);
    setError(null);
    setLocked(false);
    setReloadKey((k) => k + 1);
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScreenHeader title="Personal Road Map" subtitle="Tailored step-by-step plan" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          {loading ? (
            <CenteredCardSkeleton />
          ) : error ? (
            <ErrorState message={error} onRetry={checkAccess} />
          ) : locked ? (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <View style={[styles.iconCircle, { backgroundColor: theme.accentTint }]}>
                <AppIcon name="lock" size={28} color={theme.accentText} />
              </View>
              <ThemedText variant="title" style={styles.center}>
                Upgrade to unlock your Personal Road Map
              </ThemedText>
              <ThemedText variant="subhead" themeColor="textSecondary" style={styles.center}>
                Personal Road Map is included with Silver, Gold, and Diamond memberships. Compare
                all 4 plans to see what fits your goals.
              </ThemedText>
              <Button
                title="View Membership Plans"
                variant="primary"
                rightIcon="arrow-right"
                onPress={() => router.replace('/(app)/(tabs)/upgrade')}
                style={styles.fullWidth}
              />
            </View>
          ) : workspace ? (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <View style={[styles.iconCircle, { backgroundColor: theme.primaryTint }]}>
                <AppIcon name="check-circle" size={28} color={theme.primary} />
              </View>
              <ThemedText variant="title" style={styles.center}>
                Personal Road Map unlocked
              </ThemedText>
              <ThemedText variant="subhead" themeColor="textSecondary" style={styles.center}>
                {workspace.message}
              </ThemedText>
              <View style={[styles.badge, { backgroundColor: theme.primaryTint }]}>
                <ThemedText variant="caption" style={{ color: theme.primary }}>
                  Active tier: {workspace.tier}
                </ThemedText>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  card: {
    padding: Spacing.xl,
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: Spacing.base,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  fullWidth: { width: '100%' },
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
});
