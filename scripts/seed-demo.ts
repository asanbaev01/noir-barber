/**
 * npm run seed:demo — fills the local Emulator Suite (project demo-noir) with demo data.
 *
 * - Emulator only: refuses to run against any non-demo project (see emulator-guard.ts).
 * - Every document carries isDemo: true; every account is on the reserved .demo domain.
 * - Resets the emulator's Firestore and Auth data first, so it can be re-run safely.
 * - Gallery photos, the five barber portraits and four service photos are individually chosen Unsplash
 *   images (Unsplash License) with credits, listed in seed-gallery.ts, seed-portraits.ts, seed-services.ts.
 * - Demo accounts share one local-only password (DEMO_PASSWORD below); they exist only in the emulator.
 */
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { DEMO_PROJECT, connectToEmulators } from './emulator-guard';
import { lockCells } from '@noir/shared';
import { DEMO_GALLERY } from './seed-gallery';
import { DEMO_PORTRAITS } from './seed-portraits';
import { DEMO_SERVICE_IMAGES } from './seed-services';

connectToEmulators();

const { adminAuth, db } = await import('../functions/src/firebase');
const { addDays, localDay, weekday, zonedToUtc } = await import('../functions/src/time');

export const DEMO_PASSWORD = 'NoirDemo-2026!';
const TZ = 'Asia/Bishkek';
const demo = { isDemo: true };
const now = () => FieldValue.serverTimestamp();

async function reset() {
  const fs = process.env.FIRESTORE_EMULATOR_HOST;
  const au = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const project = process.env.GCLOUD_PROJECT ?? DEMO_PROJECT;
  const ok = (r: Response) => {
    if (!r.ok) throw new Error(`Emulator reset failed: ${r.status} ${r.url}`);
  };
  ok(await fetch(`http://${fs}/emulator/v1/projects/${project}/databases/(default)/documents`, { method: 'DELETE' }));
  ok(await fetch(`http://${au}/emulator/v1/projects/${project}/accounts`, { method: 'DELETE' }));
}

const L = (ky: string, ru: string, en: string) => ({ ky, ru, en });

const workingHours = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
  dayOfWeek: d,
  isOpen: true,
  open: d === 0 ? '11:00' : '10:00',
  close: d === 0 ? '18:00' : '21:00',
}));

const settings = {
  businessName: 'NOIR — Premium Barber Club',
  address: L('Бишкек, демо-дарек (эмулятор)', 'Бишкек, демо-адрес (эмулятор)', 'Bishkek, demo address (emulator)'),
  phone: '+996000000000',
  email: 'hello@noir.demo',
  currency: 'KGS',
  timezone: TZ,
  mapUrl: null,
  socials: {},
  workingHours,
  booking: { slotIntervalMin: 30, minLeadTimeMin: 60, maxAdvanceDays: 30, cancellationWindowHours: 3 },
};

const categories = [
  { slug: 'haircuts', name: L('Чач кырктыруу', 'Стрижки', 'Haircuts'), order: 1 },
  { slug: 'beard', name: L('Сакал', 'Борода', 'Beard'), order: 2 },
  { slug: 'rituals', name: L('Ырасымдар', 'Ритуалы', 'Rituals'), order: 3 },
];

const services = [
  {
    slug: 'signature-cut',
    category: 'haircuts',
    price: 1500,
    durationMin: 60,
    isFeatured: true,
    name: L('Кол тамгалуу кырктыруу', 'Фирменная стрижка', 'Signature cut'),
    description: L(
      'Консультация, жуу, кайчы жана машинка менен кырктыруу, стайлинг.',
      'Консультация, мытьё, стрижка ножницами и машинкой, укладка.',
      'Consultation, wash, scissor and clipper cut, styling.',
    ),
  },
  {
    slug: 'classic-cut',
    category: 'haircuts',
    price: 1000,
    durationMin: 45,
    isFeatured: false,
    name: L('Классикалык кырктыруу', 'Классическая стрижка', 'Classic cut'),
    description: L('Таза контур жана жөнөкөй стайлинг.', 'Чистый контур и простая укладка.', 'Clean outline and simple styling.'),
  },
  {
    slug: 'buzz-cut',
    category: 'haircuts',
    price: 700,
    durationMin: 30,
    isFeatured: false,
    name: L('Машинка менен кырктыруу', 'Стрижка машинкой', 'Buzz cut'),
    description: L('Бир узундукта машинка менен.', 'Одна длина машинкой.', 'One length with clippers.'),
  },
  {
    slug: 'beard-sculpt',
    category: 'beard',
    price: 900,
    durationMin: 30,
    isFeatured: true,
    name: L('Сакалга форма берүү', 'Моделирование бороды', 'Beard sculpt'),
    description: L(
      'Форма, контур, ысык сүлгү жана май.',
      'Форма, контур, горячее полотенце и масло.',
      'Shape, outline, hot towel and oil.',
    ),
  },
  {
    slug: 'royal-shave',
    category: 'beard',
    price: 1200,
    durationMin: 45,
    isFeatured: true,
    name: L('Устара менен royal shave', 'Королевское бритьё опасной бритвой', 'Royal straight-razor shave'),
    description: L(
      'Ысык сүлгү, устара менен эки жолу кыруу, бальзам.',
      'Горячее полотенце, бритьё опасной бритвой в два прохода, бальзам.',
      'Hot towels, two-pass straight-razor shave, balm.',
    ),
  },
  {
    slug: 'cut-and-beard',
    category: 'rituals',
    price: 2200,
    durationMin: 90,
    isFeatured: true,
    name: L('Кырктыруу + сакал', 'Стрижка + борода', 'Cut + beard'),
    description: L('Толук ырасым: чач жана сакал.', 'Полный ритуал: волосы и борода.', 'The full ritual: hair and beard.'),
  },
];

const barbers = [
  {
    slug: 'aibek',
    fullName: 'Aibek (demo)',
    experienceYears: 9,
    title: L('Башкы барбер', 'Старший барбер', 'Senior barber'),
    biography: L(
      'Демо-барбер: классикалык кырктыруулар жана устара менен кыруу.',
      'Демо-барбер: классические стрижки и бритьё опасной бритвой.',
      'Demo barber: classic cuts and straight-razor shaves.',
    ),
    specialties: [L('Классика', 'Классика', 'Classics'), L('Устара', 'Опасная бритва', 'Straight razor')],
    services: ['signature-cut', 'classic-cut', 'royal-shave', 'cut-and-beard', 'beard-sculpt'],
    dayOff: 1,
  },
  {
    slug: 'timur',
    fullName: 'Timur (demo)',
    experienceYears: 6,
    title: L('Барбер', 'Барбер', 'Barber'),
    biography: L(
      'Демо-барбер: фейд жана заманбап формалар.',
      'Демо-барбер: фейды и современные формы.',
      'Demo barber: fades and modern shapes.',
    ),
    specialties: [L('Фейд', 'Фейд', 'Fades')],
    services: ['signature-cut', 'classic-cut', 'buzz-cut', 'beard-sculpt'],
    dayOff: 2,
  },
  {
    slug: 'nurlan',
    fullName: 'Nurlan (demo)',
    experienceYears: 4,
    title: L('Барбер', 'Барбер', 'Barber'),
    biography: L('Демо-барбер: сакал жана ырасымдар.', 'Демо-барбер: борода и ритуалы.', 'Demo barber: beards and rituals.'),
    specialties: [L('Сакал', 'Борода', 'Beards')],
    services: ['beard-sculpt', 'royal-shave', 'cut-and-beard', 'buzz-cut'],
    dayOff: 3,
  },
  {
    slug: 'daniyar',
    fullName: 'Daniyar (demo)',
    experienceYears: 7,
    title: L('Улук барбер', 'Ведущий барбер', 'Lead barber'),
    biography: L(
      'Демо-барбер: узун чачтар жана текстуралуу кырктыруулар.',
      'Демо-барбер: длинные волосы и текстурные стрижки.',
      'Demo barber: longer hair and textured cuts.',
    ),
    specialties: [L('Текстура', 'Текстура', 'Texture'), L('Узун чач', 'Длинные волосы', 'Longer hair')],
    services: ['signature-cut', 'classic-cut', 'cut-and-beard'],
    dayOff: 4,
  },
  {
    slug: 'ermek',
    fullName: 'Ermek (demo)',
    experienceYears: 3,
    title: L('Барбер', 'Барбер', 'Barber'),
    biography: L(
      'Демо-барбер: машинка менен кырктыруу жана так контурлар.',
      'Демо-барбер: стрижки машинкой и чёткие контуры.',
      'Demo barber: clipper cuts and sharp outlines.',
    ),
    specialties: [L('Машинка', 'Машинка', 'Clipper cuts')],
    services: ['buzz-cut', 'classic-cut', 'beard-sculpt'],
    dayOff: 5,
  },
];

async function createUser(email: string, displayName: string, claims: Record<string, unknown>, phone: string | null) {
  const user = await adminAuth().createUser({ email, password: DEMO_PASSWORD, displayName, emailVerified: true });
  await adminAuth().setCustomUserClaims(user.uid, claims);
  await db()
    .doc(`users/${user.uid}`)
    .set({
      name: displayName,
      email,
      phone,
      role: claims.role,
      barberId: claims.barberId ?? null,
      favoriteBarberIds: [],
      createdAt: now(),
      ...demo,
    });
  return user.uid;
}

async function seed(store: Firestore) {
  await store.doc('settings/public').set({ ...settings, updatedAt: now(), ...demo });

  const categoryIds = new Map<string, string>();
  for (const c of categories) {
    const ref = store.collection('categories').doc();
    categoryIds.set(c.slug, ref.id);
    await ref.set({ ...c, isActive: true, createdAt: now(), updatedAt: now(), ...demo });
    await store.doc(`slugs/categories_${c.slug}`).set({ collection: 'categories', refId: ref.id });
  }

  const serviceIds = new Map<string, string>();
  for (const [i, s] of services.entries()) {
    const ref = store.collection('services').doc();
    serviceIds.set(s.slug, ref.id);
    const { category, ...rest } = s;
    await ref.set({
      ...rest,
      categoryId: categoryIds.get(category),
      currency: 'KGS',
      image: DEMO_SERVICE_IMAGES[s.slug] ?? null,
      isActive: true,
      order: i + 1,
      createdAt: now(),
      updatedAt: now(),
      ...demo,
    });
    await store.doc(`slugs/services_${s.slug}`).set({ collection: 'services', refId: ref.id });
  }

  const barberIds = new Map<string, string>();
  const barberUsers = new Map<string, string>();
  for (const [i, b] of barbers.entries()) {
    const ref = store.collection('barbers').doc();
    barberIds.set(b.slug, ref.id);
    const uid = await createUser(`${b.slug}@noir.demo`, b.fullName, { role: 'barber', barberId: ref.id }, null);
    barberUsers.set(b.slug, uid);
    const { services: svc, dayOff, ...rest } = b;
    await ref.set({
      ...rest,
      photo: DEMO_PORTRAITS[b.slug] ?? null,
      serviceIds: svc.map((s) => serviceIds.get(s)),
      rating: null,
      ratingCount: 0,
      userId: uid,
      isActive: true,
      order: i + 1,
      createdAt: now(),
      updatedAt: now(),
      ...demo,
    });
    await store.doc(`slugs/barbers_${b.slug}`).set({ collection: 'barbers', refId: ref.id });
    for (const day of workingHours) {
      const off = day.dayOfWeek === dayOff;
      await ref
        .collection('workingHours')
        .doc(String(day.dayOfWeek))
        .set({ isOpen: !off, open: off ? null : day.open, close: off ? null : day.close, ...demo });
    }
  }

  await createUser('admin@noir.demo', 'Admin (demo)', { role: 'admin' }, null);
  const customers = [
    { email: 'aida@noir.demo', name: 'Aida (demo)', phone: '+996700000001' },
    { email: 'bakyt@noir.demo', name: 'Bakyt (demo)', phone: '+996700000002' },
    { email: 'emil@noir.demo', name: 'Emil (demo)', phone: '+996700000003' },
  ];
  const customerIds: string[] = [];
  for (const c of customers) customerIds.push(await createUser(c.email, c.name, { role: 'customer' }, c.phone));

  // Past completed appointments with approved reviews, so ratings and the reviews page have data.
  const today = localDay(new Date(), TZ);
  const reviewTexts = [
    { rating: 5, text: 'Demo review: precise fade, calm atmosphere.' },
    { rating: 5, text: 'Demo review: the hot-towel shave was excellent.' },
    { rating: 4, text: 'Demo review: good cut, had to wait five minutes.' },
    { rating: 5, text: 'Demo review: best beard shape I have had.' },
    { rating: 4, text: 'Demo review: friendly barber, great result.' },
    { rating: 5, text: 'Demo review: will book again.' },
  ];
  const ratings = new Map<string, number[]>();
  for (const [i, review] of reviewTexts.entries()) {
    const barber = barbers[i % barbers.length]!;
    const barberId = barberIds.get(barber.slug)!;
    const serviceSlug = barber.services[i % barber.services.length]!;
    const service = services.find((s) => s.slug === serviceSlug)!;
    const customerIndex = i % customers.length;
    let day = addDays(today, -(3 + i * 2));
    while (weekday(day) === barber.dayOff) day = addDays(day, -1);
    const start = zonedToUtc(day, `${12 + (i % 4)}:00`, TZ);
    const end = new Date(start.getTime() + service.durationMin * 60_000);
    const appointment = store.collection('appointments').doc();
    const customer = customers[customerIndex]!;
    await appointment.set({
      customerId: customerIds[customerIndex],
      barberId,
      serviceId: serviceIds.get(serviceSlug),
      start: Timestamp.fromDate(start),
      end: Timestamp.fromDate(end),
      localDate: day,
      status: 'completed',
      serviceSnapshot: {
        id: serviceIds.get(serviceSlug),
        name: service.name,
        price: service.price,
        currency: 'KGS',
        durationMin: service.durationMin,
      },
      customerSnapshot: { id: customerIds[customerIndex], name: customer.name, phone: customer.phone, email: customer.email },
      barberUserId: barberUsers.get(barber.slug) ?? null,
      cancelledBy: null,
      lockIds: [],
      reminders: { h24: true, h2: true },
      barberSnapshot: { id: barberId, slug: barber.slug, fullName: barber.fullName },
      notes: null,
      statusHistory: [{ status: 'completed', at: Timestamp.fromDate(end), by: 'system' }],
      reviewed: true,
      createdAt: Timestamp.fromDate(start),
      updatedAt: Timestamp.fromDate(end),
      ...demo,
    });
    await store.doc(`reviews/${appointment.id}`).set({
      rating: review.rating,
      comment: review.text,
      authorName: customer.name.split(' ')[0],
      customerId: customerIds[customerIndex],
      barberId,
      barber: { id: barberId, slug: barber.slug, fullName: barber.fullName },
      serviceName: service.name,
      status: 'approved',
      createdAt: Timestamp.fromDate(new Date(end.getTime() + 3_600_000)),
      ...demo,
    });
    ratings.set(barberId, [...(ratings.get(barberId) ?? []), review.rating]);
  }
  for (const [barberId, list] of ratings) {
    const avg = Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10;
    await store.doc(`barbers/${barberId}`).update({ rating: avg, ratingCount: list.length });
  }

  // Upcoming bookings (with their slot locks), so the dashboards have something to show.
  for (const [i, barber] of barbers.entries()) {
    let day = addDays(today, 1 + i);
    while (weekday(day) === barber.dayOff) day = addDays(day, 1);
    const serviceSlug = barber.services[0]!;
    const service = services.find((s) => s.slug === serviceSlug)!;
    const barberId = barberIds.get(barber.slug)!;
    const customerIndex = i % customers.length;
    const customer = customers[customerIndex]!;
    const start = zonedToUtc(day, '15:00', TZ);
    const end = new Date(start.getTime() + service.durationMin * 60_000);
    const status = i === 0 ? 'pending' : 'confirmed';
    const ref = store.collection('appointments').doc();
    const lockIds = lockCells(barberId, start, end);
    const batch = store.batch();
    for (const id of lockIds) batch.create(store.doc(`slotLocks/${id}`), { appointmentId: ref.id, barberId, createdAt: now() });
    batch.create(ref, {
      customerId: customerIds[customerIndex],
      barberId,
      serviceId: serviceIds.get(serviceSlug),
      start: Timestamp.fromDate(start),
      end: Timestamp.fromDate(end),
      localDate: day,
      status,
      serviceSnapshot: {
        id: serviceIds.get(serviceSlug),
        name: service.name,
        price: service.price,
        currency: 'KGS',
        durationMin: service.durationMin,
      },
      customerSnapshot: { id: customerIds[customerIndex], name: customer.name, phone: customer.phone, email: customer.email },
      barberSnapshot: { id: barberId, slug: barber.slug, fullName: barber.fullName },
      barberUserId: barberUsers.get(barber.slug) ?? null,
      notes: null,
      statusHistory: [{ status, at: Timestamp.now(), by: 'system' }],
      cancelledBy: null,
      reviewed: false,
      lockIds,
      reminders: { h24: false, h2: false },
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      ...demo,
    });
    await batch.commit();
  }

  for (const [i, item] of DEMO_GALLERY.entries()) {
    await store.collection('gallery').add({
      image: item.image,
      caption: item.caption,
      barberId: null,
      isPublished: true,
      order: i + 1,
      createdAt: now(),
      updatedAt: now(),
      ...demo,
    });
  }

  return {
    categories: categories.length,
    services: services.length,
    barbers: barbers.length,
    customers: customers.length,
    reviews: reviewTexts.length,
    gallery: DEMO_GALLERY.length,
  };
}

await reset();
const counts = await seed(db());
console.warn(`Seeded ${DEMO_PROJECT} emulator:`, counts);
console.warn(
  'Demo accounts: admin@noir.demo, aibek@noir.demo, timur@noir.demo, nurlan@noir.demo, aida@noir.demo … (password in scripts/seed-demo.ts)',
);
process.exit(0);
