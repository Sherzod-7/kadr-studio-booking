// "Yo‘riqnoma": YouTube’dagi video sahifasiga o‘xshash ko‘rinish —
// katta pleyer, sarlavha, kanal qatori, “Yoqdi”/“Ulashish”, tavsif va o‘ng tomonda bo‘limlar.
import { useMemo, useState } from 'react';
import { Icon } from '../components/ui/Icon';
import { toast } from '../components/ui/Toast';
import { YtPlayer } from '../components/video/YtPlayer';
import { driveId, GUIDE_VIDEO } from '../data/guide';
import { useI18n } from '../i18n';

const LIKE_KEY = 'kadr.guideLiked.v1';

export function GuidePage() {
  const f = useI18n();
  const [liked, setLiked] = useState(() => {
    try {
      return window.localStorage.getItem(LIKE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [expanded, setExpanded] = useState(false);
  const [seekTo, setSeekTo] = useState<{ t: number; n: number } | null>(null);
  const [now, setNow] = useState(0);

  const src = GUIDE_VIDEO.src.trim();
  const drive = src ? driveId(src) : null;
  const chapters = useMemo(
    () => GUIDE_VIDEO.chapters.filter((c) => c.at !== null).map((c) => ({ at: c.at as number, title: f.t(c.key) })),
    [f],
  );
  const activeIdx = chapters.length ? chapters.reduce((acc, c, i) => (now >= c.at ? i : acc), 0) : -1;

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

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
          {!src ? (
            <div className="yt-player" role="img" aria-label={f.t('guide.soon')}>
              <div className="yt-soon">
                <div className="yt-soon__inner">
                  <span className="yt-soon__logo" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="30" height="30" fill="#fff">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                  <strong>{f.t('guide.soon')}</strong>
                  <p>{f.t('guide.soonText')}</p>
                </div>
              </div>
            </div>
          ) : drive ? (
            <div className="yt-player">
              <iframe
                src={`https://drive.google.com/file/d/${drive}/preview`}
                title={f.t('guide.title')}
                allow="autoplay; fullscreen"
                allowFullScreen
              />
            </div>
          ) : (
            <YtPlayer src={src} poster={GUIDE_VIDEO.poster} chapters={chapters} seekTo={seekTo} onTime={setNow} />
          )}
        </div>

        <h1 className="guide__title" tabIndex={-1} data-page-title>
          {f.t('guide.title')}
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
          </div>
        </div>

        <section className="guide__desc glass">
          <p className="guide__meta">{f.dateLong(GUIDE_VIDEO.published)}</p>
          <p>{f.t('guide.desc')}</p>
          {expanded && (
            <>
              <p className="guide__meta">{f.t('guide.steps')}</p>
              <ol>
                {GUIDE_VIDEO.chapters.map((c) => (
                  <li key={c.key}>
                    {c.at !== null && <strong>{fmt(c.at)} </strong>}
                    {f.t(c.key)}
                  </li>
                ))}
              </ol>
            </>
          )}
          <button type="button" className="link" onClick={() => setExpanded((x) => !x)} aria-expanded={expanded}>
            {expanded ? f.t('guide.less') : f.t('guide.more')}
          </button>
        </section>
      </div>

      <aside className="chapters glass bounce-in" aria-labelledby="chapters-title">
        <h2 id="chapters-title">{f.t('guide.upNext')}</h2>
        {GUIDE_VIDEO.chapters.map((c, i) => {
          const at = c.at;
          const idx = at === null ? -1 : chapters.findIndex((x) => x.at === at);
          return (
            <button
              key={c.key}
              type="button"
              className={`chapter ${idx !== -1 && idx === activeIdx && now > 0 ? 'is-active' : ''}`}
              disabled={at === null || !src || !!drive}
              onClick={() => at !== null && setSeekTo((s) => ({ t: at, n: (s?.n ?? 0) + 1 }))}
            >
              <span className="chapter__thumb" aria-hidden="true">
                {i + 1}
                {at !== null && <span className="chapter__time">{fmt(at)}</span>}
              </span>
              <span className="chapter__title">{f.t(c.key)}</span>
            </button>
          );
        })}
      </aside>
    </div>
  );
}
