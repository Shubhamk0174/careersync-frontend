import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { exploreApi, higherEdApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { EducationProgramItem } from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { BookmarkButton } from '@/components/bookmark-button';
import { ScreenHeader } from '@/components/screen-header';
import { GroupedListSkeleton } from '@/components/skeleton';
import { EmptyState, ErrorState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ProgramChildrenScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { programId, name, stage } = useLocalSearchParams<{
    programId: string;
    name?: string;
    stage?: string;
  }>();

  const [parentName, setParentName] = useState(name ?? 'Courses');
  const [children, setChildren] = useState<EducationProgramItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!programId) return;
    let cancelled = false;
    higherEdApi
      .listProgramChildren(programId, stage || undefined)
      .then((data) => {
        if (!cancelled) {
          setParentName(data.parent.name);
          setChildren(data.children);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError ? err.message : 'Could not load course options.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [programId, stage, reloadKey]);

  const loadChildren = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  const hasUnverifiedInstitutions = children.some(
    (c) => c.hasInstitutions && !c.streamDataVerified
  );

  const handleOpenCourse = (item: EducationProgramItem) => {
    if (process.env.EXPO_OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    exploreApi
      .saveExplorationState({
        pillarCode: 'HIGHER_EDUCATION',
        selectedPath: {
          parentProgramId: programId,
          programId: item.id,
          programSlug: item.slug,
          programName: item.name,
        },
        lastStep: item.hasInstitutions ? 'FILTER_INSTITUTIONS' : 'COURSE_COMING_SOON',
      })
      .catch(() => {});

    router.push({
      pathname: '/(app)/higher-education/institutions',
      params: {
        programId: item.id,
        programName: item.name,
        hasInstitutions: item.hasInstitutions ? '1' : '0',
      },
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScreenHeader
        title={parentName}
        subtitle="Select a course or stream"
        rightElement={
          programId ? (
            <BookmarkButton compact entityType="PROGRAM" entityId={programId} note={parentName} />
          ) : null
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          {hasUnverifiedInstitutions ? (
            <View style={[styles.notice, { backgroundColor: theme.surfaceMuted }]}>
              <AppIcon name="info" size={16} color={theme.textSecondary} />
              <ThemedText variant="caption" themeColor="textSecondary" style={styles.flex1}>
                School-level stream availability is being verified. Selecting a stream lists CBSE
                Senior Secondary schools.
              </ThemedText>
            </View>
          ) : null}

          {loading ? (
            <GroupedListSkeleton rows={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadChildren} />
          ) : children.length === 0 ? (
            <EmptyState
              icon="book"
              title="No sub-options listed"
              message="Save this track to revisit when institution data is added."
            />
          ) : (
            <View
              style={[
                styles.group,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              {children.map((item, idx) => {
                const isLast = idx === children.length - 1;
                return (
                  <View key={item.id}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => handleOpenCourse(item)}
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
                          {item.hasInstitutions
                            ? `${item.institutionCount.toLocaleString('en-IN')} schools`
                            : 'Institutes coming soon'}
                        </ThemedText>
                      </View>

                      <BookmarkButton
                        compact
                        entityType="PROGRAM"
                        entityId={item.id}
                        note={item.name}
                      />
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
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  flex1: { flex: 1 },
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
    paddingVertical: Spacing.md,
    minHeight: 60,
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.base,
  },
  tabular: { fontVariant: ['tabular-nums'] },
});
