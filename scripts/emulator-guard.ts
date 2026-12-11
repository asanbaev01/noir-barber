/**
 * Shared guard for scripts that write data: they run only against the local Emulator Suite
 * with a demo- project, never against a real Firebase project.
 */
export const DEMO_PROJECT = 'demo-noir';

export function connectToEmulators() {
  process.env.GCLOUD_PROJECT ??= DEMO_PROJECT;
  process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
  process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= '127.0.0.1:9199';
  if (!process.env.GCLOUD_PROJECT.startsWith('demo-')) {
    throw new Error(`Refusing to run: project "${process.env.GCLOUD_PROJECT}" is not a demo- project`);
  }
  process.env.FIREBASE_CONFIG = JSON.stringify({
    projectId: process.env.GCLOUD_PROJECT,
    storageBucket: `${process.env.GCLOUD_PROJECT}.appspot.com`,
  });
}
