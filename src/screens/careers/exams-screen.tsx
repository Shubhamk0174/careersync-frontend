import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { careersApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { CompetitiveExamItem } from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { BookmarkButton } from '@/components/bookmark-button';
import { FilterChip } from '@/components/chip';
import { ScreenHeader } from '@/components/screen-header';
import { GroupedListSkeleton } from '@/components/skeleton';
import { EmptyState, ErrorState } from '@/components/state-view';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STAGE_FILTERS = [
  { code: null, label: 'All' },
  { code: 'CLASS_12', label: 'After Class 12' },
  { code: 'UNDERGRADUATE', label: 'After Graduation' },
] as const;

export function ExamsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState<string | null>(null);
  const [exams, setExams] = useState<CompetitiveExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setQuery(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    careersApi
      .listExams({
        q: query || undefined,
        minEntryStage: stage ?? undefined,
      })
      .then((data) => {
        if (!cancelled) {
          setExams(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError ? err.message : 'Could not load competitive exams.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, stage, reloadKey]);

  const loadExams = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScreenHeader title="Competitive Exams" subtitle="Key exams & indicative pay" />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <TextField
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search UPSC, SSC JE, GATE, DRDO..."
            autoCorrect={false}
            leftAdornment={<AppIcon name="search" size={16} color={theme.textSecondary} />}
          />

          <View style={styles.chipRow}>
            {STAGE_FILTERS.map((f) => (
              <FilterChip
                key={f.label}
                label={f.label}
                selected={stage === f.code}
                onPress={() => {
                  setStage(f.code);
                  setLoading(true);
                }}
              />
            ))}
          </View>

          {loading ? (
            <GroupedListSkeleton rows={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadExams} />
          ) : exams.length === 0 ? (
            <EmptyState
              icon="award"
              title="No matching exams"
              message="Try clearing your search term or switching eligibility filter."
            />
          ) : (
            <View
              style={[
                styles.group,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              {exams.map((exam, idx) => {
                const isLast = idx === exams.length - 1;
                const meta = [
                  exam.conductingBody,
                  exam.minEntryStageCode === 'CLASS_12'
                    ? 'After Class 12'
                    : exam.minEntryStageCode
                      ? 'After Graduation'
                      : null,
                  exam.payDisplayText ? `Pay: ${exam.payDisplayText}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <View key={exam.id}>
                    <View style={styles.row}>
                      <View style={styles.flex1}>
                        <ThemedText variant="bodyMedium">{exam.name}</ThemedText>
                        <ThemedText
                          variant="caption"
                          themeColor="textSecondary"
                          style={styles.tabular}>
                          {meta}
                        </ThemedText>
                        {exam.postsSummary ? (
                          <ThemedText variant="caption" themeColor="textMuted" numberOfLines={2}>
                            {exam.postsSummary}
                          </ThemedText>
                        ) : null}
                      </View>
                      <BookmarkButton
                        compact
                        entityType="EXAM"
                        entityId={exam.id}
                        note={exam.shortName ?? exam.name}
                      />
                    </View>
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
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
  },
  flex1: { flex: 1, gap: 2 },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.base,
  },
  tabular: { fontVariant: ['tabular-nums'] },
});
