// Kirish (login) holati. Asosiy yo‘l — backend (server/index.mjs, /api/auth/*).
// Sayt backend’siz statik hostingda ochilsa (masalan, GitHub Pages), o‘sha demo hisoblar
// brauzerning o‘zida SHA-256 xeshi orqali tekshiriladi va bu foydalanuvchiga aytiladi.
import { useSyncExternalStore } from 'react';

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
export type LoginError = 'invalid' | 'missing' | 'many' | 'server';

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

async function offlineLogin(login: string, password: string): Promise<User | null> {
  if (!crypto?.subtle) return null;
  const h = await sha256(`${login}:${password}`);
  return OFFLINE_USERS.find((u) => u.user.login === login && u.hash === h)?.user ?? null;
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

export async function login(loginRaw: string, password: string): Promise<{ ok: true; offline: boolean } | { ok: false; error: LoginError }> {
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
  const data = res ? ((await jsonOrNull(res)) as { token?: string; user?: unknown; error?: string } | null) : null;

  if (res && data) {
    if (res.ok && typeof data.token === 'string' && isUser(data.user)) {
      verified = true;
      set({ token: data.token, user: data.user, offline: false });
      return { ok: true, offline: false };
    }
    if (res.status === 401) return { ok: false, error: 'invalid' };
    if (res.status === 429) return { ok: false, error: 'many' };
    if (res.status === 400) return { ok: false, error: 'missing' };
    return { ok: false, error: 'server' };
  }

  // Backend topilmadi — brauzerdagi demo tekshiruv.
  const user = await offlineLogin(loginName, password);
  if (!user) return { ok: false, error: 'invalid' };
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
