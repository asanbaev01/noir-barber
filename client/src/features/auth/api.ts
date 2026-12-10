import { useMutation } from '@tanstack/react-query';
import type { AuthResponseDTO } from '@noir/shared';
import type { LoginInput, RegisterRequest } from '@noir/shared/schemas';
import { ApiError, apiFetch, isUnavailable } from '@/services/http';

/**
 * Calls the real auth endpoints from the spec (POST /api/auth/login, /api/auth/register).
 * Phase 5 implements them on the server and adds the in-memory session (access token) on the client;
 * nothing auth-related is ever written to localStorage.
 */
export const useLogin = () =>
  useMutation({
    mutationFn: (body: LoginInput) => apiFetch<AuthResponseDTO>('/auth/login', { method: 'POST', body }),
  });

export const useRegister = () =>
  useMutation({
    mutationFn: (body: RegisterRequest) => apiFetch<AuthResponseDTO>('/auth/register', { method: 'POST', body }),
  });

export type AuthErrorKind = 'unavailable' | 'invalidCredentials' | 'emailTaken' | 'rateLimited' | 'validation' | 'generic';

/** Maps an API failure to a message key and, for validation errors, per-field messages. */
export function describeAuthError(error: unknown): { kind: AuthErrorKind; fields: Record<string, string> } {
  if (isUnavailable(error)) return { kind: 'unavailable', fields: {} };
  if (!(error instanceof ApiError)) return { kind: 'generic', fields: {} };
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return { kind: 'invalidCredentials', fields: {} };
    case 'EMAIL_TAKEN':
      return { kind: 'emailTaken', fields: { email: 'auth.errors.emailTaken' } };
    case 'RATE_LIMITED':
      return { kind: 'rateLimited', fields: {} };
    case 'VALIDATION_ERROR': {
      const fields: Record<string, string> = {};
      const details = Array.isArray(error.details) ? (error.details as { path?: unknown; message?: unknown }[]) : [];
      for (const d of details) {
        if (typeof d.path === 'string' && typeof d.message === 'string') fields[d.path] = d.message;
      }
      return { kind: 'validation', fields };
    }
    default:
      return { kind: 'generic', fields: {} };
  }
}

/** Only same-site paths are accepted as a post-login destination (prevents open redirects). */
export function safeNext(value: string | null | undefined, fallback = '/'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  return value;
}
