// Profil: avatar, ism va login, obuna holati, bronlar soni va avatar tanlash.
import { logout, PLAN_DISCOUNT, useSession } from '../auth/auth';
import { AVATARS, setAvatar, useAvatar } from '../auth/avatar';
import { Icon } from '../components/ui/Icon';
import { toast } from '../components/ui/Toast';
import { useMyBookings, useNow } from '../hooks/useBookings';
import { useI18n } from '../i18n';
import type { StringKey } from '../i18n/strings';
import { toDateTime } from '../lib/dates';

export function ProfilePage() {
  const f = useI18n();
  const session = useSession();
  const user = session?.user;
  const avatar = useAvatar(user?.id);
  const mine = useMyBookings();
  const now = useNow(60_000);
  if (!user) return null;

  const upcoming = mine?.filter((b) => toDateTime(b.date, b.end) > now).length ?? 0;
  const total = mine?.length ?? 0;
  const planKey = `plans.${user.plan}` as StringKey;
  const perks: Record<typeof user.plan, StringKey> = {
    free: 'profile.perks.free',
    standard: 'profile.perks.standard',
    pro: 'profile.perks.pro',
  };

  const choose = (id: string | null) => {
    setAvatar(user.id, id);
    toast(f.t('profile.saved'));
  };

  return (
    <div className="container narrow profile">
      <section className={`profile__card glass bounce-in ${user.plan === 'pro' ? 'profile__card--pro' : ''}`}>
        <div className="profile__avatar" aria-hidden="true">
          {avatar ? <img src={avatar.src} alt="" width={112} height={112} /> : <span>{user.name.slice(0, 1).toUpperCase()}</span>}
        </div>
        <div className="profile__who">
          <h1 tabIndex={-1} data-page-title>
            {user.name}
          </h1>
          <p className="profile__login">
            <Icon name="user" size={16} /> {f.t('profile.login')}: <strong>{user.login}</strong>
          </p>
          <div className="profile__plan">
            <span className={`plan-badge plan-badge--${user.plan}`}>{f.t(planKey)}</span>
            {PLAN_DISCOUNT[user.plan] > 0 && <span className="muted">−{PLAN_DISCOUNT[user.plan]}%</span>}
          </div>
          <p className="muted profile__perks">{f.t(perks[user.plan])}</p>
        </div>
        <div className="profile__actions">
          <a className={`btn ${user.plan === 'pro' ? 'btn--ghost' : 'btn--primary'}`} href="#/obunalar">
            {f.t(user.plan === 'free' ? 'profile.upgrade' : 'profile.manage')}
          </a>
          <button type="button" className="btn btn--ghost" onClick={() => void logout()}>
            <Icon name="logout" size={16} /> {f.t('nav.logout')}
          </button>
        </div>
      </section>

      <section className="profile__stats bounce-in">
        <a className="profile__stat glass" href="#/bronlarim">
          <strong>{upcoming}</strong>
          <span>{f.t('profile.upcoming')}</span>
        </a>
        <a className="profile__stat glass" href="#/bronlarim">
          <strong>{total}</strong>
          <span>{f.t('profile.total')}</span>
        </a>
        <a className="profile__stat glass" href="#/obunalar">
          <strong>{PLAN_DISCOUNT[user.plan]}%</strong>
          <span>{f.t('profile.discount')}</span>
        </a>
      </section>

      <section className="profile__avatars glass bounce-in" aria-labelledby="avatar-title">
        <h2 id="avatar-title">{f.t('profile.avatarTitle')}</h2>
        <p className="muted">{f.t('profile.avatarText')}</p>
        <div className="avatar-grid" role="radiogroup" aria-labelledby="avatar-title">
          <button
            type="button"
            role="radio"
            aria-checked={!avatar}
            className={`avatar-opt avatar-opt--letter ${!avatar ? 'is-active' : ''}`}
            onClick={() => choose(null)}
            title={f.t('profile.avatarLetter')}
          >
            <span>{user.name.slice(0, 1).toUpperCase()}</span>
          </button>
          {AVATARS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={avatar?.id === a.id}
              className={`avatar-opt ${avatar?.id === a.id ? 'is-active' : ''}`}
              onClick={() => choose(a.id)}
              aria-label={`${f.t('profile.avatar')} ${a.id}`}
            >
              <img src={a.src} alt="" width={96} height={96} loading="lazy" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
