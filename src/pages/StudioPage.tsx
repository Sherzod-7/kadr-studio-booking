import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { BookingPanel } from '../components/booking/BookingPanel';
import { Gallery } from '../components/Gallery';
import { TypeTag } from '../components/TypeTag';
import { Icon } from '../components/ui/Icon';
import { districtName, getStudio } from '../data/studios';
import { prefersReducedMotion } from '../hooks/useBookings';
import { useI18n } from '../i18n';
import { NotFoundPage } from './NotFoundPage';

const TashkentMap = lazy(() => import('../components/map/TashkentMap'));

export function StudioPage({ id }: { id: string }) {
  const f = useI18n();
  const studio = getStudio(id);
  const single = useMemo(() => (studio ? [studio] : []), [studio]);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelVisible, setPanelVisible] = useState(false);

  // Telefonda pastki "Vaqt tanlash" paneli bron formasi ko‘rinib turganda yashiriladi.
  useEffect(() => {
    const el = panelRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setPanelVisible(e.isIntersecting), { rootMargin: '0px 0px -30% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [id]);

  if (!studio) return <NotFoundPage text={f.t('studio.notFound')} />;

  const goToBooking = () => {
    const target = document.getElementById('bron');
    target?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    target?.focus({ preventScroll: true });
  };
  const district = districtName(studio.districtId, f.lang);

  return (
    <div className="container studio">
      <a className="back-link glass-chip" href="#/">
        <Icon name="back" size={16} /> {f.t('studio.back')}
      </a>
      <div className="studio__layout">
        <div className="studio__main">
          <div className="bounce-in">
            <Gallery studio={studio} />
          </div>
          <div className="studio__head glass bounce-in">
            <div className="studio__meta">
              <TypeTag type={studio.type} />
              <span>
                <Icon name="pin" size={14} /> {district}
              </span>
            </div>
            <h1 tabIndex={-1} data-page-title>
              {studio.name}
            </h1>
            <p className="price price--lg">
              <strong>{f.price(studio.pricePerHour)}</strong> <span>{f.t('common.perHour')}</span>
            </p>
            <button type="button" className="btn btn--primary btn--block studio__cta" onClick={goToBooking}>
              {f.t('studio.choose')}
            </button>
          </div>

          <section className="info-block glass bounce-in" aria-labelledby="about">
            <h2 id="about">{f.t('studio.about')}</h2>
            <p>{studio.description[f.lang]}</p>
            <dl className="facts">
              <div>
                <dt><Icon name="area" size={16} /> {f.t('studio.area')}</dt>
                <dd>{studio.area} m²</dd>
              </div>
              <div>
                <dt><Icon name="users" size={16} /> {f.t('studio.capacity')}</dt>
                <dd>{f.t('studio.capacityValue', { n: studio.capacity })}</dd>
              </div>
              <div>
                <dt><Icon name="spark" size={16} /> {f.t('studio.highlight')}</dt>
                <dd>{studio.highlight[f.lang]}</dd>
              </div>
            </dl>
          </section>

          <section className="info-block glass bounce-in" aria-labelledby="equipment">
            <h2 id="equipment">{f.t('studio.equipment')}</h2>
            <ul className="equipment">
              {studio.equipment[f.lang].map((e) => (
                <li key={e}>
                  <Icon name="check" size={16} /> {e}
                </li>
              ))}
            </ul>
          </section>

          <section className="info-block glass bounce-in" aria-labelledby="address">
            <h2 id="address">{f.t('studio.address')}</h2>
            <p>
              {f.t('studio.city', { district })}
              <br />
              {studio.address[f.lang]}
            </p>
            <Suspense fallback={<div className="tmap tmap--single tmap--loading">{f.t('common.loading')}</div>}>
              <TashkentMap mode="single" studios={single} label={f.t('studio.address')} />
            </Suspense>
          </section>
        </div>

        <aside className="studio__aside" ref={panelRef}>
          <BookingPanel key={studio.id} studio={studio} />
        </aside>
      </div>

      <div className={`sticky-cta glass ${panelVisible ? 'is-hidden' : ''}`} aria-hidden={panelVisible}>
        <p className="price">
          <strong>{f.price(studio.pricePerHour)}</strong> <span>{f.t('common.perHour')}</span>
        </p>
        <button type="button" className="btn btn--primary" onClick={goToBooking} tabIndex={panelVisible ? -1 : 0}>
          {f.t('studio.choose')}
        </button>
      </div>
    </div>
  );
}
