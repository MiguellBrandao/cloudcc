import { useState } from 'react';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import type { EffortLevel, MetaResponse } from '@shared/api';
import { FloatBox } from '../FloatBox';
import { cx } from '../ui';
import { useTranslation } from 'react-i18next';
import i18n from '../../i18n';

/** The effort level's name in the active language. */
export function effortLabel(e: EffortLevel): string { return i18n.t(`chat:effort.${e}`); }
const ALL_EFFORTS: EffortLevel[] = ['low', 'medium', 'high', 'xhigh', 'max'];

/** Model ids with and without a date suffix name the same model. */
const same = (a: string, b: string) => a === b || a.replace(/-\d{8}$/, '') === b.replace(/-\d{8}$/, '');

/** What the model button shows: "Default", a known label, or the bare id. */
export function modelLabelFor(model: string, meta?: MetaResponse) {
  if (!model) return i18n.t('chat:modelMenu.default');
  return meta?.models.find((m) => same(m.value, model))?.label ?? model.replace(/^claude-/, '');
}

/**
 * The model picker, laid out like the model menu of the Claude extension for VS Code:
 * Default, the main models with a line each, "More models", then effort and Ultracode.
 */
export function ModelMenu({ meta, model, onModel, effort, onEffort, ultracode, onUltracode, onClose }: {
  meta: MetaResponse;
  /** '' = Claude Code's default model */
  model: string;
  onModel: (m: string) => void;
  effort: EffortLevel;
  onEffort: (e: EffortLevel) => void;
  ultracode: boolean;
  onUltracode: (u: boolean) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation(['chat', 'common']);
  const main = meta.models.filter((m) => !m.more);
  const more = meta.models.filter((m) => m.more);
  // a session that runs on a model the list does not name still shows it, under "More models"
  if (model && !meta.models.some((m) => same(m.value, model))) more.push({ value: model, label: model.replace(/^claude-/, ''), note: t('modelMenu.usedBySession'), more: true });
  const [showMore, setShowMore] = useState(() => more.some((m) => same(m.value, model)));
  const pick = (v: string) => { onModel(v); onClose(); };
  const first = main[0];

  return (
    <FloatBox title={<span className="text-[13px] font-medium text-muted">{t('modelMenu.title')}</span>} onClose={onClose} width={360}>
      <div className="overflow-y-auto px-1.5 pb-1.5" role="listbox" aria-label={t('modelMenu.title')}>
        <ModelRow label={t('modelMenu.defaultRecommended')} note={first ? `${first.label} · ${first.note}` : t('modelMenu.claudePicks')} selected={model === ''} onClick={() => pick('')} />
        {main.map((m) => <ModelRow key={m.value} label={m.label} note={m.note} selected={!!model && same(m.value, model)} onClick={() => pick(m.value)} />)}
        {more.length > 0 && (
          <>
            <button type="button" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore}
              className="w-full flex items-center gap-2 px-2.5 min-h-9 rounded-lg border-0 bg-transparent hover:bg-hover text-soft text-[13.5px] text-left">
              <span className="flex-1">{t('modelMenu.moreModels')}</span>{showMore ? <ChevronDown size={15} className="text-muted" /> : <ChevronRight size={15} className="text-muted" />}
            </button>
            {showMore && more.map((m) => <ModelRow key={m.value} label={m.label} note={m.note} selected={same(m.value, model)} onClick={() => pick(m.value)} indent />)}
          </>
        )}
        <div className="border-t border-line my-1.5 mx-1" />
        <div className="flex items-center gap-3 px-2.5 min-h-10">
          <span className="flex-1 text-[14px] text-fg">{t('modelMenu.effort')} <span className="text-muted">({effortLabel(effort)})</span></span>
          <EffortSlider value={effort} efforts={meta.efforts} onChange={onEffort} />
        </div>
        <div className="flex items-center gap-3 px-2.5 min-h-10" title={t('modelMenu.ultracodeHint')}>
          <span className="flex-1 text-[14px] text-fg">Ultracode</span>
          <Toggle on={ultracode} onChange={onUltracode} label="Ultracode" />
        </div>
      </div>
    </FloatBox>
  );
}

function ModelRow({ label, note, selected, onClick, indent }: { label: string; note: string; selected: boolean; onClick: () => void; indent?: boolean }) {
  return (
    <button type="button" role="option" aria-selected={selected} onClick={onClick}
      className={cx('w-full flex items-center gap-3 px-2.5 py-1.5 min-h-12 rounded-lg border-0 text-left', selected ? 'bg-raised' : 'bg-transparent hover:bg-hover', indent && 'pl-5')}>
      <span className="flex-1 min-w-0 flex flex-col">
        <span className="text-[14px] text-fg leading-snug">{label}</span>
        <span className="text-[12.5px] text-muted leading-snug truncate">{note}</span>
      </span>
      <Check size={16} className={cx('shrink-0 text-fg', !selected && 'invisible')} />
    </button>
  );
}

/** A compact pill: small dots per level, the current one a larger white knob, the ones before it blue. */
export function EffortSlider({ value, efforts, onChange }: { value: EffortLevel; efforts?: EffortLevel[]; onChange: (e: EffortLevel) => void }) {
  const { t } = useTranslation(['chat', 'common']);
  const list = efforts?.length ? efforts : ALL_EFFORTS;
  const idx = list.indexOf(value);
  return (
    <span role="radiogroup" aria-label={t('modelMenu.effort')} className="inline-flex items-center bg-bg border border-line2 rounded-full px-1 h-6 shrink-0">
      {list.map((e, i) => (
        <button key={e} type="button" role="radio" aria-checked={i === idx} aria-label={effortLabel(e)} title={effortLabel(e)}
          onMouseDown={(ev) => { ev.preventDefault(); ev.stopPropagation(); }}
          onClick={(ev) => { ev.stopPropagation(); onChange(e); }}
          className="w-[18px] h-full inline-flex items-center justify-center bg-transparent border-0 p-0 cursor-pointer group">
          <span className={cx('rounded-full transition-all',
            i === idx ? 'w-3.5 h-3.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,.25),0_1px_3px_rgba(0,0,0,.4)]'
              : i < idx ? 'w-1.5 h-1.5 bg-info' : 'w-1.5 h-1.5 bg-line3 group-hover:bg-muted')} />
        </button>
      ))}
    </span>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cx('relative shrink-0 w-9 h-5 rounded-full border-0 p-0 transition-colors', on ? 'bg-info' : 'bg-line3')}>
      <span className={cx('absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-[left]', on ? 'left-[18px]' : 'left-0.5')} />
    </button>
  );
}
