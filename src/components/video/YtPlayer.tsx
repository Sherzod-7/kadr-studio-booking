// YouTube uslubidagi video pleyer (oddiy <video> ustiga o‘z boshqaruvlari).
// Qizil progress chizig‘i, katta ijro tugmasi, ovoz, tezlik, to‘liq ekran, avtomatik yashirinadigan panel
// va YouTube tugmalari: k/bo‘sh joy — ijro/pauza, j/l — ±10 s, ←/→ — ±5 s, ↑/↓ — ovoz, m — ovozsiz, f — to‘liq ekran, 0–9 — foiz.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useI18n } from '../../i18n';

export interface Chapter {
  at: number;
  title: string;
}

interface Props {
  src: string;
  poster?: string;
  chapters?: Chapter[];
  seekTo?: { t: number; n: number } | null;
  onTime?: (t: number) => void;
  /** Sahifa ochilishi bilan ijro etish (pleylistda keyingi videoga o‘tganda). */
  autoPlay?: boolean;
  onEnded?: () => void;
}

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

const fmt = (s: number) => {
  if (!Number.isFinite(s)) return '0:00';
  const t = Math.max(0, Math.floor(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

const P = {
  play: 'M8 5v14l11-7z',
  pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  replay: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z',
  vol: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.47 4.47 0 0 0 2.5-4zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z',
  volLow: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.47 4.47 0 0 0 2.5-4z',
  mute: 'M16.5 12A4.5 4.5 0 0 0 14 8v2.18l2.45 2.45c.03-.2.05-.41.05-.63zM19 12c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12a9 9 0 0 0-7-8.77v2.06A7 7 0 0 1 19 12zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a9 9 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z',
  gear: 'M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1L11 21h4l.4-2.9c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5-2.2-1.6zM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7z',
  full: 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z',
  exitFull: 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z',
};
const Svg = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function YtPlayer({ src, poster, chapters = [], seekTo, onTime, autoPlay, onEnded }: Props) {
  const f = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState(false);
  const [idle, setIdle] = useState(false);
  const [menu, setMenu] = useState(false);
  const [full, setFull] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [flash, setFlash] = useState<{ d: string; n: number } | null>(null);
  const idleTimer = useRef<number>(0);

  const v = () => video.current;

  const poke = useCallback(() => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => {
      if (v() && !v()!.paused) setIdle(true);
    }, 2600);
  }, []);
  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  const showFlash = (d: string) => setFlash((x) => ({ d, n: (x?.n ?? 0) + 1 }));

  const toggle = useCallback(() => {
    const el = v();
    if (!el) return;
    if (el.paused || el.ended) {
      void el.play().catch(() => setError(true));
      showFlash(P.play);
    } else {
      el.pause();
      showFlash(P.pause);
    }
    poke();
  }, [poke]);

  const seek = useCallback(
    (t: number) => {
      const el = v();
      if (!el || !Number.isFinite(el.duration)) return;
      el.currentTime = Math.min(Math.max(0, t), el.duration);
      setTime(el.currentTime);
      poke();
    },
    [poke],
  );

  // Pleylistda keyingi video: brauzer ruxsat bersa, o‘zi boshlanadi (bermasa — katta tugma qoladi).
  useEffect(() => {
    if (autoPlay) void v()?.play().catch(() => undefined);
  }, [autoPlay, src]);

  // Tashqaridan (bo‘limlar ro‘yxatidan) vaqtga o‘tish.
  useEffect(() => {
    if (!seekTo) return;
    seek(seekTo.t);
    void v()?.play().catch(() => undefined);
  }, [seekTo, seek]);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void box.current?.requestFullscreen?.().catch(() => undefined);
  };

  const setVol = (val: number) => {
    const el = v();
    if (!el) return;
    el.volume = Math.min(1, Math.max(0, val));
    el.muted = el.volume === 0;
  };
  const toggleMute = () => {
    const el = v();
    if (!el) return;
    el.muted = !el.muted;
    if (!el.muted && el.volume === 0) el.volume = 0.5;
  };

  const fromPointer = (clientX: number) => {
    const r = bar.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };

  const onBarDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!dur) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    seek(fromPointer(e.clientX) * dur);
  };
  const onBarMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = fromPointer(e.clientX);
    setHover(p);
    if (dragging && dur) seek(p * dur);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = v();
    if (!el || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    // Tugma yoki slayder ustida bo‘sh joy / o‘qlar o‘z ishini qiladi.
    const onControl = (e.target as HTMLElement).closest('button, input');
    if (onControl && [' ', 'enter', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) return;
    if (k === ' ' || k === 'k') toggle();
    else if (k === 'j') seek(el.currentTime - 10);
    else if (k === 'l') seek(el.currentTime + 10);
    else if (k === 'arrowleft') seek(el.currentTime - 5);
    else if (k === 'arrowright') seek(el.currentTime + 5);
    else if (k === 'arrowup') setVol(el.volume + 0.05);
    else if (k === 'arrowdown') setVol(el.volume - 0.05);
    else if (k === 'm') toggleMute();
    else if (k === 'f') toggleFull();
    else if (/^[0-9]$/.test(k) && dur) seek((Number(k) / 10) * dur);
    else if (k === 'escape') setMenu(false);
    else return;
    e.preventDefault();
    poke();
  };

  const pct = dur ? (time / dur) * 100 : 0;
  const currentChapter = [...chapters].reverse().find((c) => time >= c.at);
  const volIcon = muted || volume === 0 ? P.mute : volume < 0.5 ? P.volLow : P.vol;

  return (
    <div
      ref={box}
      className={`yt-player ${idle && playing && !menu ? 'is-idle' : ''}`}
      tabIndex={0}
      onKeyDown={onKey}
      onMouseMove={poke}
      onMouseLeave={() => playing && setIdle(true)}
      role="region"
      aria-label="Video"
    >
      <video
        ref={video}
        src={src}
        poster={poster || undefined}
        preload="metadata"
        playsInline
        onClick={toggle}
        onDoubleClick={toggleFull}
        onPlay={() => {
          setPlaying(true);
          setStarted(true);
          setEnded(false);
          poke();
        }}
        onPause={() => {
          setPlaying(false);
          setIdle(false);
        }}
        onEnded={() => {
          setEnded(true);
          setPlaying(false);
          setIdle(false);
          onEnded?.();
        }}
        onTimeUpdate={(e) => {
          if (!dragging) setTime(e.currentTarget.currentTime);
          onTime?.(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onDurationChange={(e) => setDur(e.currentTarget.duration)}
        onProgress={(e) => {
          const b = e.currentTarget.buffered;
          if (b.length) setBuffered(b.end(b.length - 1));
        }}
        onVolumeChange={(e) => {
          setVolume(e.currentTarget.volume);
          setMuted(e.currentTarget.muted);
        }}
        onRateChange={(e) => setRate(e.currentTarget.playbackRate)}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onError={() => setError(true)}
      />

      {!started && !error && (
        <button type="button" className="yt-big-play" onClick={toggle} aria-label={f.t('player.play')}>
          <svg viewBox="0 0 68 48" width="68" height="48" aria-hidden="true">
            <path d="M45 24 27 14v20z" fill="#fff" />
          </svg>
        </button>
      )}
      {flash && started && (
        <div key={flash.n} className="yt-flash" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="#fff">
            <path d={flash.d} />
          </svg>
        </div>
      )}
      {waiting && playing && <div className="yt-spinner" aria-hidden="true" />}
      {error && <div className="yt-error">{f.t('player.error')}</div>}

      <div className="yt-shade" />
      <div className="yt-controls" onMouseMove={poke}>
        <div
          ref={bar}
          className={`yt-progress ${dragging ? 'is-dragging' : ''}`}
          role="slider"
          tabIndex={-1}
          aria-label={f.t('player.seek')}
          aria-valuemin={0}
          aria-valuemax={Math.round(dur)}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${fmt(time)} / ${fmt(dur)}`}
          onPointerDown={onBarDown}
          onPointerMove={onBarMove}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={() => !dragging && setHover(null)}
        >
          <div className="yt-progress__track">
            <div className="yt-progress__buffer" style={{ width: `${dur ? (buffered / dur) * 100 : 0}%` }} />
            {hover !== null && <div className="yt-progress__hover" style={{ width: `${hover * 100}%` }} />}
            <div className="yt-progress__played" style={{ width: `${pct}%` }} />
            {dur > 0 && chapters.filter((c) => c.at > 0).map((c) => <span key={c.at} className="yt-progress__mark" style={{ left: `${(c.at / dur) * 100}%` }} />)}
            <div className="yt-progress__dot" style={{ left: `${pct}%` }} />
          </div>
          {hover !== null && dur > 0 && (
            <span className="yt-progress__tip" style={{ left: `${hover * 100}%` }}>
              {fmt(hover * dur)}
              {chapters.length > 0 && [...chapters].reverse().find((c) => hover * dur >= c.at) ? ` · ${[...chapters].reverse().find((c) => hover * dur >= c.at)!.title}` : ''}
            </span>
          )}
        </div>

        <div className="yt-row">
          <button type="button" className="yt-btn" onClick={toggle} aria-label={playing ? f.t('player.pause') : f.t('player.play')} title={playing ? f.t('player.pause') : f.t('player.play')}>
            <Svg d={ended ? P.replay : playing ? P.pause : P.play} />
          </button>
          <div className="yt-volume">
            <button type="button" className="yt-btn" onClick={toggleMute} aria-label={muted ? f.t('player.unmute') : f.t('player.mute')} title={muted ? f.t('player.unmute') : f.t('player.mute')}>
              <Svg d={volIcon} />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => setVol(Number(e.target.value))}
              aria-label={f.t('player.volume')}
            />
          </div>
          <span className="yt-time">
            {fmt(time)} / {fmt(dur)}
          </span>
          {currentChapter && <span className="yt-chapter">· {currentChapter.title}</span>}
          <span className="yt-spacer" />
          <button type="button" className="yt-btn" onClick={() => setMenu((m) => !m)} aria-label={f.t('player.settings')} aria-expanded={menu} title={f.t('player.settings')}>
            <Svg d={P.gear} />
          </button>
          <button type="button" className="yt-btn" onClick={toggleFull} aria-label={full ? f.t('player.exitFullscreen') : f.t('player.fullscreen')} title={full ? f.t('player.exitFullscreen') : f.t('player.fullscreen')}>
            <Svg d={full ? P.exitFull : P.full} />
          </button>
        </div>
      </div>

      {menu && (
        <div className="yt-menu" role="menu" aria-label={f.t('player.speed')}>
          <div className="yt-menu__title">{f.t('player.speed')}</div>
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              role="menuitemradio"
              aria-checked={rate === s}
              onClick={() => {
                if (v()) v()!.playbackRate = s;
                setMenu(false);
              }}
            >
              {s === 1 ? f.t('player.normal') : `${s}×`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
