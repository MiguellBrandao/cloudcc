// Real screenshots of the app, taken with demo data, in public/screenshots (WebP).
import type { Locale } from '@/i18n/config';

const SIZES = {
  'hero-chat': [2400, 1500],
  'phone-chat': [780, 1688],
  'phone-home': [780, 1688],
  'agent-map': [1120, 1028],
  terminal: [1800, 1176],
  git: [1800, 1397],
  files: [1800, 1397],
  plugins: [1800, 1397],
  remote: [1800, 854],
} as const;

export type ShotName = keyof typeof SIZES;

/** Shots that also exist with the app in European Portuguese. */
const LOCALIZED: Partial<Record<Locale, ShotName[]>> = {
  'pt-PT': ['hero-chat', 'phone-chat', 'phone-home', 'agent-map'],
};

export function shot(locale: Locale, name: ShotName) {
  const suffix = LOCALIZED[locale]?.includes(name) ? `-${locale}` : '';
  const [width, height] = SIZES[name];
  return { src: `/screenshots/${name}${suffix}.webp`, width, height };
}
