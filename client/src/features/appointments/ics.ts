import type { AppointmentDTO, Locale } from '@noir/shared';

const stamp = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escape = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

/** RFC 5545 calendar file for one appointment (times in UTC, so every calendar shows them correctly). */
export function appointmentIcs(
  a: AppointmentDTO,
  locale: Locale,
  place: { businessName: string; address: string } | null,
): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NOIR Premium Barber Club//Booking//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${a.id}@noir`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(a.start)}`,
    `DTEND:${stamp(a.end)}`,
    `SUMMARY:${escape(`${place?.businessName ?? 'NOIR'} — ${a.service.name[locale]}`)}`,
    `DESCRIPTION:${escape(`${a.service.name[locale]} · ${a.barber.fullName}`)}`,
    ...(place ? [`LOCATION:${escape(place.address)}`] : []),
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(a.service.name[locale])}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n') + '\r\n';
}

/** Saves the .ics through a temporary object URL (nothing is uploaded anywhere). */
export function downloadIcs(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
