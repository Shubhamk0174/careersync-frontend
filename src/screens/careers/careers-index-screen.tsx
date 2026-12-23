import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { careersApi, exploreApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { CareerNodeSummary } from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { ScreenHeader } from '@/components/screen-header';
import { GroupedListSkeleton } from '@/components/skeleton';
import { EmptyState, ErrorState } from '@/components/state-view';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function CareersIndexScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [nodes, setNodes] = useState<CareerNodeSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    careersApi
      .listRootNodes()
      .then((data) => {
        if (!cancelled) {
          setNodes(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Could not load career options.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const loadNodes = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return nodes;
    return nodes.filter((n) => n.name.toLowerCase().includes(q));
  }, [nodes, search]);

  const handleOpenNode = (node: CareerNodeSummary) => {
    if (process.env.EXPO_OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    exploreApi
      .saveExplorationState({
        pillarCode: 'CAREER_OPTIONS',
        selectedPath: { careerNodeSlug: node.slug, careerNodeName: node.name },
        lastStep: 'SELECT_SECTOR',
      })
      .catch(() => {});

    router.push({
      pathname: '/(app)/careers/[slug]',
      params: { slug: node.slug, name: node.name },
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScreenHeader title="Career Options" subtitle="Sectors, tracks & roles" />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(app)/careers/exams')}
            style={({ pressed }) => [
              styles.examRow,
              { backgroundColor: pressed ? theme.border : theme.surfaceMuted },
            ]}>
            <AppIcon name="award" size={20} color={theme.primary} />
            <View style={styles.flex1}>
              <ThemedText variant="subheadMedium">Competitive Exams</ThemedText>
              <ThemedText variant="caption" themeColor="textSecondary">
                UPSC, ESE, SSC JE, RRB JE, GATE, DRDO, ISRO
              </ThemedText>
            </View>
            <AppIcon name="chevron-right" size={18} color={theme.textMuted} />
          </Pressable>

          <TextField
            value={search}
            onChangeText={setSearch}
            placeholder="Filter sectors..."
            autoCorrect={false}
            leftAdornment={<AppIcon name="search" size={16} color={theme.textSecondary} />}
          />

          {loading ? (
            <GroupedListSkeleton rows={7} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadNodes} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon="briefcase"
              title="No matching sectors"
              message="Try a different keyword or clear the search filter."
            />
          ) : (
            <View
              style={[
                styles.group,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              {filtered.map((node, idx) => {
                const isLast = idx === filtered.length - 1;
                const meta = [
                  node.hasChildren
                    ? `${node.childCount} ${node.childCount === 1 ? 'path' : 'paths'}`
                    : null,
                  node.roleCount > 0 ? `${node.roleCount} roles` : null,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <View key={node.id}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => handleOpenNode(node)}
                      style={({ pressed }) => [
                        styles.row,
                        { backgroundColor: pressed ? theme.surfaceMuted : 'transparent' },
                      ]}>
                      <View style={styles.rowBody}>
                        <ThemedText variant="bodyMedium">{node.name}</ThemedText>
                        {meta ? (
                          <ThemedText
                            variant="caption"
                            themeColor="textSecondary"
                            style={styles.tabular}>
                            {meta}
                          </ThemedText>
                        ) : null}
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
  examRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  flex1: { flex: 1, gap: 2 },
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
    minHeight: 56,
  },
  rowBody: { flex: 1, gap: 2 },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.base,
  },
  tabular: { fontVariant: ['tabular-nums'] },
});
