import { GITHUB } from '../config';
import {
  CaddyBlock,
  CLAUDE_CODE_DOCS,
  CLOUDFLARED_LINUX,
  CloudflaredBlock,
  CurlBlock,
  FirstRunBlock,
  GlobalInstallBlock,
  LINUX_UNIT,
  LinuxRunBlock,
  MAC_AGENT,
  MacQuarantineBlock,
  NpxBlock,
  PsBlock,
  SecondProfileBlock,
  ServiceBlock,
  SshTunnelBlock,
  TAILSCALE_DOWNLOAD,
} from './shared';
import type { DocsContent } from './types';

const groups: DocsContent['groups'] = {
  start: 'Get started',
  use: 'Using CloudCC',
  anywhere: 'Apps and access',
  reference: 'Reference',
};

const toc: DocsContent['toc'] = {
  install: 'Install',
  'first-run': 'First run',
  'sign-in': 'Signing in',
  home: 'Projects and chats',
  chat: 'The chat',
  terminal: 'Terminals',
  files: 'Files',
  git: 'Git',
  plugins: 'Plugins, skills and connectors',
  'chrome-artifacts': 'Claude in Chrome and artifacts',
  accounts: 'Accounts and usage',
  notifications: 'Notifications',
  settings: 'Settings and languages',
  desktop: 'Desktop app',
  phone: 'On your phone',
  remote: 'Remote access',
  service: 'Background service',
  cli: 'CLI reference',
  config: 'Configuration and data',
  security: 'Security',
  troubleshooting: 'Troubleshooting',
  faq: 'FAQ',
};

const docs: DocsContent = {
  meta: {
    title: 'Docs',
    description:
      'Install CloudCC, set it up, use the chat, terminals, files and Git, reach it from your phone or your own domain, and run it as a background service on macOS, Windows and Linux.',
  },
  eyebrow: 'Documentation',
  title: 'CloudCC docs',
  onThisPage: 'On this page',
  backHome: 'Back to home',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC is a small server that runs on your own computer, next to Claude Code. It reads every Claude Code folder you
        have (<code>~/.claude</code>, <code>~/.claude-work</code>…), sorts sessions into projects and chats, and gives you a
        full web app: chat, terminals, files and Git. Open it in your browser, in the desktop app or on your phone. Your code
        and conversations stay on your computer: there is no CloudCC account and no CloudCC server in the middle.
      </p>

      {/* ───────────── Get started ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        On the computer that runs CloudCC you need{' '}
        <a href={CLAUDE_CODE_DOCS}>Claude Code</a> <strong>installed and signed in</strong> (run <code>claude</code> once in
        a terminal). Then pick one way to install CloudCC.
      </p>
      <h3>Desktop app (recommended)</h3>
      <p>
        Download the app for macOS, Windows or Linux from the <a href="/download/">download page</a>. It installs everything
        it needs, including CloudCC itself, so you don&apos;t need Node.js. See <a href="#desktop">Desktop app</a>.
      </p>
      <h3>From the terminal with npx</h3>
      <NpxBlock />
      <p>
        Needs Node.js 22 or newer. CloudCC starts, finds your Claude folders and opens the setup page in your browser. To
        install it globally instead:
      </p>
      <GlobalInstallBlock />
      <h3>Install scripts</h3>
      <p>macOS and Linux: checks for Node.js 22+, installs CloudCC with npm, then starts it.</p>
      <CurlBlock />
      <p>Windows (PowerShell): installs Node.js with winget if it is missing, then CloudCC. No admin rights needed for CloudCC itself.</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>The first start prints a <strong>one-time setup link</strong> and opens it in your browser:</p>
      <FirstRunBlock />
      <p>
        The token in the link means nobody else on your network can claim CloudCC before you. Lost the link? Run{' '}
        <code>cloudcc setup</code>. On a computer without a screen (for example over SSH), open the link from another device
        through an SSH tunnel:
      </p>
      <SshTunnelBlock />
      <p>The setup takes about two minutes:</p>
      <ol>
        <li>
          <strong>Account.</strong> A username and a password of at least 6 characters with a letter, a number and a symbol.
          It can&apos;t be a common password or your username. It is stored as an Argon2id hash.
        </li>
        <li>
          <strong>Security</strong> (optional). Add a passkey (Face ID, Touch ID, Windows Hello or a security key) and/or
          two-factor codes from an authenticator app such as 1Password, Google Authenticator or Authy. With two-factor you
          get single-use recovery codes: save them somewhere safe. You can also do this later in Settings.
        </li>
        <li>
          <strong>Claude profiles.</strong> Every <code>.claude*</code> folder with sessions is one Claude account. Choose
          which to show, give them names and pick the default. With a single profile, the profile switcher stays hidden.
        </li>
        <li>
          <strong>Git account.</strong> CloudCC shows the local Git identity and the GitHub or GitLab CLI login
          (<code>gh</code>, <code>glab</code>) it found, so you can push, pull and open pull requests from anywhere.
        </li>
        <li>
          <strong>Always on.</strong> Start CloudCC when you log in (the right service for your system is installed, no admin
          password), keep the computer awake while Claude works, and open access on your local network.
        </li>
        <li>
          <strong>Desktop app</strong> (optional, shown in desktop browsers). A link to download the app, which connects to
          this same CloudCC.
        </li>
        <li>
          <strong>Done.</strong> Scan the QR code with your phone to open CloudCC there.
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>Password:</strong> sign in with your username and password.</li>
        <li>
          <strong>Two-factor:</strong> if it is on, CloudCC then asks for the 6-digit code from your authenticator app. A
          recovery code works instead, once each.
        </li>
        <li>
          <strong>Passkeys:</strong> choose <strong>Sign in with a passkey</strong>. Browsers only allow passkeys on{' '}
          <code>https://</code> addresses and on <code>localhost</code>, and a passkey belongs to the address it was made on,
          so add one for each address you use (for example your Tailscale address and your own domain). On a plain{' '}
          <code>http://</code> LAN address, use your password.
        </li>
        <li>
          <strong>In the desktop app:</strong> the app&apos;s window cannot use the system&apos;s passkeys, so{' '}
          <strong>Sign in with a passkey</strong> opens your default browser, you confirm there, and the browser hands a
          single-use code back to the app (valid for 2 minutes). The browser itself stays signed out. Add new passkeys from a
          browser.
        </li>
      </ul>
      <p>
        Each device gets its own session for 30 days. See and sign out devices in <strong>Settings › Security</strong>.
        Forgot the password? Run <code>cloudcc reset-password</code> on the computer.
      </p>

      {/* ───────────── Using CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        <strong>Home</strong> shows what is running now (a session waiting for you is highlighted), recent projects and
        recent chats. <strong>Projects</strong>, <strong>Chats</strong> and <strong>Running</strong> have their own pages,
        and <strong>Cmd/Ctrl+K</strong> searches everything.
      </p>
      <ul>
        <li>
          A <strong>project</strong> is a folder that looks like code: <code>.git</code>, <code>package.json</code>,{' '}
          <code>pyproject.toml</code>, <code>Cargo.toml</code>, <code>go.mod</code>, <code>CLAUDE.md</code> and similar.
          Sessions in Claude Code worktrees are grouped under their main project. Pin, rename or reclassify any of them.
        </li>
        <li>A <strong>chat</strong> is a session started anywhere else (your home folder, Downloads, scratch folders).</li>
        <li>
          <strong>Running</strong> lists sessions started in CloudCC, sessions running in a terminal or IDE on the same
          computer, and terminals running a command.
        </li>
      </ul>
      <h3>Add a project</h3>
      <ul>
        <li><strong>Open a folder</strong> on the computer: browse to it or paste a path such as <code>~/code/app</code>.</li>
        <li>
          <strong>Clone a repository:</strong> pick one of your GitHub repositories (through the GitHub CLI, after{' '}
          <code>gh auth login</code>) or paste any git URL, https or ssh.
        </li>
        <li><strong>New project:</strong> an empty folder, with <code>git init</code> and a README if you want.</li>
      </ul>
      <p>
        New projects and clones go to the <strong>Projects folder</strong>, which you can change in Settings. Inside a
        session, the bar at the top switches between <strong>Chat</strong>, <strong>Terminal</strong>,{' '}
        <strong>Files</strong> and <strong>Git</strong>.
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        The chat is drawn like the Claude Code extension for VS Code. Each Claude turn reads as a timeline of quiet tool rows
        with diffs you can open. Sessions you start here are regular Claude Code sessions, so they also show up in the CLI
        and your IDE.
      </p>
      <h3>The message box</h3>
      <ul>
        <li>
          <strong>Model:</strong> <strong>Default</strong> lets Claude Code pick the model, or choose Opus, Fable, Sonnet,
          Haiku and more models. The same menu has the <strong>effort</strong> slider (Low to Max) and{' '}
          <strong>Ultracode</strong>, where Claude plans the work and runs sub-agents for it (on models that support it).
        </li>
        <li>
          <strong>Mode:</strong> <strong>Manual</strong> asks before edits and commands, <strong>Accept edits</strong> edits
          project files without asking, <strong>Plan</strong> explores and presents a plan before changing anything, and{' '}
          <strong>Auto</strong> runs what it judges lower risk and blocks the rest. Click the mode or press{' '}
          <strong>Shift+Tab</strong> to change it.
        </li>
        <li>
          <strong><code>/</code> menu:</strong> commands and skills, with the project&apos;s own skills first, plus attach,
          compact conversation, export to Markdown, usage and more.
        </li>
        <li><strong><code>@</code> mentions:</strong> type <code>@</code> to mention a file of the project.</li>
        <li><strong>Attachments:</strong> attach files, or paste and drop images.</li>
        <li>
          <strong>Voice dictation:</strong> tap the microphone to dictate. Choose Claude Code&apos;s own dictation or your
          browser&apos;s in Settings. Browsers only allow the microphone on <code>https://</code> or on the computer that
          runs CloudCC.
        </li>
        <li>While Claude works you can keep typing: the message is queued. The context usage of the session is shown next to the box.</li>
      </ul>
      <h3>Questions and approvals</h3>
      <p>
        When Claude asks a question, it docks above the message box: pick one or more answers, type your own or add a note.
        Tool approvals offer <strong>Allow</strong>, <strong>Always allow</strong> or <strong>Deny</strong>. The permission
        rules in your Claude Code <code>settings.json</code> still apply.
      </p>
      <h3>Agent map and panels</h3>
      <p>
        The <strong>agent map</strong> shows every sub-agent live: what it is doing, how long it took and the tokens it used,
        plus Claude&apos;s task list. Other panels show plan usage, the session status and the project&apos;s{' '}
        <code>CLAUDE.md</code>.
      </p>
      <h3>Notices</h3>
      <p>
        Notices in the chat explain limits (a 5-hour or weekly limit that is near or reached, and when it resets), errors
        (Claude Code not signed in, overloaded, billing) and why a turn stopped. If a session is open in another app on the
        computer, you can follow it here; sending a message continues it from CloudCC.
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        Each project has its own terminals: real shells (PTY) that live on the server. You see the same tabs on every device,
        and they keep running after you close the page. Open a new terminal, a terminal in a folder, or the Claude Code CLI.
      </p>
      <p>
        <strong>Open this chat in the CLI</strong> continues the current chat in a terminal tab. While Claude runs there, the
        web chat is read only and shows a <strong>Go to Terminal</strong> bar; it becomes editable again when you leave
        Claude in the terminal.
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        Browse the project&apos;s files and edit them with syntax highlighting (<strong>Cmd/Ctrl+S</strong> saves). Upload,
        download, rename and delete. The file manager only opens paths inside the project, symlinks included.
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        See changes and diffs, stage files, and commit with a message you write or that Claude writes for you. Switch and
        create branches, pull, push, read the history and open a pull request. CloudCC uses the Git identity and the{' '}
        <code>gh</code> or <code>glab</code> login already on the computer.
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        The <strong>Plugins</strong> page manages what each Claude profile can use: installed plugins, marketplaces and their
        catalog, skills, and MCP connectors with their status. Turn things on everywhere or only for one project. Add custom
        connectors, edit skills or upload a skill as a zip. Installing a plugin or adding a connector that runs code on your
        computer always asks you to confirm first.
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        Chats can use <strong>Claude in Chrome</strong> to work in your browser and publish <strong>Claude artifacts</strong>{' '}
        (pages, slides and whiteboards in your claude.ai account), as in the CLI and the VS Code extension. Switch each on or
        off per profile in <strong>Settings › Claude profiles</strong>. Claude in Chrome follows Claude Code&apos;s own
        setting unless you set it here.
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        Each <code>~/.claude*</code> folder is a profile, and each new session runs with the profile you pick.{' '}
        <strong>Account and usage</strong> shows each plan&apos;s limits (5-hour and weekly), the same numbers as{' '}
        <code>/usage</code> in Claude Code. To add a second account, sign in to Claude Code with another config folder once:
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        CloudCC tells you when Claude needs approval, asks a question, finishes or stops with an error, and optionally when a
        sub-agent finishes, a long terminal command ends or usage is near a limit. Choose the events in{' '}
        <strong>Settings › Notifications</strong> and send a test from there.
      </p>
      <ul>
        <li><strong>In the app:</strong> toasts, an unread count in the tab title and a dot on the favicon.</li>
        <li><strong>In the browser:</strong> system notifications while the page is hidden.</li>
        <li>
          <strong>Web Push:</strong> sent from your computer to your phone, even with CloudCC closed there. It needs HTTPS,
          and on iPhone and iPad it works in the app added to the Home Screen.
        </li>
        <li><strong>Desktop app:</strong> native notifications, also while the window is hidden.</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>Remote access:</strong> local network, Tailscale, custom domain or your own proxy.</li>
        <li><strong>Security:</strong> password, passkeys, two-factor and signed-in devices.</li>
        <li><strong>Notifications:</strong> events and devices.</li>
        <li><strong>Claude profiles:</strong> names, default profile, Claude in Chrome and artifacts.</li>
        <li><strong>Git accounts</strong> and the <strong>Projects folder</strong>.</li>
        <li><strong>Always on:</strong> the background service, start at login and keep the computer awake.</li>
        <li><strong>Appearance:</strong> Graphite, Slate, Zinc or Light theme, accent color, interface size and chat width.</li>
        <li><strong>Language</strong> and <strong>Dictation</strong>.</li>
      </ul>
      <p>
        CloudCC speaks 11 languages in the app, this site and the CLI: English, Portuguese (Portugal and Brazil), Spanish,
        French, German, Italian, Japanese, Korean, Traditional Chinese and Indonesian.
      </p>

      {/* ───────────── Apps and access ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        The desktop app for macOS, Windows and Linux is a native window and a tray (menu bar) icon on top of the background
        service. It never runs a second server. Get it from the <a href="/download/">download page</a>.
      </p>
      <h3>This computer or another one</h3>
      <p>The first launch asks where CloudCC runs and remembers it. Change it later with <strong>Switch Connection…</strong> in the app menu or the tray.</p>
      <ul>
        <li>
          <strong>Use this computer.</strong> With no CloudCC yet, the app installs the background service with the copy of
          CloudCC inside the app and opens the setup in its window. If CloudCC is already installed with npm, the app finds
          the running service and connects to it, and asks before switching it to a newer copy from the app.
        </li>
        <li>
          <strong>Connect to another computer.</strong> Enter the address of a CloudCC running elsewhere (a Tailscale
          address, your own domain or a LAN address such as <code>http://192.168.1.64:4317</code>). The app checks that
          CloudCC answers there, warns before plain <code>http://</code> over the internet, and you sign in as in a browser.
          Nothing is installed on this computer. Recent addresses are kept for one-click reuse.
        </li>
      </ul>
      <h3>Tray and window</h3>
      <p>
        <strong>Closing the window</strong> keeps the app in the tray and the service running, so your phone can still reach
        the computer. The tray shows running chats and approvals waiting, and lets you pause or resume the service, open at
        login, check for updates, quit the app, or stop the service and quit. Notifications are native, and clicking one
        brings the window back.
      </p>
      <h3>Updates</h3>
      <p>
        The app checks GitHub Releases. Windows and the Linux AppImage update in place. On macOS the app tells you when a
        new version is out and opens the download page. The service keeps working after an update.
      </p>
      <h3>First launch</h3>
      <p>The builds aren&apos;t signed yet, so your system asks once before opening the app:</p>
      <ul>
        <li>
          <strong>macOS:</strong> right-click CloudCC in Applications › Open, then Open again. Or try to open it, then go to
          System Settings › Privacy &amp; Security › Open Anyway. Or run:
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li><strong>Windows:</strong> if SmartScreen says &quot;Windows protected your PC&quot;, click More info › Run anyway.</li>
        <li><strong>Linux:</strong> make the AppImage executable and run it, or install the deb:</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        There is no app store app: CloudCC is a Progressive Web App. Open your CloudCC address on the phone and add it to
        the home screen to get an icon and a full-screen app.
      </p>
      <ul>
        <li><strong>iPhone and iPad:</strong> in Safari, tap Share, then Add to Home Screen.</li>
        <li><strong>Android:</strong> in Chrome, open the menu, then tap Install app.</li>
      </ul>
      <p>
        Over plain <code>http://</code> (for example a LAN address), iPhone and iPad still install the app, but
        notifications, passkeys and the microphone need HTTPS, and Android Chrome only adds a browser shortcut. Use{' '}
        <a href="#remote">Tailscale or a custom domain</a> for HTTPS.
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        CloudCC always listens on <code>127.0.0.1</code>. Choose how else you reach it in{' '}
        <strong>Settings › Remote access</strong>:
      </p>
      <table>
        <thead><tr><th>Option</th><th>You need</th><th>Good for</th></tr></thead>
        <tbody>
          <tr><td>Local network</td><td>Nothing</td><td>A phone on the same Wi-Fi (QR code)</td></tr>
          <tr><td>Tailscale</td><td>The Tailscale app on each device</td><td>Private HTTPS access, no domain</td></tr>
          <tr><td>Custom domain (Cloudflare Tunnel)</td><td>A domain using Cloudflare DNS</td><td>Your own address from any browser, no open ports</td></tr>
          <tr><td>Advanced</td><td>Your own reverse proxy</td><td>An existing VPS, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Local network</h3>
      <p>
        Turn on <strong>Local network</strong> and CloudCC also listens on your LAN address (for example{' '}
        <code>http://192.168.1.42:4317</code>). Scan the QR code with your phone. Localhost keeps working while you switch it
        on or off.
      </p>
      <h3>Tailscale</h3>
      <p>
        Install <a href={TAILSCALE_DOWNLOAD}>Tailscale</a> on the computer and on your phone, sign in to both with the same
        account, and choose <strong>Tailscale</strong>. CloudCC runs <code>tailscale serve</code> and gives you an HTTPS
        address like <code>https://my-pc.tail1234.ts.net</code> that only your devices can reach.
      </p>
      <h3>Custom domain with Cloudflare Tunnel (guided)</h3>
      <ol>
        <li>
          Install <code>cloudflared</code> (on Linux, use the <a href={CLOUDFLARED_LINUX}>Linux packages</a>):
          <CloudflaredBlock />
        </li>
        <li>
          Your domain&apos;s DNS must be on Cloudflare (the free plan is enough). The domain stays registered where it is;
          you only change its nameservers. Check that your website and email records came across.
        </li>
        <li>
          In CloudCC, choose <strong>Custom domain</strong>, sign in to Cloudflare, pick the domain and type a hostname such
          as <code>claude.example.com</code>.
        </li>
      </ol>
      <p>CloudCC creates the tunnel and the DNS record, and keeps the tunnel running, also after a restart. No ports are opened on your router.</p>
      <h3>Advanced: bring your own proxy</h3>
      <p>Point any reverse proxy at the local port and enter its address as the <strong>Public URL</strong>. With Caddy:</p>
      <CaddyBlock />
      <p>Make sure the proxy forwards WebSockets: chats and terminals need them (Caddy and recent nginx versions do).</p>
      <p>
        <strong>Note:</strong> exposing CloudCC to the internet makes its sign-in page public. Use a strong password and add
        a passkey or two-factor.
      </p>

      {/* ───────────── Reference ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        CloudCC can start when you log in and restart if it stops. The setup offers it, or run{' '}
        <code>cloudcc service install</code>. It installs <strong>for your user only</strong>, so it never asks for an admin
        password.
      </p>
      <table>
        <thead><tr><th>System</th><th>How it starts</th><th>Keeps awake with</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Task Scheduler task <code>CloudCC</code> at log on (hidden window)</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd user unit <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        If you started CloudCC with <code>npx</code>, installing the service first installs CloudCC globally, so the service
        doesn&apos;t depend on npm&apos;s temporary cache. Keeping the computer awake can be turned off in Settings.
      </p>
      <h3>After a restart</h3>
      <p>
        Restarting CloudCC (or the computer) closes the chats and terminals running inside it. Chats that were in the middle
        of a turn show why Claude stopped and a <strong>Continue</strong> button, and a message sent to a chat the restart
        closed resumes the session instead of failing.
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Command</th><th>What it does</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>Start CloudCC (same as <code>cloudcc start</code>). If it is already running on the port, just open it.</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>Start on a port (default 4317) and address (default <code>127.0.0.1</code>, or <code>0.0.0.0</code> with local network access on), without opening the browser if you want.</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Print (and open) the one-time setup link.</td></tr>
          <tr><td><code>cloudcc status</code></td><td>Show whether CloudCC is running.</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>Install the background service and start it.</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>Remove the background service.</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>Show the state of the service.</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>Start the background service.</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>Stop it (it starts again at your next login).</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Set a new password. Also turns off two-factor and signs out every device.</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>Help for a command.</td></tr>
        </tbody>
      </table>
      <h3>Global options</h3>
      <table>
        <thead><tr><th>Option</th><th>What it does</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>Language for messages: <code>en</code>, <code>pt-PT</code>, <code>pt-BR</code>, <code>es</code>, <code>fr</code>, <code>de</code>, <code>it</code>, <code>ja</code>, <code>ko</code>, <code>zh-TW</code>, <code>id</code>.</td></tr>
          <tr><td><code>-v, --version</code></td><td>Print the version.</td></tr>
          <tr><td><code>-h, --help</code></td><td>Show help.</td></tr>
        </tbody>
      </table>
      <p>
        Without <code>--lang</code>, the CLI uses <code>CLOUDCC_LANG</code>, then <code>LC_ALL</code>,{' '}
        <code>LC_MESSAGES</code>, <code>LANG</code> and the system locale.
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>CloudCC keeps its own data in <code>~/.cloudcc</code> (or <code>CLOUDCC_HOME</code>):</p>
      <table>
        <thead><tr><th>Path</th><th>What</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>Account (Argon2 hash), passkeys, device sessions, profiles, saved projects and remote access settings. Readable only by you.</td></tr>
          <tr><td><code>meta.json</code></td><td>Pins, renamed sessions and project overrides.</td></tr>
          <tr><td><code>notifications.json</code></td><td>Notification settings, Web Push subscriptions and VAPID keys.</td></tr>
          <tr><td><code>interrupted.json</code></td><td>Chats a restart cut in the middle of a turn.</td></tr>
          <tr><td><code>icons/</code></td><td>Cached plugin and connector icons.</td></tr>
          <tr><td><code>desktop-token</code></td><td>Token the desktop app uses to read the tray state.</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>Output of the background service.</td></tr>
        </tbody>
      </table>
      <p>
        CloudCC <strong>reads</strong> Claude Code&apos;s session files and never edits them; pins and names live in{' '}
        <code>meta.json</code>.
      </p>
      <h3>Environment variables</h3>
      <table>
        <thead><tr><th>Variable</th><th>Default</th><th>Meaning</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>Where CloudCC stores its data.</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>Your home folder</td><td>Folder scanned for <code>.claude*</code> profiles.</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>System locale</td><td>Language of the CLI.</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Bundled with the Agent SDK</td><td>Path to the Claude Code binary used for plugin commands.</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>Unset</td><td>Refuse to install, start or stop the background service in this run.</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>Unset</td><td>Print server errors, notification errors and Claude&apos;s stderr.</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>CloudCC gives whoever signs in a terminal on your computer. It is built with that in mind:</p>
      <ul>
        <li><strong>Localhost only by default.</strong> Local network and remote access are opt-in.</li>
        <li><strong>One-time setup link:</strong> only someone who can see your terminal can create the account.</li>
        <li><strong>Passwords:</strong> at least 6 characters with a letter, a number and a symbol, checked against common passwords and your username, hashed with Argon2id.</li>
        <li><strong>Passkeys</strong> (WebAuthn) and <strong>two-factor</strong> with any TOTP app, plus single-use recovery codes.</li>
        <li><strong>Lockout:</strong> 5 failed sign-ins (password or passkey) lock sign-in for 15 minutes.</li>
        <li><strong>Device sessions:</strong> 30-day HttpOnly, SameSite cookies, listed in Settings and revocable one by one. Changing the password signs out every other device.</li>
        <li><strong>Cross-site protection:</strong> state-changing requests and WebSockets must come from the CloudCC page itself.</li>
        <li><strong>Files stay inside projects:</strong> the file manager refuses paths outside the project, symlinks included.</li>
        <li><strong>Code runs only when you say so:</strong> installing plugins or adding stdio MCP servers asks for confirmation first.</li>
        <li><strong>Claude&apos;s permissions still apply:</strong> modes and the rules in your <code>settings.json</code> work as in the CLI; approvals simply appear in the browser.</li>
      </ul>
      <p>Found a vulnerability? See <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>.</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>The browser didn&apos;t open</h3>
      <p>Copy the link printed in the terminal. Lost it? Run <code>cloudcc setup</code>.</p>
      <h3>Port 4317 is already in use</h3>
      <p>
        Run <code>cloudcc start --port 4318</code>. If CloudCC itself is already running (for example as a service),{' '}
        <code>cloudcc</code> just opens it. <code>cloudcc service status</code> shows what is installed and running.
      </p>
      <h3>I forgot my password or lost my phone</h3>
      <p>On the computer, run <code>cloudcc reset-password</code>. It also turns off two-factor and signs out every device.</p>
      <h3>&quot;Not signed in to Claude&quot; or authentication errors in a chat</h3>
      <p>
        CloudCC uses your existing Claude Code login. Run <code>claude</code> in a terminal and sign in (or{' '}
        <code>/login</code>). For a second profile, run <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> once and sign
        in there.
      </p>
      <h3>My phone cannot reach the LAN address</h3>
      <p>Turn on Local network in Settings, check that both devices are on the same Wi-Fi, and allow Node.js (or the CloudCC app) in your firewall.</p>
      <h3>Notifications don&apos;t arrive on my phone</h3>
      <p>Web Push needs HTTPS (Tailscale or a custom domain). On iPhone and iPad it only works in the app added to the Home Screen. Send a test from Settings › Notifications.</p>
      <h3>The microphone is blocked</h3>
      <p>Browsers only allow the microphone on <code>https://</code> addresses or on <code>localhost</code>. Use Tailscale or a custom domain, or open CloudCC on the computer itself.</p>
      <h3>The terminal does not open on macOS</h3>
      <p>Reinstall with <code>npm i -g cloudcc</code>; CloudCC repairs the terminal helper permissions when it starts.</p>
      <h3>The service doesn&apos;t start on Linux after a reboot</h3>
      <p>Lingering keeps user services running without an open session. Run <code>loginctl enable-linger $USER</code> (it may ask for your password once).</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Is this an official Anthropic product?</h3>
      <p>
        No. CloudCC is a community project and is not affiliated with Anthropic. It uses the official Claude Agent SDK and
        your own Claude Code login.
      </p>
      <h3>Does it cost anything?</h3>
      <p>CloudCC is free and open source. Your Claude usage is billed as usual by your Claude plan or API key.</p>
      <h3>Does my code go through a CloudCC server?</h3>
      <p>
        No. CloudCC runs on your computer. Only what Claude Code already sends to Anthropic leaves it. With Cloudflare or
        Tailscale, traffic goes through your own account on their network, encrypted, with no CloudCC service in between.
      </p>
      <h3>Can I use it with more than one Claude account?</h3>
      <p>Yes. Every <code>~/.claude*</code> folder is a profile, each new session runs with the profile you pick, and the usage page shows each plan&apos;s limits.</p>
      <h3>Do I need the desktop app?</h3>
      <p>No. <code>npx cloudcc</code> gives you the same CloudCC in your browser. The app adds a window, a tray icon and native notifications, and installs without Node.js.</p>
      <h3>Where do I report bugs?</h3>
      <p>Open an issue on <a href={`${GITHUB}/issues`}>GitHub</a>.</p>
    </>
  ),
};

export default docs;
