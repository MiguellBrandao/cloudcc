import Link from 'next/link';
import {
  BookOpen,
  ChevronRight,
  FileCode,
  Folder,
  FolderOpen,
  GitBranch,
  Globe,
  Lock,
  MessageSquare,
  Server,
  ShieldCheck,
  Smartphone,
  Star,
  Terminal,
  Wifi,
} from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { DownloadButton } from '@/components/DownloadButton';
import { InstallBox } from '@/components/InstallBox';
import { GITHUB, type Locale, localePath } from '@/i18n/config';
import { getDict } from '@/i18n';
import { DESKTOP_RELEASED } from '@/lib/download';

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-[13px] text-accent">{children}</div>;
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="m-0 font-display text-[clamp(34px,5vw,52px)] font-bold leading-[1.05] tracking-[-0.03em]">{children}</h2>;
}

export function HomePage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const docsHref = localePath(locale, '/docs/');
  const features = [
    { icon: MessageSquare, c: t.features.chat },
    { icon: Terminal, c: t.features.shell },
    { icon: FolderOpen, c: t.features.projects },
    { icon: FileCode, c: t.features.files },
    { icon: GitBranch, c: t.features.git },
    { icon: Smartphone, c: t.features.phone },
  ];
  const steps = [
    {
      title: t.how.run.title,
      body: t.how.run.body,
      term: (
        <>
          <span className="text-dim">$</span> <span className="text-fg">npx cloudcc</span>
          <br />
          <span className="text-ok">✓</span> {t.how.run.found}
          <br />
          <span className="text-ok">✓</span> {t.how.run.listening}
          <br />
          <span className="text-accent">→</span> {t.how.run.opening}
        </>
      ),
    },
    {
      title: t.how.setup.title,
      body: t.how.setup.body,
      term: (
        <>
          localhost:4317/setup
          <br />
          <span className="text-ok">✓</span> {t.how.setup.account}
          <br />
          <span className="text-ok">✓</span> {t.how.setup.github}
          <br />
          <span className="text-faint">–</span> {t.how.setup.twoFactor}
        </>
      ),
    },
    {
      title: t.how.always.title,
      body: t.how.always.body,
      term: (
        <>
          <span className="text-ok">✓</span> launchd · Task Scheduler · systemd
          <br />
          <span className="text-ok">✓</span> {t.how.always.login}
          <br />
          <span className="text-ok">✓</span> https://claude.yourdomain.com
        </>
      ),
    },
  ];
  const remote = [
    { icon: Wifi, c: t.remote.lan, tag: t.remote.free, hl: false },
    { icon: ShieldCheck, c: t.remote.tailscale, tag: t.remote.free, hl: false },
    { icon: Globe, c: t.remote.domain, tag: t.remote.recommended, hl: true },
    { icon: Server, c: t.remote.proxy, tag: t.remote.manual, hl: false },
  ];
  return (
    <div className="min-h-screen bg-ink text-fg">
      <Header locale={locale} path="/" t={t.nav} />

      {/* HERO */}
      <section className="mx-auto flex max-w-[1200px] flex-col items-center gap-7 px-6 pb-[72px] pt-[clamp(64px,10vw,104px)] text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#26292e] px-3.5 py-1.5 font-mono text-[13px] text-muted">
          {t.hero.badge}
        </div>
        <h1 className="m-0 max-w-[1000px] font-display text-[clamp(44px,8vw,88px)] font-bold leading-[0.98] tracking-[-0.04em]">
          {t.hero.title1}
          <br />
          <span className="text-accent">{t.hero.title2}</span>
        </h1>
        <p className="m-0 max-w-[640px] text-[clamp(17px,2.2vw,20px)] leading-[1.55] text-muted">
          {t.hero.lead}
        </p>
        {DESKTOP_RELEASED ? (
          <>
            <DownloadButton locale={locale} t={t.download} variant="hero" />
            <div className="mt-2 flex w-full flex-col items-center gap-2.5">
              <div className="text-[13px] text-faint">{t.download.devs}</div>
              <InstallBox t={t.install} />
            </div>
          </>
        ) : (
          <>
            <InstallBox t={t.install} />
            <DownloadButton locale={locale} t={t.download} variant="hero" />
          </>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href={docsHref}
            className="inline-flex min-h-12 items-center gap-2 rounded-[10px] bg-fg px-5 text-[15px] font-semibold text-ink hover:bg-white"
          >
            <BookOpen size={17} aria-hidden="true" /> {t.hero.docs}
          </Link>
          <a
            href={GITHUB}
            className="inline-flex min-h-12 items-center gap-2 rounded-[10px] border border-line-strong px-5 text-[15px] font-semibold text-fg hover:border-accent"
          >
            <Star size={17} aria-hidden="true" /> GitHub
          </a>
        </div>
      </section>

      {/* PRODUCT SHOT */}
      <section className="mx-auto max-w-[1200px] px-6 pb-28">
        <div className="overflow-hidden rounded-2xl border border-[#26292e] bg-panel shadow-[0_40px_120px_rgba(240,136,62,0.10)]">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3.5">
            <span className="h-[11px] w-[11px] rounded-full bg-[#33373d]" />
            <span className="h-[11px] w-[11px] rounded-full bg-[#33373d]" />
            <span className="h-[11px] w-[11px] rounded-full bg-[#33373d]" />
            <span className="ml-3 inline-flex items-center gap-1.5 font-mono text-xs text-faint">
              <Lock size={12} aria-hidden="true" /> claude.yourdomain.com
            </span>
          </div>
          <div className="flex min-h-[440px] flex-wrap">
            <div className="hidden flex-[0_0_240px] flex-col gap-1 border-r border-line p-4 text-[13px] md:flex">
              <div className="px-2 py-1.5 text-[11px] uppercase tracking-[.08em] text-faint">{t.mock.projects}</div>
              <div className="flex items-center gap-2 rounded-lg bg-raised px-2.5 py-2">
                <Folder size={14} className="text-faint" aria-hidden="true" /> acme-store
              </div>
              <div className="flex items-center gap-2 px-2.5 py-2 text-muted">
                <Folder size={14} className="text-faint" aria-hidden="true" /> pixel-blog
              </div>
              <div className="flex items-center gap-2 px-2.5 py-2 text-muted">
                <Folder size={14} className="text-faint" aria-hidden="true" /> weather-api
              </div>
              <div className="px-2 pb-1.5 pt-3.5 text-[11px] uppercase tracking-[.08em] text-faint">{t.mock.running}</div>
              <div className="flex items-center gap-2 px-2.5 py-2 text-muted">
                <span className="h-2 w-2 rounded-full bg-ok" />
                {t.mock.task}
              </div>
            </div>
            <div className="flex flex-[999_1_320px] flex-col gap-4 p-6 text-left text-sm leading-relaxed">
              <div className="max-w-[80%] self-end rounded-xl bg-raised px-4 py-3">
                {t.mock.user}
              </div>
              <div className="max-w-[85%] text-[#c9cbcf]">{t.mock.claude}</div>
              <div className="rounded-[10px] border border-line bg-card px-3.5 py-3 font-mono text-xs leading-[1.8] text-muted">
                <span className="text-ok">✓ Edit</span> src/lib/payments.ts <span className="text-ok">+18</span> <span className="text-bad">−1</span>
                <br />
                <span className="text-ok">✓ Bash</span> pnpm test · {t.mock.passed}
              </div>
              <div className="mt-auto flex flex-wrap justify-between gap-2 rounded-xl border border-line-strong px-3.5 py-3 text-faint">
                <span>{t.mock.composer}</span>
                <span className="font-mono text-xs">Opus 5.5 · Auto · 38%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="mx-auto flex max-w-[1200px] scroll-mt-20 flex-col gap-10 px-6 pb-28">
        <div className="flex max-w-[720px] flex-col gap-3.5">
          <Eyebrow>{t.features.eyebrow}</Eyebrow>
          <H2>{t.features.title}</H2>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-px overflow-hidden rounded-2xl border border-line bg-line">
          {features.map(({ icon: Icon, c: [title, body] }) => (
            <div key={title} className="flex flex-col gap-3 bg-ink p-7">
              <Icon size={22} className="text-accent" aria-hidden="true" />
              <div className="text-lg font-semibold">{title}</div>
              <div className="text-[15px] leading-relaxed text-muted">{body}</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="mx-auto flex max-w-[1200px] scroll-mt-20 flex-col gap-10 px-6 pb-28">
        <div className="flex max-w-[720px] flex-col gap-3.5">
          <Eyebrow>{t.how.eyebrow}</Eyebrow>
          <H2>{t.how.title}</H2>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
          {steps.map((s) => (
            <div key={s.title} className="flex flex-col gap-3.5">
              <div className="rounded-xl border border-line bg-card px-5 py-4 text-left font-mono text-[13px] leading-[1.8] text-muted">{s.term}</div>
              <div className="text-[17px] font-semibold">{s.title}</div>
              <div className="text-[15px] leading-relaxed text-muted">{s.body}</div>
            </div>
          ))}
        </div>
      </section>

      {/* REMOTE */}
      <section id="remote" className="mx-auto max-w-[1200px] scroll-mt-20 px-6 pb-28">
        <div className="flex flex-wrap items-center gap-10 rounded-[20px] border border-[#26292e] bg-panel p-[clamp(24px,5vw,56px)]">
          <div className="flex flex-[1_1_320px] flex-col gap-4">
            <Eyebrow>{t.remote.eyebrow}</Eyebrow>
            <h2 className="m-0 font-display text-[clamp(32px,4.5vw,44px)] font-bold leading-[1.05] tracking-[-0.03em]">
              {t.remote.title}
            </h2>
            <p className="m-0 text-base leading-relaxed text-muted">
              {t.remote.lead}
            </p>
          </div>
          <div className="flex flex-[1_1_340px] flex-col gap-3">
            {remote.map(({ icon: Icon, c: [title, body], tag, hl }) => (
              <div
                key={title}
                className={`flex items-center gap-3.5 rounded-xl border px-4 py-4 ${hl ? 'border-accent' : 'border-[#26292e]'}`}
              >
                <Icon size={20} className={hl ? 'text-accent' : 'text-muted'} aria-hidden="true" />
                <span className="flex-1">
                  <b>{title}</b>
                  <br />
                  <span className="text-sm text-muted">{body}</span>
                </span>
                <span className={`font-mono text-xs ${hl ? 'text-accent' : 'text-faint'}`}>{tag}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto flex max-w-[1200px] flex-col items-center gap-5 px-6 pb-28 text-center">
        <h2 className="m-0 font-display text-[clamp(36px,6vw,60px)] font-bold leading-[1.02] tracking-[-0.03em]">{t.cta.title}</h2>
        <div className="rounded-xl border border-line-strong bg-card px-6 py-4 font-mono text-[clamp(14px,2vw,18px)]">
          <span className="text-dim">$</span> npx cloudcc
        </div>
        <Link href={docsHref} className="inline-flex items-center gap-2 text-[15px] text-muted hover:text-accent">
          {t.cta.docs} <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </section>

      <Footer locale={locale} path="/" t={t} />
    </div>
  );
}
