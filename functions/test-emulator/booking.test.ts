import { Timestamp } from 'firebase-admin/firestore';
import { beforeAll, describe, expect, it } from 'vitest';
import { db } from '../src/firebase';
import { addDays, localDay, zonedToUtc } from '../src/time';
import { api, L, resetEmulators, seedCatalog, userWithToken } from './helpers';

const TZ = 'Asia/Bishkek';
let admin: string;
let ids: Awaited<ReturnType<typeof seedCatalog>>;
let alice: Awaited<ReturnType<typeof userWithToken>>;
let bob: Awaited<ReturnType<typeof userWithToken>>;
let barber: Awaited<ReturnType<typeof userWithToken>>;
let otherBarber: Awaited<ReturnType<typeof userWithToken>>;
let secondBarberId: string;

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
/** A business day `n` days ahead and a local time as an ISO instant. */
const day = (n: number) => addDays(localDay(new Date(), TZ), n);
const at = (n: number, hhmm: string) => zonedToUtc(day(n), hhmm, TZ).toISOString();

beforeAll(async () => {
  await resetEmulators();
  admin = (await userWithToken({ role: 'admin' })).token;
  ids = await seedCatalog(admin);
  const second = await api()
    .post('/api/admin/barbers')
    .set(bearer(admin))
    .send({
      slug: 'timur',
      fullName: 'Timur',
      title: L('Barber'),
      biography: L('Bio'),
      experienceYears: 3,
      serviceIds: [ids.serviceId],
      order: 2,
    })
    .expect(201);
  secondBarberId = second.body.id;
  alice = await userWithToken({ role: 'customer' }, { name: 'Alice Doe' });
  bob = await userWithToken({ role: 'customer' }, { name: 'Bob' });
  barber = await userWithToken({ role: 'barber', barberId: ids.barberId });
  otherBarber = await userWithToken({ role: 'barber', barberId: secondBarberId });
});

const book = (token: string, start: string, barberId = ids.barberId) =>
  api().post('/api/appointments').set(bearer(token)).send({ serviceId: ids.serviceId, barberId, start });

describe('booking', () => {
  it('books a free slot with server-side price, end and snapshots', async () => {
    const res = await book(alice.token, at(2, '10:00')).expect(201);
    const a = res.body.appointment;
    expect(a).toMatchObject({
      status: 'pending',
      localDate: day(2),
      service: { price: 1000, durationMin: 60, currency: 'KGS' },
      barber: { slug: 'aibek' },
    });
    expect(new Date(a.end).getTime() - new Date(a.start).getTime()).toBe(60 * 60_000);
    expect(a).not.toHaveProperty('customer');
    const locks = await db().collection('slotLocks').where('appointmentId', '==', a.id).get();
    expect(locks.size).toBe(12);
  });

  it('rejects overlapping and off-grid starts', async () => {
    expect((await book(bob.token, at(2, '10:30')).expect(409)).body.error.code).toBe('SLOT_TAKEN');
    expect((await book(bob.token, at(2, '10:10')).expect(400)).body.error.code).toBe('INVALID_SLOT');
    expect((await book(bob.token, at(2, '07:00')).expect(400)).body.error.code).toBe('INVALID_SLOT');
    expect((await book(bob.token, at(60, '10:00')).expect(400)).body.error.code).toBe('INVALID_SLOT');
    // Adjacent slot is fine.
    await book(bob.token, at(2, '11:00')).expect(201);
  });

  it('shows the taken slot as unavailable', async () => {
    const res = await api()
      .get(`/api/appointments/available-slots?barberId=${ids.barberId}&serviceId=${ids.serviceId}&date=${day(2)}`)
      .expect(200);
    const byLabel = Object.fromEntries(res.body.slots.map((s: { label: string; available: boolean }) => [s.label, s.available]));
    expect(byLabel['10:00']).toBe(false);
    expect(byLabel['10:30']).toBe(false);
    expect(byLabel['12:00']).toBe(true);
  });

  it('lets exactly one of many concurrent identical bookings win', async () => {
    const racers = await Promise.all(
      Array.from({ length: 6 }, (_, i) => userWithToken({ role: 'customer' }, { name: `Racer ${i}` })),
    );
    const results = await Promise.all(racers.map((r) => book(r.token, at(3, '14:00'))));
    const statuses = results.map((r) => r.status).sort();
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(5);
    const active = await db()
      .collection('appointments')
      .where('barberId', '==', ids.barberId)
      .where('localDate', '==', day(3))
      .get();
    expect(active.size).toBe(1);
  });

  it('"any barber" books the next free barber', async () => {
    const first = await book(bob.token, at(4, '12:00'), 'any').expect(201);
    const second = await book(alice.token, at(4, '12:00'), 'any').expect(201);
    expect(new Set([first.body.appointment.barber.id, second.body.appointment.barber.id]).size).toBe(2);
    const third = await userWithToken({ role: 'customer' });
    expect((await book(third.token, at(4, '12:00'), 'any').expect(409)).body.error.code).toBe('SLOT_TAKEN');
  });

  it('limits the number of upcoming bookings per customer', async () => {
    const c = await userWithToken({ role: 'customer' });
    await book(c.token, at(5, '10:00')).expect(201);
    await book(c.token, at(5, '11:00')).expect(201);
    await book(c.token, at(5, '12:00')).expect(201);
    expect((await book(c.token, at(5, '13:00')).expect(409)).body.error.code).toBe('TOO_MANY_BOOKINGS');
  });

  it('only customers book, and only when signed in', async () => {
    await api()
      .post('/api/appointments')
      .send({ serviceId: ids.serviceId, barberId: ids.barberId, start: at(6, '10:00') })
      .expect(401);
    await book(barber.token, at(6, '10:00')).expect(403);
    await api()
      .post('/api/appointments')
      .set(bearer(alice.token))
      .send({ serviceId: ids.serviceId, barberId: ids.barberId, start: at(6, '10:00'), price: 1 })
      .expect(400);
  });

  it('refuses booking into blocked time and blocking over bookings', async () => {
    await api()
      .post('/api/barber/blocked-times')
      .set(bearer(barber.token))
      .send({ start: at(7, '13:00'), end: at(7, '15:00'), reason: 'Training' })
      .expect(201);
    // Blocked time stays on the grid but is not available, so the booking loses like a taken slot.
    expect((await book(alice.token, at(7, '13:30')).expect(409)).body.error.code).toBe('SLOT_TAKEN');
    const conflict = await api()
      .post('/api/barber/blocked-times')
      .set(bearer(barber.token))
      .send({ start: at(2, '09:00'), end: at(2, '12:00'), reason: null })
      .expect(409);
    expect(conflict.body.error.code).toBe('BOOKING_CONFLICT');
  });
});

describe('customer area', () => {
  it('lists only own appointments and hides others', async () => {
    const mine = await api().get('/api/me/appointments?scope=upcoming').set(bearer(alice.token)).expect(200);
    expect(mine.body.data.length).toBeGreaterThan(0);
    const bobs = await api().get('/api/me/appointments').set(bearer(bob.token)).expect(200);
    const bobId = bobs.body.data[0].id;
    await api().get(`/api/me/appointments/${bobId}`).set(bearer(alice.token)).expect(404);
    await api().post(`/api/me/appointments/${bobId}/cancel`).set(bearer(alice.token)).expect(404);
  });

  it('cancels outside the window and frees the slot; not inside the window', async () => {
    const created = await book(alice.token, at(8, '16:00')).expect(201);
    const id = created.body.appointment.id;
    const cancelled = await api().post(`/api/me/appointments/${id}/cancel`).set(bearer(alice.token)).expect(200);
    expect(cancelled.body).toMatchObject({ status: 'cancelled', cancelledBy: 'customer' });
    expect((await db().collection('slotLocks').where('appointmentId', '==', id).get()).size).toBe(0);
    await book(bob.token, at(8, '16:00')).expect(201);
    await api().post(`/api/me/appointments/${id}/cancel`).set(bearer(alice.token)).expect(409);

    // Inside the 3-hour window: written directly (cannot be booked that late through the API).
    const soon = await insertAppointment({ customerId: alice.uid, startInMin: 60, status: 'confirmed' });
    expect((await api().post(`/api/me/appointments/${soon}/cancel`).set(bearer(alice.token)).expect(409)).body.error.code).toBe(
      'CANCELLATION_WINDOW',
    );
  });

  it('reviews completed visits once, moderated, and recomputes the rating', async () => {
    const past = await insertAppointment({ customerId: alice.uid, startInMin: -120, status: 'completed' });
    const pending = await insertAppointment({ customerId: alice.uid, startInMin: 600, status: 'confirmed' });
    await api()
      .post(`/api/me/appointments/${pending}/review`)
      .set(bearer(alice.token))
      .send({ rating: 5, comment: 'Great!' })
      .expect(409);
    await api()
      .post(`/api/me/appointments/${past}/review`)
      .set(bearer(bob.token))
      .send({ rating: 5, comment: 'Great!' })
      .expect(404);
    const review = await api()
      .post(`/api/me/appointments/${past}/review`)
      .set(bearer(alice.token))
      .send({ rating: 4, comment: 'Very good' })
      .expect(201);
    expect(review.body).toMatchObject({ status: 'pending', rating: 4 });
    await api()
      .post(`/api/me/appointments/${past}/review`)
      .set(bearer(alice.token))
      .send({ rating: 5, comment: 'Again' })
      .expect(409);

    expect((await api().get('/api/reviews').expect(200)).body.meta.total).toBe(0);
    const queue = await api().get('/api/admin/reviews?status=pending').set(bearer(admin)).expect(200);
    expect(queue.body.data[0]).toMatchObject({ authorName: 'Alice', rating: 4 });
    await api().patch(`/api/admin/reviews/${past}`).set(bearer(admin)).send({ status: 'approved' }).expect(200);
    const publicList = await api().get('/api/reviews').expect(200);
    expect(publicList.body.data[0]).toMatchObject({ authorName: 'Alice', rating: 4 });
    const barberDto = await api().get('/api/barbers/aibek').expect(200);
    expect(barberDto.body).toMatchObject({ rating: 4, ratingCount: 1 });
  });

  it('manages favourites and profile', async () => {
    await api().put(`/api/me/favorites/${ids.barberId}`).set(bearer(alice.token)).expect(204);
    expect((await api().get('/api/me/favorites').set(bearer(alice.token)).expect(200)).body[0].slug).toBe('aibek');
    await api().delete(`/api/me/favorites/${ids.barberId}`).set(bearer(alice.token)).expect(204);
    const me = await api().patch('/api/me').set(bearer(alice.token)).send({ name: 'Alice D', phone: '0555123456' }).expect(200);
    expect(me.body).toMatchObject({ name: 'Alice D', phone: '+996555123456', role: 'customer' });
    await api().patch('/api/me').set(bearer(alice.token)).send({ name: 'Alice', phone: '0555123456', role: 'admin' }).expect(400);
  });
});

describe('barber area', () => {
  it('sees only own chair, with customer contact', async () => {
    const res = await api()
      .get(`/api/barber/appointments?from=${day(0)}&to=${day(10)}`)
      .set(bearer(barber.token))
      .expect(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((a: { barber: { id: string } }) => a.barber.id === ids.barberId)).toBe(true);
    expect(res.body[0].customer).toMatchObject({ name: expect.any(String), phone: expect.any(String) });
    const others = await api()
      .get(`/api/barber/appointments?from=${day(0)}&to=${day(10)}`)
      .set(bearer(otherBarber.token))
      .expect(200);
    expect(others.body.every((a: { barber: { id: string } }) => a.barber.id === secondBarberId)).toBe(true);
  });

  it("confirms own bookings but cannot touch another barber's", async () => {
    // A fresh client: Alice already holds the maximum number of upcoming bookings from earlier tests.
    const carol = await userWithToken({ role: 'customer' }, { name: 'Carol' });
    const own = (await book(carol.token, at(9, '10:00')).expect(201)).body.appointment.id;
    await api()
      .post(`/api/barber/appointments/${own}/status`)
      .set(bearer(otherBarber.token))
      .send({ status: 'confirmed' })
      .expect(404);
    const ok = await api()
      .post(`/api/barber/appointments/${own}/status`)
      .set(bearer(barber.token))
      .send({ status: 'confirmed' })
      .expect(200);
    expect(ok.body.status).toBe('confirmed');
    expect(
      (
        await api()
          .post(`/api/barber/appointments/${own}/status`)
          .set(bearer(barber.token))
          .send({ status: 'completed' })
          .expect(409)
      ).body.error.code,
    ).toBe('NOT_STARTED');
    await api().post(`/api/barber/appointments/${own}/status`).set(bearer(barber.token)).send({ status: 'pending' }).expect(409);
  });

  it('edits own working hours; a closed day yields day_off', async () => {
    const current = await api().get('/api/barber/working-hours').set(bearer(barber.token)).expect(200);
    const target = new Date(`${day(12)}T12:00:00Z`).getUTCDay();
    const days = current.body.days.map((d: { dayOfWeek: number }) =>
      d.dayOfWeek === target ? { dayOfWeek: target, isOpen: false, open: null, close: null } : d,
    );
    await api().put('/api/barber/working-hours').set(bearer(barber.token)).send({ days }).expect(200);
    const slots = await api()
      .get(`/api/appointments/available-slots?barberId=${ids.barberId}&serviceId=${ids.serviceId}&date=${day(12)}`)
      .expect(200);
    expect(slots.body.reason).toBe('day_off');
    await api().put('/api/barber/working-hours').set(bearer(alice.token)).send({ days }).expect(403);
  });

  it('cannot use admin endpoints', async () => {
    await api().get('/api/admin/appointments?from=2026-01-01&to=2026-01-02').set(bearer(barber.token)).expect(403);
    await api().get('/api/barber/stats?from=2026-01-01&to=2026-01-02').set(bearer(alice.token)).expect(403);
  });
});

describe('admin operations', () => {
  it('creates a staff account linked to a barber', async () => {
    const res = await api()
      .post(`/api/admin/barbers/${secondBarberId}/account`)
      .set(bearer(admin))
      .send({ email: 'timur@noir.test' })
      .expect(201);
    expect(res.body).toMatchObject({ barberId: secondBarberId, email: 'timur@noir.test' });
    await api()
      .post(`/api/admin/barbers/${secondBarberId}/account`)
      .set(bearer(admin))
      .send({ email: 'x@noir.test' })
      .expect(409);
  });

  it('computes analytics from completed visits only', async () => {
    const res = await api()
      .get(`/api/admin/analytics?from=${day(-1)}&to=${day(10)}`)
      .set(bearer(admin))
      .expect(200);
    expect(res.body.currency).toBe('KGS');
    expect(res.body.revenue).toBe(res.body.appointments.completed * 1000);
    expect(res.body.total).toBe(Object.values(res.body.appointments as Record<string, number>).reduce((a, b) => a + b, 0));
  });

  it('queues notification jobs for bookings', async () => {
    const jobs = await db().collection('notificationJobs').get();
    const channels = new Set(jobs.docs.map((d) => d.get('channel')));
    expect(channels.has('in_app')).toBe(true);
    expect(channels.has('email')).toBe(true);
    const log = await api().get('/api/admin/notifications').set(bearer(admin)).expect(200);
    expect(log.body.channels).toMatchObject({ in_app: true });
    // Email addresses are masked in the log.
    for (const j of log.body.data.filter((x: { channel: string }) => x.channel === 'email'))
      expect(j.recipient).toMatch(/^[^@]{0,2}\*\*\*@/);
  });

  it('lists customers and can disable one', async () => {
    const res = await api().get('/api/admin/customers?search=bob').set(bearer(admin)).expect(200);
    expect(res.body.data[0]).toMatchObject({ name: 'Bob' });
    await api().post(`/api/admin/customers/${bob.uid}/disabled`).set(bearer(admin)).send({ disabled: true }).expect(204);
    // The revoked token no longer works.
    const r = await api().get('/api/me').set(bearer(bob.token));
    expect([401, 403]).toContain(r.status);
  });
});

let seq = 0;
async function insertAppointment(opts: { customerId: string; startInMin: number; status: string }) {
  const start = new Date(Date.now() + opts.startInMin * 60_000);
  const end = new Date(start.getTime() + 60 * 60_000);
  const ref = db().collection('appointments').doc(`direct-${seq++}-${Date.now()}`);
  await ref.set({
    customerId: opts.customerId,
    barberId: ids.barberId,
    serviceId: ids.serviceId,
    start: Timestamp.fromDate(start),
    end: Timestamp.fromDate(end),
    localDate: localDay(start, TZ),
    status: opts.status,
    serviceSnapshot: { id: ids.serviceId, name: L('Cut'), price: 1000, currency: 'KGS', durationMin: 60 },
    customerSnapshot: { id: opts.customerId, name: 'Alice Doe', phone: '+996700000000', email: 'alice@noir.test' },
    barberSnapshot: { id: ids.barberId, slug: 'aibek', fullName: 'Aibek' },
    barberUserId: null,
    notes: null,
    statusHistory: [],
    cancelledBy: null,
    reviewed: false,
    lockIds: [],
    reminders: { h24: true, h2: true },
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return ref.id;
}
