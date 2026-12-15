import { useState, type FormEvent } from 'react';
import { login, type LoginError } from '../auth/auth';
import { SettingsSheet } from '../components/SettingsSheet';
import { Icon } from '../components/ui/Icon';
import { toast } from '../components/ui/Toast';
import { useI18n } from '../i18n';
import type { StringKey } from '../i18n/strings';

const DEMO = [
  { login: 'sherzod', password: 'Kadr2026!', plan: 'login.planPro' as StringKey },
  { login: 'mehmon', password: 'mehmon123', plan: 'login.planFree' as StringKey },
];

export function LoginPage() {
  const { t } = useI18n();
  const [loginName, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);
  const [shake, setShake] = useState(0);
  const [settings, setSettings] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await login(loginName, password);
    setBusy(false);
    if (res.ok) {
      if (res.offline) toast(t('login.offline'));
      return;
    }
    setError(res.error);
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
              aria-invalid={!!error}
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
              aria-invalid={!!error}
            />
            <button type="button" className="input-icon__btn" onClick={() => setShow((s) => !s)} aria-label={t(show ? 'login.hide' : 'login.show')} aria-pressed={show}>
              <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
            </button>
          </div>
        </div>

        {error && (
          <p className="inline-warning" role="alert">
            {t(`login.err.${error}`)}
          </p>
        )}

        <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={busy}>
          {busy ? (
            <>
              <span className="spinner" aria-hidden="true" /> {t('login.checking')}
            </>
          ) : (
            t('login.submit')
          )}
        </button>

        <details className="login__demo">
          <summary>{t('login.demoTitle')}</summary>
          <ul>
            {DEMO.map((d) => (
              <li key={d.login}>
                <span>
                  <code>{d.login}</code> / <code>{d.password}</code>
                  <small>{t(d.plan)}</small>
                </span>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    setLogin(d.login);
                    setPassword(d.password);
                    setError(null);
                  }}
                >
                  {t('login.demoFill')}
                </button>
              </li>
            ))}
          </ul>
        </details>
      </form>
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
    </div>
  );
}
