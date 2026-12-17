import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export function ParentComingSoonScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { chooseRole } = useAuth();

  const handleSwitchToStudent = () => {
    chooseRole('student');
    router.replace('/(auth)/login');
  };

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: theme.background,
          paddingTop: insets.top + Spacing.xxxl,
          paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.lg,
        },
      ]}>
      <View style={styles.container}>
        <View style={styles.content}>
          <AppIcon name="parent" size={40} color={theme.text} />

          <ThemedText variant="title" style={styles.centered}>
            Parent portal coming soon
          </ThemedText>

          <ThemedText variant="body" themeColor="textSecondary" style={styles.centered}>
            Student accounts are live now.
          </ThemedText>
        </View>

        <View style={styles.actions}>
          <Button
            title="Continue as Student"
            rightIcon="arrow-right"
            size="lg"
            onPress={handleSwitchToStudent}
          />
          <Button title="Go Back" variant="ghost" size="md" onPress={() => router.back()} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.base,
  },
  centered: {
    textAlign: 'center',
  },
  actions: {
    gap: Spacing.sm,
  },
});
