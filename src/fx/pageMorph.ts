// Sahifalar orasida “oqib o‘tuvchi” shisha panellar (View Transitions API).
//
// Sahifa almashganda eski sahifadagi ko‘rinib turgan shisha panellar yo‘qolib qolmaydi:
// har biri yangi sahifadagi mos panel joyiga suzib boradi va o‘lchami, shakli o‘zgaradi.
//  • Mos juftlik: bir xil `data-morph` qiymati (masalan, studiya kartasining rasmi → studiya galereyasi).
//  • Qolganlari tartib bo‘yicha juftlanadi: eski 1-panel → yangi 1-panel, 2 → 2 ...
//  • Brauzer API’ni qo‘llamasa, “Effektlar” o‘chiq yoki tizimda harakat kamaytirilgan bo‘lsa — oddiy almashish.
import { flushSync } from 'react-dom';
import { getSettings } from '../settings/store';

const PANEL_SELECTOR = 'main .glass, main .glass-paper';
const MAX_PANELS = 8;
const MIN_W = 120;
const MIN_H = 56;

type VTDocument = Document & {
  startViewTransition?: (cb: () => void | Promise<void>) => { finished: Promise<void>; ready: Promise<void> };
};

const tagged = new Set<HTMLElement>();
const currentNames = () => new Set([...tagged].map((el) => el.style.getPropertyValue('view-transition-name')));
let running = false;

export function canMorph(): boolean {
  const doc = document as VTDocument;
  if (typeof doc.startViewTransition !== 'function') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (!getSettings().effects) return false;
  if (document.visibilityState !== 'visible') return false;
  return !running;
}

function inView(r: DOMRect): boolean {
  return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
}

function setName(el: HTMLElement, name: string) {
  el.style.setProperty('view-transition-name', name);
  el.style.setProperty('view-transition-class', 'morph');
  tagged.add(el);
}

function clearNames() {
  tagged.forEach((el) => {
    el.style.removeProperty('view-transition-name');
    el.style.removeProperty('view-transition-class');
  });
  tagged.clear();
}

/** Ko‘rinib turgan panellar va maxsus juftliklarga nom beradi. */
function tagVisible() {
  // 1) maxsus juftliklar: data-morph="studio-yorug-loft"
  const used = new Set<string>();
  document.querySelectorAll<HTMLElement>('main [data-morph]').forEach((el) => {
    const key = el.dataset.morph;
    if (!key || used.has(key) || !inView(el.getBoundingClientRect())) return;
    used.add(key);
    setName(el, `m-${key.replace(/[^a-z0-9_-]/gi, '')}`);
  });
  // 2) umumiy panellar — hujjat tartibida, bir-biri ichidagilarsiz
  const picked: HTMLElement[] = [];
  document.querySelectorAll<HTMLElement>(PANEL_SELECTOR).forEach((el) => {
    if (picked.length >= MAX_PANELS || tagged.has(el)) return;
    if (picked.some((p) => p.contains(el))) return;
    const r = el.getBoundingClientRect();
    if (r.width < MIN_W || r.height < MIN_H || !inView(r)) return;
    picked.push(el);
  });
  picked.forEach((el, i) => setName(el, `panel-${i}`));
}

/**
 * Sahifa almashishini animatsiya bilan bajaradi.
 * `update` React holatini o‘zgartiradi; u flushSync ichida chaqiriladi, shunda yangi DOM darhol tayyor bo‘ladi.
 */
export function morphTo(update: () => void) {
  if (!canMorph()) {
    update();
    return;
  }
  const doc = document as VTDocument;
  running = true;
  clearNames();
  tagVisible(); // eski sahifa “surati” olinishidan oldin
  const oldNames = currentNames();
  const root = document.documentElement;
  const dynStyle = document.createElement('style');
  dynStyle.dataset.morph = '';
  document.head.appendChild(dynStyle);
  root.classList.add('vt-run');
  let vt: { finished: Promise<void> };
  try {
    vt = doc.startViewTransition!(async () => {
      clearNames();
      flushSync(update);
      window.scrollTo(0, 0);
      // Chek sahifasi bronni bir zumda asinxron oladi — faqat shu sahifa uchun biroz kutamiz
      // (kutish paytida ekran “muzlaydi”, shuning uchun boshqa sahifalarda kutilmaydi).
      if (window.location.hash.startsWith('#/bron/')) await new Promise((r) => setTimeout(r, 60));
      // Yangi sahifaning o‘z kirish animatsiyalari (bounce-in) o‘tish bilan to‘qnashmasin:
      // panel allaqachon “uchib kelgan”, shuning uchun ular shu sahifada qayta o‘ynalmaydi.
      document
        .querySelectorAll<HTMLElement>('main.page-enter, main .bounce-in, main .pop-in')
        .forEach((el) => el.style.setProperty('animation', 'none'));
      tagVisible(); // yangi sahifadagi joylar
      // Juftsiz panellar: brauzer shisha xiraligini (backdrop-filter) guruhga ko‘chiradi,
      // shuning uchun faqat eski yoki faqat yangi sahifadagi panel guruhini ham butunlay so‘ndiramiz/yoqamiz.
      const newNames = currentNames();
      const rules: string[] = [];
      oldNames.forEach((n) => { if (!newNames.has(n)) rules.push(`::view-transition-group(${n}){animation:vt-out .22s ease both}`); });
      newNames.forEach((n) => { if (!oldNames.has(n)) rules.push(`::view-transition-group(${n}){animation:vt-in .34s .1s ease both}`); });
      dynStyle.textContent = rules.join('\n');
    });
  } catch {
    running = false;
    root.classList.remove('vt-run');
    dynStyle.remove();
    clearNames();
    update();
    return;
  }
  vt.finished.finally(() => {
    dynStyle.remove();
    clearNames();
    root.classList.remove('vt-run');
    running = false;
  });
}
