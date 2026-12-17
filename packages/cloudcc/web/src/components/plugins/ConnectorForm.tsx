import { useState } from 'react';
import { Plus, ShieldAlert, X } from 'lucide-react';
import type { ConnectorAddRequest, PluginActionResult } from '@shared/api';
import { errMsg } from '../../lib/api';
import { FloatBox } from '../FloatBox';
import { Button, ErrorNote } from '../ui';
import { areaCls, Field, inputCls, pluginsApi, Segmented, type PluginTarget } from './shared';

type Row = { k: string; v: string };

function KeyValues({ rows, onChange, keyPh, valuePh }: { rows: Row[]; onChange: (r: Row[]) => void; keyPh: string; valuePh: string }) {
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2">
          <input value={r.k} placeholder={keyPh} aria-label={keyPh} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))} className={`${inputCls} font-mono text-[13px] flex-[2]`} />
          <input value={r.v} placeholder={valuePh} aria-label={valuePh} type="password" autoComplete="off" onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))} className={`${inputCls} font-mono text-[13px] flex-[3]`} />
          <button type="button" aria-label="Remove row" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="w-11 shrink-0 rounded-[10px] border border-line bg-transparent text-muted hover:text-fg inline-flex items-center justify-center"><X size={15} /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, { k: '', v: '' }])} className="self-start inline-flex items-center gap-1.5 bg-transparent border-0 text-[13px] text-accent min-h-8 px-0"><Plus size={14} />Add</button>
    </div>
  );
}

const toObj = (rows: Row[]) => Object.fromEntries(rows.filter((r) => r.k.trim()).map((r) => [r.k.trim(), r.v]));

/** Add a custom connector (MCP server): remote URL, or a program started on this computer. */
export function ConnectorForm({ target, onClose, onDone }: { target: PluginTarget; onClose: () => void; onDone: (r: PluginActionResult) => void }) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'http' | 'sse' | 'stdio'>('http');
  const [url, setUrl] = useState('');
  const [command, setCommand] = useState('');
  const [args, setArgs] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [scope, setScope] = useState<'user' | 'project' | 'local'>(target.projectId ? 'local' : 'user');
  const [trust, setTrust] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const local = type === 'stdio';
  const argList = args.split('\n').map((a) => a.trim()).filter(Boolean);
  const save = async () => {
    setBusy(true); setErr(null);
    const body: Omit<ConnectorAddRequest, 'profileId' | 'projectId'> = local
      ? { name: name.trim(), scope, type, command: command.trim(), args: argList, env: toObj(rows), confirm: trust }
      : { name: name.trim(), scope, type, url: url.trim(), headers: toObj(rows) };
    try { onDone(await pluginsApi.post(target, '/api/plugins/connectors', body)); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const ready = name.trim() && (local ? command.trim() && trust : url.trim());

  return (
    <FloatBox place="center" width={560} tall title="Add custom connector" onClose={onClose}
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} disabled={!ready} onClick={() => void save()}>Add connector</Button></div>}>
      <form className="px-4 pb-4 overflow-y-auto flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (ready) void save(); }}>
        <p className="m-0 text-[13px] text-muted leading-relaxed">A connector (MCP server) gives Claude tools from another app or service, such as your issue tracker or a database.</p>
        <Field label="Name" hint="Letters, numbers, dashes. Claude sees its tools as mcp__name__tool.">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="my-server" className={`${inputCls} font-mono text-[13px]`} autoFocus />
        </Field>
        <div className="flex flex-col gap-1.5 text-[13.5px] text-soft">Type
          <Segmented value={type} onChange={(v) => { setType(v); setRows([]); }} options={[{ value: 'http', label: 'Remote (HTTP)' }, { value: 'sse', label: 'Remote (SSE)' }, { value: 'stdio', label: 'Local command' }]} />
        </div>
        {!local ? (
          <Field label="URL"><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/mcp" inputMode="url" className={`${inputCls} font-mono text-[13px]`} /></Field>
        ) : (<>
          <Field label="Command" hint="The program that starts the server, for example npx or uvx.">
            <input value={command} onChange={(e) => setCommand(e.target.value)} placeholder="npx" className={`${inputCls} font-mono text-[13px]`} />
          </Field>
          <Field label="Arguments" hint="One per line.">
            <textarea value={args} onChange={(e) => setArgs(e.target.value)} rows={3} placeholder={'-y\n@modelcontextprotocol/server-filesystem\n/path/to/folder'} className={`${areaCls} font-mono text-[13px]`} />
          </Field>
        </>)}
        <div className="flex flex-col gap-1.5 text-[13.5px] text-soft">
          {local ? 'Environment variables' : 'Headers'}
          <span className="text-[12px] text-dim">{local ? 'For keys and settings the server reads.' : 'For example Authorization.'} Values are saved in your Claude Code settings and never shown again here.</span>
          <KeyValues rows={rows} onChange={setRows} keyPh={local ? 'NAME' : 'Header'} valuePh="Value" />
        </div>
        <div className="flex flex-col gap-1.5 text-[13.5px] text-soft">Where
          <Segmented value={scope} onChange={setScope} options={[
            { value: 'user', label: 'Everywhere' },
            { value: 'local', label: 'This project, only me', disabled: !target.projectId },
            { value: 'project', label: 'This project, shared', disabled: !target.projectId },
          ]} />
          <span className="text-[12px] text-dim">{scope === 'project' ? 'Saved in the project\'s .mcp.json, so people who share the repository get it too. Do not put secrets here.' : scope === 'local' ? 'Saved for you, in this project only.' : 'Saved for you, in every project.'}</span>
        </div>
        {local && (
          <div className="flex flex-col gap-2.5 rounded-xl border border-accent-line bg-accent-bg p-3.5 text-[13.5px]">
            <div className="flex gap-2.5 text-soft"><ShieldAlert size={17} className="text-accent shrink-0 mt-0.5" /><span>This runs a program on this computer with your permissions whenever Claude starts:</span></div>
            <pre className="m-0 font-mono text-[12px] bg-deep border border-line rounded-lg p-2.5 whitespace-pre-wrap break-all">{[command.trim() || '(command)', ...argList].join(' ')}</pre>
            <label className="flex items-center gap-2.5 text-fg cursor-pointer">
              <input type="checkbox" checked={trust} onChange={(e) => setTrust(e.target.checked)} className="w-4.5 h-4.5 accent-[var(--color-accent)]" />I trust this command
            </label>
          </div>
        )}
        {err && <ErrorNote>{err}</ErrorNote>}
      </form>
    </FloatBox>
  );
}
