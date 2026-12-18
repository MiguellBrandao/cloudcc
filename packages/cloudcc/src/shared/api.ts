// Shared contract between the CloudCC server (src/server) and the web app (web/).
// Every REST route is under /api, JSON in and out, authenticated with the
// `cloudcc_session` HttpOnly cookie (except /api/status, /api/setup/*, /api/auth/login).
// Errors: non-2xx with body ApiErrorBody { error: string, code?, params? }.

export type OsKind = 'mac' | 'win' | 'linux';
export type PermissionMode = 'default' | 'acceptEdits' | 'plan' | 'auto' | 'bypassPermissions';
export type EffortLevel = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

// ---------- status / setup / auth ----------

/** GET /api/status (public) */
export interface StatusResponse {
  version: string;
  setupComplete: boolean;
  /** true when the browser holds a valid session cookie */
  authenticated: boolean;
  /** true when this request carries the one-time setup token (?token= or cookie) */
  setupTokenValid: boolean;
  os: { kind: OsKind; name: string; release: string };
  /** home folder, only sent to signed-in users; used to show paths as ~/… */
  homeDir?: string;
  user?: { username: string; totpEnabled: boolean; passkeys: number };
  /** true when a passkey exists for the address this page is open on (shows "Sign in with passkey") */
  passkeyLogin?: boolean;
}

/** POST /api/setup/account  (needs setup token) */
export interface SetupAccountRequest { token: string; username: string; password: string }
/** Password rules enforced by the server; the UI mirrors them. */
export interface PasswordCheck {
  minLength: boolean;      // >= 10
  hasLetter: boolean;      // at least one letter
  hasNumber: boolean;      // at least one digit
  hasSymbol: boolean;      // at least one character that is not a letter or digit
  notCommon: boolean;      // not in the common-password list
  notUsername: boolean;    // does not contain the username
}
/** POST /api/setup/password-check { username, password } -> PasswordCheck & { score: 0-4 } */
export interface PasswordCheckResponse extends PasswordCheck { score: 0 | 1 | 2 | 3 | 4 }

/** POST /api/auth/totp/start -> TotpStartResponse (authenticated) */
export interface TotpStartResponse { secret: string; otpauthUrl: string; qrDataUrl: string }
/** POST /api/auth/totp/verify { code } -> { ok: true, recoveryCodes: string[] } */
export interface TotpVerifyResponse { ok: true; recoveryCodes: string[] }
/** POST /api/auth/totp/disable { password } -> { ok: true } */

/** POST /api/setup/complete (authenticated, during setup) */
export interface SetupCompleteRequest {
  profiles: { dir: string; label: string; enabled: boolean; isDefault: boolean }[];
  autostart: boolean;
  keepAwake: boolean;
  lan: boolean;
}

/** POST /api/auth/login */
export interface LoginRequest { username: string; password: string; code?: string }
/** A registered passkey. GET /api/auth/passkeys -> PasskeyInfo[] ; PUT/DELETE /api/auth/passkeys/:id
 *  POST /api/auth/passkey/register/options -> creation options ; POST /api/auth/passkey/register/verify { response } -> PasskeyInfo
 *  POST /api/auth/passkey/login/options -> { options, challengeId } ; POST /api/auth/passkey/login/verify { challengeId, response } -> { ok: true } */
export interface PasskeyInfo { id: string; name: string; rpID: string; createdAt: number; lastUsed?: number }
export type LoginResponse = { ok: true } | { ok: false; needTotp: true } ;
/** POST /api/auth/logout -> { ok: true } */
/** POST /api/auth/password { current, next } -> { ok: true } */

/** GET /api/auth/devices */
export interface Device { id: string; label: string; createdAt: number; lastSeen: number; current: boolean }

/** GET /api/auth/events -> SecurityEvent[] (newest first): sign-ins, failures and security changes */
export type SecurityEventKind =
  | 'login' | 'loginFailed' | 'locked' | 'logout' | 'deviceRevoked' | 'passwordChanged' | 'totpEnabled' | 'totpDisabled'
  | 'passkeyAdded' | 'passkeyRemoved' | 'remoteChanged' | 'lanChanged' | 'folderTrusted';
export interface SecurityEvent {
  at: number;
  kind: SecurityEventKind;
  /** client address as CloudCC saw it (behind a tunnel, the forwarded one) */
  ip?: string;
  device?: string;
  /** how they signed in: password, passkey, desktop; or what changed */
  detail?: string;
}

/**
 * Some actions (passkeys, two-factor, remote access) need a fresh confirmation of who you are: when the last one is
 * older than a few minutes the server answers 403 { code: 'reauthRequired' }. POST /api/auth/reauth with the password
 * (and the 6-digit code when two-factor is on), or with a passkey through /api/auth/reauth/passkey/{options,verify},
 * then retry.
 */
export interface ReauthRequest { password: string; code?: string }

/** GET /api/trust?profileId&cwd ; POST /api/trust { cwd } trusts the folder */
export interface TrustFinding {
  kind: 'hook' | 'mcp' | 'command' | 'env' | 'plugin' | 'permission';
  /** hook event, server name, setting name or plugin id */
  name: string;
  /** the command, URL or value, shortened */
  detail?: string;
  /** where it was found, relative to the folder */
  file: string;
}
export interface TrustResponse {
  /** true when the folder is trusted, or has nothing that would run */
  trusted: boolean;
  findings: TrustFinding[];
}
/** DELETE /api/auth/devices/:id -> { ok: true } */

// ---------- profiles ----------

/** GET /api/profiles -> Profile[] ; PUT /api/profiles/:id { label?, enabled?, isDefault?, chrome?: boolean | null; artifacts?: boolean } ; POST /api/profiles { dir } ; POST /api/profiles/rescan */
export interface Profile {
  id: string;          // stable id derived from the folder name, e.g. "claude", "claude-gregoplay"
  dir: string;         // absolute path, e.g. /Users/x/.claude
  displayDir: string;  // same path with the home folder shortened to ~, for display
  label: string;       // "Personal"
  enabled: boolean;
  isDefault: boolean;
  projectCount: number;
  chatCount: number;
  /** Claude in Chrome for new chats: whether it is on, and whether that comes from Claude Code's setting or a CloudCC override */
  chrome?: { on: boolean; source: 'claude' | 'cloudcc'; installed: boolean };
  /** Claude's artifacts tools in chats */
  artifacts?: boolean;
}

// ---------- projects, chats, sessions ----------

export type SessionStatus = 'running' | 'waiting' | 'idle';

export interface SessionSummary {
  id: string;               // Claude session id (uuid)
  profileId: string;
  title: string;
  cwd: string;
  projectId: string | null; // null for loose chats
  kind: 'project' | 'chat';
  createdAt: number;
  lastActivity: number;
  messageCount: number;
  model?: string;
  gitBranch?: string;
  status: SessionStatus;
  /** 'app' = running inside CloudCC (we can stream it); 'external' = a CLI/IDE process */
  liveSource?: 'app' | 'external';
  liveId?: string;          // set when liveSource === 'app'
  pid?: number;             // set when liveSource === 'external'
  lastPreview?: string;     // last assistant text, trimmed
  pinned: boolean;
}

export interface Project {
  id: string;               // hash of the absolute path
  name: string;             // folder name, or a custom name
  path: string;
  profileIds: string[];
  sessionCount: number;
  runningCount: number;
  lastActivity: number;
  hasGit: boolean;
  branch?: string;
  hasClaudeMd: boolean;
  pinned: boolean;
  /** added with "Add project" (kept in CloudCC's list even without chats) */
  saved?: boolean;
}

/** GET /api/overview */
export interface OverviewResponse {
  profiles: Profile[];
  projects: Project[];
  chats: SessionSummary[];      // kind === 'chat'
  running: SessionSummary[];    // status running | waiting
  /** terminals with a command running, across projects (filled by /api/overview) */
  terminals?: TerminalInfo[];
}

/** GET /api/projects/:projectId */
export interface ProjectDetailResponse {
  project: Project;
  sessions: SessionSummary[];
  claudeMd?: string;            // first 4 KB of CLAUDE.md
}

/** PUT /api/projects/:projectId { name?, pinned?, kind?: 'project' | 'chat' } -> { ok: true } */
/** PUT /api/sessions/:profileId/:sessionId { title?, pinned? } -> { ok: true } */

// ---------- transcript ----------

// ---------- translatable server text ----------
// The server sends English text plus a stable code and params; the web app shows its own translation of the code
// (locales/*/errors.json and chat.json) and falls back to the English text for codes it does not know.

export type MessageParams = Record<string, string | number>;

/** Body of every failed /api request: { error: English text, code?, params? } */
export interface ApiErrorBody { error: string; code?: ErrorCode; params?: MessageParams }

export type ErrorCode =
  | 'crossSite' | 'notFound' | 'badRequest' | 'notSignedIn'
  // setup and sign-in
  | 'setupComplete' | 'setupLink' | 'usernameFormat' | 'passwordWeak' | 'loginLocked' | 'loginInvalid'
  | 'passkeyUnknown' | 'currentPasswordWrong' | 'newPasswordWeak' | 'totpWrong' | 'wrongPassword'
  | 'passkeyExpired' | 'passkeyHttps' | 'passkeyVerifyFailed' | 'passkeyNameNeeded' | 'passkeyNotFound' | 'noAccount'
  | 'desktopPasskeyRequest' | 'desktopPasskeyCode'
  // profiles, projects, chats
  | 'unknownProfile' | 'keepOneProfile' | 'unknownProject' | 'sessionNotFound' | 'folderNotFound'
  | 'chatBusyInCli' | 'chooseFile' | 'fileTooLarge25' | 'imageTooLarge'
  // files
  | 'outsideProject' | 'isFolder' | 'absolutePathNeeded' | 'fileMissing' | 'notRegularFile' | 'nameExists'
  | 'deleteProjectRoot' | 'badFileName'
  // terminals
  | 'terminalPickFolder' | 'terminalFolderMissing' | 'terminalFolderOutside' | 'tooManyProjectTerminals'
  | 'tooManyTerminals' | 'terminalStartFailed' | 'terminalClosed'
  // plugins, skills, connectors
  | 'claudeNotFound' | 'claudeTimeout' | 'claudeRunFailed' | 'skillNameFormat' | 'pluginNameFormat' | 'pickProjectFirst'
  | 'pickSource' | 'skillNotFound' | 'skillDescriptionNeeded' | 'skillDescriptionTooLong' | 'skillTooLong' | 'skillExists'
  | 'skillLinked' | 'connectorNameFormat' | 'pickScope' | 'pickProjectForScope' | 'commandNeeded' | 'confirmLocalServer'
  | 'urlNeeded' | 'pickServerType' | 'connectorNotRemovable' | 'pickConnectorProject' | 'connectorToggleNeedsProject'
  | 'settingsRace' | 'pluginNotInstalled' | 'pickInstallScope' | 'pickProjectForInstall' | 'confirmPluginInstall'
  | 'installRefusedInSession' | 'installRefused' | 'builtinOffOnly' | 'pluginNotInSkillsFolder' | 'pluginManagedElsewhere'
  | 'openProjectToRemovePlugin' | 'orgManaged' | 'marketplaceSource' | 'pluginNotFoundInSkills' | 'pluginLinked'
  | 'alreadyInSkills' | 'badFilePath' | 'fileNotFound' | 'notAFile' | 'fileTooLarge' | 'outsidePlugin' | 'linkedFolder'
  | 'fileExists' | 'removeWholePlugin' | 'chooseZip' | 'zipNoManifest' | 'uploadedPluginName' | 'uploadExpired'
  | 'confirmUpload' | 'uploadExists'
  // add project
  | 'systemFolder' | 'folderUnreadable' | 'notAFolder' | 'folderNameInvalid' | 'targetNotEmpty' | 'targetExists'
  | 'cloneUrlInvalid' | 'cloneUrlCredentials' | 'cloneFailed' | 'cloneAuthFailed' | 'cloneNotFound' | 'cloneJobUnknown'
  | 'projectHasChats' | 'notSavedProject' | 'gitMissing' | 'projectsDirInvalid'
  // security
  | 'reauthRequired' | 'reauthFailed' | 'loginBusy' | 'bodyTooLarge' | 'hostNotAllowed' | 'folderNotTrusted'
  | 'permissionModeInvalid' | 'imageTypeInvalid'
  | 'publicUrlNeedsHttps';

/** A status line from CloudCC in a chat. 'limit' params: { limit: 'fiveHour' | 'weekly' | 'usage', resetsAt?: ms } */
export type NoticeCode =
  | 'interrupted' | 'deniedCommand' | 'deniedTool' | 'ultracodeFailed' | 'settingFailed'
  | 'authFailed' | 'rateLimit' | 'billing' | 'overloaded' | 'maxOutput' | 'apiError' | 'maxTurns'
  | 'limitReached' | 'limitWarning';

/** A background agent or command that ended: the client builds the line "Agent “X” finished · 1m 47s" from it. */
export interface TaskLine { kind: 'agent' | 'command' | 'task'; label?: string; status: string; durationMs?: number }

export type Block =
  | { type: 'text'; text: string; /** set on the quiet line for an ended background task */ task?: TaskLine }
  | { type: 'thinking'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; toolUseId: string; content: string; isError: boolean }
  | { type: 'image'; mediaType: string; data?: string }
  /** a non-image attachment on a user message (a PDF, or a text file sent inline) */
  | { type: 'file'; name: string; mediaType?: string }
  /** a status line in the conversation: interrupted, blocked, error, usage limit */
  | { type: 'notice'; tone: 'info' | 'warn' | 'error'; text: string; code?: NoticeCode; params?: MessageParams };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  blocks: Block[];
  ts: number;
  model?: string;
}

/** GET /api/sessions/:profileId/:sessionId/messages -> { session: SessionSummary, messages: ChatMessage[] } */
export interface TranscriptResponse {
  session: SessionSummary;
  messages: ChatMessage[];
  /** CloudCC was stopped or restarted while Claude was working on this chat (time it happened) */
  cutByRestart?: number;
}

export type SubAgentState = 'running' | 'finished' | 'failed' | 'stopped';

/** One sub-agent (an Agent / Task tool call) of a session. */
export interface SubAgentInfo {
  /** the Agent tool_use id in the main transcript */
  id: string;
  /** Claude Code's agent id (names its transcript file) */
  agentId?: string;
  description: string;
  subagentType?: string;
  /** launched with run_in_background: its tool_result comes back at once, the real end later */
  background: boolean;
  state: SubAgentState;
  /** launched after the last compaction (or still running): what the agent map shows */
  current: boolean;
  startedAt: number;
  endedAt?: number;
  durationMs?: number;
  /** tokens in the sub-agent's context */
  tokens?: number;
  toolUses?: number;
  /** its current (or last) step: "Writing …/LocalFile.tsx", "Bash · npm test", a tool name */
  activity?: string;
  lastActivityAt?: number;
  /** the agent's final report, once it handed back */
  report?: string;
}

/** GET /api/sessions/:profileId/:sessionId/agents */
export interface SessionAgentsResponse {
  main: { model?: string; contextTokens?: number };
  agents: SubAgentInfo[];
}

/** GET /api/meta -> models and slash commands available */
export interface MetaResponse {
  /** The first entry is what Claude Code picks by default. `more` models sit under "More models" in the picker. */
  models: { value: string; label: string; note: string; more?: boolean }[];
  efforts: EffortLevel[];
  permissionModes: { value: PermissionMode; label: string }[];
  commands: { name: string; description: string }[];
}

// ---------- live chat: WebSocket /ws/chat ----------

export interface Attachment { name: string; mediaType: string; dataBase64: string }

export type ChatClientMessage =
  | {
      type: 'start';
      clientRef: string;             // echoed back in 'started' so the UI can match
      profileId: string;
      cwd: string;
      resume?: string;               // existing session id to continue
      model: string;                 // '' = Claude Code's default model
      effort: EffortLevel;
      permissionMode: PermissionMode;
      ultracode?: boolean;           // standing dynamic-workflow orchestration
      text: string;
      attachments?: Attachment[];
    }
  | { type: 'subscribe'; liveId: string }       // re-attach after reconnect; server replays buffered events
  | { type: 'send'; liveId: string; text: string; attachments?: Attachment[] }
  | { type: 'interrupt'; liveId: string }
  | { type: 'stop'; liveId: string }            // end the live session
  | { type: 'set_mode'; liveId: string; mode: PermissionMode }
  | { type: 'set_model'; liveId: string; model: string }  // '' = Claude Code's default model
  | { type: 'set_flags'; liveId: string; effort: EffortLevel; ultracode: boolean }
  | { type: 'permission'; liveId: string; requestId: string; decision: 'allow' | 'allow_always' | 'deny'; message?: string }
  /** the answer to an AskUserQuestion request: question text -> answer (several choices comma-separated) */
  | { type: 'answer'; liveId: string; requestId: string; answers: Record<string, string>; notes?: Record<string, string> };

export type ChatEvent =
  | { kind: 'init'; sessionId: string; model: string; permissionMode: PermissionMode; commands: string[] }
  | { kind: 'text_delta'; messageId: string; text: string }
  | { kind: 'thinking_delta'; messageId: string; text: string }
  | { kind: 'message'; message: ChatMessage }          // complete user/assistant message (replaces deltas with same id)
  | { kind: 'permission_request'; requestId: string; toolName: string; input: Record<string, unknown>; reason?: string; /** what "always allow" adds, e.g. Bash(npm test:*) */ always?: string }
  | { kind: 'permission_resolved'; requestId: string; decision: 'allow' | 'allow_always' | 'deny' | 'answer' }
  | { kind: 'state'; state: 'running' | 'idle' | 'stopped' | 'error'; error?: string }
  | { kind: 'usage'; contextTokens: number; contextWindow: number; costUsd?: number };

export type ChatServerMessage =
  | { type: 'started'; clientRef: string; liveId: string }
  | { type: 'event'; liveId: string; event: ChatEvent }
  | {
      type: 'error'; liveId?: string; message: string;
      /** 'gone': that live chat no longer exists (CloudCC restarted); 'untrusted': trust the folder first (GET /api/trust) */
      code?: 'gone' | 'untrusted';
    };

// ---------- terminals ----------
// Terminals belong to a project (or, for chats outside a project, to their folder), not to a chat.
// They live on the server, so every chat of the project and every device sees the same tabs.
// A scope is either { projectId } or { root: <abs folder> } (folders outside a project).

export type TerminalKind = 'shell' | 'claude';
/** running: a command is in the foreground; idle: the shell waits at its prompt; exited: the process ended */
export type TerminalState = 'running' | 'idle' | 'exited';

export interface TerminalInfo {
  id: string;
  projectId: string | null;
  /** the project folder (or the loose chat's folder) */
  root: string;
  /** where the terminal started: the root or a folder inside it */
  cwd: string;
  kind: TerminalKind;
  /** the name to show: the user's name for it, or else the foreground process ("zsh", "npm", "claude") */
  label: string;
  /** true when the user renamed it */
  renamed: boolean;
  /** the foreground process right now */
  process: string;
  state: TerminalState;
  exitCode?: number;
  /** since when the current foreground command runs (state === 'running') */
  runningSince?: number;
  /** a Claude session continued in this terminal */
  resume?: string;
  profileId?: string;
  createdAt: number;
}

/** GET /api/terminals?projectId= | ?root=  -> { terminals: TerminalInfo[] } */
/** POST /api/terminals/ensure { projectId? | root?, profileId? } -> { terminals } (creates a shell at the root when there is none) */
/** POST /api/terminals { projectId? | root?, kind, path?: folder relative to the root, profileId?, resume? } -> TerminalInfo */
export interface TerminalCreateRequest {
  projectId?: string;
  root?: string;
  kind: TerminalKind;
  path?: string;
  profileId?: string;
  resume?: string;
}
/** PUT /api/terminals/:id { label } -> TerminalInfo ('' goes back to the process name) */
/** DELETE /api/terminals/:id -> { ok: true } (kills the process) */

// WebSocket /ws/terminal?id=<terminal id>
// Server -> client: text frames with raw terminal output; the scrollback is replayed on attach.
// Close codes: 4000 = the process exited, 4404 = no such terminal (closed).
// Client -> server: JSON text frames:
export type ShellClientMessage =
  | { type: 'input'; data: string }
  | { type: 'resize'; cols: number; rows: number };

// ---------- files ----------
// `root` is a projectId. Paths are relative to the project root, '' = root. The server rejects anything outside it.

export interface FileEntry {
  name: string;
  path: string;           // relative
  type: 'dir' | 'file';
  size: number;
  mtime: number;
  git?: 'M' | 'A' | 'D' | 'R' | '?' | 'U';
}
/** GET /api/files/list?root=&path= -> { entries: FileEntry[] } (dirs first, hidden .git excluded) */
/** GET /api/files/read?root=&path= -> FileReadResponse */
export interface FileReadResponse { path: string; content: string; binary: boolean; size: number; tooLarge: boolean; mediaType: string }
/** PUT /api/files/write { root, path, content } -> { ok: true } */
/** GET /api/local-file?path=<absolute> -> LocalFileResponse ; with &raw=1 -> the bytes of an image */
export interface LocalFileResponse { path: string; content: string; binary: boolean; size: number; truncated: boolean; mediaType: string }
/** GET /api/files/raw?root=&path=&download=1 -> the bytes (inline, or as attachment with download=1) */
/** POST /api/files/upload?root=&path=<dir> multipart field "files" -> { ok: true, saved: string[] } */
/** POST /api/files/mkdir { root, path } ; POST /api/files/rename { root, from, to } ; POST /api/files/delete { root, path } */

// ---------- git ----------

export interface GitFile { path: string; index: string; worktree: string; staged: boolean; untracked: boolean }
/** GET /api/git/status?root= */
export interface GitStatusResponse {
  isRepo: boolean;
  branch?: string;
  upstream?: string;
  ahead: number;
  behind: number;
  remoteUrl?: string;
  files: GitFile[];
}
/** GET /api/git/diff?root=&path=&staged=0|1 -> { diff: string } */
/** POST /api/git/stage { root, paths } ; /unstage { root, paths } ; /discard { root, paths } */
/** POST /api/git/commit { root, message } -> { ok: true, hash } */
/** POST /api/git/push { root } ; /pull { root } -> { ok: true, output } */
/** GET /api/git/branches?root= -> { current, branches: string[] } ; POST /api/git/checkout { root, branch, create? } */
/** GET /api/git/log?root= -> { commits: { hash, subject, author, date }[] } */
/** POST /api/git/suggest-message { root } -> { message } (asks Claude with the staged diff) */
/** GET /api/git/account -> GitAccountResponse */
export interface GitAccountResponse {
  gitUser: { name?: string; email?: string };
  github: { cliInstalled: boolean; user?: string };
  gitlab: { cliInstalled: boolean; user?: string };
}

// ---------- system: service, LAN, remote access ----------

export type RemoteMode = 'none' | 'cloudflare' | 'tailscale' | 'manual';

/** GET /api/system */
export interface SystemResponse {
  version: string;
  os: { kind: OsKind; name: string; release: string };
  port: number;
  uptimeSec: number;
  service: { installed: boolean; manager: 'launchd' | 'systemd' | 'schtasks'; location: string };
  keepAwake: boolean;
  lan: { enabled: boolean; urls: string[] };
  remote: {
    mode: RemoteMode;
    publicUrl?: string;
    /** verifying: the tunnel or proxy is up, but the public address does not answer yet (DNS or certificate still on the way). */
    status: 'off' | 'starting' | 'verifying' | 'connected' | 'error';
    message?: string;
    /** While verifying: when the check started (ms since epoch). */
    verifyingSince?: number;
  };
  tools: { cloudflared: boolean; tailscale: boolean; gh: boolean };
}
/** POST /api/system/service { action: 'install' | 'uninstall' } -> SystemResponse */
/** POST /api/system/settings { lan?: boolean, keepAwake?: boolean } -> SystemResponse */
/** GET /api/system/qr?url= -> { dataUrl } */

/** Remote access, guided Cloudflare flow:
 *  POST /api/remote/cloudflare/login -> { loginUrl }  (runs `cloudflared tunnel login`; user opens the URL and picks the domain)
 *  GET  /api/remote/cloudflare/login-status -> { done: boolean }
 *  POST /api/remote/cloudflare/setup { hostname } -> SystemResponse (creates tunnel `cloudcc`, routes DNS, starts it)
 *  POST /api/remote/tailscale -> SystemResponse (runs `tailscale serve --bg <port>`)
 *  POST /api/remote/manual { publicUrl } -> SystemResponse (advanced: user runs their own proxy)
 *  POST /api/remote/disable -> SystemResponse
 */

// ---- Usage, MCP servers, commands (read from Claude Code through the Agent SDK) ----

export interface UsageWindow { percent: number; blocked: boolean; resetsAt?: number }
/** GET /api/usage[?fresh=1] -> ProfileUsage[] (one per enabled profile) */
export interface ProfileUsage {
  profileId: string;
  label: string;
  plan?: string;            // pro, max, team, enterprise
  email?: string;
  /** false for API keys and cloud providers, where plan limits do not apply */
  available: boolean;
  fiveHour?: UsageWindow;
  sevenDay?: UsageWindow;
  sevenDayOpus?: UsageWindow;
  sevenDaySonnet?: UsageWindow;
  /** limits that apply to one model family, e.g. "Fable" */
  scoped?: { name: string; window: UsageWindow }[];
  organization?: string;
  sessionCostUsd?: number;
  error?: string;
  checkedAt: number;
}

/** GET /api/mcp?profileId=&projectId=|cwd= -> McpServerInfo[] */
export interface McpServerInfo { name: string; status: 'connected' | 'failed' | 'needs-auth' | 'pending' | 'disabled'; scope: string; error?: string; version?: string; tools?: number }

/** GET /api/claude-status?profileId=&projectId=|cwd= */
export interface ClaudeStatus {
  version?: string;
  loginMethod?: string;
  email?: string;
  organization?: string;
  mcp: { connected: number; needsAuth: number; failed: number; total: number };
}

/** GET /api/instructions?profileId=&projectId=|cwd= -> InstructionFile[]; PUT same query + { scope, content } */
export interface InstructionFile {
  scope: 'user' | 'project' | 'local';
  /** short form for display: ~/.claude/CLAUDE.md, ./CLAUDE.md */
  display: string;
  path: string;
  exists: boolean;
  content?: string;
}

/** GET /api/commands?profileId=&projectId=|cwd= -> CommandInfo[] */
export interface CommandInfo {
  name: string;
  description: string;
  argumentHint?: string;
  /** where it comes from: the project's .claude folder, the user's ~/.claude, a plugin, or Claude Code itself */
  source?: 'project' | 'user' | 'plugin' | 'builtin';
}

// ---------- plugins, skills and connectors (/api/plugins/*) ----------
// Every route takes profileId (default profile when left out) and an optional projectId. With a projectId the
// view is "This project": project and local scopes are read from that folder and toggles apply there only.

/** What a plugin adds to Claude Code. Names, so the UI can list them. */
export interface PluginComponents { skills: string[]; agents: string[]; commands: string[]; mcpServers: string[]; hooks: number; lspServers: number }

export interface InstalledPlugin {
  /** name@marketplace, e.g. figma@claude-plugins-official, demo@skills-dir */
  id: string;
  name: string;
  marketplace: string;
  displayName?: string;
  description?: string;
  version?: string;
  /** user | project | local | managed | synced (from claude.ai) | builtin */
  scope: string;
  enabled: boolean;
  /** cannot be turned on or off here (managed by an organization) */
  locked?: boolean;
  builtin: boolean;
  /** made on this computer in the profile's skills folder: files can be edited here */
  editable: boolean;
  /** folder, with the home folder shortened to ~ */
  displayPath?: string;
  components: PluginComponents;
  installedAt?: string;
  lastUpdated?: string;
  category?: string;
  /** same-origin URL of its icon (/api/plugins/icon/<key>); 404 when it has none, so show the letter then */
  icon?: string;
}

export interface SkillInfo {
  name: string;
  description?: string;
  /** personal: ~/.claude/skills; project: <project>/.claude/skills; plugin: inside a plugin; claude.ai: synced from claude.ai */
  source: 'personal' | 'project' | 'plugin' | 'claude.ai';
  /** plugin id when source is plugin */
  plugin?: string;
  displayPath: string;
  editable: boolean;
}

/** GET /api/plugins/skill?profileId=&projectId=&source=personal|project&name= */
export interface SkillContent { name: string; description: string; body: string; source: 'personal' | 'project'; displayPath: string }
/** POST /api/plugins/skills (create) and PUT /api/plugins/skills (edit) */
export interface SkillWriteRequest { profileId?: string; projectId?: string; source: 'personal' | 'project'; name: string; description: string; body: string }

export type ConnectorType = 'stdio' | 'http' | 'sse' | 'ws' | 'claude.ai' | 'sdk' | 'other';

export interface ConnectorInfo {
  /** full name as Claude Code knows it, e.g. "claude.ai Gmail" */
  name: string;
  displayName: string;
  /** user | local | project | claudeai | plugin | managed | dynamic | ... */
  scope: string;
  /** plugin id when a plugin ships it */
  plugin?: string;
  type: ConnectorType;
  /** URL (query values masked) or command line */
  target?: string;
  /** env and header names only; values never leave the server */
  envKeys?: string[];
  headerKeys?: string[];
  status?: McpServerInfo['status'];
  error?: string;
  tools?: string[];
  enabled: boolean;
  /** user, local and project servers can be removed here */
  removable: boolean;
  /** turning it off and on needs a project, because Claude Code saves that per folder */
  toggleable: boolean;
  /** same-origin URL of its icon (/api/plugins/icon/<key>); 404 when it has none, so show the letter then */
  icon?: string;
}

export interface MarketplaceInfo { name: string; source: string; repo?: string; url?: string; displayPath?: string; pluginCount?: number }

/** GET /api/plugins?profileId=&projectId= */
export interface PluginsOverview {
  profileId: string;
  projectId?: string;
  /** folder the view reads: the project, or the home folder */
  cwd: string;
  plugins: InstalledPlugin[];
  skills: SkillInfo[];
  connectors: ConnectorInfo[];
  /** set when the live status of connectors could not be read (the list then comes from the config files) */
  connectorsError?: string;
  marketplaces: MarketplaceInfo[];
  cliVersion?: string;
}

export interface AvailablePlugin {
  id: string;
  name: string;
  description?: string;
  marketplace: string;
  installCount?: number;
  version?: string;
  /** where it is downloaded from: a repository URL, or "Included in the marketplace" */
  sourceLabel: string;
  installed: boolean;
  /** same-origin URL of its icon (/api/plugins/icon/<key>); 404 when it has none, so show the letter then */
  icon?: string;
}
/** GET /api/plugins/available?profileId=&q=&marketplace=&page=&pageSize= (sorted by install count) */
export interface AvailablePluginsResponse { total: number; page: number; pageSize: number; items: AvailablePlugin[]; marketplaces: string[]; cachedAt: number }

/** GET /api/plugins/details?profileId=&projectId=&id= */
export interface PluginDetails {
  id: string;
  name: string;
  marketplace: string;
  description?: string;
  version?: string;
  installCount?: number;
  sourceLabel?: string;
  installed?: InstalledPlugin;
  /** null when the plugin is not on this computer yet and its contents are unknown */
  components: PluginComponents | null;
  /** "~2,577 tok added to every session", from `claude plugin details` */
  alwaysOnTokens?: string;
  /** same-origin URL of its icon (/api/plugins/icon/<key>); 404 when it has none, so show the letter then */
  icon?: string;
}

/** Result of anything that changes plugins, skills or connectors. */
export interface PluginActionResult {
  ok: true;
  /** English text; Claude Code's own message when it gave one */
  message?: string;
  /** set when the message is CloudCC's own, so the web app can translate it */
  code?: 'added' | 'removed' | 'installed' | 'updated' | 'marketplaceAdded' | 'marketplacesUpdated';
  params?: MessageParams;
  /** idle chats of this profile that picked the change up now; busy ones get it in their next chat */
  reloaded: number;
  pending: number;
}

/** POST /api/plugins/install { profileId, projectId?, id, scope, confirm: true, acceptCommand? } answers this instead of a result when the plugin installs by running a command */
export interface PluginCommandApproval {
  needsApproval: true;
  command: string;
  sha256: string;
  message: string;
  /** the command differs from the one the person approved before (message says so too) */
  changed?: boolean;
  /** link: the folder the command prints is used in place; copy: it is copied into Claude Code's plugin cache */
  mode?: string;
}

/** POST /api/plugins/connectors */
export interface ConnectorAddRequest {
  profileId?: string;
  projectId?: string;
  name: string;
  scope: 'user' | 'local' | 'project';
  type: 'stdio' | 'http' | 'sse';
  url?: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  headers?: Record<string, string>;
  /** a stdio server runs a program on this computer: the client must confirm */
  confirm?: boolean;
}

/** Files of a plugin made on this computer: GET /api/plugins/files?profileId=&plugin= */
export interface PluginFileEntry { path: string; type: 'file' | 'dir'; size: number }
export interface PluginFilesResponse { plugin: string; displayPath: string; entries: PluginFileEntry[] }
export interface PluginFileContent { path: string; content: string; binary: boolean; size: number }
/** PUT /api/plugins/file -> saves, then validates the plugin */
export interface PluginValidation { ok: boolean; errors: string[]; warnings: string[]; provides?: { skills: string[]; agents: string[]; commands: string[]; mcpServers: string[] } }

/** POST /api/plugins/upload (multipart "file") -> a preview; POST /api/plugins/upload/confirm { token, confirm: true } installs it */
export interface PluginUploadPreview { token: string; name: string; description?: string; version?: string; files: number; bytes: number; validation: PluginValidation; exists: boolean }

// ---------- add project ----------

/** One folder in the folder browser. */
export interface BrowseEntry {
  name: string;
  path: string;
  hasGit: boolean;
  /** set when the folder is already a project in CloudCC */
  projectId?: string;
}

/** GET /api/add-project/browse?path= (no path: the home folder) */
export interface BrowseResponse {
  path: string;
  parent?: string;
  /** breadcrumbs from the root (or drive) to this folder */
  crumbs: { name: string; path: string }[];
  entries: BrowseEntry[];
  hasGit: boolean;
  projectId?: string;
  /** why this folder cannot be added (system folder, the home folder…) */
  refused?: ErrorCode;
  truncated?: boolean;
  /** the folder asked for does not exist yet: these parts below `path` would be created (`create=1` only) */
  missing?: string[];
  /** the full folder asked for, when parts of it are missing */
  target?: string;
}

export interface Place { kind: 'home' | 'projects' | 'folder' | 'volume' | 'drive' | 'recent'; name: string; path: string }

/** GET /api/add-project/places */
export interface PlacesResponse {
  home: string;
  projectsDir: string;
  /** the Projects folder is not set in Settings (the default ~/Projects is used) */
  projectsDirDefault: boolean;
  /** where clones and new projects go unless the person picks another folder */
  defaultParent: string;
  /** setting: the Projects folder from Settings; common: where most projects live; default: ~/Projects */
  defaultParentFrom: 'setting' | 'common' | 'default';
  defaultParentExists: boolean;
  sep: string;
  places: Place[];
  recent: Place[];
}

/** GET /api/add-project/github */
export interface GithubReposResponse {
  cliInstalled: boolean;
  user?: string;
  repos: { fullName: string; name: string; private: boolean; description?: string; updatedAt: string; cloneUrl: string; sshUrl: string; fork: boolean; archived: boolean }[];
}

/** POST /api/add-project/clone { url, parent, name } and GET /api/add-project/clone/:id */
export interface CloneJob {
  id: string;
  url: string;
  target: string;
  state: 'running' | 'done' | 'failed' | 'cancelled';
  /** git's phase: 'Counting objects', 'Receiving objects', 'Resolving deltas', 'Updating files'… */
  phase?: string;
  /** progress of the phase, 0-100 */
  phasePercent?: number;
  /** progress of the whole clone, 0-100 */
  percent: number;
  /** "1.20 MiB | 512.00 KiB/s" when git reports it */
  transfer?: string;
  log: string[];
  error?: string;
  code?: ErrorCode;
  projectId?: string;
}

/** POST /api/add-project/folder { path } and /api/add-project/create { name, parent, gitInit, readme } -> AddProjectResult */
export interface AddProjectResult { projectId: string; path: string }

// ---------- notifications ----------
// The server raises an AppNotification where the fact happens (live.ts, shell.ts). Open pages get it over
// /ws/events and show it in the user's language; closed ones get a Web Push whose text the server fills from
// templates the device sent in its own language when it subscribed.

export type NotifyKind = 'approval' | 'question' | 'finished' | 'error' | 'agent' | 'terminal' | 'usage' | 'signin';
export type NotifyPrefs = Record<NotifyKind, boolean>;

export interface AppNotification {
  id: string;
  kind: NotifyKind | 'test';
  ts: number;
  profileId?: string;
  sessionId?: string;
  terminalId?: string;
  /** the chat title or the terminal name */
  chat?: string;
  project?: string;
  /** what it is about: the tool and command, the question, the start of the reply, the agent, the command */
  detail?: string;
  /** error and usage: the notice code and its params (see NoticeCode) */
  code?: string;
  params?: MessageParams;
  /** where a click goes: /s/<profile>/<session>?view=chat or a terminal link */
  url: string;
}

/** Templates in the device's language, for the push text: keys like 'title.finished', 'error.limitReached'. */
export type NotifyStrings = Record<string, string>;

export interface PushDevice { id: string; label: string; userAgent: string; createdAt: number; lastUsed?: number; current: boolean }

/** GET /api/notify?endpoint= */
export interface NotifySettingsResponse { prefs: NotifyPrefs; publicKey: string; devices: PushDevice[] }
/** PUT /api/notify/prefs { prefs: Partial<NotifyPrefs> } -> NotifySettingsResponse */
/** POST /api/notify/subscribe */
export interface PushSubscribeRequest {
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  strings: NotifyStrings;
  lang: string;
}
/** DELETE /api/notify/devices/:id; POST /api/notify/unsubscribe { endpoint }; POST /api/notify/test -> { sent: number } */

/** /ws/events: the page tells the server what it shows, so the server knows who already sees an event. */
export type EventsClientMessage = {
  type: 'viewing';
  visible: boolean;
  focused: boolean;
  profileId?: string;
  sessionId?: string;
  /** this device's push endpoint, if it has one */
  endpoint?: string;
};
export type EventsServerMessage = { type: 'notify'; notification: AppNotification };

// ---------- dictation ----------

/**
 * GET /api/dictation?profileId= : whether "Claude" dictation (Claude Code's own speech to text, reached with the
 * profile's claude.ai login) can be used for this profile. No token or credential ever reaches the browser.
 */
export interface DictationStatusResponse { claude: boolean }

/**
 * /ws/dictation?profileId=&lang= : the browser sends 16 kHz mono 16-bit little-endian PCM as binary frames, then
 * `{ type: 'stop' }` to finish. The server answers with the text recognised so far (the whole text of this
 * dictation each time), then `end` once the last words are in.
 */
export type DictationClientMessage = { type: 'stop' };
export type DictationErrorCode = 'noLogin' | 'denied' | 'unavailable' | 'failed' | 'tooLong';
export type DictationServerMessage =
  | { type: 'ready' }
  | { type: 'text'; text: string }
  | { type: 'error'; code: DictationErrorCode }
  | { type: 'end' };
