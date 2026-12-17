import { useMemo, useState } from 'react';
import { Check, MessageCircleQuestion } from 'lucide-react';
import type { PendingPermission } from '../../lib/useChatSocket';
import { cx } from '../ui';
import { useTranslation } from 'react-i18next';

interface Option { label: string; description?: string; preview?: string }
interface Question { question: string; header?: string; options: Option[]; multiSelect?: boolean }

const OTHER = '\u0000other';
// What Claude Code sends when a question got no answer; the model reads it as "no preference".
const NO_ANSWER = '[No preference]';

/**
 * Claude asking the user something (AskUserQuestion), like the VS Code extension: one or more questions with
 * choices, a free "Other" answer, and Skip. Not an action to approve.
 */
export function QuestionCard({ req, onAnswer }: { req: PendingPermission; onAnswer: (answers: Record<string, string>, notes?: Record<string, string>) => void }) {
  const { t } = useTranslation(['chat', 'common']);
  const questions = useMemo(() => (Array.isArray(req.input.questions) ? (req.input.questions as Question[]) : []), [req.input.questions]);
  const [tab, setTab] = useState(0);
  const [picked, setPicked] = useState<Record<number, string[]>>({});
  const [other, setOther] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});

  if (!questions.length) {
    return <div className="rounded-xl border border-line2 bg-surface px-4 py-3 text-[14px] text-muted">{t('question.unreadable')}</div>;
  }

  const answerOf = (i: number) => {
    const sel = picked[i] ?? [];
    const parts = sel.filter((x) => x !== OTHER);
    if (sel.includes(OTHER) && other[i]?.trim()) parts.push(other[i].trim());
    return parts.join(', ');
  };
  const done = questions.every((_, i) => answerOf(i));
  const toggle = (i: number, label: string) => setPicked((p) => {
    const cur = p[i] ?? [];
    if (!questions[i].multiSelect) return { ...p, [i]: [label] };
    return { ...p, [i]: cur.includes(label) ? cur.filter((x) => x !== label) : [...cur, label] };
  });
  const submit = (skip = false) => {
    const answers: Record<string, string> = {};
    const n: Record<string, string> = {};
    questions.forEach((q, i) => {
      answers[q.question] = skip ? NO_ANSWER : answerOf(i) || NO_ANSWER;
      if (!skip && notes[i]?.trim()) n[q.question] = notes[i].trim();
    });
    onAnswer(answers, Object.keys(n).length ? n : undefined);
  };
  const choose = (i: number, label: string) => {
    toggle(i, label);
    // a single choice moves on to the next unanswered question
    if (!questions[i].multiSelect && label !== OTHER && i < questions.length - 1) setTab(i + 1);
  };

  const q = questions[tab];
  const sel = picked[tab] ?? [];
  const focusedPreview = q.options.find((o) => sel.includes(o.label) && o.preview)?.preview;

  return (
    <div className="rounded-xl border border-line2 bg-surface overflow-hidden shadow-[0_8px_28px_rgba(0,0,0,.25)]" role="group" aria-label={t('question.title', { count: 1 })}>
      <div className="h-[3px] bg-info" />
      <div className="px-4 pt-3.5 pb-3 flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-info-bg text-info inline-flex items-center justify-center shrink-0"><MessageCircleQuestion size={16} /></span>
          <span className="text-[14.5px] font-semibold text-fg flex-1">{t('question.title', { count: questions.length })}</span>
        </div>

        {questions.length > 1 && (
          <div className="flex flex-wrap gap-1.5" role="tablist">
            {questions.map((x, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === tab} onClick={() => setTab(i)}
                className={cx('inline-flex items-center gap-1.5 rounded-full px-3 min-h-8 text-[12.5px] border', i === tab ? 'border-info text-fg bg-info-bg' : 'border-line2 text-muted bg-transparent hover:text-fg')}>
                {answerOf(i) && <Check size={12} className="text-ok" />}{x.header || t('question.numbered', { n: i + 1 })}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <div className="text-[15px] text-fg leading-snug">{q.question}</div>
          {q.multiSelect && <div className="text-[12px] text-dim -mt-1">{t('question.pickMany')}</div>}
          <div className="flex flex-col gap-1.5" role={q.multiSelect ? 'group' : 'radiogroup'} aria-label={q.question}>
            {q.options.map((o, j) => {
              const on = sel.includes(o.label);
              return (
                <button key={j} type="button" role={q.multiSelect ? 'checkbox' : 'radio'} aria-checked={on} onClick={() => choose(tab, o.label)}
                  className={cx('w-full flex items-start gap-3 text-left rounded-lg border px-3 py-2.5', on ? 'border-info bg-info-bg' : 'border-line2 bg-transparent hover:border-line3 hover:bg-hover')}>
                  <span className={cx('mt-0.5 w-5 h-5 shrink-0 inline-flex items-center justify-center text-[11px] font-mono border', q.multiSelect ? 'rounded-md' : 'rounded-full',
                    on ? 'border-info bg-info text-bg' : 'border-line3 text-dim')}>{on ? <Check size={12} strokeWidth={3} /> : j + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-[14px] text-fg font-medium">{o.label}</span>
                    {o.description && <span className="block text-[13px] text-muted leading-snug mt-0.5">{o.description}</span>}
                  </span>
                </button>
              );
            })}
            <div className={cx('rounded-lg border px-3 py-2', sel.includes(OTHER) ? 'border-info bg-info-bg' : 'border-line2')}>
              <label className="flex items-center gap-3">
                <span className={cx('w-5 h-5 shrink-0 inline-flex items-center justify-center text-[11px] border', q.multiSelect ? 'rounded-md' : 'rounded-full', sel.includes(OTHER) ? 'border-info bg-info text-bg' : 'border-line3 text-dim')}>
                  {sel.includes(OTHER) ? <Check size={12} strokeWidth={3} /> : '…'}
                </span>
                <input value={other[tab] ?? ''} placeholder={t('question.other')}
                  onFocus={() => { if (!sel.includes(OTHER)) toggle(tab, OTHER); }}
                  onChange={(e) => { setOther((x) => ({ ...x, [tab]: e.target.value })); if (!sel.includes(OTHER)) toggle(tab, OTHER); }}
                  onKeyDown={(e) => { if (e.key === 'Enter' && done) { e.preventDefault(); submit(); } }}
                  className="flex-1 min-w-0 bg-transparent border-0 outline-none focus-visible:outline-none text-[14px] text-fg placeholder:text-dim min-h-7" />
              </label>
            </div>
          </div>
          {focusedPreview && <pre className="m-0 rounded-lg bg-deep border border-line px-3 py-2.5 font-mono text-[12.5px] text-soft whitespace-pre-wrap max-h-[260px] overflow-y-auto">{focusedPreview}</pre>}
          {sel.length > 0 && (
            <input value={notes[tab] ?? ''} onChange={(e) => setNotes((x) => ({ ...x, [tab]: e.target.value }))} placeholder={t('question.note')}
              className="bg-bg border border-line2 rounded-lg px-3 min-h-9 text-[13.5px] text-fg outline-none focus:border-info" />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 max-[899px]:grid max-[899px]:grid-cols-2">
          <button type="button" disabled={!done} onClick={() => submit()}
            className="bg-accent text-white border-0 rounded-[10px] px-5 min-h-10 max-[899px]:min-h-12 text-[14px] font-semibold hover:brightness-110 disabled:opacity-45">
            {questions.length > 1 && !done ? t('question.answerAll', { count: questions.length }) : t('question.send')}
          </button>
          <button type="button" onClick={() => submit(true)}
            className="min-[900px]:ml-auto bg-transparent text-soft hover:text-fg border border-line2 rounded-[10px] px-4 min-h-10 max-[899px]:min-h-12 text-[14px]">{t('question.skip')}</button>
        </div>
      </div>
    </div>
  );
}
