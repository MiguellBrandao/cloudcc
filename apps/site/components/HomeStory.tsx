import { BellRing, Check, Code, FolderGit2, Languages, MessageSquare, Network, Power, Puzzle, ShieldCheck, Smartphone, SquareTerminal, Users } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { Phone, Shot, Stage, Window } from './HomeShots';

type Chapter = Dict['features']['agents'];

/** The words beside a screenshot: a small tag, a title, a paragraph and three ticks. */
function Words({ c, icon: Icon }: { c: Chapter; icon: typeof Network }) {
  return (
    <div className="flex max-w-[520px] flex-col gap-5">
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/30 bg-accent/[0.07] px-3 py-1 font-mono text-[12.5px] text-accent">
        <Icon size={14} aria-hidden="true" /> {c.tag}
      </span>
      <h3 className="m-0 text-balance font-display text-[clamp(30px,3.4vw,44px)] font-bold leading-[1.05] tracking-[-0.03em]">{c.title}</h3>
      <p className="m-0 text-[17px] leading-relaxed text-muted">{c.body}</p>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {c.points.map((p) => (
          <li key={p} className="flex items-start gap-3 text-[15.5px] text-fg/90">
            <span className="mt-[3px] inline-flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full bg-accent/15 text-accent">
              <Check size={12} strokeWidth={3} aria-hidden="true" />
            </span>
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One chapter: words on one side, the screenshot on the other; `flip` swaps the sides on large screens. */
function Row({ words, media, flip = false }: { words: React.ReactNode; media: React.ReactNode; flip?: boolean }) {
  return (
    <div className="cc-reveal grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
      <div className={`lg:col-span-5 ${flip ? 'lg:order-last lg:pl-4' : ''}`}>{words}</div>
      <div className="min-w-0 lg:col-span-7">{media}</div>
    </div>
  );
}

const MEDIA_SIZES = '(min-width: 1280px) 760px, (min-width: 1024px) 58vw, 92vw';

/** The feature story: alternating real screenshots and short text, then phones, then the smaller things in a list. */
export function HomeStory({ locale, t }: { locale: Locale; t: Dict }) {
  const f = t.features;
  const s = t.shots;
  const more = [
    { icon: MessageSquare, c: f.more.items.chat },
    { icon: Users, c: f.more.items.accounts },
    { icon: Languages, c: f.more.items.languages },
    { icon: ShieldCheck, c: f.more.items.security },
    { icon: Power, c: f.more.items.service },
    { icon: Code, c: f.more.items.open },
  ];
  return (
    <>
      <section id="features" className="mx-auto flex w-full max-w-[1280px] scroll-mt-24 flex-col gap-[clamp(88px,11vw,152px)] px-6 pb-[clamp(96px,12vw,160px)] sm:px-8">
        <header className="mx-auto flex max-w-[760px] flex-col items-center gap-4 text-center">
          <div className="font-mono text-[13px] text-accent">{f.eyebrow}</div>
          <h2 className="m-0 text-balance font-display text-[clamp(36px,5.4vw,64px)] font-bold leading-[1.02] tracking-[-0.035em]">{f.title}</h2>
          <p className="m-0 text-balance text-[clamp(17px,2vw,19px)] leading-relaxed text-muted">{f.lead}</p>
        </header>

        <Row
          words={<Words c={f.agents} icon={Network} />}
          media={
            <Stage className="flex items-center justify-center">
              <Window className="w-full max-w-[560px]">
                <Shot locale={locale} name="agent-map" alt={s.agents} sizes="(min-width: 1024px) 560px, 86vw" />
              </Window>
            </Stage>
          }
        />

        <Row
          flip
          words={<Words c={f.shell} icon={SquareTerminal} />}
          media={
            <Stage bleed>
              <Window url="" className="w-[118%]">
                <Shot locale={locale} name="terminal" alt={s.terminal} sizes={MEDIA_SIZES} />
              </Window>
            </Stage>
          }
        />

        <Row
          words={<Words c={f.code} icon={FolderGit2} />}
          media={
            <Stage className="pb-[18%]! pr-[4%]!">
              <Window className="w-[86%]">
                <Shot locale={locale} name="files" alt={s.files} sizes={MEDIA_SIZES} />
              </Window>
              <Window className="absolute bottom-[-16%] right-[-6%] w-[62%]">
                <Shot locale={locale} name="git" alt={s.git} sizes="(min-width: 1280px) 540px, 64vw" />
              </Window>
            </Stage>
          }
        />

        <Row
          flip
          words={<Words c={f.plugins} icon={Puzzle} />}
          media={
            <Stage bleed>
              <Window url="" className="w-[118%]">
                <Shot locale={locale} name="plugins" alt={s.plugins} sizes={MEDIA_SIZES} />
              </Window>
            </Stage>
          }
        />
      </section>

      {/* Phones: a full-bleed band, so the page changes pace here. */}
      <section className="relative isolate overflow-hidden border-y border-line bg-[linear-gradient(180deg,#0d0f11,#0a0b0c)]">
        <div aria-hidden="true" className="pointer-events-none absolute right-[-10%] top-1/2 -z-10 h-[120%] w-[70%] -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(240,136,62,0.13),transparent)]" />
        <div className="mx-auto grid w-full max-w-[1280px] items-center gap-14 px-6 py-[clamp(80px,10vw,136px)] sm:px-8 lg:grid-cols-12">
          <div className="cc-reveal lg:col-span-5">
            <Words c={f.phone} icon={Smartphone} />
          </div>
          <div className="cc-reveal relative flex items-start justify-center gap-[5%] lg:col-span-7">
            <Phone className="w-[44%] max-w-[290px]">
              <Shot locale={locale} name="phone-home" alt={s.phoneHome} sizes="(min-width: 1024px) 290px, 42vw" />
            </Phone>
            <Phone className="mt-[12%] w-[44%] max-w-[290px]">
              <Shot locale={locale} name="phone-chat" alt={s.phoneChat} sizes="(min-width: 1024px) 290px, 42vw" />
            </Phone>
            <span className="absolute left-1/2 top-[44%] hidden -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-[#1a1c20]/90 px-3.5 py-2 text-[13px] text-fg shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur sm:inline-flex" aria-hidden="true">
              <BellRing size={14} className="text-accent" /> {f.phone.points[0]}
            </span>
          </div>
        </div>
      </section>

      {/* The rest, as a plain list: no screenshots, no cards. */}
      <section className="mx-auto w-full max-w-[1280px] px-6 py-[clamp(88px,11vw,140px)] sm:px-8">
        <h2 className="m-0 mb-10 font-display text-[clamp(26px,3vw,34px)] font-bold tracking-[-0.02em]">{f.more.title}</h2>
        <div className="grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
          {more.map(({ icon: Icon, c: [title, body] }) => (
            <div key={title} className="flex gap-4 border-t border-line py-7">
              <Icon size={20} className="mt-0.5 flex-none text-accent" aria-hidden="true" />
              <div className="flex flex-col gap-1.5">
                <h3 className="m-0 text-[17px] font-semibold">{title}</h3>
                <p className="m-0 text-[15px] leading-relaxed text-muted">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
