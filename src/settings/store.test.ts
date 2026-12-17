// Fasl qoidasi: saytga yangi kirish har doim bahor; tanlangan fasl faqat shu tab sessiyasida (F5) saqlanadi.
import { beforeEach, describe, expect, it, vi } from 'vitest';

class MemStorage {
  private m = new Map<string, string>();
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  clear() {
    this.m.clear();
  }
}

let local: MemStorage;
let session: MemStorage;

function stubBrowser() {
  vi.stubGlobal('window', { localStorage: local, sessionStorage: session, matchMedia: () => ({ matches: false }) });
  vi.stubGlobal('document', { documentElement: { dataset: {}, style: {} }, querySelector: () => null });
}

async function freshStore() {
  vi.resetModules();
  stubBrowser();
  return import('./store');
}

describe('fasl sozlamasi', () => {
  beforeEach(() => {
    local = new MemStorage();
    session = new MemStorage();
  });

  it('yangi kirishda bahor bo‘ladi', async () => {
    const s = await freshStore();
    expect(s.getSettings().season).toBe('spring');
  });

  it('F5 (shu sessiya) tanlangan faslni saqlaydi', async () => {
    let s = await freshStore();
    s.setSettings({ season: 'autumn', lang: 'en' });
    s = await freshStore(); // sahifa qayta yuklandi
    expect(s.getSettings().season).toBe('autumn');
    expect(s.getSettings().lang).toBe('en');
  });

  it('yangi tab/kirishda yana bahor, boshqa sozlamalar esa qoladi', async () => {
    let s = await freshStore();
    s.setSettings({ season: 'winter', theme: 'dark' });
    session = new MemStorage(); // yangi sessiya
    s = await freshStore();
    expect(s.getSettings().season).toBe('spring');
    expect(s.getSettings().theme).toBe('dark');
  });

  it('localStorage’dagi eski fasl e’tiborga olinmaydi', async () => {
    local.setItem('kadr.settings.v1', JSON.stringify({ lang: 'uz', theme: 'light', season: 'summer', effects: true, sound: true }));
    const s = await freshStore();
    expect(s.getSettings().season).toBe('spring');
  });
});
