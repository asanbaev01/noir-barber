import { DEFAULT_LOCALE, isLocale, type ApiErrorBody, type Locale } from '@noir/shared';

/**
 * Typed fetch wrapper for the NOIR REST API. Requests carry `Authorization: Bearer <Firebase ID token>`
 * when a user is signed in (the token provider is registered by the auth layer). No cookies are used.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

type TokenProvider = () => Promise<string | null>;
let tokenProvider: TokenProvider | null = null;
/** Registered by the auth provider; returns a fresh ID token (the SDK refreshes it) or null. */
export function setTokenProvider(provider: TokenProvider | null) {
  tokenProvider = provider;
}

let currentLocale: Locale = DEFAULT_LOCALE;
/** Called by the i18n layer so the API can localise emails and error messages. */
export function setRequestLocale(locale: string) {
  if (isLocale(locale)) currentLocale = locale;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
}

export async function apiFetch<T>(path: string, { body, query, headers, ...init }: RequestOptions = {}): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`, window.location.origin);
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined) url.searchParams.set(k, String(v));

  const token = tokenProvider ? await tokenProvider().catch(() => null) : null;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Accept-Language': currentLocale,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Network unavailable');
  }

  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const err = (data as Partial<ApiErrorBody> | null)?.error;
    // A gateway error or a non-JSON 5xx means the API itself is not reachable (not deployed, restarting, proxy down).
    const unreachable = !err && (response.status >= 500 || response.status === 404);
    if (unreachable) throw new ApiError(response.status, 'SERVICE_UNAVAILABLE', 'API unavailable');
    throw new ApiError(response.status, err?.code ?? 'HTTP_ERROR', err?.message ?? response.statusText, err?.details);
  }
  return data as T;
}

/** True when the request never reached a working API (offline, not deployed yet, restarting). */
export function isUnavailable(error: unknown): boolean {
  return error instanceof ApiError && (error.code === 'NETWORK_ERROR' || error.code === 'SERVICE_UNAVAILABLE');
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404 && error.code !== 'SERVICE_UNAVAILABLE';
}
