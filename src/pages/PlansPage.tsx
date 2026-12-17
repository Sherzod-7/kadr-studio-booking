import { playSfx } from '../sfx/sfx';
import { useRef, useState, type FormEvent } from 'react';
import { activateLicense, formatLicense, PLAN_DISCOUNT, resetPlan, useSession, type LicenseError, type Plan } from '../auth/auth';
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

const PLAN_NAME: Record<Plan, StringKey> = { free: 'plans.free', standard: 'plans.standard', pro: 'plans.pro' };

function Confetti() {
  const colors = ['#f7d774', '#ff6fa3', '#4cc9f0', '#7cf29c', '#b28dff', '#ff9f43'];
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 9) * 40}ms`,
            ['--x' as string]: `${((i * 53) % 120) - 60}px`,
            ['--r' as string]: `${(i * 97) % 720}deg`,
          }}
        />
      ))}
    </div>
  );
}

export function PlansPage() {
  const f = useI18n();
  const current = useSession()?.user.plan ?? 'free';
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: LicenseError; plan?: Plan } | null>(null);
  const [celebrate, setCelebrate] = useState<{ plan: Plan; n: number } | null>(null);
  const [shake, setShake] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const planName = (p: Plan) => f.t(PLAN_NAME[p]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await activateLicense(code);
    setBusy(false);
    if (res.ok) {
      playSfx('success');
      setCode('');
      setCelebrate((c) => ({ plan: res.plan, n: (c?.n ?? 0) + 1 }));
      toast(`${f.t('license.success', { plan: planName(res.plan), p: PLAN_DISCOUNT[res.plan] })}${res.plan === 'pro' ? ` ${f.t('license.successPro')}` : ''}`);
    } else {
      setError({ key: res.error, plan: res.plan });
      setShake((n) => n + 1);
      inputRef.current?.focus();
    }
  }

  const focusLicense = () => {
    const el = document.getElementById('license');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350);
  };

  return (
    <div className="container plans">
      <div className="page-head page-head--center bounce-in">
        <h1 tabIndex={-1} data-page-title>
          {f.t('plans.title')}
        </h1>
        <p className="muted">{f.t('plans.lead')}</p>
      </div>

      <section id="license" className="license glass bounce-in" aria-labelledby="license-title">
        {celebrate && <Confetti key={celebrate.n} />}
        <div className="license__text">
          <h2 id="license-title">
            <Icon name="shield" size={20} /> {f.t('license.title')}
          </h2>
          <p className="muted">{f.t('license.text')}</p>
          <p className={`license__active license__active--${current}`}>
            {f.t('license.active', { plan: planName(current) })}
          </p>
        </div>
        <form key={shake} className={`license__form ${shake ? 'shake' : ''}`} onSubmit={submit} noValidate>
          <label className="sr-only" htmlFor="license-code">
            {f.t('license.label')}
          </label>
          <div className="license__row">
            <input
              id="license-code"
              ref={inputRef}
              className="license__input"
              value={code}
              onChange={(e) => {
                setCode(formatLicense(e.target.value));
                setError(null);
              }}
              placeholder="KADR-PRO-XXXX-XXXX"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={!!error}
              aria-describedby={error ? 'license-err' : undefined}
            />
            <button type="submit" className="btn btn--primary btn--lg" disabled={busy || code.length < 18}>
              {busy ? (
                <>
                  <span className="spinner" aria-hidden="true" /> {f.t('license.checking')}
                </>
              ) : (
                <>
                  <Icon name="spark" size={18} /> {f.t('license.activate')}
                </>
              )}
            </button>
          </div>
          {error && (
            <p id="license-err" className="inline-warning" role="alert">
              {f.t(`license.err.${error.key}`, { plan: error.plan ? planName(error.plan) : '' })}
            </p>
          )}
        </form>
      </section>

      <ul className="plan-grid">
        {PLANS.map((p, i) => {
          const isCurrent = p.id === current;
          const justActivated = celebrate?.plan === p.id && isCurrent;
          return (
            <li
              key={`${p.id}-${justActivated ? celebrate?.n : 0}`}
              className={`plan glass ${justActivated ? 'plan--activated' : 'bounce-in'} plan--${p.id} ${p.popular ? 'is-popular' : ''} ${isCurrent ? 'is-current' : ''}`}
              style={{ animationDelay: justActivated ? '0ms' : `${i * 90}ms` }}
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
                <span className="btn btn--ghost btn--block plan__current">
                  <Icon name="check" size={16} /> {f.t('plans.current')}
                </span>
              ) : p.id === 'free' ? (
                <button
                  type="button"
                  className="btn btn--ghost btn--block"
                  onClick={async () => {
                    await resetPlan();
                    setCelebrate(null);
                    toast(f.t('license.resetDone'));
                  }}
                >
                  {f.t('license.reset')}
                </button>
              ) : (
                <button type="button" className={`btn btn--block ${p.popular ? 'btn--primary' : 'btn--secondary'}`} onClick={focusLicense}>
                  {f.t('plans.activate')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
