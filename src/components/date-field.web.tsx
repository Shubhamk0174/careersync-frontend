import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppIcon } from './app-icon';
import type { DateFieldProps } from './date-field';
import { ThemedText } from './themed-text';

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function DateField({
  label,
  value,
  minimumDate,
  maximumDate,
  error,
  onChange,
}: DateFieldProps) {
  const theme = useTheme();
  const isoValue = formatIsoDate(value);
  const minIso = minimumDate ? formatIsoDate(minimumDate) : '1920-01-01';
  const maxIso = maximumDate ? formatIsoDate(maximumDate) : formatIsoDate(new Date());

  return (
    <View style={styles.wrapper}>
      <ThemedText variant="subheadMedium">{label}</ThemedText>
      <View
        style={[
          styles.row,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.danger : theme.border,
          },
        ]}>
        <AppIcon name="calendar" size={18} color={theme.textSecondary} />
        <input
          type="date"
          aria-label={label}
          value={isoValue}
          min={minIso}
          max={maxIso}
          onChange={(e) => {
            const raw = e.target.value;
            if (!raw) return;
            const parsed = new Date(`${raw}T00:00:00`);
            if (!Number.isNaN(parsed.getTime())) {
              onChange(parsed);
            }
          }}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            backgroundColor: 'transparent',
            color: theme.text,
            fontSize: Typography.body.fontSize,
            fontFamily: 'inherit',
          }}
        />
      </View>
      {error ? (
        <ThemedText selectable variant="caption" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 52,
    paddingHorizontal: Spacing.base,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
});
