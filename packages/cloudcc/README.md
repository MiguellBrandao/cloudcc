<div align="center">

<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/docs/images/logo.svg" width="72" height="72" alt="CloudCC logo">

# CloudCC

**Your own cloud for Claude Code.**

Runs on your computer. Open your projects, chats, live sessions, terminals, files and Git<br>
from your phone, your laptop or your own domain.

[![npm](https://img.shields.io/npm/v/cloudcc?color=F0883E&label=npm)](https://www.npmjs.com/package/cloudcc)
[![License: MIT](https://img.shields.io/badge/license-MIT-3FB97A)](https://github.com/MiguellBrandao/cloudcc/blob/main/LICENSE)
![Node](https://img.shields.io/badge/node-%E2%89%A522-6CB6FF)
![Platforms](https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-supported-9A9DA3)

[Website](https://cloudcc.dev) · [Docs](https://cloudcc.dev/docs/) · [Desktop app](https://cloudcc.dev/download/) · [GitHub](https://github.com/MiguellBrandao/cloudcc)

```bash
npx cloudcc
```

<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/media/install.gif" alt="Run npx cloudcc, create your account in the browser and see every Claude Code project on your computer" width="100%">

</div>

## What it is

CloudCC is a small server that runs next to Claude Code on your own machine. It reads every Claude Code folder you have (`~/.claude`, `~/.claude-work`, …), sorts sessions into **projects** and **chats**, and gives you a full web app to keep working from your phone, another computer or your own domain.

Your code and your conversations stay on your computer. There is no CloudCC account and no CloudCC server in the middle.

<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/media/architecture.webp" alt="How CloudCC works: a service on your computer, reached from your phone, laptop or the desktop app over your Wi-Fi, Tailscale or your own domain. Claude Code talks to Anthropic directly." width="100%">

**Prefer an app?** The [desktop app](https://cloudcc.dev/download/) for macOS, Windows and Linux installs everything it needs, without Node.js. It is also on [GitHub Releases](https://github.com/MiguellBrandao/cloudcc/releases/latest).

## Features

<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/hero-chat.webp" alt="A CloudCC chat: Claude edits files, runs the tests and reports back" width="100%">

| | |
|---|---|
| **Chat like the VS Code extension** | Model menu (Default, Opus, Fable, Sonnet, Haiku, more models), effort and Ultracode. Modes **Manual, Accept edits, Plan, Auto** (Shift+Tab). `/` commands, `@` file mentions, attachments, voice dictation, questions and approvals, notices. |
| **Agent map** | Every sub-agent live, with its activity, duration and tokens, plus the task list. Each turn reads as a timeline of tool rows with diffs. |
| **Claude in Chrome and artifacts** | Chats can use Claude in Chrome and publish Claude artifacts, switched per profile. |
| **Project terminals** | Real shells that live on the server, the same tabs on every device. Open a chat in the Claude CLI while the web chat stays read only. |
| **Files and Git** | Edit files, upload and download. Diffs, commit (Claude can write the message), branches, pull, push. |
| **Plugins, skills and connectors** | Marketplaces, plugins, skills and MCP connectors, everywhere or per project. |
| **Add a project** | Open a folder, clone from GitHub or any git URL, or start a new project. |
| **Every Claude account** | Each `.claude*` folder is a profile, with its plan usage. |
| **Notifications** | In the app, in the browser and as Web Push on your phone. |
| **On your phone** | Installable as a PWA, with a layout made for small screens. |
| **Open it from anywhere** | Local network (QR code), Tailscale, Cloudflare Tunnel with your domain (guided), or your own proxy. |
| **Always on** | A background service on macOS, Windows and Linux that keeps the computer awake while Claude works and recovers chats after a restart. |
| **Secure sign-in** | Localhost only by default, Argon2 passwords, passkeys, optional two-factor. |
| **11 languages** | In the app, the CLI and the site. |

<table>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/agent-map.webp" alt="The agent map with three sub-agents and a task list"></td>
<td width="50%"><img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/terminal.webp" alt="A project terminal tab"></td>
</tr>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/plugins.webp" alt="The Plugins page"></td>
<td width="50%"><img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/git.webp" alt="Source control: a diff and the commit history"></td>
</tr>
</table>

## Quick start

**Requirements:** [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and signed in (run `claude` once), and Node.js 22 or newer.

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

The first start prints a **one-time setup link** (`http://localhost:4317/setup?token=…`) and opens it. Only someone who can see your terminal can create the account. On a machine without a screen, open it through an SSH tunnel (`ssh -L 4317:localhost:4317 your-machine`), or print it again with `cloudcc setup`.

The setup takes about two minutes: your account (password, plus an optional passkey and two-factor), the Claude profiles to show, your Git account, and **Always on**: start with your computer, keep it awake while Claude works and open access on your local network. Then scan the QR code with your phone.

## On your phone

Open your CloudCC address on the phone and add it to the home screen:

- **iPhone and iPad:** in Safari, tap Share, then Add to Home Screen.
- **Android:** in Chrome, open the menu, then tap Install app.

Over plain `http://` (a LAN address), notifications on iPhone and iPad need HTTPS and Android only adds a shortcut. Tailscale or a custom domain gives you HTTPS.

<p align="center">
<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/phone-home.webp" alt="The CloudCC home screen on a phone" width="240">
&nbsp;&nbsp;
<img src="https://raw.githubusercontent.com/MiguellBrandao/cloudcc/main/apps/site/public/screenshots/phone-chat.webp" alt="A chat on a phone" width="240">
</p>

## Open it from anywhere

CloudCC always listens on `127.0.0.1:4317`. Choose how else you reach it in **Settings › Remote access**:

| Option | You need | Good for |
|---|---|---|
| Local network | Nothing | A phone on the same Wi-Fi (QR code) |
| Tailscale | The Tailscale app on each device | Private HTTPS access, no domain |
| Custom domain (Cloudflare Tunnel) | A domain using Cloudflare DNS and `cloudflared` | Your own address, no open ports |
| Advanced | Your own reverse proxy (with WebSockets) | An existing VPS, Caddy, nginx |

Step-by-step guides are in the [docs](https://cloudcc.dev/docs/#remote).

## Background service

CloudCC installs as a service **for your user only** (no admin password): a LaunchAgent on macOS, a Task Scheduler task on Windows, a systemd user unit on Linux. The setup offers it, or run `cloudcc service install`. When started with `npx`, installing the service first installs CloudCC globally so it doesn't depend on npm's cache.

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

## Configuration and data

CloudCC keeps its data in `~/.cloudcc`: `config.json` (account, devices, profiles, remote access; readable only by you), `meta.json` (pins and names), `notifications.json` and `logs/cloudcc.log`. It **reads** Claude Code's session files and never edits them. Sessions started in CloudCC are regular Claude Code sessions, so they also show up in the CLI and your IDE.

| Variable | Default | Meaning |
|---|---|---|
| `CLOUDCC_HOME` | `~/.cloudcc` | Where CloudCC stores its data |
| `CLOUDCC_SCAN_HOME` | your home folder | Folder scanned for `.claude*` profiles |
| `CLOUDCC_LANG` | system locale | Language of the CLI |
| `CLOUDCC_CLAUDE_BIN` | bundled with the Agent SDK | Path to the Claude Code binary used for plugin commands |
| `CLOUDCC_NO_SERVICE` | unset | Refuse to install, start or stop the background service in this run |
| `CLOUDCC_DEBUG` | unset | Print server errors and Claude's stderr |

## Security

CloudCC gives whoever signs in a terminal on your computer, so: localhost only until you turn on remote access, a one-time setup link, Argon2id passwords, passkeys, TOTP two-factor with recovery codes, a 15-minute lockout after 5 failed sign-ins, 30-day per-device sessions you can revoke, cross-site request protection, a file manager that stays inside the project, and a confirmation before anything that runs code is installed. Claude Code's permission modes and your `settings.json` rules still apply.

Found a vulnerability? See [SECURITY.md](https://github.com/MiguellBrandao/cloudcc/blob/main/SECURITY.md).

## Troubleshooting

- **The browser didn't open:** copy the link printed in the terminal, or run `cloudcc setup`.
- **Port 4317 is in use:** `cloudcc start --port 4318`. If CloudCC is already running, `cloudcc` just opens it.
- **Forgot the password or lost your phone:** run `cloudcc reset-password` on the computer.
- **"Not signed in to Claude":** run `claude` in a terminal and sign in. For a second profile: `CLAUDE_CONFIG_DIR=~/.claude-work claude`.
- **The phone cannot reach the LAN address:** turn on Local network in Settings, use the same Wi-Fi and allow Node.js in your firewall.
- **Linux service doesn't start after a reboot:** `loginctl enable-linger $USER`.

More in the [docs](https://cloudcc.dev/docs/#troubleshooting).

## FAQ

**Is this an official Anthropic product?** No. CloudCC is a community project, not affiliated with Anthropic. It uses the official [Claude Agent SDK](https://docs.claude.com/en/api/agent-sdk/overview) and your own Claude Code login.

**Does it cost anything?** CloudCC is free and open source. Claude usage is billed as usual by your plan or API key.

**Does my code go through a CloudCC server?** No. CloudCC runs on your computer; only what Claude Code already sends to Anthropic leaves it.

## License

[MIT](https://github.com/MiguellBrandao/cloudcc/blob/main/LICENSE) © 2026 Miguel Brandão
