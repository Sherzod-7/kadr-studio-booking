// Kirish introsi (2.5D, videosiz): kamera bulutlar orasidan pastga tushib, tanlangan fasl manzarasiga qo‘nadi.
// Hammasi CSS animatsiya va sayt fonidagi o‘sha fasl surati bilan qilingan, shuning uchun:
//   • qotmaydi — tarmoqdan video kutilmaydi, faqat transform/opacity animatsiyalari (GPU);
//   • tiniq — surat 2560 px gacha, ekranga mosi tanlanadi;
//   • yengil — sayt baribir yuklaydigan fon suratidan boshqa hech narsa yuklanmaydi;
//   • oxirgi kadr aynan sayt foni (inset −2% + cover), intro tugagach sayt chok bilinmay ochiladi.
// 2.5D: uzoq qatlam (osmon, tog‘lar, ko‘l) va yaqin qatlam (old tomondagi o‘tloq) har xil tezlikda
// harakatlanadi, oldinda bulutlar tarqaladi va fasl zarralari uchadi: bahorda sakura gulbarglari,
// yozda quyosh zarralari, kuzda sariq barglar, qishda qor.
//   • Faqat tab sessiyasidagi birinchi kirishda chiqadi (F5 bosilganda chiqmaydi); fasl — foydalanuvchi tanlagani.
//   • "O‘tkazib yuborish" tugmasi, Esc/Enter/bo‘sh joy ham ishlaydi.
//   • Surat 5 soniyada yuklanmasa — intro o‘tkazib yuboriladi (sayt baribir ochiladi).
import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { getSettings, type Season } from '../../settings/store';

const SEEN_KEY = 'kadr.intro.seen.v1';
const FADE_MS = 900;
/** Intro davomiyligi (CSS dagi --intro-dur bilan bir xil). */
const DURATION_MS = 6200;
const LOAD_LIMIT_MS = 5000;
/** Har fasl suratining 40 px nusxasi: asosiy surat yuklanguncha bulutlar ortida ko‘rinib turadi. */
const LQIPS: Record<Season, string> = {"spring": "data:image/webp;base64,UklGRmgBAABXRUJQVlA4IFwBAADwBwCdASooABcAPrVUoU4nJKKiJWmY4BaJbACsMoMrkLZz9QtqkgurTuGCkrPc+Lzdf0LNkRKgDKNMicPFXSZoMdAq8R5GajAA97zm84sbliG7ceOHyH86cG8BqnXloGefjNjAN7zat8fAa5aKyRvp7MMwweWn6qR38vFyPLpoSf6EeeHGigwZhoUuVp0z7fF2kqnPZ9ubX9EK3mPE2IPKuNP3DBQn2hzgBbinwwmEeU4DwEvTdJICpfbx+scV6qovtSZfcrFBvkn0RBFEMxqVmWQO5Pbq35ofJZwBwJf9i3ysltzMcEw22vEW15uM5ZDzT+kC8eMSxkm5HQhU8w2w++Ubi4GWtfwuV7N/WhuLzZ2gxFz4NsTUUjgDYFkygzQHnEgyfGiLZpxFvtTzTXR7598bCFQSTty6/2QbwM3X2wy7ZSzdsIk34/Dr1noU8gEiJWzKInBSZBixQAA=", "summer": "data:image/webp;base64,UklGRooBAABXRUJQVlA4IH4BAACQCACdASooABcAPrVSok0nJKMiJWsw4BaJbACsMxx9DoM7aF5vP/KcWdEB+y+ScNpulJRgq0kt6E8YwaqN9dkSHsUzzqBuNPJVoqEoAAD+2XG4TlIDSI6621AfABEUEsW5XbSG5OVkVrrvPUnFmvbuoJWA6QKAtvt5mYQc67/70Ej+CvHu+sPIu6FvClPvZ0uN/qBG0nD9xJ6CIVf9Ig0rbJwHjbczIS7jkLRJ0Y9EryKL8T1O8qzwgFwi0b4F45p4scJiqJdeMprVyFzVDBH4PGQdScbG6RGV9DiAtPbFAiuzP5Bfnun+TnOFuSwQylG6GltO9XwmukeDVlPfenbojL3OMq8jg5hxWl2Cb/I4mr4v9EDVv86yZMDAe9P0rKv6xrCF+9uv4xiwiO8jdicYCKJNY8UISynwCauyf157jVOw8YrOPkuvfkWCYM4U28RHHZ3zqXqmFjaM8mpl8HhbWZxkEADzoSkjEA533H+K2QNDCCfb8AOBNsqeMAAA", "autumn": "data:image/webp;base64,UklGRnYBAABXRUJQVlA4IGoBAACQCACdASooABcAPrVWok2nJKMiJWmY4BaJagCdMoR+NIErPVSk42agRqQcOkM3uV4RLrDNLdGOzDo4X+6TmhCNs+Gs97SjlFXixDuBAAD+qchPW6GJxSYD5cHGCc6AFTjnS683LT4KX4krk2ReTQHwwOezNyHcxv/HsoZcusEqNWxSivfbW/S+t8ztY2eJseTv9btl+s879+9f6WOWPLvHXYUmiNGfeYoQhYAkd+09EDDDPx1/30OiW47ZLwKlBNmnEwUKP8hhDuoAjlxoL4bvrERZ5p7hWNG918KyO0BQ7R9Gze4bxfpEwDopVrz2div4KeNPHB0fTHxlHtvVhsvtUGWTEYalqy4cU+iNQ07mwT/fWdcLHZS3fhGZqB5fohQUaO60yl91loViXP79LC33FXlfAhaERf7jRPIupFkoRkYVABZzzxYW9r5b2pFvRtjQ1jkV+Q8CTnY5OP/u31XdWEwRcP8WCoQAAA==", "winter": "data:image/webp;base64,UklGRhYBAABXRUJQVlA4IAoBAAAQBwCdASooABcAPrVWo02nJKMiJWmY4BaJYwCw7zP4lVN+B2TULTqX2xFl+lPdMWOZdWhBLEDR4nmXKAVTBivgAADh1ySR9V6PWf+0YYVc8tLqc5usE2XA+qwGQmJ0ZYhdCyhiVuo5wCMboFzTdBuEF8Jrm73VJr6JBzGjrpjsfa4uGy1lqkqBddELq3XrLHmM7oW8rEHpr9djH9RYekC231iNxg/LF1Q13OqnWeZo19UuTzA0+DBVctuxo3ombhNdE3FKLdHw9WWRbpxNAf0fEM5obOH42jL0XeVw7mZFqTWmiMj2bkl/Ik0nR2kutzunBM11lnEwlMSnHB3J8j3/+xIYOILYtEAAAA=="};

function shouldPlay(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.sessionStorage.getItem(SEEN_KEY)) return false;
    // Darhol belgilaymiz: intro paytida F5 bosilsa ham qayta chiqmaydi.
    window.sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* sessionStorage yo‘q — baribir bir marta ko‘rsatamiz */
  }
  return true;
}

// Sahifa yuklanganda bir marta hisoblanadi (StrictMode ikki marta render qilsa ham o‘zgarmaydi).
const PLAY_ON_LOAD = shouldPlay();
const SEASON: Season = typeof window !== 'undefined' ? getSettings().season : 'spring';

/** Sayt fonidagi <img srcset> tanlaydigan o‘lchamga yaqin surat (keyin keshdan olinadi). */
function pickImage(): string {
  const px = Math.max(window.innerWidth, window.innerHeight * (2560 / 1448)) * Math.min(window.devicePixelRatio || 1, 2);
  const w = px <= 1280 ? 1280 : px <= 1920 ? 1920 : 2560;
  return `media/bg-${SEASON}-${w}.webp`;
}
const IMG = PLAY_ON_LOAD ? pickImage() : '';

/** Suratni sahifa ochilishi bilan yuklab, dekodlab qo‘yamiz — animatsiya boshlanganda kadr tushmasin. */
/** Yaqin qatlam: o‘sha suratning pastki qismi (tepasi shaffof) — CSS mask’siz, tez chiziladi. */
const NEAR = `media/intro-near-${SEASON}-1280.webp`;
function decode(src: string): Promise<void> {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return img.decode().catch(() => (img.complete && img.naturalWidth ? undefined : Promise.reject(new Error(src))));
}
const IMG_READY: Promise<void> | null = PLAY_ON_LOAD ? Promise.all([decode(IMG), decode(NEAR)]).then(() => undefined) : null;
IMG_READY?.catch(() => undefined);

// Fasl zarralari (gulbarg / barg / qor / quyosh zarrasi): joyi, o‘lchami, tezligi — har safar bir xil.
const PETALS = Array.from({ length: SEASON === 'winter' ? 34 : 16 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  size: (8 + ((i * 7) % 9)) * (i % 3 === 2 ? 1.6 : 1),
  delay: `${((i * 0.37) % 2.6).toFixed(2)}s`,
  dur: `${(4.2 + ((i * 0.53) % 2.4)).toFixed(2)}s`,
  drift: `${(((i * 29) % 21) - 10) * 1.4}vw`,
  depth: i % 3,
}));

type Phase = 'off' | 'load' | 'play' | 'leave';

export function Intro() {
  const [phase, setPhase] = useState<Phase>(PLAY_ON_LOAD ? 'load' : 'off');
  const { t } = useI18n();

  const finish = useCallback(() => {
    setPhase((p) => (p === 'load' || p === 'play' ? 'leave' : p));
  }, []);

  // Surat tayyor bo‘lgach animatsiya boshlanadi; 5 soniyada ulgurmasa — introsiz davom etamiz.
  useEffect(() => {
    if (phase !== 'load' || !IMG_READY) return;
    let alive = true;
    const limit = window.setTimeout(() => alive && finish(), LOAD_LIMIT_MS);
    IMG_READY.then(
      () => {
        if (!alive) return;
        window.clearTimeout(limit);
        // Bir kadr kutamiz: boshlang‘ich holat chizilib bo‘lsin, keyin animatsiya silliq boshlanadi.
        requestAnimationFrame(() => requestAnimationFrame(() => alive && setPhase((p) => (p === 'load' ? 'play' : p))));
      },
      () => alive && finish(),
    );
    return () => {
      alive = false;
      window.clearTimeout(limit);
    };
  }, [phase, finish]);

  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setTimeout(finish, DURATION_MS);
    return () => window.clearTimeout(id);
  }, [phase, finish]);

  useEffect(() => {
    if (phase !== 'leave') return;
    const id = window.setTimeout(() => setPhase('off'), FADE_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'load' && phase !== 'play') return;
    document.documentElement.classList.add('intro-on');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, finish]);

  useEffect(() => {
    if (phase === 'off') document.documentElement.classList.remove('intro-on');
  }, [phase]);

  if (phase === 'off') return null;

  const photo = { backgroundImage: `url(${IMG}), url(${LQIPS[SEASON]})` };
  return (
    <div
      data-season={SEASON}
      className={`intro ${phase === 'play' || phase === 'leave' ? 'is-playing' : ''} ${phase === 'leave' ? 'is-leaving' : ''}`}
      style={{ '--intro-dur': `${DURATION_MS / 1000}s` } as React.CSSProperties}
      role="presentation"
    >
      <div className="intro__stage" aria-hidden="true">
        {/* Uzoq qatlam: osmon, tog‘lar, ko‘l */}
        <div className="intro__far" style={photo} />
        {/* Yaqin qatlam: old tomondagi o‘tloq — tezroq ko‘tariladi, chuqurlik hissi beradi */}
        <div className="intro__near" style={{ backgroundImage: `url(${NEAR})` }} />
        <div className="intro__sun" />
        {/* Bulutlar: kamera ularning orasidan o‘tib, pastga tushadi */}
        <div className="intro__haze" />
        <div className="intro__cloud intro__cloud--1" />
        <div className="intro__cloud intro__cloud--2" />
        <div className="intro__cloud intro__cloud--3" />
        <div className="intro__cloud intro__cloud--4" />
        <div className="intro__petals">
          {PETALS.map((p, i) => (
            <span
              key={i}
              className={`intro__petal intro__petal--d${p.depth}`}
              style={{ left: p.left, width: p.size, height: p.size * 0.7, animationDelay: p.delay, animationDuration: p.dur, '--drift': p.drift } as React.CSSProperties}
            />
          ))}
        </div>
      </div>
      {/* Sayt fonidagi yengil parda: intro oxirida asta paydo bo‘ladi va fonga aynan mos keladi. */}
      <div className="intro__tint" aria-hidden="true" />
      <div className="intro__title" aria-hidden="true">
        <span className="intro__word">Kadr</span>
        <span className="intro__word intro__word--thin">Studio</span>
      </div>
      <h1 className="sr-only">Kadr Studio</h1>
      <button type="button" className="intro__skip" data-sfx="none" onClick={finish}>
        {t('intro.skip')}
        <span aria-hidden="true"> →</span>
      </button>
    </div>
  );
}
