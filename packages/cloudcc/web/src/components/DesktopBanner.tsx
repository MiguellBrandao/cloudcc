// A slim strip at the top of the app in a computer's browser: "Use CloudCC as an app on your computer · Download".
// Never on phones or tablets, never inside the desktop app, and gone for good once dismissed.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Monitor, X } from 'lucide-react';
import { bannerDismissed, canOfferDesktopApp, desktopDownloadUrl, dismissBanner } from '../lib/desktop';

export function DesktopBanner() {
  const { t } = useTranslation();
  const [hidden, setHidden] = useState(() => !canOfferDesktopApp() || bannerDismissed());
  if (hidden) return null;
  return (
    <div role="region" aria-label={t('desktopApp.bannerLabel')}
      className="shrink-0 flex items-center gap-3 min-h-10 pl-4 pr-1.5 bg-panel border-b border-line text-[13px]">
      <Monitor size={15} className="text-accent shrink-0" />
      <span className="flex-1 min-w-0 truncate text-soft">{t('desktopApp.banner')}</span>
      <a href={desktopDownloadUrl()} target="_blank" rel="noopener"
        className="inline-flex items-center gap-1.5 min-h-8 px-3 rounded-lg text-accent font-semibold hover:bg-accent-bg no-underline">
        <Download size={14} /> {t('desktopApp.download')}
      </a>
      <button type="button" aria-label={t('desktopApp.dismiss')} title={t('desktopApp.dismiss')}
        onClick={() => { dismissBanner(); setHidden(true); }}
        className="w-8 h-8 shrink-0 rounded-lg bg-transparent border-0 text-muted hover:text-fg hover:bg-surface inline-flex items-center justify-center">
        <X size={15} />
      </button>
    </div>
  );
}
