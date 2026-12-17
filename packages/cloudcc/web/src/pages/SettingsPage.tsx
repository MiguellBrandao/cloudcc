import { Passkeys } from '../components/Passkeys';
import { useIsMobile } from '../lib/useMedia';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft, Check, ChevronRight, Puzzle, Copy, ExternalLink, Gauge, Fingerprint, FolderPlus, GitBranch, GitPullRequest, Globe, KeyRound, Laptop, LogOut, Monitor, Power, RefreshCw, Server,
  Settings, ShieldCheck, Smartphone, Terminal, Users, Wifi,
} from 'lucide-react';
import type {
  Device, GitAccountResponse, Profile, SystemResponse, TotpStartResponse, TotpVerifyResponse,
} from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { useApp } from '../lib/appContext';
import {
  ACCENTS, BASES, DEFAULT_APPEARANCE, SCALES, getAppearance, setAppearance, type AccentName, type Appearance, type BaseTheme,
} from '../lib/prefs';
import { timeAgo, plural } from '../lib/format';
import { Badge, Button, Card, cx, ErrorNote, Loading, Modal, Notice, Spinner, Switch, TextInput, Toast, useDialog } from '../components/ui';

const SECTIONS = [
  { k: 'remote', label: 'Remote access', icon: <Globe size={16} /> },
  { k: 'security', label: 'Security', icon: <ShieldCheck size={16} /> },
  { k: 'profiles', label: 'Claude profiles', icon: <Users size={16} /> },
  { k: 'git', label: 'Git accounts', icon: <GitBranch size={16} /> },
  { k: 'service', label: 'Always on', icon: <Server size={16} /> },
  { k: 'appearance', label: 'Appearance', icon: <Monitor size={16} /> },
] as const;

const DESCRIPTIONS: Record<string, string> = {
  remote: 'Local network and access from anywhere',
  security: 'Password, passkeys, two-factor, devices',
  profiles: 'Which Claude accounts to show',
  git: 'GitHub and GitLab sign-in',
  service: 'Start at login, keep awake',
  appearance: 'Theme and accent color',
};

export function SettingsPage() {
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
            <span className="flex-1 min-w-0"><span className="block text-[15.5px] font-medium">{s.label}</span><span className="block text-[13px] text-muted truncate">{DESCRIPTIONS[s.k]}</span></span>
            <ChevronRight size={18} className="text-dim shrink-0" />
          </Link>
        ))}
        <Link to="/usage" className="no-underline text-fg flex items-center gap-3.5 bg-surface border border-line rounded-2xl px-4 py-3.5 mt-2">
          <span className="w-9 h-9 rounded-xl bg-chip inline-flex items-center justify-center text-soft shrink-0"><Gauge size={16} /></span>
          <span className="flex-1 min-w-0"><span className="block text-[15.5px] font-medium">Usage</span><span className="block text-[13px] text-muted truncate">Plan limits for each Claude account</span></span>
          <ChevronRight size={18} className="text-dim shrink-0" />
        </Link>
        <Link to="/plugins" className="no-underline text-fg flex items-center gap-3.5 bg-surface border border-line rounded-2xl px-4 py-3.5">
          <span className="w-9 h-9 rounded-xl bg-chip inline-flex items-center justify-center text-soft shrink-0"><Puzzle size={16} /></span>
          <span className="flex-1 min-w-0"><span className="block text-[15.5px] font-medium">Plugins</span><span className="block text-[13px] text-muted truncate">Plugins, skills and connectors for Claude</span></span>
          <ChevronRight size={18} className="text-dim shrink-0" />
        </Link>
      </main>
    );
  }

  return (
    <main className="px-4 pt-1 pb-24 min-[900px]:px-8 min-[1400px]:px-10 min-[900px]:py-8 flex flex-col gap-4 min-[900px]:gap-6 w-full box-border">
      <Toast message={toast} onDone={() => setToast(null)} />
      <h1 className="max-[899px]:hidden m-0 flex items-center gap-3 font-display text-[clamp(24px,2.4vw,32px)] tracking-tight"><Settings size={26} className="text-muted" />Settings</h1>
      {mobile && (
        <Link to="/settings" className="no-underline text-fg inline-flex items-center gap-2 self-start -ml-1 min-h-10 text-[17px] font-semibold">
          <ArrowLeft size={20} />{current.label}
        </Link>
      )}
      <div className="flex flex-col min-[900px]:flex-row gap-5 min-[900px]:gap-8">
        {!mobile && (
          <nav aria-label="Settings sections" className="flex flex-col gap-0.5 w-[230px] shrink-0">
            {SECTIONS.map((s) => (
              <Link key={s.k} to={`/settings/${s.k}`} aria-current={current.k === s.k ? 'page' : undefined}
                className={cx('no-underline flex items-center gap-2.5 px-3 min-h-10 rounded-lg text-[14px] whitespace-nowrap min-w-0', current.k === s.k ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')}>
                <span className="shrink-0 inline-flex">{s.icon}</span><span className="truncate">{s.label}</span>
              </Link>
            ))}
          </nav>
        )}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {current.k === 'remote' && <RemoteSection toast={setToast} />}
          {current.k === 'security' && <SecuritySection toast={setToast} />}
          {current.k === 'profiles' && <ProfilesSection toast={setToast} />}
          {current.k === 'git' && <GitSection />}
          {current.k === 'service' && <ServiceSection toast={setToast} />}
          {current.k === 'appearance' && <AppearanceSection toast={setToast} />}
        </div>
      </div>
    </main>
  );
}

function useSystem() {
  const [sys, setSys] = useState<SystemResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = async () => { try { setSys(await api.get<SystemResponse>('/api/system')); } catch (e) { setError(errMsg(e)); } };
  useEffect(() => { void reload(); }, []);
  return { sys, setSys, error, setError, reload };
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

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={`${label} ${text}`} title={label}
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch {
          const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
        }
        setDone(true); setTimeout(() => setDone(false), 1400);
      }}
      className="shrink-0 w-9 h-9 rounded-lg border border-line bg-transparent text-soft hover:text-fg inline-flex items-center justify-center">
      {done ? <Check size={15} className="text-ok" /> : <Copy size={15} />}
    </button>
  );
}

function UrlRow({ url }: { url: string }) {
  return (
    <div className="flex items-center gap-2 min-w-0 bg-bg border border-line rounded-[10px] pl-3 pr-1 py-1">
      <a href={url} target="_blank" rel="noreferrer" className="flex-1 min-w-0 truncate font-mono text-[13px] text-fg no-underline hover:underline">{url}</a>
      <CopyButton text={url} />
    </div>
  );
}

type RemotePath = 'cloudflare' | 'tailscale' | 'manual';

function RemoteSection({ toast }: { toast: (m: string) => void }) {
  const { sys, setSys, error, setError, reload } = useSystem();
  const [path, setPath] = useState<RemotePath | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const lanQr = useQr(sys?.lan.enabled ? sys.lan.urls[0] : undefined);
  const pubQr = useQr(sys?.remote.status === 'connected' ? sys.remote.publicUrl : undefined);

  useEffect(() => {
    if (sys?.remote.status !== 'starting') return;
    const t = setInterval(() => void reload(), 2500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sys?.remote.status]);

  if (!sys) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />;
  const run = async (name: string, fn: () => Promise<SystemResponse>, ok?: string) => {
    setBusy(name); setError(null);
    try { setSys(await fn()); if (ok) toast(ok); } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };
  const r = sys.remote;
  const statusTone = r.status === 'connected' ? 'ok' : r.status === 'error' ? 'danger' : r.status === 'starting' ? 'accent' : 'neutral';
  const statusLabel = r.status === 'off' ? 'Off' : r.status === 'starting' ? 'Starting…' : r.status === 'connected' ? 'Connected' : 'Error';
  const modeLabel = { none: 'Not set up', cloudflare: 'Cloudflare Tunnel', tailscale: 'Tailscale', manual: 'Your own setup' }[r.mode];
  const methods: { k: RemotePath; icon: React.ReactNode; title: string; tag: string; desc: string }[] = [
    { k: 'cloudflare', icon: <Globe size={19} />, title: 'Cloudflare Tunnel', tag: 'Guided · recommended', desc: 'Your own domain with automatic HTTPS. No open ports on your router.' },
    { k: 'tailscale', icon: <ShieldCheck size={19} />, title: 'Tailscale', tag: 'Private', desc: 'Only your own devices, over a private network. No domain needed.' },
    { k: 'manual', icon: <Server size={19} />, title: 'Your own setup', tag: 'Advanced', desc: 'Reverse proxy, VPS or port forwarding. CloudCC only needs the public address.' },
  ];

  return (
    <>
      <div className="grid gap-4 min-[1300px]:grid-cols-2 items-start">
        {/* Local network first: it is the quickest way to open CloudCC on a phone. */}
        <Card className="p-4 min-[900px]:p-5 flex flex-col gap-4">
          <div className="flex items-start gap-3.5">
            <Wifi size={22} className={sys.lan.enabled ? 'text-ok mt-0.5' : 'text-soft mt-0.5'} />
            <div className="flex-1 min-w-0">
              <div className="font-semibold">Local network</div>
              <div className="text-[13px] text-muted mt-0.5">Open CloudCC on a phone or computer on the same Wi-Fi.</div>
            </div>
            <Switch label="Local network access" checked={sys.lan.enabled} disabled={busy === 'lan'}
              onChange={(v) => run('lan', () => api.post<SystemResponse>('/api/system/settings', { lan: v }), v ? 'Local network on' : 'Local network off')} />
          </div>
          {sys.lan.enabled ? (
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex-[1_1_240px] min-w-0 flex flex-col gap-2">
                {sys.lan.urls.length ? sys.lan.urls.map((u) => <UrlRow key={u} url={u} />) : <div className="text-[13px] text-muted">No network address found. Check that this computer is on a network.</div>}
                <div className="text-[12px] text-dim">Passkeys don't work on these http:// addresses (browsers only allow them on https:// and localhost). Sign in with your password.</div>
              </div>
              {lanQr && <img src={lanQr} alt="QR code for the local network address" className="max-[899px]:hidden w-[112px] h-[112px] rounded-lg bg-white p-1.5" />}
            </div>
          ) : <div className="text-[13px] text-muted">Off. Only this computer can open CloudCC, at <span className="font-mono text-soft">http://localhost:{sys.port}</span>.</div>}
        </Card>

        <Card className="p-4 min-[900px]:p-5 flex flex-col gap-4">
          <div className="flex items-start gap-3.5">
            <Globe size={22} className={r.status === 'connected' ? 'text-ok mt-0.5' : 'text-soft mt-0.5'} />
            <div className="flex-1 min-w-0">
              <div className="font-semibold">Access from anywhere</div>
              <div className="text-[13px] text-muted mt-0.5">{r.mode === 'none' ? 'Open CloudCC away from home. Pick how:' : `Using ${modeLabel}`}</div>
            </div>
            <Badge tone={statusTone}>{statusLabel}</Badge>
          </div>

          {r.mode !== 'none' && (
            <>
              {r.publicUrl && (
                <div className="flex flex-wrap gap-4 items-center">
                  <div className="flex-[1_1_240px] min-w-0 flex flex-col gap-2">
                    <UrlRow url={r.publicUrl} />
                    {r.message && <div className="text-[12px] text-dim">{r.message}</div>}
                  </div>
                  {pubQr && <img src={pubQr} alt="QR code for the public address" className="max-[899px]:hidden w-[112px] h-[112px] rounded-lg bg-white p-1.5" />}
                </div>
              )}
              {!r.publicUrl && r.message && <div className="text-[12px] text-dim">{r.message}</div>}
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" size="sm" loading={busy === 'disable'} onClick={() => run('disable', () => api.post<SystemResponse>('/api/remote/disable'), 'Remote access turned off')}>Turn off</Button>
                <Button variant="ghost" size="sm" onClick={() => setPath(path ? null : r.mode as RemotePath)}>{path ? 'Hide options' : 'Change method'}</Button>
              </div>
            </>
          )}

          {(r.mode === 'none' || path) && (
            <div className="flex flex-col gap-2">
              {methods.map((m) => {
                const selected = path === m.k;
                const inUse = r.mode === m.k;
                return (
                  <div key={m.k} className={cx('rounded-xl border transition-colors', selected ? 'border-accent bg-accent-bg' : 'border-line bg-sunken hover:border-line3')}>
                    <button type="button" aria-expanded={selected} onClick={() => setPath(selected ? null : m.k)}
                      className="w-full text-left flex items-start gap-3 p-3.5 bg-transparent border-0 text-fg">
                      <span className={cx('mt-0.5', selected || m.k === 'cloudflare' ? 'text-accent' : 'text-soft')}>{m.icon}</span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center gap-2 flex-wrap"><span className="font-semibold">{m.title}</span>{inUse ? <Badge tone="ok">In use</Badge> : <span className="text-[11px] text-dim">{m.tag}</span>}</span>
                        <span className="block text-[13px] text-muted leading-snug mt-0.5">{m.desc}</span>
                      </span>
                      <span className="max-[899px]:hidden text-[13px] text-soft whitespace-nowrap mt-0.5">{selected ? 'Close' : inUse ? 'Edit' : 'Set up'}</span>
                      <ChevronRight size={18} className={cx('min-[900px]:hidden text-dim shrink-0 mt-0.5 transition-transform', selected && 'rotate-90')} />
                    </button>
                    {selected && (
                      <div className="px-3.5 pb-4">
                        {m.k === 'cloudflare' && <CloudflareWizard sys={sys} onDone={(s) => { setSys(s); setPath(null); toast('Tunnel connected'); }} />}
                        {m.k === 'tailscale' && (
                          <div className="flex flex-col gap-3">
                            {!sys.tools.tailscale && <Notice icon={<Terminal size={16} />}>Install Tailscale on this computer and on your phone, then sign in to the same account: <a href="https://tailscale.com/download" target="_blank" rel="noreferrer" className="text-accent">tailscale.com/download</a>.</Notice>}
                            <div className="text-[14px] text-soft">CloudCC runs <span className="font-mono text-fg">tailscale serve --bg {sys.port}</span> so it is reachable at your machine's private HTTPS address.</div>
                            <Button variant="primary" className="self-start" disabled={!sys.tools.tailscale} loading={busy === 'ts'} onClick={() => run('ts', () => api.post<SystemResponse>('/api/remote/tailscale'), 'Tailscale enabled').then(() => setPath(null))}>Enable Tailscale</Button>
                          </div>
                        )}
                        {m.k === 'manual' && <ManualForm sys={sys} busy={busy === 'manual'} onSave={(url) => run('manual', () => api.post<SystemResponse>('/api/remote/manual', { publicUrl: url }), 'Public address saved').then(() => setPath(null))} />}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
    </>
  );
}

function CloudflareWizard({ sys, onDone }: { sys: SystemResponse; onDone: (s: SystemResponse) => void }) {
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
          CloudCC uses Cloudflare's free <b className="text-fg">cloudflared</b> tool. Install it, then come back here.
          {installCmd ? <div className="font-mono text-[13px] text-fg mt-2 bg-bg border border-line rounded-lg px-3 py-2">{installCmd}</div>
            : <div className="mt-2"><a href="https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/" target="_blank" rel="noreferrer" className="text-accent inline-flex items-center gap-1">Download for Linux <ExternalLink size={13} /></a></div>}
        </Notice>
        <Button variant="ghost" className="self-start" onClick={() => window.location.reload()}><RefreshCw size={14} />I installed it</Button>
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
      <Notice tone="accent" icon={<Globe size={16} className="text-accent" />}>
        Your domain's DNS must be managed by Cloudflare (free plan). The domain stays registered where it is (Hostinger, GoDaddy…); only its nameservers move to Cloudflare. Cloudflare imports your existing DNS records, but check that your website and email records are all there.
      </Notice>
      <ol className="list-none m-0 p-0 flex flex-col gap-3">
        <Step n={1} done={loggedIn} title="Sign in to Cloudflare and pick your domain">
          {!loggedIn && (
            <div className="flex flex-wrap gap-2 items-center mt-2">
              <Button variant="primary" loading={busy === 'login'} onClick={login}>{loginUrl ? 'Open login again' : 'Sign in to Cloudflare'}</Button>
              {loginUrl && <span className="flex items-center gap-2 text-[13px] text-muted"><Spinner size={14} />Waiting for you to authorize in the new tab…</span>}
            </div>
          )}
          {loginUrl && !loggedIn && <div className="text-[12px] text-dim mt-2 break-all">Tab didn't open? <a href={loginUrl} target="_blank" rel="noreferrer" className="text-accent">Open the login page</a></div>}
        </Step>
        <Step n={2} done={sys.remote.mode === 'cloudflare' && sys.remote.status === 'connected'} title="Choose the address for CloudCC">
          <form className="flex flex-wrap gap-2 mt-2" onSubmit={(e) => { e.preventDefault(); void setup(); }}>
            <input value={hostname} onChange={(e) => setHostname(e.target.value)} placeholder="claude.yourdomain.com" aria-label="Hostname" disabled={!loggedIn && sys.remote.mode !== 'cloudflare'}
              className="flex-[1_1_240px] bg-bg border border-line2 rounded-[10px] px-3.5 min-h-11 text-fg font-mono text-[14px] outline-none focus:border-accent" />
            <Button type="submit" variant="primary" loading={busy === 'setup'} disabled={!hostname.includes('.') || (!loggedIn && sys.remote.mode !== 'cloudflare')}>Create tunnel</Button>
          </form>
          <div className="text-[12px] text-dim mt-2">Creates a tunnel named cloudcc, adds the DNS record and starts it with HTTPS.</div>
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
  const [url, setUrl] = useState(sys.remote.mode === 'manual' ? sys.remote.publicUrl ?? '' : '');
  return (
    <div className="flex flex-col gap-3.5">
      <div className="text-[14px] text-soft">CloudCC listens on <span className="font-mono text-fg">127.0.0.1:{sys.port}</span>{sys.lan.enabled ? <> and on your local network</> : null}. Point your proxy there and tell CloudCC the public address so links, cookies and QR codes use it.</div>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); onSave(url.trim()); }}>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://claude.example.com" aria-label="Public URL"
          className="flex-[1_1_240px] bg-bg border border-line2 rounded-[10px] px-3.5 min-h-11 text-fg font-mono text-[14px] outline-none focus:border-accent" />
        <Button type="submit" variant="primary" loading={busy} disabled={!/^https?:\/\/.+/.test(url.trim())}>Save</Button>
      </form>
      <div className="text-[13px] text-muted flex flex-col gap-2">
        <div><b className="text-soft">Caddy or nginx on a VPS:</b> connect the VPS to this computer (WireGuard, frp, SSH tunnel) and reverse-proxy to port {sys.port}, including WebSockets.</div>
        <div className="font-mono text-[12px] bg-bg border border-line rounded-lg px-3 py-2 text-soft whitespace-pre-wrap">{`claude.example.com {\n  reverse_proxy <this-computer>:${sys.port}\n}`}</div>
        <div><b className="text-soft">Port forwarding + dynamic DNS:</b> forward a port on your router to this computer and put HTTPS in front. Many home connections (CGNAT) block this, and it exposes the login page to the internet, so turn on two-factor.</div>
      </div>
    </div>
  );
}

// ---------------- Security ----------------

function SecuritySection({ toast }: { toast: (m: string) => void }) {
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
        <div className="flex-[1_1_220px]"><div className="font-semibold">Password</div><div className="text-[13px] text-muted">Signed in as {status.user?.username}</div></div>
        <Button variant="ghost" onClick={() => setPwOpen(true)}>Change password</Button>
      </Card>

      <Card className="p-4 min-[900px]:p-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap gap-2.5 items-center">
          <Smartphone size={20} className="text-soft" />
          <div className="flex-[1_1_220px] font-semibold">Two-factor authentication</div>
          {totpOn ? <Badge tone="ok">On · authenticator app</Badge> : <Badge tone="accent">Off · recommended for remote access</Badge>}
        </div>
        {!totpOn && !totp && (
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={async () => { try { setTotp(await api.post<TotpStartResponse>('/api/auth/totp/start')); } catch (e) { setError(errMsg(e)); } }}><Smartphone size={15} />Authenticator app</Button>
          </div>
        )}
        {totp && !codes && (
          <div className="flex flex-wrap gap-5 items-center">
            <img src={totp.qrDataUrl} alt="QR code for your authenticator app" className="w-[140px] h-[140px] rounded-lg bg-white p-1.5" />
            <form className="flex-1 min-w-[220px] flex flex-col gap-2.5" onSubmit={async (e) => {
              e.preventDefault();
              try { const r = await api.post<TotpVerifyResponse>('/api/auth/totp/verify', { code: code.replace(/\s/g, '') }); setCodes(r.recoveryCodes); setTotpOn(true); setTotp(null); toast('Two-factor turned on'); } catch (er) { setError(errMsg(er)); }
            }}>
              <div className="text-[14px] text-soft">Scan the code, then type the 6 digits.</div>
              <div className="text-[12px] text-dim break-all">Key: <span className="font-mono">{totp.secret}</span></div>
              <div className="flex gap-2"><input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" aria-label="6-digit code" className="bg-bg border border-line2 rounded-lg px-3 min-h-11 w-[150px] text-fg font-mono tracking-[.2em] outline-none focus:border-accent" /><Button type="submit" variant="primary">Verify</Button></div>
            </form>
          </div>
        )}
        {codes && <Notice tone="ok">Save these recovery codes: <div className="grid grid-cols-2 gap-1.5 mt-2 font-mono text-[13px] text-fg">{codes.map((c) => <span key={c}>{c}</span>)}</div></Notice>}
        {totpOn && !codes && (
          <Button variant="danger" className="self-start" onClick={async () => {
            const pw = await dialog.prompt('Turn off two-factor', '', { confirmLabel: 'Turn off', placeholder: 'Your password', body: 'Enter your password to confirm.' });
            if (!pw) return;
            try { await api.post('/api/auth/totp/disable', { password: pw }); setTotpOn(false); toast('Two-factor turned off'); } catch (e) { setError(errMsg(e)); }
          }}>Turn off two-factor</Button>
        )}
      </Card>

      <Card className="p-4 min-[900px]:p-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap gap-2.5 items-center">
          <Fingerprint size={20} className="text-soft" />
          <div className="flex-[1_1_220px]">
            <div className="font-semibold">Passkeys</div>
            <div className="text-[13px] text-muted">Sign in with Face ID, Touch ID, Windows Hello or a security key, without typing your password. A passkey works on the address it was made on, so add one for each address you use.</div>
          </div>
        </div>
        <Passkeys
          onRename={(p) => dialog.prompt('Rename passkey', p.name, { confirmLabel: 'Rename' })}
          onConfirmDelete={(p) => dialog.confirm('Remove passkey?', <>You will no longer be able to sign in with <b>{p.name}</b> on {p.rpID}. Also delete it from your device's password manager.</>, { confirmLabel: 'Remove', danger: true })} />
      </Card>

      <Card className="p-5 flex flex-col gap-3">
        <div className="font-semibold">Signed-in devices</div>
        {!devices && <Spinner />}
        {devices?.map((d) => (
          <div key={d.id} className="flex items-center gap-3 text-[14px] text-soft flex-wrap">
            {/iphone|android|mobile/i.test(d.label) ? <Smartphone size={16} /> : <Laptop size={16} />}
            <span className="flex-[1_1_180px] min-w-0 truncate">{d.label}{d.current ? ' · this device' : ''}</span>
            <span className="text-muted text-[13px]">{timeAgo(d.lastSeen)}</span>
            {!d.current && <button type="button" className="bg-transparent border-0 text-accent text-[13px] inline-flex items-center gap-1 min-h-9" onClick={async () => { await api.del(`/api/auth/devices/${d.id}`); void loadDevices(); toast('Signed out'); }}><LogOut size={14} />Sign out</button>}
          </div>
        ))}
      </Card>
      {error && <ErrorNote>{error}</ErrorNote>}
      <ChangePassword open={pwOpen} onClose={() => setPwOpen(false)} onDone={() => { setPwOpen(false); toast('Password changed'); }} />
    </>
  );
}

function ChangePassword({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = next.length >= 6 && /\p{L}/u.test(next) && /\p{N}/u.test(next) && /[^\p{L}\p{N}]/u.test(next) && next === confirm && !!current;
  return (
    <Modal open={open} onClose={onClose} title="Change password" footer={<>
      <Button variant="ghost" onClick={onClose}>Cancel</Button>
      <Button variant="primary" disabled={!ok} loading={busy} onClick={async () => {
        setBusy(true); setError(null);
        try { await api.post('/api/auth/password', { current, next }); setCurrent(''); setNext(''); setConfirm(''); onDone(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
      }}>Change password</Button></>}>
      <div className="flex flex-col gap-3">
        <TextInput label="Current password" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
        <TextInput label="New password" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" hint="At least 6 characters, with a letter, a number and a symbol." />
        <TextInput label="Confirm new password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </Modal>
  );
}

// ---------------- Profiles ----------------

function ProfilesSection({ toast }: { toast: (m: string) => void }) {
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
        <div className="flex flex-wrap gap-2 items-center"><Users size={20} className="text-soft" /><div className="flex-1 font-semibold">Claude profiles</div>
          <Button variant="ghost" size="sm" onClick={async () => { try { await api.post('/api/profiles/rescan'); await load(); toast('Rescanned'); } catch (e) { setError(errMsg(e)); } }}><RefreshCw size={14} />Scan again</Button>
          <Button variant="ghost" size="sm" onClick={async () => {
            const dir = await dialog.prompt('Add a Claude folder', '', { confirmLabel: 'Add', placeholder: '/Users/you/.claude-work' });
            if (!dir) return;
            try { await api.post('/api/profiles', { dir }); await load(); void refreshOverview(); toast('Profile added'); } catch (e) { setError(errMsg(e)); }
          }}><FolderPlus size={14} />Add folder</Button></div>
        <div className="text-[13px] text-muted">Each folder is one Claude account. New sessions run with that folder as <span className="font-mono">CLAUDE_CONFIG_DIR</span>. {enabled <= 1 ? 'With only one profile, the switcher is hidden everywhere.' : ''}</div>
        {!profiles && <Spinner />}
        {profiles?.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
            <span title={p.enabled && enabled <= 1 ? 'At least one Claude profile has to stay on' : undefined}><Switch label={`Show ${p.label}`} checked={p.enabled} disabled={p.enabled && enabled <= 1} onChange={(v) => void update(p, { enabled: v })} /></span>
            <div className="flex-[1_1_220px] min-w-0">
              <div className="font-medium flex items-center gap-2">{p.label}{p.isDefault && <Badge tone="accent">default</Badge>}</div>
              <div className="text-[13px] text-muted truncate"><span className="font-mono">{p.displayDir}</span> · {plural(p.projectCount, 'project')} · {plural(p.chatCount, 'chat')}</div>
            </div>
            <Button variant="ghost" size="sm" onClick={async () => { const l = await dialog.prompt('Rename profile', p.label); if (l) void update(p, { label: l }); }}>Rename</Button>
            {!p.isDefault && <Button variant="ghost" size="sm" disabled={!p.enabled} onClick={() => void update(p, { isDefault: true })}>Make default</Button>}
            {p.enabled && p.chrome && (
              <div className="basis-full flex flex-wrap items-center gap-3 pl-1 text-[13px] text-muted">
                <Switch label={`Claude in Chrome for ${p.label}`} checked={p.chrome.on}
                  onChange={(v) => void update(p, { chrome: v })} />
                <span className="flex-1 min-w-[200px]">
                  <span className="text-fg">Claude in Chrome</span> in new chats.{' '}
                  {p.chrome.source === 'claude'
                    ? `Follows Claude Code's "Enabled by default" setting${p.chrome.installed ? '' : '; the extension was not found'}.`
                    : 'Set here, instead of Claude Code\'s setting.'}
                </span>
                {p.chrome.source === 'cloudcc' && (
                  <Button variant="ghost" size="sm" onClick={() => void update(p, { chrome: null })}>Use Claude Code's setting</Button>
                )}
              </div>
            )}
            {p.enabled && (
              <div className="basis-full flex flex-wrap items-center gap-3 pl-1 text-[13px] text-muted">
                <Switch label={`Claude artifacts for ${p.label}`} checked={p.artifacts !== false}
                  onChange={(v) => void update(p, { artifacts: v })} />
                <span className="flex-1 min-w-[200px]">
                  <span className="text-fg">Artifacts</span> in new chats: pages, slides and whiteboards Claude publishes to your claude.ai account, as in the VS Code extension.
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
  const [acc, setAcc] = useState<GitAccountResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api.get<GitAccountResponse>('/api/git/account').then(setAcc).catch((e) => setError(errMsg(e))); }, []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!acc) return <Loading />;
  const Row = ({ icon, name, cli, user, cmd }: { icon: React.ReactNode; name: string; cli: boolean; user?: string; cmd: string }) => (
    <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
      {icon}<div className="flex-[1_1_220px]"><div className="font-medium">{name}</div>
        <div className="text-[13px] text-muted">{user ? `Signed in as @${user}` : cli ? `CLI installed, not signed in. Run ${cmd} in a Terminal.` : `CLI not installed (optional).`}</div></div>
      {user ? <Badge tone="ok"><Check size={12} />Connected</Badge> : <Badge>{cli ? 'Not signed in' : 'Not found'}</Badge>}
    </div>
  );
  return (
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex gap-2.5 items-center"><GitBranch size={20} className="text-soft" /><div className="font-semibold">Git accounts</div></div>
      <div className="text-[13px] text-muted">Commit identity: <span className="font-mono text-soft">{acc.gitUser.name ?? 'not set'}{acc.gitUser.email ? ` <${acc.gitUser.email}>` : ''}</span> (from your Git config).</div>
      <Row icon={<GitBranch size={18} />} name="GitHub" cli={acc.github.cliInstalled} user={acc.github.user} cmd="gh auth login" />
      <Row icon={<GitPullRequest size={18} />} name="GitLab" cli={acc.gitlab.cliInstalled} user={acc.gitlab.user} cmd="glab auth login" />
      <Notice icon={<Terminal size={16} />}>CloudCC uses the Git credentials already on this computer. To connect an account, open a Terminal in any project and run <span className="font-mono text-fg">gh auth login</span>.</Notice>
    </Card>
  );
}

// ---------------- Service ----------------

function ServiceSection({ toast }: { toast: (m: string) => void }) {
  const { sys, setSys, error, setError } = useSystem();
  const [busy, setBusy] = useState<string | null>(null);
  if (!sys) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />;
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
          <div className="flex-[1_1_220px]"><div className="font-semibold">{sys.service.installed ? 'Starts automatically when you log in' : 'Not installed as a background service'}</div>
            <div className="text-[13px] text-muted">{sys.os.name} · {sys.service.manager} · port {sys.port} · v{sys.version} · up {h}h {m}m</div></div>
        </div>
        <div className="font-mono text-[12px] text-dim break-all">{sys.service.location}</div>
        <div className="flex flex-wrap gap-2">
          {sys.service.installed
            ? <Button variant="ghost" loading={busy === 'un'} onClick={() => act('un', { action: 'uninstall' }, 'Service removed')}>Uninstall service</Button>
            : <Button variant="primary" loading={busy === 'in'} onClick={() => act('in', { action: 'install' }, 'Service installed')}>Install service</Button>}
        </div>
      </Card>
      <Card className="p-5 flex flex-wrap gap-3 items-center">
        <div className="flex-[1_1_220px]"><div className="font-semibold">Keep the computer awake while a session runs</div>
          <div className="text-[13px] text-muted">{sys.os.kind === 'mac' ? 'caffeinate' : sys.os.kind === 'win' ? 'SetThreadExecutionState' : 'systemd-inhibit'} while Claude is working.</div></div>
        <Switch label="Keep awake" checked={sys.keepAwake} disabled={busy === 'awake'} onChange={(v) => act('awake', { keepAwake: v }, v ? 'Keep awake on' : 'Keep awake off', '/api/system/settings')} />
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

function SettingRow({ title, desc, children, className }: { title: string; desc?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cx('flex flex-col gap-3 border-t border-line pt-4 first:border-t-0 first:pt-0', className)}>
      <div><div className="font-semibold">{title}</div>{desc && <div className="text-[13px] text-muted mt-0.5">{desc}</div>}</div>
      {children}
    </div>
  );
}

function AppearanceSection({ toast }: { toast: (m: string) => void }) {
  const [a, setA] = useState<Appearance>(getAppearance());
  const set = (p: Partial<Appearance>) => setA(setAppearance(p));
  return (
    <Card className="p-4 min-[900px]:p-5 flex flex-col gap-5">
      <SettingRow title="Theme" desc="Graphite is the default. The terminal always stays dark.">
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
                <span className="flex items-center justify-between text-[13px] px-0.5"><span className={a.base === k ? 'text-fg' : 'text-soft'}>{BASES[k].label}</span>{a.base === k && <Check size={14} className="text-accent" />}</span>
              </button>
            );
          })}
        </div>
      </SettingRow>

      <SettingRow title="Accent color" desc="Buttons, highlights and the focus ring.">
        <div className="flex flex-wrap gap-2.5">
          {(Object.keys(ACCENTS) as AccentName[]).map((k) => (
            <button key={k} type="button" aria-label={ACCENTS[k].label} aria-pressed={a.accent === k} title={ACCENTS[k].label} onClick={() => set({ accent: k })}
              className={cx('w-9 h-9 rounded-full border-2 inline-flex items-center justify-center', a.accent === k ? 'border-fg' : 'border-transparent hover:border-line3')}
              style={{ background: ACCENTS[k].color }}>
              {a.accent === k && <Check size={16} className="text-black/70" />}
            </button>
          ))}
        </div>
      </SettingRow>

      <SettingRow className="max-[899px]:hidden" title="Interface size" desc="Makes text and controls bigger or smaller. Medium is the default.">
        <Choice label="Interface size" value={a.scale} options={SCALES} onChange={(v) => set({ scale: v })} />
      </SettingRow>

      <SettingRow className="max-[899px]:hidden" title="Chat width" desc="How wide messages can get on large screens.">
        <Choice label="Chat width" value={a.chatWidth} onChange={(v) => set({ chatWidth: v })}
          options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'wide', label: 'Wide' }, { value: 'full', label: 'Full width' }]} />
      </SettingRow>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <Button variant="ghost" size="sm" onClick={() => { setA(setAppearance(DEFAULT_APPEARANCE)); toast('Appearance reset'); }}>Reset to defaults</Button>
        <span className="text-[12px] text-dim">Saved on this device. Sessions open on the view you used last (Chat or Terminal).</span>
      </div>
    </Card>
  );
}
