// Settings › Notifications: this device's permission, which events to send, the phones with push, a test.
import { useEffect, useState } from 'react';
import { SettingsSkeleton } from './Skeletons';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Bell, BellOff, Lock, Send, Smartphone } from 'lucide-react';
import type { NotifyKind, NotifySettingsResponse } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { timeAgo } from '../lib/format';
import {
  NOTIFY_KINDS, currentSubscription, enableNotifications, notifyPermission, pushCapable, pushEndpoint, unsubscribePush,
  type NotifyPermission,
} from '../lib/notify';
import { installPlatform, isMobileDevice, isStandalone, secureContext } from '../lib/pwa';
import { Badge, Button, Card, ErrorNote, Notice, Switch } from './ui';
import { InstallModal } from './InstallGuide';
import { isDesktopApp } from '../lib/desktop';

export function NotificationsSection({ toast }: { toast: (m: string) => void }) {
  const { t } = useTranslation('notify');
  const [data, setData] = useState<NotifySettingsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [perm, setPerm] = useState<NotifyPermission>(notifyPermission());
  const [hasPush, setHasPush] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [guide, setGuide] = useState(false);

  const load = async () => {
    try {
      const sub = await currentSubscription();
      setHasPush(!!sub);
      setData(await api.get<NotifySettingsResponse>('/api/notify' + qs({ endpoint: sub?.endpoint })));
    } catch (e) { setError(errMsg(e)); }
  };
  useEffect(() => { void load(); }, []);

  if (!data) return error ? <ErrorNote>{error}</ErrorNote> : <SettingsSkeleton />;

  const ios = installPlatform().startsWith('ios');
  const mobile = isMobileDevice();
  const inApp = isDesktopApp();
  const needsHome = ios && !isStandalone();
  const needsHttps = mobile && !secureContext();

  const enable = async () => {
    setBusy('enable'); setError(null);
    try {
      setPerm(await enableNotifications(data.publicKey));
      await load();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };
  const stopPush = async () => {
    setBusy('stop');
    try { await unsubscribePush(); await load(); } finally { setBusy(null); }
  };
  const setPref = async (k: NotifyKind, v: boolean) => {
    setData({ ...data, prefs: { ...data.prefs, [k]: v } });
    try { setData(await api.put<NotifySettingsResponse>('/api/notify/prefs' + qs({ endpoint: pushEndpoint() }), { prefs: { [k]: v } })); toast(t('settings.saved')); } catch (e) { setError(errMsg(e)); }
  };
  const remove = async (id: string, current: boolean) => {
    try {
      if (current) await unsubscribePush();
      else setData(await api.del<NotifySettingsResponse>(`/api/notify/devices/${id}` + qs({ endpoint: pushEndpoint() })));
      await load();
      toast(t('settings.removed'));
    } catch (e) { setError(errMsg(e)); }
  };
  const test = async () => {
    setBusy('test');
    try {
      const r = await api.post<{ sent: number }>('/api/notify/test');
      toast(r.sent ? t('settings.testSentCount', { count: r.sent }) : t('settings.testSent'));
    } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };

  const stateTone = perm === 'granted' ? 'ok' : perm === 'denied' ? 'danger' : 'neutral';

  return (
    <div className="flex flex-col gap-4">
      {error && <ErrorNote>{error}</ErrorNote>}
      <p className="m-0 text-[14px] text-soft leading-relaxed">{t('settings.intro')}</p>

      <Card className="p-4 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-chip inline-flex items-center justify-center text-soft shrink-0">{perm === 'granted' ? <Bell size={16} /> : <BellOff size={16} />}</span>
          <span className="flex-1 min-w-0 text-[15px] font-medium">{t('settings.thisDevice')}</span>
          <Badge tone={stateTone}>{t(`settings.state.${perm}`)}</Badge>
        </div>
        {needsHttps ? (
          <Notice tone="accent" icon={<Lock size={16} className="text-accent" />}>
            {t('settings.httpsHelp')}{' '}
            <Link to="/settings/remote" className="text-accent">{t('settings.httpsLink')}</Link>
          </Notice>
        ) : needsHome ? (
          <Notice tone="accent" icon={<Smartphone size={16} className="text-accent" />}>
            {t('settings.iosHelp')}{' '}
            <button type="button" onClick={() => setGuide(true)} className="text-accent bg-transparent border-0 p-0 underline cursor-pointer">{t('install.cardAction')}</button>
          </Notice>
        ) : perm === 'unsupported' ? (
          <p className="m-0 text-[13.5px] text-muted">{t('settings.unsupportedHelp')}</p>
        ) : perm === 'denied' ? (
          <p className="m-0 text-[13.5px] text-muted">{inApp ? t('settings.deniedHelpApp') : t('settings.deniedHelp')}</p>
        ) : perm === 'default' || (pushCapable() && !hasPush) ? (
          <Button variant="accent" className="self-start" loading={busy === 'enable'} onClick={() => void enable()}><Bell size={15} />{t('settings.enable')}</Button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="m-0 flex-1 min-w-[200px] text-[13.5px] text-muted">{hasPush ? t('settings.pushOn') : inApp ? t('settings.openApp') : t('settings.openOnly')}</p>
            {hasPush && <Button size="sm" variant="ghost" loading={busy === 'stop'} onClick={() => void stopPush()}>{t('settings.pushOff')}</Button>}
          </div>
        )}
      </Card>

      <Card className="p-4 flex flex-col">
        <h3 className="m-0 mb-1 text-[13px] font-medium uppercase tracking-[.08em] text-soft">{t('settings.eventsTitle')}</h3>
        {NOTIFY_KINDS.map((k) => (
          <div key={k} className="flex items-center gap-3 py-2.5 border-b border-line last:border-b-0">
            <span className="flex-1 min-w-0">
              <span className="block text-[14.5px] text-fg">{t(`settings.events.${k}`)}</span>
              <span className="block text-[12.5px] text-muted">{t(`settings.eventsHint.${k}`)}</span>
            </span>
            <Switch checked={data.prefs[k]} onChange={(v) => void setPref(k, v)} label={t(`settings.events.${k}`)} />
          </div>
        ))}
      </Card>

      <Card className="p-4 flex flex-col gap-2">
        <h3 className="m-0 mb-1 text-[13px] font-medium uppercase tracking-[.08em] text-soft">{t('settings.devicesTitle')}</h3>
        {data.devices.length === 0 && <p className="m-0 text-[13.5px] text-muted">{t('settings.devicesEmpty')}</p>}
        {data.devices.map((d) => (
          <div key={d.id} className="flex items-center gap-3 py-1.5">
            <span className="w-9 h-9 rounded-xl bg-chip inline-flex items-center justify-center text-soft shrink-0"><Smartphone size={16} /></span>
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-2 text-[14.5px] text-fg">{d.label}{d.current && <Badge tone="accent">{t('settings.current')}</Badge>}</span>
              <span className="block text-[12.5px] text-muted truncate">
                {t('settings.added', { ago: timeAgo(d.createdAt) })}{d.lastUsed ? ` · ${t('settings.lastUsed', { ago: timeAgo(d.lastUsed) })}` : ''}
              </span>
            </span>
            <Button size="sm" variant="danger" onClick={() => void remove(d.id, d.current)}>{t('settings.remove')}</Button>
          </div>
        ))}
      </Card>

      <Button className="self-start" loading={busy === 'test'} onClick={() => void test()}><Send size={15} />{t('settings.test')}</Button>
      <InstallModal open={guide} onClose={() => setGuide(false)} />
    </div>
  );
}
