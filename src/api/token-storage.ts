import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { SanitizedUser } from './types';

const ACCESS_TOKEN_KEY = 'careersync_access_token';
const REFRESH_TOKEN_KEY = 'careersync_refresh_token';
const USER_KEY = 'careersync_user';

let secureStoreAvailableCache: boolean | null = null;

async function canUseSecureStore(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (secureStoreAvailableCache !== null) return secureStoreAvailableCache;
  try {
    secureStoreAvailableCache = await SecureStore.isAvailableAsync();
  } catch {
    secureStoreAvailableCache = false;
  }
  return secureStoreAvailableCache;
}

async function setItem(key: string, value: string): Promise<void> {
  if (await canUseSecureStore()) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage unavailability in restricted contexts
  }
}

async function getItem(key: string): Promise<string | null> {
  if (await canUseSecureStore()) {
    return SecureStore.getItemAsync(key);
  }
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      return globalThis.localStorage.getItem(key);
    }
  } catch {
    return null;
  }
  return null;
}

async function deleteItem(key: string): Promise<void> {
  if (await canUseSecureStore()) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.removeItem(key);
    }
  } catch {
    // Ignore
  }
}

export const tokenStorage = {
  async saveSession(params: {
    accessToken: string;
    refreshToken: string;
    user?: SanitizedUser | null;
  }): Promise<void> {
    await Promise.all([
      setItem(ACCESS_TOKEN_KEY, params.accessToken),
      setItem(REFRESH_TOKEN_KEY, params.refreshToken),
      params.user ? setItem(USER_KEY, JSON.stringify(params.user)) : Promise.resolve(),
    ]);
  },

  getAccessToken(): Promise<string | null> {
    return getItem(ACCESS_TOKEN_KEY);
  },

  getRefreshToken(): Promise<string | null> {
    return getItem(REFRESH_TOKEN_KEY);
  },

  async getCachedUser(): Promise<SanitizedUser | null> {
    const raw = await getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as SanitizedUser;
    } catch {
      return null;
    }
  },

  async clearSession(): Promise<void> {
    await Promise.all([
      deleteItem(ACCESS_TOKEN_KEY),
      deleteItem(REFRESH_TOKEN_KEY),
      deleteItem(USER_KEY),
    ]);
  },
};
