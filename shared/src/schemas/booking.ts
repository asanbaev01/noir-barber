import { z } from 'zod';
import { APPOINTMENT_STATUSES } from '../business';
import { V } from './keys';
import { workingDaySchema } from './admin';

const id = z.string().trim().min(1).max(128);

/** POST /api/appointments. Price, duration, end time and customer come from the server, never from here. */
export const createAppointmentSchema = z
  .object({
    serviceId: id,
    /** A barber id, or "any" for the first free barber who performs the service. */
    barberId: id,
    start: z.iso.datetime({ offset: true }),
    notes: z.string().trim().max(500, V.maxLength).optional(),
  })
  .strict();
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;

export const statusChangeSchema = z.object({ status: z.enum(APPOINTMENT_STATUSES) }).strict();

export const reviewInputSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(3, V.minLength).max(1000, V.maxLength),
  })
  .strict();
export type ReviewInput = z.infer<typeof reviewInputSchema>;

export const reviewModerationSchema = z.object({ status: z.enum(['approved', 'rejected']) }).strict();

export const workingHoursInputSchema = z
  .object({
    days: z
      .array(workingDaySchema)
      .length(7)
      .refine((days) => new Set(days.map((d) => d.dayOfWeek)).size === 7, 'One entry per weekday'),
  })
  .strict();

export const blockedTimeInputSchema = z
  .object({
    start: z.iso.datetime({ offset: true }),
    end: z.iso.datetime({ offset: true }),
    reason: z.string().trim().max(200).nullable().default(null),
  })
  .strict()
  .refine((b) => new Date(b.start) < new Date(b.end), { message: 'End must be after start', path: ['end'] })
  .refine((b) => new Date(b.end).getTime() - new Date(b.start).getTime() <= 31 * 86_400_000, {
    message: 'At most 31 days at once',
    path: ['end'],
  });
export type BlockedTimeInput = z.infer<typeof blockedTimeInputSchema>;

export const staffAccountSchema = z.object({ email: z.email().max(254) }).strict();

export const dateRangeQuery = z
  .object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .refine((r) => r.from <= r.to, { message: 'from must not be after to', path: ['to'] });
