import { API_URL } from './config';
import { secureStorage } from './secure-storage';
import type { AuthResponse } from './types';

const refreshTokenKey = 'finetracker.refreshToken';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** The network could not be reached (offline, or the free server is still waking up). */
export class NetworkError extends Error {}

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSignedOut: (() => void) | null = null;

/** Called when the refresh token stops working, so the app can show the sign-in screen. */
export function setSignedOutHandler(handler: () => void) {
  onSignedOut = handler;
}

export async function saveSession(session: AuthResponse): Promise<void> {
  accessToken = session.accessToken;
  await secureStorage.set(refreshTokenKey, session.refreshToken);
}

export async function clearSession(): Promise<void> {
  accessToken = null;
  await secureStorage.remove(refreshTokenKey);
}

export function getStoredRefreshToken(): Promise<string | null> {
  return secureStorage.get(refreshTokenKey);
}

async function send(path: string, init: RequestInit, withAuth: boolean): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  if (withAuth && accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  try {
    return await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new NetworkError('Cannot reach the server');
  }
}

async function readError(response: Response): Promise<ApiError> {
  let message = `Request failed (${response.status})`;

  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (body.message) {
      message = Array.isArray(body.message) ? body.message.join('\n') : body.message;
    }
  } catch {
    // Not JSON: keep the generic message.
  }

  return new ApiError(response.status, message);
}

/**
 * Swaps the stored refresh token for a new access token. Several requests failing at once share
 * one refresh, because every refresh token works only once.
 */
export function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const refreshToken = await getStoredRefreshToken();
      if (!refreshToken) return false;

      const response = await send(
        '/auth/refresh',
        { method: 'POST', body: JSON.stringify({ refreshToken }) },
        false,
      );

      if (response.status === 401) {
        await clearSession();
        onSignedOut?.();
        return false;
      }

      if (!response.ok) throw await readError(response);

      await saveSession((await response.json()) as AuthResponse);
      return true;
    } finally {
      refreshing = null;
    }
  })();

  return refreshing;
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const withAuth = options.auth ?? true;
  const init: RequestInit = {
    method: options.method ?? 'GET',
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  };

  if (withAuth && !accessToken) {
    await refreshSession();
  }

  let response = await send(path, init, withAuth);

  if (response.status === 401 && withAuth && (await refreshSession())) {
    response = await send(path, init, withAuth);
  }

  if (!response.ok) throw await readError(response);

  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}
