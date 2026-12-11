/**
 * Shared setup for API tests against the Emulator Suite (Auth 9099, Firestore 8080, Storage 9199).
 * Runs inside `firebase emulators:exec`, which sets the *_EMULATOR_HOST variables; defaults keep it runnable by hand.
 */
process.env.GCLOUD_PROJECT ??= 'demo-noir';
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= '127.0.0.1:9199';
if (!process.env.GCLOUD_PROJECT.startsWith('demo-')) throw new Error('API tests run only against a demo- project');
process.env.FIREBASE_CONFIG = JSON.stringify({
  projectId: process.env.GCLOUD_PROJECT,
  storageBucket: `${process.env.GCLOUD_PROJECT}.appspot.com`,
});

import { vi } from 'vitest';
vi.mock('firebase-functions', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));
