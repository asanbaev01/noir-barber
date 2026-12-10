import { z } from 'zod';

import { V } from './keys';

export { V };

export const nameField = z.string().trim().min(1, V.required).min(2, V.minLength).max(80, V.maxLength);

export const emailField = z
  .string()
  .trim()
  .min(1, V.required)
  .max(254, V.maxLength)
  .pipe(z.email(V.email))
  .transform((v) => v.toLowerCase());

/**
 * Kyrgyz mobile numbers: +996 followed by 9 digits.
 * Spaces, dashes and brackets are accepted on input and stripped.
 * A leading 0 (local format, e.g. 0555 123 456) is normalised to +996.
 */
export const phoneField = z
  .string()
  .trim()
  .min(1, V.required)
  .transform((v) => v.replace(/[\s\-()]/g, ''))
  .transform((v) => (/^0\d{9}$/.test(v) ? `+996${v.slice(1)}` : v))
  .transform((v) => (/^996\d{9}$/.test(v) ? `+${v}` : v))
  .refine((v) => /^\+996\d{9}$/.test(v), V.phone);

/** At least 8 characters, one letter and one digit. */
export const passwordField = z
  .string()
  .min(1, V.required)
  .min(8, V.minLength)
  .max(128, V.maxLength)
  .refine((v) => /[A-Za-zА-Яа-яЁёҢңӨөҮү]/.test(v) && /\d/.test(v), V.passwordWeak);
