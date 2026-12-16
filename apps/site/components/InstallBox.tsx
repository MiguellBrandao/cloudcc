'use client';

import { useState } from 'react';
import { CopyButton } from './CopyButton';

const methods = {
  npx: { label: 'npx', prompt: '$', command: 'npx cloudcc', hint: 'Needs Node.js 20+. Opens your browser when it is ready.' },
  curl: { label: 'macOS / Linux', prompt: '$', command: 'curl -fsSL https://cloudcc.dev/install | sh', hint: 'Checks for Node.js, then installs and starts CloudCC.' },
  ps: { label: 'Windows', prompt: 'PS>', command: 'irm https://cloudcc.dev/install.ps1 | iex', hint: 'PowerShell. No admin rights needed.' },
} as const;
type Key = keyof typeof methods;

export function InstallBox() {
  const [m, setM] = useState<Key>('npx');
  const cur = methods[m];
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-2.5">
      <div role="tablist" aria-label="Install method" className="flex justify-center gap-1">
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
        <CopyButton text={cur.command} />
      </div>
      <div className="text-[13px] text-faint">{cur.hint}</div>
    </div>
  );
}
