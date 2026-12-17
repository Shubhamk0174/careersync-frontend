import { Stack } from 'expo-router/stack';
import { useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

export default function OnboardingLayout() {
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
      <Stack.Screen name="role" />
      <Stack.Screen
        name="parent-coming-soon"
        options={{
          headerShown: true,
          headerTitle: '',
          headerTransparent: true,
          headerShadowVisible: false,
          headerTintColor: theme.text,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen name="student-profile" />
    </Stack>
  );
}
