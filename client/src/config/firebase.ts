import type { FirebaseOptions } from 'firebase/app';

/**
 * Firebase web config per Vite mode (docs/FIREBASE-ARCHITECTURE.md §6).
 * - emulator: fixed demo-noir values; the Emulator Suite accepts any key for demo- projects.
 * - dev / production: the public web-app config of the real project, read from VITE_FIREBASE_* at build time.
 *   These values are public identifiers, not secrets. Without them Firebase stays uninitialised and the
 *   site still works for public pages; the deploy scripts refuse to ship such a bundle.
 */
export interface FirebaseEnv {
  config: FirebaseOptions & { projectId: string; apiKey: string; authDomain: string; appId: string };
  useEmulators: boolean;
}

export const FUNCTIONS_REGION = 'europe-central2';

// Present only in emulator builds: MODE is replaced at build time and the dead branch is dropped.
export const EMULATOR_CONFIG: FirebaseEnv['config'] | null =
  import.meta.env.MODE !== 'emulator'
    ? null
    : {
        apiKey: 'demo-api-key',
        authDomain: 'demo-noir.firebaseapp.com',
        projectId: 'demo-noir',
        storageBucket: 'demo-noir.appspot.com',
        appId: 'demo-app-id',
      };

type Env = Record<string, string | boolean | undefined>;

export function parseFirebaseEnv(env: Env): FirebaseEnv | null {
  if (env.MODE === 'emulator' && EMULATOR_CONFIG) {
    return { config: EMULATOR_CONFIG, useEmulators: true };
  }
  const read = (key: string) => (typeof env[key] === 'string' && env[key] ? (env[key] as string) : undefined);
  const apiKey = read('VITE_FIREBASE_API_KEY');
  const projectId = read('VITE_FIREBASE_PROJECT_ID');
  const appId = read('VITE_FIREBASE_APP_ID');
  if (!apiKey || !projectId || !appId) return null;
  if (projectId.startsWith('demo-')) throw new Error('A demo- project cannot be used outside emulator mode');
  return {
    config: {
      apiKey,
      projectId,
      appId,
      authDomain: read('VITE_FIREBASE_AUTH_DOMAIN') ?? `${projectId}.firebaseapp.com`,
      storageBucket: read('VITE_FIREBASE_STORAGE_BUCKET') ?? `${projectId}.firebasestorage.app`,
      messagingSenderId: read('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    },
    useEmulators: false,
  };
}
