import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { higherEdApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { InstitutionDetail } from '@/api/types';
import { BookmarkButton } from '@/components/bookmark-button';
import { Button } from '@/components/button';
import { ScreenHeader } from '@/components/screen-header';
import { DetailPanelSkeleton } from '@/components/skeleton';
import { ErrorState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function InfoRow({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <ThemedText variant="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText selectable variant="body">
        {value}
      </ThemedText>
    </View>
  );
}

export function InstitutionDetailScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();

  const [detail, setDetail] = useState<InstitutionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    higherEdApi
      .getInstitutionById(id)
      .then((data) => {
        if (!cancelled) {
          setDetail(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError ? err.message : 'Could not load school details.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const loadDetail = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  const openUrl = async (url: string) => {
    setLinkError(null);
    const trimmed = url.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      setLinkError('This link is not in a valid web URL format.');
      return;
    }
    try {
      await WebBrowser.openBrowserAsync(trimmed);
    } catch {
      try {
        await Linking.openURL(trimmed);
      } catch {
        setLinkError('Could not open this link on your device.');
      }
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScreenHeader
        title={detail?.name ?? name ?? 'School Details'}
        subtitle={detail ? `${detail.boardName} · ${detail.regionName}` : undefined}
        rightElement={
          id ? (
            <BookmarkButton compact entityType="INSTITUTION" entityId={id} note={detail?.name} />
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
          ) : error || !detail ? (
            <ErrorState message={error ?? 'Institution not found.'} onRetry={loadDetail} />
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
                  {detail.name}
                </ThemedText>

                <View style={styles.badgesRow}>
                  <View style={[styles.badge, { backgroundColor: theme.primaryTint }]}>
                    <ThemedText variant="caption" style={{ color: theme.primary }}>
                      {detail.boardName}
                    </ThemedText>
                  </View>
                  <View style={[styles.badge, { backgroundColor: theme.surfaceMuted }]}>
                    <ThemedText variant="caption" themeColor="textSecondary">
                      {detail.educationLevel.replaceAll('_', ' ')}
                    </ThemedText>
                  </View>
                  <View style={[styles.badge, { backgroundColor: theme.surfaceMuted }]}>
                    <ThemedText variant="caption" themeColor="textSecondary">
                      Gender: {detail.genderType === 'UNKNOWN' ? 'Not specified' : detail.genderType}
                    </ThemedText>
                  </View>
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor:
                          detail.streamDataStatus === 'CONFIRMED'
                            ? theme.successTint
                            : theme.accentTint,
                      },
                    ]}>
                    <ThemedText
                      variant="caption"
                      style={{
                        color:
                          detail.streamDataStatus === 'CONFIRMED'
                            ? theme.success
                            : theme.accentText,
                      }}>
                      {detail.streamDataStatus === 'CONFIRMED'
                        ? 'Streams verified'
                        : 'Streams pending verification'}
                    </ThemedText>
                  </View>
                </View>

                <View style={[styles.divider, { borderTopColor: theme.border }]}>
                  <InfoRow label="ADDRESS" value={detail.address} />
                  <InfoRow
                    label="DISTRICT / STATE"
                    value={[detail.districtName ?? detail.rawDistrictName, detail.regionName]
                      .filter(Boolean)
                      .join(', ')}
                  />
                  <InfoRow label="PRINCIPAL / HEAD" value={detail.principalName} />
                  <InfoRow label="AFFILIATION NO." value={detail.externalId} />
                  <InfoRow label="SCHOOL CODE" value={detail.schoolCode} />
                </View>
              </View>

              <View style={styles.actions}>
                {linkError ? (
                  <ThemedText selectable variant="caption" style={{ color: theme.danger }}>
                    {linkError}
                  </ThemedText>
                ) : null}
                <BookmarkButton
                  entityType="INSTITUTION"
                  entityId={detail.id}
                  note={detail.name}
                />
                {detail.websiteUrl ? (
                  <Button
                    title="Open School Website"
                    variant="primary"
                    leftIcon="globe"
                    onPress={() => openUrl(detail.websiteUrl!)}
                  />
                ) : null}
                {detail.sourceUrl ? (
                  <Button
                    title="View CBSE SARAS Record"
                    variant="outline"
                    leftIcon="external-link"
                    onPress={() => openUrl(detail.sourceUrl!)}
                  />
                ) : null}
              </View>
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
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  divider: {
    paddingTop: Spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.md,
  },
  infoRow: {
    gap: 2,
  },
  actions: {
    gap: Spacing.sm,
  },
});
