// A small pill at the top of the window while CloudCC is out of reach ("Reconnecting…"), and a short "Connected again"
// once it answers. Everything that loads data refetches on its own when the link is back (lib/connection.ts).
import { useEffect, useRef, useState } from 'react';
import { Check, LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLinkState } from '../lib/connection';
import { cx } from './ui';

export function ConnectionStatus() {
  const { t } = useTranslation();
  const link = useLinkState();
  const [back, setBack] = useState(false);
  const wasLost = useRef(false);
  useEffect(() => {
    if (link === 'lost') { wasLost.current = true; setBack(false); return; }
    if (!wasLost.current) return;
    wasLost.current = false;
    setBack(true);
    const id = setTimeout(() => setBack(false), 2200);
    return () => clearTimeout(id);
  }, [link]);

  if (link !== 'lost' && !back) return null;
  const lost = link === 'lost';
  return (
    <div role="status" aria-live="polite"
      className={cx('fixed z-[80] left-1/2 -translate-x-1/2 top-[max(10px,env(safe-area-inset-top))] pointer-events-none', lost ? 'link-pill' : 'link-pill-now')}>
      <div className="flex items-center gap-2 rounded-full border border-line2 bg-surface/95 backdrop-blur px-3.5 py-1.5 text-[13px] text-soft shadow-lg">
        {lost ? <LoaderCircle size={14} className="animate-spin text-accent" /> : <Check size={14} className="text-ok" />}
        {lost ? t('status.reconnecting') : t('status.reconnected')}
      </div>
    </div>
  );
}
