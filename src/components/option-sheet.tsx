import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { SlideInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Motion, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppIcon } from './app-icon';
import { ThemedText } from './themed-text';

export interface SheetOption {
  value: string;
  label: string;
  subtitle?: string;
}

export function OptionSheet({
  isPresented,
  title,
  options,
  selectedValue,
  searchable = false,
  searchPlaceholder = 'Search...',
  includeAllLabel,
  onSelect,
  onDismiss,
}: {
  isPresented: boolean;
  title: string;
  options: SheetOption[];
  selectedValue: string | null;
  searchable?: boolean;
  searchPlaceholder?: string;
  includeAllLabel?: string;
  onSelect: (value: string | null) => void;
  onDismiss: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { height: windowHeight } = useWindowDimensions();
  const [query, setQuery] = useState('');

  const filteredCount = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return options.length;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(trimmed) ||
        (o.subtitle?.toLowerCase().includes(trimmed) ?? false)
    ).length;
  }, [options, query]);

  const data = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const base: SheetOption[] =
      includeAllLabel && !trimmed ? [{ value: '__ALL__', label: includeAllLabel }] : [];
    const filtered = trimmed
      ? options.filter(
          (o) =>
            o.label.toLowerCase().includes(trimmed) ||
            (o.subtitle?.toLowerCase().includes(trimmed) ?? false)
        )
      : options;
    return [...base, ...filtered];
  }, [includeAllLabel, options, query]);

  const handleClose = () => {
    setQuery('');
    onDismiss();
  };

  if (!isPresented) {
    return null;
  }

  const sheetSizing = searchable
    ? { height: Math.min(Math.round(windowHeight * 0.72), 620) }
    : { maxHeight: Math.round(windowHeight * 0.6) };

  const bottomPadding = Math.max(insets.bottom, Spacing.base);

  return (
    <Modal
      visible={isPresented}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { backgroundColor: theme.overlayBackdrop }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filter sheet"
          style={styles.backdrop}
          onPress={handleClose}
        />

        <Animated.View
          entering={reducedMotion ? undefined : SlideInDown.duration(Motion.base)}
          style={[
            styles.sheet,
            sheetSizing,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              boxShadow: Shadows.raised,
            },
          ]}>
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />
          </View>

          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View style={styles.headerText}>
              <ThemedText variant="headline" numberOfLines={1}>
                {title}
              </ThemedText>
              {searchable ? (
                <ThemedText variant="caption" themeColor="textSecondary" style={styles.tabular}>
                  {filteredCount} {filteredCount === 1 ? 'option' : 'options'}
                </ThemedText>
              ) : null}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={8}
              onPress={handleClose}
              style={({ pressed }) => [
                styles.closeBtn,
                {
                  backgroundColor: pressed ? theme.border : theme.surfaceMuted,
                },
              ]}>
              <AppIcon name="close" size={16} color={theme.textSecondary} />
            </Pressable>
          </View>

          {searchable ? (
            <View style={styles.searchSection}>
              <View
                style={[
                  styles.searchBox,
                  {
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.border,
                  },
                ]}>
                <AppIcon name="search" size={16} color={theme.textSecondary} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={searchPlaceholder}
                  placeholderTextColor={theme.textMuted}
                  selectionColor={theme.primary}
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  style={[styles.searchInput, Typography.body, { color: theme.text }]}
                />
                {query.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    hitSlop={8}
                    onPress={() => setQuery('')}
                    style={[styles.clearBtn, { backgroundColor: theme.borderStrong }]}>
                    <AppIcon name="close" size={11} color={theme.surface} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          <FlatList
            data={data}
            keyExtractor={(item) => item.value}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            style={searchable ? styles.listFill : styles.listAuto}
            contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <AppIcon name="search" size={24} color={theme.textMuted} />
                <ThemedText variant="subheadMedium" themeColor="textSecondary">
                  No matches for &ldquo;{query.trim()}&rdquo;
                </ThemedText>
                <Pressable accessibilityRole="button" onPress={() => setQuery('')} hitSlop={8}>
                  <ThemedText variant="subheadMedium" style={{ color: theme.primary }}>
                    Clear search
                  </ThemedText>
                </Pressable>
              </View>
            }
            renderItem={({ item, index }) => {
              const isAll = item.value === '__ALL__';
              const isSelected = isAll ? selectedValue === null : item.value === selectedValue;
              const isLast = index === data.length - 1;
              return (
                <View>
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected, selected: isSelected }}
                    onPress={() => {
                      if (process.env.EXPO_OS !== 'web') {
                        Haptics.selectionAsync().catch(() => {});
                      }
                      onSelect(isAll ? null : item.value);
                      handleClose();
                    }}
                    style={({ pressed }) => [
                      styles.row,
                      {
                        backgroundColor: isSelected
                          ? theme.surfaceSelected
                          : pressed
                            ? theme.surfaceMuted
                            : 'transparent',
                      },
                    ]}>
                    <View style={styles.rowText}>
                      <ThemedText
                        variant={isSelected ? 'bodyMedium' : 'body'}
                        numberOfLines={1}
                        style={isSelected ? { color: theme.primary } : undefined}>
                        {item.label}
                      </ThemedText>
                      {item.subtitle ? (
                        <ThemedText variant="caption" themeColor="textSecondary" numberOfLines={1}>
                          {item.subtitle}
                        </ThemedText>
                      ) : null}
                    </View>

                    {isSelected ? (
                      <AppIcon name="check-circle" size={22} color={theme.primary} />
                    ) : (
                      <View style={[styles.radioRing, { borderColor: theme.borderStrong }]} />
                    )}
                  </Pressable>
                  {!isLast ? (
                    <View
                      style={[
                        styles.rowDivider,
                        {
                          backgroundColor: isAll ? theme.borderStrong : theme.border,
                          opacity: isAll ? 0.55 : 0.7,
                        },
                      ]}
                    />
                  ) : null}
                </View>
              );
            }}
          />
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderTopLeftRadius: Radius.xl + 4,
    borderTopRightRadius: Radius.xl + 4,
    borderCurve: 'continuous',
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: Spacing.md - 2,
    paddingBottom: Spacing.xs,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: Radius.full,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchSection: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    minHeight: 40,
    paddingVertical: Spacing.xs,
  },
  clearBtn: {
    width: 20,
    height: 20,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listFill: {
    flex: 1,
  },
  listAuto: {
    flexGrow: 0,
    flexShrink: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    gap: Spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  radioRing: {
    width: 20,
    height: 20,
    borderRadius: Radius.full,
    borderWidth: 1.5,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: Spacing.md,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl,
    gap: Spacing.sm,
  },
});
