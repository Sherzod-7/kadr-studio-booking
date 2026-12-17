// Profil avatari: foydalanuvchi tanlagan rasm (Higgsfield’da yaratilgan estetik avatarlar).
// Har bir hisob uchun alohida, brauzerda (localStorage) saqlanadi. Tanlanmagan bo‘lsa — ismning bosh harfi.
import { useSyncExternalStore } from 'react';

export interface Avatar {
  id: string;
  src: string;
}

export const AVATARS: Avatar[] = [
  { id: 'cat', src: 'media/avatars/cat.webp' },
  { id: 'sakura', src: 'media/avatars/sakura.webp' },
  { id: 'lofi', src: 'media/avatars/lofi.webp' },
  { id: 'astronaut', src: 'media/avatars/astronaut.webp' },
  { id: 'fox', src: 'media/avatars/fox.webp' },
  { id: 'camera', src: 'media/avatars/camera.webp' },
  { id: 'bunny', src: 'media/avatars/bunny.webp' },
];

const KEY = 'kadr.avatars.v1';
type Map = Record<string, string>;

function read(): Map {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? (v as Map) : {};
  } catch {
    return {};
  }
}

let state: Map = typeof window === 'undefined' ? {} : read();
const listeners = new Set<() => void>();

export function setAvatar(userId: string, avatarId: string | null): void {
  const next = { ...state };
  if (avatarId) next[userId] = avatarId;
  else delete next[userId];
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* xotirada qoladi */
  }
  listeners.forEach((l) => l());
}

/** Foydalanuvchining avatari (yoki null — bosh harf ko‘rsatiladi). */
export function useAvatar(userId: string | undefined): Avatar | null {
  const map = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
  const id = userId ? map[userId] : undefined;
  return AVATARS.find((a) => a.id === id) ?? null;
}
