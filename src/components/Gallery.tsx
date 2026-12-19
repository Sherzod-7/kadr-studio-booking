import { useRef, useState } from 'react';
import type { Studio } from '../data/studios';
import { useI18n } from '../i18n';
import { Icon } from './ui/Icon';
import { StudioImage } from './StudioImage';

export function Gallery({ studio }: { studio: Studio }) {
  const { t } = useI18n();
  const [active, setActive] = useState(0);
  const touchX = useRef<number | null>(null);
  const n = studio.images.length;
  const go = (d: number) => setActive((i) => (i + d + n) % n);
  const alt = (i: number) => `${studio.name}: ${t('studio.photoN', { n: i + 1 })}`;

  return (
    <section className="gallery" aria-label={t('studio.photos')}>
      <div
        className="gallery__stage glass"
        data-morph={`studio-${studio.id}`}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        <StudioImage
          key={active}
          image={studio.images[active]}
          alt={alt(active)}
          priority
          sizes="(min-width: 1024px) 720px, 100vw"
          className="gallery__main pop-in"
        />
        {n > 1 && (
          <>
            <button type="button" className="gallery__nav gallery__nav--prev glass-btn" onClick={() => go(-1)} aria-label={t('studio.prev')}>
              <Icon name="back" />
            </button>
            <button type="button" className="gallery__nav gallery__nav--next glass-btn" onClick={() => go(1)} aria-label={t('studio.nextPhoto')}>
              <Icon name="next" />
            </button>
            <span className="gallery__count glass-chip">
              {active + 1} / {n}
            </span>
          </>
        )}
      </div>
      {n > 1 && (
        <ul className="gallery__thumbs">
          {studio.images.map((img, i) => (
            <li key={`${img.src}-${i}`}>
              <button
                type="button"
                className="gallery__thumb"
                aria-label={t('studio.showPhoto', { n: i + 1 })}
                aria-pressed={i === active}
                onClick={() => setActive(i)}
              >
                <StudioImage image={img} alt="" sizes="160px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
