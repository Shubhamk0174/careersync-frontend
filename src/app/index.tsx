import { Redirect } from 'expo-router';

import { useAuth } from '@/context/auth-context';

export default function IndexGate() {
  const { status, hasCompletedIntro, selectedRole } = useAuth();

  if (status === 'loading') {
    return null;
  }

  if (status === 'authenticated') {
    return <Redirect href="/(app)" />;
  }

  if (status === 'needs_onboarding') {
    return <Redirect href="/(onboarding)/student-profile" />;
  }

  if (!hasCompletedIntro) {
    return <Redirect href="/(onboarding)" />;
  }

  if (!selectedRole) {
    return <Redirect href="/(onboarding)/role" />;
  }

  return <Redirect href="/(auth)/login" />;
}
