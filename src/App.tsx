import { useEffect, useRef } from 'react';
import { useSession, verifySession } from './auth/auth';
import { Header, type Section } from './components/Header';
import { Intro } from './components/intro/Intro';
import { SeasonScene } from './components/season/SeasonScene';
import { Toaster } from './components/ui/Toast';
import { useI18n } from './i18n';
import { matchPath, useLocation } from './lib/router';
import { AgentPage } from './pages/AgentPage';
import { ProfilePage } from './pages/ProfilePage';
import { BookingsPage } from './pages/BookingsPage';
import { CatalogPage } from './pages/CatalogPage';
import { GuidePage } from './pages/GuidePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PlansPage } from './pages/PlansPage';
import { ReceiptPage } from './pages/ReceiptPage';
import { StudioPage } from './pages/StudioPage';

export function App() {
  const session = useSession();
  useEffect(() => {
    void verifySession();
  }, []);

  return (
    <>
      <SeasonScene />
      {session ? <Shell /> : <LoginPage />}
      <Toaster />
      <Intro />
    </>
  );
}

function Shell() {
  const { path } = useLocation();
  const f = useI18n();
  const first = useRef(true);

  let page: React.ReactNode;
  let section: Section = 'other';
  let p: Record<string, string> | null;
  if (path === '/') {
    page = <CatalogPage />;
    section = 'catalog';
  } else if (path === '/bronlarim') {
    page = <BookingsPage />;
    section = 'bookings';
  } else if (path === '/ai-agent') {
    page = <AgentPage />;
    section = 'agent';
  } else if (path === '/yoriqnoma') {
    page = <GuidePage />;
    section = 'guide';
  } else if (path === '/obunalar') {
    page = <PlansPage />;
    section = 'plans';
  } else if (path === '/profil') {
    page = <ProfilePage />;
    section = 'profile';
  } else if ((p = matchPath('/studiya/:id', path))) {
    page = <StudioPage key={p.id} id={p.id} />;
  } else if ((p = matchPath('/bron/:id', path))) {
    page = <ReceiptPage key={p.id} id={p.id} />;
  } else {
    page = <NotFoundPage />;
  }

  const titles: Record<Section, string> = {
    catalog: `Kadr — ${f.t('nav.studios')}`,
    bookings: `${f.t('nav.bookings')} — Kadr`,
    plans: `${f.t('nav.plans')} — Kadr`,
    agent: `${f.t('nav.agent')} — Kadr`,
    guide: `${f.t('nav.guide')} — Kadr`,
    profile: `${f.t('profile.title')} — Kadr`,
    other: `Kadr — ${f.t('brand.tagline')}`,
  };

  useEffect(() => {
    document.title = titles[section];
  });

  // Sahifa almashganda: tepaga qaytish va fokusni sarlavhaga o‘tkazish (klaviatura va ekran o‘quvchilar uchun).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    const t = window.setTimeout(() => {
      document.querySelector<HTMLElement>('[data-page-title]')?.focus({ preventScroll: true });
    }, 0);
    return () => window.clearTimeout(t);
  }, [path]);

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        {f.t('skip')}
      </a>
      <Header current={section} />
      <main id="main" tabIndex={-1} key={path} className="page-enter">
        {page}
      </main>
      <footer className="site-footer">
        <div className="container">
          <p className="glass-chip">{f.t('footer.text')}</p>
        </div>
      </footer>
    </>
  );
}
