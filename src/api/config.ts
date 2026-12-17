import { Platform } from 'react-native';

function normalizeApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
}

export const API_BASE_URL = normalizeApiBaseUrl(process.env.EXPO_PUBLIC_API_URL || '');

export const GOOGLE_AUTH_CONFIG = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '',
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || '',
} as const;

export function hasGoogleWebClientId(): boolean {
  return Boolean(GOOGLE_AUTH_CONFIG.webClientId);
}

export function isIosGoogleConfigured(): boolean {
  if (Platform.OS !== 'ios') return true;
  return Boolean(GOOGLE_AUTH_CONFIG.iosClientId && GOOGLE_AUTH_CONFIG.webClientId);
}
