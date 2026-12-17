// Kirish introsi: saytga birinchi kirganda kamera osmondan pastga tushib, bahor fonidagi
// manzaraga qo‘nadi. Videoning oxirgi kadri — aynan sayt orqa fonidagi surat, shuning uchun
// intro tugagach sayt "chok"siz ochiladi.
//   • Faqat tab sessiyasidagi birinchi kirishda chiqadi (F5 bosilganda chiqmaydi).
//   • Faqat bahor faslida (boshqa fasllar uchun intro yo‘q).
//   • "O‘tkazib yuborish" tugmasi, Esc/Enter/bo‘sh joy ham ishlaydi.
//   • Avtomatik ijro bloklansa, "Introni ko‘rish" tugmasi chiqadi.
//   • Qotmasligi uchun (Unreal Engine sahifasidagidek): avval birinchi kadr (poster) darhol ko‘rinadi,
//     video esa TO‘LIQ yuklab olingach boshlanadi. Internet sekin bo‘lib, 6 soniyada yuklanmasa —
//     intro o‘tkazib yuboriladi va sayt ochiladi (oq ekran bo‘lmaydi).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { ENTRY_SEASON, getSettings } from '../../settings/store';

const SEEN_KEY = 'kadr.intro.seen.v1';
const FADE_MS = 900;
const LQIP = 'data:image/webp;base64,UklGRhIBAABXRUJQVlA4IAYBAACwBgCdASogABIAPrVMn0mnJCKhMAgA4BaJbACdMuN8qKszW69FHJAVEe8XNgW8AxVFGQR1HT1kZk/QJxJ8fAD+6D9HNU1L3PnaCdRSf40i3+amtPTdNL+efGiMXqjqVf0G1G5ChbFTJqc4bfaZWOEqF8zXMWnaAImn4M6RZVgnOkQLTz5gtPjoZPqoMWTsB2NVk2L1evqrgmN+aVq64W3XNVSzbILaUHUG8dd8HAnMyZxOcwB+YU/KLlror1gnY535xYtUg5FKKCL6Ifh8eDPJr+caYd+TX8xduKHHAXxjDGWCYHjaLdx+vrUcv2dsn4sjRkMgMI2UMbO+DGDUNjApVaFe2AAA';

function shouldPlay(): boolean {
  if (typeof window === 'undefined') return false;
  if (getSettings().season !== ENTRY_SEASON) return false;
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

/** Videoni kutish chegarasi: shundan oshsa intro ko‘rsatilmaydi. */
const LOAD_LIMIT_MS = 6000;

/** Ekran va internetga qarab 720p yoki 1080p. */
function pickSource(): string {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const slow = conn?.saveData || /(^|-)2g|3g/.test(conn?.effectiveType ?? '');
  const px = Math.max(window.innerWidth, window.innerHeight) * Math.min(window.devicePixelRatio || 1, 2);
  return slow || px <= 1400 ? 'media/intro-spring-720.mp4' : 'media/intro-spring-1080.mp4';
}

/**
 * Videoni oldindan TO‘LIQ yuklab olamiz (React chizishini kutmasdan, sahifa ochilishi bilan) —
 * ijro paytida tarmoqdan hech narsa kutilmaydi, shuning uchun video to‘xtab qolmaydi.
 */
const loader = new AbortController();
const VIDEO_URL: Promise<string> | null = PLAY_ON_LOAD
  ? fetch(pickSource(), { signal: loader.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.blob();
      })
      .then((b) => URL.createObjectURL(b))
  : null;
VIDEO_URL?.catch(() => undefined);

type Phase = 'off' | 'play' | 'blocked' | 'leave';

export function Intro() {
  const [phase, setPhase] = useState<Phase>(PLAY_ON_LOAD ? 'play' : 'off');
  // Matn va parda animatsiyalari video haqiqatan boshlanganda yuradi (sekin internetda ham mos keladi).
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const tried = useRef(false);
  const playingRef = useRef(false);
  const { t } = useI18n();

  const finish = useCallback(() => {
    if (!playingRef.current) loader.abort();
    setPhase((p) => (p === 'play' || p === 'blocked' ? 'leave' : p));
  }, []);

  // Brauzer avtomatik ijroni to‘xtatsa (masalan, telefonda quvvat tejash rejimi), intro yo‘qolib
  // qolmaydi: poster va "Introni ko‘rish" tugmasi chiqadi, bosilganda video boshlanadi.
  const start = useCallback(() => {
    const v = video.current;
    if (!v || !v.src) return;
    v.muted = true;
    v.play().then(
      () => setPhase((p) => (p === 'blocked' ? 'play' : p)),
      (err: unknown) => {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError') setPhase((p) => (p === 'play' ? 'blocked' : p));
        else if (name !== 'AbortError') finish();
      },
    );
  }, [finish]);

  useEffect(() => {
    if (phase !== 'leave') return;
    const id = window.setTimeout(() => setPhase('off'), FADE_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  // Video to‘liq yuklangach boshlaymiz; LOAD_LIMIT_MS da ulgurmasa — introsiz davom etamiz.
  useEffect(() => {
    if (phase !== 'play' || tried.current || !VIDEO_URL) return;
    tried.current = true;
    let done = false;
    const limit = window.setTimeout(() => {
      if (done) return;
      loader.abort(); // sekin internetni band qilib turmaslik uchun yuklashni to‘xtatamiz
      finish();
    }, LOAD_LIMIT_MS);
    VIDEO_URL.then(
      (url) => {
        done = true;
        window.clearTimeout(limit);
        const v = video.current;
        if (!v) return;
        v.src = url;
        start();
      },
      () => {
        done = true;
        window.clearTimeout(limit);
        finish();
      },
    );
    return () => window.clearTimeout(limit);
  }, [phase, start, finish]);

  useEffect(() => {
    if (phase !== 'play' && phase !== 'blocked') return;
    document.documentElement.classList.add('intro-on');
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('.intro__play')) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, finish]);

  // Qanday bo‘lmasin sayt "osilib" qolmasin.
  useEffect(() => {
    if (phase !== 'play' || playing) return;
    const guard = window.setTimeout(finish, LOAD_LIMIT_MS + 3000);
    return () => window.clearTimeout(guard);
  }, [phase, playing, finish]);

  useEffect(() => {
    if (phase === 'off') document.documentElement.classList.remove('intro-on');
  }, [phase]);

  if (phase === 'off') return null;

  return (
    <div
      className={`intro ${playing ? 'is-playing' : ''} ${phase === 'blocked' ? 'is-blocked' : ''} ${phase === 'leave' ? 'is-leaving' : ''}`}
      style={{
        // Birinchi kadrning 32 px’li nusxasi: poster yuklanguncha ham ekran oq bo‘lmaydi.
        backgroundImage: `url(${LQIP})`,
        ...(duration ? ({ '--intro-dur': `${duration}s` } as React.CSSProperties) : {}),
      }}
      role="presentation"
    >
      <video
        ref={video}
        className="intro__video"
        muted
        playsInline
        preload="none"
        disablePictureInPicture
        poster="media/intro-spring-poster.webp"
        onPlaying={() => {
          playingRef.current = true;
          setPlaying(true);
        }}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onEnded={finish}
        onError={(e) => {
          if (e.currentTarget.src) finish();
        }}
        aria-hidden="true"
      />
      {/* Sayt fonidagi yengil parda: intro oxirida asta paydo bo‘ladi va fonga aynan mos keladi. */}
      <div className="intro__tint" aria-hidden="true" />
      <div className="intro__title" aria-hidden="true">
        <span className="intro__word">Kadr</span>
        <span className="intro__word intro__word--thin">Studio</span>
      </div>
      <h1 className="sr-only">Kadr Studio</h1>
      {phase === 'blocked' && (
        <button type="button" className="intro__play" onClick={start}>
          <span className="intro__play-icon" aria-hidden="true">▶</span>
          {t('intro.play')}
        </button>
      )}
      <button type="button" className="intro__skip" data-sfx="none" onClick={finish}>
        {t('intro.skip')}
        <span aria-hidden="true"> →</span>
      </button>
    </div>
  );
}
