import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

import { Motion, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppIcon, type AppIconName } from './app-icon';
import { ThemedText } from './themed-text';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: AppIconName;
  rightIcon?: AppIconName;
  leftElement?: ReactNode;
  haptic?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

const sizeStyles: Record<ButtonSize, { minHeight: number; paddingHorizontal: number; gap: number }> = {
  sm: { minHeight: 44, paddingHorizontal: Spacing.base, gap: Spacing.xs },
  md: { minHeight: 50, paddingHorizontal: Spacing.lg, gap: Spacing.sm },
  lg: { minHeight: 54, paddingHorizontal: Spacing.xl, gap: Spacing.sm },
};

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  leftElement,
  haptic = true,
  accessibilityLabel,
  style,
  onPress,
}: ButtonProps) {
  const theme = useTheme();
  const [pressed, setPressed] = useState(false);

  const isDisabled = disabled || loading;

  const variantPalette: Record<
    ButtonVariant,
    { bg: string; pressedBg: string; borderColor?: string; textColor: string }
  > = {
    primary: {
      bg: theme.primary,
      pressedBg: theme.primaryPressed,
      textColor: theme.onPrimary,
    },
    secondary: {
      bg: theme.primaryTint,
      pressedBg: theme.surfaceSelected,
      textColor: theme.primary,
    },
    outline: {
      bg: theme.surface,
      pressedBg: theme.surfaceMuted,
      borderColor: theme.border,
      textColor: theme.text,
    },
    ghost: {
      bg: 'transparent',
      pressedBg: theme.surfaceMuted,
      textColor: theme.textSecondary,
    },
  };

  const palette = variantPalette[variant];
  const dims = sizeStyles[size];

  const handlePress = () => {
    if (isDisabled || !onPress) return;
    if (haptic && process.env.EXPO_OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={handlePress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      pressRetentionOffset={16}
      style={style}>
      <Animated.View
        style={[
          styles.base,
          {
            minHeight: dims.minHeight,
            paddingHorizontal: dims.paddingHorizontal,
            gap: dims.gap,
            backgroundColor: pressed && !isDisabled ? palette.pressedBg : palette.bg,
            borderColor: palette.borderColor ?? 'transparent',
            borderWidth: palette.borderColor ? 1 : 0,
            opacity: isDisabled ? 0.52 : 1,
            transitionProperty: 'transform',
            transitionDuration: `${Motion.fast}ms`,
            transitionTimingFunction: EASE_OUT,
          },
          pressed && !isDisabled && styles.pressed,
        ]}>
        {loading ? (
          <ActivityIndicator color={palette.textColor} size="small" />
        ) : (
          <>
            {leftElement ? <View style={styles.slot}>{leftElement}</View> : null}
            {leftIcon ? <AppIcon name={leftIcon} size={18} color={palette.textColor} /> : null}
            <ThemedText
              variant={size === 'sm' ? 'subheadMedium' : 'bodyMedium'}
              numberOfLines={1}
              style={{ color: palette.textColor }}>
              {title}
            </ThemedText>
            {rightIcon ? <AppIcon name={rightIcon} size={18} color={palette.textColor} /> : null}
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingVertical: Spacing.md,
    transform: [{ scale: 1 }],
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  slot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
