import { signOutNativeGoogle } from '@/services/google-auth';

import { apiClient } from './client';
import { tokenStorage } from './token-storage';
import type { AuthResponseData, SendOtpResponseData } from './types';

export const authApi = {
  async sendEmailOtp(email: string, options?: { linkExisting?: boolean }) {
    const res = await apiClient.request<SendOtpResponseData>('/auth/email/send-otp', {
      method: 'POST',
      body: { email: email.trim().toLowerCase() },
      skipAuth: !options?.linkExisting,
    });
    return res.data;
  },

  async verifyEmailOtp(email: string, otp: string, options?: { linkExisting?: boolean }) {
    const res = await apiClient.request<AuthResponseData>('/auth/email/verify-otp', {
      method: 'POST',
      body: { email: email.trim().toLowerCase(), otp: otp.trim() },
      skipAuth: !options?.linkExisting,
    });
    await tokenStorage.saveSession({
      accessToken: res.data.tokens.accessToken,
      refreshToken: res.data.tokens.refreshToken,
      user: res.data.user,
    });
    return res.data;
  },

  async sendPhoneOtp(phone: string, options?: { linkExisting?: boolean }) {
    const res = await apiClient.request<SendOtpResponseData>('/auth/phone/send-otp', {
      method: 'POST',
      body: { phone: phone.trim() },
      skipAuth: !options?.linkExisting,
    });
    return res.data;
  },

  async verifyPhoneOtp(phone: string, otp: string, options?: { linkExisting?: boolean }) {
    const res = await apiClient.request<AuthResponseData>('/auth/phone/verify-otp', {
      method: 'POST',
      body: { phone: phone.trim(), otp: otp.trim() },
      skipAuth: !options?.linkExisting,
    });
    await tokenStorage.saveSession({
      accessToken: res.data.tokens.accessToken,
      refreshToken: res.data.tokens.refreshToken,
      user: res.data.user,
    });
    return res.data;
  },

  async signInWithGoogle(idToken: string, options?: { linkExisting?: boolean }) {
    const res = await apiClient.request<AuthResponseData>('/auth/google', {
      method: 'POST',
      body: { idToken },
      skipAuth: !options?.linkExisting,
    });
    await tokenStorage.saveSession({
      accessToken: res.data.tokens.accessToken,
      refreshToken: res.data.tokens.refreshToken,
      user: res.data.user,
    });
    return res.data;
  },

  async logout(allSessions = false): Promise<void> {
    try {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (refreshToken) {
        await apiClient.request<{ loggedOut: boolean }>('/auth/logout', {
          method: 'POST',
          body: { refreshToken, allSessions },
          skipAuth: true,
        });
      }
    } catch {
      // Clear local session regardless of server logout network errors
    } finally {
      await tokenStorage.clearSession();
      await signOutNativeGoogle();
    }
  },
};
