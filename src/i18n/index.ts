// Tarjima va til bo‘yicha formatlash.
import { useMemo } from 'react';
import { getSettings, useSettings } from '../settings/store';
import { CALENDAR, STRINGS, type Lang, type StringKey } from './strings';
import { addDays, parseISODate, toISODate, type ISODate } from '../lib/dates';

export type Vars = Record<string, string | number>;

export function translate(lang: Lang, key: StringKey, vars?: Vars): string {
  let s = STRINGS[lang][key] ?? STRINGS.uz[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

const NBSP = ' ';
const CURRENCY: Record<Lang, string> = { uz: 'so‘m', en: 'UZS', ru: 'сум' };

export function makeFormatters(lang: Lang) {
  const t = (key: StringKey, vars?: Vars) => translate(lang, key, vars);
  const price = (sum: number) => {
    const digits = Math.round(sum).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    return `${digits}${NBSP}${CURRENCY[lang]}`;
  };
  const time = (minutes: number) => {
    const h = Math.floor(minutes / 60) % 24;
    const m = minutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };
  const range = (start: number, end: number) => `${time(start)}–${time(end)}`;
  const duration = (hours: number) => t('common.hours', { n: hours });
  const dateLong = (iso: ISODate) => {
    const d = parseISODate(iso);
    const m = CALENDAR.MONTHS[lang][d.getMonth()];
    const w = CALENDAR.WEEKDAYS[lang][d.getDay()];
    if (lang === 'en') return `${w}, ${m} ${d.getDate()}`;
    if (lang === 'ru') return `${d.getDate()} ${m}, ${w}`;
    return `${d.getDate()}-${m}, ${w}`;
  };
  const dayMonth = (d: Date) => {
    const m = CALENDAR.MONTHS[lang][d.getMonth()];
    if (lang === 'en') return `${m} ${d.getDate()}`;
    if (lang === 'ru') return `${d.getDate()} ${m}`;
    return `${d.getDate()}-${m}`;
  };
  const relDay = (iso: ISODate, today: ISODate) =>
    iso === today ? t('common.today') : iso === addDays(today, 1) ? t('common.tomorrow') : null;
  const dateFriendly = (iso: ISODate, now = new Date()) => {
    const rel = relDay(iso, toISODate(now));
    return rel ? `${rel}, ${dayMonth(parseISODate(iso))}` : dateLong(iso);
  };
  const dateTime = (d: Date) =>
    `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} ${time(d.getHours() * 60 + d.getMinutes())}`;
  return {
    lang,
    t,
    price,
    time,
    range,
    duration,
    dateLong,
    dateFriendly,
    dateTime,
    relDay,
    weekdayShort: (d: Date) => CALENDAR.WEEKDAYS_SHORT[lang][d.getDay()],
    monthShort: (d: Date) => CALENDAR.MONTHS_SHORT[lang][d.getMonth()],
  };
}

export type Formatters = ReturnType<typeof makeFormatters>;

export function useI18n(): Formatters {
  const { lang } = useSettings();
  return useMemo(() => makeFormatters(lang), [lang]);
}

/** Komponentdan tashqarida (masalan, sarlavha uchun). */
export const i18nNow = () => makeFormatters(getSettings().lang);
