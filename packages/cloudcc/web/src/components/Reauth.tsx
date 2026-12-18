// "Confirm it's you": shown when the server asks for a fresh confirmation before a sensitive action (adding a
// passkey, turning two-factor on, opening CloudCC to the network or the internet). The API client opens it on a
// 403 reauthRequired and sends the same request again once it is confirmed (see setReauthHandler).
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyRound, ShieldCheck } from 'lucide-react';
import type { StatusResponse } from '@shared/api';
import { api, errMsg, setReauthHandler } from '../lib/api';
import { PasskeyCancelled, passkeySupport, reauthWithPasskey } from '../lib/passkey';
import { isDesktopApp } from '../lib/desktop';
import { Button, ErrorNote, Modal, TextInput } from './ui';

export function ReauthDialog({ status }: { status: StatusResponse }) {
  const { t } = useTranslation(['auth', 'common']);
  const [pending, setPending] = useState<((ok: boolean) => void) | null>(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needCode, setNeedCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setReauthHandler(() => new Promise<boolean>((resolve) => {
      setPassword(''); setCode(''); setError(null); setBusy(false);
      setNeedCode(!!status.user?.totpEnabled);
      setPending(() => resolve);
    }));
    return () => setReauthHandler(null);
  }, [status.user?.totpEnabled]);

  const finish = (ok: boolean) => { pending?.(ok); setPending(null); };

  const submit = async () => {
    if (!password || busy) return;
    setBusy(true); setError(null);
    try {
      const r = await api.post<{ ok: boolean; needTotp?: boolean }>('/api/auth/reauth', { password, code: code.trim() || undefined });
      if (r.ok) finish(true);
      else { setNeedCode(true); setError(t('reauth.codeNeeded')); }
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const withPasskey = async () => {
    setBusy(true); setError(null);
    try {
      await reauthWithPasskey();
      finish(true);
    } catch (e) {
      if (!(e instanceof PasskeyCancelled)) setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  // passkeys through the system browser (desktop app) make a new sign-in, not a confirmation: password there
  const passkeyOk = !!status.passkeyLogin && !isDesktopApp() && passkeySupport().ok;

  return (
    <Modal open={!!pending} onClose={() => finish(false)} title={t('reauth.title')}
      footer={<>
        <Button variant="ghost" onClick={() => finish(false)}>{t('common:actions.cancel')}</Button>
        <Button variant="primary" loading={busy} disabled={!password} onClick={() => void submit()}>{t('reauth.confirm')}</Button>
      </>}>
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <p className="flex gap-2.5 text-[14px] text-muted leading-relaxed">
          <ShieldCheck size={18} className="text-accent shrink-0 mt-0.5" />
          <span>{t('reauth.body')}</span>
        </p>
        <TextInput label={t('login.password')} type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        {needCode && (
          <TextInput label={t('login.code')} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)}
            hint={t('reauth.codeHint')} />
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        {passkeyOk && (
          <Button type="button" variant="secondary" disabled={busy} onClick={() => void withPasskey()}>
            <KeyRound size={16} /> {t('reauth.passkey')}
          </Button>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
