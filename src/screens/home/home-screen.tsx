import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { exploreApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { ExplorationPillar, ExploreHomeData } from '@/api/types';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ExploreHubSkeleton } from '@/components/skeleton';
import { ErrorState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

function getPillarVisual(code: string): { icon: AppIconName; tone: 'primary' | 'accent' } {
  if (code === 'CAREER_OPTIONS') {
    return { icon: 'briefcase', tone: 'accent' };
  }
  if (code === 'PERSONAL_ROADMAP') {
    return { icon: 'map', tone: 'primary' };
  }
  return { icon: 'student', tone: 'primary' };
}

function navigateToPillar(pillar: ExplorationPillar) {
  if (process.env.EXPO_OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
  if (pillar.code === 'HIGHER_EDUCATION') {
    router.push('/(app)/higher-education');
    return;
  }
  if (pillar.code === 'CAREER_OPTIONS') {
    router.push('/(app)/careers');
    return;
  }
  if (pillar.code === 'PERSONAL_ROADMAP') {
    if (pillar.isLocked) {
      router.push('/(app)/(tabs)/upgrade');
    } else {
      router.push('/(app)/roadmap');
    }
    return;
  }
  router.push('/(app)/higher-education');
}

export function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  const [homeData, setHomeData] = useState<ExploreHomeData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadHub = useCallback(async () => {
    setError(null);
    try {
      const hub = await exploreApi.getHome();
      setHomeData(hub);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Could not load exploration options.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHub();
    }, [loadHub])
  );

  const firstName = profile?.fullName?.split(' ')[0] ?? 'Student';
  const subtitle = profile?.classLevel
    ? `Choose what to explore after Class ${profile.classLevel}.`
    : 'Choose where to begin.';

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
        <View style={styles.header}>
          <ThemedText variant="hero">Explore</ThemedText>
          <ThemedText variant="body" themeColor="textSecondary">
            Hi {firstName} — {subtitle}
          </ThemedText>
        </View>

        {loading && !homeData ? (
          <ExploreHubSkeleton />
        ) : error && !homeData ? (
          <ErrorState
            message={error}
            onRetry={() => {
              setLoading(true);
              loadHub();
            }}
          />
        ) : (
          <View style={styles.optionList}>
            {(homeData?.pillars ?? []).map((pillar) => {
              const visual = getPillarVisual(pillar.code);
              const iconBg = visual.tone === 'accent' ? theme.accentTint : theme.primaryTint;
              const iconColor = visual.tone === 'accent' ? theme.accentText : theme.primary;

              return (
                <Pressable
                  key={pillar.code}
                  accessibilityRole="button"
                  accessibilityLabel={pillar.title}
                  onPress={() => navigateToPillar(pillar)}
                  style={({ pressed }) => [
                    styles.optionCard,
                    {
                      backgroundColor: pressed ? theme.surfaceMuted : theme.surface,
                      borderColor: theme.border,
                    },
                  ]}>
                  <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                    <AppIcon name={visual.icon} size={24} color={iconColor} />
                  </View>

                  <View style={styles.optionBody}>
                    <View style={styles.optionTitleRow}>
                      <ThemedText variant="headline" numberOfLines={1} style={styles.flexShrink}>
                        {pillar.title}
                      </ThemedText>
                      {pillar.isLocked ? (
                        <AppIcon name="lock" size={15} color={theme.textMuted} />
                      ) : null}
                    </View>
                    <ThemedText variant="subhead" themeColor="textSecondary">
                      {pillar.subtitle}
                    </ThemedText>
                  </View>

                  <AppIcon name="chevron-right" size={18} color={theme.textMuted} />
                </Pressable>
              );
            })}
          </View>
        )}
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
    gap: Spacing.xl,
  },
  header: {
    gap: Spacing.xs,
  },
  optionList: {
    gap: Spacing.md,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
    padding: Spacing.lg,
    minHeight: 88,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionBody: {
    flex: 1,
    gap: 4,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  flexShrink: {
    flexShrink: 1,
  },
});
