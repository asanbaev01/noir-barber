import { beforeAll, describe, expect, it } from 'vitest';
import { adminAuth, db } from '../src/firebase';
import { api, resetEmulators, signIn } from './helpers';

beforeAll(async () => {
  await resetEmulators();
});

const body = { name: 'Aida', email: 'aida@noir.test', phone: '0555 123 456', password: 'Strong-pass-1' };

describe('registration and profile', () => {
  it('creates a customer with the role set by the server', async () => {
    const res = await api().post('/api/auth/register').send(body).expect(201);
    expect(res.body).toEqual({
      user: {
        id: expect.any(String),
        name: 'Aida',
        email: 'aida@noir.test',
        phone: '+996555123456',
        role: 'customer',
        barberId: null,
      },
    });
    const user = await adminAuth().getUser(res.body.user.id);
    expect(user.customClaims).toEqual({ role: 'customer' });
    const doc = await db().doc(`users/${res.body.user.id}`).get();
    expect(doc.data()).toMatchObject({ role: 'customer', phone: '+996555123456' });
    expect(doc.data()).not.toHaveProperty('password');
  });

  it('never accepts a role or unknown fields from the client', async () => {
    await api()
      .post('/api/auth/register')
      .send({ ...body, email: 'x@noir.test', role: 'admin' })
      .expect(400);
  });

  it('rejects duplicate email and weak input', async () => {
    const dup = await api().post('/api/auth/register').send(body).expect(409);
    expect(dup.body.error.code).toBe('EMAIL_TAKEN');
    const weak = await api()
      .post('/api/auth/register')
      .send({ ...body, email: 'w@noir.test', password: 'short' })
      .expect(400);
    expect(weak.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('serves /me from a real ID token and ignores tampered tokens', async () => {
    const token = await signIn(body.email, body.password);
    // The claim is in the token only after it is refreshed; a fresh sign-in has it.
    const me = await api()
      .get('/api/me')
      .set({ Authorization: `Bearer ${token}` })
      .expect(200);
    expect(me.body).toMatchObject({ email: 'aida@noir.test', role: 'customer' });
    await api().get('/api/me').expect(401);
    await api()
      .get('/api/me')
      .set({ Authorization: `Bearer ${token.slice(0, -4)}abcd` })
      .expect(401);
  });

  it('rate-limits registration per IP', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) {
      const r = await api()
        .post('/api/auth/register')
        .send({ ...body, email: `bulk${i}@noir.test` });
      statuses.push(r.status);
    }
    expect(statuses).toContain(429);
  });
});
