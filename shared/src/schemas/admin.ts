import { z } from 'zod';

/**
 * Request bodies of the admin API (Phase 4). The server validates every write with these schemas;
 * the admin UI (Phase 9) reuses them for its forms. Server-owned fields (ids, ratings, timestamps)
 * are not part of any schema, so a client can never set them.
 */

const text = (max: number) => z.string().trim().min(1).max(max);

export const localizedTextSchema = (max = 200) => z.object({ ky: text(max), ru: text(max), en: text(max) }).strict();

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, digits and single hyphens');

const httpsUrl = z.url({ protocol: /^https$/ }).max(500);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');

const creditSchema = z
  .object({
    author: text(120),
    authorUrl: httpsUrl,
    source: z.enum(['Unsplash', 'NOIR']),
    sourceUrl: httpsUrl,
  })
  .strict();

const assetBase = {
  id: text(80),
  alt: localizedTextSchema(300),
  width: z.number().int().positive().max(20000),
  height: z.number().int().positive().max(20000),
  focus: z
    .string()
    .regex(/^\d{1,3}% \d{1,3}%$/)
    .optional(),
  credit: creditSchema,
};

/** Image input. A Firebase asset carries only its path; the server checks the file exists and builds the URL. */
export const mediaInputSchema = z.discriminatedUnion('provider', [
  z
    .object({
      provider: z.literal('unsplash'),
      photoPath: z.string().regex(/^photo-[0-9]+-[0-9a-f]+$/),
      ...assetBase,
    })
    .strict(),
  z
    .object({
      provider: z.literal('firebase'),
      path: z
        .string()
        .regex(/^public\/(gallery|barbers|services)\/[A-Za-z0-9._-]{1,120}$/, 'Path must be public/<folder>/<file>'),
      ...assetBase,
    })
    .strict(),
]);
export type MediaInput = z.infer<typeof mediaInputSchema>;

export const categoryInputSchema = z
  .object({
    slug: slugSchema,
    name: localizedTextSchema(80),
    order: z.number().int().min(0).max(10000).default(0),
    isActive: z.boolean().default(true),
  })
  .strict();

export const serviceInputSchema = z
  .object({
    slug: slugSchema,
    name: localizedTextSchema(120),
    description: localizedTextSchema(1000),
    /** Whole units of the business currency. */
    price: z.number().int().min(0).max(10_000_000),
    durationMin: z
      .number()
      .int()
      .min(5)
      .max(600)
      .refine((v) => v % 5 === 0, 'Duration must be a multiple of 5 minutes'),
    categoryId: text(128),
    image: mediaInputSchema.nullable().default(null),
    isFeatured: z.boolean().default(false),
    isActive: z.boolean().default(true),
    order: z.number().int().min(0).max(10000).default(0),
  })
  .strict();

export const barberInputSchema = z
  .object({
    slug: slugSchema,
    fullName: text(120),
    title: localizedTextSchema(120),
    biography: localizedTextSchema(3000),
    photo: mediaInputSchema.nullable().default(null),
    experienceYears: z.number().int().min(0).max(80),
    specialties: z.array(localizedTextSchema(80)).max(12).default([]),
    serviceIds: z.array(text(128)).max(200).default([]),
    isActive: z.boolean().default(true),
    order: z.number().int().min(0).max(10000).default(0),
  })
  .strict();

export const galleryInputSchema = z
  .object({
    image: mediaInputSchema,
    caption: localizedTextSchema(200).nullable().default(null),
    barberId: text(128).nullable().default(null),
    isPublished: z.boolean().default(true),
    order: z.number().int().min(0).max(10000).default(0),
  })
  .strict();

export const workingDaySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    isOpen: z.boolean(),
    open: hhmm.nullable(),
    close: hhmm.nullable(),
  })
  .strict()
  .refine((d) => !d.isOpen || (d.open !== null && d.close !== null && d.open < d.close), {
    message: 'An open day needs open < close',
    path: ['close'],
  });

export const settingsInputSchema = z
  .object({
    businessName: text(80),
    address: localizedTextSchema(200),
    phone: z.string().regex(/^\+\d{8,15}$/),
    email: z.email().max(254),
    currency: z.string().regex(/^[A-Z]{3}$/),
    timezone: text(64).refine((tz) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, 'Unknown IANA timezone'),
    mapUrl: httpsUrl.nullable(),
    socials: z.object({ instagram: httpsUrl.optional(), telegram: httpsUrl.optional(), whatsapp: httpsUrl.optional() }).strict(),
    workingHours: z
      .array(workingDaySchema)
      .length(7)
      .refine((days) => new Set(days.map((d) => d.dayOfWeek)).size === 7, 'One entry per weekday'),
    booking: z
      .object({
        slotIntervalMin: z.union([z.literal(15), z.literal(30)]),
        minLeadTimeMin: z.number().int().min(0).max(1440),
        maxAdvanceDays: z.number().int().min(1).max(180),
        cancellationWindowHours: z.number().int().min(0).max(168),
      })
      .strict(),
  })
  .strict();

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type ServiceInput = z.infer<typeof serviceInputSchema>;
export type BarberInput = z.infer<typeof barberInputSchema>;
export type GalleryInput = z.infer<typeof galleryInputSchema>;
export type SettingsInput = z.infer<typeof settingsInputSchema>;
