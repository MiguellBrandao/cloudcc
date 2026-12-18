import { Globe, Laptop, Scale, Server } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { Phone, Shot, Window } from './HomeShots';

const FACT_ICONS = [Scale, Server, Laptop, Globe];

/** Right under the hero: the real app in a large window, the same chat on a phone, and four plain facts. */
export function HomeShowcase({ locale, t }: { locale: Locale; t: Dict }) {
  return (
    <section className="relative isolate pb-[clamp(72px,9vw,120px)]">
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 min-[1800px]:max-w-[1480px]">
        <figure className="relative m-0 sm:mr-[6%] lg:mr-[7%]">
          <Window url="claude.yourdomain.com">
            <Shot locale={locale} name="hero-chat" alt={t.shots.hero} sizes="(min-width: 1800px) 1380px, (min-width: 1320px) 1180px, 92vw" eager />
          </Window>
          <div className="absolute -bottom-[9%] -right-[1%] w-[30%] sm:-right-[7.5%] sm:w-[21%] lg:w-[19%]">
            <Phone>
              <Shot locale={locale} name="phone-chat" alt={t.shots.phoneChat} sizes="(min-width: 1320px) 260px, 22vw" eager />
            </Phone>
          </div>
        </figure>
      </div>

      <ul className="mx-auto mt-[clamp(56px,8vw,96px)] flex w-full max-w-[1280px] list-none flex-wrap items-center justify-center gap-x-8 gap-y-3 px-6 text-[14px] text-muted">
        {t.facts.map((f, i) => {
          const Icon = FACT_ICONS[i];
          return (
            <li key={f} className="inline-flex items-center gap-2">
              <Icon size={15} className="text-accent" aria-hidden="true" /> {f}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
