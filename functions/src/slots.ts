import type { DocumentSnapshot, Firestore, QueryDocumentSnapshot } from 'firebase-admin/firestore';
import type { AvailableSlotsDTO, PublicSettingsDTO } from '@noir/shared';
import { computeSlots, type BarberDay, type Interval } from './availability';
import { ApiError } from './errors';
import { COLLECTIONS, SETTINGS_PUBLIC_DOC, toSettings, type BarberDoc, type ServiceDoc, type WorkingHoursDoc } from './store';
import { addDays, weekday, zonedToUtc } from './time';

/** Loading side of availability: settings, service, eligible barbers and their busy time for one day. */
export async function loadSettings(store: Firestore): Promise<PublicSettingsDTO> {
  const doc = await store.doc(SETTINGS_PUBLIC_DOC).get();
  if (!doc.exists) throw new ApiError(404, 'SETTINGS_NOT_CONFIGURED', 'Business settings have not been configured yet');
  return toSettings(doc);
}

export async function loadService(store: Firestore, serviceId: string): Promise<{ doc: DocumentSnapshot; data: ServiceDoc }> {
  const doc = await store.collection(COLLECTIONS.services).doc(serviceId).get();
  const data = doc.data() as ServiceDoc | undefined;
  if (!data?.isActive) throw new ApiError(404, 'NOT_FOUND', 'Service not found');
  return { doc, data };
}

/** Active barbers who perform the service: one (by id) or all for "any". */
export async function eligibleBarbers(store: Firestore, barberId: string, serviceId: string): Promise<DocumentSnapshot[]> {
  if (barberId === 'any') {
    const snap = await store
      .collection(COLLECTIONS.barbers)
      .where('isActive', '==', true)
      .where('serviceIds', 'array-contains', serviceId)
      .get();
    return [...snap.docs].sort((a, b) => (a.get('order') as number) - (b.get('order') as number));
  }
  const doc = await store.collection(COLLECTIONS.barbers).doc(barberId).get();
  const barber = doc.data() as BarberDoc | undefined;
  if (!barber?.isActive) throw new ApiError(404, 'NOT_FOUND', 'Barber not found');
  if (!barber.serviceIds.includes(serviceId)) {
    throw new ApiError(400, 'BARBER_SERVICE_MISMATCH', 'This barber does not perform the selected service');
  }
  return [doc];
}

const toInterval = (d: QueryDocumentSnapshot): Interval => ({ start: d.get('start').toDate(), end: d.get('end').toDate() });

/** Working hours and busy intervals (blocked time + pending/confirmed appointments) for each barber on a day. */
export async function barberDays(
  store: Firestore,
  settings: PublicSettingsDTO,
  barbers: DocumentSnapshot[],
  day: string,
): Promise<BarberDay[]> {
  const tz = settings.timezone;
  const dow = weekday(day);
  const dayStart = zonedToUtc(day, '00:00', tz);
  const dayEnd = zonedToUtc(addDays(day, 1), '00:00', tz);
  const fallback = settings.workingHours.find((d) => d.dayOfWeek === dow) ?? { isOpen: false, open: null, close: null };
  return Promise.all(
    barbers.map(async (doc) => {
      const [hoursDoc, blocked, appointments] = await Promise.all([
        doc.ref.collection(COLLECTIONS.workingHours).doc(String(dow)).get(),
        store.collection(COLLECTIONS.blockedTimes).where('barberId', '==', doc.id).where('start', '<', dayEnd).get(),
        store
          .collection(COLLECTIONS.appointments)
          .where('barberId', '==', doc.id)
          .where('localDate', '==', day)
          .where('status', 'in', ['pending', 'confirmed'])
          .get(),
      ]);
      const busy = [...blocked.docs.map(toInterval).filter((i) => i.end > dayStart), ...appointments.docs.map(toInterval)];
      const stored = hoursDoc.data() as WorkingHoursDoc | undefined;
      const hours = stored ? { isOpen: stored.isOpen, open: stored.open, close: stored.close } : fallback;
      return { id: doc.id, hours, busy };
    }),
  );
}

export interface AvailabilityQuery {
  barberId: string;
  serviceId: string;
  date: string;
  now?: Date;
}

/** Public availability and, for booking, the per-barber detail behind it. */
export async function availability(store: Firestore, q: AvailabilityQuery) {
  const settings = await loadSettings(store);
  const service = await loadService(store, q.serviceId);
  const barbers = await eligibleBarbers(store, q.barberId, q.serviceId);
  const days = await barberDays(store, settings, barbers, q.date);
  const now = q.now ?? new Date();
  const params = {
    day: q.date,
    timezone: settings.timezone,
    now,
    durationMin: service.data.durationMin,
    slotIntervalMin: settings.booking.slotIntervalMin,
    minLeadTimeMin: settings.booking.minLeadTimeMin,
    maxAdvanceDays: settings.booking.maxAdvanceDays,
  };
  const dto: AvailableSlotsDTO = computeSlots({ ...params, barbers: days });
  /** Barbers free at a given start, least busy first (spreads "any barber" bookings). */
  const freeAt = (startIso: string) =>
    days
      .filter((b) => computeSlots({ ...params, barbers: [b] }).slots.some((s) => s.start === startIso && s.available))
      .sort((a, b) => a.busy.length - b.busy.length)
      .map((b) => barbers.find((d) => d.id === b.id)!);
  return { settings, service, dto, freeAt };
}
