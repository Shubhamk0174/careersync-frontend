import { BottomSheet } from '@expo/ui';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface CountryOption {
  code: string;
  dialCode: string;
  name: string;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: 'IN', dialCode: '+91', name: 'India' },
  { code: 'US', dialCode: '+1', name: 'United States / Canada' },
  { code: 'GB', dialCode: '+44', name: 'United Kingdom' },
  { code: 'AE', dialCode: '+971', name: 'United Arab Emirates' },
  { code: 'SG', dialCode: '+65', name: 'Singapore' },
  { code: 'AU', dialCode: '+61', name: 'Australia' },
  { code: 'DE', dialCode: '+49', name: 'Germany' },
];

export function CountryCodeSheet({
  isPresented,
  selectedDialCode,
  onSelect,
  onDismiss,
}: {
  isPresented: boolean;
  selectedDialCode: string;
  onSelect: (country: CountryOption) => void;
  onDismiss: () => void;
}) {
  const theme = useTheme();

  return (
    <BottomSheet
      isPresented={isPresented}
      onDismiss={onDismiss}
      snapPoints={['half']}
      containerColor={theme.background}
      contentPadding={{ top: Spacing.sm, bottom: Spacing.xl, left: Spacing.lg, right: Spacing.lg }}>
      <View style={styles.sheetContainer}>
        <View style={styles.sheetHeader}>
          <ThemedText variant="headline">Select country code</ThemedText>
        </View>

        <View style={styles.list}>
          {COUNTRY_OPTIONS.map((item, idx) => {
            const isSelected = item.dialCode === selectedDialCode;
            return (
              <Pressable
                key={item.code}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  if (process.env.EXPO_OS !== 'web') {
                    Haptics.selectionAsync().catch(() => {});
                  }
                  onSelect(item);
                  onDismiss();
                }}
                style={({ pressed }) => [
                  styles.row,
                  {
                    backgroundColor: isSelected
                      ? theme.surfaceSelected
                      : pressed
                        ? theme.surfaceMuted
                        : 'transparent',
                    borderBottomWidth: idx < COUNTRY_OPTIONS.length - 1 ? StyleSheet.hairlineWidth : 0,
                    borderBottomColor: theme.border,
                  },
                ]}>
                <View style={styles.rowText}>
                  <ThemedText variant="bodyMedium">{item.name}</ThemedText>
                  <ThemedText variant="subhead" themeColor="textSecondary">
                    {item.dialCode}
                  </ThemedText>
                </View>

                {isSelected ? <AppIcon name="check" size={18} color={theme.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetContainer: {
    gap: Spacing.md,
    width: '100%',
  },
  sheetHeader: {
    paddingVertical: Spacing.xs,
  },
  list: {
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 50,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  rowText: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
