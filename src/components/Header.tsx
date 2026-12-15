import { useEffect, useRef, useState } from 'react';
import { logout, useSession } from '../auth/auth';
import { useMyBookings, useNow } from '../hooks/useBookings';
import { useI18n } from '../i18n';
import { toDateTime } from '../lib/dates';
import { SettingsSheet } from './SettingsSheet';
import { Icon } from './ui/Icon';

export type Section = 'catalog' | 'bookings' | 'plans' | 'agent' | 'guide' | 'other';

export function Header({ current }: { current: Section }) {
  const { t } = useI18n();
  const session = useSession();
  const mine = useMyBookings();
  const now = useNow(60_000);
  const [settings, setSettings] = useState(false);
  const upcoming = mine?.filter((b) => toDateTime(b.date, b.end) > now).length ?? 0;
  const user = session?.user;
  const linksRef = useRef<HTMLDivElement>(null);

  // Telefonda menyu gorizontal suriladi — faol bo‘lim doim ko‘rinib tursin.
  useEffect(() => {
    const box = linksRef.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !el || box.scrollWidth <= box.clientWidth) return;
    const left = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [current]);

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <nav className="nav-pill glass" aria-label={t('nav.main')}>
          <a className="logo" href="#/" aria-current={current === 'catalog' ? 'page' : undefined}>
            <span className="logo__mark" aria-hidden="true" />
            <span className="logo__text">Kadr</span>
          </a>
          <div className="nav-pill__links" ref={linksRef}>
            <a className="nav-link" href="#/" aria-current={current === 'catalog' ? 'page' : undefined}>
              {t('nav.studios')}
            </a>
            <a className="nav-link" href="#/obunalar" aria-current={current === 'plans' ? 'page' : undefined}>
              {t('nav.plans')}
            </a>
            <a className="nav-link nav-link--agent" href="#/ai-agent" aria-current={current === 'agent' ? 'page' : undefined}>
              <Icon name="spark" size={15} />
              {t('nav.agent')}
            </a>
            <a className="nav-link" href="#/yoriqnoma" aria-current={current === 'guide' ? 'page' : undefined}>
              {t('nav.guide')}
            </a>
            <a className="nav-link" href="#/bronlarim" aria-current={current === 'bookings' ? 'page' : undefined}>
              {t('nav.bookings')}
              {upcoming > 0 && (
                <span className="badge" aria-label={t('nav.activeBookings', { n: upcoming })}>
                  {upcoming}
                </span>
              )}
            </a>
          </div>
        </nav>
        <div className="header-tools glass">
          <button type="button" className="icon-btn" onClick={() => setSettings(true)} aria-label={t('nav.settings')} title={t('nav.settings')}>
            <Icon name="gear" />
          </button>
          {user && (
            <>
              <span className={`user-chip ${user.plan === 'pro' ? 'user-chip--pro' : ''}`} title={user.login}>
                <span className="user-chip__avatar" aria-hidden="true">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="user-chip__name">{user.name}</span>
                {user.plan !== 'free' && <span className="user-chip__plan">{user.plan === 'pro' ? 'PRO' : 'STD'}</span>}
              </span>
              <button type="button" className="icon-btn" onClick={() => void logout()} aria-label={t('nav.logout')} title={t('nav.logout')}>
                <Icon name="logout" />
              </button>
            </>
          )}
        </div>
      </div>
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
    </header>
  );
}
