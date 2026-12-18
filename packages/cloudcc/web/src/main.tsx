import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
// Fonts ship with CloudCC instead of coming from Google: no third-party request (or stylesheet) on every page load.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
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
