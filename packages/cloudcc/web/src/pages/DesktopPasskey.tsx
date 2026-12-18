import { useState } from 'react';
import { CheckCircle2, Fingerprint } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { StatusResponse } from '@shared/api';
import { api, errMsg } from '../lib/api';
import { passkeyAssertion, passkeySupport } from '../lib/passkey';
import { Button, CheckRow, ErrorNote, Logo } from '../components/ui';

/**
 * Opened in the system browser by the desktop app's "Sign in with a passkey" (apps/desktop/src/passkey.ts). The
 * passkey ceremony runs here, the server returns a one-time code bound to the app's code challenge, and this page
 * hands it to the app's listener on 127.0.0.1. The browser itself is not signed in.
 */
export function DesktopPasskeyPage({ status }: { status: StatusResponse }) {
  const { t } = useTranslation('auth');
  const q = new URLSearchParams(location.search);
  const done = q.get('done') === '1';
  const challenge = q.get('c') ?? '';
  const state = q.get('s') ?? '';
  const port = Number(q.get('p'));
  const valid = /^[A-Za-z0-9_-]{43}$/.test(challenge) && /^[A-Za-z0-9_-]{16,64}$/.test(state) && Number.isInteger(port) && port >= 1024 && port <= 65535;
  const [busy, setBusy] = useState(false);
  // a link someone else sent cannot get a passkey sign-in out of you by a single click
  const [mine, setMine] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const support = passkeySupport();

  const go = async () => {
    setBusy(true); setError(null);
    try {
      const { code } = await api.post<{ code: string }>('/api/auth/passkey/desktop/approve', { ...(await passkeyAssertion()), codeChallenge: challenge });
      setSent(true);
      const back = new URL(`http://127.0.0.1:${port}/cloudcc-passkey`);
      back.searchParams.set('code', code);
      back.searchParams.set('state', state);
      location.replace(back.toString());
    } catch (e) { setError(errMsg(e)); setBusy(false); }
  };

  let body: React.ReactNode;
  if (done) {
    body = (
      <>
        <CheckCircle2 size={34} className="text-accent" />
        <Head title={t('passkeyDesktop.doneTitle')} text={t('passkeyDesktop.doneText')} />
      </>
    );
  } else if (!valid || !status.setupComplete) {
    body = <Head title={t('passkeyDesktop.title')} text={t('passkeyDesktop.invalid')} />;
  } else if (!support.ok) {
    body = <><Head title={t('passkeyDesktop.title')} text={t('passkeyDesktop.text')} /><ErrorNote>{support.reason}</ErrorNote></>;
  } else if (!status.passkeyLogin) {
    body = <><Head title={t('passkeyDesktop.title')} text={t('passkeyDesktop.text')} /><ErrorNote>{t('passkeyDesktop.noPasskey', { address: location.host })}</ErrorNote></>;
  } else {
    body = (
      <>
        <Head title={t('passkeyDesktop.title')} text={t('passkeyDesktop.text')} />
        <p className="m-0 text-[13px] text-dim">{t('passkeyDesktop.warning')}</p>
        <CheckRow checked={mine} onChange={setMine} title={t('passkeyDesktop.confirmMine')}>{t('passkeyDesktop.confirmPort', { port })}</CheckRow>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button variant="primary" size="lg" loading={busy} disabled={sent || !mine} onClick={go}><Fingerprint size={17} />{sent ? t('passkeyDesktop.returning') : t('passkeyDesktop.continue')}</Button>
      </>
    );
  }

  return (
    <div className="setup-scale flex items-center justify-center p-5">
      <div className="w-full max-w-[420px] flex flex-col gap-5">
        <Logo size={32} />
        {body}
      </div>
    </div>
  );
}

function Head({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h1 className="m-0 font-display text-[30px] tracking-tight">{title}</h1>
      <p className="m-0 mt-1.5 text-[15px] text-muted">{text}</p>
    </div>
  );
}
