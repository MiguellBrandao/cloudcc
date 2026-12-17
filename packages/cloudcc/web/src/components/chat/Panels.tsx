import { useEffect, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import type { ClaudeStatus, CommandInfo, InstructionFile, McpServerInfo } from '@shared/api';
import { api, errMsg, qs } from '../../lib/api';
import { FloatBox } from '../FloatBox';
import { Button, cx, Spinner } from '../ui';

export type Target = { profileId?: string; projectId?: string; cwd?: string };

function FilterInput({ value, onChange, placeholder, onKeyDown }: { value: string; onChange: (v: string) => void; placeholder: string; onKeyDown?: React.KeyboardEventHandler<HTMLInputElement> }) {
  return (
    <label className="flex items-center gap-2 bg-bg border border-line2 rounded-lg px-2.5 min-h-9 text-muted focus-within:border-info">
      <Search size={14} />
      <input autoFocus value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} placeholder={placeholder}
        className="flex-1 min-w-0 bg-transparent border-0 outline-none focus-visible:outline-none text-fg text-[13.5px]" />
    </label>
  );
}

// ---------------- Status ----------------

export function StatusBox({ target, onClose, onMcp, rows }: {
  target: Target; onClose: () => void; onMcp: () => void;
  /** facts the page already knows: session, model, context… */
  rows: { session: [string, React.ReactNode][]; env: [string, React.ReactNode][] };
}) {
  const [st, setSt] = useState<ClaudeStatus | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api.get<ClaudeStatus>('/api/claude-status' + qs(target)).then(setSt).catch((e) => setErr(errMsg(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const loading = !st && !err ? <span className="inline-flex items-center gap-1.5 text-muted"><Spinner size={12} />…</span> : '';
  const session: [string, React.ReactNode][] = [
    ['Version', st?.version ?? loading],
    ...rows.session,
    ['Login method', st?.loginMethod ?? loading],
    ...(st?.organization ? [['Organization', st.organization] as [string, React.ReactNode]] : []),
    ['Email', st?.email ?? loading],
  ];
  const mcpText = st ? (
    <button type="button" onClick={onMcp} className="bg-transparent border-0 p-0 text-left text-fg hover:underline">
      {st.mcp.total === 0 ? 'None' : [`${st.mcp.connected} connected`, st.mcp.needsAuth ? `${st.mcp.needsAuth} need auth` : '', st.mcp.failed ? `${st.mcp.failed} failed` : ''].filter(Boolean).join(', ')}
      <span className="text-muted"> · /mcp</span>
    </button>
  ) : loading;
  return (
    <FloatBox title="Status" onClose={onClose} place="center" width={560}>
      <div className="overflow-y-auto px-4 pb-4 flex flex-col gap-3 text-[13.5px]">
        <Section title="Session" rows={session} />
        <div className="border-t border-line" />
        <Section title="Environment" rows={[...rows.env, ['MCP servers', mcpText]]} />
        {err && <div className="text-[12.5px] text-del">{err}</div>}
      </div>
    </FloatBox>
  );
}

function Section({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="font-semibold text-fg text-[14px] pb-0.5">{title}</div>
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(110px,38%)_1fr] gap-3">
          <span className="text-muted">{k}</span><span className="text-fg min-w-0 break-words">{v}</span>
        </div>
      ))}
    </div>
  );
}

// ---------------- Instructions (CLAUDE.md) ----------------

const SCOPE_TITLE: Record<InstructionFile['scope'], string> = { user: 'User instructions', project: 'Project instructions', local: 'Local instructions' };
const SCOPE_HINT: Record<InstructionFile['scope'], string> = {
  user: 'Used in every folder with this Claude profile.',
  project: 'Shared with everyone who works in this folder. Usually checked in to git.',
  local: 'Only for you, in this folder. Keep it out of git.',
};

export function InstructionsBox({ target, onClose }: { target: Target; onClose: () => void }) {
  const [list, setList] = useState<InstructionFile[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [edit, setEdit] = useState<InstructionFile | null>(null);
  const load = () => api.get<InstructionFile[]>('/api/instructions' + qs(target)).then(setList).catch((e) => setErr(errMsg(e)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);
  // CLAUDE.local.md is shown only when it exists, like Claude Code.
  const rows = (list ?? []).filter((f) => f.scope !== 'local' || f.exists);
  if (edit) return <InstructionEditor file={edit} target={target} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); void load(); }} />;
  return (
    <FloatBox title="Instructions" onClose={onClose} width={600}>
      <div className="px-2 pb-2 flex flex-col gap-0.5">
        {!list && !err && <div className="flex items-center gap-2 px-2.5 py-3 text-[13px] text-muted"><Spinner size={14} />Loading…</div>}
        {err && <div className="px-2.5 py-3 text-[13px] text-del">{err}</div>}
        {rows.map((f) => (
          <button key={f.scope} type="button" onClick={() => setEdit(f)} title={SCOPE_HINT[f.scope]}
            className="w-full flex items-center gap-3 px-2.5 min-h-10 rounded-lg bg-transparent border border-transparent hover:border-info/60 hover:bg-hover text-left">
            <span className="text-[14px] text-fg shrink-0">{SCOPE_TITLE[f.scope]}</span>
            <span className="flex-1 min-w-0 text-right text-[12.5px] text-muted truncate">{f.exists ? (f.scope === 'project' ? 'Checked in at ' : 'Edit ') : 'Create '}{f.display}</span>
          </button>
        ))}
      </div>
    </FloatBox>
  );
}

function InstructionEditor({ file, target, onClose, onSaved }: { file: InstructionFile; target: Target; onClose: () => void; onSaved: () => void }) {
  const [text, setText] = useState(file.content ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const dirty = text !== (file.content ?? '');
  const save = async () => {
    setBusy(true); setErr(null);
    try { await api.put('/api/instructions' + qs(target), { scope: file.scope, content: text }); onSaved(); } catch (e) { setErr(errMsg(e)); setBusy(false); }
  };
  return (
    <FloatBox place="center" tall width={760} onClose={onClose}
      title={<span className="flex flex-col"><span>{SCOPE_TITLE[file.scope]}</span><span className="font-mono font-normal text-[12px] text-muted truncate">{file.display}</span></span>}
      footer={(
        <div className="flex items-center gap-2">
          <span className="flex-1 text-[12.5px] text-muted">{err ? <span className="text-del">{err}</span> : SCOPE_HINT[file.scope]}</span>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => void save()} loading={busy} disabled={!dirty && file.exists}>{file.exists ? 'Save' : 'Create'}</Button>
        </div>
      )}>
      <div className="px-4 pb-3 flex-1 min-h-0 flex">
        <textarea value={text} onChange={(e) => setText(e.target.value)} autoFocus spellCheck={false}
          onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); void save(); } }}
          placeholder={'# Instructions for Claude\n\n- How to build and test this project\n- Code style and conventions'}
          className="w-full min-h-[min(420px,55dvh)] flex-1 resize-none bg-deep border border-line2 rounded-lg p-3 font-mono text-[13px] leading-relaxed text-fg outline-none focus:border-info" />
      </div>
    </FloatBox>
  );
}

// ---------------- MCP servers ----------------

const SCOPE_LABEL: Record<string, string> = { user: 'User', project: 'Project', local: 'Local', claudeai: 'claude.ai', plugin: 'Plugins', dynamic: 'Session', managed: 'Managed', enterprise: 'Enterprise', agent: 'Agents' };
/** Built-in servers Claude Code adds itself, under their product names */
const SERVER_LABEL: Record<string, string> = { 'claude-in-chrome': 'Claude in Chrome', 'claude-artifacts': 'Claude artifacts' };
const STATUS_UI: Record<McpServerInfo['status'], { label: string; cls: string }> = {
  connected: { label: 'Connected', cls: 'text-ok' },
  'needs-auth': { label: 'Needs sign-in', cls: 'text-accent' },
  failed: { label: 'Failed', cls: 'text-del' },
  pending: { label: 'Connecting…', cls: 'text-muted' },
  disabled: { label: 'Disabled', cls: 'text-dim' },
};

export function McpBox({ target, onClose }: { target: Target; onClose: () => void }) {
  const [list, setList] = useState<McpServerInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const load = () => { setList(null); setError(null); api.get<McpServerInfo[]>('/api/mcp' + qs(target)).then(setList).catch((e) => setError(errMsg(e))); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);
  const shown = (list ?? []).filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));
  const groups = new Map<string, McpServerInfo[]>();
  for (const s of shown) groups.set(s.scope, [...(groups.get(s.scope) ?? []), s]);
  return (
    <FloatBox title="MCP servers" onClose={onClose} width={600} tall
      footer={(
        <div className="flex items-center gap-2 text-[12px] text-dim">
          <span className="flex-1">Add servers with <span className="font-mono text-soft">claude mcp add</span> in a terminal.</span>
          <button type="button" onClick={load} className="bg-transparent border-0 text-soft hover:text-fg text-[12px]">Refresh</button>
        </div>
      )}>
      <div className="px-4 pb-2 shrink-0"><FilterInput value={q} onChange={setQ} placeholder="Filter servers…" /></div>
      <div className="overflow-y-auto px-2 pb-2">
        {!list && !error && <div className="flex items-center gap-2 px-3 py-4 text-[13px] text-muted"><Spinner size={14} />Asking Claude Code…</div>}
        {error && <div className="px-3 py-3 text-[13px] text-del">{error}</div>}
        {list && list.length === 0 && <div className="px-3 py-4 text-[13px] text-muted">No MCP servers are configured for this folder.</div>}
        {[...groups.entries()].map(([scope, servers]) => (
          <div key={scope} className="mb-1">
            <div className="px-2.5 pt-2 pb-1 text-[12.5px] font-semibold text-soft">{SCOPE_LABEL[scope] ?? scope} ({servers.length})</div>
            {servers.map((s) => {
              const k = scope + s.name;
              return (
                <div key={k}>
                  <button type="button" onClick={() => setOpen(open === k ? null : k)}
                    className="w-full flex items-center gap-2.5 px-2.5 min-h-9 rounded-lg bg-transparent border-0 text-left text-[13.5px] text-fg hover:bg-hover">
                    <span className="flex-1 truncate">{SERVER_LABEL[s.name] ?? s.name}</span>
                    <span className={cx('inline-flex items-center gap-1.5 text-[12.5px]', STATUS_UI[s.status].cls)}>
                      {s.status === 'connected' && <span className="w-1.5 h-1.5 rounded-full bg-ok" />}{STATUS_UI[s.status].label}
                    </span>
                    <ChevronRight size={14} className={cx('text-dim transition-transform', open === k && 'rotate-90')} />
                  </button>
                  {open === k && (
                    <div className="mx-2.5 mb-1.5 px-3 py-2 rounded-lg bg-sunken border border-line text-[12.5px] text-muted flex flex-col gap-1">
                      {s.version && <span>Version {s.version}</span>}
                      {s.tools !== undefined && <span>{s.tools} tool{s.tools === 1 ? '' : 's'}</span>}
                      {s.error && <span className="text-del break-words">{s.error}</span>}
                      {s.status === 'needs-auth' && <span>Sign in from a terminal: run <span className="font-mono text-soft">claude</span>, then <span className="font-mono text-soft">/mcp</span>.</span>}
                      {s.status === 'connected' && !s.version && s.tools === undefined && <span>Ready to use in this session.</span>}
                      {s.status === 'pending' && <span>Still connecting. Refresh in a moment.</span>}
                      {(s.name === 'claude-in-chrome' || s.name === 'claude-artifacts') && <span>Started by Claude Code for this profile. Turn it on or off for new chats in Settings, Claude profiles.</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </FloatBox>
  );
}

// ---------------- Slash commands (modal) ----------------

/** Commands CloudCC answers itself, listed with the ones Claude Code reports. */
export const BUILTIN_COMMANDS: CommandInfo[] = [
  { name: 'agents', description: 'Show the agent map: sub-agents and the task list' },
  { name: 'clear', description: 'Start a new session with empty context' },
  { name: 'compact', description: 'Summarize the conversation to free context' },
  { name: 'context', description: 'Show the context and session status' },
  { name: 'export', description: 'Download this session as Markdown' },
  { name: 'help', description: 'Open the Claude Code docs' },
  { name: 'memory', description: 'Edit the CLAUDE.md instructions' },
  { name: 'mcp', description: 'Show MCP servers and their status' },
  { name: 'model', description: 'Switch the model and effort' },
  { name: 'status', description: 'Version, account, model and MCP servers' },
  { name: 'usage', description: 'Plan limits for each Claude account' },
];

export function SlashCommandsBox({ cmds, onPick, onClose }: { cmds: CommandInfo[] | null; onPick: (name: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const all = cmds ? mergeCommands(cmds) : null;
  const needle = q.toLowerCase().replace(/^\//, '');
  const ORDER = ['project', 'user', 'plugin', 'builtin'] as const;
  const shown = (all ?? []).filter((c) => !needle || c.name.toLowerCase().includes(needle) || c.description.toLowerCase().includes(needle))
    .sort((a, b) => ORDER.indexOf(a.source ?? 'builtin') - ORDER.indexOf(b.source ?? 'builtin') || a.name.localeCompare(b.name));
  useEffect(() => setSel(0), [q]);
  return (
    <FloatBox title="Slash commands" onClose={onClose} place="center" width={640} tall>
      <div className="px-4 pb-2 shrink-0">
        <FilterInput value={q} onChange={setQ} placeholder="Filter commands…" onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(shown.length - 1, s + 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
          if (e.key === 'Enter' && shown[sel]) { e.preventDefault(); onPick(shown[sel].name); }
        }} />
      </div>
      <div className="overflow-y-auto px-2 pb-2">
        {!all && <div className="flex items-center gap-2 px-3 py-4 text-[13px] text-muted"><Spinner size={14} />Loading…</div>}
        {all && shown.length === 0 && <div className="px-3 py-4 text-[13px] text-muted">No commands found.</div>}
        {shown.map((c, i) => (
          <div key={c.name}>
          {(i === 0 || (shown[i - 1].source ?? 'builtin') !== (c.source ?? 'builtin')) && (
            <div className={cx('px-2.5 pb-1 text-[12px] text-dim', i > 0 && 'pt-3')}>{GROUP_TITLE[c.source ?? 'builtin']}</div>
          )}
          <button type="button" onClick={() => onPick(c.name)} onMouseMove={() => setSel(i)}
            className={cx('w-full grid grid-cols-[minmax(0,170px)_1fr] max-[600px]:grid-cols-1 gap-x-4 gap-y-0.5 px-2.5 py-2 rounded-lg border-0 text-left', i === sel ? 'bg-raised' : 'bg-transparent')}>
            <span className="min-w-0 flex flex-col">
              <span className="font-semibold text-[13.5px] text-fg break-words">/{c.name}</span>
              {c.argumentHint && <span className="text-[11.5px] text-dim truncate" title={c.argumentHint}>{c.argumentHint}</span>}
            </span>
            <span className="text-[13px] text-muted line-clamp-2 min-w-0">{c.description || 'Custom command'}</span>
          </button>
          </div>
        ))}
      </div>
    </FloatBox>
  );
}

const GROUP_TITLE: Record<NonNullable<CommandInfo['source']>, string> = {
  project: 'This project (.claude in this folder)',
  user: 'Yours (~/.claude, every project)',
  plugin: 'From plugins',
  builtin: 'Claude Code',
};

export function mergeCommands(cmds: CommandInfo[]) {
  const map = new Map<string, CommandInfo>();
  for (const c of BUILTIN_COMMANDS) map.set(c.name, { ...c, source: 'builtin' });
  for (const c of cmds) if (!map.has(c.name) && !c.name.startsWith('_')) map.set(c.name, c);
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}
