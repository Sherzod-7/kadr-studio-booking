import { districtName, type Studio } from '../data/studios';
import { useI18n } from '../i18n';
import { href } from '../lib/router';
import { Icon } from './ui/Icon';
import { StudioImage } from './StudioImage';
import { TypeTag } from './TypeTag';

export function StudioCard({ studio, priority, index }: { studio: Studio; priority: boolean; index: number }) {
  const f = useI18n();
  return (
    <li className="card glass bounce-in" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
      <a className="card__link" href={href(`/studiya/${studio.id}`)}>
        <div className="card__media-wrap" data-morph={`studio-${studio.id}`}>
          <StudioImage
            image={studio.images[0]}
            alt={`${studio.name} — ${f.t(`type.${studio.type}`)}`}
            priority={priority}
            sizes="(min-width: 1100px) 380px, (min-width: 700px) 50vw, 100vw"
            className="card__media"
          />
          <span className="card__price glass-chip">
            <strong>{f.price(studio.pricePerHour)}</strong> {f.t('common.perHour')}
          </span>
        </div>
        <div className="card__body">
          <div className="card__meta">
            <TypeTag type={studio.type} />
            <span className="card__district">
              <Icon name="pin" size={14} /> {districtName(studio.districtId, f.lang)}
            </span>
          </div>
          <h2 className="card__title">{studio.name}</h2>
          <p className="card__highlight">{studio.highlight[f.lang]}</p>
          <span className="card__cta" aria-hidden="true">
            {f.t('catalog.open')} <Icon name="next" size={16} />
          </span>
        </div>
      </a>
    </li>
  );
}
