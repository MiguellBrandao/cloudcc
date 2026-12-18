import { Lock } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import { type ShotName, shot } from '@/lib/shots';

type ShotProps = { locale: Locale; name: ShotName; alt: string; sizes: string; eager?: boolean; className?: string };

/** One screenshot of the app. Below the fold it loads lazily; width and height keep the layout from jumping. */
export function Shot({ locale, name, alt, sizes, eager = false, className = '' }: ShotProps) {
  const s = shot(locale, name);
  return (
    <img
      src={s.src}
      width={s.width}
      height={s.height}
      alt={alt}
      sizes={sizes}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      className={`block h-auto w-full ${className}`}
    />
  );
}

/** A desktop window around a screenshot: a hairline gradient edge, a title bar with the address, a deep shadow. */
export function Window({ children, url, className = '' }: { children: React.ReactNode; url?: string; className?: string }) {
  return (
    <div className={`rounded-[18px] bg-gradient-to-b from-white/[0.16] via-white/[0.06] to-white/[0.02] p-px shadow-[0_50px_120px_-30px_rgba(0,0,0,0.8)] ${className}`}>
      <div className="overflow-hidden rounded-[17px] bg-panel">
        {url !== undefined && (
          <div className="relative flex h-9 items-center gap-1.5 border-b border-white/[0.06] bg-[#121417] px-4 sm:h-10">
            <span className="h-[10px] w-[10px] rounded-full bg-[#ff5f57]/80" />
            <span className="h-[10px] w-[10px] rounded-full bg-[#febc2e]/80" />
            <span className="h-[10px] w-[10px] rounded-full bg-[#28c840]/80" />
            {url && (
              <span className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1.5 rounded-md bg-white/[0.04] px-3 py-1 font-mono text-[11.5px] text-faint sm:inline-flex">
                <Lock size={11} aria-hidden="true" /> {url}
              </span>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

/** A phone around a portrait screenshot. */
export function Phone({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[34px] bg-gradient-to-b from-[#2b2e33] to-[#16181b] p-[6px] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.85)] ring-1 ring-white/10 ${className}`}>
      <div className="overflow-hidden rounded-[28px] bg-ink">{children}</div>
    </div>
  );
}

/** The plain card a feature screenshot sits in: a subtle border, no glow, nothing cropped. */
export function Stage({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`relative rounded-[24px] border border-white/[0.07] bg-[#111316] p-[5%] ${className}`}>{children}</div>;
}
