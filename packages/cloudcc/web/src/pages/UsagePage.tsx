import { Gauge, RefreshCw } from 'lucide-react';
import { useUsage } from '../lib/usage';
import { timeAgo } from '../lib/format';
import { Page, PageHeader } from '../components/lists';
import { WindowRow } from '../components/UsageWidgets';
import { Button, Card, EmptyState, ErrorNote, Loading } from '../components/ui';

/** Plan usage per Claude profile: the same numbers as /usage in Claude Code. */
export function UsagePage() {
  const { usage, error, loading, refresh } = useUsage();
  return (
    <Page>
      <PageHeader icon={<Gauge size={26} className="text-muted" />} title="Usage" subtitle="Plan limits for each Claude account, as Claude Code reports them"
        right={<Button variant="ghost" onClick={() => void refresh()} loading={loading}><RefreshCw size={15} />Refresh</Button>} />
      {error && <ErrorNote>{error}</ErrorNote>}
      {!usage && !error && <Loading label="Asking Claude Code…" />}
      {usage && usage.length === 0 && <EmptyState title="No Claude profiles">Turn on a profile in Settings › Claude profiles.</EmptyState>}
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))' }}>
        {usage?.map((u) => (
          <Card key={u.profileId} className="p-5 flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[16px]">{u.label}</div>
                <div className="text-[13px] text-muted truncate">{[u.plan ? `${u.plan[0].toUpperCase()}${u.plan.slice(1)} plan` : null, u.email].filter(Boolean).join(' · ') || 'Claude account'}</div>
              </div>
              <span className="text-[12px] text-dim whitespace-nowrap">checked {timeAgo(u.checkedAt)}</span>
            </div>
            {u.available ? (
              <>
                <WindowRow title="Current session (5 hours)" w={u.fiveHour} />
                <WindowRow title="This week, all models" w={u.sevenDay} />
                <WindowRow title="This week, Opus" w={u.sevenDayOpus} />
                <WindowRow title="This week, Sonnet" w={u.sevenDaySonnet} />
              </>
            ) : (
              <div className="text-[14px] text-muted">{u.error ? `Could not read usage: ${u.error}` : 'Plan limits do not apply to this account (API key or a cloud provider).'}</div>
            )}
          </Card>
        ))}
      </div>
    </Page>
  );
}
