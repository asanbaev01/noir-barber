/**
 * Integration check of the whole Emulator Suite (part of npm run verify).
 * Proves that Auth, Firestore, Storage, Functions and Hosting run on their ports and all use demo-noir:
 *   Hub lists every emulator → Auth signup/login with the client SDK → Firestore Admin write / client read →
 *   Storage Admin upload / client read → Functions /api/health → Hosting /api/** rewrite and SPA fallback.
 */
import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, terminate } from 'firebase/firestore';
import { connectStorageEmulator, getBytes, getStorage, ref } from 'firebase/storage';
import { DEMO_PROJECT, connectToEmulators } from './emulator-guard';

connectToEmulators();
const { db, bucket, adminAuth } = await import('../functions/src/firebase');

const EXPECTED = {
  auth: 9099,
  firestore: 8080,
  functions: 5001,
  storage: 9199,
  hosting: 5000,
} as const;

let failures = 0;
async function step(name: string, fn: () => Promise<string | void>) {
  try {
    const detail = await fn();
    console.warn(`  ✔ ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (error) {
    failures++;
    console.error(`  ✘ ${name} — ${error instanceof Error ? error.message : String(error)}`);
  }
}
function assert(cond: unknown, message: string): asserts cond {
  if (!cond) throw new Error(message);
}

const stamp = Date.now().toString(36);
const app = initializeApp(
  { apiKey: 'demo-api-key', projectId: DEMO_PROJECT, storageBucket: `${DEMO_PROJECT}.appspot.com`, appId: 'demo-app-id' },
  `check-${stamp}`,
);
const auth = getAuth(app);
const firestore = getFirestore(app);
const storage = getStorage(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
connectStorageEmulator(storage, '127.0.0.1', 9199);

console.warn(`Emulator Suite check (project ${DEMO_PROJECT})`);

await step('Hub lists all emulators on their ports', async () => {
  const res = await fetch('http://127.0.0.1:4400/emulators');
  const list = (await res.json()) as Record<string, { port: number }>;
  for (const [name, port] of Object.entries(EXPECTED)) {
    assert(list[name], `${name} emulator is not running`);
    assert(list[name].port === port, `${name} is on ${list[name].port}, expected ${port}`);
  }
  return Object.keys(EXPECTED).join(', ');
});

const email = `check-${stamp}@noir.demo`;
const password = `Check-${stamp}-pw`;
let uid = '';
await step('Auth: sign up and sign in with the client SDK', async () => {
  const created = await createUserWithEmailAndPassword(auth, email, password);
  await signOut(auth);
  const signed = await signInWithEmailAndPassword(auth, email, password);
  assert(signed.user.uid === created.user.uid, 'signed-in uid differs');
  uid = signed.user.uid;
  const token = await signed.user.getIdTokenResult();
  assert(token.claims.aud === DEMO_PROJECT, `token audience ${String(token.claims.aud)}`);
  return `uid ${uid.slice(0, 6)}…, audience ${DEMO_PROJECT}`;
});

await step('Firestore: Admin write → client SDK read (rules allow settings/public)', async () => {
  const before = await db().doc('settings/public').get();
  if (!before.exists) {
    // Only on an empty emulator; check data is removed again at the end.
    await db()
      .doc('settings/public')
      .set({ businessName: `check-${stamp}`, isCheck: true });
  }
  const snap = await getDoc(doc(firestore, 'settings/public'));
  assert(snap.exists(), 'settings/public not readable from the client');
  if (!before.exists) await db().doc('settings/public').delete();
  return 'settings/public';
});

await step('Firestore: client cannot read another collection without permission', async () => {
  try {
    await getDoc(doc(firestore, 'auditLog/x'));
  } catch (error) {
    assert((error as { code?: string }).code === 'permission-denied', `unexpected ${String(error)}`);
    return 'permission-denied as expected';
  }
  throw new Error('auditLog was readable by a customer');
});

const objectPath = `public/gallery/check-${stamp}.png`;
await step('Storage: Admin upload → client SDK read of public/', async () => {
  // 1×1 transparent PNG
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64',
  );
  await bucket().file(objectPath).save(png, { contentType: 'image/png' });
  const bytes = await getBytes(ref(storage, objectPath));
  assert(bytes.byteLength === png.length, `read ${bytes.byteLength} bytes, wrote ${png.length}`);
  await bucket().file(objectPath).delete();
  return `${png.length} bytes`;
});

await step('Functions: /api/health through the Functions emulator', async () => {
  const res = await fetch(`http://127.0.0.1:5001/${DEMO_PROJECT}/europe-central2/api/api/health`);
  const body = (await res.json()) as { status: string; projectId: string; firestore: string };
  assert(res.status === 200, `status ${res.status}`);
  assert(body.projectId === DEMO_PROJECT, `projectId ${body.projectId}`);
  assert(body.firestore === 'ok', `firestore ${body.firestore}`);
  return `status ${body.status}, firestore ${body.firestore}`;
});

await step('Hosting: /api/** rewrite reaches the function', async () => {
  const res = await fetch('http://127.0.0.1:5000/api/health');
  const body = (await res.json()) as { projectId: string };
  assert(res.status === 200 && body.projectId === DEMO_PROJECT, `status ${res.status}`);
  return 'same origin';
});

await step('Hosting: SPA fallback serves index.html for client routes', async () => {
  const res = await fetch('http://127.0.0.1:5000/barbers/test');
  const html = await res.text();
  assert(res.status === 200, `status ${res.status}`);
  assert(html.includes('<div id="root">'), 'response is not the SPA index.html');
  assert((res.headers.get('cache-control') ?? '').includes('no-cache'), 'index.html must be no-cache');
  return 'index.html, no-cache';
});

await step('Hosting: hashed assets are cached as immutable', async () => {
  const html = await (await fetch('http://127.0.0.1:5000/')).text();
  const asset = html.match(/\/assets\/[^"]+\.js/)?.[0];
  assert(asset, 'no /assets/*.js in index.html');
  const res = await fetch(`http://127.0.0.1:5000${asset}`);
  const cache = res.headers.get('cache-control') ?? '';
  assert(res.status === 200 && cache.includes('immutable'), `${asset}: ${res.status} ${cache}`);
  return cache;
});

if (uid)
  await adminAuth()
    .deleteUser(uid)
    .catch(() => undefined);
await signOut(auth).catch(() => undefined);
await terminate(firestore);
await deleteApp(app);

if (failures) {
  console.error(`${failures} emulator check(s) failed`);
  process.exit(1);
}
console.warn('All emulator checks passed');
process.exit(0);
