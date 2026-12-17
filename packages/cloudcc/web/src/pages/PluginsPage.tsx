import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Trans, useTranslation } from 'react-i18next';
import {
  ChevronDown, ChevronRight, Compass, FilePlus2, FolderKanban, Globe, Plug, Plus, Puzzle, RefreshCw, Sparkles, Store, Trash2, Upload, Wand2,
} from 'lucide-react';
import type { ConnectorInfo, InstalledPlugin, PluginActionResult, PluginsOverview, SkillInfo } from '@shared/api';
import { errMsg } from '../lib/api';
import { useApp } from '../lib/appContext';
import { useAsync } from '../lib/useAsync';
import { shortPath } from '../lib/format';
import { Page, PageHeader, SearchBox } from '../components/lists';
import { Badge, Button, cx, EmptyState, ErrorNote, IconButton, Notice, Spinner, Switch, Toast, useDialog } from '../components/ui';
import {
  ConnectorDot, Menu, MenuItem, PluginIcon, pluginsApi, prefillComposer, resultNote, ScopeBadge, Select, statusText, summarize, type PluginTarget,
} from '../components/plugins/shared';
import { PluginDetailModal } from '../components/plugins/PluginDetail';
import { ConnectorForm } from '../components/plugins/ConnectorForm';
import { CreateWithClaude, Marketplaces, SkillEditor, UploadPlugin } from '../components/plugins/Dialogs';
import { Browse } from '../components/plugins/Browse';

const PluginEditor = lazy(() => import('../components/plugins/PluginEditor'));

type Tab = 'all' | 'skills' | 'connectors' | 'plugins' | 'browse';
const TABS = ['all', 'skills', 'connectors', 'plugins'] as const;

type Modal =
  | { kind: 'detail'; id: string }
  | { kind: 'connector' }
  | { kind: 'skill'; edit?: { source: 'personal' | 'project'; name: string } }
  | { kind: 'editor'; plugin?: string }
  | { kind: 'upload' }
  | { kind: 'markets' }
  | { kind: 'claude' };

const match = (q: string, ...fields: (string | undefined)[]) => !q || fields.some((f) => f?.toLowerCase().includes(q));

/** Plugins, skills and connectors of a Claude profile: what Claude Code can do, everywhere or in one project. */
export function PluginsPage() {
  const { t } = useTranslation(['plugins', 'common']);
  const { overview, profileFilter, status } = useApp();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const dialog = useDialog();
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState<Modal | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [openConn, setOpenConn] = useState<string | null>(null);
  const [showBuiltins, setShowBuiltins] = useState(false);

  const profiles = overview?.profiles.filter((p) => p.enabled) ?? [];
  const defaultProfile = (profileFilter !== 'all' && profiles.find((p) => p.id === profileFilter)?.id) || profiles.find((p) => p.isDefault)?.id || profiles[0]?.id;
  const profileId = params.get('profileId') || defaultProfile || '';
  const projectId = params.get('projectId') || undefined;
  const tab = (params.get('tab') as Tab) || 'all';
  const profile = profiles.find((p) => p.id === profileId);
  const project = overview?.projects.find((p) => p.id === projectId);
  const projects = (overview?.projects ?? []).filter((p) => p.profileIds.includes(profileId) || p.id === projectId).sort((a, b) => b.lastActivity - a.lastActivity);

  const target: PluginTarget = useMemo(() => ({ profileId, projectId, profileDir: profile?.displayDir, projectName: project?.name, projectPath: project?.path }),
    [profileId, projectId, profile?.displayDir, project?.name, project?.path]);
  const setParam = (k: string, v: string | undefined) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });

  const { data, error, loading, reload } = useAsync(
    () => (profileId ? pluginsApi.get<PluginsOverview>(target, '/api/plugins') : Promise.resolve(undefined)),
    [profileId, projectId, version],
  );

  const notify = useCallback((m: string, r?: Partial<PluginActionResult>) => setToast(r ? resultNote(r, m) : m), []);
  const changed = useCallback(() => { setVersion((v) => v + 1); }, []);
  const done = (r: PluginActionResult) => { notify(r.message ?? t('page.saved'), r); setModal(null); changed(); };

  const run = async (key: string, fn: () => Promise<PluginActionResult>, msg?: string) => {
    setBusy(key);
    try { const r = await fn(); notify(msg ?? r.message ?? t('page.saved'), r); await reload(); } catch (e) { setToast(errMsg(e)); } finally { setBusy(null); }
  };

  const q = query.trim().toLowerCase();
  const plugins = (data?.plugins ?? []).filter((p) => match(q, p.name, p.displayName, p.description, p.marketplace));
  const userPlugins = plugins.filter((p) => !p.builtin);
  const builtins = plugins.filter((p) => p.builtin);
  const skills = (data?.skills ?? []).filter((s) => match(q, s.name, s.description, s.plugin));
  const connectors = (data?.connectors ?? []).filter((c) => match(q, c.displayName, c.name, c.target, c.plugin));

  const startWithClaude = (prompt: string) => {
    const qs = new URLSearchParams();
    if (projectId) qs.set('projectId', projectId);
    else if (status.homeDir) qs.set('cwd', status.homeDir);
    qs.set('profileId', profileId);
    qs.set('prompt', prompt);
    prefillComposer(prompt);
    navigate(`/new?${qs.toString()}`);
  };

  const removeConnector = async (c: ConnectorInfo) => {
    if (!(await dialog.confirm(t('connectors.removeTitle', { name: c.displayName }), c.scope === 'project' ? t('connectors.removeFromProjectFile') : c.scope === 'local' ? t('connectors.removeFromProject') : t('connectors.removeFromSettings'), { confirmLabel: t('common:actions.remove'), danger: true }))) return;
    await run(`rm:${c.name}`, () => pluginsApi.post(target, '/api/plugins/connectors/remove', { name: c.name, scope: c.scope }));
  };

  const addMenu = (
    <Menu width={300} button={(open, toggle) => (
      <Button variant="primary" onClick={toggle} aria-expanded={open}><Plus size={16} />{t('addMenu.button')}<ChevronDown size={14} className="opacity-70" /></Button>
    )}>
      {(close) => (<>
        <MenuItem icon={<Compass size={16} />} label={t('addMenu.browse')} hint={t('addMenu.browseHint')} onClick={() => { close(); setParam('tab', 'browse'); }} />
        <MenuItem icon={<Plug size={16} />} label={t('addMenu.connector')} hint={t('addMenu.connectorHint')} onClick={() => { close(); setModal({ kind: 'connector' }); }} />
        <MenuItem icon={<Sparkles size={16} />} label={t('addMenu.skill')} hint={t('addMenu.skillHint')} onClick={() => { close(); setModal({ kind: 'skill' }); }} />
        <MenuItem icon={<FilePlus2 size={16} />} label={t('addMenu.plugin')} hint={t('addMenu.pluginHint')} onClick={() => { close(); setModal({ kind: 'editor' }); }} />
        <MenuItem icon={<Wand2 size={16} />} label={t('addMenu.claude')} hint={t('addMenu.claudeHint')} onClick={() => { close(); setModal({ kind: 'claude' }); }} />
        <div className="h-px bg-line my-1" />
        <MenuItem icon={<Upload size={16} />} label={t('addMenu.upload')} hint={t('addMenu.uploadHint')} onClick={() => { close(); setModal({ kind: 'upload' }); }} />
        <MenuItem icon={<Store size={16} />} label={t('addMenu.marketplaces')} hint={t('addMenu.marketplacesHint')} onClick={() => { close(); setModal({ kind: 'markets' }); }} />
      </>)}
    </Menu>
  );

  // ---- rows ----
  const pluginCard = (p: InstalledPlugin) => (
    <div key={p.id} className={cx('bg-surface border border-line rounded-[14px] p-4 flex flex-col gap-2.5 min-w-0 hover:border-line3 transition-colors', !p.enabled && 'opacity-75')}>
      <div className="flex items-start gap-3 min-w-0">
        <button type="button" onClick={() => setModal({ kind: 'detail', id: p.id })} className="flex-1 min-w-0 flex items-start gap-3 text-left bg-transparent border-0 p-0 text-fg">
          {p.builtin ? <span className="w-[34px] h-[34px] rounded-[9px] bg-chip inline-flex items-center justify-center text-accent shrink-0"><Puzzle size={17} /></span> : <PluginIcon src={p.icon} name={p.displayName ?? p.name} />}
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-[15px] truncate">{p.displayName ?? p.name}</span>
            <span className="block text-[12px] text-dim truncate">{p.marketplace === 'skills-dir' ? t('installed.madeHere') : p.builtin ? t('installed.builtIn') : p.marketplace}{p.version ? ` · v${p.version}` : ''}</span>
          </span>
        </button>
        {busy === `pl:${p.id}` ? <Spinner size={16} className="mt-1.5" /> : !p.locked && (
          <Switch label={t('installed.switchLabel', { name: p.name })} checked={p.enabled} onChange={(v) => void run(`pl:${p.id}`, () => pluginsApi.post(target, '/api/plugins/enable', { id: p.id, enabled: v }), v ? t('installed.turnedOnName', { name: p.name }) : t('installed.turnedOffName', { name: p.name }))} />
        )}
      </div>
      {p.description && <div className="text-[13px] text-muted leading-snug line-clamp-2">{p.description}</div>}
      <div className="flex items-center gap-2 flex-wrap text-[12.5px] text-soft mt-auto">
        {!p.builtin && <span>{summarize(p.components) || t('installed.nothingListed')}</span>}
        <span className="flex-1" />
        <ScopeBadge scope={p.scope} />
        {p.locked && <Badge>{t('installed.managed')}</Badge>}
      </div>
    </div>
  );

  const skillSourceLabel = (s: SkillInfo) => (s.source === 'personal' ? t('skills.source.personal') : s.source === 'project' ? t('skills.source.project') : s.source === 'claude.ai' ? 'claude.ai' : (s.plugin ?? t('skills.source.plugin')).split('@')[0]);
  const skillRow = (s: SkillInfo) => {
    const open = () => {
      if (s.editable && (s.source === 'personal' || s.source === 'project')) setModal({ kind: 'skill', edit: { source: s.source, name: s.name } });
      else if (s.plugin) setModal({ kind: 'detail', id: s.plugin });
    };
    const clickable = (s.editable && (s.source === 'personal' || s.source === 'project')) || !!s.plugin;
    return (
      <button key={`${s.source}:${s.plugin ?? ''}:${s.name}`} type="button" onClick={open} disabled={!clickable}
        className="w-full text-left flex items-center gap-3 px-4 py-3 border-0 border-b border-line last:border-b-0 bg-transparent text-fg enabled:hover:bg-surface min-w-0 disabled:cursor-default">
        <Sparkles size={15} className="text-accent shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="block font-mono text-[13.5px] truncate">{s.name}</span>
          {s.description && <span className="block text-[12.5px] text-muted truncate">{s.description}</span>}
        </span>
        <Badge className={cx('shrink-0', s.source === 'plugin' && 'max-[520px]:hidden')} tone={s.source === 'project' ? 'info' : s.source === 'personal' ? 'accent' : 'neutral'}>{skillSourceLabel(s)}</Badge>
        {clickable ? <ChevronRight size={15} className="text-dim shrink-0" /> : <span className="w-[15px]" />}
      </button>
    );
  };

  const connectorRow = (c: ConnectorInfo) => {
    const expanded = openConn === c.name;
    const state = !c.enabled ? 'disabled' : c.status ?? 'pending';
    return (
      <div key={c.name} className="border-b border-line last:border-b-0">
        <div className="flex items-center gap-3 px-4 py-3 min-w-0">
          <button type="button" onClick={() => setOpenConn(expanded ? null : c.name)} aria-expanded={expanded} className="flex-1 min-w-0 flex items-center gap-3 bg-transparent border-0 p-0 text-left text-fg">
            <PluginIcon src={c.icon} name={c.displayName} size={28} />
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-2 min-w-0"><ConnectorDot c={c} /><span className="text-[14.5px] truncate">{c.displayName}</span>
                {c.type !== 'other' && <span className="text-[11px] text-dim uppercase tracking-wide shrink-0">{c.type}</span>}</span>
              <span className="block text-[12.5px] text-muted truncate">
                {statusText(state)}{c.tools?.length ? ` · ${t('connectors.tools', { count: c.tools.length })}` : ''}{c.plugin ? ` · ${t('connectors.fromPlugin', { plugin: c.plugin })}` : ''}{c.target ? ` · ${c.target}` : ''}
              </span>
            </span>
          </button>
          <ScopeBadge scope={c.scope} className="max-[520px]:hidden" />
          {busy === `cn:${c.name}` ? <Spinner size={16} /> : c.toggleable ? (
            <Switch label={t('installed.switchLabel', { name: c.displayName })} checked={c.enabled}
              onChange={(v) => void run(`cn:${c.name}`, () => pluginsApi.post(target, '/api/plugins/connectors/toggle', { name: c.name, enabled: v }), v ? t('installed.turnedOnName', { name: c.displayName }) : t('installed.turnedOffName', { name: c.displayName }))} />
          ) : null}
        </div>
        {expanded && (
          <div className="px-4 pb-3.5 pl-14 flex flex-col gap-2 text-[13px]">
            {c.error && <div className="text-danger break-words">{c.error}</div>}
            {c.status === 'needs-auth' && <div className="text-muted"><Trans t={t} i18nKey="connectors.needsAuth" values={{ command: `claude mcp login ${c.name}` }} components={{ cmd: <span className="font-mono" /> }} /></div>}
            {c.target && <div className="font-mono text-[12px] text-soft break-all">{c.target}</div>}
            {(c.envKeys || c.headerKeys) && <div className="text-muted">{c.envKeys ? t('connectors.environment', { keys: c.envKeys.join(', ') }) : t('connectors.headers', { keys: c.headerKeys!.join(', ') })} <span className="text-dim">{t('connectors.valuesHidden')}</span></div>}
            {!!c.tools?.length && <div className="flex flex-wrap gap-1.5">{c.tools.slice(0, 60).map((t) => <span key={t} className="font-mono text-[11.5px] bg-chip text-soft rounded-md px-1.5 py-0.5">{t}</span>)}{c.tools.length > 60 && <span className="text-dim text-[12px]">{t('connectors.andMore', { count: c.tools.length - 60 })}</span>}</div>}
            {c.removable && (
              <Button variant="danger" size="sm" className="self-start mt-1" loading={busy === `rm:${c.name}`} onClick={() => void removeConnector(c)}><Trash2 size={13} />{t('common:actions.remove')}</Button>
            )}
          </div>
        )}
      </div>
    );
  };

  const list = (children: React.ReactNode) => <div className="flex flex-col border border-line rounded-[14px] overflow-hidden bg-sunken">{children}</div>;
  const grid = (children: React.ReactNode) => <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>{children}</div>;

  const section = (title: string, count: number, body: React.ReactNode, more?: () => void) => (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="m-0 text-[13px] font-medium text-soft uppercase tracking-[.08em]">{title} <span className="text-dim normal-case tracking-normal">{count}</span></h2>
        {more && <button type="button" onClick={more} className="bg-transparent border-0 text-[13px] text-muted hover:text-fg">{t('page.seeAll')}</button>}
      </div>
      {body}
    </section>
  );

  const pluginsBody = (all: boolean) => (<>
    {userPlugins.length ? grid((all ? userPlugins.slice(0, 6) : userPlugins).map(pluginCard)) : (
      <EmptyState icon={<Puzzle size={26} />} title={q ? t('installed.noneMatch') : t('installed.none')}>
        {!q && <Trans t={t} i18nKey="installed.noneHint" components={{ browse: <button type="button" onClick={() => setParam('tab', 'browse')} className="bg-transparent border-0 p-0 text-accent" /> }} />}
      </EmptyState>
    )}
    {!all && builtins.length > 0 && (
      <div className="flex flex-col gap-2.5">
        <button type="button" onClick={() => setShowBuiltins((v) => !v)} className="self-start inline-flex items-center gap-1.5 bg-transparent border-0 text-[13px] text-muted hover:text-fg px-0">
          {showBuiltins ? <ChevronDown size={14} /> : <ChevronRight size={14} />}{t('installed.builtInCount', { count: builtins.length })}
        </button>
        {showBuiltins && grid(builtins.map(pluginCard))}
      </div>
    )}
  </>);
  const skillsBody = (all: boolean) => skills.length ? list((all ? skills.slice(0, 8) : skills).map(skillRow)) : (
    <EmptyState icon={<Sparkles size={26} />} title={q ? t('skills.noneMatch') : t('skills.none')}>
      {!q && <Trans t={t} i18nKey="skills.noneHint" components={{ write: <button type="button" onClick={() => setModal({ kind: 'skill' })} className="bg-transparent border-0 p-0 text-accent" /> }} />}
    </EmptyState>
  );
  const connectorsBody = (all: boolean) => (<>
    {data?.connectorsError && <Notice>{t('connectors.liveStatusError', { error: data.connectorsError })}</Notice>}
    {!projectId && connectors.length > 0 && !all && <div className="text-[12.5px] text-dim">{t('connectors.perFolder')}</div>}
    {connectors.length ? list((all ? connectors.slice(0, 8) : connectors).map(connectorRow)) : (
      <EmptyState icon={<Plug size={26} />} title={q ? t('connectors.noneMatch') : t('connectors.none')}>
        {!q && <Trans t={t} i18nKey="connectors.noneHint" components={{ add: <button type="button" onClick={() => setModal({ kind: 'connector' })} className="bg-transparent border-0 p-0 text-accent" /> }} />}
      </EmptyState>
    )}
  </>);

  const scopeOptions = [
    { value: '', label: t('page.everywhere') },
    ...projects.slice(0, 80).map((p) => ({ value: p.id, label: t('page.projectOption', { name: p.name }) })),
  ];

  return (
    <Page>
      <Toast message={toast} onDone={() => setToast(null)} />
      <PageHeader title={t('page.title')} icon={<Puzzle size={26} className="text-muted" />}
        subtitle={t('page.subtitle')}
        right={<div className="flex items-center gap-2">
          <IconButton label={t('common:actions.refresh')} onClick={() => void reload()}>{loading ? <Spinner size={15} /> : <RefreshCw size={15} />}</IconButton>
          {addMenu}
        </div>} />

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={query} onChange={setQuery} placeholder={tab === 'browse' ? t('page.searchAll') : t('page.searchInstalled')} />
        {profiles.length > 1 && (
          <Select label={t('page.profileLabel')} value={profileId} onChange={(v) => setParam('profileId', v)} className="w-[180px] max-[699px]:flex-[1_1_100%]"
            options={profiles.map((p) => ({ value: p.id, label: p.label }))} />
        )}
        <Select label={t('page.whereLabel')} value={projectId ?? ''} onChange={(v) => setParam('projectId', v || undefined)} className="w-[240px] max-[699px]:flex-[1_1_100%]"
          options={scopeOptions} />
      </div>
      {project && (
        <div className="flex items-center gap-2 text-[13px] text-muted -mt-2">
          <FolderKanban size={14} /><span><Trans t={t} i18nKey="page.showingProject" values={{ name: project.name }} components={{ name: <span className="text-fg" /> }} /></span><span className="font-mono text-[12px] text-dim truncate">{shortPath(project.path)}</span>
        </div>
      )}
      {!project && <div className="flex items-center gap-2 text-[13px] text-muted -mt-2"><Globe size={14} />{profiles.length > 1 && profile ? t('page.showingEverywhereFor', { profile: profile.label }) : t('page.showingEverywhere')}</div>}

      <nav aria-label={t('page.sectionsNav')} className="flex items-center gap-1 overflow-x-auto border-b border-line -mx-1 px-1">
        {TABS.map((k) => {
          const n = k === 'skills' ? data?.skills.length : k === 'connectors' ? data?.connectors.length : k === 'plugins' ? data?.plugins.filter((p) => !p.builtin).length : undefined;
          return (
            <button key={k} type="button" onClick={() => setParam('tab', k === 'all' ? undefined : k)} aria-current={tab === k ? 'page' : undefined}
              className={cx('shrink-0 inline-flex items-center gap-1.5 bg-transparent border-0 border-b-2 px-3.5 min-h-[42px] text-[14px]', tab === k ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg')}>
              {t(`page.tabs.${k}`)}{n !== undefined && <span className="text-[12px] text-dim">{n}</span>}
            </button>
          );
        })}
        <span className="flex-1" />
        <button type="button" onClick={() => setParam('tab', 'browse')} aria-current={tab === 'browse' ? 'page' : undefined}
          className={cx('shrink-0 inline-flex items-center gap-1.5 bg-transparent border-0 border-b-2 px-3.5 min-h-[42px] text-[14px]', tab === 'browse' ? 'border-accent text-fg' : 'border-transparent text-accent hover:brightness-110')}>
          <Compass size={15} />{t('page.browse')}
        </button>
      </nav>

      {!profileId && <EmptyState title={t('page.noProfile')}>{t('page.noProfileHint')}</EmptyState>}
      {tab === 'browse' && profileId && <Browse target={target} query={query} version={version} onOpen={(id) => setModal({ kind: 'detail', id })} />}
      {tab !== 'browse' && profileId && (<>
        {error && <ErrorNote>{error}</ErrorNote>}
        {loading && !data && <div className="flex items-center gap-3 text-muted text-sm py-6"><Spinner />{t('page.reading')}</div>}
        {data && tab === 'all' && (<>
          {section(t('page.tabs.plugins'), userPlugins.length, pluginsBody(true), userPlugins.length > 6 ? () => setParam('tab', 'plugins') : undefined)}
          {section(t('page.tabs.connectors'), connectors.length, connectorsBody(true), connectors.length > 8 ? () => setParam('tab', 'connectors') : undefined)}
          {section(t('page.tabs.skills'), skills.length, skillsBody(true), skills.length > 8 ? () => setParam('tab', 'skills') : undefined)}
        </>)}
        {data && tab === 'plugins' && pluginsBody(false)}
        {data && tab === 'skills' && skillsBody(false)}
        {data && tab === 'connectors' && connectorsBody(false)}
      </>)}

      {modal?.kind === 'detail' && (
        <PluginDetailModal id={modal.id} target={target} onClose={() => setModal(null)} onChanged={changed} onToast={notify}
          onEditFiles={(name) => setModal({ kind: 'editor', plugin: name })} />
      )}
      {modal?.kind === 'connector' && <ConnectorForm target={target} onClose={() => setModal(null)} onDone={done} />}
      {modal?.kind === 'skill' && <SkillEditor target={target} edit={modal.edit} onClose={() => setModal(null)} onDone={done} />}
      {modal?.kind === 'upload' && <UploadPlugin target={target} onClose={() => setModal(null)} onDone={(r) => done(r)} />}
      {modal?.kind === 'markets' && <Marketplaces target={target} list={data?.marketplaces ?? []} onClose={() => setModal(null)} onChanged={changed} onToast={notify} />}
      {modal?.kind === 'claude' && <CreateWithClaude target={target} onClose={() => setModal(null)} onStart={startWithClaude} />}
      {modal?.kind === 'editor' && (
        <Suspense fallback={<div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50"><Spinner /></div>}>
          <PluginEditor target={target} plugin={modal.plugin} onClose={() => { setModal(null); changed(); }} onChanged={notify} />
        </Suspense>
      )}
      {dialog.element}
    </Page>
  );
}
