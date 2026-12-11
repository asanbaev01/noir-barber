import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthResponseDTO, AuthUserDTO, Role } from '@noir/shared';
import type { LoginInput, RegisterRequest } from '@noir/shared/schemas';
import { apiFetch, setTokenProvider } from '@/services/http';
import { firebaseConfigured, loadFirebase } from '@/services/firebase';

/**
 * Client session (Phase 5). Firebase Auth holds the session in sessionStorage (browserSessionPersistence,
 * the approved exception); this provider mirrors it as the server's view of the user (GET /api/me), whose
 * role comes from verified custom claims. The SDK is loaded only when a session exists or the user signs in,
 * so public pages stay light.
 */
export type SessionStatus = 'loading' | 'anonymous' | 'authenticated';

export interface SessionValue {
  status: SessionStatus;
  user: AuthUserDTO | null;
  /** False when this build has no Firebase config (sign-in is then unavailable). */
  available: boolean;
  signIn: (input: LoginInput) => Promise<AuthUserDTO>;
  register: (input: RegisterRequest) => Promise<AuthUserDTO>;
  signOut: () => Promise<void>;
  /** Re-reads the profile, e.g. after editing it. */
  refresh: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
}

/** Exported for tests, which provide a fixed session instead of Firebase. */
export const SessionContext = createContext<SessionValue | null>(null);

/** True when the Firebase SDK has a persisted session in this tab (key format of the Auth SDK). */
function hasStoredSession(): boolean {
  try {
    for (let i = 0; i < window.sessionStorage.length; i++) {
      if (window.sessionStorage.key(i)?.startsWith('firebase:authUser:')) return true;
    }
  } catch {
    /* storage blocked: treat as signed out */
  }
  return false;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SessionStatus>(() => (firebaseConfigured && hasStoredSession() ? 'loading' : 'anonymous'));
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const started = useRef<Promise<void> | null>(null);
  const lastUid = useRef<string | null>(null);

  /** Loads the SDK once and follows the Firebase user; resolves when the first state is known. */
  const start = useCallback(() => {
    started.current ??= loadFirebase().then(
      async ({ auth, onIdTokenChanged }) => {
        setTokenProvider(async () => (auth.currentUser ? auth.currentUser.getIdToken() : null));
        await new Promise<void>((resolve) => {
          onIdTokenChanged(auth, (fbUser) => {
            if (!fbUser) {
              lastUid.current = null;
              setUser(null);
              setStatus('anonymous');
              resolve();
              return;
            }
            if (lastUid.current === fbUser.uid) {
              resolve();
              return;
            }
            lastUid.current = fbUser.uid;
            apiFetch<AuthUserDTO>('/me')
              .then((me) => {
                setUser(me);
                setStatus('authenticated');
              })
              .catch(() => {
                // Token rejected (revoked, disabled) or API down: do not pretend to be signed in.
                setUser(null);
                setStatus('anonymous');
              })
              .finally(resolve);
          });
        });
      },
      () => {
        setStatus('anonymous');
      },
    );
    return started.current;
  }, []);

  useEffect(() => {
    if (status === 'loading') void start();
  }, [status, start]);

  const signIn = useCallback(
    async ({ email, password }: LoginInput) => {
      const { auth, signInWithEmailAndPassword } = await loadFirebase();
      await start();
      const cred = await signInWithEmailAndPassword(auth, email, password);
      lastUid.current = cred.user.uid;
      const me = await apiFetch<AuthUserDTO>('/me');
      setUser(me);
      setStatus('authenticated');
      return me;
    },
    [start],
  );

  const register = useCallback(
    async (input: RegisterRequest) => {
      if (!firebaseConfigured) throw new Error('auth/unavailable');
      await apiFetch<AuthResponseDTO>('/auth/register', { method: 'POST', body: input });
      return signIn({ email: input.email, password: input.password });
    },
    [signIn],
  );

  const signOut = useCallback(async () => {
    if (!started.current) return;
    const { auth, signOut: fbSignOut } = await loadFirebase();
    await fbSignOut(auth);
    lastUid.current = null;
    setUser(null);
    setStatus('anonymous');
    // Drop everything fetched with the previous identity.
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] === 'me' || q.queryKey[0] === 'staff' });
  }, [queryClient]);

  const refresh = useCallback(async () => {
    setUser(await apiFetch<AuthUserDTO>('/me'));
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const { auth, sendPasswordResetEmail } = await loadFirebase();
    await sendPasswordResetEmail(auth, email);
  }, []);

  const value = useMemo<SessionValue>(
    () => ({ status, user, available: firebaseConfigured, signIn, register, signOut, refresh, sendPasswordReset }),
    [status, user, signIn, register, signOut, refresh, sendPasswordReset],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

/** Where each role lands after signing in. */
export const homeOf = (role: Role) => (role === 'admin' ? '/admin' : role === 'barber' ? '/barber' : '/account');
