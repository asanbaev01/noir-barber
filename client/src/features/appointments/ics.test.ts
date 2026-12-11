import { describe, expect, it } from 'vitest';
import type { AppointmentDTO } from '@noir/shared';
import { appointmentIcs } from './ics';

const a: AppointmentDTO = {
  id: 'abc',
  status: 'confirmed',
  start: '2026-12-12T08:00:00.000Z',
  end: '2026-12-12T09:00:00.000Z',
  localDate: '2026-12-12',
  service: {
    id: 's',
    name: { ky: 'Кырктыруу', ru: 'Стрижка', en: 'Cut, classic' },
    price: 1000,
    currency: 'KGS',
    durationMin: 60,
  },
  barber: { id: 'b', slug: 'aibek', fullName: 'Aibek' },
  notes: null,
  reviewed: false,
  cancelledBy: null,
  statusHistory: [],
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('appointmentIcs', () => {
  it('produces a valid UTC event with escaped text', () => {
    const ics = appointmentIcs(a, 'en', { businessName: 'NOIR', address: 'Bishkek; Main st.' });
    expect(ics).toContain('DTSTART:20261212T080000Z');
    expect(ics).toContain('DTEND:20261212T090000Z');
    expect(ics).toContain('SUMMARY:NOIR — Cut\\, classic');
    expect(ics).toContain('LOCATION:Bishkek\\; Main st.');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});
