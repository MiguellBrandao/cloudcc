import type { Dict } from '@/i18n/dict/en';

/** How it works: three steps on one rail, each with the few terminal lines it prints. */
export function HomeSteps({ t }: { t: Dict['how'] }) {
  const steps = [
    {
      title: t.run.title,
      body: t.run.body,
      term: (
        <>
          <span className="text-dim">$</span> <span className="text-fg">npx cloudcc</span>
          <br />
          <span className="text-ok">✓</span> {t.run.found}
          <br />
          <span className="text-ok">✓</span> {t.run.listening}
          <br />
          <span className="text-accent">→</span> {t.run.opening}
        </>
      ),
    },
    {
      title: t.setup.title,
      body: t.setup.body,
      term: (
        <>
          <span className="text-fg">localhost:4317/setup</span>
          <br />
          <span className="text-ok">✓</span> {t.setup.account}
          <br />
          <span className="text-ok">✓</span> {t.setup.github}
          <br />
          <span className="text-faint">–</span> {t.setup.twoFactor}
        </>
      ),
    },
    {
      title: t.always.title,
      body: t.always.body,
      term: (
        <>
          <span className="text-ok">✓</span> launchd · Task Scheduler · systemd
          <br />
          <span className="text-ok">✓</span> {t.always.login}
          <br />
          <span className="text-ok">✓</span> https://claude.yourdomain.com
        </>
      ),
    },
  ];
  return (
    <section id="how" className="mx-auto w-full max-w-[1280px] scroll-mt-24 px-6 pb-[clamp(96px,12vw,160px)] sm:px-8">
      <div className="flex max-w-[720px] flex-col gap-4">
        <div className="font-mono text-[13px] text-accent">{t.eyebrow}</div>
        <h2 className="m-0 text-balance font-display text-[clamp(34px,5vw,56px)] font-bold leading-[1.04] tracking-[-0.035em]">{t.title}</h2>
      </div>
      <ol className="relative m-0 mt-14 grid list-none gap-12 p-0 lg:grid-cols-3 lg:gap-10">
        {/* the rail joining the three numbers */}
        <span aria-hidden="true" className="absolute left-[19px] top-10 bottom-10 w-px bg-gradient-to-b from-accent/60 via-line-strong to-transparent lg:left-10 lg:right-10 lg:top-[19px] lg:bottom-auto lg:h-px lg:w-auto lg:bg-gradient-to-r" />
        {steps.map((s, i) => (
          <li key={s.title} className="cc-reveal relative flex flex-col gap-5 pl-16 lg:pl-0">
            <span className="absolute left-0 top-0 inline-flex h-10 w-10 items-center justify-center rounded-full border border-accent/50 bg-ink font-mono text-[15px] font-semibold text-accent shadow-[0_0_30px_rgba(240,136,62,0.25)] lg:static">
              {i + 1}
            </span>
            <div className="flex flex-col gap-2">
              <h3 className="m-0 text-[19px] font-semibold">{s.title.replace(/^\d+\.\s*/, '')}</h3>
              <p className="m-0 text-[15.5px] leading-relaxed text-muted">{s.body}</p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#0c0d0f] px-5 py-4 font-mono text-[12.5px] leading-[1.9] text-muted">{s.term}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
