import { DEFAULT_LOCALE, isLocale, type Locale } from '@noir/shared';

/**
 * Minimal typed fetch wrapper. Phase 5 adds the in-memory access token and the
 * single-flight refresh-on-401 queue here; the API surface stays the same.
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

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Accept-Language': currentLocale,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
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
    const err = (data as { error?: { code?: string; message?: string; details?: unknown } } | null)?.error;
    throw new ApiError(response.status, err?.code ?? 'HTTP_ERROR', err?.message ?? response.statusText, err?.details);
  }
  return data as T;
}
