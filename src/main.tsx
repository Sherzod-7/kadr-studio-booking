import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './settings/store'; // <html> atributlari (til, rejim, fasl) birinchi chizishdan oldin o‘rnatiladi
import './styles.css';
import { installSfx } from './sfx/sfx';

installSfx(); // tugma tovushlari (sozlamalarda o‘chiriladi)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
