import { lazy, Suspense, useMemo } from 'react';
import { useSession } from '../auth/auth';
import { TypeChips, type TypeFilter } from '../components/Filters';
import { StudioCard } from '../components/StudioCard';
import { Icon } from '../components/ui/Icon';
import { DISTRICTS, STUDIO_TYPES, studios, type StudioType } from '../data/studios';
import { useI18n } from '../i18n';
import { href, replace, useLocation } from '../lib/router';

const TashkentMap = lazy(() => import('../components/map/TashkentMap'));

const isType = (v: string | null): v is StudioType => !!v && (STUDIO_TYPES as string[]).includes(v);

export function CatalogPage() {
  const f = useI18n();
  const session = useSession();
  const { query } = useLocation();
  const tq = query.get('tur');
  const type: TypeFilter = isType(tq) ? tq : 'all';
  const dq = query.get('hudud') ?? '';
  const district = DISTRICTS.some((d) => d.id === dq) ? dq : '';

  // Xarita endi studiyalar ro‘yxatidan pastda: tuman tanlanganda natijaga yuqoriga suriladi.
  const pickDistrict = (id: string) => {
    setFilters({ district: id });
    requestAnimationFrame(() =>
      document.querySelector('.result-count')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      }),
    );
  };

  const setFilters = (next: { type?: TypeFilter; district?: string }) => {
    const nt = next.type ?? type;
    const nd = next.district ?? district;
    replace(href('/', { tur: nt === 'all' ? undefined : nt, hudud: nd || undefined }));
  };

  const byType = useMemo(() => studios.filter((s) => type === 'all' || s.type === type), [type]);
  const list = useMemo(() => byType.filter((s) => !district || s.districtId === district), [byType, district]);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const s of byType) c[s.districtId] = (c[s.districtId] ?? 0) + 1;
    return c;
  }, [byType]);
  const withStudios = DISTRICTS.filter((d) => (counts[d.id] ?? 0) > 0 || d.id === district);
  const minPrice = Math.min(...studios.map((s) => s.pricePerHour));
  const showAd = (session?.user.plan ?? 'free') === 'free';

  return (
    <div className="container catalog">
      <section className="hero glass bounce-in">
        <div className="hero__text">
          <h1 tabIndex={-1} data-page-title>
            {f.t('catalog.title')}
          </h1>
          <p className="hero__lead">{f.t('catalog.lead')}</p>
        </div>
        <dl className="hero__stats">
          <div>
            <dt>{f.t('catalog.stat.studios')}</dt>
            <dd>{studios.length}</dd>
          </div>
          <div>
            <dt>{f.t('catalog.stat.districts')}</dt>
            <dd>{new Set(studios.map((s) => s.districtId)).size}</dd>
          </div>
          <div>
            <dt>{f.t('catalog.stat.from')}</dt>
            <dd>{f.price(minPrice)}</dd>
          </div>
        </dl>
      </section>

      <TypeChips type={type} onType={(v) => setFilters({ type: v })} />

      <p className="result-count" role="status">
        {list.length > 0 ? f.t('catalog.count', { n: list.length }) : f.t('catalog.none')}
      </p>
      {list.length > 0 ? (
        <ul className="grid">
          {list.map((s, i) => (
            <StudioCard key={s.id} studio={s} priority={i < 2} index={i} />
          ))}
          {showAd && list.length >= 2 && (
            <li className="ad-card glass bounce-in" style={{ animationDelay: `${Math.min(list.length, 8) * 60}ms` }}>
              <span className="ad-card__label">{f.t('catalog.adLabel')}</span>
              <Icon name="crown" size={32} />
              <h2>{f.t('catalog.adTitle')}</h2>
              <p>{f.t('catalog.adText')}</p>
              <a className="btn btn--secondary" href="#/obunalar">
                {f.t('catalog.adCta')}
              </a>
            </li>
          )}
        </ul>
      ) : (
        <div className="empty glass bounce-in">
          <p className="empty__title">{district ? f.t('catalog.noStudiosHere') : f.t('catalog.none')}</p>
          <p className="muted">{f.t('catalog.noneHint')}</p>
          <button type="button" className="btn btn--secondary" onClick={() => replace(href('/'))}>
            {f.t('catalog.clear')}
          </button>
        </div>
      )}

      <section className="map-section glass bounce-in" aria-labelledby="map-title">
        <div className="map-section__head">
          <div>
            <h2 id="map-title">
              <Icon name="pin" size={20} /> {f.t('catalog.mapTitle')}
            </h2>
            <p className="muted">{f.t('catalog.mapHint')}</p>
          </div>
        </div>
        <div className="map-section__body">
          <Suspense fallback={<div className="tmap tmap--loading">{f.t('common.loading')}</div>}>
            <TashkentMap
              mode="districts"
              studios={list}
              counts={counts}
              selected={district}
              onSelect={(id) => pickDistrict(id)}
              label={f.t('catalog.mapTitle')}
            />
          </Suspense>
          <div className="district-list" role="group" aria-label={f.t('catalog.district')}>
            <button type="button" className="district-btn" aria-pressed={!district} onClick={() => pickDistrict('')}>
              <span>{f.t('catalog.mapReset')}</span>
              <span className="district-btn__count">{byType.length}</span>
            </button>
            {withStudios.map((d) => (
              <button
                key={d.id}
                type="button"
                className="district-btn"
                aria-pressed={district === d.id}
                onClick={() => pickDistrict(district === d.id ? '' : d.id)}
              >
                <span>{d.name[f.lang]}</span>
                <span className="district-btn__count">{counts[d.id] ?? 0}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
