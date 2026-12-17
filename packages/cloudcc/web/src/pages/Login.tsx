import { useState } from 'react';
import { Eye, EyeOff, Fingerprint, ShieldCheck } from 'lucide-react';
import type { LoginResponse } from '@shared/api';
import { api, errMsg } from '../lib/api';
import { Button, ErrorNote, Logo, TextInput } from '../components/ui';
import { passkeySupport, signInWithPasskey } from '../lib/passkey';

export function LoginPage({ onLoggedIn, passkey }: { onLoggedIn: () => Promise<void>; passkey: boolean }) {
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
    try { await signInWithPasskey(); await onLoggedIn(); } catch (err) { setError(errMsg(err)); } finally { setPkBusy(false); }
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
          <h1 className="m-0 font-display text-[30px] tracking-tight">{needTotp ? 'Two-factor code' : 'Sign in'}</h1>
          <p className="m-0 mt-1.5 text-[15px] text-muted">{needTotp ? 'Open your authenticator app and type the 6-digit code, or use a recovery code.' : 'Welcome back to your CloudCC.'}</p>
        </div>
        {!needTotp ? (
          <>
            <TextInput label="Username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
            <TextInput label="Password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required
              right={<button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="w-10 h-10 mr-1 rounded-lg text-muted hover:text-fg inline-flex items-center justify-center">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>} />
          </>
        ) : (
          <TextInput label="Code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" autoFocus inputClassName="font-mono tracking-[.2em]"
            right={<ShieldCheck size={18} className="mr-3 text-accent" />} />
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button type="submit" variant="primary" size="lg" loading={busy}>{needTotp ? 'Verify' : 'Sign in'}</Button>
        {showPasskey && (
          <>
            <div className="flex items-center gap-3 text-[12px] text-dim"><span className="flex-1 h-px bg-line" />or<span className="flex-1 h-px bg-line" /></div>
            <Button variant="secondary" size="lg" loading={pkBusy} onClick={passkeyLogin}><Fingerprint size={17} />Sign in with a passkey</Button>
          </>
        )}
        {needTotp && <button type="button" className="text-muted text-[14px] underline bg-transparent border-0" onClick={() => { setNeedTotp(false); setCode(''); }}>Use a different account</button>}
      </form>
    </div>
  );
}
