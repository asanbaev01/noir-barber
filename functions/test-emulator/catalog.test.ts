import { beforeAll, describe, expect, it } from 'vitest';
import { db } from '../src/firebase';
import { api, L, resetEmulators, seedCatalog, SETTINGS, userWithToken } from './helpers';

let admin: string;
let customer: string;
let ids: Awaited<ReturnType<typeof seedCatalog>>;

beforeAll(async () => {
  await resetEmulators();
  admin = (await userWithToken({ role: 'admin' })).token;
  customer = (await userWithToken({ role: 'customer' })).token;
  ids = await seedCatalog(admin);
});

const asAdmin = () => ({ Authorization: `Bearer ${admin}` });

describe('health and docs', () => {
  it('reports Firestore connectivity and the project', async () => {
    const res = await api().get('/api/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', firestore: 'ok', projectId: 'demo-noir' });
  });

  it('serves the OpenAPI document and Swagger UI', async () => {
    const spec = await api().get('/api/openapi.json').expect(200);
    expect(spec.body.paths['/api/admin/services']).toBeDefined();
    await api().get('/api/docs/').expect(200);
  });

  it('answers unknown routes with the error envelope', async () => {
    const res = await api().get('/api/nope').expect(404);
    expect(res.body).toEqual({ error: { code: 'NOT_FOUND', message: expect.any(String) } });
  });
});

describe('public catalogue', () => {
  it('returns settings without internal fields', async () => {
    const res = await api().get('/api/settings/public').expect(200);
    expect(res.body).toEqual(SETTINGS);
  });

  it('lists categories, services and barbers in the contract shape', async () => {
    const cats = await api().get('/api/categories').expect(200);
    expect(cats.body).toEqual([{ id: ids.categoryId, slug: 'cuts', name: L('Cuts'), order: 1 }]);

    const services = await api().get('/api/services').expect(200);
    expect(services.body.meta).toEqual({ page: 1, limit: 20, total: 1, pages: 1 });
    expect(services.body.data[0]).toEqual({
      id: ids.serviceId,
      slug: 'cut',
      name: L('Cut'),
      description: L('A cut'),
      price: 1000,
      currency: 'KGS',
      durationMin: 60,
      category: { id: ids.categoryId, slug: 'cuts', name: L('Cuts') },
      image: null,
      isFeatured: false,
    });

    const barbers = await api().get('/api/barbers').expect(200);
    expect(barbers.body.data[0]).toMatchObject({
      id: ids.barberId,
      slug: 'aibek',
      rating: null,
      ratingCount: 0,
      serviceIds: [ids.serviceId],
    });
    expect(barbers.body.data[0]).not.toHaveProperty('userId');
    expect(barbers.body.data[0]).not.toHaveProperty('isActive');

    await api().get('/api/barbers/aibek').expect(200);
    await api().get('/api/barbers/nobody').expect(404);
  });

  it('filters services by category slug and featured flag', async () => {
    expect((await api().get('/api/services?category=cuts').expect(200)).body.meta.total).toBe(1);
    expect((await api().get('/api/services?category=missing').expect(200)).body.meta.total).toBe(0);
    expect((await api().get('/api/services?featured=true').expect(200)).body.meta.total).toBe(0);
    await api().get('/api/services?limit=1000').expect(400);
  });

  it('hides inactive records', async () => {
    const created = await api()
      .post('/api/admin/categories')
      .set(asAdmin())
      .send({ slug: 'hidden', name: L('Hidden'), isActive: false })
      .expect(201);
    const cats = await api().get('/api/categories').expect(200);
    expect(cats.body.map((c: { id: string }) => c.id)).not.toContain(created.body.id);
    await api().delete(`/api/admin/categories/${created.body.id}`).set(asAdmin()).expect(204);
  });

  it('computes the review summary from approved reviews only', async () => {
    const base = {
      comment: 'ok',
      authorName: 'A',
      customerId: 'c',
      barberId: ids.barberId,
      barber: { id: ids.barberId, slug: 'aibek', fullName: 'Aibek' },
      serviceName: null,
      createdAt: new Date(),
    };
    await db()
      .doc('reviews/r1')
      .set({ ...base, rating: 5, status: 'approved' });
    await db()
      .doc('reviews/r2')
      .set({ ...base, rating: 4, status: 'approved' });
    await db()
      .doc('reviews/r3')
      .set({ ...base, rating: 1, status: 'pending' });
    const summary = await api().get('/api/reviews/summary').expect(200);
    expect(summary.body).toEqual({ average: 4.5, count: 2, distribution: [0, 0, 0, 1, 1] });
    const list = await api().get('/api/reviews?barber=aibek').expect(200);
    expect(list.body.meta.total).toBe(2);
    expect(list.body.data[0]).not.toHaveProperty('customerId');
  });
});

describe('available slots', () => {
  const tomorrow = () => {
    const d = new Date(Date.now() + 24 * 3600_000 + 6 * 3600_000); // business day in UTC+6
    return d.toISOString().slice(0, 10);
  };

  it('lists slots from working hours', async () => {
    const res = await api()
      .get(`/api/appointments/available-slots?barberId=${ids.barberId}&serviceId=${ids.serviceId}&date=${tomorrow()}`)
      .expect(200);
    expect(res.body.reason).toBeNull();
    expect(res.body.slots[0]).toMatchObject({ label: '10:00', available: true });
    expect(res.body.slots.at(-1).label).toBe('19:00');
  });

  it('supports "any" barber and validates input', async () => {
    await api().get(`/api/appointments/available-slots?barberId=any&serviceId=${ids.serviceId}&date=${tomorrow()}`).expect(200);
    await api()
      .get(`/api/appointments/available-slots?barberId=${ids.barberId}&serviceId=${ids.serviceId}&date=2026-02-30`)
      .expect(400);
    await api().get(`/api/appointments/available-slots?barberId=nope&serviceId=${ids.serviceId}&date=${tomorrow()}`).expect(404);
  });
});

describe('admin CRUD', () => {
  it('requires a token and the admin role', async () => {
    await api().get('/api/admin/categories').expect(401);
    await api().get('/api/admin/categories').set({ Authorization: 'Bearer junk' }).expect(401);
    await api()
      .get('/api/admin/categories')
      .set({ Authorization: `Bearer ${customer}` })
      .expect(403);
    await api().get('/api/admin/categories').set(asAdmin()).expect(200);
  });

  it('validates bodies and rejects server-owned fields', async () => {
    const bad = await api()
      .post('/api/admin/categories')
      .set(asAdmin())
      .send({ slug: 'Bad Slug', name: L('x') })
      .expect(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
    await api()
      .post('/api/admin/barbers')
      .set(asAdmin())
      .send({ slug: 'x', fullName: 'X', title: L('t'), biography: L('b'), experienceYears: 1, rating: 5 })
      .expect(400);
  });

  it('keeps slugs unique, also on rename', async () => {
    const dup = await api()
      .post('/api/admin/categories')
      .set(asAdmin())
      .send({ slug: 'cuts', name: L('Dup') })
      .expect(409);
    expect(dup.body.error.code).toBe('SLUG_TAKEN');
    const other = await api()
      .post('/api/admin/categories')
      .set(asAdmin())
      .send({ slug: 'beard', name: L('Beard') })
      .expect(201);
    await api()
      .put(`/api/admin/categories/${other.body.id}`)
      .set(asAdmin())
      .send({ slug: 'cuts', name: L('Beard') })
      .expect(409);
    await api()
      .put(`/api/admin/categories/${other.body.id}`)
      .set(asAdmin())
      .send({ slug: 'beards', name: L('Beard') })
      .expect(200);
    // The old slug is free again.
    const again = await api()
      .post('/api/admin/categories')
      .set(asAdmin())
      .send({ slug: 'beard', name: L('Beard 2') })
      .expect(201);
    await api().delete(`/api/admin/categories/${again.body.id}`).set(asAdmin()).expect(204);
    await api().delete(`/api/admin/categories/${other.body.id}`).set(asAdmin()).expect(204);
  });

  it('checks references and refuses deleting records in use', async () => {
    const bad = await api()
      .post('/api/admin/services')
      .set(asAdmin())
      .send({ slug: 'x', name: L('x'), description: L('x'), price: 1, durationMin: 30, categoryId: 'missing' })
      .expect(400);
    expect(bad.body.error.code).toBe('REFERENCE_NOT_FOUND');
    expect((await api().delete(`/api/admin/categories/${ids.categoryId}`).set(asAdmin()).expect(409)).body.error.code).toBe(
      'IN_USE',
    );
    expect((await api().delete(`/api/admin/services/${ids.serviceId}`).set(asAdmin()).expect(409)).body.error.code).toBe(
      'IN_USE',
    );
  });

  it('rejects a Firebase image that was never uploaded', async () => {
    const res = await api()
      .post('/api/admin/gallery')
      .set(asAdmin())
      .send({
        image: {
          provider: 'firebase',
          path: 'public/gallery/missing.jpg',
          id: 'g',
          alt: L('alt'),
          width: 100,
          height: 100,
          credit: { author: 'NOIR', authorUrl: 'https://noir.test', source: 'NOIR', sourceUrl: 'https://noir.test' },
        },
      })
      .expect(400);
    expect(res.body.error.code).toBe('MEDIA_NOT_FOUND');
  });

  it('writes an audit log entry for every change', async () => {
    const snap = await db().collection('auditLog').where('collection', '==', 'categories').get();
    expect(snap.size).toBeGreaterThan(0);
    expect(snap.docs[0]!.data()).toMatchObject({ action: expect.any(String), uid: expect.any(String) });
  });
});
