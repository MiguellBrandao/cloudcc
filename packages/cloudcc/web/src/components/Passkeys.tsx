import { useEffect, useState } from 'react';
import { ExternalLink, Fingerprint, KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import type { PasskeyInfo } from '@shared/api';
import { api, errMsg } from '../lib/api';
import { timeAgo } from '../lib/format';
import { desktopPasskeys, passkeySupport, registerPasskey } from '../lib/passkey';
import { isDesktopApp } from '../lib/desktop';
import { Button, ErrorNote, Spinner } from './ui';
import { useTranslation } from 'react-i18next';

/**
 * Lists the account's passkeys and adds new ones.
 * A passkey works only on the address it was made on, so each row shows that address.
 */
export function Passkeys({ onChange, onRename, onConfirmDelete }: {
  onChange?: (list: PasskeyInfo[]) => void;
  onRename?: (p: PasskeyInfo) => Promise<string | null>;
  onConfirmDelete?: (p: PasskeyInfo) => Promise<boolean>;
}) {
  const { t } = useTranslation('settings');
  const [list, setList] = useState<PasskeyInfo[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const support = passkeySupport();
  const here = location.hostname;

  const load = async () => {
    try { const l = await api.get<PasskeyInfo[]>('/api/auth/passkeys'); setList(l); onChange?.(l); } catch (e) { setError(errMsg(e)); }
  };
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const add = async () => {
    setBusy(true); setError(null);
    try { await registerPasskey(); await load(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  const hasHere = !!list?.some((p) => p.rpID === here);

  return (
    <div className="flex flex-col gap-3">
      {!list && !error && <Spinner />}
      {list && list.length > 0 && (
        <ul className="list-none m-0 p-0 flex flex-col divide-y divide-line border border-line2 rounded-xl bg-surface">
          {list.map((p) => (
            <li key={p.id} className="flex items-center gap-2 px-3 min-[700px]:px-4 py-3">
              <KeyRound size={18} className="text-soft shrink-0 mr-1" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-fg truncate">{p.name}</div>
                <div className="text-[12.5px] text-muted truncate">
                  <span className="font-mono">{p.rpID}</span>{p.rpID === here ? t('passkeyList.thisAddress') : ''} · {p.lastUsed ? t('passkeyList.used', { when: timeAgo(p.lastUsed) }) : t('passkeyList.added', { when: timeAgo(p.createdAt) })}
                </div>
              </div>
              {onRename && (
                <button type="button" aria-label={t('passkeyList.rename', { name: p.name })} className="w-9 h-9 rounded-lg text-muted hover:text-fg hover:bg-raised inline-flex items-center justify-center"
                  onClick={async () => {
                    const name = await onRename(p);
                    if (!name) return;
                    try { await api.put(`/api/auth/passkeys/${encodeURIComponent(p.id)}`, { name }); await load(); } catch (e) { setError(errMsg(e)); }
                  }}><Pencil size={15} /></button>
              )}
              <button type="button" aria-label={t('passkeyList.remove', { name: p.name })} className="w-9 h-9 rounded-lg text-muted hover:text-danger hover:bg-raised inline-flex items-center justify-center"
                onClick={async () => {
                  if (onConfirmDelete && !(await onConfirmDelete(p))) return;
                  try { await api.del(`/api/auth/passkeys/${encodeURIComponent(p.id)}`); await load(); } catch (e) { setError(errMsg(e)); }
                }}><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      )}
      {isDesktopApp() ? (
        // The desktop app cannot create passkeys (no WebAuthn prompt in Electron): add them in a browser, at this
        // same address, and the app signs in with them through the browser.
        <div className="flex flex-col gap-2 items-start">
          <div className="text-[13px] text-muted">{t('passkeyList.desktopNote', { address: location.host })}</div>
          {desktopPasskeys() && (
            <Button variant="ghost" onClick={() => void window.cloudccDesktop?.openInBrowser?.('/settings/security')}><ExternalLink size={15} />{t('passkeyList.openInBrowser')}</Button>
          )}
        </div>
      ) : support.ok ? (
        <Button variant={hasHere ? 'ghost' : 'primary'} className="self-start" loading={busy} onClick={add}>
          {hasHere ? <Plus size={15} /> : <Fingerprint size={15} />}{hasHere ? t('passkeyList.addAnother') : t('passkeyList.add')}
        </Button>
      ) : (
        <div className="text-[13px] text-muted">{support.reason}</div>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}
