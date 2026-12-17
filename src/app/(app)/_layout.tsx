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
      <Stack.Screen name="index" />
    </Stack>
  );
}
