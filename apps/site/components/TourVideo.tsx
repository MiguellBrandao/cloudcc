'use client';

import { useEffect, useRef, useState } from 'react';
import { PlayCircle, X } from 'lucide-react';

/** "Watch the tour" link in the hero: plays the product video in a dialog over the page. */
export function TourVideo({ label, close }: { label: string; close: string }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 text-muted hover:text-accent">
        <PlayCircle size={16} aria-hidden="true" /> {label}
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 sm:p-8"
          onClick={() => setOpen(false)}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={() => setOpen(false)}
            aria-label={close}
            className="absolute right-4 top-4 rounded-full p-2 text-muted hover:bg-white/10 hover:text-fg"
          >
            <X size={22} aria-hidden="true" />
          </button>
          <video
            src="/media/tour.mp4"
            poster="/media/tour-poster.jpg"
            controls
            autoPlay
            playsInline
            className="max-h-full w-full max-w-[1280px] rounded-xl border border-line-strong bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
