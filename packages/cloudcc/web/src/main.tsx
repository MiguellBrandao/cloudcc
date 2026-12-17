import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './index.css';
import { App } from './App';
import { applyAppearance } from './lib/prefs';
import { initI18n } from './i18n';
import { initPwa } from './lib/pwa';

applyAppearance();
initPwa();

// The language loads before the first render, so the app never flashes English first.
void initI18n().finally(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
));
