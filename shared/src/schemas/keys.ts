/**
 * Validation messages are translation keys, not sentences.
 * The client renders them with t(); the server returns them as error codes,
 * so every language (ky / ru / en) gets the same rules and its own wording.
 */
export const V = {
  required: 'validation.required',
  email: 'validation.email',
  phone: 'validation.phone',
  minLength: 'validation.minLength',
  maxLength: 'validation.maxLength',
  passwordWeak: 'validation.passwordWeak',
  passwordMismatch: 'validation.passwordMismatch',
} as const;
export type ValidationKey = (typeof V)[keyof typeof V];
