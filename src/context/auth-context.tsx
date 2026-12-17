import React, { createContext, useCallback, useEffect, useState } from 'react';

import { authApi } from '@/api/auth';
import { ApiClientError, onSessionExpired } from '@/api/client';
import { studentsApi } from '@/api/students';
import { tokenStorage } from '@/api/token-storage';
import type { AuthResponseData, SanitizedUser, StudentProfile } from '@/api/types';
import { appStorage, type UserRoleChoice } from '@/utils/storage';

export type AuthStatus = 'loading' | 'unauthenticated' | 'needs_onboarding' | 'authenticated';

interface AuthContextValue {
  status: AuthStatus;
  user: SanitizedUser | null;
  profile: StudentProfile | null;
  hasCompletedIntro: boolean;
  selectedRole: UserRoleChoice | null;
  startupError: string | null;
  completeIntro: () => void;
  chooseRole: (role: UserRoleChoice) => void;
  completeAuth: (authData: AuthResponseData) => Promise<'needs_onboarding' | 'authenticated'>;
  completeStudentOnboarding: (createdProfile: StudentProfile) => void;
  refreshSession: () => Promise<void>;
  logout: (allSessions?: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface HydrationResult {
  status: Exclude<AuthStatus, 'loading'>;
  user: SanitizedUser | null;
  profile: StudentProfile | null;
  startupError: string | null;
}

async function resolveStoredSession(): Promise<HydrationResult> {
  try {
    const refreshToken = await tokenStorage.getRefreshToken();
    if (!refreshToken) {
      return { status: 'unauthenticated', user: null, profile: null, startupError: null };
    }

    const onboarding = await studentsApi.getOnboardingStatus();
    const latestUser = await tokenStorage.getCachedUser();

    if (!onboarding.onboardingCompleted) {
      return {
        status: 'needs_onboarding',
        user: latestUser,
        profile: null,
        startupError: null,
      };
    }

    const fetchedProfile = await studentsApi.getProfile();
    return {
      status: 'authenticated',
      user: latestUser,
      profile: fetchedProfile,
      startupError: null,
    };
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      await tokenStorage.clearSession();
      return { status: 'unauthenticated', user: null, profile: null, startupError: null };
    }
    if (err instanceof ApiClientError && err.code === 'PROFILE_NOT_FOUND') {
      const latestUser = await tokenStorage.getCachedUser();
      return {
        status: 'needs_onboarding',
        user: latestUser,
        profile: null,
        startupError: null,
      };
    }
    return {
      status: 'unauthenticated',
      user: null,
      profile: null,
      startupError: err instanceof ApiClientError && err.code === 'NETWORK_ERROR' ? err.message : null,
    };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<SanitizedUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [hasCompletedIntro, setHasCompletedIntro] = useState<boolean>(() =>
    appStorage.getIntroCompleted()
  );
  const [selectedRole, setSelectedRole] = useState<UserRoleChoice | null>(() =>
    appStorage.getSelectedRole()
  );
  const [startupError, setStartupError] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    setStartupError(null);
    setStatus('loading');
    const result = await resolveStoredSession();
    setUser(result.user);
    setProfile(result.profile);
    setStartupError(result.startupError);
    setStatus(result.status);
  }, []);

  useEffect(() => {
    let cancelled = false;
    resolveStoredSession().then((result) => {
      if (cancelled) return;
      setUser(result.user);
      setProfile(result.profile);
      setStartupError(result.startupError);
      setStatus(result.status);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return onSessionExpired(() => {
      setUser(null);
      setProfile(null);
      setStatus('unauthenticated');
    });
  }, []);

  const completeIntro = useCallback(() => {
    appStorage.setIntroCompleted(true);
    setHasCompletedIntro(true);
  }, []);

  const chooseRole = useCallback((role: UserRoleChoice) => {
    appStorage.setSelectedRole(role);
    setSelectedRole(role);
  }, []);

  const completeAuth = useCallback(
    async (authData: AuthResponseData): Promise<'needs_onboarding' | 'authenticated'> => {
      setUser(authData.user);
      setStartupError(null);

      // Verify onboarding status right after login (per api.md §3.4 / §3.5)
      try {
        const onboarding = await studentsApi.getOnboardingStatus();
        if (!onboarding.onboardingCompleted) {
          setProfile(null);
          setStatus('needs_onboarding');
          return 'needs_onboarding';
        }
        const fetchedProfile = await studentsApi.getProfile();
        setProfile(fetchedProfile);
        setStatus('authenticated');
        return 'authenticated';
      } catch (err) {
        if (err instanceof ApiClientError && err.code === 'PROFILE_NOT_FOUND') {
          setProfile(null);
          setStatus('needs_onboarding');
          return 'needs_onboarding';
        }
        // Fallback using isNewUser signal if profile check failed transiently
        if (authData.isNewUser) {
          setProfile(null);
          setStatus('needs_onboarding');
          return 'needs_onboarding';
        }
        setStatus('needs_onboarding');
        return 'needs_onboarding';
      }
    },
    []
  );

  const completeStudentOnboarding = useCallback((createdProfile: StudentProfile) => {
    setProfile(createdProfile);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async (allSessions = false) => {
    await authApi.logout(allSessions);
    setUser(null);
    setProfile(null);
    setStatus('unauthenticated');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        profile,
        hasCompletedIntro,
        selectedRole,
        startupError,
        completeIntro,
        chooseRole,
        completeAuth,
        completeStudentOnboarding,
        refreshSession,
        logout,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = React.use(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
