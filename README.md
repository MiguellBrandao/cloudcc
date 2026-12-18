<div align="center">

<img src="docs/images/logo.svg" width="72" height="72" alt="CloudCC logo">

# CloudCC

**Your own cloud for Claude Code.**

Runs on your computer. Open your projects, chats, live sessions, terminals, files and Git<br>
from your phone, your laptop or your own domain.

[![npm](https://img.shields.io/npm/v/cloudcc?color=F0883E&label=npm)](https://www.npmjs.com/package/cloudcc)
[![License: MIT](https://img.shields.io/badge/license-MIT-3FB97A)](LICENSE)
![Node](https://img.shields.io/badge/node-%E2%89%A522-6CB6FF)
![Platforms](https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-supported-9A9DA3)
[![CI](https://github.com/MiguellBrandao/cloudcc/actions/workflows/ci.yml/badge.svg)](https://github.com/MiguellBrandao/cloudcc/actions/workflows/ci.yml)

[Website](https://cloudcc.dev) · [Docs](https://cloudcc.dev/docs/) · [Download](https://cloudcc.dev/download/) · [Releases](https://github.com/MiguellBrandao/cloudcc/releases)

<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/media/install.gif" alt="Run npx cloudcc, create your account in the browser and see every Claude Code project on your computer" width="100%">

</div>

## Download

| | |
|---|---|
| **Desktop app** (macOS, Windows, Linux) | [cloudcc.dev/download](https://cloudcc.dev/download/) or [GitHub Releases](https://github.com/MiguellBrandao/cloudcc/releases/latest). Installs everything it needs, no Node.js required. |
| **From the terminal** (developers) | `npx cloudcc` (Node.js 22 or newer). See [Quick start](#quick-start). |
| **On your phone** | No app store. Open your CloudCC address and add it to the home screen. See [On your phone](#on-your-phone). |

You also need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and signed in on the computer.

## Contents

- [Why CloudCC](#why-cloudcc)
- [Features](#features)
- [Quick start](#quick-start)
- [First run](#first-run)
- [Using CloudCC](#using-cloudcc)
- [On your phone](#on-your-phone)
- [Notifications](#notifications)
- [Open it from anywhere](#open-it-from-anywhere)
- [Background service](#background-service)
- [Desktop app](#desktop-app)
- [CLI reference](#cli-reference)
- [Configuration and data](#configuration-and-data)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Development](#development)
- [Roadmap](#roadmap)
- [FAQ](#faq)

## Why CloudCC

Claude Code runs on your computer. That is great until you walk away from it: a long task finishes and you don't know, Claude waits for an approval you can't give, or you want to start something new from the couch.

CloudCC is a small server that runs next to Claude Code on your own machine. It reads every Claude Code folder you have (`~/.claude`, `~/.claude-work`, …), sorts sessions into **projects** and **chats**, and gives you a full web app, on your phone, in your browser or in the desktop app.

Your code and your conversations stay on your computer. There is no CloudCC account and no CloudCC server in the middle.

<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/media/architecture.webp" alt="How CloudCC works: a service on your computer, reached from your phone, laptop or the desktop app over your Wi-Fi, Tailscale or your own domain. Claude Code talks to Anthropic directly." width="100%">

## Features

<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/hero-chat.webp" alt="A CloudCC chat: Claude edits files, runs the tests and reports back" width="100%">

| | |
|---|---|
| **Chat like the VS Code extension** | Model menu (Default, Opus, Fable, Sonnet, Haiku, more models), effort slider and Ultracode. Modes **Manual, Accept edits, Plan, Auto** (Shift+Tab). `/` command menu with project skills first, `@` file mentions, attachments and pasted images, voice dictation, context usage. |
| **Questions and approvals** | Claude's questions dock above the message box; tool approvals with Allow, Always allow or Deny. Notices explain limits, errors and why a turn stopped. |
| **Agent map** | Every sub-agent live: what it is doing, how long it took, tokens used, plus the task list. Each Claude turn reads as a timeline of quiet tool rows with diffs. |
| **Claude in Chrome and artifacts** | Chats can use Claude in Chrome and publish Claude artifacts, as in the CLI and the VS Code extension. Switch each per profile. |
| **Project terminals** | Real shells (PTY) that live on the server: the same tabs on every device, still running after you close the page. Start the Claude CLI, or open a chat in the CLI while the web chat stays read only. |
| **Files and Git** | Browse and edit with syntax highlighting, upload, download. Status, diffs, stage, commit (Claude can write the message), branches, pull, push, open a pull request. |
| **Plugins, skills and connectors** | Browse marketplaces, install plugins, turn skills and MCP connectors on or off, everywhere or per project. Add custom connectors, edit skills, upload a zip. |
| **Add a project** | Open a folder on the computer, clone one of your GitHub repositories (or any git URL), or create a new project. |
| **Every Claude account** | Each `.claude*` folder is a profile. Pick one per session and see each plan's usage (5-hour and weekly limits). |
| **Notifications** | In the app, in the browser and as Web Push on your phone: approvals, questions, finished turns, errors and more. |
| **Phone and desktop** | Installable on phones as a PWA. A native desktop app for macOS, Windows and Linux with a tray icon. |
| **Open it from anywhere** | Local network with a QR code, Tailscale, your own domain through Cloudflare Tunnel (guided, no open ports), or your own reverse proxy. |
| **Always on** | A native background service on macOS, Windows and Linux. Keeps the computer awake while Claude works. Chats cut by a restart show why and offer Continue. |
| **Secure sign-in** | Localhost only by default, Argon2 passwords, passkeys, optional two-factor with recovery codes, per-device sessions. |
| **11 languages** | English, Portuguese (Portugal and Brazil), Spanish, French, German, Italian, Japanese, Korean, Traditional Chinese and Indonesian, in the app, the site and the CLI. |

<table>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/agent-map.webp" alt="The agent map with three sub-agents and a task list"></td>
<td width="50%"><img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/terminal.webp" alt="A project terminal tab"></td>
</tr>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/files.webp" alt="The file browser with a file open in the editor"></td>
<td width="50%"><img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/git.webp" alt="Source control: a diff and the commit history"></td>
</tr>
</table>

## Quick start

**Requirements:** [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and signed in (run `claude` once), and Node.js 22 or newer. Prefer not to install Node? Use the [desktop app](https://cloudcc.dev/download/).

```bash
npx cloudcc
```

CloudCC starts, finds your Claude folders and **opens the setup page in your browser**.

<details>
<summary>Other ways to install</summary>

```bash
# Install globally, then run `cloudcc`
npm install -g cloudcc

# macOS / Linux: checks for Node.js 22+, installs CloudCC with npm, then starts it
curl -fsSL https://cloudcc.dev/install | sh

# Windows (PowerShell): installs Node.js with winget if missing, then CloudCC
irm https://cloudcc.dev/install.ps1 | iex
```

</details>

## First run

The first start prints a **one-time setup link** and opens it for you:

```text
 >_  CloudCC v0.2.0

  ✓ Data folder      ~/.cloudcc
  ✓ Claude profiles  ~/.claude, ~/.claude-work
  ✓ Running on       http://localhost:4317

  → Finish the setup here (one-time link):
    http://localhost:4317/setup?token=…
```

The token means nobody else on your network can claim CloudCC before you. On a machine without a screen (for example over SSH), open the link from another device through an SSH tunnel: `ssh -L 4317:localhost:4317 your-machine`. Lost the link? Run `cloudcc setup`.

The setup takes about two minutes:

1. **Account.** A username and a password of at least 6 characters with a letter, a number and a symbol, not a common one and not your username.
2. **Security** (optional). A passkey (Face ID, Touch ID, Windows Hello, a security key) and/or two-factor codes from an authenticator app, with recovery codes.
3. **Claude profiles.** Every `.claude*` folder found. Keep the ones you want, name them and pick the default.
4. **Git account.** The Git identity and the GitHub or GitLab CLI login (`gh`, `glab`) CloudCC detected.
5. **Always on.** Start with your computer, keep it awake while Claude works, open access on your local network.
6. **Desktop app** (optional, in desktop browsers). A link to download the app.
7. **Done.** Scan the QR code with your phone.

## Using CloudCC

### Home, projects and chats

Home shows what is running now (a session waiting for you is highlighted), recent projects and recent chats. **Projects**, **Chats** and **Running** have their own pages, and **Cmd/Ctrl+K** searches everything.

- A **project** is a folder that looks like code: `.git`, `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `CLAUDE.md` and similar. Sessions in Claude Code worktrees are grouped under their main project. Pin, rename or reclassify any of them.
- A **chat** is a session started anywhere else (home, Downloads, scratch folders).
- **Running** lists sessions started in CloudCC, sessions running in a terminal or IDE on the same computer, and terminals running a command.
- **Add project** opens a folder, clones one of your GitHub repositories (through `gh`) or any git URL, or creates a new project with optional `git init` and README.

### A session

The bar at the top switches between four views:

- **Chat**: the conversation, drawn like the VS Code extension. Model, effort and mode in the message box, `/` for commands, `@` to mention a file, attachments, the agent map, usage, status and `CLAUDE.md` panels, export to Markdown.
- **Terminal**: the project's terminals. New terminal, terminal in a folder, Claude Code (CLI), or **Open this chat in the CLI**: the web chat turns read only with a Go to Terminal bar until Claude leaves the terminal.
- **Files**: the project's files with an editor (Cmd/Ctrl+S saves), upload, download, rename and delete.
- **Git**: changes, diffs, stage, commit with a message you or Claude write, branches, pull, push and a link to open a pull request.

### Plugins

The **Plugins** page manages what each Claude profile can use: installed plugins, marketplaces and their catalog, skills, and MCP connectors with their status. Turn things on everywhere or only for a project. Installing anything that runs code asks you to confirm first.

<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/plugins.webp" alt="The Plugins page with installed plugins, a connector and skills" width="100%">

### Accounts and usage

Each `~/.claude*` folder is a profile. With one profile the switcher stays out of the way. **Account and usage** shows each plan's limits, the same numbers as `/usage` in Claude Code.

### Settings

Remote access, Security (password, passkeys, two-factor, signed-in devices), Notifications, Claude profiles (including the Claude in Chrome and artifacts switches), Git accounts and the Projects folder, the background service, Appearance (Graphite, Slate, Zinc or Light theme, accent color, interface size, chat width), Language and Dictation (Claude Code's voice dictation or the browser's).

## On your phone

CloudCC is a Progressive Web App on phones and tablets. Open your CloudCC address and add it to the home screen to get an icon and a full-screen app:

- **iPhone and iPad:** in Safari, tap Share, then Add to Home Screen.
- **Android:** in Chrome, open the menu, then tap Install app.

Over plain `http://` (for example a LAN address), iPhone and iPad still install, but notifications need HTTPS, and Android Chrome only adds a browser shortcut. Use Tailscale or a custom domain for HTTPS (see [Open it from anywhere](#open-it-from-anywhere)).

<p align="center">
<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/phone-home.webp" alt="The CloudCC home screen on a phone" width="260">
&nbsp;&nbsp;
<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/phone-chat.webp" alt="A chat on a phone" width="260">
</p>

## Notifications

CloudCC tells you when Claude needs approval, asks a question, finishes, stops with an error, and optionally when a sub-agent finishes, a long terminal command ends or usage is near the limit. Choose the events in **Settings › Notifications**.

- **In the app:** toasts, an unread count in the tab title and a dot on the favicon.
- **In the browser:** system notifications while the page is hidden.
- **Web Push:** sent from your computer to your phone (VAPID keys stay in your data folder), even with CloudCC closed on the phone.
- **Desktop app:** native notifications, also while the window is hidden.

## Open it from anywhere

CloudCC always listens on `127.0.0.1`. Choose how else you reach it in **Settings › Remote access**:

| Option | You need | Good for |
|---|---|---|
| Local network | Nothing | A phone on the same Wi-Fi (QR code) |
| Tailscale | The Tailscale app on each device | Private HTTPS access, no domain |
| Custom domain (Cloudflare Tunnel) | A domain using Cloudflare DNS | Your own address from any browser, no open ports |
| Advanced | Your own reverse proxy | An existing VPS, Caddy, nginx |

<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/remote.webp" alt="Remote access settings: the local network with a QR code and the ways to connect from anywhere" width="100%">

### Local network

Turn on **Local network** and CloudCC also listens on your LAN address (for example `http://192.168.1.42:4317`). Localhost keeps working while you switch it on or off.

### Tailscale

Install [Tailscale](https://tailscale.com/download) on the computer and your phone, sign in to both with the same account, and choose **Tailscale**. CloudCC runs `tailscale serve` and gives you an HTTPS address like `https://my-pc.tail1234.ts.net` that only your devices can reach.

### Custom domain with Cloudflare Tunnel (guided)

1. Install `cloudflared`: `brew install cloudflared` (macOS), `winget install Cloudflare.cloudflared` (Windows) or the [Linux packages](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/).
2. Your domain's DNS must be on Cloudflare (free). The domain stays registered where it is; you only change its nameservers. Check that your website and email records came across.
3. In CloudCC, choose **Custom domain**, sign in to Cloudflare, pick the domain and type a hostname such as `claude.example.com`.

CloudCC creates the tunnel and the DNS record, and keeps the tunnel running, also after a restart.

### Advanced: bring your own proxy

Point any reverse proxy at the local port and enter the public URL. Make sure it forwards WebSockets. With Caddy:

```caddyfile
claude.example.com {
  reverse_proxy localhost:4317
}
```

> Exposing CloudCC to the internet makes its sign-in page public. Use a strong password and add a passkey or two-factor.

## Background service

CloudCC can start when you log in and restart if it stops. The setup offers it, or run `cloudcc service install`. It installs **for your user only**, so it never asks for an admin password.

| System | How it starts | Keeps awake with |
|---|---|---|
| macOS | LaunchAgent `~/Library/LaunchAgents/dev.cloudcc.plist` | `caffeinate` |
| Windows | Task Scheduler task `CloudCC` at log on (hidden window) | `SetThreadExecutionState` |
| Linux | systemd user unit `~/.config/systemd/user/cloudcc.service` + lingering | `systemd-inhibit` |

If you started CloudCC with `npx`, installing the service first installs CloudCC globally, so the service doesn't depend on npm's temporary cache. Keeping the computer awake can be turned off in Settings.

**Restarts.** A restart closes the chats and terminals running inside CloudCC. Chats that were in the middle of a turn show why Claude stopped and a **Continue** button; a message sent to a chat the restart closed resumes the session instead of failing.

## Desktop app

CloudCC also comes as an app for macOS, Windows and Linux (`apps/desktop`, Electron). Download it from [cloudcc.dev/download](https://cloudcc.dev/download/). It is a native window and a tray (menu bar) icon on top of the background service, and never runs a second server.

The first launch asks where CloudCC runs and remembers the answer (change it later with **Switch Connection…** in the app menu or the tray):

- **Use this computer:** the app runs CloudCC here, as described below. If CloudCC is already running, the start screen says so and picks this option.
- **Connect to another computer:** enter the address of a CloudCC running elsewhere (a Tailscale address such as `https://my-pc.tailnet.ts.net`, a public URL, or `http://192.168.1.64:4317` on the LAN). The app checks that a CloudCC answers there (`/api/status`), warns before using plain http over the internet, and then shows it in the window, where you sign in as in a browser. Nothing is installed or started on this computer. Only that address loads inside the window (other links open in the browser), certificate errors are never bypassed, and notifications work as they do locally. The tray shows which computer you are connected to; chat counts and service controls are only there for this computer. If the other computer cannot be reached at launch, the app offers Try Again or Switch Connection. The last few addresses are kept for one-click reuse.

On this computer:

- **No CloudCC yet:** the app installs the background service itself, running the copy of CloudCC bundled inside the app, then opens the setup in its window. No Node.js install needed.
- **CloudCC already installed with npm:** the app finds the running service and connects to it. If the app bundles a newer CloudCC, it asks before switching the service to the app's copy.
- **Closing the window** keeps the app in the tray and the service running, so your phone can still reach the computer. The tray shows running chats and approvals waiting, and has Pause / Resume service, Open at Login, Check for Updates, Quit App and Stop Service and Quit.
- **Notifications** from the web app become native notifications, also while the window is hidden; clicking one brings the window back.
- **Passkeys:** the app's window cannot use the system's passkeys, so **Sign in with a passkey** runs in your default browser and hands a single-use code back to the app (PKCE, valid for 2 minutes). The browser stays signed out. Add new passkeys from a browser.
- **Updates:** the app checks GitHub Releases. Windows and the Linux AppImage update in place; see [Releases](#releases) for macOS.

**How it runs the engine.** The service runs CloudCC on the app's own runtime: the app's binary started with `ELECTRON_RUN_AS_NODE=1` behaves as the Node.js it embeds (Node 24 in Electron 45). The service definition points at a small launcher in `~/.cloudcc/desktop-engine.mjs`, which finds the engine inside the app wherever it is, so the service keeps working after the app updates itself and with an AppImage. The native modules (node-pty, argon2) are N-API prebuilds and the Claude Code binary is a standalone executable, so nothing is rebuilt for Electron.

**How the tray reads state.** The server writes a random token to `~/.cloudcc/desktop-token` (readable by your user only). The app sends it to `GET /api/desktop/status`, which answers only direct loopback requests (never through Tailscale Serve, a tunnel or a proxy). The web UI in the window uses the normal sign-in.

### Building it

```bash
pnpm install
pnpm desktop:dev      # builds CloudCC, then opens the app (development runs never touch the background service)
pnpm desktop:build    # installers for this platform in apps/desktop/release
```

Try it without touching your real data or service: `CLOUDCC_DESKTOP_HOME` and `CLOUDCC_DESKTOP_PORT` move the data folder and port, and `CLOUDCC_DESKTOP_ENGINE=child` (the default when not packaged) runs the engine as a child of the app instead of the service:

```bash
CLOUDCC_DESKTOP_HOME=/tmp/cc-desktop CLOUDCC_DESKTOP_PORT=4391 pnpm desktop:dev
```

### Releases

Push a tag `desktop-v<version>` matching `apps/desktop/package.json`. The `Desktop release` workflow builds macOS (dmg and zip, Apple Silicon and Intel), Windows (NSIS installer, per user) and Linux (AppImage and deb), and attaches them to a **draft** GitHub Release with the `latest*.yml` files the auto-updater reads. Publish the draft to ship it. The updater reads the latest release of this repository, so keep GitHub Releases for the desktop app (or mark other releases as pre-releases).

The file names carry no version (`CloudCC-mac-arm64.dmg`, `CloudCC-mac-x64.dmg`, `CloudCC-win-x64.exe`, `CloudCC-linux-x86_64.AppImage`, `CloudCC-linux-amd64.deb`), so cloudcc.dev/download links straight to `releases/latest/download/<file>`. The download buttons on the site and the download banner and setup step in the web app are switched on by `DESKTOP_RELEASED` in `apps/site/lib/download.ts` and `packages/cloudcc/web/src/lib/desktop.ts`.

The builds are **unsigned** for now:

- **macOS:** the app is signed ad hoc. The first launch needs right-click › Open (or System Settings › Privacy & Security › Open Anyway, or `xattr -dr com.apple.quarantine /Applications/CloudCC.app`). It cannot install updates by itself: it tells you a new version is out and opens the download page.
- **Windows:** SmartScreen shows "Windows protected your PC" until the installer is signed (More info › Run anyway). Updates install in place.
- **Linux:** the AppImage updates in place; the deb updates through a new download.

When signing is added: for macOS, an Apple Developer ID Application certificate (`CSC_LINK`, `CSC_KEY_PASSWORD`), `hardenedRuntime: true` with `build/entitlements.mac.plist` (the engine loads native modules and needs JIT), and notarization (`APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`), plus `CLOUDCC_MAC_SIGNED=1` when bundling so the app installs updates itself. Every executable inside the app, including the Claude Code binary in the engine, must be signed for notarization to pass. For Windows, a code signing certificate (`WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`, or Azure Trusted Signing); signed updates are then also checked against the publisher.

## CLI reference

```text
cloudcc                      Start CloudCC (same as `cloudcc start`)
cloudcc start [options]
    -p, --port <port>        Port to listen on (default 4317)
    --host <host>            Address to bind (default 127.0.0.1, or 0.0.0.0 with LAN access on)
    --no-open                Don't open the browser
cloudcc setup                Print (and open) the one-time setup link
cloudcc status               Is CloudCC running?
cloudcc service install      Install the background service and start it
cloudcc service uninstall    Remove the background service
cloudcc service status       Show the state of the service (--json for scripts)
cloudcc service start        Start the background service
cloudcc service stop         Stop it (it starts again at your next login)
cloudcc reset-password       Set a new password (also turns off two-factor and signs out every device)
cloudcc help [command]       Help for a command

Global options
    --lang <code>            Language for messages: en, pt-PT, pt-BR, es, fr, de, it, ja, ko, zh-TW, id
    -v, --version            Print the version
    -h, --help               Show help
```

Without `--lang`, the CLI uses `CLOUDCC_LANG`, then `LC_ALL`, `LC_MESSAGES`, `LANG` and the system locale. If CloudCC is already running on the port, `cloudcc` just opens it.

## Configuration and data

CloudCC keeps its own data in `~/.cloudcc` (or `CLOUDCC_HOME`):

| Path | What |
|---|---|
| `config.json` | Account (Argon2 hash), passkeys, device sessions, profiles, saved projects, remote access settings. Readable only by you. |
| `meta.json` | Pins, renamed sessions and project overrides. |
| `notifications.json` | Notification settings, Web Push subscriptions and VAPID keys. |
| `interrupted.json` | Chats a restart cut in the middle of a turn. |
| `icons/` | Cached plugin and connector icons. |
| `desktop-token` | Token the desktop app uses to read the tray state. |
| `logs/cloudcc.log` | Output of the background service. |

CloudCC **reads** Claude Code's session files and never edits them; pins and names live in `meta.json`. Sessions you start in CloudCC are regular Claude Code sessions, so they also show up in the CLI and in your IDE.

Environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `CLOUDCC_HOME` | `~/.cloudcc` | Where CloudCC stores its data |
| `CLOUDCC_SCAN_HOME` | your home folder | Folder scanned for `.claude*` profiles |
| `CLOUDCC_LANG` | system locale | Language of the CLI |
| `CLOUDCC_CLAUDE_BIN` | bundled with the Agent SDK | Path to the Claude Code binary used for plugin commands |
| `CLOUDCC_NO_SERVICE` | unset | Refuse to install, start or stop the background service in this run |
| `CLOUDCC_DEBUG` | unset | Print server errors, notification errors and Claude's stderr |

## Security

CloudCC gives whoever signs in a terminal on your computer. It is built with that in mind:

- **Localhost only by default.** LAN and remote access are opt-in.
- **One-time setup link.** Only someone who can see your terminal can create the account.
- **Passwords:** at least 6 characters with a letter, a number and a symbol, checked against common passwords and your username, hashed with Argon2id.
- **Passkeys** (WebAuthn) to sign in without the password. Browsers allow them on `https://` addresses and on `localhost`, and a passkey works on the address it was made on, so add one for each address you use.
- **Two-factor** with any TOTP app, plus single-use recovery codes.
- **Lockout:** 5 failed sign-ins (password or passkey) lock sign-in for 15 minutes.
- **Device sessions:** 30-day HttpOnly, SameSite cookies, listed in Settings and revocable one by one. Changing the password signs out every other device.
- **Cross-site protection:** state-changing requests and WebSockets must come from the CloudCC page itself.
- **Files stay inside projects:** the file manager refuses paths outside the project, symlinks included.
- **Code runs only when you say so:** installing plugins or adding stdio MCP servers asks for confirmation first.
- **Claude's permissions still apply:** the modes and the rules in your `settings.json` work as in the CLI; approvals simply appear in the browser.

Found a vulnerability? See [SECURITY.md](SECURITY.md).

## Troubleshooting

<details>
<summary><b>The browser didn't open</b></summary>

Copy the link printed in the terminal. Lost it? Run `cloudcc setup`.
</details>

<details>
<summary><b>Port 4317 is already in use</b></summary>

Run `cloudcc start --port 4318`. If CloudCC itself is already running (for example as a service), `cloudcc` just opens it. `cloudcc service status` shows what is installed and running.
</details>

<details>
<summary><b>I forgot my password or lost my phone</b></summary>

On the computer, run `cloudcc reset-password`. It also turns off two-factor and signs out every device.
</details>

<details>
<summary><b>"Not signed in to Claude" or authentication errors in a chat</b></summary>

CloudCC uses your existing Claude Code login. Run `claude` in a terminal and sign in (or `/login`). For a second profile, run `CLAUDE_CONFIG_DIR=~/.claude-work claude` once and sign in there.
</details>

<details>
<summary><b>My phone cannot reach the LAN address</b></summary>

Turn on Local network in Settings, check that both devices are on the same Wi-Fi, and allow Node.js (or the CloudCC app) in your firewall.
</details>

<details>
<summary><b>Notifications don't arrive on my phone</b></summary>

Web Push needs HTTPS (Tailscale or a custom domain). On iPhone and iPad it only works in the app added to the Home Screen. Send a test from Settings › Notifications.
</details>

<details>
<summary><b>The terminal does not open on macOS</b></summary>

Reinstall with `npm i -g cloudcc`; CloudCC repairs the terminal helper permissions when it starts.
</details>

<details>
<summary><b>The service doesn't start on Linux after a reboot</b></summary>

Lingering keeps user services running without an open session. Run `loginctl enable-linger $USER` (it may ask for your password once).
</details>

## Development

This repository is a pnpm workspace (pnpm 11, Node 22 or later):

```text
packages/cloudcc     The npm package: CLI + server (Node, Hono, ws, Claude Agent SDK, node-pty) and the web app (React 19, Vite, Tailwind v4)
apps/site            cloudcc.dev: the landing page, docs and download page (Next.js, static export on GitHub Pages)
apps/desktop         The desktop app (Electron): window, tray and installers around the background service
```

```bash
pnpm install
pnpm dev            # server on :4317 with reload + Vite on :5173 (open http://localhost:5173)
pnpm build          # builds packages/cloudcc/dist (web app and CLI)
pnpm typecheck      # every package
pnpm site:dev       # the website on :3000
pnpm site:build     # static export of the website
pnpm desktop:dev    # the desktop app (see Desktop app)
```

Try it without touching your real data: point it at another data folder and a fake home with demo profiles.

```bash
CLOUDCC_HOME=/tmp/cc-data CLOUDCC_SCAN_HOME=/tmp/fake-home CLOUDCC_ALLOW_TMP=1 pnpm dev
```

`CLOUDCC_ALLOW_TMP=1` lets folders under the temp directory count as projects. `src/shared/api.ts` is the API contract between the server and the web app; change it first.

## Roadmap

- [ ] Signed and notarized desktop builds (no first-launch warning, in-place updates on macOS)

Ideas and requests are welcome in [GitHub issues](https://github.com/MiguellBrandao/cloudcc/issues).

## FAQ

**Is this an official Anthropic product?**
No. CloudCC is a community project and is not affiliated with Anthropic. It uses the official [Claude Agent SDK](https://docs.claude.com/en/api/agent-sdk/overview) and your own Claude Code login.

**Does it cost anything?**
CloudCC is free and open source. Your Claude usage is billed as usual by your Claude plan or API key.

**Does my code go through a CloudCC server?**
No. CloudCC runs on your computer. Only what Claude Code already sends to Anthropic leaves it. With Cloudflare or Tailscale, traffic goes through your own account on their network, encrypted, but there is no CloudCC service in between.

**Can I use it with more than one Claude account?**
Yes. Every `~/.claude*` folder is a profile, each new session runs with the profile you pick, and the usage page shows each plan's limits.

**Do I need the desktop app?**
No. `npx cloudcc` gives you the same CloudCC in your browser. The app adds a window, a tray icon, native notifications and installs without Node.js.

**Where do I report bugs?**
Open an issue on [GitHub](https://github.com/MiguellBrandao/cloudcc/issues).

## License

[MIT](LICENSE) © 2026 Miguel Brandão
