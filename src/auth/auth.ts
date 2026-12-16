// Kirish (login) holati. Asosiy yo‘l — backend (server/index.mjs, /api/auth/*).
// Sayt backend’siz statik hostingda ochilsa (masalan, GitHub Pages), o‘sha demo hisoblar
// brauzerning o‘zida SHA-256 xeshi orqali tekshiriladi va bu foydalanuvchiga aytiladi.
import { useSyncExternalStore } from 'react';
import LICENSES from '../data/licenses.json';
import { EMPTY_LOCK, lockInfo, parseLock, registerFailure, type LockInfo, type LockState } from './lockout';

export type Plan = 'free' | 'standard' | 'pro';
export interface User {
  id: string;
  login: string;
  name: string;
  plan: Plan;
}
interface Session {
  token: string;
  user: User;
  offline: boolean;
}
export type LoginError = 'invalid' | 'missing' | 'locked' | 'server';
export type LoginResult =
  | { ok: true; offline: boolean }
  | { ok: false; error: 'invalid'; attemptsLeft: number | null }
  | { ok: false; error: 'locked'; forever: boolean; until: number | null }
  | { ok: false; error: 'missing' | 'server' };

const KEY = 'kadr.session.v1';
// Nisbiy yo‘l: sayt qaysi papkada ochilsa, API ham o‘sha yerdan so‘raladi (dev’da Vite proxy).
const API = 'api';

/** Backend ishlamaganda ishlatiladigan zaxira: login → SHA-256(login + ':' + parol). */
const OFFLINE_USERS: { user: User; hash: string }[] = [
  {
    user: { id: 'u1', login: 'sherzod', name: 'Sherzod', plan: 'pro' },
    hash: '4b93d470361bf734363ba45b8cca0fd7e63f8f9c0a85e834aa7c3c1bb76f542d',
  },
  {
    user: { id: 'u2', login: 'mehmon', name: 'Mehmon', plan: 'free' },
    hash: '592f422b7cb4289af3b97c312097d4fe1baf87457aa3fc5b2fb2a2926f039220',
  },
];

function isUser(u: unknown): u is User {
  const x = u as User;
  return !!x && typeof x.id === 'string' && typeof x.login === 'string' && typeof x.name === 'string' &&
    (x.plan === 'free' || x.plan === 'standard' || x.plan === 'pro');
}

function read(): Session | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    return s && typeof s.token === 'string' && isUser(s.user) ? { ...s, offline: !!s.offline } : null;
  } catch {
    return null;
  }
}

let session: Session | null = read();
let verified = false;
const listeners = new Set<() => void>();

function set(next: Session | null) {
  session = next;
  try {
    if (next) window.localStorage.setItem(KEY, JSON.stringify(next));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* xotirada qoladi */
  }
  listeners.forEach((l) => l());
}

export function useSession(): Session | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => session,
  );
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Backend’siz rejimda litsenziya bilan o‘zgargan tarif shu brauzerda, joriy kirish davomida saqlanadi.
const OFFLINE_PLANS_KEY = 'kadr.offlinePlans.v1';
function readOfflinePlans(): Record<string, Plan> {
  try {
    return JSON.parse(window.localStorage.getItem(OFFLINE_PLANS_KEY) ?? '{}') as Record<string, Plan>;
  } catch {
    return {};
  }
}
function writeOfflinePlan(userId: string, plan: Plan | null) {
  try {
    const all = readOfflinePlans();
    if (plan) all[userId] = plan;
    else delete all[userId];
    window.localStorage.setItem(OFFLINE_PLANS_KEY, JSON.stringify(all));
  } catch {
    /* xotirada qoladi */
  }
}

async function offlineLogin(login: string, password: string): Promise<User | null> {
  if (!crypto?.subtle) return null;
  const h = await sha256(`${login}:${password}`);
  const user = OFFLINE_USERS.find((u) => u.user.login === login && u.hash === h)?.user ?? null;
  if (!user) return null;
  // Demo: faollashtirilgan tarif faqat shu kirish davomida — qayta kirganda asl tarif qaytadi.
  writeOfflinePlan(user.id, null);
  return user;
}

/** Javob JSON emas (masalan, statik hosting index.html qaytardi) — backend yo‘q deb hisoblaymiz. */
async function jsonOrNull(res: Response): Promise<unknown> {
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('application/json')) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// Backend’siz rejimda xato urinishlar shu brauzerda sanaladi (backend bo‘lsa — server IP bo‘yicha sanaydi).
const LOCK_KEY = 'kadr.lockout.v1';
function readLocalLock(): LockState {
  try {
    return parseLock(JSON.parse(window.localStorage.getItem(LOCK_KEY) ?? 'null'));
  } catch {
    return { ...EMPTY_LOCK };
  }
}
function writeLocalLock(s: LockState | null) {
  try {
    if (s) window.localStorage.setItem(LOCK_KEY, JSON.stringify(s));
    else window.localStorage.removeItem(LOCK_KEY);
  } catch {
    /* xotirada qolmaydi */
  }
}

function lockedResult(info: LockInfo): LoginResult {
  return info.locked
    ? { ok: false, error: 'locked', forever: info.forever, until: info.until }
    : { ok: false, error: 'invalid', attemptsLeft: info.attemptsLeft };
}

/** Kirish sahifasi ochilganda: blok bormi? (server bo‘lsa — serverdan, bo‘lmasa — brauzerdan) */
export async function loginLockStatus(): Promise<LockInfo> {
  try {
    const res = await fetch(`${API}/auth/lock`);
    const data = (await jsonOrNull(res)) as { locked?: boolean; attemptsLeft?: number; forever?: boolean; until?: number | null } | null;
    if (res.ok && data && typeof data.locked === 'boolean') {
      return data.locked
        ? { locked: true, forever: !!data.forever, until: typeof data.until === 'number' ? data.until : null }
        : { locked: false, attemptsLeft: typeof data.attemptsLeft === 'number' ? data.attemptsLeft : 5 };
    }
  } catch {
    /* backend yo‘q */
  }
  return lockInfo(readLocalLock(), Date.now());
}

export async function login(loginRaw: string, password: string): Promise<LoginResult> {
  const loginName = loginRaw.trim().toLowerCase();
  if (!loginName || !password) return { ok: false, error: 'missing' };
  let res: Response | null = null;
  try {
    res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: loginName, password }),
    });
  } catch {
    res = null;
  }
  const data = res
    ? ((await jsonOrNull(res)) as { token?: string; user?: unknown; error?: string; attemptsLeft?: number; forever?: boolean; until?: number | null } | null)
    : null;

  if (res && data) {
    if (res.ok && typeof data.token === 'string' && isUser(data.user)) {
      verified = true;
      set({ token: data.token, user: data.user, offline: false });
      return { ok: true, offline: false };
    }
    if (res.status === 401) return { ok: false, error: 'invalid', attemptsLeft: typeof data.attemptsLeft === 'number' ? data.attemptsLeft : null };
    if (res.status === 423) return { ok: false, error: 'locked', forever: !!data.forever, until: typeof data.until === 'number' ? data.until : null };
    if (res.status === 400) return { ok: false, error: 'missing' };
    return { ok: false, error: 'server' };
  }

  // Backend topilmadi — brauzerdagi demo tekshiruv (blok ham shu brauzerda hisoblanadi).
  const now = Date.now();
  const lock = readLocalLock();
  const before = lockInfo(lock, now);
  if (before.locked) return lockedResult(before);
  const user = await offlineLogin(loginName, password);
  if (!user) {
    const r = registerFailure(lock, now);
    writeLocalLock(r.state);
    return lockedResult(r.info);
  }
  writeLocalLock(null);
  verified = true;
  set({ token: 'offline', user, offline: true });
  return { ok: true, offline: true };
}

export async function logout() {
  const s = session;
  set(null);
  verified = false;
  if (s && !s.offline) {
    try {
      await fetch(`${API}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${s.token}` } });
    } catch {
      /* baribir chiqildi */
    }
  }
}

/** Sahifa ochilganda saqlangan tokenni server orqali tekshirish (muddati o‘tgan bo‘lsa — chiqariladi). */
export async function verifySession() {
  const s = session;
  if (!s || verified || s.offline) return;
  try {
    const res = await fetch(`${API}/auth/me`, { headers: { Authorization: `Bearer ${s.token}` } });
    const data = (await jsonOrNull(res)) as { user?: unknown } | null;
    if (!data) return; // backend yo‘q — saqlangan sessiya qoladi
    if (res.status === 401) set(null);
    else if (res.ok && isUser(data.user)) set({ ...s, user: data.user });
    verified = true;
  } catch {
    /* tarmoq yo‘q — sessiya qoladi */
  }
}

export const PLAN_DISCOUNT: Record<Plan, number> = { free: 0, standard: 5, pro: 10 };

// ---------- litsenziya ----------

export type LicenseError = 'format' | 'invalid' | 'already' | 'many' | 'server' | 'auth';
export type LicenseResult = { ok: true; plan: Plan } | { ok: false; error: LicenseError; plan?: Plan };

/** "kadr pro a1b2 c3d4" → "KADRPROA1B2C3D4" */
export const normalizeLicense = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Yozish davomida ko‘rinish: KADR-PRO-XXXX-XXXX */
export function formatLicense(input: string): string {
  const c = normalizeLicense(input).slice(0, 15);
  const parts = [c.slice(0, 4), c.slice(4, 7), c.slice(7, 11), c.slice(11, 15)].filter(Boolean);
  return parts.join('-');
}

const LICENSE_RE = /^KADR(PRO|STD)[A-Z0-9]{8}$/;

async function offlineLicense(code: string): Promise<Plan | null> {
  if (!crypto?.subtle) return null;
  const h = await sha256(code);
  const lic = (LICENSES as { plan: Plan; hash: string }[]).find((l) => l.hash === h);
  return lic ? lic.plan : null;
}

function applyPlan(plan: Plan) {
  const s = session;
  if (!s) return;
  if (s.offline) writeOfflinePlan(s.user.id, plan);
  set({ ...s, user: { ...s.user, plan } });
}

export async function activateLicense(raw: string): Promise<LicenseResult> {
  const s = session;
  if (!s) return { ok: false, error: 'auth' };
  const code = normalizeLicense(raw);
  if (!LICENSE_RE.test(code)) return { ok: false, error: 'format' };

  if (!s.offline) {
    let res: Response | null = null;
    try {
      res = await fetch(`${API}/license/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.token}` },
        body: JSON.stringify({ code }),
      });
    } catch {
      res = null;
    }
    const data = res ? ((await jsonOrNull(res)) as { user?: unknown; error?: string } | null) : null;
    if (res && data) {
      if (res.ok && isUser(data.user)) {
        set({ ...s, user: data.user });
        return { ok: true, plan: data.user.plan };
      }
      if (res.status === 409) return { ok: false, error: 'already', plan: s.user.plan };
      if (res.status === 404) return { ok: false, error: 'invalid' };
      if (res.status === 400) return { ok: false, error: 'format' };
      if (res.status === 429) return { ok: false, error: 'many' };
      if (res.status === 401) return { ok: false, error: 'auth' };
      return { ok: false, error: 'server' };
    }
    // Backend javob bermadi — brauzerdagi tekshiruvga o‘tamiz.
  }
  const plan = await offlineLicense(code);
  if (!plan) return { ok: false, error: 'invalid' };
  if (plan === s.user.plan) return { ok: false, error: 'already', plan };
  if (!s.offline) set({ ...s, offline: true });
  applyPlan(plan);
  return { ok: true, plan };
}

/** Demo: obunani bekor qilib, bepul tarifga qaytish. */
export async function resetPlan(): Promise<void> {
  const s = session;
  if (!s) return;
  if (!s.offline) {
    try {
      const res = await fetch(`${API}/license/reset`, { method: 'POST', headers: { Authorization: `Bearer ${s.token}` } });
      const data = (await jsonOrNull(res)) as { user?: unknown } | null;
      if (res.ok && data && isUser(data.user)) {
        set({ ...s, user: data.user });
        return;
      }
    } catch {
      /* zaxiraga o‘tamiz */
    }
  }
  applyPlan('free');
}
