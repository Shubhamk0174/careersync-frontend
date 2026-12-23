import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppIcon, type AppIconName } from './app-icon';
import { ThemedText } from './themed-text';

export function FilterChip({
  label,
  selected = false,
  leftIcon,
  rightIcon,
  tone = 'primary',
  onPress,
}: {
  label: string;
  selected?: boolean;
  leftIcon?: AppIconName;
  rightIcon?: AppIconName;
  tone?: 'primary' | 'accent';
  onPress?: () => void;
}) {
  const theme = useTheme();
  const activeBg = tone === 'accent' ? theme.accentTint : theme.surfaceSelected;
  const activeColor = tone === 'accent' ? theme.accentText : theme.primary;
  const activeBorder = tone === 'accent' ? theme.accent : theme.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      disabled={!onPress}
      onPress={() => {
        if (!onPress) return;
        if (process.env.EXPO_OS !== 'web') {
          Haptics.selectionAsync().catch(() => {});
        }
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? activeBg : theme.surface,
          borderColor: selected ? activeBorder : theme.border,
          borderWidth: selected ? 1.5 : 1,
          opacity: pressed && onPress ? 0.8 : 1,
        },
      ]}>
      {leftIcon ? (
        <AppIcon name={leftIcon} size={14} color={selected ? activeColor : theme.textSecondary} />
      ) : null}
      <ThemedText
        variant="subheadMedium"
        numberOfLines={1}
        style={{ color: selected ? activeColor : theme.text }}>
        {label}
      </ThemedText>
      {rightIcon ? (
        <AppIcon name={rightIcon} size={14} color={selected ? activeColor : theme.textSecondary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
});
