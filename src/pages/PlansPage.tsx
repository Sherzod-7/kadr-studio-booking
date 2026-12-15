import { useSession, type Plan } from '../auth/auth';
import { Icon } from '../components/ui/Icon';
import { toast } from '../components/ui/Toast';
import { useI18n } from '../i18n';
import type { StringKey } from '../i18n/strings';

interface PlanCard {
  id: Plan;
  name: StringKey;
  desc: StringKey;
  price: number;
  features: { key: StringKey; on: boolean }[];
  popular?: boolean;
}

const PLANS: PlanCard[] = [
  {
    id: 'free',
    name: 'plans.free',
    desc: 'plans.free.desc',
    price: 0,
    features: [
      { key: 'plans.f.booking', on: true },
      { key: 'plans.f.ads', on: false },
      { key: 'plans.f.noDiscount', on: false },
    ],
  },
  {
    id: 'standard',
    name: 'plans.standard',
    desc: 'plans.standard.desc',
    price: 49_000,
    features: [
      { key: 'plans.f.booking', on: true },
      { key: 'plans.f.noAds', on: true },
      { key: 'plans.f.discount5', on: true },
    ],
  },
  {
    id: 'pro',
    name: 'plans.pro',
    desc: 'plans.pro.desc',
    price: 99_000,
    popular: true,
    features: [
      { key: 'plans.f.booking', on: true },
      { key: 'plans.f.noAds', on: true },
      { key: 'plans.f.discount10', on: true },
      { key: 'plans.f.ai', on: true },
    ],
  },
];

export function PlansPage() {
  const f = useI18n();
  const current = useSession()?.user.plan ?? 'free';
  return (
    <div className="container plans">
      <div className="page-head page-head--center bounce-in">
        <h1 tabIndex={-1} data-page-title>
          {f.t('plans.title')}
        </h1>
        <p className="muted">{f.t('plans.lead')}</p>
      </div>
      <ul className="plan-grid">
        {PLANS.map((p, i) => {
          const isCurrent = p.id === current;
          return (
            <li
              key={p.id}
              className={`plan glass bounce-in plan--${p.id} ${p.popular ? 'is-popular' : ''} ${isCurrent ? 'is-current' : ''}`}
              style={{ animationDelay: `${i * 90}ms` }}
            >
              {p.popular && <span className="plan__ribbon">{f.t('plans.popular')}</span>}
              <div className="plan__head">
                <span className="plan__icon" aria-hidden="true">
                  <Icon name={p.id === 'pro' ? 'crown' : p.id === 'standard' ? 'spark' : 'user'} size={22} />
                </span>
                <h2>{f.t(p.name)}</h2>
                <p className="muted">{f.t(p.desc)}</p>
              </div>
              <p className="plan__price">
                <strong>{f.price(p.price)}</strong> <span>{f.t('plans.month')}</span>
              </p>
              <ul className="plan__features">
                {p.features.map((ft) => (
                  <li key={ft.key} className={ft.on ? 'is-on' : 'is-off'}>
                    <Icon name={ft.on ? 'check' : 'x'} size={16} /> {f.t(ft.key)}
                  </li>
                ))}
              </ul>
              {isCurrent ? (
                <span className="btn btn--ghost btn--block plan__current">{f.t('plans.current')}</span>
              ) : (
                <button
                  type="button"
                  className={`btn btn--block ${p.popular ? 'btn--primary' : 'btn--secondary'}`}
                  onClick={() => toast(f.t('plans.demoToast'))}
                >
                  {f.t('plans.choose')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="demo-note demo-note--center">
        <Icon name="shield" size={16} /> {f.t('plans.demoNote')}
      </p>
    </div>
  );
}
