import { Stack } from 'expo-router/stack';
import { useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

export default function AppGroupLayout() {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.background },
        animation: reducedMotion ? 'fade' : 'default',
      }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="higher-education/index" />
      <Stack.Screen name="higher-education/[programId]" />
      <Stack.Screen name="higher-education/institutions" />
      <Stack.Screen name="higher-education/institution/[id]" />
      <Stack.Screen name="careers/index" />
      <Stack.Screen name="careers/[slug]" />
      <Stack.Screen name="careers/role/[slug]" />
      <Stack.Screen name="careers/exams" />
      <Stack.Screen name="roadmap" />
    </Stack>
  );
}
