// Kirish introsi: saytga birinchi kirganda kamera osmondan pastga tushib, bahor fonidagi
// manzaraga qo‘nadi. Videoning oxirgi kadri — aynan sayt orqa fonidagi surat, shuning uchun
// intro tugagach sayt "chok"siz ochiladi.
//   • Faqat tab sessiyasidagi birinchi kirishda chiqadi (F5 bosilganda chiqmaydi).
//   • Faqat bahor faslida (boshqa fasllar uchun intro yo‘q).
//   • "O‘tkazib yuborish" tugmasi, Esc/Enter/bo‘sh joy ham ishlaydi.
//   • Avtomatik ijro bloklansa, "Introni ko‘rish" tugmasi chiqadi.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { ENTRY_SEASON, getSettings } from '../../settings/store';

const SEEN_KEY = 'kadr.intro.seen.v1';
const FADE_MS = 900;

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

type Phase = 'off' | 'play' | 'blocked' | 'leave';

export function Intro() {
  const [phase, setPhase] = useState<Phase>(PLAY_ON_LOAD ? 'play' : 'off');
  // Matn va parda animatsiyalari video haqiqatan boshlanganda yuradi (sekin internetda ham mos keladi).
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const tried = useRef(false);
  const { t } = useI18n();

  const finish = useCallback(() => {
    setPhase((p) => (p === 'play' || p === 'blocked' ? 'leave' : p));
  }, []);

  // Brauzer avtomatik ijroni to‘xtatsa (masalan, telefonda quvvat tejash rejimi), intro yo‘qolib
  // qolmaydi: poster va "Introni ko‘rish" tugmasi chiqadi, bosilganda video boshlanadi.
  const start = useCallback(() => {
    const v = video.current;
    if (!v) return;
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

  useEffect(() => {
    if (phase !== 'play' || tried.current) return;
    tried.current = true;
    start();
  }, [phase, start]);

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

  // Video umuman yuklanmasa ham sayt "osilib" qolmasin.
  useEffect(() => {
    if (phase !== 'play' || playing) return;
    const guard = window.setTimeout(finish, 15000);
    return () => window.clearTimeout(guard);
  }, [phase, playing, finish]);

  useEffect(() => {
    if (phase === 'off') document.documentElement.classList.remove('intro-on');
  }, [phase]);

  if (phase === 'off') return null;

  return (
    <div
      className={`intro ${playing ? 'is-playing' : ''} ${phase === 'blocked' ? 'is-blocked' : ''} ${phase === 'leave' ? 'is-leaving' : ''}`}
      style={duration ? ({ '--intro-dur': `${duration}s` } as React.CSSProperties) : undefined}
      role="presentation"
    >
      <video
        ref={video}
        className="intro__video"
        muted
        playsInline
        autoPlay
        preload="auto"
        poster="media/intro-spring-poster.webp"
        onPlaying={() => setPlaying(true)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onEnded={finish}
        // <source media="…"> mos kelmasa, brauzer o‘sha <source> da "error" chiqaradi va React uni videoning
        // onError’iga yetkazadi. Shuning uchun introni faqat video haqiqatan ocholmagandagina yopamiz.
        onError={(e) => {
          const v = e.currentTarget;
          if (v.error || v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) finish();
        }}
        aria-hidden="true"
      >
        <source src="media/intro-spring-720.mp4" type="video/mp4" media="(max-width: 900px)" />
        <source src="media/intro-spring-1080.mp4" type="video/mp4" />
      </video>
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
