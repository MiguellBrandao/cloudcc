// Text the server sends with a stable code (errors, chat notices, background task lines), shown in the user's
// language. Unknown codes fall back to the English text the server sent along.
import type { ApiErrorBody, Block, MessageParams, TaskLine } from '@shared/api';
import i18n, { locale } from './index';

/** An /api error body as text in the active language. */
export function serverError(body: ApiErrorBody): string {
  if (!body.code) return body.error;
  const params = body.params ?? {};
  return i18n.t(`errors:server.${body.code}`, { ...params, context: params.detail !== undefined ? 'detail' : undefined, defaultValue: body.error });
}

type Notice = Extract<Block, { type: 'notice' }>;

function resetsText(params: MessageParams) {
  const ts = Number(params.resetsAt);
  return ts ? i18n.t('chat:notice.resets', { when: new Date(ts).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' }) }) : '';
}

/** A chat notice (interrupted, blocked, limits…) in the active language. */
export function noticeText(n: Pick<Notice, 'text' | 'code' | 'params'>): string {
  if (!n.code) return n.text;
  const p = n.params ?? {};
  switch (n.code) {
    case 'deniedCommand':
    case 'deniedTool': {
      const head = i18n.t(`chat:notice.${n.code}`, { tool: p.tool, defaultValue: n.text });
      return p.note ? `${head} ${i18n.t('chat:notice.yourNote', { note: p.note })}` : head;
    }
    case 'limitReached':
    case 'limitWarning': {
      const limit = i18n.t(`chat:notice.limit.${p.limit === 'fiveHour' ? 'fiveHour' : p.limit === 'weekly' ? 'weekly' : 'usage'}`);
      const head = i18n.t(`chat:notice.${n.code}`, { limit, percent: p.percent, defaultValue: n.text });
      const when = resetsText(p);
      return when ? `${head} ${when}` : head;
    }
    default:
      return i18n.t(`chat:notice.${n.code}`, { ...p, defaultValue: n.text });
  }
}

function duration(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return i18n.t('chat:task.duration.seconds', { s });
  const m = Math.floor(s / 60);
  if (m < 60) return i18n.t('chat:task.duration.minutes', { m, s: s % 60 });
  return i18n.t('chat:task.duration.hours', { h: Math.floor(m / 60), m: m % 60 });
}

/** "Agent “X” finished · 1m 47s" for an ended background agent or command. */
export function taskLineText(task: TaskLine, fallback: string): string {
  const known = ['completed', 'failed', 'killed', 'stopped'].includes(task.status);
  if (!known) return fallback;
  const status = task.status as 'completed' | 'failed' | 'killed' | 'stopped';
  const line = task.kind === 'task' || !task.label
    ? i18n.t(`chat:task.background.${status}`)
    : i18n.t(`chat:task.${task.kind}.${status}`, { label: task.label });
  return task.durationMs ? `${line} · ${duration(task.durationMs)}` : line;
}
