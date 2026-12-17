import { Apple, SquareTerminal } from 'lucide-react';
import type { DesktopOs } from '@/lib/download';

/** A small mark for each system (lucide has no brand logos, so Windows is drawn here). */
export function OsIcon({ os, size = 18, className = '' }: { os: DesktopOs; size?: number; className?: string }) {
  if (os === 'mac') return <Apple size={size} className={className} aria-hidden="true" />;
  if (os === 'linux') return <SquareTerminal size={size} className={className} aria-hidden="true" />;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M3 5.1 10.4 4v7.3H3zM11.4 3.9 21 2.5v8.8h-9.6zM3 12.7h7.4V20L3 18.9zM11.4 12.7H21v8.8l-9.6-1.4z" />
    </svg>
  );
}
