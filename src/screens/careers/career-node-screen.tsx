import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { careersApi, exploreApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { CareerNodeDetail, CareerNodeDetailsResponse } from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { BookmarkButton } from '@/components/bookmark-button';
import { ScreenHeader } from '@/components/screen-header';
import { GroupedListSkeleton } from '@/components/skeleton';
import { EmptyState, ErrorState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function CareerNodeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { slug, name } = useLocalSearchParams<{ slug: string; name?: string }>();

  const [node, setNode] = useState<CareerNodeDetail | null>(null);
  const [details, setDetails] = useState<CareerNodeDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    (async () => {
      try {
        const nodeData = await careersApi.getNodeBySlug(slug);
        if (cancelled) return;
        setNode(nodeData);
        setError(null);
        if (nodeData.hasDetails) {
          const detailData = await careersApi.getNodeDetails(slug);
          if (!cancelled) setDetails(detailData);
        } else {
          setDetails(null);
        }
        exploreApi
          .saveExplorationState({
            pillarCode: 'CAREER_OPTIONS',
            selectedPath: { careerNodeSlug: nodeData.slug, careerNodeName: nodeData.name },
            lastStep: nodeData.hasChildren ? 'EXPLORE_SUBTRACK' : 'VIEW_ROLES',
          })
          .catch(() => {});
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Could not load career details.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, reloadKey]);

  const loadNode = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  const branchGovt = (node?.branchGuides ?? []).filter((g) => g.type === 'government_orgs');
  const branchRoles = (node?.branchGuides ?? []).filter((g) => g.type === 'major_roles');

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScreenHeader
        title={node?.name ?? name ?? 'Career Path'}
        subtitle={
          node
            ? [
                node.roleCount > 0 ? `${node.roleCount} roles` : null,
                node.hasChildren ? `${node.childCount} sub-paths` : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Career explorer'
            : undefined
        }
        rightElement={
          node ? (
            <BookmarkButton compact entityType="CAREER_NODE" entityId={node.id} note={node.name} />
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
          {loading ? (
            <GroupedListSkeleton rows={6} />
          ) : error || !node ? (
            <ErrorState message={error ?? 'Career option not found.'} onRetry={loadNode} />
          ) : (
            <>
              {node.breadcrumbs.length > 1 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.breadcrumbs}>
                  {node.breadcrumbs.map((crumb, idx) => {
                    const isLast = idx === node.breadcrumbs.length - 1;
                    return (
                      <View key={crumb.id} style={styles.crumbItem}>
                        <Pressable
                          disabled={isLast}
                          onPress={() => {
                            if (idx === node.breadcrumbs.length - 2 && router.canGoBack()) {
                              router.back();
                              return;
                            }
                            router.navigate({
                              pathname: '/(app)/careers/[slug]',
                              params: { slug: crumb.slug, name: crumb.name },
                            });
                          }}>
                          <ThemedText
                            variant="caption"
                            style={{ color: isLast ? theme.text : theme.primary }}>
                            {crumb.name}
                          </ThemedText>
                        </Pressable>
                        {!isLast ? (
                          <AppIcon name="chevron-right" size={12} color={theme.textMuted} />
                        ) : null}
                      </View>
                    );
                  })}
                </ScrollView>
              ) : null}

              {node.stageGuidance?.nextStepHint ? (
                <View style={[styles.guidanceNote, { backgroundColor: theme.surfaceMuted }]}>
                  <AppIcon name="info" size={16} color={theme.primary} />
                  <View style={styles.flex1}>
                    <ThemedText variant="caption" style={{ color: theme.primary }}>
                      Next step
                    </ThemedText>
                    <ThemedText variant="subhead">{node.stageGuidance.nextStepHint}</ThemedText>
                  </View>
                </View>
              ) : null}

              {node.description ? (
                <ThemedText variant="body" themeColor="textSecondary">
                  {node.description}
                </ThemedText>
              ) : null}

              {node.children.length > 0 ? (
                <View style={styles.section}>
                  <ThemedText variant="subheadMedium" themeColor="textSecondary">
                    Sub-tracks
                  </ThemedText>
                  <View
                    style={[
                      styles.group,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}>
                    {node.children.map((child, idx) => (
                      <View key={child.id}>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            if (process.env.EXPO_OS !== 'web') {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                            }
                            router.push({
                              pathname: '/(app)/careers/[slug]',
                              params: { slug: child.slug, name: child.name },
                            });
                          }}
                          style={({ pressed }) => [
                            styles.row,
                            { backgroundColor: pressed ? theme.surfaceMuted : 'transparent' },
                          ]}>
                          <View style={styles.rowBody}>
                            <ThemedText variant="bodyMedium">{child.name}</ThemedText>
                            <ThemedText variant="caption" themeColor="textSecondary">
                              {[
                                child.hasChildren ? `${child.childCount} sub-paths` : null,
                                child.roleCount > 0 ? `${child.roleCount} roles` : null,
                              ]
                                .filter(Boolean)
                                .join(' · ') || 'View track'}
                            </ThemedText>
                          </View>
                          <AppIcon name="chevron-right" size={18} color={theme.textMuted} />
                        </Pressable>
                        {idx < node.children.length - 1 ? (
                          <View style={[styles.divider, { backgroundColor: theme.border }]} />
                        ) : null}
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {details && details.exams.length > 0 ? (
                <View style={styles.section}>
                  <ThemedText variant="subheadMedium" themeColor="textSecondary">
                    Competitive Exams
                  </ThemedText>
                  <View style={styles.examChips}>
                    {details.exams.map((ex) => (
                      <Pressable
                        key={ex.id}
                        onPress={() => router.push('/(app)/careers/exams')}
                        style={[styles.examChip, { backgroundColor: theme.surfaceMuted }]}>
                        <ThemedText variant="caption" style={{ color: theme.text }}>
                          {ex.shortName ?? ex.name}
                          {ex.payDisplayText ? ` · ${ex.payDisplayText}` : ''}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

              {details && details.groups.length > 0 ? (
                <View style={styles.section}>
                  {details.groups.map((group) => (
                    <View key={group.label} style={styles.groupBlock}>
                      <ThemedText variant="subheadMedium" themeColor="textSecondary">
                        {group.label}
                      </ThemedText>
                      <View
                        style={[
                          styles.group,
                          { backgroundColor: theme.surface, borderColor: theme.border },
                        ]}>
                        {group.roles.map((role, idx) => (
                          <View key={role.id}>
                            <Pressable
                              accessibilityRole="button"
                              onPress={() =>
                                router.push({
                                  pathname: '/(app)/careers/role/[slug]',
                                  params: { slug: role.slug, title: role.title },
                                })
                              }
                              style={({ pressed }) => [
                                styles.row,
                                { backgroundColor: pressed ? theme.surfaceMuted : 'transparent' },
                              ]}>
                              <View style={styles.rowBody}>
                                <ThemedText variant="bodyMedium">{role.title}</ThemedText>
                                {role.summary ||
                                role.researchDomain ||
                                role.typicalQualification ||
                                role.recruitingOrg ? (
                                  <ThemedText
                                    variant="caption"
                                    themeColor="textSecondary"
                                    numberOfLines={2}>
                                    {role.summary ??
                                      role.researchDomain ??
                                      role.typicalQualification ??
                                      role.recruitingOrg}
                                  </ThemedText>
                                ) : null}
                              </View>
                              <AppIcon name="chevron-right" size={18} color={theme.textMuted} />
                            </Pressable>
                            {idx < group.roles.length - 1 ? (
                              <View style={[styles.divider, { backgroundColor: theme.border }]} />
                            ) : null}
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              {branchGovt.length > 0 ? (
                <View style={styles.section}>
                  <ThemedText variant="subheadMedium" themeColor="textSecondary">
                    Government Jobs by Branch
                  </ThemedText>
                  <View
                    style={[
                      styles.group,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}>
                    {branchGovt.map((g, idx) => (
                      <View key={`govt-${g.branch}-${idx}`}>
                        <View style={styles.branchRow}>
                          <ThemedText variant="subheadMedium">{g.branch}</ThemedText>
                          <ThemedText variant="caption" themeColor="textSecondary">
                            {g.items}
                          </ThemedText>
                        </View>
                        {idx < branchGovt.length - 1 ? (
                          <View style={[styles.divider, { backgroundColor: theme.border }]} />
                        ) : null}
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {branchRoles.length > 0 ? (
                <View style={styles.section}>
                  <ThemedText variant="subheadMedium" themeColor="textSecondary">
                    Major Roles by Branch
                  </ThemedText>
                  <View
                    style={[
                      styles.group,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}>
                    {branchRoles.map((g, idx) => (
                      <View key={`role-${g.branch}-${idx}`}>
                        <View style={styles.branchRow}>
                          <ThemedText variant="subheadMedium">{g.branch}</ThemedText>
                          <ThemedText variant="caption" themeColor="textSecondary">
                            {g.items}
                          </ThemedText>
                        </View>
                        {idx < branchRoles.length - 1 ? (
                          <View style={[styles.divider, { backgroundColor: theme.border }]} />
                        ) : null}
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {node.children.length === 0 && !node.hasDetails ? (
                <>
                  <EmptyState
                    icon="briefcase"
                    title="Detailed guide coming soon"
                    message={`Roles, qualifications, and exam pathways for ${node.name} are being added.`}
                  />
                  <BookmarkButton entityType="CAREER_NODE" entityId={node.id} note={node.name} />
                </>
              ) : null}
            </>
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
    gap: Spacing.lg,
  },
  breadcrumbs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  crumbItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  guidanceNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  flex1: { flex: 1 },
  section: { gap: Spacing.sm },
  groupBlock: { gap: Spacing.sm, marginBottom: Spacing.sm },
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
  branchRow: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    gap: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.base,
  },
  examChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  examChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
});
