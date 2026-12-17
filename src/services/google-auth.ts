import type * as GoogleSignInModule from '@react-native-google-signin/google-signin';
import { Platform, TurboModuleRegistry } from 'react-native';

import { GOOGLE_AUTH_CONFIG } from '@/api/config';

type GoogleSignInPkg = typeof GoogleSignInModule;

let configuredForWebClientId: string | null = null;

function getNativeGoogleSignIn(): GoogleSignInPkg | null {
  if (Platform.OS === 'web') return null;
  if (!TurboModuleRegistry.get('RNGoogleSignin')) {
    return null;
  }
  // Lazy require so Expo Go (which lacks the RNGoogleSignin native binary) never crashes on startup.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@react-native-google-signin/google-signin') as GoogleSignInPkg;
}

function ensureConfigured(pkg: GoogleSignInPkg): void {
  const { webClientId, iosClientId } = GOOGLE_AUTH_CONFIG;
  if (!webClientId) {
    throw new Error(
      'Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env (must match backend GOOGLE_CLIENT_ID).'
    );
  }
  if (Platform.OS === 'ios' && !iosClientId) {
    throw new Error('Missing EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID in .env for iOS Google Sign-In.');
  }
  if (configuredForWebClientId === webClientId) return;

  pkg.GoogleSignin.configure({
    webClientId,
    iosClientId: Platform.OS === 'ios' ? iosClientId : undefined,
    scopes: ['email', 'profile'],
  });
  configuredForWebClientId = webClientId;
}

export type NativeGoogleSignInResult =
  | { status: 'success'; idToken: string }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

export async function signInWithNativeGoogle(): Promise<NativeGoogleSignInResult> {
  if (Platform.OS === 'web') {
    return { status: 'error', message: 'Use the web Google button on web.' };
  }

  const pkg = getNativeGoogleSignIn();
  if (!pkg) {
    return {
      status: 'error',
      message:
        'Native Google Sign-In requires a development build (npx expo run:android / run:ios or EAS Build), not Expo Go.',
    };
  }

  try {
    ensureConfigured(pkg);
    if (Platform.OS === 'android') {
      await pkg.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }

    const response = await pkg.GoogleSignin.signIn();
    if (pkg.isCancelledResponse(response)) {
      return { status: 'cancelled' };
    }

    if (pkg.isSuccessResponse(response)) {
      const idToken = response.data.idToken;
      if (!idToken) {
        return {
          status: 'error',
          message:
            'Google did not return an idToken. Verify EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is a Web OAuth 2.0 Client ID.',
        };
      }
      return { status: 'success', idToken };
    }

    return { status: 'error', message: 'Google sign-in did not complete.' };
  } catch (err) {
    if (pkg.isErrorWithCode(err)) {
      if (err.code === pkg.statusCodes.SIGN_IN_CANCELLED) {
        return { status: 'cancelled' };
      }
      if (err.code === pkg.statusCodes.IN_PROGRESS) {
        return { status: 'error', message: 'Google sign-in is already in progress.' };
      }
      if (err.code === pkg.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return {
          status: 'error',
          message: 'Google Play Services is unavailable or out of date on this device.',
        };
      }
    }
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Google sign-in failed. Please try again.',
    };
  }
}

export async function signOutNativeGoogle(): Promise<void> {
  const pkg = getNativeGoogleSignIn();
  if (!pkg) return;
  try {
    if (pkg.GoogleSignin.hasPreviousSignIn()) {
      await pkg.GoogleSignin.signOut();
    }
  } catch {
    // Ignore native sign-out failure during logout cleanup
  }
}
