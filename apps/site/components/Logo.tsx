import Link from 'next/link';
import { Terminal } from 'lucide-react';

export function Logo({ size = 28, href = '/' }: { size?: number; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 font-display font-bold text-lg text-fg no-underline">
      <span
        className="inline-flex items-center justify-center rounded-lg bg-accent text-ink"
        style={{ width: size, height: size }}
      >
        <Terminal size={Math.round(size * 0.57)} strokeWidth={2.4} aria-hidden="true" />
      </span>
      CloudCC
    </Link>
  );
}
