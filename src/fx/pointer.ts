// Kursor effektlari:
//   • bosilganda — bosilgan joydan yoyiladigan dumaloq to‘lqin (har bir tugma, havola, chip, tanlov…);
//   • sichqonchada — kursor ortidan silliq ergashadigan dumaloq halqa (“trackmate”):
//     tugma ustiga kelganda kattalashib to‘ladi, bosilganda siqiladi.
// Ikkalasi ham bitta qatlamda (pointer-events: none), sahifa elementlariga tegmaydi va faqat
// transform/opacity bilan animatsiya qilinadi. Halqa faqat sichqoncha bor qurilmalarda (telefonda yo‘q).
const INTERACTIVE =
  'button, a[href], [role="button"], [role="tab"], [role="option"], label, summary, select, .chip, .slot, .date-chip, .leaflet-marker-icon, .leaflet-interactive';

let installed = false;

function isDisabled(el: Element): boolean {
  return (el as HTMLButtonElement).disabled === true || el.getAttribute('aria-disabled') === 'true';
}

export function installPointerFx(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  const layer = document.createElement('div');
  layer.className = 'pfx';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  // ---- bosilganda dumaloq to‘lqin ----
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return;
      const target = e.target instanceof Element ? e.target.closest(INTERACTIVE) : null;
      if (!target || isDisabled(target)) return;
      const r = document.createElement('span');
      r.className = 'pfx__ripple';
      r.style.left = `${e.clientX}px`;
      r.style.top = `${e.clientY}px`;
      layer.appendChild(r);
      r.addEventListener('animationend', () => r.remove(), { once: true });
      window.setTimeout(() => r.remove(), 1200); // zaxira
    },
    { capture: true, passive: true },
  );

  // ---- kursor ortidan ergashuvchi halqa ----
  if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
  const ring = document.createElement('div');
  ring.className = 'pfx__ring';
  const inner = document.createElement('div');
  inner.className = 'pfx__ring-in';
  ring.appendChild(inner);
  layer.appendChild(ring);

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let tx = -100;
  let ty = -100;
  let x = tx;
  let y = ty;
  let raf = 0;

  const tick = () => {
    // Silliq ergashish: har kadrda qolgan masofaning bir qismini bosib o‘tadi.
    const k = reduced ? 1 : 0.22;
    x += (tx - x) * k;
    y += (ty - y) * k;
    ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    if (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1) raf = requestAnimationFrame(tick);
    else raf = 0;
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!ring.classList.contains('is-on')) {
        // Birinchi harakatda halqa kursor joyidan paydo bo‘ladi (ekran burchagidan uchib kelmaydi).
        x = tx;
        y = ty;
        ring.classList.add('is-on');
      }
      const over = e.target instanceof Element ? e.target.closest(INTERACTIVE) : null;
      ring.classList.toggle('is-hover', !!over && !isDisabled(over));
      if (!raf) raf = requestAnimationFrame(tick);
    },
    { passive: true },
  );
  window.addEventListener('pointerdown', (e) => e.pointerType === 'mouse' && ring.classList.add('is-down'), { passive: true });
  window.addEventListener('pointerup', () => ring.classList.remove('is-down'), { passive: true });
  document.documentElement.addEventListener('mouseleave', () => ring.classList.remove('is-on'));
  window.addEventListener('blur', () => ring.classList.remove('is-on'));
}
