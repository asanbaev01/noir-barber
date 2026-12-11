import { getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

/**
 * Admin SDK, server side only. In Cloud Functions and in the Emulator Suite the project and bucket come
 * from FIREBASE_CONFIG / GCLOUD_PROJECT, which the runtime sets. No service-account key is ever used or stored.
 */
interface FirebaseRuntimeConfig {
  projectId?: string;
  storageBucket?: string;
}

function runtimeConfig(): FirebaseRuntimeConfig {
  try {
    return process.env.FIREBASE_CONFIG ? (JSON.parse(process.env.FIREBASE_CONFIG) as FirebaseRuntimeConfig) : {};
  } catch {
    return {};
  }
}

export function projectId(): string {
  const id = process.env.GCLOUD_PROJECT ?? runtimeConfig().projectId;
  if (!id) throw new Error('Firebase project id is not set (GCLOUD_PROJECT / FIREBASE_CONFIG)');
  return id;
}

export function bucketName(): string {
  return runtimeConfig().storageBucket ?? `${projectId()}.appspot.com`;
}

export function adminApp(): App {
  return getApps()[0] ?? initializeApp({ projectId: projectId(), storageBucket: bucketName() });
}

export const db = () => getFirestore(adminApp());
export const adminAuth = () => getAuth(adminApp());
export const bucket = () => getStorage(adminApp()).bucket(bucketName());

/** Public download URL of an object under public/ (Storage rules allow anonymous reads there). */
export function storageUrl(path: string): string {
  const host = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
  const base = host ? `http://${host.replace(/^https?:\/\//, '')}` : 'https://firebasestorage.googleapis.com';
  return `${base}/v0/b/${bucketName()}/o/${encodeURIComponent(path)}?alt=media`;
}
