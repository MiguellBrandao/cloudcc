'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Languages } from 'lucide-react';
import { LANG_KEY, type Locale, localePath, locales, nativeNames } from '@/i18n/config';

/**
 * Lists every language by its native name. Links keep the current page, so they also work without JS
 * and crawlers can follow them. A click remembers the choice, so the home page never redirects again.
 */
export function LanguageSwitcher({
  locale,
  path,
  label,
  up = false,
  className = '',
}: {
  locale: Locale;
  path: string;
  label: string;
  up?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function pick(e: React.MouseEvent<HTMLAnchorElement>, l: Locale) {
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {}
    if (location.hash) {
      e.preventDefault();
      location.href = localePath(l, path) + location.hash;
    }
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`${label}: ${nativeNames[locale]}`}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line-strong px-2.5 text-sm text-muted hover:border-accent hover:text-fg"
      >
        <Languages size={15} aria-hidden="true" />
        <span>{nativeNames[locale]}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <ul
          aria-label={label}
          className={`absolute right-0 z-50 max-h-[70vh] w-60 overflow-y-auto rounded-xl border border-line-strong bg-card p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.5)] ${
            up ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          {locales.map((l) => (
            <li key={l}>
              <a
                href={localePath(l, path)}
                hrefLang={l}
                lang={l}
                aria-current={l === locale ? 'true' : undefined}
                onClick={(e) => pick(e, l)}
                className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm hover:bg-raised ${
                  l === locale ? 'text-fg' : 'text-muted'
                }`}
              >
                {nativeNames[l]}
                {l === locale && <Check size={15} className="text-accent" aria-hidden="true" />}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
