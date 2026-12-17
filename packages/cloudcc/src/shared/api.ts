// Shared contract between the CloudCC server (src/server) and the web app (web/).
// Every REST route is under /api, JSON in and out, authenticated with the
// `cloudcc_session` HttpOnly cookie (except /api/status, /api/setup/*, /api/auth/login).
// Errors: non-2xx with body { error: string }.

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
  minLength: boolean;      // >= 6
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
/** DELETE /api/auth/devices/:id -> { ok: true } */

// ---------- profiles ----------

/** GET /api/profiles -> Profile[] ; PUT /api/profiles/:id { label?, enabled?, isDefault? } ; POST /api/profiles { dir } ; POST /api/profiles/rescan */
export interface Profile {
  id: string;          // stable id derived from the folder name, e.g. "claude", "claude-gregoplay"
  dir: string;         // absolute path, e.g. /Users/x/.claude
  displayDir: string;  // same path with the home folder shortened to ~, for display
  label: string;       // "Personal"
  enabled: boolean;
  isDefault: boolean;
  projectCount: number;
  chatCount: number;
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
}

/** GET /api/overview */
export interface OverviewResponse {
  profiles: Profile[];
  projects: Project[];
  chats: SessionSummary[];      // kind === 'chat'
  running: SessionSummary[];    // status running | waiting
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

export type Block =
  | { type: 'text'; text: string }
  | { type: 'thinking'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; toolUseId: string; content: string; isError: boolean }
  | { type: 'image'; mediaType: string; data?: string }
  /** a status line in the conversation: interrupted, blocked, error, usage limit */
  | { type: 'notice'; tone: 'info' | 'warn' | 'error'; text: string };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  blocks: Block[];
  ts: number;
  model?: string;
}

/** GET /api/sessions/:profileId/:sessionId/messages -> { session: SessionSummary, messages: ChatMessage[] } */
export interface TranscriptResponse { session: SessionSummary; messages: ChatMessage[] }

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
  | { type: 'permission'; liveId: string; requestId: string; decision: 'allow' | 'allow_always' | 'deny'; message?: string };

export type ChatEvent =
  | { kind: 'init'; sessionId: string; model: string; permissionMode: PermissionMode; commands: string[] }
  | { kind: 'text_delta'; messageId: string; text: string }
  | { kind: 'thinking_delta'; messageId: string; text: string }
  | { kind: 'message'; message: ChatMessage }          // complete user/assistant message (replaces deltas with same id)
  | { kind: 'permission_request'; requestId: string; toolName: string; input: Record<string, unknown>; reason?: string; /** what "always allow" adds, e.g. Bash(npm test:*) */ always?: string }
  | { kind: 'permission_resolved'; requestId: string; decision: 'allow' | 'allow_always' | 'deny' }
  | { kind: 'state'; state: 'running' | 'idle' | 'stopped' | 'error'; error?: string }
  | { kind: 'usage'; contextTokens: number; contextWindow: number; costUsd?: number };

export type ChatServerMessage =
  | { type: 'started'; clientRef: string; liveId: string }
  | { type: 'event'; liveId: string; event: ChatEvent }
  | { type: 'error'; liveId?: string; message: string };

// ---------- shell: WebSocket /ws/shell ----------
// Query: ?projectId=<id> | ?cwd=<abs path>  &profileId=<id>  &mode=shell|claude  &resume=<sessionId>
// Server -> client: text frames with raw terminal output.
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
    status: 'off' | 'starting' | 'connected' | 'error';
    message?: string;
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
export interface CommandInfo { name: string; description: string; argumentHint?: string }
