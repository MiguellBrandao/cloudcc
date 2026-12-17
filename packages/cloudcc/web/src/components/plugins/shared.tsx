import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ConnectorInfo, PluginActionResult, PluginComponents } from '@shared/api';
import { api, qs } from '../../lib/api';
import { plural, tintFor } from '../../lib/format';
import { cx } from '../ui';

/** Where the page reads and writes: one profile, everywhere or one project. */
export interface PluginTarget { profileId: string; projectId?: string; profileDir?: string; projectName?: string; projectPath?: string }

export const targetQs = (t: PluginTarget, extra: Record<string, string | number | undefined> = {}) => qs({ profileId: t.profileId, projectId: t.projectId, ...extra });
export const targetBody = (t: PluginTarget) => ({ profileId: t.profileId, projectId: t.projectId });

export const pluginsApi = {
  post: <T = PluginActionResult,>(t: PluginTarget, url: string, body: object = {}) => api.post<T>(url, { ...targetBody(t), ...body }),
  put: <T = PluginActionResult,>(t: PluginTarget, url: string, body: object = {}) => api.put<T>(url, { ...targetBody(t), ...body }),
  get: <T,>(t: PluginTarget, url: string, extra: Record<string, string | number | undefined> = {}) => api.get<T>(url + targetQs(t, extra)),
};

/** "3 skills · 1 connector" */
export function summarize(c: PluginComponents | null | undefined): string {
  if (!c) return '';
  const parts: string[] = [];
  if (c.skills.length) parts.push(plural(c.skills.length, 'skill'));
  if (c.mcpServers.length) parts.push(plural(c.mcpServers.length, 'connector'));
  if (c.agents.length) parts.push(plural(c.agents.length, 'agent'));
  if (c.commands.length) parts.push(plural(c.commands.length, 'command'));
  if (c.hooks) parts.push(plural(c.hooks, 'hook'));
  if (c.lspServers) parts.push(plural(c.lspServers, 'language server'));
  return parts.join(' · ');
}

/** What the result of a change means for chats that are open right now. */
export function resultNote(r: Partial<PluginActionResult> | undefined, done = 'Saved'): string {
  if (!r) return done;
  const head = r.message || done;
  if (r.reloaded && !r.pending) return `${head}. ${plural(r.reloaded, 'open chat')} updated.`;
  if (r.reloaded && r.pending) return `${head}. ${plural(r.reloaded, 'open chat')} updated, busy ones get it in new chats.`;
  return `${head}. Applies to new chats.`;
}

export function formatCount(n?: number) {
  if (n === undefined) return '';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return String(n);
}

/**
 * A plugin's or connector's icon, served by CloudCC from its own cache. The letter shows underneath until the image
 * loads, and stays when there is none (the endpoint answers 404).
 */
export function PluginIcon({ src, name, size = 34, className }: { src?: string; name: string; size?: number; className?: string }) {
  // the result belongs to one src, so a new src starts over without an effect (a cached image can load before one runs)
  const [seen, setSeen] = useState<{ src: string; ok: boolean } | null>(null);
  const state: 'loading' | 'ok' | 'none' = !src ? 'none' : seen?.src === src ? (seen.ok ? 'ok' : 'none') : 'loading';
  const setState = (v: 'ok' | 'none') => { if (src) setSeen({ src, ok: v === 'ok' }); };
  const letter = (name.replace(/^[^A-Za-z0-9]+/, '')[0] ?? '?').toUpperCase();
  const radius = Math.round(size * 0.26);
  return (
    <span aria-hidden className={cx('relative inline-flex items-center justify-center shrink-0 overflow-hidden font-display font-bold', state === 'ok' ? 'bg-white' : 'bg-chip', className)}
      style={{ width: size, height: size, borderRadius: radius, fontSize: Math.round(size * 0.44), color: tintFor(name) }}>
      {state !== 'ok' && letter}
      {src && state !== 'none' && (
        <img src={src} alt="" loading="lazy" decoding="async" draggable={false} onLoad={() => setState('ok')} onError={() => setState('none')}
          className={cx('absolute object-contain', state === 'ok' ? 'opacity-100' : 'opacity-0')}
          style={{ inset: Math.max(2, Math.round(size * 0.1)), width: `calc(100% - ${2 * Math.max(2, Math.round(size * 0.1))}px)`, height: `calc(100% - ${2 * Math.max(2, Math.round(size * 0.1))}px)` }} />
      )}
    </span>
  );
}

export const SCOPE_LABEL: Record<string, string> = {
  user: 'Everywhere',
  project: 'Project, shared',
  local: 'Project, only you',
  managed: 'Organization',
  synced: 'claude.ai',
  claudeai: 'claude.ai',
  builtin: 'Built in',
  plugin: 'Plugin',
  dynamic: 'Session',
  enterprise: 'Organization',
};

export function ScopeBadge({ scope, className }: { scope: string; className?: string }) {
  return <span className={cx('inline-flex items-center text-[11px] border border-line3 text-soft rounded-md px-1.5 py-px whitespace-nowrap', className)}>{SCOPE_LABEL[scope] ?? scope}</span>;
}

const STATUS_COLOR: Record<string, string> = {
  connected: '#3FB97A',
  failed: 'var(--color-danger)',
  'needs-auth': 'var(--color-accent)',
  pending: '#8A8D93',
  disabled: '#55585E',
};
export const STATUS_TEXT: Record<string, string> = {
  connected: 'Connected',
  failed: 'Failed',
  'needs-auth': 'Needs sign-in',
  pending: 'Connecting',
  disabled: 'Off',
};

export function ConnectorDot({ c }: { c: Pick<ConnectorInfo, 'status' | 'enabled'> }) {
  const s = !c.enabled ? 'disabled' : c.status ?? 'pending';
  return <span title={STATUS_TEXT[s] ?? s} className={cx('inline-block w-2 h-2 rounded-full shrink-0', s === 'pending' && 'animate-pulse')} style={{ background: STATUS_COLOR[s] ?? '#55585E' }} />;
}

/** A small menu that opens under its button. */
export function Menu({ button, children, align = 'right', width = 260 }: { button: (open: boolean, toggle: () => void) => React.ReactNode; children: (close: () => void) => React.ReactNode; align?: 'left' | 'right'; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {button(open, () => setOpen((v) => !v))}
      {open && (
        <div role="menu" className={cx('absolute z-40 mt-1.5 bg-panel border border-line2 rounded-xl p-1 shadow-[0_18px_48px_rgba(0,0,0,.45)] max-[520px]:fixed max-[520px]:left-3 max-[520px]:right-3 max-[520px]:w-auto', align === 'right' ? 'right-0' : 'left-0')} style={{ width }}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, label, hint, onClick }: { icon: React.ReactNode; label: string; hint?: string; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="w-full flex items-start gap-3 text-left px-3 py-2.5 rounded-lg bg-transparent border-0 hover:bg-hover text-fg">
      <span className="mt-0.5 text-soft shrink-0">{icon}</span>
      <span className="min-w-0"><span className="block text-[14px]">{label}</span>{hint && <span className="block text-[12.5px] text-muted leading-snug">{hint}</span>}</span>
    </button>
  );
}

/** A native select styled like the rest of the app: works well on phones. */
export function Select<T extends string>({ value, onChange, options, label, className, disabled }:
  { value: T; onChange: (v: T) => void; options: { value: T; label: string; disabled?: boolean }[]; label: string; className?: string; disabled?: boolean }) {
  return (
    <label className={cx('relative inline-flex items-center min-w-0', className)}>
      <span className="sr-only">{label}</span>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as T)} aria-label={label}
        className="appearance-none w-full bg-surface border border-line rounded-[10px] pl-3.5 pr-9 min-h-11 text-[14px] text-fg outline-none focus:border-accent truncate disabled:opacity-60">
        {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
      </select>
      <ChevronDown size={15} className="absolute right-3 text-muted pointer-events-none" />
    </label>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13.5px] text-soft">
      {label}
      {children}
      {hint && <span className="text-[12px] text-dim leading-snug">{hint}</span>}
    </label>
  );
}

export const inputCls = 'w-full bg-surface border border-line2 rounded-[10px] px-3.5 min-h-11 text-[14px] text-fg outline-none focus:border-accent placeholder:text-dim';
export const areaCls = 'w-full bg-surface border border-line2 rounded-[10px] px-3.5 py-2.5 text-[14px] text-fg outline-none focus:border-accent placeholder:text-dim resize-y';

/** Segmented control: a row of options where one is picked. */
export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; disabled?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-1 bg-sunken border border-line rounded-[10px] p-1">
      {options.map((o) => (
        <button key={o.value} type="button" disabled={o.disabled} onClick={() => onChange(o.value)} aria-pressed={value === o.value}
          className={cx('flex-1 min-h-9 px-3 rounded-lg text-[13px] border-0 whitespace-nowrap disabled:opacity-40', value === o.value ? 'bg-raised text-fg' : 'bg-transparent text-muted hover:text-fg')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Puts a prompt into the message box of the new chat that opens next. The chat page has no prefill parameter of
 * its own yet, so this waits for its box to appear and types the text in the way React expects.
 */
export function prefillComposer(text: string) {
  const deadline = Date.now() + 10_000;
  const fill = (ta: HTMLTextAreaElement) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(ta, text);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.focus();
  };
  const tick = () => {
    const ta = document.getElementById('composer') as HTMLTextAreaElement | null;
    if (!ta) { if (Date.now() < deadline) setTimeout(tick, 120); return; }
    fill(ta);
    // once more if the page cleared the box while it finished loading; never over text the person typed
    setTimeout(() => { const again = document.getElementById('composer') as HTMLTextAreaElement | null; if (again && !again.value) fill(again); }, 700);
  };
  setTimeout(tick, 60);
}
