import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { LoaderCircle, Terminal, TriangleAlert, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(' '); }

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center justify-center rounded-lg bg-accent text-bg shrink-0" style={{ width: size, height: size }}>
      <Terminal size={Math.round(size * 0.58)} strokeWidth={2.4} />
    </span>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-display font-bold text-[16px]">CloudCC</span>
    </span>
  );
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger' | 'outlineAccent';
const variants: Record<Variant, string> = {
  primary: 'bg-fg text-bg font-semibold hover:opacity-90 border border-transparent',
  secondary: 'bg-surface text-fg border border-line hover:bg-raised',
  ghost: 'bg-transparent text-soft border border-line2 hover:bg-surface hover:text-fg',
  accent: 'bg-accent text-bg font-semibold hover:brightness-110 border border-transparent',
  danger: 'bg-transparent text-danger border border-danger-line hover:bg-danger-bg',
  outlineAccent: 'bg-transparent text-accent border border-accent-line hover:bg-accent-bg',
};

export function Button({ variant = 'secondary', size = 'md', loading, className, children, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; loading?: boolean }) {
  const sz = size === 'sm' ? 'min-h-8 px-3 text-[12.5px]' : size === 'lg' ? 'min-h-12 px-5 text-[15px]' : 'min-h-10 px-4 text-[14px]';
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading}
      className={cx('inline-flex items-center justify-center gap-2 rounded-[10px] transition-colors whitespace-nowrap', sz, variants[variant], className)}>
      {loading && <LoaderCircle size={15} className="animate-spin" />}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, active, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest}
      className={cx('inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-line text-soft hover:text-fg hover:bg-surface transition-colors shrink-0', active && 'bg-raised text-fg', className)}>
      {children}
    </button>
  );
}

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return <LoaderCircle size={size} className={cx('animate-spin text-muted', className)} />;
}

export function Loading({ label }: { label?: string }) {
  const { t } = useTranslation();
  return <div className="flex items-center gap-3 text-muted text-sm p-8"><Spinner />{label ?? t('status.loading')}</div>;
}

export function ErrorNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="alert" className={cx('flex gap-2.5 items-start rounded-xl border border-danger-line bg-danger-bg px-4 py-3 text-[14px] text-del', className)}>
      <TriangleAlert size={17} className="mt-0.5 shrink-0" /><div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function Notice({ icon, children, className, tone = 'neutral' }: { icon?: ReactNode; children: ReactNode; className?: string; tone?: 'neutral' | 'accent' | 'ok' }) {
  const t = tone === 'accent' ? 'border-accent-line bg-accent-bg' : tone === 'ok' ? 'border-ok-line bg-ok-bg' : 'border-line bg-sunken';
  return <div className={cx('flex gap-3 items-start rounded-xl border px-4 py-3 text-[14px] leading-relaxed text-soft', t, className)}>{icon && <span className="mt-0.5 shrink-0">{icon}</span>}<div className="min-w-0">{children}</div></div>;
}

export function Card({ children, className, accent }: { children: ReactNode; className?: string; accent?: boolean }) {
  return <div className={cx('rounded-[14px] border bg-surface', accent ? 'border-accent' : 'border-line', className)}>{children}</div>;
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'ok' | 'accent' | 'info' | 'danger'; className?: string }) {
  const t = {
    neutral: 'text-soft border-line3',
    ok: 'text-ok border-ok-line',
    accent: 'text-accent border-accent-line',
    info: 'text-info border-info-line',
    danger: 'text-danger border-danger-line',
  }[tone];
  return <span className={cx('inline-flex items-center gap-1 text-[11.5px] border rounded-md px-1.5 py-px whitespace-nowrap', t, className)}>{children}</span>;
}

export function Dot({ color, pulse }: { color: string; pulse?: boolean }) {
  return <span className={cx('inline-block w-2 h-2 rounded-full shrink-0', pulse && 'animate-pulse')} style={{ background: color }} />;
}

export function TextInput({ label, hint, className, inputClassName, right, ...rest }:
  InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: ReactNode; inputClassName?: string; right?: ReactNode }) {
  return (
    <label className={cx('flex flex-col gap-2 text-[14px] text-soft', className)}>
      {label}
      <span className="flex items-center bg-surface border border-line2 rounded-[10px] transition-shadow focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-ring)]">
        <input {...rest} className={cx('flex-1 min-w-0 bg-transparent border-0 outline-none focus-visible:outline-none px-3.5 min-h-11 text-fg placeholder:text-dim', inputClassName)} />
        {right}
      </span>
      {hint && <span className="text-[12.5px] text-dim">{hint}</span>}
    </label>
  );
}

export function CheckRow({ checked, onChange, title, children, icon, accent, disabled }:
  { checked: boolean; onChange: (v: boolean) => void; title: ReactNode; children?: ReactNode; icon?: ReactNode; accent?: boolean; disabled?: boolean }) {
  return (
    <label className={cx('flex items-start gap-3.5 rounded-xl border bg-surface p-4 cursor-pointer', accent ? 'border-accent' : 'border-line2', disabled && 'opacity-60 cursor-not-allowed')}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="w-5 h-5 mt-0.5 accent-[var(--color-accent)] shrink-0" />
      {icon && <span className="mt-0.5 shrink-0 text-soft">{icon}</span>}
      <span className="flex-1 min-w-0"><span className="font-semibold text-fg">{title}</span>{children && <span className="block text-[13px] text-muted mt-0.5">{children}</span>}</span>
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cx('relative w-11 h-6 rounded-full transition-colors shrink-0', checked ? 'bg-accent' : 'bg-line3')}>
      <span className={cx('absolute top-0.5 w-5 h-5 rounded-full bg-fg transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-line3 rounded-[14px] px-6 py-10 text-center flex flex-col items-center gap-2 text-muted">
      {icon && <span className="text-dim mb-1">{icon}</span>}
      <div className="text-fg font-medium">{title}</div>
      {children && <div className="text-[14px] leading-relaxed max-w-md">{children}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, width = 440 }:
  { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; width?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input,textarea,button')?.focus(), 0);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open, onClose]);
  const { t } = useTranslation();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="w-full bg-panel border border-line rounded-t-2xl sm:rounded-2xl shadow-2xl" style={{ maxWidth: width }}>
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="m-0 text-[16px] font-semibold">{title}</h2>
          <IconButton label={t('actions.close')} onClick={onClose} className="border-0 w-9 h-9"><X size={18} /></IconButton>
        </div>
        <div className="px-5 pb-4 text-[14px] text-soft leading-relaxed">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 px-5 pb-5">{footer}</div>}
      </div>
    </div>
  );
}

/** Imperative confirm / prompt dialogs without window.confirm. */
export function useDialog() {
  const [state, setState] = useState<null | { title: string; body?: ReactNode; confirmLabel: string; danger?: boolean; input?: { value: string; placeholder?: string }; resolve: (v: string | boolean | null) => void }>(null);
  const [value, setValue] = useState('');
  const close = (v: string | boolean | null) => { state?.resolve(v); setState(null); };
  const confirm = (title: string, body?: ReactNode, opts: { confirmLabel?: string; danger?: boolean } = {}) =>
    new Promise<boolean>((resolve) => setState({ title, body, confirmLabel: opts.confirmLabel ?? i18n.t('common:actions.confirm'), danger: opts.danger, resolve: (v) => resolve(v === true) }));
  const prompt = (title: string, initial = '', opts: { confirmLabel?: string; placeholder?: string; body?: ReactNode } = {}) =>
    new Promise<string | null>((resolve) => {
      setValue(initial);
      setState({ title, body: opts.body, confirmLabel: opts.confirmLabel ?? i18n.t('common:actions.save'), input: { value: initial, placeholder: opts.placeholder }, resolve: (v) => resolve(typeof v === 'string' ? v : null) });
    });
  const element = (
    <Modal open={!!state} onClose={() => close(state?.input ? null : false)} title={state?.title ?? ''}
      footer={<>
        <Button variant="ghost" onClick={() => close(state?.input ? null : false)}>{i18n.t('common:actions.cancel')}</Button>
        <Button variant={state?.danger ? 'danger' : 'primary'} onClick={() => close(state?.input ? value : true)}>{state?.confirmLabel}</Button>
      </>}>
      {state?.body}
      {state?.input && (
        <form onSubmit={(e) => { e.preventDefault(); close(value); }} className="mt-2">
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={state.input.placeholder}
            className="w-full bg-surface border border-line2 rounded-[10px] px-3.5 min-h-11 text-fg outline-none focus:border-accent font-mono text-[13px]" />
        </form>
      )}
    </Modal>
  );
  return { confirm, prompt, element };
}

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 3500);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-raised border border-line2 rounded-xl px-4 py-2.5 text-[14px] shadow-2xl max-w-[90vw]">{message}</div>;
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return <div className="flex justify-between items-center px-2.5 py-1.5 text-[11px] tracking-[.08em] uppercase text-dim"><span>{children}</span>{right}</div>;
}
