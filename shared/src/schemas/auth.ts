import { z } from 'zod';
import { emailField, nameField, passwordField, phoneField } from './fields';
import { V } from './keys';

/** POST /api/auth/login — validated identically on the client form and the server route. */
export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, V.required).max(128, V.maxLength),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** POST /api/auth/register — customers only; there is no way to choose a role. */
export const registerSchema = z
  .object({
    name: nameField,
    email: emailField,
    phone: phoneField,
    password: passwordField,
    confirmPassword: z.string().min(1, V.required),
  })
  .refine((v) => v.password === v.confirmPassword, { message: V.passwordMismatch, path: ['confirmPassword'] });
export type RegisterFormInput = z.input<typeof registerSchema>;
export type RegisterInput = z.output<typeof registerSchema>;

/** Body actually sent to the API (the confirmation field never leaves the browser). */
export type RegisterRequest = Omit<RegisterInput, 'confirmPassword'>;

/** PATCH /api/me — the fields a user may change about themselves. Email and role are not editable here. */
export const profileUpdateSchema = z.object({ name: nameField, phone: phoneField }).strict();
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

/** Body of POST /api/auth/register as validated by the server. */
export const registerRequestSchema = z
  .object({ name: nameField, email: emailField, phone: phoneField, password: passwordField })
  .strict();
