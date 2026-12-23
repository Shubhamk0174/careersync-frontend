import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { exploreApi, membershipsApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type {
  ActiveMembershipData,
  BookmarkEntityType,
  StudentBookmarkItem,
} from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { FilterChip } from '@/components/chip';
import { GroupedListSkeleton } from '@/components/skeleton';
import { EmptyState, ErrorState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const TYPE_FILTERS: { code: BookmarkEntityType | null; label: string }[] = [
  { code: null, label: 'All' },
  { code: 'INSTITUTION', label: 'Schools' },
  { code: 'PROGRAM', label: 'Courses' },
  { code: 'CAREER_NODE', label: 'Careers' },
  { code: 'CAREER_ROLE', label: 'Roles' },
  { code: 'EXAM', label: 'Exams' },
];

const TYPE_LABELS: Record<BookmarkEntityType, string> = {
  INSTITUTION: 'School',
  PROGRAM: 'Course',
  CAREER_NODE: 'Career Track',
  CAREER_ROLE: 'Career Role',
  EXAM: 'Exam',
};

export function MyPlanScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [membership, setMembership] = useState<ActiveMembershipData | null>(null);
  const [filterType, setFilterType] = useState<BookmarkEntityType | null>(null);
  const [items, setItems] = useState<StudentBookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [activePlan, saved] = await Promise.all([
        membershipsApi.getMyMembership(),
        exploreApi.listBookmarks(filterType ?? undefined),
      ]);
      setMembership(activePlan);
      setItems(saved);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load your plan.');
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleDelete = async (id: string) => {
    setActionError(null);
    try {
      await exploreApi.removeBookmark(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Could not remove bookmark. Try again.'
      );
    }
  };

  const handleOpen = (item: StudentBookmarkItem) => {
    if (item.entityType === 'INSTITUTION') {
      router.push({
        pathname: '/(app)/higher-education/institution/[id]',
        params: { id: item.entityId, name: item.note ?? undefined },
      });
    } else if (item.entityType === 'PROGRAM') {
      router.push({
        pathname: '/(app)/higher-education/[programId]',
        params: { programId: item.entityId, name: item.note ?? undefined },
      });
    } else if (item.entityType === 'EXAM') {
      router.push('/(app)/careers/exams');
    } else {
      router.push('/(app)/careers');
    }
  };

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
          <ThemedText variant="hero">My Plan</ThemedText>
          <ThemedText variant="subhead" themeColor="textSecondary">
            Your active membership and saved shortlist.
          </ThemedText>
        </View>

        {membership ? (
          <View
            style={[
              styles.planSummary,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
            ]}>
            <View style={styles.planTop}>
              <View style={styles.flex1}>
                <ThemedText variant="caption" themeColor="textSecondary">
                  CURRENT MEMBERSHIP
                </ThemedText>
                <ThemedText variant="headline">{membership.planName}</ThemedText>
                <ThemedText variant="caption" themeColor="textSecondary">
                  {membership.unlocksPersonalRoadmap
                    ? 'Personal Road Map unlocked'
                    : 'Personal Road Map locked'}
                </ThemedText>
              </View>
              {membership.unlocksPersonalRoadmap ? (
                <Button
                  title="Open"
                  size="sm"
                  onPress={() => router.push('/(app)/roadmap')}
                />
              ) : (
                <Button
                  title="Upgrade"
                  size="sm"
                  onPress={() => router.push('/(app)/(tabs)/upgrade')}
                />
              )}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText variant="headline">Saved</ThemedText>
            <ThemedText variant="caption" themeColor="textSecondary" style={styles.tabular}>
              {items.length} {items.length === 1 ? 'item' : 'items'}
            </ThemedText>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}>
            {TYPE_FILTERS.map((f) => (
              <FilterChip
                key={f.label}
                label={f.label}
                selected={filterType === f.code}
                onPress={() => {
                  setLoading(true);
                  setFilterType(f.code);
                }}
              />
            ))}
          </ScrollView>

          {actionError ? (
            <ThemedText selectable variant="caption" style={{ color: theme.danger }}>
              {actionError}
            </ThemedText>
          ) : null}

          {loading ? (
            <GroupedListSkeleton rows={4} />
          ) : error ? (
            <ErrorState
              message={error}
              onRetry={() => {
                setLoading(true);
                loadData();
              }}
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon="bookmark-outline"
              title="Nothing saved yet"
              message="Save courses, schools, careers, or exams while exploring."
              actionLabel="Explore"
              onAction={() => router.navigate('/(app)')}
            />
          ) : (
            <View
              style={[
                styles.group,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              {items.map((item, idx) => (
                <View key={item.id}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => handleOpen(item)}
                    style={({ pressed }) => [
                      styles.row,
                      { backgroundColor: pressed ? theme.surfaceMuted : 'transparent' },
                    ]}>
                    <View style={styles.flex1}>
                      <ThemedText variant="bodyMedium" numberOfLines={1}>
                        {item.note ?? TYPE_LABELS[item.entityType]}
                      </ThemedText>
                      <ThemedText variant="caption" themeColor="textSecondary">
                        {TYPE_LABELS[item.entityType]}
                      </ThemedText>
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remove bookmark"
                      hitSlop={8}
                      onPress={() => handleDelete(item.id)}
                      style={styles.trashBtn}>
                      <AppIcon name="trash" size={18} color={theme.textMuted} />
                    </Pressable>
                  </Pressable>
                  {idx < items.length - 1 ? (
                    <View style={[styles.divider, { backgroundColor: theme.border }]} />
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>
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
  header: {
    gap: Spacing.xs,
  },
  planSummary: {
    padding: Spacing.base,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  planTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  section: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  filterRow: {
    gap: Spacing.sm,
    paddingVertical: 2,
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
    paddingVertical: Spacing.md,
    minHeight: 58,
  },
  flex1: { flex: 1, gap: 2 },
  trashBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.base,
  },
  tabular: { fontVariant: ['tabular-nums'] },
});
