import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppIcon, type AppIconName } from './app-icon';
import { Button } from './button';
import { ThemedText } from './themed-text';

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.primary} />
      <ThemedText variant="subhead" themeColor="textSecondary">
        {message}
      </ThemedText>
    </View>
  );
}

export function ErrorState({
  title = 'Could not load data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.dangerTint, borderColor: theme.border },
      ]}>
      <AppIcon name="error" size={28} color={theme.danger} />
      <ThemedText variant="headline" style={styles.centerText}>
        {title}
      </ThemedText>
      <ThemedText selectable variant="subhead" themeColor="textSecondary" style={styles.centerText}>
        {message}
      </ThemedText>
      {onRetry ? (
        <Button title="Try again" variant="secondary" size="sm" onPress={onRetry} />
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon = 'info',
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: AppIconName;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
      ]}>
      <AppIcon name={icon} size={28} color={theme.textSecondary} />
      <ThemedText variant="headline" style={styles.centerText}>
        {title}
      </ThemedText>
      <ThemedText variant="subhead" themeColor="textSecondary" style={styles.centerText}>
        {message}
      </ThemedText>
      {actionLabel && onAction ? (
        <Button title={actionLabel} variant="outline" size="sm" onPress={onAction} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl,
    gap: Spacing.md,
  },
  card: {
    width: '100%',
    padding: Spacing.xl,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  centerText: {
    textAlign: 'center',
  },
});
