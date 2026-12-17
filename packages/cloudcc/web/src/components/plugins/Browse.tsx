import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Download, Puzzle, RefreshCw } from 'lucide-react';
import type { AvailablePluginsResponse } from '@shared/api';
import { errMsg } from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { Button, EmptyState, ErrorNote, Spinner } from '../ui';
import { formatCount, PluginIcon, pluginsApi, Select, type PluginTarget } from './shared';

const PAGE = 30;

/** The plugin catalog of the profile's marketplaces: most installed first, or search. */
export function Browse({ target, query, onOpen, version }: { target: PluginTarget; query: string; onOpen: (id: string) => void; version: number }) {
  const { t } = useTranslation(['plugins', 'common']);
  const [market, setMarket] = useState('');
  const [data, setData] = useState<AvailablePluginsResponse | null>(null);
  const [items, setItems] = useState<AvailablePluginsResponse['items']>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [fresh, setFresh] = useState(0);
  const [q, setQ] = useState(query);

  useEffect(() => { const t = setTimeout(() => setQ(query), 250); return () => clearTimeout(t); }, [query]);
  useEffect(() => { setPage(0); }, [q, market, target.profileId, version, fresh]);

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr(null);
    pluginsApi.get<AvailablePluginsResponse>(target, '/api/plugins/available', { q, marketplace: market, page, pageSize: PAGE, fresh: fresh && page === 0 ? 1 : undefined })
      .then((r) => { if (!alive) return; setData(r); setItems((x) => (page === 0 ? r.items : [...x, ...r.items])); })
      .catch((e) => { if (alive) setErr(errMsg(e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [target, q, market, page, version, fresh]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-[13px] text-muted flex-1 min-w-[200px]">
          {q ? (data ? t('browse.results', { count: data.total, query: q }) : '…') : t('browse.popular')}
          {data && <span className="text-dim"> · {t('browse.catalogRead', { when: timeAgo(data.cachedAt) })}</span>}
        </div>
        {data && data.marketplaces.length > 1 && (
          <Select label={t('browse.marketplace')} value={market} onChange={setMarket} className="w-[230px] max-[520px]:w-full"
            options={[{ value: '', label: t('browse.allMarketplaces') }, ...data.marketplaces.map((m) => ({ value: m, label: m }))]} />
        )}
        <button type="button" onClick={() => setFresh((n) => n + 1)} title={t('browse.refreshTitle')} aria-label={t('browse.refreshLabel')} className="w-10 h-10 rounded-[10px] border border-line bg-transparent text-muted hover:text-fg inline-flex items-center justify-center"><RefreshCw size={15} /></button>
      </div>
      {err && <ErrorNote>{err}</ErrorNote>}
      {!err && !loading && items.length === 0 && (
        <EmptyState icon={<Puzzle size={26} />} title={q ? t('browse.noneMatch') : t('browse.none')}>
          {q ? t('browse.noneMatchHint') : t('browse.noneHint')}
        </EmptyState>
      )}
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>
        {items.map((p) => (
          <button key={p.id} type="button" onClick={() => onOpen(p.id)} className="text-left bg-surface border border-line rounded-[14px] p-4 flex flex-col gap-2 hover:border-line3 transition-colors min-w-0 text-fg">
            <div className="flex items-center gap-2.5 min-w-0">
              <PluginIcon src={p.icon} name={p.name} />
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-[15px] truncate">{p.name}</span>
                <span className="block text-[12px] text-dim truncate">{p.marketplace}</span>
              </span>
              {p.installed ? <span className="inline-flex items-center gap-1 text-[12px] text-ok shrink-0"><Check size={13} />{t('browse.installed')}</span>
                : p.installCount !== undefined && <span className="inline-flex items-center gap-1 text-[12px] text-muted shrink-0"><Download size={12} />{formatCount(p.installCount)}</span>}
            </div>
            {p.description && <div className="text-[13px] text-muted leading-snug line-clamp-2">{p.description}</div>}
          </button>
        ))}
      </div>
      {loading && <div className="flex justify-center py-4"><Spinner /></div>}
      {!loading && data && items.length < data.total && (
        <Button className="self-center" onClick={() => setPage((n) => n + 1)}>{t('browse.showMore', { count: data.total - items.length })}</Button>
      )}
    </div>
  );
}
