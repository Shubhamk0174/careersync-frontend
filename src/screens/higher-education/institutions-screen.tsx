import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { geoApi, higherEdApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type {
  DistrictItem,
  GenderType,
  HigherEdFilters,
  InstitutionEducationLevel,
  InstitutionSummary,
  PaginationMeta,
  RegionItem,
} from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { BookmarkButton } from '@/components/bookmark-button';
import { Button } from '@/components/button';
import { FilterChip } from '@/components/chip';
import { OptionSheet, type SheetOption } from '@/components/option-sheet';
import { ScreenHeader } from '@/components/screen-header';
import { FlatListRowsSkeleton } from '@/components/skeleton';
import { EmptyState, ErrorState } from '@/components/state-view';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ActiveSheet = 'board' | 'gender' | 'region' | 'district' | 'level' | null;

const LEVEL_LABELS: Record<string, string> = {
  SENIOR_SECONDARY: 'Senior Secondary',
  SECONDARY: 'Secondary',
  MIDDLE: 'Middle Class',
  ALL: 'All Levels',
};

const GENDER_LABELS: Record<string, string> = {
  BOYS: 'Boys',
  GIRLS: 'Girls',
  CO_ED: 'Co-Education',
  UNKNOWN: 'Not specified',
};

export function InstitutionsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { programId, programName, hasInstitutions } = useLocalSearchParams<{
    programId?: string;
    programName?: string;
    hasInstitutions?: string;
  }>();

  const noInstitutionsForTrack = hasInstitutions === '0';

  const [filtersMeta, setFiltersMeta] = useState<HigherEdFilters | null>(null);
  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [districts, setDistricts] = useState<DistrictItem[]>([]);

  const [boardCode, setBoardCode] = useState<string | null>(null);
  const [gender, setGender] = useState<GenderType | null>(null);
  const [regionId, setRegionId] = useState<string | null>(null);
  const [districtId, setDistrictId] = useState<string | null>(null);
  const [level, setLevel] = useState<InstitutionEducationLevel | 'ALL'>('SENIOR_SECONDARY');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  const [items, setItems] = useState<InstitutionSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(!noInstitutionsForTrack);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load filter metadata and regions once
  useEffect(() => {
    let cancelled = false;
    Promise.all([higherEdApi.getFilters(), geoApi.listRegions()])
      .then(([f, r]) => {
        if (!cancelled) {
          setFiltersMeta(f);
          setRegions(r);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Load districts whenever region changes
  useEffect(() => {
    if (!regionId) return;
    let cancelled = false;
    geoApi
      .listDistricts(regionId)
      .then((list) => {
        if (!cancelled) setDistricts(list);
      })
      .catch(() => {
        if (!cancelled) setDistricts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [regionId]);

  // Fetch page 1 on filter or search change
  useEffect(() => {
    if (noInstitutionsForTrack) return;
    let cancelled = false;
    higherEdApi
      .listInstitutions({
        programId,
        board: boardCode ?? undefined,
        gender: gender ?? undefined,
        regionId: regionId ?? undefined,
        districtId: districtId ?? undefined,
        level,
        q: searchQuery || undefined,
        includeUnknownStream: true,
        includeUnknownGender: true,
        page: 1,
        limit: 20,
      })
      .then((res) => {
        if (!cancelled) {
          setItems(res.items);
          setPagination(res.pagination);
          setError(null);
          setLoadMoreError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Could not load institutions.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    boardCode,
    districtId,
    gender,
    level,
    noInstitutionsForTrack,
    programId,
    regionId,
    reloadKey,
    searchQuery,
  ]);

  const fetchMoreInstitutions = useCallback(
    async (page: number) => {
      if (noInstitutionsForTrack || loadingMore) return;
      setLoadingMore(true);
      setLoadMoreError(null);
      try {
        const res = await higherEdApi.listInstitutions({
          programId,
          board: boardCode ?? undefined,
          gender: gender ?? undefined,
          regionId: regionId ?? undefined,
          districtId: districtId ?? undefined,
          level,
          q: searchQuery || undefined,
          includeUnknownStream: true,
          includeUnknownGender: true,
          page,
          limit: 20,
        });
        setItems((prev) => [...prev, ...res.items]);
        setPagination(res.pagination);
      } catch (err) {
        setLoadMoreError(
          err instanceof ApiClientError ? err.message : 'Could not load more schools.'
        );
      } finally {
        setLoadingMore(false);
      }
    },
    [
      boardCode,
      districtId,
      gender,
      level,
      loadingMore,
      noInstitutionsForTrack,
      programId,
      regionId,
      searchQuery,
    ]
  );

  const reloadFirstPage = useCallback(() => {
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
    setReloadKey((k) => k + 1);
  }, []);

  const clearFilters = () => {
    setBoardCode(null);
    setGender(null);
    setRegionId(null);
    setDistricts([]);
    setDistrictId(null);
    setLevel('SENIOR_SECONDARY');
    setSearchInput('');
    setSearchQuery('');
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
  };

  const hasActiveFilters = Boolean(
    boardCode || gender || regionId || districtId || searchQuery || level !== 'SENIOR_SECONDARY'
  );

  const selectedRegionName = regions.find((r) => r.id === regionId)?.name ?? null;
  const selectedDistrictName = districts.find((d) => d.id === districtId)?.name ?? null;

  const boardOptions: SheetOption[] = useMemo(
    () =>
      (filtersMeta?.boards ?? []).map((b) => ({
        value: b.code,
        label: b.shortName,
        subtitle:
          b.seniorSecondaryCount > 0
            ? `${b.seniorSecondaryCount.toLocaleString('en-IN')} Senior Secondary schools`
            : 'Directory coming soon',
      })),
    [filtersMeta]
  );

  const genderOptions: SheetOption[] = useMemo(
    () =>
      (filtersMeta?.genders ?? []).map((g) => ({
        value: g.code,
        label: g.label,
      })),
    [filtersMeta]
  );

  const levelOptions: SheetOption[] = useMemo(
    () =>
      (filtersMeta?.educationLevels ?? []).map((l) => ({
        value: l.code,
        label: l.label,
      })),
    [filtersMeta]
  );

  const regionOptions: SheetOption[] = useMemo(
    () =>
      regions.map((r) => ({
        value: r.id,
        label: r.name,
        subtitle: r.regionType === 'UNION_TERRITORY' ? 'Union Territory' : 'State',
      })),
    [regions]
  );

  const districtOptions: SheetOption[] = useMemo(
    () => districts.map((d) => ({ value: d.id, label: d.name })),
    [districts]
  );

  // Single OptionSheet config so only ONE modal tree is ever mounted
  const activeSheetConfig = useMemo(() => {
    switch (activeSheet) {
      case 'board':
        return {
          title: 'Select Board / Affiliation',
          options: boardOptions,
          selectedValue: boardCode,
          searchable: false,
          searchPlaceholder: '',
          includeAllLabel: 'All Boards',
          onSelect: (val: string | null) => {
            setBoardCode(val);
            setLoading(true);
            setError(null);
          },
        };
      case 'region':
        return {
          title: 'Select State or UT',
          options: regionOptions,
          selectedValue: regionId,
          searchable: true,
          searchPlaceholder: 'Search state or union territory',
          includeAllLabel: 'All States & UTs',
          onSelect: (val: string | null) => {
            setRegionId(val);
            setDistrictId(null);
            if (!val) setDistricts([]);
            setLoading(true);
            setError(null);
          },
        };
      case 'district':
        return {
          title: selectedRegionName ? `Districts in ${selectedRegionName}` : 'Select District',
          options: districtOptions,
          selectedValue: districtId,
          searchable: true,
          searchPlaceholder: 'Search district',
          includeAllLabel: 'All Districts',
          onSelect: (val: string | null) => {
            setDistrictId(val);
            setLoading(true);
            setError(null);
          },
        };
      case 'gender':
        return {
          title: 'Select School Type',
          options: genderOptions,
          selectedValue: gender,
          searchable: false,
          searchPlaceholder: '',
          includeAllLabel: 'All Types',
          onSelect: (val: string | null) => {
            setGender(val as GenderType | null);
            setLoading(true);
            setError(null);
          },
        };
      case 'level':
        return {
          title: 'Select School Level',
          options: levelOptions,
          selectedValue: level,
          searchable: false,
          searchPlaceholder: '',
          includeAllLabel: undefined,
          onSelect: (val: string | null) => {
            setLevel((val as InstitutionEducationLevel | 'ALL') ?? 'SENIOR_SECONDARY');
            setLoading(true);
            setError(null);
          },
        };
      default:
        return null;
    }
  }, [
    activeSheet,
    boardCode,
    boardOptions,
    districtId,
    districtOptions,
    gender,
    genderOptions,
    level,
    levelOptions,
    regionId,
    regionOptions,
    selectedRegionName,
  ]);

  if (noInstitutionsForTrack) {
    return (
      <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        <ScreenHeader title={programName ?? 'Course Details'} subtitle="Institution directory" />
        <ScrollView contentContainerStyle={styles.comingSoonWrap}>
          <View style={styles.constrained}>
            <EmptyState
              icon="building"
              title="Institutions coming soon"
              message={`We are adding verified institutes for ${programName ?? 'this course'}. Save it now to keep it on your shortlist.`}
            />
            {programId ? (
              <BookmarkButton entityType="PROGRAM" entityId={programId} note={programName} />
            ) : null}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScreenHeader
        title={programName ?? 'Institutions'}
        subtitle={
          pagination
            ? `${pagination.total.toLocaleString('en-IN')} schools found`
            : 'Step 3 of 3 · Filter & explore'
        }
      />

      {/* Pinned search & filter bar prevents TextInput focus loss on keystrokes */}
      <View
        style={[
          styles.controlsOuter,
          { backgroundColor: theme.background, borderBottomColor: theme.border },
        ]}>
        <View style={styles.constrained}>
          <TextField
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search school name, code, or address"
            autoCorrect={false}
            leftAdornment={<AppIcon name="search" size={16} color={theme.textSecondary} />}
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}>
            <FilterChip
              label={boardCode ?? 'Board'}
              selected={Boolean(boardCode)}
              rightIcon="chevron-down"
              onPress={() => setActiveSheet('board')}
            />
            <FilterChip
              label={selectedRegionName ?? 'State / UT'}
              selected={Boolean(regionId)}
              rightIcon="chevron-down"
              onPress={() => setActiveSheet('region')}
            />
            <FilterChip
              label={selectedDistrictName ?? (regionId ? 'District' : 'District (pick state)')}
              selected={Boolean(districtId)}
              rightIcon="chevron-down"
              onPress={() => setActiveSheet(regionId ? 'district' : 'region')}
            />
            <FilterChip
              label={gender ? (GENDER_LABELS[gender] ?? gender) : 'Gender'}
              selected={Boolean(gender)}
              rightIcon="chevron-down"
              onPress={() => setActiveSheet('gender')}
            />
            <FilterChip
              label={LEVEL_LABELS[level] ?? level}
              selected={level !== 'SENIOR_SECONDARY'}
              rightIcon="chevron-down"
              onPress={() => setActiveSheet('level')}
            />
          </ScrollView>

          <View style={styles.resultBar}>
            <ThemedText variant="caption" themeColor="textSecondary" style={styles.tabular}>
              {loading
                ? 'Searching...'
                : pagination
                  ? `Showing ${items.length} of ${pagination.total.toLocaleString('en-IN')}`
                  : ''}
            </ThemedText>
            {hasActiveFilters ? (
              <Pressable accessibilityRole="button" onPress={clearFilters} hitSlop={8}>
                <ThemedText variant="caption" style={{ color: theme.primary }}>
                  Clear filters
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>

      <FlatList
        data={loading || error ? [] : items}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xl },
        ]}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (pagination?.hasNextPage && !loadingMore && !loading && !loadMoreError) {
            fetchMoreInstitutions(pagination.page + 1);
          }
        }}
        ListEmptyComponent={
          <View style={styles.constrained}>
            {loading ? (
              <FlatListRowsSkeleton rows={7} />
            ) : error ? (
              <ErrorState message={error} onRetry={reloadFirstPage} />
            ) : (
              <EmptyState
                icon="building"
                title="No matching schools"
                message="Try clearing a filter or selecting a different state or district."
                actionLabel={hasActiveFilters ? 'Clear filters' : undefined}
                onAction={hasActiveFilters ? clearFilters : undefined}
              />
            )}
          </View>
        }
        ListFooterComponent={
          !loading && !error ? (
            <View style={styles.footer}>
              {loadingMore ? (
                <FlatListRowsSkeleton rows={2} />
              ) : loadMoreError && pagination ? (
                <View style={styles.loadMoreError}>
                  <ThemedText selectable variant="caption" style={{ color: theme.danger }}>
                    {loadMoreError}
                  </ThemedText>
                  <Button
                    title="Retry loading more"
                    variant="outline"
                    size="sm"
                    onPress={() => fetchMoreInstitutions(pagination.page + 1)}
                  />
                </View>
              ) : pagination?.hasNextPage ? (
                <Button
                  title="Load more schools"
                  variant="outline"
                  size="sm"
                  onPress={() => fetchMoreInstitutions(pagination.page + 1)}
                />
              ) : null}
            </View>
          ) : undefined
        }
        renderItem={({ item, index }) => (
          <View style={styles.rowWrap}>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/(app)/higher-education/institution/[id]',
                  params: { id: item.id, name: item.name },
                })
              }
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: pressed ? theme.surfaceMuted : 'transparent',
                },
              ]}>
              <View style={styles.cardTitleBlock}>
                <ThemedText variant="bodyMedium" numberOfLines={2}>
                  {item.name}
                </ThemedText>
                <ThemedText variant="caption" themeColor="textSecondary" numberOfLines={1}>
                  {[
                    item.districtName ?? item.rawDistrictName,
                    item.regionName,
                    item.boardName,
                    LEVEL_LABELS[item.educationLevel] ?? item.educationLevel,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </ThemedText>
              </View>
              <AppIcon name="chevron-right" size={18} color={theme.textMuted} />
            </Pressable>
            {index < items.length - 1 ? (
              <View style={[styles.rowDivider, { backgroundColor: theme.border }]} />
            ) : null}
          </View>
        )}
      />

      {activeSheetConfig ? (
        <OptionSheet
          isPresented
          title={activeSheetConfig.title}
          options={activeSheetConfig.options}
          selectedValue={activeSheetConfig.selectedValue}
          searchable={activeSheetConfig.searchable}
          searchPlaceholder={activeSheetConfig.searchPlaceholder}
          includeAllLabel={activeSheetConfig.includeAllLabel}
          onSelect={activeSheetConfig.onSelect}
          onDismiss={() => setActiveSheet(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  comingSoonWrap: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
  },
  controlsOuter: {
    width: '100%',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  constrained: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.sm,
  },
  filterRow: {
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  resultBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 20,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xs,
  },
  rowWrap: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.xs,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  cardTitleBlock: {
    flex: 1,
    gap: 3,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
  },
  footer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingVertical: Spacing.base,
    alignItems: 'center',
  },
  loadMoreError: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
