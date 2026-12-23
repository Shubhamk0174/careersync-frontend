import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { exploreApi, higherEdApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { EducationProgramItem } from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { ScreenHeader } from '@/components/screen-header';
import { GroupedListSkeleton } from '@/components/skeleton';
import { EmptyState, ErrorState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export function HigherEdProgramsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [programs, setPrograms] = useState<EducationProgramItem[]>([]);
  const [stageOverride, setStageOverride] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const profileStage = profile?.classLevel ? `CLASS_${profile.classLevel}` : undefined;
  const activeStage = stageOverride ?? profileStage;

  useEffect(() => {
    let cancelled = false;
    higherEdApi
      .listPrograms(activeStage)
      .then((data) => {
        if (!cancelled) {
          setPrograms(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Could not load higher education options.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeStage, reloadKey]);

  const loadPrograms = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  const browseClass10 = useCallback(() => {
    setLoading(true);
    setError(null);
    setStageOverride('CLASS_10');
  }, []);

  const handleSelect = (item: EducationProgramItem) => {
    if (process.env.EXPO_OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    exploreApi
      .saveExplorationState({
        pillarCode: 'HIGHER_EDUCATION',
        selectedPath: { categoryId: item.id, categorySlug: item.slug, categoryName: item.name },
        lastStep: 'SELECT_COURSE',
      })
      .catch(() => {});

    if (item.hasChildren) {
      router.push({
        pathname: '/(app)/higher-education/[programId]',
        params: { programId: item.id, name: item.name, stage: activeStage ?? '' },
      });
      return;
    }

    router.push({
      pathname: '/(app)/higher-education/institutions',
      params: { programId: item.id, programName: item.name },
    });
  };

  const displayClass = stageOverride === 'CLASS_10' ? 10 : (profile?.classLevel ?? null);
  const subtitle = displayClass ? `After Class ${displayClass}` : 'Choose a track';

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScreenHeader title="Higher Education" subtitle={subtitle} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          {loading ? (
            <GroupedListSkeleton rows={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadPrograms} />
          ) : programs.length === 0 ? (
            <EmptyState
              icon="book"
              title="No tracks published yet"
              message={
                profile?.classLevel && profile.classLevel !== 10
                  ? `Your profile is set to Class ${profile.classLevel}. Tracks specifically after Class ${profile.classLevel} are coming soon, or you can browse paths after Class 10 now.`
                  : 'Courses for your current class level are being added soon.'
              }
              actionLabel={activeStage !== 'CLASS_10' ? 'Browse paths after Class 10' : undefined}
              onAction={activeStage !== 'CLASS_10' ? browseClass10 : undefined}
            />
          ) : (
            <View
              style={[
                styles.group,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              {programs.map((item, idx) => {
                const isLast = idx === programs.length - 1;
                const meta = [
                  item.durationLabel,
                  item.hasChildren
                    ? `${item.childCount} ${item.childCount === 1 ? 'option' : 'options'}`
                    : null,
                  item.hasInstitutions
                    ? `${item.institutionCount.toLocaleString('en-IN')} schools`
                    : 'Institutes coming soon',
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <View key={item.id}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => handleSelect(item)}
                      style={({ pressed }) => [
                        styles.row,
                        { backgroundColor: pressed ? theme.surfaceMuted : 'transparent' },
                      ]}>
                      <View style={styles.rowBody}>
                        <ThemedText variant="bodyMedium">{item.name}</ThemedText>
                        <ThemedText
                          variant="caption"
                          themeColor={item.hasInstitutions ? 'textSecondary' : 'textMuted'}
                          style={styles.tabular}>
                          {meta}
                        </ThemedText>
                      </View>
                      <AppIcon name="chevron-right" size={18} color={theme.textMuted} />
                    </Pressable>
                    {!isLast ? (
                      <View style={[styles.divider, { backgroundColor: theme.border }]} />
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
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
    paddingTop: Spacing.lg,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.base,
  },
  group: {
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.base,
    minHeight: 64,
  },
  rowBody: {
    flex: 1,
    gap: 3,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.base,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
