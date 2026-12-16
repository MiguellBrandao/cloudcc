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
import { Header } from '@/components/Header';
import { InstallBox } from '@/components/InstallBox';
import { Logo } from '@/components/Logo';

const GITHUB = 'https://github.com/MiguellBrandao/cloudcc';

const features = [
  { icon: MessageSquare, title: 'Full chat', body: 'Models, reasoning effort, Auto, Plan, Accept edits and Manual modes. Attachments, slash commands, token usage.' },
  { icon: Terminal, title: 'Real shell', body: 'The Claude CLI in a real terminal, with tabs and a key row for your phone keyboard.' },
  { icon: FolderOpen, title: 'Projects and chats', body: 'Reads every .claude folder you have and separates projects from loose chats, automatically.' },
  { icon: FileCode, title: 'File manager', body: 'Browse, edit, upload and download files in any project.' },
  { icon: GitBranch, title: 'Source control', body: 'Diffs, commits, branches, push and pull with your GitHub or GitLab account.' },
  { icon: Smartphone, title: 'Built for your phone', body: 'Installable as an app, so approving a command from the couch takes one tap.' },
];

const steps = [
  {
    title: '1. Run it',
    body: 'Finds your Claude folders and opens the setup page in your browser on its own.',
    term: (
      <>
        <span className="text-dim">$</span> <span className="text-fg">npx cloudcc</span>
        <br />
        <span className="text-ok">✓</span> 2 profiles · 34 projects
        <br />
        <span className="text-ok">✓</span> Running on localhost:4317
        <br />
        <span className="text-accent">→</span> Opening your browser…
      </>
    ),
  },
  {
    title: '2. Set it up in the browser',
    body: 'A short wizard: account, Claude profiles, Git and remote access.',
    term: (
      <>
        localhost:4317/setup
        <br />
        <span className="text-ok">✓</span> Account and password
        <br />
        <span className="text-ok">✓</span> GitHub connected
        <br />
        <span className="text-faint">–</span> Two-factor (optional)
      </>
    ),
  },
  {
    title: '3. Always on',
    body: 'Registers as a native background service on macOS, Windows or Linux.',
    term: (
      <>
        <span className="text-ok">✓</span> launchd · Task Scheduler · systemd
        <br />
        <span className="text-ok">✓</span> Starts when you log in
        <br />
        <span className="text-ok">✓</span> https://claude.yourdomain.com
      </>
    ),
  },
];

const remote = [
  { icon: Wifi, title: 'Local network', body: 'Same Wi-Fi, scan a QR code', tag: 'free', hl: false },
  { icon: ShieldCheck, title: 'Tailscale', body: 'Private network for your devices, no domain needed', tag: 'free', hl: false },
  { icon: Globe, title: 'Custom domain', body: 'Cloudflare Tunnel with your domain, automatic HTTPS', tag: 'recommended', hl: true },
  { icon: Server, title: 'Advanced: bring your own proxy', body: 'Caddy, nginx, a VPS… point it at the local port', tag: 'manual', hl: false },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-[13px] text-accent">{children}</div>;
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="m-0 font-display text-[clamp(34px,5vw,52px)] font-bold leading-[1.05] tracking-[-0.03em]">{children}</h2>;
}

export default function Home() {
  return (
    <div className="min-h-screen bg-ink text-fg">
      <Header />

      {/* HERO */}
      <section className="mx-auto flex max-w-[1200px] flex-col items-center gap-7 px-6 pb-[72px] pt-[clamp(64px,10vw,104px)] text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#26292e] px-3.5 py-1.5 font-mono text-[13px] text-muted">
          Open source · for Claude Code · macOS, Windows &amp; Linux
        </div>
        <h1 className="m-0 max-w-[1000px] font-display text-[clamp(44px,8vw,88px)] font-bold leading-[0.98] tracking-[-0.04em]">
          Your own cloud
          <br />
          <span className="text-accent">for Claude Code.</span>
        </h1>
        <p className="m-0 max-w-[640px] text-[clamp(17px,2.2vw,20px)] leading-[1.55] text-muted">
          Runs on your computer. Open your projects, chats and live sessions from your phone, laptop or your own domain.
        </p>
        <InstallBox />
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/docs"
            className="inline-flex min-h-12 items-center gap-2 rounded-[10px] bg-fg px-5 text-[15px] font-semibold text-ink hover:bg-white"
          >
            <BookOpen size={17} aria-hidden="true" /> Read the docs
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
              <div className="px-2 py-1.5 text-[11px] uppercase tracking-[.08em] text-faint">Projects</div>
              <div className="flex items-center gap-2 rounded-lg bg-raised px-2.5 py-2">
                <Folder size={14} className="text-faint" aria-hidden="true" /> AutoStand
              </div>
              <div className="flex items-center gap-2 px-2.5 py-2 text-muted">
                <Folder size={14} className="text-faint" aria-hidden="true" /> GregoPlay
              </div>
              <div className="flex items-center gap-2 px-2.5 py-2 text-muted">
                <Folder size={14} className="text-faint" aria-hidden="true" /> Noravis CRM
              </div>
              <div className="px-2 pb-1.5 pt-3.5 text-[11px] uppercase tracking-[.08em] text-faint">Running</div>
              <div className="flex items-center gap-2 px-2.5 py-2 text-muted">
                <span className="h-2 w-2 rounded-full bg-ok" />
                OLX API integration
              </div>
            </div>
            <div className="flex flex-[999_1_320px] flex-col gap-4 p-6 text-left text-sm leading-relaxed">
              <div className="max-w-[80%] self-end rounded-xl bg-raised px-4 py-3">
                Wire the OLX key into the dashboard and test the listings import.
              </div>
              <div className="max-w-[85%] text-[#c9cbcf]">I&apos;ll add the variable to .env, create the import endpoint and run the tests.</div>
              <div className="rounded-[10px] border border-line bg-card px-3.5 py-3 font-mono text-xs leading-[1.8] text-muted">
                <span className="text-ok">✓ Edit</span> src/integrations/olx.ts <span className="text-ok">+42</span> <span className="text-bad">−3</span>
                <br />
                <span className="text-ok">✓ Bash</span> pnpm test olx — 12 passed
              </div>
              <div className="mt-auto flex flex-wrap justify-between gap-2 rounded-xl border border-line-strong px-3.5 py-3 text-faint">
                <span>Ask Claude… / for commands, @ for files</span>
                <span className="font-mono text-xs">Opus 5.5 · Auto · 38%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="mx-auto flex max-w-[1200px] scroll-mt-20 flex-col gap-10 px-6 pb-28">
        <div className="flex max-w-[720px] flex-col gap-3.5">
          <Eyebrow>Features</Eyebrow>
          <H2>Everything Claude Code does. Now in a browser.</H2>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-px overflow-hidden rounded-2xl border border-line bg-line">
          {features.map(({ icon: Icon, title, body }) => (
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
          <Eyebrow>How it works</Eyebrow>
          <H2>One command. Then forget it&apos;s there.</H2>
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
            <Eyebrow>Remote access</Eyebrow>
            <h2 className="m-0 font-display text-[clamp(32px,4.5vw,44px)] font-bold leading-[1.05] tracking-[-0.03em]">
              No open ports. Your own domain.
            </h2>
            <p className="m-0 text-base leading-relaxed text-muted">
              Pick how you reach your computer. CloudCC handles the tunnel, the certificate and the login.
            </p>
          </div>
          <div className="flex flex-[1_1_340px] flex-col gap-3">
            {remote.map(({ icon: Icon, title, body, tag, hl }) => (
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
        <h2 className="m-0 font-display text-[clamp(36px,6vw,60px)] font-bold leading-[1.02] tracking-[-0.03em]">Up and running in 30 seconds.</h2>
        <div className="rounded-xl border border-line-strong bg-card px-6 py-4 font-mono text-[clamp(14px,2vw,18px)]">
          <span className="text-dim">$</span> npx cloudcc
        </div>
        <Link href="/docs" className="inline-flex items-center gap-2 text-[15px] text-muted hover:text-accent">
          Read the docs <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-5 px-6 py-7 text-sm text-faint">
          <div className="flex flex-wrap items-center gap-4">
            <Logo size={24} />
            <span>© 2026 CloudCC · MIT License · Community project, not affiliated with Anthropic.</span>
          </div>
          <span className="flex gap-5">
            <Link href="/docs" className="text-muted hover:text-accent">Docs</Link>
            <a href={GITHUB} className="text-muted hover:text-accent">GitHub</a>
            <a href={`${GITHUB}/releases`} className="text-muted hover:text-accent">Changelog</a>
          </span>
        </div>
      </footer>
    </div>
  );
}
