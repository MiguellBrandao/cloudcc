import { useTranslation, Trans } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  ArrowLeft, Check, ChevronRight, CircleCheck, Download, Eye, EyeOff, Fingerprint, GitBranch, GitPullRequest, Globe, Info, Lock, Monitor,
  Smartphone, Terminal, Wifi,
} from 'lucide-react';
import type {
  GitAccountResponse, PasswordCheckResponse, Profile, SetupCompleteRequest, StatusResponse, SystemResponse, TotpStartResponse, TotpVerifyResponse,
} from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { Passkeys } from '../components/Passkeys';
import { canOfferDesktopApp, desktopDownloadUrl, desktopOs, isDesktopApp, OS_LABEL } from '../lib/desktop';
import { Badge, Button, CheckRow, cx, ErrorNote, Loading, Logo, Notice, Spinner, TextInput } from '../components/ui';

// Labels: auth:setup.steps.<key>
const STEPS = [
  { key: 'account', optional: false },
  { key: 'security', optional: true },
  { key: 'profiles', optional: false },
  { key: 'git', optional: false },
  { key: 'alwaysOn', optional: false },
  { key: 'done', optional: false },
] as const;
type StepKey = (typeof STEPS)[number]['key'] | 'app';
type Step = { key: StepKey; optional: boolean };
/** With the desktop app on offer, an optional step for it comes right before Done. */
const withApp = (offer: boolean): readonly Step[] => offer
  ? [...STEPS.slice(0, -1), { key: 'app', optional: true }, STEPS[STEPS.length - 1]]
  : STEPS;

const H1 = 'm-0 font-display text-[clamp(28px,4vw,40px)] tracking-tight leading-tight';

export function SetupPage({ status, onStatus }: { status: StatusResponse; onStatus: () => Promise<void> }) {
  const { t } = useTranslation('auth');
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [tokenValid, setTokenValid] = useState<boolean | null>(status.authenticated ? true : null);
  const [step, setStep] = useState(status.authenticated ? 2 : 1);
  const [steps] = useState(() => withApp(canOfferDesktopApp()));
  const total = steps.length;
  const key = steps[step - 1].key;
  const inApp = isDesktopApp();

  useEffect(() => {
    if (status.authenticated) return;
    api.get<StatusResponse>('/api/status' + qs({ token })).then((s) => setTokenValid(s.setupTokenValid || s.authenticated)).catch(() => setTokenValid(false));
  }, [token, status.authenticated]);

  // Account
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [check, setCheck] = useState<PasswordCheckResponse | null>(null);
  // Profiles
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  // Always on
  const [autostart, setAutostart] = useState(true);
  const [keepAwake, setKeepAwake] = useState(true);
  const [lan, setLan] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!password) { setCheck(null); return; }
    const t = setTimeout(() => {
      api.post<PasswordCheckResponse>('/api/setup/password-check', { username, password }).then(setCheck).catch(() => undefined);
    }, 250);
    return () => clearTimeout(t);
  }, [username, password]);

  useEffect(() => {
    if (step === 3 && !profiles) api.get<Profile[]>('/api/profiles').then(setProfiles).catch((e) => setError(errMsg(e)));
  }, [step, profiles]);

  if (tokenValid === null) return <Loading label={t('setup.checkingLink')} />;
  if (!tokenValid) return <NoToken />;

  const matches = password.length > 0 && password === confirm;
  const accountOk = !!username.trim() && !!check && check.minLength && check.hasLetter && check.hasNumber && check.hasSymbol && check.notCommon && check.notUsername && matches;

  const next = async () => {
    setError(null);
    try {
      if (step === 1) {
        setBusy(true);
        await api.post('/api/setup/account', { token, username: username.trim(), password });
        setStep(2);
      } else if (step === 5) {
        setBusy(true);
        const body: SetupCompleteRequest = {
          profiles: (profiles ?? []).map((p) => ({ dir: p.dir, label: p.label, enabled: p.enabled, isDefault: p.isDefault })),
          autostart, keepAwake, lan,
        };
        await api.post('/api/setup/complete', body);
        setStep(step + 1);
      } else setStep((s) => Math.min(total, s + 1));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  // The server sets the session cookie when the account is created. App status is refreshed only at the end,
  // so this wizard keeps its own step state until then.

  const nextLabel = step === 1 ? t('setup.createAccount') : step === 5 ? t('setup.finish') : t('setup.continue');
  const canNext = step === 1 ? accountOk : step === 3 ? !!profiles && (profiles.length === 0 || profiles.some((p) => p.enabled)) : true;

  return (
    <div className="setup-scale flex flex-wrap bg-bg">
      <aside className="w-full min-[900px]:w-[340px] min-[900px]:self-stretch bg-panel border-b min-[900px]:border-b-0 min-[900px]:border-r border-line p-6 min-[900px]:p-8 flex flex-col gap-6 box-border">
        <Logo />
        <div className="hidden min-[900px]:block text-[14px] text-muted">{t('setup.duration')}</div>
        <ol className="hidden min-[900px]:flex list-none m-0 p-0 flex-col gap-1">
          {steps.map((s, i) => {
            const n = i + 1, cur = n === step, done = n < step;
            return (
              <li key={s.key} className={cx('flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[15px]', cur ? 'bg-raised text-fg' : done ? 'text-fg' : 'text-muted')}>
                <span className={cx('w-[26px] h-[26px] rounded-full border inline-flex items-center justify-center font-mono text-[12px]', cur ? 'border-accent' : done ? 'border-ok text-ok' : 'border-line3')}>
                  {done ? <Check size={13} /> : n}
                </span>
                <span className="flex-1">{t(`setup.steps.${s.key}`)}</span>
                {s.optional && <span className="text-[11px] text-dim">{t('setup.optional')}</span>}
              </li>
            );
          })}
        </ol>
        <div className="min-[900px]:hidden flex flex-col gap-2">
          <div className="flex justify-between text-[13px] text-muted"><span>{t('setup.stepOf', { step, total })}</span><span>{t(`setup.steps.${key}`)}</span></div>
          <div className="h-1 bg-line rounded"><div className="h-1 bg-accent rounded transition-all" style={{ width: `${(step / total) * 100}%` }} /></div>
        </div>
        <div className="hidden min-[900px]:flex mt-auto gap-2.5 items-start text-[12px] text-muted leading-relaxed">
          <Lock size={14} className="shrink-0 mt-0.5" />
          <span>{inApp ? t('setup.linkNoteApp') : t('setup.linkNote')}</span>
        </div>
      </aside>

      <main className="flex-1 min-w-0 px-5 py-8 min-[900px]:px-16 min-[900px]:py-14 box-border flex justify-center">
        {/* Centered column: on wide screens the form sits in the middle of the free space, not against the sidebar. */}
        <div className={cx('w-full flex flex-col gap-6 min-[900px]:my-auto', step === 1 ? 'max-w-[420px]' : 'max-w-[640px]')}>
        <div className="hidden min-[900px]:block font-mono text-[13px] text-accent">{t('setup.stepOf', { step, total })}</div>

        {step === 1 && (
          <div className="flex flex-col gap-5">
            <div>
              <h1 className="m-0 font-display text-[30px] tracking-tight leading-tight">{t('setup.account.title')}</h1>
              <p className="m-0 mt-1.5 text-[15px] text-muted">{t('setup.account.subtitle')}</p>
            </div>
            <TextInput label={t('setup.account.username')} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus />
            <div className="flex flex-col gap-2.5">
              <TextInput label={t('setup.account.password')} type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                right={<button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? t('setup.account.hidePassword') : t('setup.account.showPassword')}
                  className="w-10 h-10 mr-1 rounded-lg text-muted hover:text-fg inline-flex items-center justify-center">{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button>} />
              {password && <Strength score={check?.score ?? 0} />}
              <ul className="list-none m-0 p-0 grid grid-cols-1 min-[480px]:grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
                <Req ok={!!check?.minLength}>{t('setup.account.req.length')}</Req>
                <Req ok={!!check?.hasLetter && !!check?.hasNumber}>{t('setup.account.req.letterNumber')}</Req>
                <Req ok={!!check?.hasSymbol}>{t('setup.account.req.symbol')}</Req>
                <Req ok={!!password && !!check?.notCommon && !!check?.notUsername}>{t('setup.account.req.notCommon')}</Req>
              </ul>
            </div>
            <TextInput label={t('setup.account.confirm')} type={showPw ? 'text' : 'password'} value={confirm} onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              hint={confirm && !matches ? <span className="text-danger">{t('setup.account.mismatch')}</span> : undefined}
              right={confirm && matches ? <span className="mr-3 inline-flex text-ok"><CircleCheck size={18} /></span> : undefined} />
          </div>
        )}

        {step === 2 && <TwoFactorStep />}

        {step === 3 && (
          <div className="flex flex-col gap-5">
            <h1 className={H1}>{profiles ? t('setup.profiles.found', { count: profiles.length }) : t('setup.profiles.title')}</h1>
            <p className="m-0 text-[16px] leading-relaxed text-soft">{t('setup.profiles.intro')}</p>
            {!profiles && <Loading label={t('setup.profiles.scanning')} />}
            {profiles?.length === 0 && <Notice icon={<Info size={17} />}>{t('setup.profiles.none')}</Notice>}
            {profiles?.map((p, idx) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3.5 border border-line2 rounded-xl p-4 bg-surface">
                <input type="checkbox" aria-label={t('setup.profiles.show', { dir: p.dir })} checked={p.enabled} className="w-5 h-5 accent-[var(--color-accent)]"
                  onChange={(e) => setProfiles((l) => l!.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x)))} />
                <div className="flex-1 min-w-[200px] flex flex-col gap-1.5">
                  <input value={p.label} aria-label={t('setup.profiles.name')} onChange={(e) => setProfiles((l) => l!.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
                    className="bg-transparent border-0 border-b border-transparent hover:border-line3 focus:border-accent outline-none text-fg font-semibold text-[15px] py-0.5" />
                  <span className="text-[13px] text-muted"><span className="font-mono">{p.displayDir}</span> · {t('setup.profiles.projects', { count: p.projectCount })} · {t('setup.profiles.chats', { count: p.chatCount })}</span>
                </div>
                <label className="flex items-center gap-2 text-[13px] text-soft cursor-pointer">
                  <input type="radio" name="defaultProfile" checked={p.isDefault} className="accent-[var(--color-accent)] w-4 h-4"
                    onChange={() => setProfiles((l) => l!.map((x, i) => ({ ...x, isDefault: i === idx })))} />{t('setup.profiles.default')}
                </label>
              </div>
            ))}
          </div>
        )}

        {step === 4 && <GitStep />}

        {step === 5 && (
          <div className="flex flex-col gap-4">
            <h1 className={H1}>{t('setup.alwaysOn.title')}</h1>
            <div className="flex items-center gap-3 bg-sunken border border-line rounded-xl px-4 py-3">
              <Monitor size={20} className="text-soft shrink-0" />
              <span className="flex-1 min-w-0 text-[14px] leading-snug"><span className="text-muted">{t('setup.alwaysOn.runs')}</span> <b>{status.os.name}</b>
                <span className="block text-[12px] text-dim">{t('setup.alwaysOn.detected')}</span></span>
              <CircleCheck size={18} className="text-ok shrink-0" />
            </div>
            <CheckRow checked={autostart} onChange={setAutostart} title={t('setup.alwaysOn.autostart')}>
              {status.os.kind === 'mac' ? t('setup.alwaysOn.autostartMac') : status.os.kind === 'win' ? t('setup.alwaysOn.autostartWin') : t('setup.alwaysOn.autostartLinux')}
            </CheckRow>
            <CheckRow checked={keepAwake} onChange={setKeepAwake} title={t('setup.alwaysOn.keepAwake')}>
              {t('setup.alwaysOn.keepAwakeTool', { tool: status.os.kind === 'mac' ? 'caffeinate' : status.os.kind === 'win' ? 'SetThreadExecutionState' : 'systemd-inhibit' })}
            </CheckRow>
            <CheckRow checked={lan} onChange={setLan} title={t('setup.alwaysOn.lan')} icon={<Wifi size={20} />}>{t('setup.alwaysOn.lanDesc')}</CheckRow>
            <Notice icon={<Globe size={17} className="text-accent" />}>
              <Trans t={t} i18nKey="setup.alwaysOn.remote" components={[<b className="text-fg" />]} />
            </Notice>
          </div>
        )}

        {key === 'app' && <AppStep />}

        {key === 'done' && <DoneStep onOpen={async () => { await onStatus(); navigate('/'); }} />}

        {error && <ErrorNote>{error}</ErrorNote>}

        {key !== 'done' && (
          <div className="flex flex-wrap gap-3 mt-2 items-center">
            {step > 2 && key !== 'app' && <Button variant="ghost" onClick={() => setStep((s) => s - 1)}><ArrowLeft size={16} /> {t('setup.back')}</Button>}
            <Button variant="primary" size={step === 1 ? 'lg' : undefined} className={step === 1 ? 'w-full' : undefined} onClick={next} disabled={!canNext} loading={busy}>{nextLabel}</Button>
            {(step === 2 || step === 4 || key === 'app') && (
              <button type="button" onClick={() => setStep((s) => s + 1)} className="bg-transparent border-0 text-muted underline min-h-11 px-2 text-[14px]">{t('setup.skip')}</button>
            )}
          </div>
        )}
      </div>
      </main>
    </div>
  );
}

function Req({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className={cx('flex gap-1.5 items-center transition-colors', ok ? 'text-ok' : 'text-dim')}>
      {ok ? <CircleCheck size={14} className="shrink-0" /> : <span className="w-[14px] h-[14px] shrink-0 inline-flex items-center justify-center"><span className="w-1 h-1 rounded-full bg-current" /></span>}
      {children}
    </li>
  );
}

function Strength({ score }: { score: number }) {
  const { t } = useTranslation('auth');
  const label = t(`setup.account.strength.${(['veryWeak', 'weak', 'fair', 'strong', 'veryStrong'] as const)[score] ?? 'veryWeak'}`);
  const color = score >= 3 ? '#3FB97A' : score === 2 ? 'var(--color-accent)' : '#E5534B';
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className="flex-1 h-1 rounded transition-colors" style={{ background: i < Math.max(1, score) ? color : '#2A2E33' }} />)}</div>
      <span className="text-[12px] w-[72px] text-right" style={{ color }}>{label}</span>
    </div>
  );
}

function TwoFactorStep() {
  const { t } = useTranslation('auth');
  const [totp, setTotp] = useState<TotpStartResponse | null>(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = async () => {
    setBusy(true); setError(null);
    try { setTotp(await api.post<TotpStartResponse>('/api/auth/totp/start')); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  const verify = async () => {
    setBusy(true); setError(null);
    try { const r = await api.post<TotpVerifyResponse>('/api/auth/totp/verify', { code: code.replace(/\s/g, '') }); setCodes(r.recoveryCodes); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-2.5 flex-wrap"><h1 className={H1}>{t('setup.twoFactor.title')}</h1><Badge>{t('setup.twoFactor.optional')}</Badge></div>
      <p className="m-0 text-[16px] leading-relaxed text-soft">{t('setup.twoFactor.intro')}</p>
      <div className="flex flex-col gap-3.5 bg-surface border border-line2 rounded-xl p-4">
        <div className="flex items-center gap-3.5">
          <Fingerprint size={24} className="text-accent shrink-0" />
          <span className="flex-1"><b>{t('setup.twoFactor.passkey')}</b><span className="block text-[13px] text-muted">{t('setup.twoFactor.passkeyDesc')}</span></span>
        </div>
        <Passkeys />
      </div>
      <button type="button" onClick={start} disabled={busy || !!totp}
        className={cx('text-left flex items-center gap-3.5 bg-surface border rounded-xl p-4 text-fg', totp ? 'border-accent' : 'border-line2 hover:border-line3')}>
        <Smartphone size={24} className="text-accent" />
        <span className="flex-1"><b>{t('setup.twoFactor.app')}</b><span className="block text-[13px] text-muted">{t('setup.twoFactor.appDesc')}</span></span>
        {busy && !totp && <Spinner />}
      </button>
      {totp && !codes && (
        <div className="flex flex-wrap gap-5 items-center bg-sunken border border-line rounded-xl p-4">
          <img src={totp.qrDataUrl} alt={t('setup.twoFactor.qrAlt')} className="w-[148px] h-[148px] rounded-lg bg-white p-1.5" />
          <div className="flex-1 min-w-[220px] flex flex-col gap-3">
            <div className="text-[14px] text-soft">{t('setup.twoFactor.scan')}</div>
            <div className="text-[12px] text-dim break-all"><Trans t={t} i18nKey="setup.twoFactor.key" values={{ secret: totp.secret }} components={[<span className="font-mono text-soft" />]} /></div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void verify(); }}>
              <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" aria-label={t('setup.twoFactor.codeLabel')} placeholder={t('setup.twoFactor.codePlaceholder')}
                className="bg-bg border border-line2 rounded-lg px-3 min-h-11 text-fg font-mono tracking-[.2em] w-[150px] outline-none focus:border-accent" />
              <Button type="submit" variant="primary" loading={busy} disabled={code.replace(/\s/g, '').length < 6}>{t('setup.twoFactor.verify')}</Button>
            </form>
          </div>
        </div>
      )}
      {codes && (
        <Notice tone="ok" icon={<CircleCheck size={18} className="text-ok" />}>
          <Trans t={t} i18nKey="setup.twoFactor.on" components={[<b className="text-fg" />]} />
          <div className="grid grid-cols-2 gap-1.5 mt-3 font-mono text-[13px] text-fg">{codes.map((c) => <span key={c}>{c}</span>)}</div>
        </Notice>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}

function GitStep() {
  const { t } = useTranslation('auth');
  const [acc, setAcc] = useState<GitAccountResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api.get<GitAccountResponse>('/api/git/account').then(setAcc).catch((e) => setError(errMsg(e))); }, []);
  return (
    <div className="flex flex-col gap-5">
      <h1 className={H1}>{t('setup.git.title')}</h1>
      <p className="m-0 text-[16px] leading-relaxed text-soft">
        {t('setup.git.intro')}
        {acc?.gitUser.name && <> <Trans t={t} i18nKey="setup.git.identity" values={{ identity: `${acc.gitUser.name}${acc.gitUser.email ? ` <${acc.gitUser.email}>` : ''}` }} components={[<span className="font-mono text-fg" />]} /></>}
      </p>
      {!acc && !error && <Loading label={t('setup.git.looking')} />}
      {error && <ErrorNote>{error}</ErrorNote>}
      {acc && (
        <>
          <ProviderRow icon={<GitBranch size={22} />} name="GitHub" cli={acc.github.cliInstalled} user={acc.github.user} cmd="gh auth login" />
          <ProviderRow icon={<GitPullRequest size={22} />} name="GitLab" cli={acc.gitlab.cliInstalled} user={acc.gitlab.user} cmd="glab auth login" />
          <Notice icon={<Terminal size={17} />}>
            <Trans t={t} i18nKey="setup.git.note" components={[<span className="font-mono text-fg" />]} />
          </Notice>
        </>
      )}
    </div>
  );
}

function ProviderRow({ icon, name, cli, user, cmd }: { icon: React.ReactNode; name: string; cli: boolean; user?: string; cmd: string }) {
  const { t } = useTranslation('auth');
  return (
    <div className={cx('flex items-center gap-3.5 border rounded-xl p-4 bg-surface', user ? 'border-ok-line' : 'border-line2')}>
      <span className="text-fg inline-flex">{icon}</span>
      <span className="flex-1 min-w-0"><b>{name}</b><span className="block text-[13px] text-muted">
        {user ? t('setup.git.signedIn', { user }) : cli ? t('setup.git.notSignedIn', { command: cmd }) : t('setup.git.notInstalled')}</span></span>
      {user ? <span className="inline-flex items-center gap-1.5 text-[13px] text-ok"><Check size={15} /> {t('setup.git.connected')}</span> : <Badge>{cli ? t('setup.git.badgeNotSignedIn') : t('setup.git.badgeNotFound')}</Badge>}
    </div>
  );
}

function AppStep() {
  const { t } = useTranslation('auth');
  const os = desktopOs();
  const points = [t('setup.app.window'), t('setup.app.tray'), t('setup.app.notify')];
  return (
    <div className="flex flex-col gap-5">
      <h1 className={H1}>{t('setup.app.title')}</h1>
      <p className="m-0 text-[16px] leading-relaxed text-soft">{t('setup.app.body')}</p>
      <ul className="list-none m-0 p-0 flex flex-col gap-2.5 text-[15px] text-soft">
        {points.map((p) => <li key={p} className="flex gap-2.5 items-start"><CircleCheck size={17} className="text-ok shrink-0 mt-0.5" />{p}</li>)}
      </ul>
      <a href={desktopDownloadUrl()} target="_blank" rel="noopener"
        className="self-start inline-flex items-center gap-2 min-h-12 px-5 rounded-[10px] text-[15px] bg-accent text-bg font-semibold hover:brightness-110 no-underline">
        <Download size={18} /> {os ? t('setup.app.downloadFor', { os: OS_LABEL[os] }) : t('setup.app.download')}
      </a>
      <p className="m-0 text-[13px] text-muted">{t('setup.app.later')}</p>
    </div>
  );
}

function DoneStep({ onOpen }: { onOpen: () => Promise<void> }) {
  const { t } = useTranslation('auth');
  const [sys, setSys] = useState<SystemResponse | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    api.get<SystemResponse>('/api/system').then(async (s) => {
      setSys(s);
      const url = s.remote.publicUrl || s.lan.urls[0];
      if (url) { const r = await api.get<{ dataUrl: string }>('/api/system/qr' + qs({ url })); setQr(r.dataUrl); }
    }).catch(() => undefined);
  }, []);
  const url = sys?.remote.publicUrl || sys?.lan.urls[0];
  return (
    <div className="flex flex-col gap-6">
      <h1 className={H1}>{t('setup.done.title')}</h1>
      <div className="flex flex-wrap gap-6 items-center">
        {qr ? <img src={qr} alt={t('setup.done.qrAlt')} className="w-[168px] h-[168px] rounded-2xl bg-white p-2" /> : url ? <div className="w-[168px] h-[168px] rounded-2xl bg-surface flex items-center justify-center"><Spinner /></div> : null}
        <div className="flex flex-col gap-2.5 text-[15px] text-soft">
          <span className="flex gap-2 items-center"><CircleCheck size={17} className="text-ok" />{t('setup.done.saved')}</span>
          {sys && <span className="flex gap-2 items-center"><CircleCheck size={17} className={sys.service.installed ? 'text-ok' : 'text-dim'} />{sys.service.installed ? t('setup.done.serviceInstalled', { manager: sys.service.manager }) : t('setup.done.serviceNotInstalled')}</span>}
          {url && <span className="flex gap-2 items-center"><CircleCheck size={17} className="text-ok" /><span className="font-mono text-[13px] break-all">{url}</span></span>}
          {url && <span>{t('setup.done.scan')}</span>}
        </div>
      </div>
      <Button variant="accent" size="lg" className="self-start" loading={opening} onClick={async () => { setOpening(true); await onOpen(); }}>{t('setup.done.open')} <ChevronRight size={18} /></Button>
    </div>
  );
}

function NoToken() {
  const { t } = useTranslation('auth');
  const inApp = isDesktopApp();
  return (
    <div className="min-h-full flex items-center justify-center p-6">
      <div className="flex flex-col gap-5">
        <Logo size={32} />
        <h1 className={H1}>{inApp ? t('setup.noToken.titleApp') : t('setup.noToken.title')}</h1>
        <p className="m-0 text-[16px] leading-relaxed text-soft">{inApp ? t('setup.noToken.bodyApp') : t('setup.noToken.body')}</p>
        {inApp ? (
          <p className="m-0 text-[14px] text-muted">{t('setup.noToken.closedApp')}</p>
        ) : (
          <>
            <div className="font-mono text-[13px] bg-surface border border-line2 rounded-xl px-4 py-3 break-all">http://localhost:4317/setup?token=…</div>
            <p className="m-0 text-[14px] text-muted"><Trans t={t} i18nKey="setup.noToken.closed" components={[<span className="font-mono text-fg" />]} /></p>
          </>
        )}
      </div>
    </div>
  );
}
