import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppIcon } from './app-icon';
import { ThemedText } from './themed-text';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string | null;
  rightElement?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
}

export function ScreenHeader({
  title,
  subtitle,
  rightElement,
  showBack = true,
  onBack,
}: ScreenHeaderProps) {
  const theme = useTheme();

  const handleBack = () => {
    if (process.env.EXPO_OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)');
    }
  };

  return (
    <View style={[styles.outer, { borderBottomColor: theme.border, backgroundColor: theme.background }]}>
      <View style={styles.inner}>
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backBtn,
              {
                backgroundColor: pressed ? theme.surfaceMuted : theme.surface,
                borderColor: theme.border,
              },
            ]}>
            <AppIcon name="arrow-left" size={18} color={theme.text} />
          </Pressable>
        ) : null}

        <View style={styles.titleBlock}>
          <ThemedText variant="headline" numberOfLines={1}>
            {title}
          </ThemedText>
          {subtitle ? (
            <ThemedText variant="caption" themeColor="textSecondary" numberOfLines={1}>
              {subtitle}
            </ThemedText>
          ) : null}
        </View>

        {rightElement ? <View style={styles.rightSlot}>{rightElement}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: 1,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
