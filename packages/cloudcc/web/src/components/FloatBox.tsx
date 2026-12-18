import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useIsMobile } from '../lib/useMedia';
import { cx } from './ui';
import i18n from '../i18n';

/**
 * One look for every floating panel, like the Claude extension in VS Code.
 * - composer: sits above the message box (the parent must be `relative`)
 * - center:   a modal over the page
 * - sidebar:  next to the bottom of the sidebar
 * On a phone every kind becomes a sheet that slides up from the bottom.
 */
export function FloatBox({ title, onClose, children, place = 'composer', width = 440, tall, footer, bodyClass, alignEnd }: {
  title?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  place?: 'composer' | 'center' | 'sidebar';
  width?: number;
  tall?: boolean;
  footer?: React.ReactNode;
  bodyClass?: string;
  /** composer: line the box up with the right edge (for controls on the right of the message box) */
  alignEnd?: boolean;
}) {
  const mobile = useIsMobile();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const header = title !== undefined && (
    <div className="flex items-center gap-2 pl-4 pr-2 pt-3 pb-2 shrink-0">
      <div className="flex-1 min-w-0 font-semibold text-[15px] text-fg">{title}</div>
      <button type="button" aria-label={i18n.t('common:actions.close')} onClick={onClose} className="w-8 h-8 rounded-md bg-transparent border-0 text-muted hover:text-fg hover:bg-hover inline-flex items-center justify-center"><X size={16} /></button>
    </div>
  );
  const card = (extra: string, style?: React.CSSProperties) => (
    <div ref={ref} role="dialog" aria-label={typeof title === 'string' ? title : undefined} style={style}
      className={cx('bg-panel border border-line2 shadow-[0_18px_48px_rgba(0,0,0,.45)] flex flex-col overflow-hidden', extra)}>
      {header}
      <div className={cx('flex flex-col min-h-0 flex-1', bodyClass)}>{children}</div>
      {footer && <div className="shrink-0 border-t border-line px-4 py-2.5">{footer}</div>}
    </div>
  );

  if (mobile) {
    return createPortal(
      <div className="fixed inset-0 z-[60] flex flex-col justify-end bg-black/55" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        {card('w-full rounded-t-2xl border-b-0 max-h-[86dvh] pb-[env(safe-area-inset-bottom)]')}
      </div>,
      document.body,
    );
  }
  if (place === 'center') {
    return createPortal(
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        {card(cx('w-full rounded-xl', tall ? 'max-h-[min(720px,86dvh)]' : 'max-h-[min(560px,80dvh)]'), { maxWidth: width })}
      </div>,
      document.body,
    );
  }
  if (place === 'sidebar') {
    return (
      <>
        <div className="fixed inset-0 z-[55]" onMouseDown={onClose} />
        {card('fixed z-[56] left-[252px] bottom-3 rounded-xl max-h-[min(560px,80dvh)]', { width })}
      </>
    );
  }
  return card(cx('absolute bottom-full mb-2 z-30 rounded-xl', alignEnd ? 'right-0' : 'left-0', tall ? 'max-h-[min(580px,70dvh)]' : 'max-h-[min(480px,62dvh)]'), { width: `min(${width}px, 100%)` });
}
