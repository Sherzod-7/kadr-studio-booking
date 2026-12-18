// Interfeys tovushlari (SFX).
//   click   — tugmalar va havolalar
//   pop     — tanlash: radio/checkbox, chiplar, sana, vaqt, xaritadagi tuman
//   success — obuna faollashdi, hisobga kirildi
//   receipt — to‘lovdan keyin elektron chek chiqqanda
//   message — AI Agent javobi keldi
// Web Audio API: fayllar birinchi bosishda bir marta yuklanadi, keyin kechikishsiz chalinadi.
// Sozlamalarda “Tovushlar” o‘chirilsa — hech narsa chalinmaydi.
import { getSettings } from '../settings/store';

export type Sfx = 'click' | 'pop' | 'success' | 'message' | 'receipt';

const FILES: Record<Sfx, string> = {
  click: 'media/sfx/click.mp3',
  pop: 'media/sfx/pop.mp3',
  success: 'media/sfx/success.mp3',
  message: 'media/sfx/message.mp3',
  receipt: 'media/sfx/receipt.mp3',
};
/** Har bir tovushning balandligi (0–1): sayt ovozi bezovta qilmasin. */
const GAIN: Record<Sfx, number> = { click: 0.2, pop: 0.26, success: 0.3, message: 0.25, receipt: 0.34 };

type Ctx = AudioContext;
let ctx: Ctx | null = null;
const buffers = new Map<Sfx, AudioBuffer>();
let loading: Promise<void> | null = null;
const lastPlayed = new Map<Sfx, number>();
let lastAny = 0;

function context(): Ctx | null {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function load(): Promise<void> {
  if (loading) return loading;
  const c = context();
  if (!c) return Promise.resolve();
  loading = Promise.all(
    (Object.keys(FILES) as Sfx[]).map(async (name) => {
      try {
        const res = await fetch(FILES[name]);
        const data = await res.arrayBuffer();
        buffers.set(name, await c.decodeAudioData(data));
      } catch {
        /* tovushsiz ishlayveradi */
      }
    }),
  ).then(() => undefined);
  return loading;
}

export function playSfx(name: Sfx): void {
  if (!getSettings().sound) return;
  const c = context();
  if (!c) return;
  const now = performance.now();
  // Bir hodisa ikki marta tovush chiqarmasin (masalan, label + input) va tez bosilganda “pulemyot” bo‘lmasin.
  if (now - (lastPlayed.get(name) ?? 0) < 70) return;
  if ((name === 'click' || name === 'pop') && now - lastAny < 40) return;
  lastPlayed.set(name, now);
  lastAny = now;
  if (c.state === 'suspended') void c.resume();
  const buf = buffers.get(name);
  if (!buf) {
    void load().then(() => {
      // Birinchi bosishda fayl hali yuklanmagan bo‘lishi mumkin — yuklangach darhol chalamiz.
      const b = buffers.get(name);
      if (b && performance.now() - now < 400) start(c, b, name);
    });
    return;
  }
  start(c, buf, name);
}

function start(c: Ctx, buf: AudioBuffer, name: Sfx) {
  try {
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = GAIN[name];
    src.connect(g).connect(c.destination);
    src.start();
  } catch {
    /* e’tiborsiz */
  }
}

// ---------- avtomatik ulash: butun sayt bo‘ylab bosishlar ----------
const POP_SELECTOR = '.chip, .date-chip, .slot, .seg__item, .season-opt, .switch, .map-district, .district-btn, .leaflet-marker-icon, .preset-btn, .gallery button';
const CLICK_SELECTOR = 'button, a[href], [role="button"], summary';

function onClick(e: MouseEvent) {
  const el = e.target instanceof Element ? e.target : null;
  if (!el) return;
  const tagged = el.closest<HTMLElement>('[data-sfx]');
  if (tagged) {
    const v = tagged.dataset.sfx as Sfx | 'none';
    if (v !== 'none') playSfx(v);
    return;
  }
  // Radio/checkbox o‘zgarishlarini “change” hodisasi ovozlaydi — bu yerda takrorlamaymiz.
  if (el.closest('label') && el.closest('label')!.querySelector('input[type="radio"], input[type="checkbox"]')) return;
  if (el.closest(POP_SELECTOR)) {
    const btn = el.closest('button, a[href], [role="button"]');
    if (!btn || !(btn as HTMLButtonElement).disabled) playSfx('pop');
    return;
  }
  const btn = el.closest<HTMLButtonElement>(CLICK_SELECTOR);
  if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
  // Formani yuboradigan tugma: natija (muvaffaqiyat) o‘z tovushini chiqaradi, bosish esa oddiy “click”.
  playSfx('click');
}

function onChange(e: Event) {
  const el = e.target;
  if (el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox')) {
    const tagged = el.closest<HTMLElement>('[data-sfx]');
    if (tagged?.dataset.sfx === 'none') return;
    playSfx('pop');
  } else if (el instanceof HTMLSelectElement) playSfx('pop');
}

let installed = false;
export function installSfx(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('click', onClick, true);
  document.addEventListener('change', onChange, true);
  // Fayllarni birinchi foydalanuvchi harakatida oldindan yuklab qo‘yamiz (brauzer ovozga shundan keyin ruxsat beradi).
  const warm = () => {
    if (getSettings().sound) void load();
    window.removeEventListener('pointerdown', warm, true);
    window.removeEventListener('keydown', warm, true);
  };
  window.addEventListener('pointerdown', warm, true);
  window.addEventListener('keydown', warm, true);
}
