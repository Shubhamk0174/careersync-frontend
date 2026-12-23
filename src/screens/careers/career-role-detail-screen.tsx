import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { careersApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { CareerRoleDetail } from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { BookmarkButton } from '@/components/bookmark-button';
import { ScreenHeader } from '@/components/screen-header';
import { DetailPanelSkeleton } from '@/components/skeleton';
import { ErrorState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function DetailRow({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.detailRow}>
      <ThemedText variant="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText selectable variant="body">
        {value}
      </ThemedText>
    </View>
  );
}

export function CareerRoleDetailScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { slug, title } = useLocalSearchParams<{ slug: string; title?: string }>();

  const [role, setRole] = useState<CareerRoleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    careersApi
      .getRoleBySlug(slug)
      .then((data) => {
        if (!cancelled) {
          setRole(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError ? err.message : 'Could not load role details.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, reloadKey]);

  const loadRole = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScreenHeader
        title={role?.title ?? title ?? 'Role Details'}
        subtitle={role?.sectorType.replaceAll('_', ' ')}
        rightElement={
          role ? (
            <BookmarkButton compact entityType="CAREER_ROLE" entityId={role.id} note={role.title} />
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
            <DetailPanelSkeleton />
          ) : error || !role ? (
            <ErrorState message={error ?? 'Role not found.'} onRetry={loadRole} />
          ) : (
            <>
              <View
                style={[
                  styles.panel,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}>
                <ThemedText selectable variant="title">
                  {role.title}
                </ThemedText>

                <View style={styles.badges}>
                  <View style={[styles.badge, { backgroundColor: theme.primaryTint }]}>
                    <ThemedText variant="caption" style={{ color: theme.primary }}>
                      {role.sectorType}
                    </ThemedText>
                  </View>
                  {role.shortCode ? (
                    <View style={[styles.badge, { backgroundColor: theme.accentTint }]}>
                      <ThemedText variant="caption" style={{ color: theme.accentText }}>
                        {role.shortCode}
                      </ThemedText>
                    </View>
                  ) : null}
                  {role.minQualificationStageCode ? (
                    <View style={[styles.badge, { backgroundColor: theme.surfaceMuted }]}>
                      <ThemedText variant="caption" themeColor="textSecondary">
                        Min stage: {role.minQualificationStageCode.replaceAll('_', ' ')}
                      </ThemedText>
                    </View>
                  ) : null}
                </View>

                <View style={[styles.divider, { borderTopColor: theme.border }]}>
                  <DetailRow label="SUMMARY" value={role.summary} />
                  <DetailRow label="TYPICAL QUALIFICATION" value={role.typicalQualification} />
                  <DetailRow label="RESEARCH DOMAIN" value={role.researchDomain} />
                  <DetailRow label="RECRUITING BODY" value={role.recruitingOrg} />
                  <DetailRow label="SERVICE GROUP" value={role.serviceGroup} />
                  {role.engineeringBranches.length > 0 ? (
                    <DetailRow
                      label="RELEVANT BRANCHES"
                      value={role.engineeringBranches.join(', ')}
                    />
                  ) : null}
                </View>
              </View>

              {role.exams.length > 0 ? (
                <View style={styles.section}>
                  <ThemedText variant="headline">Exams / Entry Pathways</ThemedText>
                  {role.exams.map((ex) => (
                    <Pressable
                      key={ex.id}
                      onPress={() => router.push('/(app)/careers/exams')}
                      style={[
                        styles.rowCard,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                      ]}>
                      <View style={styles.flex1}>
                        <ThemedText variant="bodyMedium">{ex.name}</ThemedText>
                        <ThemedText variant="caption" themeColor="textSecondary">
                          {ex.conductingBody}
                          {ex.payDisplayText ? ` · Basic pay: ${ex.payDisplayText}` : ''}
                        </ThemedText>
                      </View>
                      <AppIcon name="chevron-right" size={18} color={theme.textMuted} />
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {role.relatedNodes.length > 0 ? (
                <View style={styles.section}>
                  <ThemedText variant="headline">Related Career Tracks</ThemedText>
                  {role.relatedNodes.map((n) => (
                    <Pressable
                      key={n.id}
                      onPress={() =>
                        router.push({
                          pathname: '/(app)/careers/[slug]',
                          params: { slug: n.slug, name: n.name },
                        })
                      }
                      style={[
                        styles.rowCard,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                      ]}>
                      <View style={styles.flex1}>
                        <ThemedText variant="bodyMedium">{n.name}</ThemedText>
                        {n.groupLabel ? (
                          <ThemedText variant="caption" themeColor="textSecondary">
                            {n.groupLabel}
                          </ThemedText>
                        ) : null}
                      </View>
                      <AppIcon name="chevron-right" size={18} color={theme.textMuted} />
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <BookmarkButton entityType="CAREER_ROLE" entityId={role.id} note={role.title} />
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
  panel: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.base,
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  badge: { paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radius.full },
  divider: {
    paddingTop: Spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.md,
  },
  detailRow: { gap: 2 },
  section: { gap: Spacing.sm },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.base,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  flex1: { flex: 1, gap: 2 },
});
