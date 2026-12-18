import { useState } from 'react';
import { ExternalLink, Eye, EyeOff, Fingerprint, ShieldCheck } from 'lucide-react';
import type { LoginResponse } from '@shared/api';
import { api, errMsg } from '../lib/api';
import { Button, ErrorNote, Logo, TextInput } from '../components/ui';
import { cancelDesktopSignIn, desktopPasskeys, PasskeyCancelled, passkeySupport, signInWithPasskey } from '../lib/passkey';
import { useTranslation } from 'react-i18next';

export function LoginPage({ onLoggedIn, passkey }: { onLoggedIn: () => Promise<void>; passkey: boolean }) {
  const { t } = useTranslation(['auth', 'common']);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needTotp, setNeedTotp] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pkBusy, setPkBusy] = useState(false);
  const showPasskey = passkey && passkeySupport().ok && !needTotp;

  const passkeyLogin = async () => {
    setPkBusy(true); setError(null);
    try { await signInWithPasskey(); await onLoggedIn(); } catch (err) { if (!(err instanceof PasskeyCancelled)) setError(errMsg(err)); } finally { setPkBusy(false); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const r = await api.post<LoginResponse>('/api/auth/login', { username, password, code: needTotp ? code.replace(/\s/g, '') : undefined });
      if (r.ok) await onLoggedIn();
      else if (r.needTotp) setNeedTotp(true);
    } catch (err) {
      setError(errMsg(err));
    } finally { setBusy(false); }
  };

  return (
    <div className="setup-scale flex items-center justify-center p-5">
      <form onSubmit={submit} className="w-full max-w-[400px] flex flex-col gap-5">
        <Logo size={32} />
        <div>
          <h1 className="m-0 font-display text-[30px] tracking-tight">{needTotp ? t('login.totpTitle') : t('login.title')}</h1>
          <p className="m-0 mt-1.5 text-[15px] text-muted">{needTotp ? t('login.totpSubtitle') : t('login.subtitle')}</p>
        </div>
        {!needTotp ? (
          <>
            <TextInput label={t('login.username')} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
            <TextInput label={t('login.password')} type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required
              right={<button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? t('login.hidePassword') : t('login.showPassword')} className="w-10 h-10 mr-1 rounded-lg text-muted hover:text-fg inline-flex items-center justify-center">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>} />
          </>
        ) : (
          <TextInput label={t('login.code')} value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" autoFocus inputClassName="font-mono tracking-[.2em]"
            right={<ShieldCheck size={18} className="mr-3 text-accent" />} />
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button type="submit" variant="primary" size="lg" loading={busy}>{needTotp ? t('login.verify') : t('login.signIn')}</Button>
        {showPasskey && (
          <>
            <div className="flex items-center gap-3 text-[12px] text-dim"><span className="flex-1 h-px bg-line" />{t('login.or')}<span className="flex-1 h-px bg-line" /></div>
            <Button variant="secondary" size="lg" loading={pkBusy} onClick={passkeyLogin}><Fingerprint size={17} />{t('login.passkey')}</Button>
            {pkBusy && desktopPasskeys() && (
              <div className="flex items-start gap-3 rounded-xl border border-line2 bg-surface px-4 py-3 text-[13.5px] text-muted" role="status">
                <ExternalLink size={16} className="mt-0.5 shrink-0 text-accent" />
                <span className="flex-1">{t('passkeyDesktop.waiting')}</span>
                <button type="button" className="text-fg underline bg-transparent border-0 p-0 text-[13.5px]" onClick={cancelDesktopSignIn}>{t('common:actions.cancel')}</button>
              </div>
            )}
          </>
        )}
        {needTotp && <button type="button" className="text-muted text-[14px] underline bg-transparent border-0" onClick={() => { setNeedTotp(false); setCode(''); }}>{t('login.differentAccount')}</button>}
      </form>
    </div>
  );
}
