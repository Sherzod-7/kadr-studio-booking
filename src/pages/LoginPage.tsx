import { useEffect, useState, type FormEvent } from 'react';
import { login, loginLockStatus, type LoginResult } from '../auth/auth';
import { formatLeft } from '../auth/lockout';
import { playSfx } from '../sfx/sfx';
import { SettingsSheet } from '../components/SettingsSheet';
import { Icon } from '../components/ui/Icon';
import { toast } from '../components/ui/Toast';
import { useI18n } from '../i18n';

type Failure = Extract<LoginResult, { ok: false }>;

export function LoginPage() {
  const { t } = useI18n();
  const [loginName, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Failure | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Sahifa ochilganda blok bor-yo‘qligini bilib olamiz (masalan, sahifa yangilangan bo‘lsa).
  useEffect(() => {
    let alive = true;
    void loginLockStatus().then((info) => {
      if (alive && info.locked) setError({ ok: false, error: 'locked', forever: info.forever, until: info.until });
    });
    return () => {
      alive = false;
    };
  }, []);

  const locked = error?.error === 'locked' && (error.forever || (error.until ?? 0) > now);
  // Blok vaqtida har soniyada qolgan vaqtni yangilaymiz; tugagach xabar o‘zi yo‘qoladi.
  useEffect(() => {
    if (error?.error !== 'locked' || error.forever) return;
    const id = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if ((error.until ?? 0) <= n) setError(null);
    }, 1000);
    return () => window.clearInterval(id);
  }, [error]);
  const [shake, setShake] = useState(0);
  const [settings, setSettings] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || locked) return;
    setBusy(true);
    setError(null);
    const res = await login(loginName, password);
    setBusy(false);
    if (res.ok) {
      playSfx('success');
      if (res.offline) toast(t('login.offline'));
      return;
    }
    setNow(Date.now());
    setError(res);
    setShake((n) => n + 1);
  }

  return (
    <div className="login">
      <button type="button" className="login__settings icon-btn glass" onClick={() => setSettings(true)} aria-label={t('nav.settings')}>
        <Icon name="gear" />
      </button>
      <form key={shake} className={`login__card glass bounce-in ${shake ? 'shake' : ''}`} onSubmit={submit} noValidate>
        <div className="login__brand">
          <span className="logo__mark logo__mark--lg" aria-hidden="true" />
          <span>
            <strong>Kadr</strong>
            <small>{t('brand.tagline')}</small>
          </span>
        </div>
        <h1 data-page-title tabIndex={-1}>{t('login.title')}</h1>
        <p className="muted">{t('login.subtitle')}</p>

        <div className="input-field">
          <label htmlFor="login-name">{t('login.login')}</label>
          <div className="input-icon">
            <Icon name="user" size={18} />
            <input
              id="login-name"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={loginName}
              onChange={(e) => setLogin(e.target.value)}
              aria-invalid={error?.error === 'invalid'}
              autoFocus
            />
          </div>
        </div>
        <div className="input-field">
          <label htmlFor="login-pass">{t('login.password')}</label>
          <div className="input-icon">
            <Icon name="lock" size={18} />
            <input
              id="login-pass"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={error?.error === 'invalid'}
            />
            <button type="button" className="input-icon__btn" onClick={() => setShow((s) => !s)} aria-label={t(show ? 'login.hide' : 'login.show')} aria-pressed={show}>
              <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
            </button>
          </div>
        </div>

        {error && error.error !== 'locked' && (
          <p className="inline-warning" role="alert">
            {t(`login.err.${error.error}`)}
            {error.error === 'invalid' && error.attemptsLeft !== null && (
              <>
                {' '}
                {t('login.attemptsLeft', { n: error.attemptsLeft })}
              </>
            )}
          </p>
        )}
        {error?.error === 'locked' && (
          <div className="login__lock" role="alert">
            <Icon name="lock" size={22} />
            <div>
              <strong>{t(error.forever ? 'login.err.forever' : 'login.err.locked')}</strong>
              {!error.forever && error.until !== null && (
                <p className="login__lock-left">
                  {t('login.lockLeft', { t: formatLeft(error.until - now, (n) => t('login.day', { n })) })}
                </p>
              )}
              {!error.forever && <small>{t('login.lockNext')}</small>}
            </div>
          </div>
        )}

        <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={busy || locked}>
          {busy ? (
            <>
              <span className="spinner" aria-hidden="true" /> {t('login.checking')}
            </>
          ) : (
            t('login.submit')
          )}
        </button>

      </form>
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
    </div>
  );
}
