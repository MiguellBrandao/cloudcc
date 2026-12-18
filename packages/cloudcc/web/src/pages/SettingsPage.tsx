import { Passkeys } from '../components/Passkeys';
import { SettingsSkeleton } from '../components/Skeletons';
import { ProjectsFolderCard } from '../components/AddProject';
import { NotificationsSection } from '../components/NotificationSettings';
import { InstallRow } from '../components/InstallGuide';
import { useIsMobile } from '../lib/useMedia';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft, Bell, Check, ChevronDown, ChevronRight, Puzzle, Copy, ExternalLink, Gauge, Fingerprint, FolderPlus, GitBranch, GitPullRequest, Globe, KeyRound, Laptop, LogOut, Monitor, Power, RefreshCw, Server,
  Settings, ShieldCheck, Smartphone, Terminal, Users, Wifi,
} from 'lucide-react';
import type {
  Device, SecurityEvent, GitAccountResponse, Profile, SystemResponse, TotpStartResponse, TotpVerifyResponse,
} from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { useApp } from '../lib/appContext';
import { openedOverLan, refreshSystem, setSystem, useSystemInfo } from '../lib/system';
import { isDesktopApp } from '../lib/desktop';
import {
  ACCENTS, BASES, DEFAULT_APPEARANCE, SCALES, getAppearance, setAppearance, type AccentName, type Appearance, type BaseTheme,
} from '../lib/prefs';
import { timeAgo } from '../lib/format';
import { useTranslation, Trans } from 'react-i18next';
import { LANGUAGES, setLanguage, type LanguageCode } from '../i18n';
import { detectLanguage } from '../i18n/languages';
import { getDictationEngine, getLanguagePref, setDictationEngine, type DictationEngine } from '../lib/prefs';
import { browserDictationSupported, micCaptureSupported } from '../lib/dictation';
import { Badge, Button, Card, cx, ErrorNote, Modal, Notice, Spinner, Switch, TextInput, Toast, useDialog } from '../components/ui';

// Labels and descriptions: settings:sections.<k> and settings:descriptions.<k>
const SECTIONS = [
  { k: 'remote', icon: <Globe size={16} /> },
  { k: 'security', icon: <ShieldCheck size={16} /> },
  { k: 'notifications', icon: <Bell size={16} /> },
  { k: 'profiles', icon: <Users size={16} /> },
  { k: 'git', icon: <GitBranch size={16} /> },
  { k: 'service', icon: <Server size={16} /> },
  { k: 'appearance', icon: <Monitor size={16} /> },
] as const;

export function SettingsPage() {
  const { t } = useTranslation(['settings', 'common']);
  const { section } = useParams();
  const mobile = useIsMobile();
  const [toast, setToast] = useState<string | null>(null);
  const current = SECTIONS.find((x) => x.k === section) ?? SECTIONS[0];

  // Phone: a list of sections first, then one section per screen with a back button.
  if (mobile && !section) {
    return (
      <main className="px-4 pt-1 pb-24 flex flex-col gap-2 w-full box-border">
        {SECTIONS.map((s) => (
          <Link key={s.k} to={`/settings/${s.k}`} className="no-underline text-fg flex items-center gap-3.5 bg-surface border border-line rounded-2xl px-4 py-3.5">
            <span className="w-9 h-9 rounded-xl bg-chip inline-flex items-center justify-center text-soft shrink-0">{s.icon}</span>
            <span className="flex-1 min-w-0"><span className="block text-[15.5px] font-medium">{t(`sections.${s.k}`)}</span><span className="block text-[13px] text-muted truncate">{t(`descriptions.${s.k}`)}</span></span>
            <ChevronRight size={18} className="text-dim shrink-0" />
          </Link>
        ))}
        <Link to="/usage" className="no-underline text-fg flex items-center gap-3.5 bg-surface border border-line rounded-2xl px-4 py-3.5 mt-2">
          <span className="w-9 h-9 rounded-xl bg-chip inline-flex items-center justify-center text-soft shrink-0"><Gauge size={16} /></span>
          <span className="flex-1 min-w-0"><span className="block text-[15.5px] font-medium">{t('links.usage')}</span><span className="block text-[13px] text-muted truncate">{t('links.usageDesc')}</span></span>
          <ChevronRight size={18} className="text-dim shrink-0" />
        </Link>
        <Link to="/plugins" className="no-underline text-fg flex items-center gap-3.5 bg-surface border border-line rounded-2xl px-4 py-3.5">
          <span className="w-9 h-9 rounded-xl bg-chip inline-flex items-center justify-center text-soft shrink-0"><Puzzle size={16} /></span>
          <span className="flex-1 min-w-0"><span className="block text-[15.5px] font-medium">{t('links.plugins')}</span><span className="block text-[13px] text-muted truncate">{t('links.pluginsDesc')}</span></span>
          <ChevronRight size={18} className="text-dim shrink-0" />
        </Link>
        <InstallRow />
      </main>
    );
  }

  return (
    <main className="px-4 pt-1 pb-24 min-[900px]:px-8 min-[1400px]:px-10 min-[900px]:py-8 flex flex-col gap-4 min-[900px]:gap-6 w-full box-border">
      <Toast message={toast} onDone={() => setToast(null)} />
      <h1 className="max-[899px]:hidden m-0 flex items-center gap-3 font-display text-[clamp(24px,2.4vw,32px)] tracking-tight"><Settings size={26} className="text-muted" />{t('title')}</h1>
      {mobile && (
        <Link to="/settings" className="no-underline text-fg inline-flex items-center gap-2 self-start -ml-1 min-h-10 text-[17px] font-semibold">
          <ArrowLeft size={20} />{t(`sections.${current.k}`)}
        </Link>
      )}
      <div className="flex flex-col min-[900px]:flex-row gap-5 min-[900px]:gap-8">
        {!mobile && (
          <nav aria-label={t('sectionsLabel')} className="flex flex-col gap-0.5 w-[230px] shrink-0">
            {SECTIONS.map((s) => (
              <Link key={s.k} to={`/settings/${s.k}`} aria-current={current.k === s.k ? 'page' : undefined}
                className={cx('no-underline flex items-center gap-2.5 px-3 min-h-10 rounded-lg text-[14px] whitespace-nowrap min-w-0', current.k === s.k ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')}>
                <span className="shrink-0 inline-flex">{s.icon}</span><span className="truncate">{t(`sections.${s.k}`)}</span>
              </Link>
            ))}
          </nav>
        )}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {current.k === 'remote' && <RemoteSection toast={setToast} />}
          {current.k === 'security' && <SecuritySection toast={setToast} />}
          {current.k === 'notifications' && <NotificationsSection toast={setToast} />}
          {current.k === 'profiles' && <ProfilesSection toast={setToast} />}
          {current.k === 'git' && <GitSection />}
          {current.k === 'service' && <ServiceSection toast={setToast} />}
          {current.k === 'appearance' && <AppearanceSection toast={setToast} />}
        </div>
      </div>
    </main>
  );
}

/** The service's state, shared with the sidebar's address chip: a change here shows there at once. */
function useSystem() {
  const sys = useSystemInfo();
  const [error, setError] = useState<string | null>(null);
  const reload = async () => { try { await refreshSystem(); } catch (e) { setError(errMsg(e)); } };
  useEffect(() => { void reload(); }, []);
  return { sys, setSys: setSystem, error, setError, reload };
}

function useQr(url?: string) {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    if (!url) { setQr(null); return; }
    api.get<{ dataUrl: string }>('/api/system/qr' + qs({ url })).then((r) => setQr(r.dataUrl)).catch(() => setQr(null));
  }, [url]);
  return qr;
}

// ---------------- Remote ----------------

function CopyButton({ text, label, plain }: { text: string; label?: string; plain?: boolean }) {
  const { t } = useTranslation(['settings', 'common']);
  const [done, setDone] = useState(false);
  const name = label ?? t('copy.label');
  return (
    <button type="button" aria-label={t('copy.ariaLabel', { label: name, text })} title={name}
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch {
          const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        }
        setDone(true); setTimeout(() => setDone(false), 1400);
      }}
      className={cx('shrink-0 w-9 h-9 rounded-lg bg-transparent text-soft hover:text-fg inline-flex items-center justify-center', plain ? 'border-0 hover:bg-hover' : 'border border-line')}>
      {done ? <Check size={15} className="text-ok" /> : <Copy size={15} />}
    </button>
  );
}

function IconLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}
      className="shrink-0 w-9 h-9 rounded-lg text-soft hover:text-fg hover:bg-hover inline-flex items-center justify-center"><ExternalLink size={15} /></a>
  );
}

/** One address as a line: the URL, then copy and open. */
function AddressLine({ url }: { url: string }) {
  const { t } = useTranslation(['settings']);
  return (
    <div className="flex items-center gap-1 min-w-0 h-11 px-3 rounded-[10px] bg-sunken border border-line">
      <a href={url} target="_blank" rel="noreferrer" className="flex-1 min-w-0 truncate font-mono text-[13px] text-fg no-underline hover:underline">{url}</a>
      <CopyButton text={url} plain />
      <IconLink href={url} label={t('remote.open')} />
    </div>
  );
}

function StatusDot({ tone, label }: { tone: 'ok' | 'accent' | 'danger' | 'neutral'; label: string }) {
  const c = { ok: 'bg-ok', accent: 'bg-accent', danger: 'bg-danger', neutral: 'bg-dim' }[tone];
  return <span className="inline-flex items-center gap-2 text-[13px] text-soft whitespace-nowrap"><span className={cx('w-2 h-2 rounded-full shrink-0', c)} />{label}</span>;
}

function CardHead({ icon, title, desc, aside }: { icon: React.ReactNode; title: string; desc: string; aside?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3.5">
      <span className="w-10 h-10 rounded-xl bg-sunken border border-line inline-flex items-center justify-center shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <h2 className="m-0 text-[15px] font-semibold">{title}</h2>
        <div className="text-[13px] text-muted mt-0.5 leading-snug">{desc}</div>
      </div>
      {aside && <div className="shrink-0 pt-1">{aside}</div>}
    </div>
  );
}

type RemotePath = 'cloudflare' | 'tailscale' | 'manual';

function RemoteSection({ toast }: { toast: (m: string) => void }) {
  const { t } = useTranslation(['settings', 'common']);
  const { sys, setSys, error, setError, reload } = useSystem();
  const dialog = useDialog();
  const [path, setPath] = useState<RemotePath | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const r0 = sys?.remote;
  const publicReady = !!r0?.publicUrl && r0.status === 'connected';
  // The address the page leads with: the public one when it works, else the first local network one.
  const heroUrl = publicReady ? r0!.publicUrl : r0?.publicUrl && r0.status !== 'off' ? r0.publicUrl : sys?.lan.enabled ? sys.lan.urls[0] : undefined;
  const heroQr = useQr(publicReady ? r0!.publicUrl : !r0?.publicUrl || r0.status === 'off' ? (sys?.lan.enabled ? sys.lan.urls[0] : undefined) : undefined);

  useEffect(() => {
    if (sys?.remote.status !== 'starting' && sys?.remote.status !== 'verifying') return;
    const t = setInterval(() => void reload(), 2500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sys?.remote.status]);

  if (!sys) return error ? <ErrorNote>{error}</ErrorNote> : <SettingsSkeleton />;
  const run = async (name: string, fn: () => Promise<SystemResponse>, ok?: string) => {
    setBusy(name); setError(null);
    try { setSys(await fn()); if (ok) toast(ok); } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };
  const setLan = async (on: boolean) => {
    // This page came through the local network: turning it off cuts this device off, so ask first.
    if (!on && !isDesktopApp() && openedOverLan(sys)) {
      const ok = await dialog.confirm(t('remote.lan.offConfirmTitle'), <Trans t={t} i18nKey="remote.lan.offConfirmBody" values={{ url: `http://localhost:${sys.port}` }} components={[<span className="font-mono text-fg" />]} />,
        { confirmLabel: t('common:actions.turnOff'), danger: true });
      if (!ok) return;
    }
    await run('lan', () => api.post<SystemResponse>('/api/system/settings', { lan: on }), on ? t('remote.lan.toastOn') : t('remote.lan.toastOff'));
    // The server opens or closes the network listener just after it answers: read the addresses again once it has.
    setTimeout(() => void refreshSystem().catch(() => undefined), 1200);
  };
  const r = sys.remote;
  const statusTone: 'ok' | 'accent' | 'danger' | 'neutral' = r.status === 'connected' ? 'ok' : r.status === 'error' ? 'danger' : r.status === 'starting' || r.status === 'verifying' ? 'accent' : 'neutral';
  const statusLabel = t(`remote.status.${r.status}`);
  const verifyingMin = r.status === 'verifying' && r.verifyingSince ? Math.floor((Date.now() - r.verifyingSince) / 60_000) : 0;
  const remoteNote = r.status === 'verifying'
    ? (verifyingMin >= 2 ? t('remote.anywhere.verifyingSlow', { min: verifyingMin }) : t('remote.anywhere.verifying'))
    : r.message;
  const modeLabel = t(`remote.mode.${r.mode}`);
  const methods: { k: RemotePath; icon: React.ReactNode; title: string; tag: string; desc: string }[] = (['cloudflare', 'tailscale', 'manual'] as const).map((k) => ({
    k,
    icon: k === 'cloudflare' ? <Globe size={18} /> : k === 'tailscale' ? <ShieldCheck size={18} /> : <Server size={18} />,
    title: t(`remote.mode.${k}`),
    tag: t(`remote.methods.${k}.tag`),
    desc: t(`remote.methods.${k}.desc`),
  }));

  // What the top panel says.
  const pending = !!r.publicUrl && r.mode !== 'none' && (r.status === 'starting' || r.status === 'verifying');
  const scope = publicReady ? 'public' : pending ? 'pending' : sys.lan.enabled && sys.lan.urls.length ? 'lan' : 'local';
  const heroTone: 'ok' | 'accent' | 'neutral' = scope === 'public' ? 'ok' : scope === 'pending' ? 'accent' : scope === 'lan' ? 'ok' : 'neutral';
  const heroShown = scope === 'local' ? `http://localhost:${sys.port}` : heroUrl!;
  const chosen = methods.find((m) => m.k === path);

  return (
    <>
      {dialog.element}
      <div className="flex flex-col gap-4">
        {/* The address to use, big, with its QR code. */}
        <Card className="p-5 min-[900px]:p-7 flex items-center gap-8">
          <div className="flex-1 min-w-0 flex flex-col gap-3">
            <StatusDot tone={heroTone} label={t(`remote.hero.${scope}`)} />
            <div className="flex items-center gap-1 min-w-0">
              {scope === 'pending' && <Spinner size={16} />}
              <a href={heroShown} target="_blank" rel="noreferrer"
                className={cx('min-w-0 font-mono text-[20px] min-[900px]:text-[26px] leading-tight break-all no-underline hover:underline', scope === 'pending' ? 'text-muted' : 'text-fg', scope === 'pending' && 'ml-2')}>{heroShown.replace(/^https?:\/\//, '')}</a>
              <span className="ml-2 flex items-center shrink-0"><CopyButton text={heroShown} plain /><IconLink href={heroShown} label={t('remote.open')} /></span>
            </div>
            <div className="text-[13px] text-muted leading-relaxed max-w-[560px]">
              {scope === 'public' ? t('remote.hero.publicDesc', { mode: modeLabel }) : scope === 'pending' ? remoteNote : scope === 'lan' ? t('remote.hero.lanDesc') : t('remote.hero.localDesc')}
            </div>
          </div>
          {heroQr && scope !== 'pending' && scope !== 'local' && (
            <figure className="max-[899px]:hidden m-0 shrink-0 flex flex-col items-center gap-2">
              <img src={heroQr} alt={t('remote.anywhere.qrAlt')} className="w-[136px] h-[136px] rounded-xl bg-white p-1.5" />
              <figcaption className="text-[12px] text-dim">{t('remote.anywhere.scan')}</figcaption>
            </figure>
          )}
        </Card>

        <div className="grid gap-4 grid-cols-[minmax(0,1fr)] min-[1640px]:grid-cols-2 items-start">
          {/* Local network: the quickest way to open CloudCC on a phone at home. */}
          <Card className="p-5 min-w-0 flex flex-col gap-4">
            <CardHead icon={<Wifi size={18} className={sys.lan.enabled ? 'text-ok' : 'text-soft'} />} title={t('remote.lan.title')} desc={t('remote.lan.desc')}
              aside={<Switch label={t('remote.lan.switch')} checked={sys.lan.enabled} disabled={busy === 'lan'} onChange={(v) => void setLan(v)} />} />
            {sys.lan.enabled
              ? (sys.lan.urls.length
                ? <div className="flex flex-col gap-2">
                    {sys.lan.urls.slice(0, 2).map((u) => <AddressLine key={u} url={u} />)}
                    <div className="text-[12px] text-dim leading-snug mt-1">{t('remote.lan.passkeysNote')}</div>
                                      </div>
                : <div className="text-[13px] text-muted">{t('remote.lan.noAddress')}</div>)
              : <div className="text-[13px] text-muted"><Trans t={t} i18nKey="remote.lan.off" values={{ port: sys.port }} components={[<span className="font-mono text-soft" />]} /></div>}
            {/* the local network is plain http: say what that means before someone turns it on in a café */}
            <div className="text-[12.5px] text-accent leading-snug">{t('remote.lan.httpWarning')}</div>
          </Card>

          {/* Access from anywhere: the three methods, setup opens in a dialog. */}
          <Card className="p-5 min-w-0 flex flex-col gap-3">
            <CardHead icon={<Globe size={18} className={r.status === 'connected' ? 'text-ok' : 'text-soft'} />} title={t('remote.anywhere.title')}
              desc={t('remote.anywhere.desc')} aside={<StatusDot tone={statusTone} label={statusLabel} />} />
            <div className="flex flex-col -mx-2">
              {methods.map((m) => {
                const inUse = r.mode === m.k;
                return (
                  <button key={m.k} type="button" onClick={() => setPath(m.k)}
                    className={cx('w-full text-left flex items-center gap-3 px-2 py-3 rounded-xl bg-transparent border-0 text-fg hover:bg-hover', inUse && 'bg-sunken')}>
                    <span className={cx('w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0', inUse ? 'bg-ok/10 text-ok' : m.k === 'cloudflare' ? 'bg-accent-bg text-accent' : 'bg-sunken text-soft')}>{m.icon}</span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-baseline gap-2 min-w-0"><span className="font-semibold text-[14px] truncate">{m.title}</span><span className="text-[11px] text-dim truncate">{m.tag}</span></span>
                      <span className="block text-[13px] text-muted leading-snug mt-0.5">{m.desc}</span>
                    </span>
                    {inUse ? <Badge tone="ok">{t('remote.anywhere.inUse')}</Badge> : <span className="max-[899px]:hidden text-[13px] text-soft whitespace-nowrap">{t('remote.anywhere.setUp')}</span>}
                    <ChevronRight size={16} className="text-dim shrink-0" />
                  </button>
                );
              })}
            </div>
            {r.mode !== 'none' && (
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-line">
                <span className="text-[13px] text-muted min-w-0 truncate">{t('remote.anywhere.using', { mode: modeLabel })}</span>
                <Button variant="ghost" size="sm" loading={busy === 'disable'} onClick={() => run('disable', () => api.post<SystemResponse>('/api/remote/disable'), t('remote.anywhere.toastOff'))}>{t('common:actions.turnOff')}</Button>
              </div>
            )}
          </Card>
        </div>
      </div>

      <Modal open={!!chosen} onClose={() => setPath(null)} title={chosen ? chosen.title : ''} width={600}>
        {chosen?.k === 'cloudflare' && <CloudflareWizard sys={sys} onDone={(s) => { setSys(s); setPath(null); toast(t('remote.anywhere.tunnelCreated')); }} />}
        {chosen?.k === 'tailscale' && (
          <div className="flex flex-col gap-3">
            {!sys.tools.tailscale && <div className="text-[13px] text-soft"><Trans t={t} i18nKey="remote.tailscale.install" components={[<a href="https://tailscale.com/download" target="_blank" rel="noreferrer" className="text-accent" />]} /></div>}
            <div className="text-[13px] text-muted"><Trans t={t} i18nKey="remote.tailscale.runs" values={{ port: sys.port }} components={[<span className="font-mono text-soft" />]} /></div>
            <Button variant="primary" className="self-start" disabled={!sys.tools.tailscale} loading={busy === 'ts'} onClick={() => run('ts', () => api.post<SystemResponse>('/api/remote/tailscale'), t('remote.tailscale.enabled')).then(() => setPath(null))}>{t('remote.tailscale.enable')}</Button>
          </div>
        )}
        {chosen?.k === 'manual' && <ManualForm sys={sys} busy={busy === 'manual'} onSave={(url) => run('manual', () => api.post<SystemResponse>('/api/remote/manual', { publicUrl: url }), t('remote.manual.saved')).then(() => setPath(null))} />}
      </Modal>
      {error && <ErrorNote>{error}</ErrorNote>}
    </>
  );
}

function CloudflareWizard({ sys, onDone }: { sys: SystemResponse; onDone: (s: SystemResponse) => void }) {
  const { t } = useTranslation(['settings', 'common']);
  const [loginUrl, setLoginUrl] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [hostname, setHostname] = useState(sys.remote.mode === 'cloudflare' && sys.remote.publicUrl ? sys.remote.publicUrl.replace(/^https?:\/\//, '') : '');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loginUrl || loggedIn) return;
    const t = setInterval(async () => {
      try { const r = await api.get<{ done: boolean }>('/api/remote/cloudflare/login-status'); if (r.done) setLoggedIn(true); } catch { /* keep polling */ }
    }, 2500);
    return () => clearInterval(t);
  }, [loginUrl, loggedIn]);

  const installCmd = sys.os.kind === 'mac' ? 'brew install cloudflared' : sys.os.kind === 'win' ? 'winget install --id Cloudflare.cloudflared' : null;

  if (!sys.tools.cloudflared) {
    return (
      <div className="flex flex-col gap-3">
        <Notice icon={<Terminal size={16} />}>
          <Trans t={t} i18nKey="remote.cloudflare.needsTool" components={[<b className="text-fg" />]} />
          {installCmd ? <div className="font-mono text-[13px] text-fg mt-2 bg-bg border border-line rounded-lg px-3 py-2">{installCmd}</div>
            : <div className="mt-2"><a href="https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/" target="_blank" rel="noreferrer" className="text-accent inline-flex items-center gap-1">{t('remote.cloudflare.downloadLinux')} <ExternalLink size={13} /></a></div>}
        </Notice>
        <Button variant="ghost" className="self-start" onClick={() => window.location.reload()}><RefreshCw size={14} />{t('remote.cloudflare.installed')}</Button>
      </div>
    );
  }

  const login = async () => {
    setBusy('login'); setError(null);
    try {
      const r = await api.post<{ loginUrl: string }>('/api/remote/cloudflare/login');
      setLoginUrl(r.loginUrl);
      window.open(r.loginUrl, '_blank', 'noopener');
    } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };
  const setup = async () => {
    setBusy('setup'); setError(null);
    try { onDone(await api.post<SystemResponse>('/api/remote/cloudflare/setup', { hostname: hostname.trim() })); } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="text-[13px] text-muted leading-relaxed">{t('remote.cloudflare.dnsNote')}</div>
      <ol className="list-none m-0 p-0 flex flex-col gap-3">
        <Step n={1} done={loggedIn} title={t('remote.cloudflare.step1')}>
          {!loggedIn && (
            <div className="flex flex-wrap gap-2 items-center mt-2">
              <Button variant="primary" loading={busy === 'login'} onClick={login}>{loginUrl ? t('remote.cloudflare.openLoginAgain') : t('remote.cloudflare.signIn')}</Button>
              {loginUrl && <span className="flex items-center gap-2 text-[13px] text-muted"><Spinner size={14} />{t('remote.cloudflare.waiting')}</span>}
            </div>
          )}
          {loginUrl && !loggedIn && <div className="text-[12px] text-dim mt-2 break-all"><Trans t={t} i18nKey="remote.cloudflare.tabNotOpen" components={[<a href={loginUrl} target="_blank" rel="noreferrer" className="text-accent" />]} /></div>}
        </Step>
        <Step n={2} done={sys.remote.mode === 'cloudflare' && sys.remote.status === 'connected'} title={t('remote.cloudflare.step2')}>
          <form className="flex flex-wrap gap-2 mt-2" onSubmit={(e) => { e.preventDefault(); void setup(); }}>
            <input value={hostname} onChange={(e) => setHostname(e.target.value)} placeholder="claude.yourdomain.com" aria-label={t('remote.cloudflare.hostname')} disabled={!loggedIn && sys.remote.mode !== 'cloudflare'}
              className="flex-[1_1_240px] bg-bg border border-line2 rounded-[10px] px-3.5 min-h-11 text-fg font-mono text-[14px] outline-none focus:border-accent" />
            <Button type="submit" variant="primary" loading={busy === 'setup'} disabled={!hostname.includes('.') || (!loggedIn && sys.remote.mode !== 'cloudflare')}>{t('remote.cloudflare.createTunnel')}</Button>
          </form>
          <div className="text-[12px] text-dim mt-2">{t('remote.cloudflare.createsTunnel')}</div>
          <div className="text-[12px] text-accent mt-1">{t('remote.cloudflare.overwriteWarning')}</div>
        </Step>
      </ol>
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}

function Step({ n, done, title, children }: { n: number; done: boolean; title: string; children?: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className={cx('w-[26px] h-[26px] rounded-full border inline-flex items-center justify-center font-mono text-[12px] shrink-0', done ? 'border-ok text-ok' : 'border-line3 text-soft')}>{done ? <Check size={13} /> : n}</span>
      <div className="flex-1 min-w-0 pt-0.5"><div className="text-[14px] text-fg">{title}</div>{children}</div>
    </li>
  );
}

function ManualForm({ sys, busy, onSave }: { sys: SystemResponse; busy: boolean; onSave: (url: string) => void }) {
  const { t } = useTranslation(['settings', 'common']);
  const [url, setUrl] = useState(sys.remote.mode === 'manual' ? sys.remote.publicUrl ?? '' : '');
  return (
    <div className="flex flex-col gap-3.5">
      <div className="text-[14px] text-soft"><Trans t={t} i18nKey={sys.lan.enabled ? 'remote.manual.listensLan' : 'remote.manual.listens'} values={{ port: sys.port }} components={[<span className="font-mono text-fg" />]} /></div>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); onSave(url.trim()); }}>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://claude.example.com" aria-label={t('remote.manual.urlLabel')}
          className="flex-[1_1_240px] bg-bg border border-line2 rounded-[10px] px-3.5 min-h-11 text-fg font-mono text-[14px] outline-none focus:border-accent" />
        <Button type="submit" variant="primary" loading={busy} disabled={!/^https?:\/\/.+/.test(url.trim())}>{t('common:actions.save')}</Button>
      </form>
      <div className="text-[13px] text-muted flex flex-col gap-2">
        <div><Trans t={t} i18nKey="remote.manual.vps" values={{ port: sys.port }} components={[<b className="text-soft" />]} /></div>
        <div className="font-mono text-[12px] bg-bg border border-line rounded-lg px-3 py-2 text-soft whitespace-pre-wrap">{`claude.example.com {\n  reverse_proxy <this-computer>:${sys.port}\n}`}</div>
        <div><Trans t={t} i18nKey="remote.manual.portForwarding" components={[<b className="text-soft" />]} /></div>
      </div>
    </div>
  );
}

// ---------------- Security ----------------

function SecuritySection({ toast }: { toast: (m: string) => void }) {
  const { t } = useTranslation(['settings', 'common']);
  const { status } = useApp();
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [pwOpen, setPwOpen] = useState(false);
  const [totpOn, setTotpOn] = useState(!!status.user?.totpEnabled);
  const [totp, setTotp] = useState<TotpStartResponse | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const dialog = useDialog();
  const loadDevices = () => api.get<Device[]>('/api/auth/devices').then(setDevices).catch((e) => setError(errMsg(e)));
  useEffect(() => { void loadDevices(); }, []);

  return (
    <>
      {dialog.element}
      <Card className="p-5 flex flex-wrap gap-3 items-center">
        <KeyRound size={20} className="text-soft" />
        <div className="flex-[1_1_220px]"><div className="font-semibold">{t('security.password')}</div><div className="text-[13px] text-muted">{t('security.signedInAs', { username: status.user?.username })}</div></div>
        <Button variant="ghost" onClick={() => setPwOpen(true)}>{t('security.changePassword')}</Button>
      </Card>

      <Card className="p-4 min-[900px]:p-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap gap-2.5 items-center">
          <Smartphone size={20} className="text-soft" />
          <div className="flex-[1_1_220px] font-semibold">{t('security.twoFactor.title')}</div>
          {totpOn ? <Badge tone="ok">{t('security.twoFactor.on')}</Badge> : <Badge tone="accent">{t('security.twoFactor.off')}</Badge>}
        </div>
        {!totpOn && !totp && (
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={async () => { try { setTotp(await api.post<TotpStartResponse>('/api/auth/totp/start')); } catch (e) { setError(errMsg(e)); } }}><Smartphone size={15} />{t('security.twoFactor.authenticatorApp')}</Button>
          </div>
        )}
        {totp && !codes && (
          <div className="flex flex-wrap gap-5 items-center">
            <img src={totp.qrDataUrl} alt={t('security.twoFactor.qrAlt')} className="w-[140px] h-[140px] rounded-lg bg-white p-1.5" />
            <form className="flex-1 min-w-[220px] flex flex-col gap-2.5" onSubmit={async (e) => {
              e.preventDefault();
              try { const r = await api.post<TotpVerifyResponse>('/api/auth/totp/verify', { code: code.replace(/\s/g, '') }); setCodes(r.recoveryCodes); setTotpOn(true); setTotp(null); toast(t('security.twoFactor.turnedOn')); } catch (er) { setError(errMsg(er)); }
            }}>
              <div className="text-[14px] text-soft">{t('security.twoFactor.scan')}</div>
              <div className="text-[12px] text-dim break-all"><Trans t={t} i18nKey="security.twoFactor.key" values={{ secret: totp.secret }} components={[<span className="font-mono" />]} /></div>
              <div className="flex gap-2"><input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" aria-label={t('security.twoFactor.codeLabel')} className="bg-bg border border-line2 rounded-lg px-3 min-h-11 w-[150px] text-fg font-mono tracking-[.2em] outline-none focus:border-accent" /><Button type="submit" variant="primary">{t('security.twoFactor.verify')}</Button></div>
            </form>
          </div>
        )}
        {codes && <Notice tone="ok">{t('security.twoFactor.saveCodes')} <div className="grid grid-cols-2 gap-1.5 mt-2 font-mono text-[13px] text-fg">{codes.map((c) => <span key={c}>{c}</span>)}</div></Notice>}
        {totpOn && !codes && (
          <Button variant="danger" className="self-start" onClick={async () => {
            const pw = await dialog.prompt(t('security.twoFactor.turnOffTitle'), '', { confirmLabel: t('common:actions.turnOff'), placeholder: t('security.twoFactor.yourPassword'), body: t('security.twoFactor.confirmWithPassword') });
            if (!pw) return;
            // the second factor too: a stolen password alone must not be enough to switch it off
            const code = await dialog.prompt(t('security.twoFactor.codeTitle'), '', { confirmLabel: t('common:actions.turnOff'), placeholder: '123456', body: t('security.twoFactor.codeBody') });
            if (!code) return;
            try { await api.post('/api/auth/totp/disable', { password: pw, code }); setTotpOn(false); toast(t('security.twoFactor.turnedOff')); } catch (e) { setError(errMsg(e)); }
          }}>{t('security.twoFactor.turnOff')}</Button>
        )}
      </Card>

      <Card className="p-4 min-[900px]:p-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap gap-2.5 items-center">
          <Fingerprint size={20} className="text-soft" />
          <div className="flex-[1_1_220px]">
            <div className="font-semibold">{t('security.passkeys.title')}</div>
            <div className="text-[13px] text-muted">{t('security.passkeys.desc')}</div>
          </div>
        </div>
        <Passkeys
          onRename={(p) => dialog.prompt(t('security.passkeys.renameTitle'), p.name, { confirmLabel: t('common:actions.rename') })}
          onConfirmDelete={(p) => dialog.confirm(t('security.passkeys.removeTitle'), <Trans t={t} i18nKey="security.passkeys.removeBody" values={{ name: p.name, address: p.rpID }} components={[<b />]} />, { confirmLabel: t('common:actions.remove'), danger: true })} />
      </Card>

      <Card className="p-5 flex flex-col gap-3">
        <div className="font-semibold">{t('security.devices.title')}</div>
        {!devices && <Spinner />}
        {devices?.map((d) => (
          <div key={d.id} className="flex items-center gap-3 text-[14px] text-soft flex-wrap">
            {/iphone|android|mobile/i.test(d.label) ? <Smartphone size={16} /> : <Laptop size={16} />}
            <span className="flex-[1_1_180px] min-w-0 truncate">{d.label}{d.current ? t('security.devices.thisDevice') : ''}</span>
            <span className="text-muted text-[13px]">{timeAgo(d.lastSeen)}</span>
            {!d.current && <button type="button" className="bg-transparent border-0 text-accent text-[13px] inline-flex items-center gap-1 min-h-9" onClick={async () => { await api.del(`/api/auth/devices/${d.id}`); void loadDevices(); toast(t('security.devices.signedOut')); }}><LogOut size={14} />{t('security.devices.signOut')}</button>}
          </div>
        ))}
      </Card>
      <SecurityActivity />
      {error && <ErrorNote>{error}</ErrorNote>}
      <ChangePassword open={pwOpen} onClose={() => setPwOpen(false)} onDone={() => { setPwOpen(false); toast(t('security.passwordChanged')); }} />
    </>
  );
}

function ChangePassword({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation(['settings', 'common']);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = next.length >= 10 && /\p{L}/u.test(next) && /\p{N}/u.test(next) && /[^\p{L}\p{N}]/u.test(next) && next === confirm && !!current;
  return (
    <Modal open={open} onClose={onClose} title={t('security.changePassword')} footer={<>
      <Button variant="ghost" onClick={onClose}>{t('common:actions.cancel')}</Button>
      <Button variant="primary" disabled={!ok} loading={busy} onClick={async () => {
        setBusy(true); setError(null);
        try { await api.post('/api/auth/password', { current, next }); setCurrent(''); setNext(''); setConfirm(''); onDone(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
      }}>{t('security.changePassword')}</Button></>}>
      <div className="flex flex-col gap-3">
        <TextInput label={t('security.changeDialog.current')} type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
        <TextInput label={t('security.changeDialog.new')} type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" hint={t('security.changeDialog.newHint')} />
        <TextInput label={t('security.changeDialog.confirm')} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </Modal>
  );
}

// ---------------- Profiles ----------------

function ProfilesSection({ toast }: { toast: (m: string) => void }) {
  const { t } = useTranslation(['settings', 'common']);
  const { refreshOverview } = useApp();
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dialog = useDialog();
  const load = () => api.get<Profile[]>('/api/profiles').then(setProfiles).catch((e) => setError(errMsg(e)));
  useEffect(() => { void load(); }, []);
  const update = async (p: Profile, patch: Partial<Omit<Profile, 'chrome'>> & { chrome?: boolean | null }) => {
    try { await api.put(`/api/profiles/${encodeURIComponent(p.id)}`, patch); await load(); void refreshOverview(); } catch (e) { setError(errMsg(e)); }
  };
  const enabled = profiles?.filter((p) => p.enabled).length ?? 0;
  return (
    <>
      {dialog.element}
      <Card className="p-5 flex flex-col gap-3">
        <div className="flex flex-wrap gap-2 items-center"><Users size={20} className="text-soft" /><div className="flex-1 font-semibold">{t('profiles.title')}</div>
          <Button variant="ghost" size="sm" onClick={async () => { try { await api.post('/api/profiles/rescan'); await load(); toast(t('profiles.rescanned')); } catch (e) { setError(errMsg(e)); } }}><RefreshCw size={14} />{t('profiles.scanAgain')}</Button>
          <Button variant="ghost" size="sm" onClick={async () => {
            const dir = await dialog.prompt(t('profiles.addFolderTitle'), '', { confirmLabel: t('common:actions.add'), placeholder: t('profiles.addFolderPlaceholder') });
            if (!dir) return;
            try { await api.post('/api/profiles', { dir }); await load(); void refreshOverview(); toast(t('profiles.added')); } catch (e) { setError(errMsg(e)); }
          }}><FolderPlus size={14} />{t('profiles.addFolder')}</Button></div>
        <div className="text-[13px] text-muted"><Trans t={t} i18nKey="profiles.explain" components={[<span className="font-mono" />]} /> {enabled <= 1 ? t('profiles.singleHidden') : ''}</div>
        {!profiles && <Spinner />}
        {profiles?.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
            <span title={p.enabled && enabled <= 1 ? t('profiles.keepOne') : undefined}><Switch label={t('profiles.show', { name: p.label })} checked={p.enabled} disabled={p.enabled && enabled <= 1} onChange={(v) => void update(p, { enabled: v })} /></span>
            <div className="flex-[1_1_220px] min-w-0">
              <div className="font-medium flex items-center gap-2">{p.label}{p.isDefault && <Badge tone="accent">{t('profiles.default')}</Badge>}</div>
              <div className="text-[13px] text-muted truncate"><span className="font-mono">{p.displayDir}</span> · {t('profiles.projects', { count: p.projectCount })} · {t('profiles.chats', { count: p.chatCount })}</div>
            </div>
            <Button variant="ghost" size="sm" onClick={async () => { const l = await dialog.prompt(t('profiles.renameTitle'), p.label); if (l) void update(p, { label: l }); }}>{t('common:actions.rename')}</Button>
            {!p.isDefault && <Button variant="ghost" size="sm" disabled={!p.enabled} onClick={() => void update(p, { isDefault: true })}>{t('profiles.makeDefault')}</Button>}
            {p.enabled && p.chrome && (
              <div className="basis-full flex flex-wrap items-center gap-3 pl-1 text-[13px] text-muted">
                <Switch label={t('profiles.chrome.switch', { name: p.label })} checked={p.chrome.on}
                  onChange={(v) => void update(p, { chrome: v })} />
                <span className="flex-1 min-w-[200px]">
                  <span className="text-fg">{t('profiles.chrome.name')}</span>{t('profiles.chrome.inNewChats')}{' '}
                  {p.chrome.source === 'claude'
                    ? (p.chrome.installed ? t('profiles.chrome.followsClaude') : t('profiles.chrome.followsClaudeMissing'))
                    : t('profiles.chrome.setHere')}
                </span>
                {p.chrome.source === 'cloudcc' && (
                  <Button variant="ghost" size="sm" onClick={() => void update(p, { chrome: null })}>{t('profiles.chrome.useClaudeSetting')}</Button>
                )}
              </div>
            )}
            {p.enabled && (
              <div className="basis-full flex flex-wrap items-center gap-3 pl-1 text-[13px] text-muted">
                <Switch label={t('profiles.artifacts.switch', { name: p.label })} checked={p.artifacts !== false}
                  onChange={(v) => void update(p, { artifacts: v })} />
                <span className="flex-1 min-w-[200px]">
                  <Trans t={t} i18nKey="profiles.artifacts.desc" components={[<span className="text-fg" />]} />
                </span>
              </div>
            )}
          </div>
        ))}
      </Card>
      {error && <ErrorNote>{error}</ErrorNote>}
    </>
  );
}

// ---------------- Git ----------------

function GitSection() {
  const { t } = useTranslation(['settings', 'common']);
  const [acc, setAcc] = useState<GitAccountResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api.get<GitAccountResponse>('/api/git/account').then(setAcc).catch((e) => setError(errMsg(e))); }, []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!acc) return <SettingsSkeleton />;
  const Row = ({ icon, name, cli, user, cmd }: { icon: React.ReactNode; name: string; cli: boolean; user?: string; cmd: string }) => (
    <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
      {icon}<div className="flex-[1_1_220px]"><div className="font-medium">{name}</div>
        <div className="text-[13px] text-muted">{user ? t('git.signedInAs', { user }) : cli ? t('git.cliNotSignedIn', { command: cmd }) : t('git.cliMissing')}</div></div>
      {user ? <Badge tone="ok"><Check size={12} />{t('git.connected')}</Badge> : <Badge>{cli ? t('git.notSignedIn') : t('git.notFound')}</Badge>}
    </div>
  );
  return (
    <>
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex gap-2.5 items-center"><GitBranch size={20} className="text-soft" /><div className="font-semibold">{t('git.title')}</div></div>
      <div className="text-[13px] text-muted"><Trans t={t} i18nKey="git.identity" values={{ identity: `${acc.gitUser.name ?? t('git.notSet')}${acc.gitUser.email ? ` <${acc.gitUser.email}>` : ''}` }} components={[<span className="font-mono text-soft" />]} /></div>
      <Row icon={<GitBranch size={18} />} name="GitHub" cli={acc.github.cliInstalled} user={acc.github.user} cmd="gh auth login" />
      <Row icon={<GitPullRequest size={18} />} name="GitLab" cli={acc.gitlab.cliInstalled} user={acc.gitlab.user} cmd="glab auth login" />
      <Notice icon={<Terminal size={16} />}><Trans t={t} i18nKey="git.credentialsNote" components={[<span className="font-mono text-fg" />]} /></Notice>
    </Card>
    <ProjectsFolderCard />
    </>
  );
}

// ---------------- Service ----------------

function ServiceSection({ toast }: { toast: (m: string) => void }) {
  const { t } = useTranslation(['settings', 'common']);
  const { sys, setSys, error, setError } = useSystem();
  const [busy, setBusy] = useState<string | null>(null);
  if (!sys) return error ? <ErrorNote>{error}</ErrorNote> : <SettingsSkeleton />;
  const act = async (name: string, body: object, ok: string, url = '/api/system/service') => {
    setBusy(name); setError(null);
    try { setSys(await api.post<SystemResponse>(url, body)); toast(ok); } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };
  const h = Math.floor(sys.uptimeSec / 3600), m = Math.floor((sys.uptimeSec % 3600) / 60);
  return (
    <>
      <Card className="p-4 min-[900px]:p-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap gap-2.5 items-center">
          <Power size={20} className={sys.service.installed ? 'text-ok' : 'text-soft'} />
          <div className="flex-[1_1_220px]"><div className="font-semibold">{sys.service.installed ? t('service.installed') : t('service.notInstalled')}</div>
            <div className="text-[13px] text-muted">{t('service.details', { os: sys.os.name, manager: sys.service.manager, port: sys.port, version: sys.version, hours: h, minutes: m })}</div></div>
        </div>
        <div className="font-mono text-[12px] text-dim break-all">{sys.service.location}</div>
        <div className="flex flex-wrap gap-2">
          {sys.service.installed
            ? <Button variant="ghost" loading={busy === 'un'} onClick={() => act('un', { action: 'uninstall' }, t('service.removed'))}>{t('service.uninstall')}</Button>
            : <Button variant="primary" loading={busy === 'in'} onClick={() => act('in', { action: 'install' }, t('service.installedToast'))}>{t('service.install')}</Button>}
        </div>
      </Card>
      <Card className="p-5 flex flex-wrap gap-3 items-center">
        <div className="flex-[1_1_220px]"><div className="font-semibold">{t('service.keepAwakeTitle')}</div>
          <div className="text-[13px] text-muted">{t('service.keepAwakeDesc', { tool: sys.os.kind === 'mac' ? 'caffeinate' : sys.os.kind === 'win' ? 'SetThreadExecutionState' : 'systemd-inhibit' })}</div></div>
        <Switch label={t('service.keepAwake')} checked={sys.keepAwake} disabled={busy === 'awake'} onChange={(v) => act('awake', { keepAwake: v }, v ? t('service.keepAwakeOn') : t('service.keepAwakeOff'), '/api/system/settings')} />
      </Card>
      {error && <ErrorNote>{error}</ErrorNote>}
    </>
  );
}

// ---------------- Appearance ----------------

function Choice<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 bg-bg border border-line rounded-xl p-[3px] self-start max-w-full">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cx('px-3.5 min-h-9 rounded-[9px] text-[13px] border-0', value === o.value ? 'bg-line2 text-fg' : 'bg-transparent text-muted hover:text-fg')}>{o.label}</button>
      ))}
    </div>
  );
}

/** Language: a native select, so phones show their own picker. Names stay in their own language. */
function LanguagePicker({ value, onChange, label, auto }: { value: string; onChange: (code: string) => void; label: string; auto: string }) {
  const detected = LANGUAGES.find((l) => l.code === detectLanguage())?.name;
  return (
    <div className="relative self-start w-full max-w-[340px]">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
        className="w-full appearance-none bg-bg border border-line2 rounded-[10px] pl-3.5 pr-10 min-h-11 text-fg text-[14px] outline-none focus:border-accent cursor-pointer">
        <option value="auto">{detected ? `${auto} · ${detected}` : auto}</option>
        {LANGUAGES.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>)}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
    </div>
  );
}

function SettingRow({ title, desc, children, className }: { title: string; desc?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cx('flex flex-col gap-3 border-t border-line pt-4 first:border-t-0 first:pt-0', className)}>
      <div><div className="font-semibold">{title}</div>{desc && <div className="text-[13px] text-muted mt-0.5">{desc}</div>}</div>
      {children}
    </div>
  );
}

function AppearanceSection({ toast }: { toast: (m: string) => void }) {
  const { t } = useTranslation(['settings', 'common']);
  const [a, setA] = useState<Appearance>(getAppearance());
  const [lang, setLang] = useState(getLanguagePref);
  const set = (p: Partial<Appearance>) => setA(setAppearance(p));
  const pickLanguage = (code: string) => { setLang(code); void setLanguage(code as 'auto' | LanguageCode); };
  const [dict, setDict] = useState<DictationEngine>(getDictationEngine);
  const pickDictation = (e: DictationEngine) => { setDict(e); setDictationEngine(e); };
  const noMic = !micCaptureSupported() && !browserDictationSupported();
  return (
    <Card className="p-4 min-[900px]:p-5 flex flex-col gap-5">
      <SettingRow title={t('appearance.language')} desc={t('appearance.languageDesc')}>
        <LanguagePicker value={lang} onChange={pickLanguage} label={t('appearance.language')} auto={t('appearance.languageAuto')} />
      </SettingRow>

      <SettingRow title={t('appearance.dictation')} desc={t('appearance.dictationDesc')}>
        <Choice label={t('appearance.dictation')} value={dict} onChange={pickDictation}
          options={(['claude', 'browser'] as const).map((value) => ({ value, label: t(`appearance.dictationEngines.${value}`) }))} />
        <p className="text-[12.5px] text-muted m-0 max-w-[640px]">{noMic ? t('appearance.dictationInsecure') : t(dict === 'claude' ? 'appearance.dictationClaudeNote' : 'appearance.dictationBrowserNote')}</p>
      </SettingRow>

      <SettingRow title={t('appearance.theme')} desc={t('appearance.themeDesc')}>
        <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
          {(Object.keys(BASES) as BaseTheme[]).map((k) => {
            const pal = BASES[k].palette;
            return (
              <button key={k} type="button" aria-pressed={a.base === k} onClick={() => set({ base: k })}
                className={cx('rounded-xl border p-2 flex flex-col gap-2 text-left bg-transparent', a.base === k ? 'border-accent' : 'border-line hover:border-line3')}>
                <span className="h-[64px] rounded-lg border flex overflow-hidden" style={{ background: pal.bg, borderColor: pal.line }}>
                  <span className="w-[30%] h-full border-r" style={{ background: pal.panel, borderColor: pal.line }} />
                  <span className="flex-1 p-2 flex flex-col gap-1.5">
                    <span className="h-2 w-3/4 rounded" style={{ background: pal.raised }} />
                    <span className="h-5 rounded border" style={{ background: pal.surface, borderColor: pal.line2 }} />
                    <span className="h-1.5 w-1/3 rounded" style={{ background: ACCENTS[a.accent].color }} />
                  </span>
                </span>
                <span className="flex items-center justify-between text-[13px] px-0.5"><span className={a.base === k ? 'text-fg' : 'text-soft'}>{t(`appearance.themes.${k}`)}</span>{a.base === k && <Check size={14} className="text-accent" />}</span>
              </button>
            );
          })}
        </div>
      </SettingRow>

      <SettingRow title={t('appearance.accent')} desc={t('appearance.accentDesc')}>
        <div className="flex flex-wrap gap-2.5">
          {(Object.keys(ACCENTS) as AccentName[]).map((k) => (
            <button key={k} type="button" aria-label={t(`appearance.accents.${k}`)} aria-pressed={a.accent === k} title={t(`appearance.accents.${k}`)} onClick={() => set({ accent: k })}
              className={cx('w-9 h-9 rounded-full border-2 inline-flex items-center justify-center', a.accent === k ? 'border-fg' : 'border-transparent hover:border-line3')}
              style={{ background: ACCENTS[k].color }}>
              {a.accent === k && <Check size={16} className="text-black/70" />}
            </button>
          ))}
        </div>
      </SettingRow>

      <SettingRow className="max-[899px]:hidden" title={t('appearance.scale')} desc={t('appearance.scaleDesc')}>
        <Choice label={t('appearance.scale')} value={a.scale} options={SCALES.map((x) => ({ value: x.value, label: t(`appearance.scales.${x.name}`) }))} onChange={(v) => set({ scale: v })} />
      </SettingRow>

      <SettingRow className="max-[899px]:hidden" title={t('appearance.chatWidth')} desc={t('appearance.chatWidthDesc')}>
        <Choice label={t('appearance.chatWidth')} value={a.chatWidth} onChange={(v) => set({ chatWidth: v })}
          options={(['comfortable', 'wide', 'full'] as const).map((value) => ({ value, label: t(`appearance.widths.${value}`) }))} />
      </SettingRow>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <Button variant="ghost" size="sm" onClick={() => { setA(setAppearance(DEFAULT_APPEARANCE)); toast(t('appearance.resetDone')); }}>{t('appearance.reset')}</Button>
        <span className="text-[12px] text-dim">{t('appearance.savedNote')}</span>
      </div>
    </Card>
  );
}

/** Recent sign-ins and security changes (security-log.ts on the server), so a sign-in that was not you stands out. */
function SecurityActivity() {
  const { t } = useTranslation(['settings', 'common']);
  const [events, setEvents] = useState<SecurityEvent[] | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => { void api.get<SecurityEvent[]>('/api/auth/events').then(setEvents).catch(() => setEvents([])); }, []);
  const shown = events ? (all ? events : events.slice(0, 6)) : [];
  const bad = (k: SecurityEvent['kind']) => k === 'loginFailed' || k === 'locked';
  return (
    <Card className="p-5 flex flex-col gap-3">
      <div>
        <div className="font-semibold">{t('security.activity.title')}</div>
        <div className="text-[13px] text-muted">{t('security.activity.desc')}</div>
      </div>
      {!events && <Spinner />}
      {events && !events.length && <div className="text-[14px] text-muted">{t('security.activity.empty')}</div>}
      {shown.map((e, i) => (
        <div key={i} className="flex items-baseline gap-3 text-[14px] flex-wrap">
          <span className={cx('flex-[1_1_200px] min-w-0', bad(e.kind) ? 'text-danger' : 'text-soft')}>
            {t(`security.activity.kind.${e.kind}`)}
            {e.detail && <span className="text-muted"> · {e.detail}</span>}
          </span>
          <span className="text-muted text-[12.5px] font-mono">{[e.device, e.ip].filter(Boolean).join(' · ')}</span>
          <span className="text-dim text-[12.5px]">{timeAgo(e.at)}</span>
        </div>
      ))}
      {events && events.length > 6 && (
        <button type="button" className="self-start bg-transparent border-0 text-accent text-[13px] min-h-9" onClick={() => setAll((v) => !v)}>
          {all ? t('security.activity.less') : t('security.activity.more', { count: events.length })}
        </button>
      )}
    </Card>
  );
}
