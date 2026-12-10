import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from './auth';
import { V } from './keys';

const valid = {
  name: 'Azamat Toktogulov',
  email: 'Azamat@Example.com ',
  phone: '0555 123 456',
  password: 'noir2026x',
  confirmPassword: 'noir2026x',
};

describe('loginSchema', () => {
  it('normalises the email and requires a password', () => {
    const ok = loginSchema.safeParse({ email: ' User@Mail.KG', password: 'x' });
    expect(ok.success && ok.data.email).toBe('user@mail.kg');
    const bad = loginSchema.safeParse({ email: 'user@mail.kg', password: '' });
    expect(bad.error?.issues[0]?.message).toBe(V.required);
  });
});

describe('registerSchema', () => {
  it('accepts a valid customer and normalises phone and email', () => {
    const r = registerSchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ email: 'azamat@example.com', phone: '+996555123456' });
  });

  it('reports a password mismatch on the confirmation field', () => {
    const r = registerSchema.safeParse({ ...valid, confirmPassword: 'other1234' });
    expect(r.error?.issues).toEqual([expect.objectContaining({ path: ['confirmPassword'], message: V.passwordMismatch })]);
  });

  it('has no role field, so a client cannot ask for one', () => {
    const r = registerSchema.safeParse({ ...valid, role: 'admin' });
    expect(r.success && 'role' in r.data).toBe(false);
  });
});
