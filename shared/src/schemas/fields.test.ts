import { describe, expect, it } from 'vitest';
import { emailField, nameField, passwordField, phoneField, V } from './fields';

const firstIssue = (r: { success: boolean; error?: { issues: { message: string }[] } }) => r.error?.issues[0]?.message;

describe('phoneField', () => {
  it.each([
    ['+996 555 123 456', '+996555123456'],
    ['0555-123-456', '+996555123456'],
    ['996700112233', '+996700112233'],
    ['(0 777) 11 22 33', '+996777112233'],
  ])('normalises %s', (input, expected) => {
    expect(phoneField.parse(input)).toBe(expected);
  });

  it.each(['', '+7 900 123 45 67', '12345', '+996 55 123'])('rejects %s', (input) => {
    const r = phoneField.safeParse(input);
    expect(r.success).toBe(false);
  });

  it('returns translation keys, not sentences', () => {
    expect(firstIssue(phoneField.safeParse(''))).toBe(V.required);
    expect(firstIssue(phoneField.safeParse('12345'))).toBe(V.phone);
  });
});

describe('emailField', () => {
  it('trims and lower-cases', () => {
    expect(emailField.parse('  Asel@Example.KG ')).toBe('asel@example.kg');
  });
  it('rejects invalid email with key', () => {
    expect(firstIssue(emailField.safeParse('nope'))).toBe(V.email);
  });
});

describe('nameField', () => {
  it('accepts Kyrgyz letters', () => {
    expect(nameField.parse(' Үмүт Өмүрбекова ')).toBe('Үмүт Өмүрбекова');
  });
  it('rejects single char', () => {
    expect(firstIssue(nameField.safeParse('А'))).toBe(V.minLength);
  });
});

describe('passwordField', () => {
  it('requires a letter and a digit', () => {
    expect(firstIssue(passwordField.safeParse('abcdefgh'))).toBe(V.passwordWeak);
    expect(passwordField.safeParse('сырсөз2026').success).toBe(true);
  });
});
