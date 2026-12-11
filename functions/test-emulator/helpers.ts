import supertest from 'supertest';
import { createApp } from '../src/app';
import { adminAuth, db } from '../src/firebase';

// One app per test file, like one function instance (rate-limit counters live in the instance).
const app = createApp();
export const api = () => supertest(app);
const project = () => process.env.GCLOUD_PROJECT!;

/** Wipes Firestore and Auth in the emulator (demo project only). */
export async function resetEmulators() {
  const fs = process.env.FIRESTORE_EMULATOR_HOST;
  const au = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  await fetch(`http://${fs}/emulator/v1/projects/${project()}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`http://${au}/emulator/v1/projects/${project()}/accounts`, { method: 'DELETE' });
}

let counter = 0;
/** Creates a user with custom claims and returns a real ID token from the Auth emulator. */
export async function userWithToken(
  claims: Record<string, unknown> | null,
  extra: { name?: string; phone?: string | null } = {},
) {
  const email = `t${Date.now().toString(36)}${counter++}@noir.test`;
  const password = 'Test-password-1';
  const user = await adminAuth().createUser({ email, password, displayName: extra.name ?? 'Test User' });
  if (claims) await adminAuth().setCustomUserClaims(user.uid, claims);
  if (claims) {
    await db()
      .doc(`users/${user.uid}`)
      .set({
        name: extra.name ?? 'Test User',
        email,
        phone: extra.phone ?? '+996700000000',
        role: claims.role,
        barberId: claims.barberId ?? null,
        favoriteBarberIds: [],
        createdAt: new Date(),
      });
  }
  const token = await signIn(email, password);
  return { uid: user.uid, email, password, token };
}

export async function signIn(email: string, password: string): Promise<string> {
  const res = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  const body = (await res.json()) as { idToken?: string; error?: unknown };
  if (!body.idToken) throw new Error(`signIn failed: ${JSON.stringify(body.error)}`);
  return body.idToken;
}

export const L = (s: string) => ({ ky: `${s} ky`, ru: `${s} ru`, en: s });

export const SETTINGS = {
  businessName: 'NOIR',
  address: L('Address'),
  phone: '+996700000000',
  email: 'hello@noir.test',
  currency: 'KGS',
  timezone: 'Asia/Bishkek',
  mapUrl: null,
  socials: {},
  workingHours: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ dayOfWeek: d, isOpen: true, open: '10:00', close: '20:00' })),
  booking: { slotIntervalMin: 30, minLeadTimeMin: 0, maxAdvanceDays: 30, cancellationWindowHours: 3 },
};

/** Creates settings, a category, a service and a barber through the admin API; returns their ids. */
export async function seedCatalog(adminToken: string) {
  const auth = { Authorization: `Bearer ${adminToken}` };
  await api().put('/api/admin/settings').set(auth).send(SETTINGS).expect(200);
  const cat = await api()
    .post('/api/admin/categories')
    .set(auth)
    .send({ slug: 'cuts', name: L('Cuts'), order: 1 })
    .expect(201);
  const svc = await api()
    .post('/api/admin/services')
    .set(auth)
    .send({
      slug: 'cut',
      name: L('Cut'),
      description: L('A cut'),
      price: 1000,
      durationMin: 60,
      categoryId: cat.body.id,
      order: 1,
    })
    .expect(201);
  const barber = await api()
    .post('/api/admin/barbers')
    .set(auth)
    .send({
      slug: 'aibek',
      fullName: 'Aibek',
      title: L('Barber'),
      biography: L('Bio'),
      experienceYears: 5,
      serviceIds: [svc.body.id],
      order: 1,
    })
    .expect(201);
  return { categoryId: cat.body.id as string, serviceId: svc.body.id as string, barberId: barber.body.id as string };
}
