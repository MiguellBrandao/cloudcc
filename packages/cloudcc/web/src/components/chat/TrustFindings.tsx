// What an untrusted folder would run: shown in the "Trust this folder?" dialog before Claude first starts there.
import { Trans, useTranslation } from 'react-i18next';
import type { TrustFinding } from '@shared/api';
import { shortPath } from '../../lib/format';

const SHOWN = 8;

export function TrustFindings({ cwd, findings }: { cwd: string; findings: TrustFinding[] }) {
  const { t } = useTranslation('chat');
  const rest = findings.length - SHOWN;
  return (
    <div className="flex flex-col gap-3 text-[14px] text-muted leading-relaxed">
      <p><Trans t={t} i18nKey="trust.body" values={{ folder: shortPath(cwd) }} components={{ b: <b className="text-fg font-medium break-all" /> }} /></p>
      <ul className="flex flex-col gap-1.5 max-h-[40vh] overflow-auto">
        {findings.slice(0, SHOWN).map((f, i) => (
          <li key={i} className="rounded-lg border border-line2 bg-surface px-3 py-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-[11px] uppercase tracking-[.06em] text-accent shrink-0">{t(`trust.kind.${f.kind}`)}</span>
              <span className="text-fg font-medium truncate">{f.name}</span>
              <span className="ml-auto text-[11.5px] text-dim font-mono shrink-0">{f.file}</span>
            </div>
            {f.detail && <code className="block mt-1 font-mono text-[12px] text-soft break-all">{f.detail}</code>}
          </li>
        ))}
      </ul>
      {rest > 0 && <p className="text-[13px] text-dim">{t('trust.more', { count: rest })}</p>}
    </div>
  );
}
