import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './settings/store'; // <html> atributlari (til, rejim, fasl) birinchi chizishdan oldin o‘rnatiladi
import './styles.css';
import { installSfx } from './sfx/sfx';
import { installPointerFx } from './fx/pointer';

installSfx(); // tugma tovushlari (sozlamalarda o‘chiriladi)
installPointerFx(); // bosilganda dumaloq to‘lqin va kursor ortidan ergashuvchi halqa

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
