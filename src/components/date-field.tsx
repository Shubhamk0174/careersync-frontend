import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppIcon } from './app-icon';
import { ThemedText } from './themed-text';

export interface DateFieldProps {
  label: string;
  value: Date;
  minimumDate?: Date;
  maximumDate?: Date;
  error?: string | null;
  onChange: (date: Date) => void;
}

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
  const [showAndroidDialog, setShowAndroidDialog] = useState(false);

  if (Platform.OS === 'ios') {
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
          <View style={styles.labelWithIcon}>
            <AppIcon name="calendar" size={18} color={theme.textSecondary} />
            <ThemedText variant="body">{formatDisplayDate(value)}</ThemedText>
          </View>
          <DateTimePicker
            value={value}
            mode="date"
            display="compact"
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            accentColor={theme.primary}
            onValueChange={(_, selected) => {
              onChange(selected);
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

  return (
    <View style={styles.wrapper}>
      <ThemedText variant="subheadMedium">{label}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${formatDisplayDate(value)}`}
        onPress={() => setShowAndroidDialog(true)}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed ? theme.surfaceMuted : theme.surface,
            borderColor: error ? theme.danger : theme.border,
          },
        ]}>
        <View style={styles.labelWithIcon}>
          <AppIcon name="calendar" size={18} color={theme.textSecondary} />
          <ThemedText variant="body">{formatDisplayDate(value)}</ThemedText>
        </View>
        <ThemedText variant="subheadMedium" style={{ color: theme.primary }}>
          Change
        </ThemedText>
      </Pressable>

      {showAndroidDialog ? (
        <DateTimePicker
          value={value}
          mode="date"
          presentation="dialog"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          accentColor={theme.primary}
          onValueChange={(_, selected) => {
            setShowAndroidDialog(false);
            onChange(selected);
          }}
          onDismiss={() => setShowAndroidDialog(false)}
        />
      ) : null}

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
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: Spacing.base,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  labelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
