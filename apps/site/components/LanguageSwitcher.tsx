'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { LANG_KEY, type Locale, flags, localePath, locales, nativeNames } from '@/i18n/config';

function Flag({ locale, size }: { locale: Locale; size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={flags[locale]} alt="" width={size} height={size} className="block flex-none rounded-full ring-1 ring-white/10" />
  );
}

/** Remembers the choice, so the home page never redirects again, and keeps the #section when there is one. */
function pick(e: React.MouseEvent<HTMLAnchorElement>, l: Locale, path: string) {
  try {
    localStorage.setItem(LANG_KEY, l);
  } catch {}
  if (location.hash) {
    e.preventDefault();
    location.href = localePath(l, path) + location.hash;
  }
}

/**
 * The language picker. `dropdown` (header and footer): a round flag button that opens a list of every language
 * with its flag and native name. `grid` (phone menu): every language laid out at once. Both are plain links to the
 * same page in another language, so they work without JS and crawlers can follow them.
 */
export function LanguageSwitcher({
  locale,
  path,
  label,
  variant = 'dropdown',
  up = false,
  showName = false,
  className = '',
}: {
  locale: Locale;
  path: string;
  label: string;
  variant?: 'dropdown' | 'grid';
  up?: boolean;
  /** Show the current language's name next to its flag (footer). */
  showName?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const items = () => Array.from(ref.current?.querySelectorAll<HTMLAnchorElement>('[data-lang-item]') ?? []);

  useEffect(() => {
    if (!open) return;
    // Focus the current language when the list opens from the keyboard or a click.
    const all = items();
    (all.find((a) => a.getAttribute('aria-current')) ?? all[0])?.focus();
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function onListKey(e: React.KeyboardEvent) {
    const all = items();
    const i = all.indexOf(document.activeElement as HTMLAnchorElement);
    let next = -1;
    if (e.key === 'ArrowDown') next = (i + 1) % all.length;
    else if (e.key === 'ArrowUp') next = (i - 1 + all.length) % all.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = all.length - 1;
    else if (e.key === 'Tab') setOpen(false);
    if (next >= 0) {
      e.preventDefault();
      all[next]?.focus();
    }
  }

  if (variant === 'grid') {
    return (
      <nav aria-label={label} className={className}>
        <div className="mb-2.5 text-xs uppercase tracking-[.08em] text-faint">{label}</div>
        <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
          {locales.map((l) => (
            <li key={l}>
              <a
                href={localePath(l, path)}
                hrefLang={l}
                lang={l}
                aria-current={l === locale ? 'true' : undefined}
                onClick={(e) => pick(e, l, path)}
                className={`flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 text-[13.5px] leading-snug focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  l === locale ? 'border-accent bg-card font-semibold text-fg' : 'border-line-strong text-muted'
                }`}
              >
                <Flag locale={l} size={20} />
                <span className="min-w-0">{nativeNames[l]}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${nativeNames[locale]}`}
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border py-1.5 pl-1.5 pr-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
          open ? 'border-line-strong bg-card text-fg' : 'border-transparent text-muted hover:border-line-strong hover:bg-card hover:text-fg'
        }`}
      >
        <Flag locale={locale} size={22} />
        {showName && <span className="pl-0.5">{nativeNames[locale]}</span>}
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <ul
        id={listId}
        hidden={!open}
        aria-label={label}
        onKeyDown={onListKey}
        className={`absolute right-0 z-50 m-0 max-h-[70vh] w-64 list-none overflow-y-auto rounded-2xl border border-line-strong bg-card p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] ${
          up ? 'bottom-full mb-2 origin-bottom-right' : 'top-full mt-2 origin-top-right'
        }`}
      >
        {locales.map((l) => (
          <li key={l}>
            <a
              data-lang-item
              href={localePath(l, path)}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? 'true' : undefined}
              onClick={(e) => pick(e, l, path)}
              className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-[14px] outline-none hover:bg-raised focus-visible:bg-raised focus-visible:ring-2 focus-visible:ring-accent ${
                l === locale ? 'font-semibold text-fg' : 'text-muted hover:text-fg'
              }`}
            >
              <Flag locale={l} size={22} />
              <span className="min-w-0 flex-1 truncate">{nativeNames[l]}</span>
              {l === locale && <Check size={16} className="flex-none text-accent" aria-hidden="true" />}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
