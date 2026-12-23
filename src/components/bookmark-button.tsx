import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { exploreApi } from '@/api/catalog';
import type { BookmarkEntityType, StudentBookmarkItem } from '@/api/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppIcon } from './app-icon';
import { ThemedText } from './themed-text';

// Collapse simultaneous per-row bookmark lookups into one request per entity type.
const inFlightBookmarks = new Map<BookmarkEntityType, Promise<StudentBookmarkItem[]>>();

function fetchBookmarksShared(entityType: BookmarkEntityType): Promise<StudentBookmarkItem[]> {
  const existing = inFlightBookmarks.get(entityType);
  if (existing) return existing;
  const promise = exploreApi.listBookmarks(entityType).finally(() => {
    inFlightBookmarks.delete(entityType);
  });
  inFlightBookmarks.set(entityType, promise);
  return promise;
}

export function BookmarkButton({
  entityType,
  entityId,
  note,
  compact = false,
  onChanged,
}: {
  entityType: BookmarkEntityType;
  entityId: string;
  note?: string;
  compact?: boolean;
  onChanged?: (saved: boolean) => void;
}) {
  const theme = useTheme();
  const [bookmarkId, setBookmarkId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchBookmarksShared(entityType)
      .then((items) => {
        if (cancelled) return;
        const found = items.find((b) => b.entityId === entityId);
        setBookmarkId(found?.id ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [entityId, entityType]);

  const isSaved = Boolean(bookmarkId);

  const handleToggle = async () => {
    if (busy) return;
    if (process.env.EXPO_OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setBusy(true);
    try {
      if (bookmarkId) {
        await exploreApi.removeBookmark(bookmarkId);
        setBookmarkId(null);
        onChanged?.(false);
      } else {
        const saved = await exploreApi.saveBookmark({
          entityType,
          entityId,
          note: note ?? null,
        });
        setBookmarkId(saved.id);
        onChanged?.(true);
      }
    } catch {
      // Leave current state intact on failure
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isSaved ? 'Remove bookmark' : 'Save bookmark'}
      disabled={busy}
      onPress={handleToggle}
      style={({ pressed }) => [
        compact ? styles.compact : styles.full,
        {
          backgroundColor: isSaved ? theme.primaryTint : theme.surface,
          borderColor: isSaved ? theme.primary : theme.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}>
      {busy ? (
        <ActivityIndicator size="small" color={isSaved ? theme.primary : theme.textSecondary} />
      ) : (
        <>
          <AppIcon
            name={isSaved ? 'bookmark' : 'bookmark-outline'}
            size={18}
            color={isSaved ? theme.primary : theme.text}
          />
          {!compact ? (
            <ThemedText
              variant="subheadMedium"
              style={{ color: isSaved ? theme.primary : theme.text }}>
              {isSaved ? 'Saved' : 'Save'}
            </ThemedText>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  compact: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  full: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    minHeight: 44,
    paddingHorizontal: Spacing.base,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
});
