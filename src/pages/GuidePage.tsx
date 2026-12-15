// "Yo‘riqnoma": YouTube’dagi video sahifasiga o‘xshash ko‘rinish —
// katta pleyer, sarlavha, kanal qatori, “Yoqdi”/“Ulashish”, tavsif va o‘ng tomonda 7 ta videolik pleylist.
// Joriy video URL’da: #/yoriqnoma?v=3. Video tugasa, keyingisi o‘zi ochiladi.
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/ui/Icon';
import { toast } from '../components/ui/Toast';
import { YtPlayer } from '../components/video/YtPlayer';
import { GUIDE_DRIVE_FOLDER, GUIDE_PUBLISHED, GUIDE_VIDEOS, guideIndex } from '../data/guide';
import { useI18n } from '../i18n';
import { href, navigate, useLocation } from '../lib/router';

const LIKE_KEY = 'kadr.guideLiked.v1';
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function GuidePage() {
  const f = useI18n();
  const { query } = useLocation();
  const n = guideIndex(query.get('v'));
  const video = GUIDE_VIDEOS[n - 1];
  const prev = n > 1 ? GUIDE_VIDEOS[n - 2] : null;
  const next = n < GUIDE_VIDEOS.length ? GUIDE_VIDEOS[n] : null;

  // Pleylist orqali o‘tilganda keyingi video o‘zi boshlansin (birinchi ochilishda emas).
  const [autoPlay, setAutoPlay] = useState(false);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setAutoPlay(true);
  }, [n]);

  const [liked, setLiked] = useState(() => {
    try {
      return window.localStorage.getItem(LIKE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [expanded, setExpanded] = useState(false);

  const title = `${f.t('guide.lesson', { n })}. ${f.t(video.key)}`;
  const open = (m: number) => navigate(href('/yoriqnoma', { v: m }));

  const share = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast(f.t('guide.copied'));
    } catch {
      toast(url);
    }
  };

  return (
    <div className="container guide">
      <div className="guide__main">
        <div className="bounce-in">
          <YtPlayer
            key={video.src}
            src={video.src}
            poster={video.poster}
            autoPlay={autoPlay}
            onEnded={() => next && window.setTimeout(() => open(next.n), 1200)}
          />
        </div>

        <h1 className="guide__title" tabIndex={-1} data-page-title>
          {title}
        </h1>

        <div className="guide__bar">
          <div className="guide__channel">
            <span className="logo__mark logo__mark--lg" aria-hidden="true" />
            <div>
              <strong>{f.t('guide.channel')}</strong>
              <small>{f.t('guide.channelSub')}</small>
            </div>
          </div>
          <div className="guide__actions">
            <button
              type="button"
              className="yt-pill"
              aria-pressed={liked}
              onClick={() => {
                setLiked((l) => {
                  try {
                    window.localStorage.setItem(LIKE_KEY, l ? '0' : '1');
                  } catch {
                    /* majburiy emas */
                  }
                  return !l;
                });
              }}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M7 10v11H3V10h4Zm0 0 4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.3 7.7a2 2 0 0 1-2 1.7H7" strokeLinejoin="round" />
              </svg>
              {f.t('guide.like')}
            </button>
            <button type="button" className="yt-pill" onClick={() => void share()}>
              <Icon name="next" size={18} /> {f.t('guide.share')}
            </button>
            <a className="yt-pill" href={video.drive} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
                <path d="M8.5 3h7l6 10.5-3.5 6h-12L2.5 13.5z M8.5 3l6 10.5h7 M15.5 3l-9.5 16.5 M2.5 13.5h12" />
              </svg>
              {f.t('guide.openDrive')}
            </a>
          </div>
        </div>

        <div className="guide__nav">
          <button type="button" className="yt-pill" disabled={!prev} onClick={() => prev && open(prev.n)}>
            <Icon name="back" size={18} /> {f.t('guide.prev')}
          </button>
          <button type="button" className="yt-pill" disabled={!next} onClick={() => next && open(next.n)}>
            {f.t('guide.next')} <Icon name="next" size={18} />
          </button>
        </div>

        <section className="guide__desc glass">
          <p className="guide__meta">{f.dateLong(GUIDE_PUBLISHED)}</p>
          <p>{f.t('guide.desc')}</p>
          {expanded && (
            <>
              <p className="guide__meta">{f.t('guide.steps')}</p>
              <ol>
                {GUIDE_VIDEOS.map((v) => (
                  <li key={v.n}>
                    <strong>{fmt(v.duration)} </strong>
                    {f.t(v.key)}
                  </li>
                ))}
              </ol>
              <p>
                <a href={GUIDE_DRIVE_FOLDER} target="_blank" rel="noopener noreferrer">
                  {f.t('guide.driveFolder')}
                </a>
              </p>
            </>
          )}
          <button type="button" className="link" onClick={() => setExpanded((x) => !x)} aria-expanded={expanded}>
            {expanded ? f.t('guide.less') : f.t('guide.more')}
          </button>
        </section>
      </div>

      <aside className="chapters glass bounce-in" aria-labelledby="playlist-title">
        <h2 id="playlist-title">
          {f.t('guide.playlist', { n: GUIDE_VIDEOS.length })}
          <small>
            {n} / {GUIDE_VIDEOS.length}
          </small>
        </h2>
        {GUIDE_VIDEOS.map((v) => (
          <a
            key={v.n}
            href={href('/yoriqnoma', { v: v.n })}
            className={`chapter ${v.n === n ? 'is-active' : ''}`}
            aria-current={v.n === n ? 'true' : undefined}
          >
            <span className="chapter__thumb" aria-hidden="true">
              <img src={v.thumb} alt="" loading="lazy" width={320} height={180} />
              <span className="chapter__time">{fmt(v.duration)}</span>
            </span>
            <span className="chapter__title">
              <small>{f.t('guide.lesson', { n: v.n })}</small>
              {f.t(v.key)}
            </span>
          </a>
        ))}
      </aside>
    </div>
  );
}
