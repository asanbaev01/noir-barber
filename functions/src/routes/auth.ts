import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import type { AuthResponseDTO, AuthUserDTO } from '@noir/shared';
import { profileUpdateSchema, registerRequestSchema } from '@noir/shared/schemas';
import { authenticate, currentUser, type RequestUser } from '../auth';
import { ApiError } from '../errors';
import { adminAuth, db } from '../firebase';
import { rateLimit } from '../rateLimit';

/**
 * Accounts (Phase 5). Sign-in, sign-out and token refresh happen in the Firebase Auth SDK on the client;
 * the server only creates customer accounts (so the role claim is set by the server, never by the client)
 * and serves the caller's profile. Staff accounts: admins via the create-admin CLI, barbers via the admin API.
 */
export interface UserDoc {
  name: string;
  email: string;
  phone: string | null;
  role: AuthUserDTO['role'];
  barberId: string | null;
  favoriteBarberIds: string[];
  disabled?: boolean;
}

export async function loadProfile(user: RequestUser): Promise<AuthUserDTO> {
  const doc = await db().doc(`users/${user.uid}`).get();
  const data = doc.data() as UserDoc | undefined;
  if (!data) {
    // An Auth account without a profile (e.g. created outside the API): build it from the Auth record.
    const record = await adminAuth().getUser(user.uid);
    return {
      id: user.uid,
      name: record.displayName ?? '',
      email: record.email ?? '',
      phone: null,
      role: user.role,
      barberId: user.barberId,
    };
  }
  // Role and barber link come from the verified token claims (the authority), not from the document.
  return { id: user.uid, name: data.name, email: data.email, phone: data.phone, role: user.role, barberId: user.barberId };
}

export function authRouter(): Router {
  const r = Router();

  r.post('/auth/register', rateLimit({ name: 'register', windowMs: 15 * 60_000, max: 10 }), async (req, res) => {
    const input = registerRequestSchema.parse(req.body);
    let uid: string;
    try {
      uid = (await adminAuth().createUser({ email: input.email, password: input.password, displayName: input.name })).uid;
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'auth/email-already-exists') {
        throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists', [
          { path: 'email', message: 'auth.errors.emailTaken' },
        ]);
      }
      if (code === 'auth/invalid-password')
        throw new ApiError(400, 'VALIDATION_ERROR', 'Weak password', [{ path: 'password', message: 'V.password' }]);
      throw error;
    }
    try {
      await adminAuth().setCustomUserClaims(uid, { role: 'customer' });
      const profile: UserDoc = {
        name: input.name,
        email: input.email,
        phone: input.phone,
        role: 'customer',
        barberId: null,
        favoriteBarberIds: [],
      };
      await db()
        .doc(`users/${uid}`)
        .create({ ...profile, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    } catch (error) {
      // Never leave a half-created account behind.
      await adminAuth()
        .deleteUser(uid)
        .catch(() => undefined);
      throw error;
    }
    const body: AuthResponseDTO = {
      user: { id: uid, name: input.name, email: input.email, phone: input.phone, role: 'customer', barberId: null },
    };
    res.status(201).json(body);
  });

  r.get('/me', authenticate, async (_req, res) => {
    res.set('Cache-Control', 'private, no-store');
    res.json(await loadProfile(currentUser(res)));
  });

  r.patch('/me', authenticate, async (req, res) => {
    const user = currentUser(res);
    const input = profileUpdateSchema.parse(req.body);
    await db()
      .doc(`users/${user.uid}`)
      .set({ ...input, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await adminAuth().updateUser(user.uid, { displayName: input.name });
    res.json(await loadProfile(user));
  });

  return r;
}
