import '@/global.css';

import { Platform, type TextStyle } from 'react-native';

export const Colors = {
  light: {
    text: '#0F172A',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceMuted: '#F3F6F8',
    surfaceSelected: '#E8FAF4',
    backgroundElement: '#F3F6F8',
    backgroundSelected: '#E8FAF4',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    primary: '#0B8F6F',
    primaryPressed: '#08755B',
    primaryTint: '#E6F7F2',
    onPrimary: '#FFFFFF',
    accent: '#F46B38',
    accentTint: '#FFF0EA',
    accentText: '#C2410C',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    borderFocus: '#0B8F6F',
    danger: '#DC2626',
    dangerTint: '#FEF2F2',
    success: '#0B8F6F',
    successTint: '#E6F7F2',
    overlayBackdrop: 'rgba(15, 23, 42, 0.5)',
  },
  dark: {
    text: '#F3F6FC',
    background: '#0D1218',
    surface: '#161C27',
    surfaceMuted: '#1E2636',
    surfaceSelected: '#122E2B',
    backgroundElement: '#1E2636',
    backgroundSelected: '#122E2B',
    textSecondary: '#94A0B8',
    textMuted: '#68748D',
    primary: '#22D3A6',
    primaryPressed: '#19B890',
    primaryTint: '#122E2B',
    onPrimary: '#06201A',
    accent: '#FF8A4C',
    accentTint: '#2E2019',
    accentText: '#FFAA7A',
    border: '#242D40',
    borderStrong: '#34415C',
    borderFocus: '#22D3A6',
    danger: '#F26B6B',
    dangerTint: '#311B20',
    success: '#22D3A6',
    successTint: '#122E2B',
    overlayBackdrop: 'rgba(2, 6, 23, 0.68)',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type AppTheme = (typeof Colors)['light'] | (typeof Colors)['dark'];

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const Shadows = {
  card: '0 2px 10px rgba(15, 23, 42, 0.05)',
  raised: '0 8px 22px rgba(11, 143, 111, 0.12)',
} as const;

export const Motion = {
  fast: 120,
  base: 220,
  slow: 320,
} as const;

export const Typography = {
  hero: { fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.4 },
  headline: { fontSize: 19, lineHeight: 25, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  bodyMedium: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  subhead: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  subheadMedium: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
} as const satisfies Record<string, TextStyle>;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 560;
