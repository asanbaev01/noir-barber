import type { RequestHandler, Response } from 'express';
import { ROLES, type Role } from '@noir/shared';
import { ApiError } from './errors';
import { adminAuth } from './firebase';

export interface RequestUser {
  uid: string;
  role: Role;
  barberId: string | null;
}

/** Verifies the Firebase ID token (including revocation and disabled accounts) and stores the caller in res.locals. */
export const authenticate: RequestHandler = async (req, res, next) => {
  const header = req.header('authorization') ?? '';
  if (!header.startsWith('Bearer ')) return next(new ApiError(401, 'UNAUTHENTICATED', 'Sign-in required'));
  try {
    const token = await adminAuth().verifyIdToken(header.slice(7), true);
    const role = (ROLES as readonly string[]).includes(token.role as string) ? (token.role as Role) : 'customer';
    const user: RequestUser = { uid: token.uid, role, barberId: typeof token.barberId === 'string' ? token.barberId : null };
    res.locals.user = user;
    next();
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === 'auth/id-token-revoked') return next(new ApiError(401, 'TOKEN_REVOKED', 'Session was revoked'));
    if (code === 'auth/user-disabled') return next(new ApiError(403, 'ACCOUNT_DISABLED', 'Account is disabled'));
    next(new ApiError(401, 'INVALID_TOKEN', 'Invalid or expired token'));
  }
};

/** Role check. Roles come only from custom claims set by the server, never from the request. */
export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (_req, res, next) => {
    const user = currentUser(res);
    if (!roles.includes(user.role)) return next(new ApiError(403, 'FORBIDDEN', 'Not allowed for this role'));
    next();
  };

export function currentUser(res: Response): RequestUser {
  const user = res.locals.user as RequestUser | undefined;
  if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign-in required');
  return user;
}
