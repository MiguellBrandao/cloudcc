# Translating CloudCC

Every piece of text in the web app lives in these JSON files. `en/` is the source. Every other folder starts as a
copy of English: replace the values, never the keys.

## Files

| Folder | Language |
|---|---|
| `en` | English (source) |
| `pt-PT` | Português (Portugal) |
| `pt-BR` | Português (Brasil) |
| `es` | Español |
| `fr` | Français |
| `de` | Deutsch |
| `it` | Italiano |
| `ja` | 日本語 |
| `ko` | 한국어 |
| `zh-TW` | 繁體中文 (台灣) |
| `id` | Bahasa Indonesia |

Each language has the same namespaces, split by area of the app:

- `common`: buttons and words used everywhere, times and sizes
- `nav`: sidebar, phone tab bar, search, project header
- `home`: the home page and a project's page
- `lists`: Projects, Chats and Running
- `chat`: the chat, the message box, models, notices
- `terminal`, `files`, `git`: the project tools
- `settings`, `auth` (setup and sign-in), `usage`, `plugins`
- `errors`: messages the server sends, by code
- `addProject`: Add project (open a folder, clone, new project) and the Projects folder setting

`index.ts` in each folder loads the files; do not edit it. A key missing from a language falls back to English, so a
partial translation still works.

## Tone

- Short, plain and friendly. Talk to the person as "you". Use the informal "you" where the language has a choice
  (tu in pt-PT, você in pt-BR, tú in es, du in de, tu in it; vous is fine in fr).
- Say what happens, not how it is built. Match the length of the English where you can: buttons and tabs are narrow,
  above all on a phone.
- No em dashes. Keep the English punctuation style: sentences end with a full stop, labels and buttons do not.

## What stays in English

- Product and brand names: Claude, Claude Code, CloudCC, Anthropic, Git, GitHub, GitLab, Tailscale, Cloudflare,
  Cloudflare Tunnel, Ultracode, Chrome.
- Technical names developers keep in English: MCP, Plugin(s), Skill(s), Token(s), Marketplace, Hook(s), stdio, http,
  sse, PID, CLI. You may adapt plural or case endings when your language needs it, but keep the word.
- Model names (Opus, Sonnet, Haiku, Fable…), commands (`/mcp`, `claude mcp add`, `git init`), file names
  (`CLAUDE.md`, `SKILL.md`, `plugin.json`, `.mcp.json`), paths, URLs, code, environment variables, and key names
  (Esc, Enter, Tab, Ctrl, ⌘).
- "Terminal" may be translated.

## Placeholders

- `{{name}}` is filled in by the app. Keep it exactly as it is, and move it wherever your grammar needs it.
- `<b>…</b>`, `<mono>…</mono>`, `<kbd>…</kbd>`, `<0>…</0>` and other tags wrap a part of the sentence in bold or code.
  Keep the tags and translate the text between them.
- Example: `"Delete {{name}}?"` can become `"Apagar {{name}}?"`.

## Plurals

Keys that end in `_one` and `_other` are plural forms, picked by `{{count}}`. The rules come from the browser
(`Intl.PluralRules`), so:

- `ja`, `ko`, `zh-TW` and `id` have no plural forms: fill only `_other`, and delete the `_one` key or give it the
  same text.
- `pt-PT`, `pt-BR`, `es`, `fr`, `it` and `de` use `_one` and `_other`. French, Spanish, Italian and Portuguese also
  have a `_many` form for very large numbers; add `key_many` if you want it, otherwise `_other` is used.
- A key without a suffix that gets `{{count}}` (for example `time.minutes`) can get `_one`/`_other` variants if your
  language needs them.

## Dates, times and numbers

The app formats dates, times and numbers with the browser for the active language (`Intl`), so they need no
translation. Only the words around them are in the files (for example `"{{date}} at {{time}}"`).

## Glossary

| English | Meaning |
|---|---|
| session | One conversation with Claude Code, in a chat or a terminal |
| chat | A session shown as a conversation. On lists, "Chats" are sessions started outside a project folder |
| project | A folder where Claude Code was used (with git, package.json, CLAUDE.md…) |
| profile | One Claude Code account folder on this computer (`~/.claude`, `~/.claude-work`) |
| running | Claude is working on something right now |
| waiting / needs approval | Claude stopped to ask permission for a tool |
| connector | An MCP server: a tool Claude can use (Gmail, GitHub…). "Connector" is the UI word; MCP stays English |
| skill | Instructions Claude loads when they fit the task (a `SKILL.md`) |
| plugin | A package of skills, commands, agents, hooks and connectors |
| marketplace | A catalog plugins are installed from |
| agent / sub-agent | A helper Claude starts for part of a task |
| effort | How much Claude thinks before answering (low to max) |
| permission mode | How much Claude may do without asking (ask, accept edits, plan, auto) |
| context | What Claude keeps in mind in this session, measured in tokens |
| usage / limit | How much of the Claude plan was used in the 5-hour or weekly window |
| remote access | Opening CloudCC from another device: local network, Tailscale or your own domain |
| passkey | Sign-in with the device's fingerprint, face or PIN |
| two-factor | A 6-digit code from an authenticator app at sign-in |
| always on | CloudCC runs as a service and keeps the computer awake |
| source control | The Git tab: changes, commits, branches |
