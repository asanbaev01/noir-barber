import { parseFirebaseEnv } from '@/config/firebase';
import type * as FirebaseLib from '@/lib/firebase';

/** True when this build has a Firebase config (emulator, dev or production). */
export const firebaseConfigured = parseFirebaseEnv(import.meta.env) !== null;

type FirebaseModule = typeof FirebaseLib;
let loading: Promise<FirebaseModule> | null = null;

/** Lazily loads and initialises the Firebase SDK exactly once. */
export function loadFirebase(): Promise<FirebaseModule> {
  if (!firebaseConfigured) return Promise.reject(new Error('Firebase is not configured for this build'));
  loading ??= import('@/lib/firebase');
  return loading;
}
