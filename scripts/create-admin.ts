/**
 * npm run create-admin — the only way to create an administrator (there is no HTTP endpoint).
 * Prompts for name, email and password; the password is not echoed and never logged.
 *
 * Local:      runs against the Emulator Suite (demo-noir) by default.
 * Real project: NOIR_TARGET_PROJECT=<project-id> npm run create-admin, using Application Default Credentials
 *             from `gcloud auth application-default login`. No service-account key file is used.
 */
import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { connectToEmulators } from './emulator-guard';

const target = process.env.NOIR_TARGET_PROJECT;
if (target) {
  if (target.startsWith('demo-')) throw new Error('Use the emulator mode (no NOIR_TARGET_PROJECT) for demo projects');
  process.env.GCLOUD_PROJECT = target;
  process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: target, storageBucket: `${target}.firebasestorage.app` });
} else {
  connectToEmulators();
}
const { adminAuth, db } = await import('../functions/src/firebase');
const { emailField, nameField, passwordField } = await import('@noir/shared/schemas');

async function askHidden(question: string): Promise<string> {
  stdout.write(question);
  return new Promise((resolve) => {
    let value = '';
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (ch: string) => {
      if (ch === '\r' || ch === '\n' || ch === '\u0004') {
        stdin.setRawMode?.(false);
        stdin.pause();
        stdin.off('data', onData);
        stdout.write('\n');
        resolve(value);
      } else if (ch === '\u0003') {
        process.exit(130);
      } else if (ch === '\u007f' || ch === '\b') {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

const rl = createInterface({ input: stdin, output: stdout });
const name = nameField.parse(await rl.question('Name: '));
const email = emailField.parse(await rl.question('Email: '));
rl.close();
const password = passwordField.parse(await askHidden('Password (hidden): '));
if ((await askHidden('Repeat password: ')) !== password) throw new Error('Passwords do not match');

let uid: string;
try {
  uid = (await adminAuth().getUserByEmail(email)).uid;
  await adminAuth().updateUser(uid, { password, displayName: name });
} catch (error) {
  if ((error as { code?: string }).code !== 'auth/user-not-found') throw error;
  uid = (await adminAuth().createUser({ email, password, displayName: name, emailVerified: true })).uid;
}
await adminAuth().setCustomUserClaims(uid, { role: 'admin' });
await adminAuth().revokeRefreshTokens(uid);
await db()
  .doc(`users/${uid}`)
  .set(
    { name, email, phone: null, role: 'admin', barberId: null, favoriteBarberIds: [], createdAt: new Date() },
    { merge: true },
  );
console.warn(`Administrator ready: ${email} (${target ?? 'emulator demo-noir'})`);
process.exit(0);
