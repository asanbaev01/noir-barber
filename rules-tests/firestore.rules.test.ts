import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, setDoc, deleteDoc, updateDoc, where } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-noir-rules',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(async () => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'categories/active'), { isActive: true, slug: 'a' });
    await setDoc(doc(db, 'categories/hidden'), { isActive: false, slug: 'h' });
    await setDoc(doc(db, 'services/s1'), { isActive: true });
    await setDoc(doc(db, 'barbers/b1'), { isActive: true });
    await setDoc(doc(db, 'barbers/b1/workingHours/1'), { isOpen: true });
    await setDoc(doc(db, 'barbers/b2'), { isActive: false });
    await setDoc(doc(db, 'gallery/g1'), { isPublished: true });
    await setDoc(doc(db, 'gallery/g2'), { isPublished: false });
    await setDoc(doc(db, 'settings/public'), { businessName: 'NOIR' });
    await setDoc(doc(db, 'settings/private'), { secretish: true });
    await setDoc(doc(db, 'users/alice'), { role: 'customer' });
    await setDoc(doc(db, 'users/bob'), { role: 'customer' });
    await setDoc(doc(db, 'appointments/a1'), { customerId: 'alice', barberId: 'b1', status: 'confirmed' });
    await setDoc(doc(db, 'appointments/a2'), { customerId: 'bob', barberId: 'b2', status: 'pending' });
    await setDoc(doc(db, 'reviews/a1'), { customerId: 'alice', barberId: 'b1', status: 'approved' });
    await setDoc(doc(db, 'blockedTimes/t1'), { barberId: 'b1' });
    await setDoc(doc(db, 'notifications/n1'), { userId: 'alice' });
    await setDoc(doc(db, 'slotLocks/b1_1'), { appointmentId: 'a1' });
    await setDoc(doc(db, 'auditLog/x'), { action: 'create' });
  });
});

const guest = () => env.unauthenticatedContext().firestore();
const customer = (uid = 'alice') => env.authenticatedContext(uid, { role: 'customer' }).firestore();
const barber = (barberId = 'b1') => env.authenticatedContext(`u-${barberId}`, { role: 'barber', barberId }).firestore();
const admin = () => env.authenticatedContext('root', { role: 'admin' }).firestore();

describe('guest', () => {
  it('reads active catalogue and public settings only', async () => {
    const db = guest();
    await assertSucceeds(getDoc(doc(db, 'categories/active')));
    await assertFails(getDoc(doc(db, 'categories/hidden')));
    await assertSucceeds(getDoc(doc(db, 'services/s1')));
    await assertSucceeds(getDoc(doc(db, 'barbers/b1')));
    await assertFails(getDoc(doc(db, 'barbers/b2')));
    await assertSucceeds(getDoc(doc(db, 'gallery/g1')));
    await assertFails(getDoc(doc(db, 'gallery/g2')));
    await assertSucceeds(getDoc(doc(db, 'settings/public')));
    await assertFails(getDoc(doc(db, 'settings/private')));
  });

  it('can list only with a query that matches the rule', async () => {
    const db = guest();
    await assertSucceeds(getDocs(query(collection(db, 'categories'), where('isActive', '==', true))));
    await assertFails(getDocs(collection(db, 'categories')));
  });

  it('cannot read private data', async () => {
    const db = guest();
    for (const path of [
      'users/alice',
      'appointments/a1',
      'reviews/a1',
      'blockedTimes/t1',
      'notifications/n1',
      'slotLocks/b1_1',
      'auditLog/x',
      'barbers/b1/workingHours/1',
    ]) {
      await assertFails(getDoc(doc(db, path)));
    }
  });

  it('cannot write anything', async () => {
    const db = guest();
    await assertFails(setDoc(doc(db, 'categories/new'), { isActive: true }));
    await assertFails(setDoc(doc(db, 'appointments/new'), { customerId: 'x' }));
  });
});

describe('customer', () => {
  it('reads own profile, appointments, reviews and notifications only', async () => {
    const db = customer();
    await assertSucceeds(getDoc(doc(db, 'users/alice')));
    await assertFails(getDoc(doc(db, 'users/bob')));
    await assertSucceeds(getDoc(doc(db, 'appointments/a1')));
    await assertFails(getDoc(doc(db, 'appointments/a2')));
    await assertSucceeds(getDoc(doc(db, 'reviews/a1')));
    await assertSucceeds(getDoc(doc(db, 'notifications/n1')));
    await assertSucceeds(getDocs(query(collection(db, 'appointments'), where('customerId', '==', 'alice'))));
    await assertFails(getDocs(collection(db, 'appointments')));
  });

  it('cannot write, even own documents or a role escalation', async () => {
    const db = customer();
    await assertFails(updateDoc(doc(db, 'users/alice'), { role: 'admin' }));
    await assertFails(setDoc(doc(db, 'appointments/x'), { customerId: 'alice' }));
    await assertFails(deleteDoc(doc(db, 'appointments/a1')));
    await assertFails(setDoc(doc(db, 'reviews/a1'), { rating: 5 }));
  });

  it('cannot read server internals', async () => {
    const db = customer();
    for (const path of ['slotLocks/b1_1', 'auditLog/x', 'settings/private', 'blockedTimes/t1'])
      await assertFails(getDoc(doc(db, path)));
  });
});

describe('barber', () => {
  it("reads own appointments, hours and blocked time, not another barber's", async () => {
    const db = barber('b1');
    await assertSucceeds(getDoc(doc(db, 'appointments/a1')));
    await assertFails(getDoc(doc(db, 'appointments/a2')));
    await assertSucceeds(getDoc(doc(db, 'barbers/b1/workingHours/1')));
    await assertSucceeds(getDoc(doc(db, 'blockedTimes/t1')));
    await assertSucceeds(getDocs(query(collection(db, 'appointments'), where('barberId', '==', 'b1'))));
    await assertFails(getDocs(query(collection(db, 'appointments'), where('barberId', '==', 'b2'))));
    await assertFails(getDoc(doc(db, 'users/alice')));
  });

  it('a barber claim without barberId grants nothing extra', async () => {
    const db = env.authenticatedContext('u-x', { role: 'barber' }).firestore();
    await assertFails(getDoc(doc(db, 'appointments/a1')));
  });

  it('cannot write', async () => {
    const db = barber('b1');
    await assertFails(updateDoc(doc(db, 'appointments/a1'), { status: 'completed' }));
    await assertFails(setDoc(doc(db, 'barbers/b1/workingHours/1'), { isOpen: false }));
  });
});

describe('admin', () => {
  it('reads everything', async () => {
    const db = admin();
    for (const path of [
      'categories/hidden',
      'barbers/b2',
      'gallery/g2',
      'settings/private',
      'users/bob',
      'appointments/a2',
      'slotLocks/b1_1',
      'auditLog/x',
      'barbers/b1/workingHours/1',
    ]) {
      await assertSucceeds(getDoc(doc(db, path)));
    }
  });

  it('still cannot write from the client (all writes go through the API)', async () => {
    const db = admin();
    await assertFails(setDoc(doc(db, 'categories/new'), { isActive: true }));
    await assertFails(updateDoc(doc(db, 'settings/public'), { businessName: 'x' }));
  });
});
