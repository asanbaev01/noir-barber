import { describe, expect, it } from 'vitest';
import { parseFirebaseEnv } from './firebase';

describe('parseFirebaseEnv', () => {
  it('returns null when a non-emulator build has no config (Firebase stays off)', () => {
    expect(parseFirebaseEnv({ MODE: 'production' })).toBeNull();
    expect(
      parseFirebaseEnv({ MODE: 'production', VITE_FIREBASE_API_KEY: 'k', VITE_FIREBASE_PROJECT_ID: 'noir-prod' }),
    ).toBeNull();
  });

  it('reads the public web config of a real project', () => {
    const env = parseFirebaseEnv({
      MODE: 'production',
      VITE_FIREBASE_API_KEY: 'key',
      VITE_FIREBASE_PROJECT_ID: 'noir-prod',
      VITE_FIREBASE_APP_ID: '1:2:web:3',
    });
    expect(env).toEqual({
      useEmulators: false,
      config: {
        apiKey: 'key',
        projectId: 'noir-prod',
        appId: '1:2:web:3',
        authDomain: 'noir-prod.firebaseapp.com',
        storageBucket: 'noir-prod.firebasestorage.app',
        messagingSenderId: undefined,
      },
    });
  });

  it('refuses a demo- project outside emulator mode', () => {
    expect(() =>
      parseFirebaseEnv({
        MODE: 'production',
        VITE_FIREBASE_API_KEY: 'k',
        VITE_FIREBASE_PROJECT_ID: 'demo-noir',
        VITE_FIREBASE_APP_ID: 'a',
      }),
    ).toThrow(/demo-/);
  });

  it('does not expose the emulator config outside emulator builds', () => {
    // Vitest runs in MODE "test", like any non-emulator build.
    expect(parseFirebaseEnv({ MODE: 'emulator' })).toBeNull();
  });
});
