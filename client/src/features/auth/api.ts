import { useMutation } from '@tanstack/react-query';
import type { LoginInput, RegisterRequest } from '@noir/shared/schemas';
import { ApiError, isUnavailable } from '@/services/http';
import { useSession } from './session';

/**
 * Sign-in uses the Firebase Auth SDK (signInWithEmailAndPassword); registration goes through
 * POST /api/auth/register so the server sets the customer role, then signs in. See session.tsx.
 */
export const useLogin = () => {
  const session = useSession();
  return useMutation({ mutationFn: (body: LoginInput) => session.signIn(body) });
};

export const useRegister = () => {
  const session = useSession();
  return useMutation({ mutationFn: (body: RegisterRequest) => session.register(body) });
};

export type AuthErrorKind =
  'unavailable' | 'invalidCredentials' | 'emailTaken' | 'rateLimited' | 'disabled' | 'validation' | 'generic';

/** Maps an API failure to a message key and, for validation errors, per-field messages. */
export function describeAuthError(error: unknown): { kind: AuthErrorKind; fields: Record<string, string> } {
  if (isUnavailable(error)) return { kind: 'unavailable', fields: {} };
  const firebaseCode = (error as { code?: unknown } | null)?.code;
  if (!(error instanceof ApiError) && typeof firebaseCode === 'string' && firebaseCode.startsWith('auth/')) {
    switch (firebaseCode) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-email':
        return { kind: 'invalidCredentials', fields: {} };
      case 'auth/user-disabled':
        return { kind: 'disabled', fields: {} };
      case 'auth/too-many-requests':
        return { kind: 'rateLimited', fields: {} };
      case 'auth/email-already-in-use':
        return { kind: 'emailTaken', fields: { email: 'auth.errors.emailTaken' } };
      case 'auth/network-request-failed':
      case 'auth/unavailable':
        return { kind: 'unavailable', fields: {} };
      default:
        return { kind: 'generic', fields: {} };
    }
  }
  if (error instanceof Error && error.message.includes('not configured')) return { kind: 'unavailable', fields: {} };
  if (!(error instanceof ApiError)) return { kind: 'generic', fields: {} };
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return { kind: 'invalidCredentials', fields: {} };
    case 'EMAIL_TAKEN':
      return { kind: 'emailTaken', fields: { email: 'auth.errors.emailTaken' } };
    case 'ACCOUNT_DISABLED':
      return { kind: 'disabled', fields: {} };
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
