'use client';

import { useState } from 'react';
import type { Dict } from '@/i18n/dict/en';
import { CopyButton } from './CopyButton';

type Key = 'npx' | 'curl' | 'ps';

export function InstallBox({ t }: { t: Dict['install'] }) {
  const methods: Record<Key, { label: string; prompt: string; command: string; hint: string }> = {
    npx: { label: 'npx', prompt: '$', command: 'npx cloudcc', hint: t.npxHint },
    curl: { label: 'macOS / Linux', prompt: '$', command: 'curl -fsSL https://cloudcc.dev/install | sh', hint: t.curlHint },
    ps: { label: 'Windows', prompt: 'PS>', command: 'irm https://cloudcc.dev/install.ps1 | iex', hint: t.psHint },
  };
  const [m, setM] = useState<Key>('npx');
  const cur = methods[m];
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-2.5">
      <div role="tablist" aria-label={t.label} className="flex justify-center gap-1">
        {(Object.keys(methods) as Key[]).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={m === k}
            onClick={() => setM(k)}
            className={`min-h-[34px] rounded-lg border px-3 font-mono text-xs ${
              m === k ? 'border-line-strong bg-raised text-fg' : 'border-transparent text-faint hover:text-fg'
            }`}
          >
            {methods[k].label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-line-strong bg-card py-3 pl-5 pr-3 text-left font-mono text-[clamp(13px,1.8vw,17px)]">
        <span className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap">
          <span className="text-dim">{cur.prompt}</span> {cur.command}
        </span>
        <CopyButton text={cur.command} labels={{ copy: t.copy, copied: t.copied, copyCommand: t.copyCommand }} />
      </div>
      <div className="text-[13px] text-faint">{cur.hint}</div>
    </div>
  );
}
