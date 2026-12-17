<div align="center">

<img src="docs/images/logo.svg" width="72" height="72" alt="CloudCC logo">

# CloudCC

**Your own cloud for Claude Code.**

Run it on your computer. Open your projects, chats, live sessions, terminal, files and Git<br>
from your phone, your laptop or your own domain.

[![npm](https://img.shields.io/npm/v/cloudcc?color=F0883E&label=npm)](https://www.npmjs.com/package/cloudcc)
[![License: MIT](https://img.shields.io/badge/license-MIT-3FB97A)](LICENSE)
![Node](https://img.shields.io/badge/node-%E2%89%A522-6CB6FF)
![Platforms](https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-supported-9A9DA3)
[![CI](https://github.com/MiguellBrandao/cloudcc/actions/workflows/ci.yml/badge.svg)](https://github.com/MiguellBrandao/cloudcc/actions/workflows/ci.yml)

```bash
npx cloudcc
```

<img src="docs/images/home.png" alt="CloudCC home screen with projects, chats and running sessions" width="100%">

</div>

---

## Contents

- [Why CloudCC](#why-cloudcc)
- [Features](#features)
- [Quick start](#quick-start)
- [First run, step by step](#first-run-step-by-step)
- [Using CloudCC](#using-cloudcc)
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

Claude Code runs on your computer. That is great until you walk away from it: a long task finishes and you don't know, Claude waits for a permission you can't give, or you want to start something new from the couch.

CloudCC is a small server that runs next to Claude Code on your own machine. It reads every Claude Code folder you have (`~/.claude`, `~/.claude-work`, …), sorts sessions into **projects** and **chats**, and gives you a full web app, installable on your phone, to keep working from anywhere.

Your code and your conversations never leave your computer. There is no CloudCC account and no CloudCC server in the middle.

## Features

| | |
|---|---|
| **Projects and chats, sorted for you** | Every session from every `.claude*` folder. Folders that look like code (Git, `package.json`, `pyproject.toml`, `CLAUDE.md`…) become projects; the rest (home, Downloads, scratch folders) are chats. You can override it. |
| **Full chat, like Claude Code in VS Code** | Model picker (Opus, Sonnet, Haiku, Fable), reasoning effort, **Auto / Plan / Accept edits / Manual** modes (Shift+Tab), file and image attachments, `@` file mentions, `/` commands, context usage, tool calls with diffs, and permission requests you approve from your phone. |
| **Real shell** | The `claude` CLI or your own shell in a real terminal (PTY), with tabs and a key row (Esc, Tab, Ctrl+C, arrows) for phone keyboards. Disconnect and come back: the terminal is still there. |
| **File manager** | Browse, edit with syntax highlighting, upload (drag and drop), download, rename, delete. |
| **Source control** | Git status, diffs, stage, commit (Claude can write the message), branches, pull, push, open a pull request. |
| **Running and archived** | See what is running right now, including sessions started in your terminal or IDE, and archive what you are done with. |
| **Several Claude accounts** | Each `.claude*` folder is a profile. Pick the account when you start a session. With one profile, the switcher stays out of the way. |
| **Open it from anywhere** | Local network with a QR code, Tailscale, or your own domain through Cloudflare Tunnel, without opening ports. Or bring your own reverse proxy. |
| **Always on** | Installs itself as a native background service on macOS, Windows and Linux, and keeps the computer awake while Claude works. |
| **Secure by default** | Localhost only until you say otherwise, Argon2 passwords, passkeys (Face ID, Touch ID, Windows Hello), optional two-factor (TOTP) with recovery codes, per-device sessions you can revoke, lockout after failed attempts. |

<table>
<tr>
<td width="50%"><img src="docs/images/chat.png" alt="Chat view with tool calls and a permission request"></td>
<td width="50%"><img src="docs/images/shell.png" alt="Shell view running the claude CLI"></td>
</tr>
<tr>
<td width="50%"><img src="docs/images/files.png" alt="File manager with code editor"></td>
<td width="50%"><img src="docs/images/git.png" alt="Source control with diff"></td>
</tr>
</table>

## Quick start

**Requirements:** [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and signed in, and Node.js 22 or newer.

```bash
npx cloudcc
```

That's it. CloudCC starts, finds your Claude folders and **opens the setup page in your browser**.

<details>
<summary>Other ways to install</summary>

```bash
# Install globally, then run `cloudcc`
npm install -g cloudcc

# macOS / Linux one-liner (installs Node first if you need it)
curl -fsSL https://cloudcc.dev/install | sh

# Windows (PowerShell)
irm https://cloudcc.dev/install.ps1 | iex
```

</details>

## First run, step by step

When CloudCC starts for the first time it prints a **one-time setup link** and opens it for you:

```text
 >_  CloudCC v0.1.0

  ✓ Data folder   ~/.cloudcc
  ✓ Claude profiles found: ~/.claude, ~/.claude-work
  ✓ Running on    http://localhost:4317

  → Finish the setup here (one-time link):
    http://localhost:4317/setup?token=…
```

The link carries a token, so nobody else on your network can claim your CloudCC before you do. On a machine without a screen (for example over SSH), just open the printed link from another device.

The setup takes about two minutes:

1. **Create your account.** A username and a password of at least 6 characters with a letter, a number and a symbol, not a common one and not your username. You can show the password while typing, and there is a confirmation field and a strength meter.

   <img src="docs/images/setup.png" alt="Setup, step 1: create your account" width="100%">

2. **Security (optional).** Add a passkey to sign in with Face ID, Touch ID, Windows Hello or a security key, and/or scan a QR code with any authenticator app (1Password, Google Authenticator, Authy…) and save the 10 recovery codes. You can skip this and do it later in **Settings › Security**.
3. **Claude profiles.** CloudCC lists every `.claude*` folder it found. Keep the ones you want, give them a name ("Personal", "Work") and pick the default.
4. **Git account.** CloudCC shows the Git identity and GitHub account it detected (through the `gh` CLI). Not signed in? Run `gh auth login` later from the Terminal tab.
5. **Always on.** CloudCC shows the operating system it detected and offers to start with your computer, keep it awake while Claude works, and open access on your local network.
6. **Done.** Scan the QR code with your phone and you're in.

## Using CloudCC

### Home

Running sessions sit at the top (a session waiting for your approval is highlighted). Below, four tabs: **Projects**, **Chats**, **Running** and **Archive**. Search filters everything as you type.

### Projects and chats

A session belongs to a **project** when its folder still exists and looks like code: it has `.git`, `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `CLAUDE.md` or a similar file. Sessions started in your home folder, `Downloads`, `Documents`, `Desktop` or temporary scratch folders are **chats**. Sessions in Claude Code worktrees (`…/.claude/worktrees/…`) are grouped under their main project.

A project page lists its sessions (filter by running, stopped, archived), shows a preview of `CLAUDE.md` and lets you start a new **chat** or **shell** with the account you choose.

### A session

The bar at the top switches between four views of the same session:

- **Chat**: the conversation, rendered like Claude Code in VS Code. Pick the model and effort, cycle the mode with the mode button or **Shift+Tab**, attach files or paste images, type `/` for commands and `@` to mention a file. When Claude asks to run something, approve it with **Allow**, **Always allow** or **Deny**.
- **Terminal**: real terminals that belong to the project, so every chat of the project and every device shows the same tabs. Each opens at the project root (or a folder you pick) and keeps running when you close the page. Start Claude Code in one, or continue a chat in the CLI with `claude --resume`. Commands that are running show up on the Running page.
- **Files**: the project's files with an editor (Cmd/Ctrl+S saves), upload, download and more.
- **Git**: changes, diffs, commit, branches, pull and push.

### On your phone

CloudCC is a Progressive Web App. Open it in Safari or Chrome and choose **Add to Home Screen** to get an app icon and a full-screen view. Every screen adapts to small screens: the sidebar becomes a top bar, the session views become icons, and the terminal gets a row of keys your phone keyboard doesn't have.

<p align="center"><img src="docs/images/mobile.png" alt="CloudCC on a phone" width="300"></p>

## Open it from anywhere

By default CloudCC only listens on `127.0.0.1`, so only your computer can open it. Choose how you reach it in **Settings › Remote access**:

<img src="docs/images/settings.png" alt="Settings, remote access" width="100%">

### Local network

Turn on **Local network** and CloudCC also listens on your LAN address (for example `http://192.168.1.42:4317`). Scan the QR code with a phone on the same Wi-Fi.

### Guided: Cloudflare Tunnel (your own domain)

The best option if you have a domain. Free, with automatic HTTPS and no open ports.

1. Install `cloudflared`: `brew install cloudflared` (macOS), `winget install Cloudflare.cloudflared` (Windows) or the [Linux packages](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/).
2. Your domain's DNS must be on Cloudflare. **The domain stays registered where it is** (Hostinger, GoDaddy, Namecheap…); you only point its nameservers to Cloudflare, which is free. Cloudflare imports your existing DNS records, but check that your website and email records came across.
3. In CloudCC, click **Sign in to Cloudflare**, pick the domain in the page that opens, then type a hostname such as `claude.example.com` and click **Connect**.

CloudCC creates a tunnel called `cloudcc`, adds the DNS record and keeps the tunnel running, including after a restart.

### Tailscale (no domain needed)

Install [Tailscale](https://tailscale.com/download) on your computer and your phone, sign in to both, and click **Enable Tailscale** in CloudCC. You get a private HTTPS address like `https://my-mac.tail1234.ts.net` that only your own devices can reach.

### Advanced: I'll handle access

Already have a VPS or a reverse proxy? CloudCC shows its local port. Point your proxy at it and enter the public URL. A minimal Caddy example on a server connected to your computer (for example over WireGuard or Tailscale):

```caddyfile
claude.example.com {
  reverse_proxy 100.64.0.2:4317
}
```

> Exposing CloudCC to the internet means its login page is public. Use a strong password and turn on two-factor.

## Background service

CloudCC can start when you log in and restart if it stops. The setup offers it, or run `cloudcc service install`. It always installs **for your user only**, so it never asks for an admin password.

| System | How | Where |
|---|---|---|
| macOS | LaunchAgent | `~/Library/LaunchAgents/dev.cloudcc.plist` |
| Windows | Task Scheduler task at log on (hidden window) | Task Scheduler › CloudCC |
| Linux | systemd user service + lingering | `~/.config/systemd/user/cloudcc.service` |

If you started CloudCC with `npx`, installing the service first installs CloudCC globally, so the service doesn't depend on npm's temporary cache. While Claude is working, CloudCC keeps the computer awake (`caffeinate`, `SetThreadExecutionState` or `systemd-inhibit`); you can turn this off in Settings.

## Desktop app

CloudCC also comes as an app for macOS, Windows and Linux (`apps/desktop`, Electron). It is a native window and a
tray (menu bar) icon on top of the background service. It never runs a second server.

The first launch asks where CloudCC runs, and remembers the answer (change it later with **Switch Connection…** in the
app menu or the tray):

- **Use this computer:** the app runs CloudCC here, as described below. If CloudCC is already running, the start
  screen says so and picks this option.
- **Connect to another computer:** enter the address of a CloudCC running elsewhere (a Tailscale address such as
  `https://my-pc.tailnet.ts.net`, a public URL, or `http://192.168.1.64:4317` on the LAN). The app checks that a
  CloudCC answers there (`/api/status`), warns before using plain http over the internet, and then shows it in the
  window, where you sign in as in a browser. Nothing is installed or started on this computer. Only that address
  loads inside the window (other links open in the browser), certificate errors are never bypassed, and
  notifications work as they do locally. The tray shows which computer you are connected to; chat counts and service
  controls are only there for this computer. If the other computer cannot be reached at launch, the app offers Try
  Again or Switch Connection. The last few addresses are kept for one-click reuse.

On this computer:

- **No CloudCC yet:** the app installs the background service itself, running the copy of CloudCC bundled inside the
  app, then opens the setup in its window. No Node.js install needed.
- **CloudCC already installed with npm:** the app finds the running service and connects to it. If the app bundles a
  newer CloudCC, it asks before switching the service to the app's copy.
- **Closing the window** keeps the app in the tray and the service running, so your phone can still reach the computer.
  The tray shows running chats and approvals waiting, and has Pause / Resume service, Open at Login, Check for
  Updates, Quit App and Stop Service and Quit.
- Notifications from the web app become native notifications, also while the window is hidden; clicking one brings
  the window back.

**How it runs the engine.** The service runs CloudCC on the app's own runtime: the app's binary started with
`ELECTRON_RUN_AS_NODE=1` behaves as the Node.js it embeds (Node 24 in Electron 45). The service definition points at a
small launcher in `~/.cloudcc/desktop-engine.mjs`, which finds the engine inside the app wherever it is, so the
service keeps working after the app updates itself and with an AppImage. The native modules (node-pty, argon2) are
N-API prebuilds and the Claude Code binary is a standalone executable, so nothing is rebuilt for Electron.

**How the tray reads state.** The server writes a random token to `~/.cloudcc/desktop-token` (readable by your user
only). The app sends it to `GET /api/desktop/status`, which answers only direct loopback requests (never through
Tailscale Serve, a tunnel or a proxy). The web UI in the window uses the normal sign-in.

### Building it

```bash
pnpm install
pnpm desktop:dev      # builds CloudCC, then opens the app (development runs never touch the background service)
pnpm desktop:build    # installers for this platform in apps/desktop/release
```

Try it without touching your real data or service: `CLOUDCC_DESKTOP_HOME` and `CLOUDCC_DESKTOP_PORT` move the data
folder and port, and `CLOUDCC_DESKTOP_ENGINE=child` (the default when not packaged) runs the engine as a child of the
app instead of the service:

```bash
CLOUDCC_DESKTOP_HOME=/tmp/cc-desktop CLOUDCC_DESKTOP_PORT=4391 pnpm desktop:dev
```

### Releases

Push a tag `desktop-v<version>` matching `apps/desktop/package.json`. The `Desktop release` workflow builds macOS
(dmg and zip, Apple Silicon and Intel), Windows (NSIS installer, per user) and Linux (AppImage and deb), and attaches
them to a **draft** GitHub Release with the `latest*.yml` files the auto-updater reads. Publish the draft to ship it.
The updater reads the latest release of this repository, so keep GitHub Releases for the desktop app (or mark other
releases as pre-releases).

The file names carry no version (`CloudCC-mac-arm64.dmg`, `CloudCC-mac-x64.dmg`, `CloudCC-win-x64.exe`,
`CloudCC-linux-x86_64.AppImage`, `CloudCC-linux-amd64.deb`), so cloudcc.dev/download links straight to
`releases/latest/download/<file>`. Until the first release is published, the site and the web app say "Coming soon":
after publishing it, set `DESKTOP_RELEASED = true` in `apps/site/lib/download.ts` (download buttons) and in
`packages/cloudcc/web/src/lib/desktop.ts` (the download banner and the setup step in desktop browsers).

The builds are **unsigned** for now:

- **macOS:** the app is signed ad hoc. The first launch needs right-click › Open (or
  `xattr -dr com.apple.quarantine /Applications/CloudCC.app`). It cannot install updates by itself: it tells you a new
  version is out and opens the download page.
- **Windows:** SmartScreen shows "Windows protected your PC" until the installer is signed (More info › Run anyway).
  Updates install in place.
- **Linux:** the AppImage updates in place; the deb updates through a new download.

When signing is added: for macOS, an Apple Developer ID Application certificate (`CSC_LINK`, `CSC_KEY_PASSWORD`),
`hardenedRuntime: true` with `build/entitlements.mac.plist` (the engine loads native modules and needs JIT), and
notarization (`APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`), plus `CLOUDCC_MAC_SIGNED=1` when bundling so
the app installs updates itself. Every executable inside the app, including the Claude Code binary in the engine, must
be signed for notarization to pass. For Windows, a code signing certificate (`WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`, or
Azure Trusted Signing); signed updates are then also checked against the publisher.

## CLI reference

```text
cloudcc                      Start CloudCC (same as `cloudcc start`)
cloudcc start [options]
    -p, --port <port>        Port to listen on (default 4317)
    --host <host>            Address to bind (default 127.0.0.1, 0.0.0.0 with LAN access on)
    --no-open                Don't open the browser
cloudcc setup                Print and open the one-time setup link
cloudcc status               Is CloudCC running?
cloudcc service install      Start CloudCC when you log in
cloudcc service uninstall    Remove the background service
cloudcc service status       Show the service state (--json for scripts)
cloudcc service start        Start the installed service
cloudcc service stop         Stop it until you start it again or log in again
cloudcc reset-password       Set a new password (also turns off two-factor and signs out every device)
cloudcc --version
```

## Configuration and data

CloudCC keeps its own data in `~/.cloudcc`:

| File | What |
|---|---|
| `config.json` | Account (Argon2 hash), device sessions, profiles, remote access settings. Readable only by you. |
| `meta.json` | Your archive, pins, renamed sessions and project overrides. |
| `logs/cloudcc.log` | Output of the background service. |

CloudCC **reads** Claude Code's session files and never edits them; archiving and renaming are stored in `meta.json`. Sessions you start in CloudCC are regular Claude Code sessions, so they also show up in the CLI and in your IDE.

Environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `CLOUDCC_HOME` | `~/.cloudcc` | Where CloudCC stores its data |
| `CLOUDCC_SCAN_HOME` | your home folder | Folder scanned for `.claude*` profiles |
| `CLOUDCC_DEBUG` | unset | Print server errors and Claude's stderr |

## Security

CloudCC gives whoever signs in a terminal on your computer. It is built with that in mind:

- **Localhost only by default.** LAN and remote access are opt-in.
- **One-time setup link.** Only someone who can see your terminal can create the account.
- **Strong passwords.** At least 6 characters with a letter, a number and a symbol, checked against common passwords and your username, hashed with Argon2id.
- **Passkeys** (WebAuthn) to sign in without the password. Browsers allow them only on `https://` addresses and on `localhost`, and a passkey works on the address it was made on, so add one for each address you use (for example `localhost` and your own domain).
- **Two-factor authentication** with any TOTP app, plus single-use recovery codes.
- **Lockout**: 5 failed sign-ins lock the account for 15 minutes.
- **Device sessions**: 30-day HttpOnly, SameSite cookies, listed in Settings, revocable one by one. Changing the password signs out every other device.
- **Cross-site protection**: state-changing requests and WebSockets must come from the CloudCC page itself.
- **Files stay inside projects**: the file manager refuses paths outside the project, symlinks included, and serves project files with a sandboxing Content-Security-Policy.
- **Claude's permissions still apply**: the modes and the rules in your `settings.json` work as in the CLI; approvals simply appear in the browser.

Found a vulnerability? See [SECURITY.md](SECURITY.md).

## Troubleshooting

<details>
<summary><b>The browser didn't open</b></summary>

Copy the link printed in the terminal. Lost it? Run `cloudcc setup`.
</details>

<details>
<summary><b>Port 4317 is already in use</b></summary>

Run `cloudcc start --port 4318`. If CloudCC itself is already running (for example as a service), `cloudcc` just opens it.
</details>

<details>
<summary><b>I forgot my password or lost my phone</b></summary>

On the computer, run `cloudcc reset-password`. It also turns off two-factor and signs out every device.
</details>

<details>
<summary><b>The first message takes a while</b></summary>

The very first session after installing prepares Claude Code's runtime, which can take up to a minute. After that, sessions start in well under a second.
</details>

<details>
<summary><b>"Not signed in to Claude" or authentication errors in a chat</b></summary>

CloudCC uses your existing Claude Code login. Run `claude` in a terminal and sign in (or `/login`). For a second profile, run `CLAUDE_CONFIG_DIR=~/.claude-work claude` once and sign in there.
</details>

<details>
<summary><b>The service doesn't start on Linux after a reboot</b></summary>

Lingering keeps user services running without an open session. Run `loginctl enable-linger $USER` (it may ask for your password once).
</details>

## Development

This repository is a pnpm workspace:

```text
packages/cloudcc     The npm package: CLI + server (Node, Hono, Claude Agent SDK, node-pty) and the web app (React, Vite, Tailwind)
apps/site            The website and docs (Next.js, static export)
apps/desktop         The desktop app (Electron): window, tray and installer around the background service
docs/images          Screenshots used in this README
```

```bash
pnpm install
pnpm dev          # server on :4317 with reload + Vite on :5173 (open http://localhost:5173)
pnpm build        # builds packages/cloudcc/dist
pnpm site:dev     # the website on :3000
```

Want to try it without touching your real data? Point it at another folder:

```bash
CLOUDCC_HOME=/tmp/cc-data CLOUDCC_SCAN_HOME=/tmp/fake-home pnpm dev
```

## Roadmap

- [x] Projects, chats, running and archived sessions from every `.claude*` folder
- [x] Live chat with models, effort, modes, attachments, commands and approvals
- [x] Shell, files and Git
- [x] Background service on macOS, Windows and Linux
- [x] Local network, Tailscale, Cloudflare Tunnel and manual remote access
- [ ] Passkeys (Face ID, Touch ID, Windows Hello)
- [ ] Push notifications when Claude finishes or needs approval
- [ ] Light theme
- [ ] More languages

## FAQ

**Is this an official Anthropic product?**
No. CloudCC is a community project and is not affiliated with Anthropic. It uses the official [Claude Agent SDK](https://docs.claude.com/en/api/agent-sdk/overview) and your own Claude Code login.

**Does it cost anything?**
CloudCC is free and open source. Your Claude usage is billed as usual by your Claude plan or API key.

**Does my code go through a CloudCC server?**
No. CloudCC runs on your computer. With Cloudflare or Tailscale, traffic goes through their network to your machine, encrypted, but there is no CloudCC service in between.

**Can I use it with more than one Claude account?**
Yes. Every `~/.claude*` folder with sessions is a profile, and each new session runs with the profile you pick.

## License

[MIT](LICENSE) © 2026 Miguel Brandão
