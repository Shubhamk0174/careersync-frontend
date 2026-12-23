import { API_BASE_URL } from './config';
import { tokenStorage } from './token-storage';
import type {
  ApiErrorDetail,
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
  AuthResponseData,
} from './types';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: ApiErrorDetail[];
  retryAfterSeconds?: number;
  data?: unknown;

  constructor(params: {
    message: string;
    status: number;
    code: string;
    details?: ApiErrorDetail[];
    retryAfterSeconds?: number;
    data?: unknown;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.retryAfterSeconds = params.retryAfterSeconds;
    this.data = params.data;
  }
}

type SessionExpiredListener = () => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();

export function onSessionExpired(listener: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifySessionExpired() {
  sessionExpiredListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore listener errors
    }
  });
}

let refreshInFlight: Promise<string | null> | null = null;

function requireApiBaseUrl(): string {
  if (!API_BASE_URL) {
    throw new ApiClientError({
      message: 'EXPO_PUBLIC_API_URL is not configured in .env.',
      status: 0,
      code: 'API_URL_MISSING',
    });
  }
  return API_BASE_URL;
}

async function executeRefresh(): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const baseUrl = requireApiBaseUrl();
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) {
        await tokenStorage.clearSession();
        notifySessionExpired();
        return null;
      }

      const response = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      const payload = (await response.json().catch(() => null)) as
        | ApiSuccessEnvelope<AuthResponseData>
        | ApiErrorEnvelope
        | null;

      if (!response.ok || !payload || !payload.success) {
        await tokenStorage.clearSession();
        notifySessionExpired();
        return null;
      }

      const { tokens, user } = payload.data;
      await tokenStorage.saveSession({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user,
      });
      return tokens.accessToken;
    } catch {
      // Only clear if refresh itself failed with auth rejection or unavailable token;
      // on transient network drops, keep tokens intact? Per api.md §3.2, failed refresh
      // clears session or lets caller handle network failure cleanly.
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  skipAuth?: boolean;
  signal?: AbortSignal;
}

const REFRESHABLE_AUTH_CODES = new Set(['TOKEN_EXPIRED', 'MISSING_TOKEN', 'INVALID_TOKEN']);

async function performRequest<T>(
  path: string,
  options: RequestOptions,
  isRetry = false,
  overrideToken?: string
): Promise<ApiSuccessEnvelope<T>> {
  const { method = 'GET', body, skipAuth = false, signal } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (!skipAuth) {
    const token = overrideToken ?? (await tokenStorage.getAccessToken());
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    const baseUrl = requireApiBaseUrl();
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError({
        message: 'Request cancelled',
        status: 0,
        code: 'REQUEST_ABORTED',
      });
    }
    throw new ApiClientError({
      message: 'Could not reach the CareerSync server. Check your connection and API URL.',
      status: 0,
      code: 'NETWORK_ERROR',
    });
  }

  const retryAfterHeader = response.headers.get('Retry-After');
  const retryAfterSeconds = retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : undefined;

  const rawJson = (await response.json().catch(() => null)) as
    | ApiSuccessEnvelope<T>
    | ApiErrorEnvelope
    | null;

  if (!response.ok || !rawJson || !rawJson.success) {
    const errorObj = rawJson && !rawJson.success ? rawJson.error : undefined;
    const errorCode = errorObj?.code ?? `HTTP_${response.status}`;
    const errorMessage =
      errorObj?.message ??
      (response.status >= 500
        ? 'Something went wrong on our end. Please try again.'
        : 'Request could not be completed.');

    const isRefreshEndpoint = path.includes('/auth/refresh') || path.includes('/auth/logout');
    if (
      response.status === 401 &&
      !isRetry &&
      !skipAuth &&
      !isRefreshEndpoint &&
      REFRESHABLE_AUTH_CODES.has(errorCode)
    ) {
      const refreshedAccessToken = await executeRefresh();
      if (refreshedAccessToken) {
        return performRequest<T>(path, options, true, refreshedAccessToken);
      }
    }

    throw new ApiClientError({
      message: errorMessage,
      status: response.status,
      code: errorCode,
      details: errorObj?.details,
      retryAfterSeconds: Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined,
      data: rawJson && !rawJson.success ? rawJson.data : undefined,
    });
  }

  return rawJson;
}

export const apiClient = {
  request<T>(path: string, options: RequestOptions = {}): Promise<ApiSuccessEnvelope<T>> {
    return performRequest<T>(path, options, false);
  },
};
