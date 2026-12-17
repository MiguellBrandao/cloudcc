import { RefreshCw } from 'lucide-react';
import { useUsage } from '../lib/usage';
import { Page } from '../components/lists';
import { UsageContent } from '../components/UsageWidgets';
import { Spinner } from '../components/ui';
import { useTranslation } from 'react-i18next';

/** Plan usage per Claude profile: the same box as in the sidebar, as a page (Settings › Usage on a phone). */
export function UsagePage() {
  const { t } = useTranslation('usage');
  const { refresh, loading } = useUsage();
  return (
    <Page>
      <div className="w-full max-w-[520px] mx-auto flex flex-col gap-3">
        <div className="bg-panel border border-line2 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 pt-4 pb-3 font-semibold text-[16px]">{t('title')}</div>
          <UsageContent />
          <div className="flex items-center gap-3 border-t border-line px-4 py-3 text-[13.5px]">
            <a href="https://claude.ai/settings/usage" target="_blank" rel="noopener noreferrer" className="flex-1 text-info no-underline">{t('manage')}</a>
            <button type="button" onClick={() => void refresh()} className="inline-flex items-center gap-1.5 bg-transparent border-0 text-muted text-[13px] min-h-9">
              {loading ? <Spinner size={13} /> : <RefreshCw size={13} />}{t('refresh')}
            </button>
          </div>
        </div>
        <div className="text-[12.5px] text-dim px-1">{t('sameAsCli')}</div>
      </div>
    </Page>
  );
}
