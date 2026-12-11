import { initializeApp } from 'firebase/app';
import { browserSessionPersistence, connectAuthEmulator, initializeAuth } from 'firebase/auth';
import { connectStorageEmulator, getStorage } from 'firebase/storage';
import { parseFirebaseEnv } from '@/config/firebase';

/**
 * Firebase modular SDK, initialised once. Loaded lazily (see services/firebase.ts) so public pages
 * do not pay for the SDK until auth is needed. Session persistence is sessionStorage
 * (browserSessionPersistence), the approved exception to the no-storage rule.
 *
 * The browser uses only Auth (sign-in, ID tokens) and Storage (admin image uploads). All data is read
 * and written through the API (/api → Cloud Functions), so the Firestore and Functions SDKs are not
 * shipped to the client at all.
 */
const env = parseFirebaseEnv(import.meta.env);
if (!env) throw new Error('Firebase is not configured for this build');

export const app = initializeApp(env.config);
export const auth = initializeAuth(app, { persistence: browserSessionPersistence });
export const storage = getStorage(app);

// MODE is replaced at build time, so this whole block (and the connect* imports) is removed from non-emulator bundles.
if (import.meta.env.MODE === 'emulator') {
  if (!env.config.projectId.startsWith('demo-')) throw new Error('Emulator mode requires a demo- project');
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectStorageEmulator(storage, '127.0.0.1', 9199);
}

// Re-exported named functions keep the SDK tree-shakable (a dynamic `import('firebase/auth')` would keep every export).
export { onIdTokenChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from 'firebase/auth';
export { ref as storageRef, uploadBytes } from 'firebase/storage';
