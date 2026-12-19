// Login’ni bosqichma-bosqich bloklash.
// Ketma-ket 5 ta xato urinishdan keyin kirish bloklanadi: 5 daqiqa → 1 soat → 1 kun → 1 hafta → 1 oy → butunlay.
// Blok tugagach yana 5 ta urinish beriladi; muvaffaqiyatli kirish hammasini nolga qaytaradi.
// Xuddi shu qoida server/index.mjs da ham bor (backend IP bo‘yicha, backend’siz rejimda — brauzerda).

export const MAX_FAILS = 5;
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** Har bir bosqichdagi blok muddati (ms); oxirgisi — butunlay. */
export const LOCK_STEPS: number[] = [5 * MIN, HOUR, DAY, 7 * DAY, 30 * DAY, Infinity];

export interface LockState {
  /** Joriy bosqichdagi ketma-ket xato urinishlar soni */
  fails: number;
  /** Necha marta bloklangan (keyingi blok muddati shu bo‘yicha olinadi) */
  level: number;
  /** Blok tugash vaqti (ms); 0 — blok yo‘q */
  until: number;
  forever: boolean;
}

export const EMPTY_LOCK: LockState = { fails: 0, level: 0, until: 0, forever: false };

export type LockInfo =
  | { locked: false; attemptsLeft: number }
  | { locked: true; forever: boolean; until: number | null };

export function lockInfo(s: LockState, now: number): LockInfo {
  if (s.forever) return { locked: true, forever: true, until: null };
  if (s.until > now) return { locked: true, forever: false, until: s.until };
  return { locked: false, attemptsLeft: MAX_FAILS - s.fails };
}

/** Xato urinishni qayd etish. Bloklangan holatda chaqirilsa, holat o‘zgarmaydi. */
export function registerFailure(s: LockState, now: number): { state: LockState; info: LockInfo } {
  const cur = lockInfo(s, now);
  if (cur.locked) return { state: s, info: cur };
  const fails = s.fails + 1;
  if (fails < MAX_FAILS) {
    const state = { ...s, fails, until: 0 };
    return { state, info: lockInfo(state, now) };
  }
  const step = LOCK_STEPS[Math.min(s.level, LOCK_STEPS.length - 1)];
  const forever = step === Infinity;
  const state: LockState = { fails: 0, level: s.level + 1, until: forever ? 0 : now + step, forever };
  return { state, info: lockInfo(state, now) };
}

export function parseLock(raw: unknown): LockState {
  const x = raw as Partial<LockState> | null;
  if (!x || typeof x !== 'object') return { ...EMPTY_LOCK };
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
  return { fails: Math.min(num(x.fails), MAX_FAILS - 1), level: num(x.level), until: num(x.until), forever: x.forever === true };
}

/** Qolgan vaqt: 4:59, 59:12, 23:05:10, 6 kun 23:59:59 ko‘rinishida (kun so‘zi tashqaridan beriladi). */
export function formatLeft(ms: number, dayWord: (n: number) => string): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = String(total % 60).padStart(2, '0');
  const hms = h || d ? `${d ? String(h).padStart(2, '0') : h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  return d ? `${dayWord(d)} ${hms}` : hms;
}
