import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Shadows, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import type { UserRoleChoice } from '@/utils/storage';

interface RoleOption {
  id: UserRoleChoice;
  title: string;
  icon: AppIconName;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'student',
    title: 'Student',
    icon: 'student',
  },
  {
    id: 'parent',
    title: 'Parent',
    icon: 'parent',
  },
];

export function RoleScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { selectedRole, chooseRole } = useAuth();
  const [choice, setChoice] = useState<UserRoleChoice | null>(selectedRole);

  const handleSelect = (id: UserRoleChoice) => {
    setChoice(id);
    if (process.env.EXPO_OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const handleContinue = () => {
    if (!choice) return;
    if (choice === 'student') {
      chooseRole('student');
      router.push('/(auth)/login');
      return;
    }
    router.push('/(onboarding)/parent-coming-soon');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={styles.main}>
        <View style={styles.inner}>
          <ThemedText variant="title">Are you a student or parent?</ThemedText>

          <View style={styles.optionsGrid}>
            {ROLE_OPTIONS.map((option) => {
              const isSelected = choice === option.id;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={option.title}
                  onPress={() => handleSelect(option.id)}
                  style={({ pressed }) => [
                    styles.optionCard,
                    {
                      backgroundColor: isSelected ? theme.surfaceSelected : theme.surface,
                      borderColor: isSelected ? theme.primary : theme.border,
                      borderWidth: isSelected ? 1.5 : 1,
                      boxShadow: isSelected ? Shadows.raised : Shadows.card,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}>
                  <View
                    style={[
                      styles.checkBadge,
                      {
                        borderColor: isSelected ? theme.primary : theme.borderStrong,
                        backgroundColor: isSelected ? theme.primary : 'transparent',
                      },
                    ]}>
                    {isSelected ? <AppIcon name="check" size={12} color={theme.onPrimary} /> : null}
                  </View>

                  <AppIcon
                    name={option.icon}
                    size={36}
                    color={isSelected ? theme.primary : theme.text}
                  />

                  <ThemedText variant="headline">{option.title}</ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.lg,
          },
        ]}>
        <View style={styles.footerInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={12}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(onboarding)');
              }
            }}
            style={({ pressed }) => [styles.backLink, pressed && { opacity: 0.6 }]}>
            <AppIcon name="arrow-left" size={16} color={theme.textSecondary} />
            <ThemedText variant="subheadMedium" themeColor="textSecondary">
              Back
            </ThemedText>
          </Pressable>

          <Button
            title="Continue"
            rightIcon="arrow-right"
            disabled={!choice}
            onPress={handleContinue}
            style={styles.continueBtn}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  main: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.xl,
  },
  optionsGrid: {
    flexDirection: 'row',
    gap: Spacing.base,
  },
  optionCard: {
    flex: 1,
    minHeight: 168,
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.base,
    position: 'relative',
  },
  checkBadge: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    width: 22,
    height: 22,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.base,
    alignItems: 'center',
  },
  footerInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 44,
    paddingRight: Spacing.base,
  },
  continueBtn: {
    minWidth: 140,
  },
});
