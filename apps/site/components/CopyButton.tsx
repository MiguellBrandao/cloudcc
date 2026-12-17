'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CopyButton({
  text,
  labels,
  className = '',
}: {
  text: string;
  labels: { copy: string; copied: string; copyCommand: string };
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? labels.copied : labels.copyCommand}
      title={copied ? labels.copied : labels.copy}
      className={`inline-flex h-10 flex-none items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-raised px-3 text-xs text-fg hover:border-accent ${className}`}
    >
      {copied ? <Check size={16} className="text-ok" aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      <span className={copied ? 'text-ok' : 'sr-only'}>{copied ? labels.copied : labels.copy}</span>
    </button>
  );
}
