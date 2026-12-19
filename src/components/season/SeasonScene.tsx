// Fasl manzarasi: orqa fondagi tabiat surati (silliq almashadi) + faslga mos zarrachalar.
//   Qish  — qor yog‘adi
//   Kuz   — sariq-to‘q sariq barglar to‘kiladi
//   Bahor — pushti sakura gulbarglari uchadi
//   Yoz   — oddiy (zarrachasiz), faqat yengil quyosh nuri
import { useEffect, useRef, useState } from 'react';
import { seasonBackgrounds } from '../../data/media.generated';
import { useSettings, type Season } from '../../settings/store';

const FALLBACK_GRADIENT: Record<Season, string> = {
  spring: 'linear-gradient(160deg,#fbd3e0 0%,#c9e7f2 55%,#a8d5a2 100%)',
  summer: 'linear-gradient(160deg,#8fd3fe 0%,#bfe9ff 45%,#7cc47f 100%)',
  autumn: 'linear-gradient(160deg,#f6c27a 0%,#e9a15b 45%,#8c5a3c 100%)',
  winter: 'linear-gradient(160deg,#dfe9f5 0%,#b9cde4 50%,#e8eef5 100%)',
};

function BackgroundLayer({ season, active }: { season: Season; active: boolean }) {
  const bg = seasonBackgrounds[season];
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={`scene__layer ${active ? 'is-active' : ''}`} style={{ backgroundImage: FALLBACK_GRADIENT[season] }} aria-hidden="true">
      {bg && (
        <img
          className={loaded ? 'is-loaded' : ''}
          src={bg.src}
          srcSet={bg.srcSet}
          sizes="100vw"
          alt=""
          decoding="async"
          // Faqat faol fasl surati darhol yuklanadi, qolganlari — kerak bo‘lganda.
          loading={active ? 'eager' : 'lazy'}
          onLoad={() => setLoaded(true)}
          ref={(el) => {
            if (el?.complete && el.naturalWidth > 0 && !loaded) setLoaded(true);
          }}
        />
      )}
    </div>
  );
}

export function SeasonScene() {
  const { season, effects } = useSettings();
  // Bir marta ko‘rilgan fasllar DOM’da qoladi — qayta tanlanganda surat keshdan darhol chiqadi.
  const [seen, setSeen] = useState<Season[]>([season]);
  useEffect(() => {
    setSeen((s) => (s.includes(season) ? s : [...s, season]));
  }, [season]);

  return (
    <div className="scene" aria-hidden="true">
      {seen.map((s) => (
        <BackgroundLayer key={s} season={s} active={s === season} />
      ))}
      <div className="scene__tint" />
      {effects && season !== 'summer' && <Particles season={season} />}
      {season === 'summer' && <div className="scene__sun" />}
    </div>
  );
}

// ---------------- zarrachalar (canvas) ----------------

interface P {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  sway: number;
  phase: number;
  color: string;
  depth: number;
}

const LEAF_COLORS = ['#f2b705', '#f29f05', '#e8891c', '#d9661f', '#f6c945', '#c4521b'];
const PETAL_COLORS = ['#ffd1dc', '#ffb7c9', '#ffc4d6', '#fbe0e8', '#f7a8c0'];

function spawn(season: Season, w: number, h: number, initial: boolean): P {
  const depth = 0.4 + Math.random() * 0.6;
  const base = {
    x: Math.random() * w,
    y: initial ? Math.random() * h : -20 - Math.random() * 60,
    rot: Math.random() * Math.PI * 2,
    phase: Math.random() * Math.PI * 2,
    depth,
  };
  if (season === 'winter') {
    return { ...base, r: (1.2 + Math.random() * 2.8) * depth, vx: 0, vy: (0.35 + Math.random() * 0.7) * depth, vr: 0, sway: 0.4 + Math.random() * 0.6, color: '#ffffff' };
  }
  if (season === 'autumn') {
    return {
      ...base,
      r: (7 + Math.random() * 7) * depth,
      vx: 0.2 + Math.random() * 0.4,
      vy: (0.6 + Math.random() * 0.8) * depth,
      vr: (Math.random() - 0.5) * 0.05,
      sway: 1 + Math.random() * 1.4,
      color: LEAF_COLORS[Math.floor(Math.random() * LEAF_COLORS.length)],
    };
  }
  return {
    ...base,
    r: (4 + Math.random() * 4) * depth,
    vx: 0.3 + Math.random() * 0.5,
    vy: (0.45 + Math.random() * 0.6) * depth,
    vr: (Math.random() - 0.5) * 0.04,
    sway: 0.8 + Math.random() * 1.2,
    color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
  };
}

function drawLeaf(ctx: CanvasRenderingContext2D, p: P) {
  const s = p.r;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.9, s * 0.5, 0, s);
  ctx.bezierCurveTo(-s * 0.9, s * 0.5, -s * 0.9, -s * 0.6, 0, -s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,10,.45)';
  ctx.lineWidth = Math.max(0.6, s / 10);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.9);
  ctx.lineTo(0, s * 1.25);
  ctx.stroke();
}

function drawPetal(ctx: CanvasRenderingContext2D, p: P) {
  const s = p.r;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.bezierCurveTo(s * 1.1, s * 0.4, s * 0.8, -s * 0.9, s * 0.18, -s);
  ctx.lineTo(0, -s * 0.72); // sakura gulbargining uchidagi kertik
  ctx.lineTo(-s * 0.18, -s);
  ctx.bezierCurveTo(-s * 0.8, -s * 0.9, -s * 1.1, s * 0.4, 0, s);
  ctx.fill();
}

function Particles({ season }: { season: Season }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let list: P[] = [];
    let raf = 0;
    let last = performance.now();
    let t = 0;

    const target = () => {
      const area = (w * h) / (1280 * 800);
      const base = season === 'winter' ? 140 : season === 'autumn' ? 34 : 48;
      return Math.round(Math.min(1.6, Math.max(0.35, area)) * base * (reduced ? 0.3 : 1));
    };

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = target();
      if (list.length > n) list = list.slice(0, n);
      while (list.length < n) list.push(spawn(season, w, h, true));
    };

    const frame = (now: number) => {
      const dt = Math.min(3, (now - last) / 16.67); // 60 fps ga nisbatan
      last = now;
      // Intro ko‘rsatilayotganda (u butun ekranni yopadi) chizmaymiz — intro animatsiyasi silliq bo‘lsin.
      if (document.documentElement.classList.contains('intro-on')) {
        raf = requestAnimationFrame(frame);
        return;
      }
      t += dt;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const swayX = Math.sin(t * 0.02 * p.sway + p.phase) * p.sway * 0.6;
        p.x += (p.vx + swayX) * dt;
        p.y += p.vy * dt * (reduced ? 0.5 : 1);
        p.rot += p.vr * dt;
        if (p.y - p.r > h || p.x - p.r > w + 40 || p.x + p.r < -40) {
          list[i] = spawn(season, w, h, false);
          continue;
        }
        if (season === 'winter') {
          ctx.globalAlpha = 0.55 + p.depth * 0.45;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.globalAlpha = 0.65 + p.depth * 0.35;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          // Aylanib tushayotgandek: bir o‘q bo‘yicha siqiladi.
          ctx.scale(1, 0.55 + Math.abs(Math.sin(t * 0.03 + p.phase)) * 0.45);
          if (season === 'autumn') drawLeaf(ctx, p);
          else drawPetal(ctx, p);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [season]);

  return <canvas ref={ref} className={`scene__particles scene__particles--${season}`} />;
}
