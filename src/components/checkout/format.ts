// To‘lov formasi uchun formatlash va tekshirish yordamchilari (sof funksiyalar).

/** Faqat 998 dan keyingi 9 ta raqam. */
export function phoneDigits(v: string): string {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('998')) d = d.slice(3);
  return d.slice(0, 9);
}

/** "901234567" → "+998 (90) 123-45-67" (yozish davomida ham to‘g‘ri ishlaydi). */
export function formatPhone(v: string): string {
  const d = phoneDigits(v);
  if (!d) return '';
  let out = `+998 (${d.slice(0, 2)}`;
  if (d.length >= 2) out += ')';
  if (d.length > 2) out += ` ${d.slice(2, 5)}`;
  if (d.length > 5) out += `-${d.slice(5, 7)}`;
  if (d.length > 7) out += `-${d.slice(7, 9)}`;
  return out;
}

export function maskPhone(v: string): string {
  const d = phoneDigits(v);
  return `+998 ${d.slice(0, 2)} ••• •• ${d.slice(7, 9)}`;
}

/** Harflar (lotin, kirill), apostrof, chiziqcha va bo‘sh joy; kamida 2 ta harf. */
export function isNameValid(v: string): boolean {
  const s = v.trim();
  return /^[\p{L}'‘’ʻʼ`\- ]+$/u.test(s) && (s.match(/\p{L}/gu)?.length ?? 0) >= 2;
}

export const formatCard = (digits: string) => digits.replace(/(.{4})(?=.)/g, '$1 ');

export function cardBrand(digits: string): { id: 'uzcard' | 'humo' | 'visa' | 'mc' | 'none'; label: string } {
  if (/^(8600|5614)/.test(digits)) return { id: 'uzcard', label: 'UZCARD' };
  if (/^9860/.test(digits)) return { id: 'humo', label: 'HUMO' };
  if (/^4/.test(digits)) return { id: 'visa', label: 'VISA' };
  if (/^(5[1-5]|2[2-7])/.test(digits)) return { id: 'mc', label: 'Mastercard' };
  return { id: 'none', label: '' };
}

export function maskCard(digits: string, brand: { label: string }): string {
  return `${brand.label ? `${brand.label} ` : ''}${digits.slice(0, 4)} •••• •••• ${digits.slice(-4)}`;
}

/** Muddat maydoni: "1" → "1", "12" → "12/", "1227" → "12/27"; o‘chirishda "/" ga yopishib qolmaydi. */
export function formatExpiry(next: string, prev: string): string {
  let d = next.replace(/\D/g, '').slice(0, 4);
  // Birinchi raqam 2–9 bo‘lsa, oy oldiga 0 qo‘yamiz: "4" → "04/".
  if (d.length === 1 && /[2-9]/.test(d)) d = `0${d}`;
  const deleting = next.length < prev.length;
  if (d.length < 2) return d;
  if (d.length === 2) return deleting ? d : `${d}/`;
  return `${d.slice(0, 2)}/${d.slice(2)}`;
}

/** 'ok' | 'format' (noto‘g‘ri ko‘rinish yoki oy) | 'expired' (muddati o‘tgan). */
export function validExpiry(v: string, now: Date): 'ok' | 'format' | 'expired' {
  const m = v.match(/^(\d{2})\/(\d{2})$/);
  if (!m) return 'format';
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return 'format';
  // Karta ko‘rsatilgan oyning oxirigacha amal qiladi.
  const end = new Date(year, month, 1);
  return end.getTime() <= now.getTime() ? 'expired' : 'ok';
}
