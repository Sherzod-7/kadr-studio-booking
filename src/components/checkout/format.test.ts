import { describe, expect, it } from 'vitest';
import { cardBrand, formatExpiry, formatPhone, isNameValid, maskCard, phoneDigits, validExpiry } from './format';

describe('to‘lov formasi yordamchilari', () => {
  it('telefonni +998 (XX) XXX-XX-XX ko‘rinishiga keltiradi', () => {
    expect(formatPhone('901234567')).toBe('+998 (90) 123-45-67');
    expect(formatPhone('+998901234567')).toBe('+998 (90) 123-45-67');
    expect(formatPhone('9')).toBe('+998 (9');
    expect(formatPhone('+998')).toBe('');
    expect(phoneDigits('+998 (90) 123-45-67 89')).toBe('901234567');
  });

  it('ismni tekshiradi (lotin, kirill, apostrof)', () => {
    expect(isNameValid('Sherzod')).toBe(true);
    expect(isNameValid('G‘ulom')).toBe(true);
    expect(isNameValid('Шерзод')).toBe(true);
    expect(isNameValid('A')).toBe(false);
    expect(isNameValid('Ali1')).toBe(false);
  });

  it('karta turini aniqlaydi va yashiradi', () => {
    expect(cardBrand('8600123412341234').id).toBe('uzcard');
    expect(cardBrand('9860123412341234').id).toBe('humo');
    expect(cardBrand('4111111111111111').id).toBe('visa');
    expect(maskCard('8600123412345678', cardBrand('8600'))).toBe('UZCARD 8600 •••• •••• 5678');
  });

  it('amal qilish muddatini formatlaydi va tekshiradi', () => {
    expect(formatExpiry('12', '1')).toBe('12/');
    expect(formatExpiry('1227', '12/2')).toBe('12/27');
    expect(formatExpiry('4', '')).toBe('04/');
    expect(formatExpiry('12', '12/')).toBe('12');
    const now = new Date(2026, 11, 15);
    expect(validExpiry('12/26', now)).toBe('ok');
    expect(validExpiry('11/26', now)).toBe('expired');
    expect(validExpiry('13/27', now)).toBe('format');
    expect(validExpiry('1/27', now)).toBe('format');
  });
});
