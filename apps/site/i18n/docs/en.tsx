import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: 'Install',
  desktop: 'Desktop app',
  'first-run': 'First run',
  onboarding: 'Onboarding',
  using: 'Using CloudCC',
  remote: 'Remote access',
  service: 'Background service',
  cli: 'CLI reference',
  security: 'Security model',
  troubleshooting: 'Troubleshooting',
  faq: 'FAQ',
};

const docs: DocsContent = {
  meta: {
    title: 'Docs',
    description: 'Install CloudCC, set it up, reach it from anywhere and run it as a background service on macOS, Windows and Linux.',
  },
  eyebrow: 'Documentation',
  title: 'CloudCC docs',
  onThisPage: 'On this page',
  backHome: 'Back to home',
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC is a small server that runs on your computer and gives you a full web interface for Claude Code: projects,
        chats, live sessions, a real shell, files and git. You open it from your phone, laptop or your own domain.
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        You need <strong>Claude Code installed and signed in</strong> on the same computer (run <code>claude</code> once in a
        terminal). Pick one of these:
      </p>
      <h3>npx (recommended)</h3>
      <NpxBlock />
      <p>Needs Node.js 22 or newer. Runs the latest version without installing anything globally.</p>
      <h3>macOS / Linux script</h3>
      <CurlBlock />
      <p>Checks for Node.js 22+, installs the <code>cloudcc</code> package globally with npm, then starts it.</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Installs Node.js with winget if it is missing, then CloudCC. No admin rights needed for CloudCC itself.</p>
      <h3>Global install</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        CloudCC also comes as an app for macOS, Windows and Linux: a native window and a tray icon on top of the
        background service. Get it from the <a href="/download/">download page</a>.
      </p>
      <ul>
        <li><strong>No CloudCC yet:</strong> the app installs the background service with its own copy of CloudCC, then opens the setup in its window. No Node.js needed.</li>
        <li><strong>CloudCC already installed with npm:</strong> the app finds the running service and connects to it.</li>
        <li><strong>Closing the window</strong> keeps CloudCC in the tray (the menu bar on macOS), so your phone can still reach your computer.</li>
      </ul>
      <h3>First launch</h3>
      <p>The app isn&apos;t signed yet, so your system asks once before opening it:</p>
      <ul>
        <li><strong>macOS:</strong> right-click CloudCC in Applications › Open, then Open again. Or open it once, then go to System Settings › Privacy &amp; Security › Open Anyway.</li>
        <li><strong>Windows:</strong> if SmartScreen says &quot;Windows protected your PC&quot;, click More info › Run anyway.</li>
        <li><strong>Linux:</strong> make the AppImage executable (<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) and run it, or install the deb (<code>sudo apt install ./CloudCC-linux-amd64.deb</code>).</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        When the server is ready, CloudCC <strong>opens your browser on its own</strong> at{' '}
        <code>http://localhost:4317/setup?token=…</code>. The token is printed in your terminal and works once: nobody else on
        your network can claim the setup before you.
      </p>
      <p>
        On a machine without a screen (for example over SSH) the browser cannot open, so the setup link is only printed. Open
        it from another device through an SSH tunnel: <code>ssh -L 4317:localhost:4317 your-machine</code>.
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>Account</strong>: username and password (12+ characters, not a common or leaked password, different from your username). Stored as an Argon2 hash.</li>
        <li><strong>Two-factor</strong> (optional): an authenticator app with 6-digit codes. You can skip it and turn it on later in Settings.</li>
        <li><strong>Claude profiles</strong>: every <code>~/.claude*</code> folder with sessions is one account. Choose which to show and name them. With a single profile, the profile switcher stays hidden.</li>
        <li><strong>Git account</strong>: CloudCC reads your local Git identity and the GitHub/GitLab CLI login (<code>gh</code>, <code>glab</code>).</li>
        <li><strong>Always on</strong>: start with your computer, keep it awake while Claude works, and choose remote access. The operating system is detected on the machine, so the right service is installed.</li>
        <li><strong>Done</strong>: scan the QR code to open CloudCC on your phone.</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li><strong>Projects</strong> are folders that look like code (a <code>.git</code> folder, <code>package.json</code>, <code>CLAUDE.md</code>…). They get chats, files and source control.</li>
        <li><strong>Chats</strong> are sessions started anywhere else (home, Downloads, scratch folders).</li>
        <li><strong>Running</strong> shows sessions started in CloudCC and sessions running in a terminal or IDE on the same computer.</li>
        <li><strong>Archive</strong> hides sessions from the main views. The original <code>.jsonl</code> files are never changed.</li>
        <li>Inside a session you switch between <strong>Chat</strong> (model, effort, permission mode, attachments, slash commands, approvals), <strong>Shell</strong> (a real terminal), <strong>Files</strong> and <strong>Git</strong>.</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>CloudCC listens on <code>127.0.0.1:4317</code> by default. Pick one way to reach it from outside:</p>
      <table>
        <thead><tr><th>Option</th><th>You need</th><th>Good for</th></tr></thead>
        <tbody>
          <tr><td>Local network</td><td>Nothing</td><td>Phone on the same Wi-Fi</td></tr>
          <tr><td>Tailscale</td><td>The Tailscale app on each device</td><td>Private access, no domain</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>A domain using Cloudflare DNS</td><td>Your own address from any browser</td></tr>
          <tr><td>Advanced</td><td>Your own reverse proxy</td><td>Existing VPS, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (guided)</h3>
      <ol>
        <li>Install <code>cloudflared</code> (<code>brew install cloudflared</code>, <code>winget install Cloudflare.cloudflared</code> or your Linux package manager).</li>
        <li>In Settings › Remote access, choose <strong>Custom domain</strong> and sign in to Cloudflare. Pick the domain.</li>
        <li>Type the address you want, for example <code>claude.yourdomain.com</code>. CloudCC creates the tunnel, the DNS record and starts it.</li>
      </ol>
      <p>
        <strong>Nameservers:</strong> the free Cloudflare plan needs your domain&apos;s DNS on Cloudflare. Your domain stays
        registered where it is (Hostinger, GoDaddy…); you only change its nameservers. Cloudflare imports your existing DNS
        records, but check that your website and email records came across.
      </p>
      <h3>Tailscale</h3>
      <p>
        Install Tailscale on the computer and on your phone and sign in with the same account. In Settings › Remote access
        choose <strong>Tailscale</strong>: CloudCC runs <code>tailscale serve</code> and gives you an HTTPS address like{' '}
        <code>my-pc.tail1234.ts.net</code>.
      </p>
      <h3>Advanced: bring your own proxy</h3>
      <p>Point any reverse proxy at the local port and paste the public address into <strong>Public URL</strong>. With Caddy:</p>
      <CaddyBlock />
      <p>Make sure the proxy forwards WebSockets (Caddy and recent nginx versions do).</p>

      <h2 id="service">{toc.service}</h2>
      <p>CloudCC installs itself for your user only, so it never asks for an admin password.</p>
      <table>
        <thead><tr><th>System</th><th>How it starts</th><th>Keeps awake with</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent at <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Task Scheduler task <code>CloudCC</code> at log on</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd user unit <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Command</th><th>What it does</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>Start the server (default command).</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Print a fresh one-time setup link.</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>Manage the background service.</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Set a new password from the terminal.</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>Print the version.</td></tr>
        </tbody>
      </table>
      <p>Data lives in <code>~/.cloudcc</code> (config, sessions index, logs).</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>Anyone signed in can run commands on your computer. Treat your password like an SSH key.</li>
        <li>Localhost only by default. LAN and tunnels are turned on explicitly.</li>
        <li>Passwords are hashed with Argon2; sign-in locks for 15 minutes after 5 failed attempts.</li>
        <li>Optional TOTP two-factor and per-device sessions you can sign out remotely.</li>
        <li>The file manager only opens folders of known projects.</li>
        <li>Claude Code permission modes and your <code>settings.json</code> rules still apply; approvals show up in the browser.</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>&quot;Claude Code is not signed in&quot;</h3>
      <p>Run <code>claude</code> in a terminal on the same computer and sign in, then reload CloudCC.</p>
      <h3>Port 4317 is in use</h3>
      <p>Start on another port: <code>cloudcc start --port 4400</code>.</p>
      <h3>The phone cannot reach the LAN address</h3>
      <p>Turn on Local network in Settings, check that both devices are on the same Wi-Fi and allow Node.js in your firewall.</p>
      <h3>The shell does not open on macOS</h3>
      <p>Reinstall with <code>npm i -g cloudcc</code>; CloudCC repairs the terminal helper permissions when it starts.</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Is this an official Anthropic product?</h3>
      <p>No. CloudCC is a community project and is not affiliated with Anthropic.</p>
      <h3>Does my code leave my computer?</h3>
      <p>Only what Claude Code already sends to Anthropic. CloudCC runs locally; with a tunnel, traffic goes through your own Cloudflare or Tailscale account.</p>
      <h3>Does it work with several Claude accounts?</h3>
      <p>Yes. Each <code>~/.claude*</code> folder is a profile, and new sessions run with the profile you pick.</p>
      <h3>Where do I report bugs?</h3>
      <p>
        Open an issue on <a href={GITHUB}>GitHub</a>.
      </p>
    </>
  ),
};

export default docs;
