import { describe, expect, it } from 'vitest';
import { ApiError } from '@/services/http';
import { describeAuthError, safeNext } from './api';

describe('safeNext', () => {
  it.each([
    ['/book?service=a', '/book?service=a'],
    ['/account', '/account'],
    [null, '/'],
    ['', '/'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['/\\evil.example', '/'],
    ['javascript:alert(1)', '/'],
  ])('%s → %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });
});

describe('describeAuthError', () => {
  it('maps an unreachable API to "unavailable"', () => {
    expect(describeAuthError(new ApiError(502, 'SERVICE_UNAVAILABLE', 'x')).kind).toBe('unavailable');
    expect(describeAuthError(new ApiError(0, 'NETWORK_ERROR', 'x')).kind).toBe('unavailable');
  });

  it('maps known API codes', () => {
    expect(describeAuthError(new ApiError(401, 'INVALID_CREDENTIALS', 'x')).kind).toBe('invalidCredentials');
    expect(describeAuthError(new ApiError(429, 'RATE_LIMITED', 'x')).kind).toBe('rateLimited');
    expect(describeAuthError(new ApiError(409, 'EMAIL_TAKEN', 'x'))).toEqual({
      kind: 'emailTaken',
      fields: { email: 'auth.errors.emailTaken' },
    });
  });

  it('keeps only well-formed validation details', () => {
    const err = new ApiError(400, 'VALIDATION_ERROR', 'x', [{ path: 'phone', message: 'V.phone' }, { path: 1 }, 'junk']);
    expect(describeAuthError(err)).toEqual({ kind: 'validation', fields: { phone: 'V.phone' } });
  });

  it('maps Firebase Auth error codes', () => {
    const fb = (code: string) => Object.assign(new Error(code), { code });
    expect(describeAuthError(fb('auth/invalid-credential')).kind).toBe('invalidCredentials');
    expect(describeAuthError(fb('auth/too-many-requests')).kind).toBe('rateLimited');
    expect(describeAuthError(fb('auth/user-disabled')).kind).toBe('disabled');
    expect(describeAuthError(fb('auth/network-request-failed')).kind).toBe('unavailable');
    expect(describeAuthError(fb('auth/email-already-in-use'))).toEqual({
      kind: 'emailTaken',
      fields: { email: 'auth.errors.emailTaken' },
    });
    expect(describeAuthError(fb('auth/something-new')).kind).toBe('generic');
  });

  it('maps a disabled account reported by the API', () => {
    expect(describeAuthError(new ApiError(403, 'ACCOUNT_DISABLED', 'x')).kind).toBe('disabled');
  });

  it('falls back to generic', () => {
    expect(describeAuthError(new Error('boom')).kind).toBe('generic');
    expect(describeAuthError(new ApiError(500, 'INTERNAL', 'x')).kind).toBe('generic');
  });
});
