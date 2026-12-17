// Sayt sozlamalari: til, rejim (kunduzgi/tungi), fasl, fasl effektlari va interfeys tovushlari.
// localStorage’da saqlanadi; o‘zgarganda <html> atributlari darhol yangilanadi.
// Fasl bundan mustasno: saytga har yangi kirishda bahor bo‘ladi. Tanlangan fasl faqat shu
// tab sessiyasida (sessionStorage) saqlanadi, shuning uchun F5 bosilganda o‘zgarmaydi.
import { useSyncExternalStore } from 'react';
import type { Lang } from '../i18n/strings';

export type Theme = 'light' | 'dark';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];

export interface Settings {
  lang: Lang;
  theme: Theme;
  season: Season;
  effects: boolean;
  /** Tugma va bildirishnoma tovushlari (SFX) */
  sound: boolean;
}

const KEY = 'kadr.settings.v1';
const SEASON_KEY = 'kadr.season.session.v1';
/** Saytga kirgandagi fasl — intro videosi ham shu fasl foniga tushadi. */
export const ENTRY_SEASON: Season = 'spring';

function loadSessionSeason(): Season | null {
  try {
    const v = window.sessionStorage.getItem(SEASON_KEY);
    return SEASONS.includes(v as Season) ? (v as Season) : null;
  } catch {
    return null;
  }
}

export function seasonForMonth(month: number): Season {
  if (month === 11 || month <= 1) return 'winter';
  if (month <= 4) return 'spring';
  if (month <= 7) return 'summer';
  return 'autumn';
}

function defaults(): Settings {
  const dark = typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return { lang: 'uz', theme: dark ? 'dark' : 'light', season: ENTRY_SEASON, effects: !reduced, sound: true };
}

function isSettings(v: unknown): v is Partial<Settings> {
  return !!v && typeof v === 'object';
}

function load(): Settings {
  const base = defaults();
  if (typeof window === 'undefined') return base;
  base.season = loadSessionSeason() ?? ENTRY_SEASON;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return base;
    const parsed: unknown = JSON.parse(raw);
    if (!isSettings(parsed)) return base;
    return {
      lang: parsed.lang === 'en' || parsed.lang === 'ru' || parsed.lang === 'uz' ? parsed.lang : base.lang,
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : base.theme,
      season: base.season, // localStorage’dagi eski fasl e’tiborga olinmaydi
      effects: typeof parsed.effects === 'boolean' ? parsed.effects : base.effects,
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : base.sound,
    };
  } catch {
    return base;
  }
}

let state: Settings = load();
const listeners = new Set<() => void>();

function apply(s: Settings) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.lang = s.lang;
  root.dataset.theme = s.theme;
  root.dataset.season = s.season;
  root.style.colorScheme = s.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', s.theme === 'dark' ? '#0d1117' : '#eef2f6');
}
apply(state);

export function setSettings(patch: Partial<Settings>) {
  state = { ...state, ...patch };
  try {
    const { season, ...rest } = state;
    window.localStorage.setItem(KEY, JSON.stringify(rest));
    window.sessionStorage.setItem(SEASON_KEY, season);
  } catch {
    /* xotirada qoladi */
  }
  apply(state);
  listeners.forEach((l) => l());
}

export const getSettings = () => state;

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}
