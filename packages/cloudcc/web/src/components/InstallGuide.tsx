// "Install CloudCC on your phone": the right steps for the browser in hand, with small drawings of where to tap.
// Phones and tablets only; on a computer CloudCC is a desktop app.
import { useState } from 'react';
import { Link } from 'react-router';
import { Trans, useTranslation } from 'react-i18next';
import { Check, ChevronRight, Copy, Download, Lock, Smartphone, X } from 'lucide-react';
import { installPlatform, isMobileDevice, isStandalone, secureContext, useInstallPrompt } from '../lib/pwa';
import { Button, Modal, Notice } from './ui';

const DISMISS_KEY = 'cloudcc.installCard.dismissed';

/** Whether to offer the install at all: a phone or tablet, in a browser tab. */
export function canOfferInstall() {
  return isMobileDevice() && !isStandalone();
}

// ---------- drawings ----------

const A = 'var(--color-accent)';
const L = 'var(--color-line3)';
const M = 'var(--color-muted)';
const P = 'var(--color-raised)';

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 120 84" className="w-[120px] h-[84px] shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="118" height="82" rx="10" fill="var(--color-sunken)" stroke={L} />
      {children}
    </svg>
  );
}

/** Safari's bottom bar with the Share button ringed. */
function DrawIosShare() {
  return (
    <Frame>
      <rect x="10" y="12" width="100" height="8" rx="4" fill={P} />
      <rect x="10" y="28" width="70" height="4" rx="2" fill={L} /><rect x="10" y="37" width="84" height="4" rx="2" fill={L} />
      <rect x="1" y="56" width="118" height="27" rx="0" fill={P} />
      <path d="M22 66l-4 4 4 4M36 66l4 4-4 4" stroke={M} strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="69" r="10" fill="none" stroke={A} strokeWidth="2" />
      <path d="M56 68v6h8v-6M60 63v8M57 65.5l3-3 3 3" stroke={A} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="80" y="64" width="9" height="10" rx="2" stroke={M} strokeWidth="1.8" fill="none" />
      <rect x="96" y="64" width="11" height="10" rx="2" stroke={M} strokeWidth="1.8" fill="none" />
    </Frame>
  );
}

/** The share sheet with "Add to Home Screen" ringed. */
function DrawIosAdd() {
  return (
    <Frame>
      <rect x="10" y="10" width="100" height="66" rx="8" fill={P} />
      {[18, 32].map((y) => <g key={y}><rect x="18" y={y} width="56" height="5" rx="2.5" fill={L} /><rect x="94" y={y - 2} width="9" height="9" rx="2" fill="none" stroke={M} strokeWidth="1.5" /></g>)}
      <rect x="13" y="44" width="94" height="18" rx="6" fill="var(--color-accent-bg)" stroke={A} strokeWidth="1.5" />
      <rect x="18" y="51" width="50" height="5" rx="2.5" fill={A} opacity=".7" />
      <rect x="92" y="48" width="11" height="11" rx="2.5" fill="none" stroke={A} strokeWidth="1.8" />
      <path d="M97.5 50.5v6M94.5 53.5h6" stroke={A} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="18" y="67" width="44" height="5" rx="2.5" fill={L} />
    </Frame>
  );
}

/** Chrome's ⋮ menu ringed, then "Install app". */
function DrawAndroidMenu() {
  return (
    <Frame>
      <rect x="1" y="1" width="118" height="20" rx="10" fill={P} />
      <rect x="10" y="7" width="76" height="8" rx="4" fill="var(--color-sunken)" />
      <circle cx="104" cy="11" r="7.5" fill="none" stroke={A} strokeWidth="1.8" />
      {[7.5, 11, 14.5].map((y) => <circle key={y} cx="104" cy={y} r="1.3" fill={A} />)}
      <rect x="54" y="24" width="60" height="54" rx="6" fill={P} />
      <rect x="61" y="31" width="40" height="4" rx="2" fill={L} />
      <rect x="57" y="40" width="54" height="15" rx="4" fill="var(--color-accent-bg)" stroke={A} strokeWidth="1.4" />
      <path d="M64 44v6M61.5 48l2.5 2.5 2.5-2.5" stroke={A} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="71" y="45.5" width="34" height="4" rx="2" fill={A} opacity=".7" />
      <rect x="61" y="61" width="36" height="4" rx="2" fill={L} /><rect x="61" y="70" width="28" height="4" rx="2" fill={L} />
    </Frame>
  );
}

/** The app on the home screen. */
function DrawHome() {
  return (
    <Frame>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={14 + i * 25} y="14" width="17" height="17" rx="5" fill={P} />)}
      {[0, 1, 3].map((i) => <rect key={i} x={14 + i * 25} y="44" width="17" height="17" rx="5" fill={P} />)}
      <rect x="62" y="42" width="21" height="21" rx="6" fill="#F0883E" stroke={A} strokeWidth="1.5" />
      <path d="M67.5 48l3.5 3.2-3.5 3.2M72.5 57h4.5" stroke="#0C0D0F" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

function Steps({ steps }: { steps: { k: string; art?: React.ReactNode }[] }) {
  const { t } = useTranslation('notify');
  return (
    <ol className="m-0 p-0 list-none flex flex-col gap-3">
      {steps.map((s, i) => (
        <li key={i} className="flex items-center gap-3.5 bg-surface border border-line rounded-xl p-2.5">
          {s.art}
          <span className="flex-1 min-w-0 flex gap-2 text-[14px] text-fg leading-snug">
            <span className="shrink-0 w-6 h-6 rounded-full bg-chip text-soft text-[12px] font-semibold inline-flex items-center justify-center">{i + 1}</span>
            <span className="min-w-0 pt-0.5"><Trans t={t} i18nKey={s.k as never} components={{ b: <b className="font-semibold" /> }} /></span>
          </span>
        </li>
      ))}
    </ol>
  );
}

// ---------- the guide ----------

export function InstallGuide({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation('notify');
  const install = useInstallPrompt();
  const [copied, setCopied] = useState(false);
  const platform = installPlatform();

  if (install.installed) return <Notice tone="ok" icon={<Check size={16} className="text-ok" />}>{t('install.installed')}</Notice>;

  // Over plain http:// the app still installs; only notifications (and Android's full app) need HTTPS.
  const insecure = !secureContext();
  const android = platform === 'android-chrome' || platform === 'android-other';
  const httpKey = platform.startsWith('ios') ? 'ios' : android ? 'android' : 'other';
  const tip = insecure ? (
    <Notice tone="accent" icon={<Lock size={16} className="text-accent" />}>
      <div className="font-semibold text-fg mb-1">{t(`install.http.${httpKey}Title`)}</div>
      <div>{t(`install.http.${httpKey}Text`)}</div>
      <Link to="/settings/remote" onClick={onNavigate} className="no-underline inline-block mt-2.5"><Button size="sm" variant="secondary">{t('install.httpsAction')}</Button></Link>
    </Notice>
  ) : <p className="m-0 text-[13px] text-muted">{t('install.notifyTip')}</p>;

  if (platform === 'ios-safari') {
    return (
      <div className="flex flex-col gap-3">
        <Steps steps={[
          { k: 'install.iosSafari.step1', art: <DrawIosShare /> },
          { k: 'install.iosSafari.step2', art: <DrawIosAdd /> },
          { k: 'install.iosSafari.step3', art: <DrawHome /> },
        ]} />
        {tip}
      </div>
    );
  }

  if (platform === 'ios-other') {
    const copy = async () => {
      try { await navigator.clipboard.writeText(location.origin); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* the address is on screen */ }
    };
    return (
      <div className="flex flex-col gap-3">
        <p className="m-0 text-[14px] text-soft">{t('install.iosOther.intro')}</p>
        <div className="flex items-center gap-2 bg-bg border border-line rounded-[10px] pl-3 pr-1 py-1">
          <span className="flex-1 min-w-0 truncate font-mono text-[13px]">{location.origin}</span>
          <Button size="sm" onClick={copy}>{copied ? <Check size={14} className="text-ok" /> : <Copy size={14} />}{copied ? t('install.iosOther.copied') : t('install.iosOther.copy')}</Button>
        </div>
        <Steps steps={[
          { k: 'install.iosOther.step1' },
          { k: 'install.iosOther.step2' },
          { k: 'install.iosOther.step3', art: <DrawIosAdd /> },
        ]} />
        {tip}
      </div>
    );
  }

  const manual = platform === 'android-chrome'
    ? insecure
      // without HTTPS Chrome offers no "Install app", only a shortcut
      ? [{ k: 'install.android.step1', art: <DrawAndroidMenu /> }, { k: 'install.androidHttp.step2' }, { k: 'install.androidHttp.step3', art: <DrawHome /> }]
      : [{ k: 'install.android.step1', art: <DrawAndroidMenu /> }, { k: 'install.android.step2' }, { k: 'install.android.step3', art: <DrawHome /> }]
    : [{ k: 'install.other.step1' }, { k: 'install.other.step2', art: <DrawAndroidMenu /> }, { k: 'install.other.step3' }];

  return (
    <div className="flex flex-col gap-3">
      {insecure && android && tip}
      {install.canPrompt && (
        <div className="flex items-center gap-3 rounded-xl border border-accent bg-accent-bg px-3.5 py-3">
          <span className="flex-1 min-w-0 text-[14px] text-fg">{t('install.oneTap')}</span>
          <Button variant="accent" onClick={() => void install.prompt()}><Download size={15} />{t('install.installButton')}</Button>
        </div>
      )}
      {install.canPrompt && <p className="m-0 text-[13px] text-muted">{t('install.orManually')}</p>}
      <Steps steps={manual} />
      {!(insecure && android) && tip}
    </div>
  );
}

export function InstallModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('notify');
  return (
    <Modal open={open} onClose={onClose} title={t('install.guideTitle')} width={520}>
      <InstallGuide onNavigate={onClose} />
    </Modal>
  );
}

/** The dismissable card on the phone's Home. */
export function InstallCard() {
  const { t } = useTranslation('notify');
  const [hidden, setHidden] = useState(() => !canOfferInstall() || localStorage.getItem(DISMISS_KEY) === '1');
  const [open, setOpen] = useState(false);
  if (hidden) return null;
  return (
    <>
      <div className="relative flex gap-3 items-start rounded-2xl border border-line bg-surface px-4 py-3.5">
        <span className="w-10 h-10 rounded-xl bg-accent-bg border border-accent-line inline-flex items-center justify-center text-accent shrink-0"><Smartphone size={19} /></span>
        <span className="flex-1 min-w-0 flex flex-col gap-1 pr-6">
          <span className="text-[15.5px] font-semibold text-fg">{t('install.cardTitle')}</span>
          <span className="text-[13px] text-muted leading-snug">{secureContext() ? t('install.cardText') : t('install.cardTextHttp')}</span>
          <span className="flex gap-2 mt-1.5">
            <Button size="sm" variant="accent" onClick={() => setOpen(true)}>{t('install.cardAction')}</Button>
            <Button size="sm" variant="ghost" onClick={() => { localStorage.setItem(DISMISS_KEY, '1'); setHidden(true); }}>{t('install.dismiss')}</Button>
          </span>
        </span>
        <button type="button" aria-label={t('install.dismiss')} onClick={() => { localStorage.setItem(DISMISS_KEY, '1'); setHidden(true); }}
          className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-transparent border-0 text-muted inline-flex items-center justify-center"><X size={15} /></button>
      </div>
      <InstallModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** The row in the phone's Settings list. */
export function InstallRow() {
  const { t } = useTranslation('notify');
  const [open, setOpen] = useState(false);
  if (!canOfferInstall()) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="w-full text-left text-fg flex items-center gap-3.5 bg-surface border border-line rounded-2xl px-4 py-3.5 mt-2">
        <span className="w-9 h-9 rounded-xl bg-accent-bg inline-flex items-center justify-center text-accent shrink-0"><Smartphone size={16} /></span>
        <span className="flex-1 min-w-0"><span className="block text-[15.5px] font-medium">{t('install.rowTitle')}</span><span className="block text-[13px] text-muted truncate">{t('install.rowDesc')}</span></span>
        <ChevronRight size={18} className="text-dim shrink-0" />
      </button>
      <InstallModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
