import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { Hono, type Context } from 'hono';
import { getRequestListener } from '@hono/node-server';
import { WebSocketServer } from 'ws';
import type {
  ConnectorAddRequest,
  Device,
  LoginRequest,
  MetaResponse,
  OverviewResponse,
  ProjectDetailResponse,
  SetupAccountRequest,
  SetupCompleteRequest,
  SkillWriteRequest,
  StatusResponse,
  TerminalCreateRequest,
  TranscriptResponse,
  ApiErrorBody,
} from '../shared/api.js';
import * as passkeys from './passkeys.js';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';
import * as auth from './auth.js';
import { getConfig, getMeta, updateConfig, updateMeta } from './store.js';
import {
  addProfileDir,
  buildOverview,
  findProject,
  findSession,
  invalidateOverview,
  profileById,
  profileIdFor,
  projectSessions,
  sessionFile,
  syncProfiles,
} from './indexer.js';
import { readTranscript } from './transcript.js';
import { dictationStatus, handleDictationSocket } from './dictation.js';
import { sessionAgents } from './agents.js';
import * as files from './files.js';
import * as git from './git.js';
import * as sys from './system.js';
import { cutByRestart, handleChatSocket, liveForSession } from './live.js';
import * as terminals from './shell.js';
import * as insight from './insight.js';
import * as plugins from './plugins.js';
import { getIcon } from './icons.js';
import { handleEventsSocket, notifyRoutes } from './notify.js';
import { VERSION } from './version.js';
import { addProjectRoutes } from './addproject.js';
import { desktopAllowed, desktopStatus } from './desktop.js';

const HttpError = files.HttpError;

const MODELS: MetaResponse['models'] = [
  // Same order and wording as the model menu of the Claude extension for VS Code.
  { value: 'claude-opus-5-5', label: 'Opus 5.5', note: 'For complex work and everyday tasks' },
  { value: 'claude-fable-5-2', label: 'Fable 5.2', note: 'For your toughest challenges' },
  { value: 'claude-sonnet-5-5', label: 'Sonnet 5.5', note: 'Most efficient for simpler tasks' },
  { value: 'claude-haiku-5-5', label: 'Haiku 5.5', note: 'Fastest for quick answers' },
];
const COMMANDS: MetaResponse['commands'] = [
  { name: 'compact', description: 'Summarize the conversation to free context' },
  { name: 'clear', description: 'Start a fresh conversation' },
  { name: 'review', description: 'Review the current changes' },
  { name: 'init', description: 'Create a CLAUDE.md for this project' },
  { name: 'cost', description: 'Show tokens and cost of this session' },
  { name: 'context', description: 'Show what fills the context window' },
  { name: 'mcp', description: 'List MCP servers' },
  { name: 'memory', description: 'Edit memory files' },
  { name: 'security-review', description: 'Review pending changes for security issues' },
  { name: 'pr-comments', description: 'Fetch comments from the open pull request' },
];

/** Host name the browser used (behind a tunnel, the forwarded one). */
function hostName(c: Context) {
  const h = c.req.header('x-forwarded-host') || c.req.header('host') || '';
  return h.replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
}

function isSecure(c: Context) {
  return c.req.header('x-forwarded-proto') === 'https' || new URL(c.req.url).protocol === 'https:';
}

/** Rejects cross-site requests: when a browser sends Origin, it must match the host it talks to. */
function originOk(origin: string | undefined, host: string | undefined, fwdHost: string | undefined) {
  if (!origin) return true;
  try {
    const o = new URL(origin).host;
    return o === host || (!!fwdHost && o === fwdHost);
  } catch {
    return false;
  }
}

function webDir() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (const p of [path.join(here, 'web'), path.join(here, '..', 'dist', 'web'), path.join(here, '..', '..', 'dist', 'web')]) {
    if (fs.existsSync(path.join(p, 'index.html'))) return p;
  }
  return undefined;
}

function claudeEnvFor(profileId?: string) {
  const env: Record<string, string | undefined> = { ...process.env };
  const prof = profileId ? profileById(profileId) : getConfig().profiles.find((p) => p.isDefault);
  if (prof && path.resolve(prof.dir) !== path.join(os.homedir(), '.claude')) env.CLAUDE_CONFIG_DIR = prof.dir;
  else delete env.CLAUDE_CONFIG_DIR;
  return env;
}

export function createApp() {
  const app = new Hono();

  app.onError((err, c) => {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof HttpError ? err.message : (err as Error).message || 'Something went wrong';
    if (status === 500 && process.env.CLOUDCC_DEBUG) console.error(err);
    const body: ApiErrorBody = { error: message };
    if (err instanceof HttpError && err.code) { body.code = err.code; if (err.params) body.params = err.params; }
    return c.json(body, status as 400);
  });

  // ---- security headers + CSRF ----
  app.use('*', async (c, next) => {
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      if (!originOk(c.req.header('origin'), c.req.header('host'), c.req.header('x-forwarded-host'))) return c.json({ error: 'Cross-site request blocked', code: 'crossSite' } satisfies ApiErrorBody, 403);
    }
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'same-origin');
    c.header('X-Frame-Options', 'DENY');
  });

  const session = (c: Context) => auth.sessionFromCookie(auth.parseCookies(c.req.header('cookie'))[auth.COOKIE]);
  const setupToken = (c: Context) => c.req.query('token') || auth.parseCookies(c.req.header('cookie'))[auth.SETUP_COOKIE];

  // ---- public ----
  // Answers the server's own reachability check through the public address.
  app.get('/api/remote/probe', (c) => c.json({ probe: sys.probeToken() }));

  app.get('/api/status', (c) => {
    const cfg = getConfig();
    const s = session(c);
    const tokenValid = auth.setupTokenMatches(setupToken(c));
    if (tokenValid && c.req.query('token')) c.header('Set-Cookie', auth.cookieHeader(auth.SETUP_COOKIE, c.req.query('token')!, 3600, isSecure(c)));
    const res: StatusResponse = {
      version: VERSION,
      setupComplete: cfg.setupComplete,
      authenticated: !!s,
      setupTokenValid: tokenValid,
      os: sys.osInfo(),
      homeDir: s ? os.homedir() : undefined,
      user: s && cfg.user ? { username: cfg.user.username, totpEnabled: !!cfg.user.totpSecret, passkeys: cfg.user.passkeys?.length ?? 0 } : undefined,
      passkeyLogin: cfg.setupComplete && passkeys.hasPasskeyFor(hostName(c)),
    };
    return c.json(res);
  });

  app.post('/api/setup/password-check', async (c) => {
    const { username, password } = await c.req.json<{ username: string; password: string }>();
    return c.json(auth.checkPassword(username ?? '', password ?? ''));
  });

  app.post('/api/setup/account', async (c) => {
    const body = await c.req.json<SetupAccountRequest>();
    const cfg = getConfig();
    if (cfg.setupComplete) throw new HttpError(409, 'Setup is already complete', 'setupComplete');
    if (!auth.setupTokenMatches(body.token || setupToken(c))) throw new HttpError(403, 'Open the setup link printed in your terminal.', 'setupLink');
    const username = (body.username ?? '').trim();
    if (!/^[a-zA-Z0-9._-]{2,32}$/.test(username)) throw new HttpError(400, 'Use 2-32 letters, numbers, dots, dashes or underscores for the username', 'usernameFormat');
    if (!auth.passwordAcceptable(username, body.password ?? '')) throw new HttpError(400, 'The password does not meet the requirements', 'passwordWeak');
    const passwordHash = await auth.hashPassword(body.password);
    updateConfig((cf) => {
      cf.user = { username, passwordHash, passwordChangedAt: Date.now() };
      cf.sessions = [];
    });
    const { cookie } = auth.createSession(auth.deviceLabel(c.req.header('user-agent')));
    c.header('Set-Cookie', auth.cookieHeader(auth.COOKIE, cookie, 60 * 60 * 24 * 30, isSecure(c)));
    return c.json({ ok: true });
  });

  app.post('/api/auth/login', async (c) => {
    const body = await c.req.json<LoginRequest>();
    const r = await auth.attemptLogin(body.username ?? '', body.password ?? '', body.code);
    if (r === 'locked') throw new HttpError(429, 'Too many failed attempts. Try again in 15 minutes.', 'loginLocked');
    if (r === 'invalid') throw new HttpError(401, 'Wrong username, password or code', 'loginInvalid');
    if (r === 'need_totp') return c.json({ ok: false, needTotp: true });
    const { cookie } = auth.createSession(auth.deviceLabel(c.req.header('user-agent')));
    c.header('Set-Cookie', auth.cookieHeader(auth.COOKIE, cookie, 60 * 60 * 24 * 30, isSecure(c)));
    return c.json({ ok: true });
  });

  app.post('/api/auth/passkey/login/options', async (c) => {
    if (auth.loginLocked()) throw new HttpError(429, 'Too many failed attempts. Try again in 15 minutes.', 'loginLocked');
    return c.json(await passkeys.loginOptions(c.req.header('origin')));
  });
  app.post('/api/auth/passkey/login/verify', async (c) => {
    if (auth.loginLocked()) throw new HttpError(429, 'Too many failed attempts. Try again in 15 minutes.', 'loginLocked');
    const body = await c.req.json<{ challengeId: string; response: AuthenticationResponseJSON }>();
    const ok = await passkeys.verifyLogin(c.req.header('origin'), body.challengeId ?? '', body.response);
    if (!ok) { auth.recordFailedLogin(); throw new HttpError(401, 'That passkey is not registered for this account and address', 'passkeyUnknown'); }
    auth.clearFailedLogins();
    const { cookie } = auth.createSession(auth.deviceLabel(c.req.header('user-agent')));
    c.header('Set-Cookie', auth.cookieHeader(auth.COOKIE, cookie, 60 * 60 * 24 * 30, isSecure(c)));
    return c.json({ ok: true });
  });

  // The desktop app signs in with a passkey through the system browser (see passkeys.ts). The browser's half: a
  // passkey sign-in that returns a one-time code for the app instead of a session.
  app.post('/api/auth/passkey/desktop/approve', async (c) => {
    if (auth.loginLocked()) throw new HttpError(429, 'Too many failed attempts. Try again in 15 minutes.', 'loginLocked');
    const body = await c.req.json<{ challengeId: string; response: AuthenticationResponseJSON; codeChallenge: string }>();
    if (!passkeys.validCodeChallenge(body.codeChallenge)) throw new HttpError(400, 'Invalid request from the CloudCC app', 'desktopPasskeyRequest');
    const ok = await passkeys.verifyLogin(c.req.header('origin'), body.challengeId ?? '', body.response);
    if (!ok) { auth.recordFailedLogin(); throw new HttpError(401, 'That passkey is not registered for this account and address', 'passkeyUnknown'); }
    auth.clearFailedLogins();
    c.header('Cache-Control', 'no-store');
    return c.json({ code: passkeys.desktopCode(body.codeChallenge) });
  });
  // The app's half: the code from the loopback plus the verifier only the app knows become the app's session.
  app.post('/api/auth/passkey/desktop/exchange', async (c) => {
    if (auth.loginLocked()) throw new HttpError(429, 'Too many failed attempts. Try again in 15 minutes.', 'loginLocked');
    const body = await c.req.json<{ code: string; verifier: string }>();
    if (!passkeys.takeDesktopCode(body.code, body.verifier)) throw new HttpError(400, 'That sign-in expired or was already used. Try again from the app.', 'desktopPasskeyCode');
    const { cookie } = auth.createSession(auth.deviceLabel(c.req.header('user-agent')));
    c.header('Set-Cookie', auth.cookieHeader(auth.COOKIE, cookie, 60 * 60 * 24 * 30, isSecure(c)));
    return c.json({ ok: true });
  });

  // ---- the CloudCC desktop app on this machine (token from CLOUDCC_HOME, loopback only; see desktop.ts) ----
  app.get('/api/desktop/status', (c) => {
    if (!desktopAllowed(c)) return c.json({ error: 'Not allowed' } satisfies ApiErrorBody, 403);
    return c.json(desktopStatus());
  });
  app.post('/api/desktop/shutdown', (c) => {
    if (!desktopAllowed(c)) return c.json({ error: 'Not allowed' } satisfies ApiErrorBody, 403);
    setTimeout(() => hooks.onShutdown?.(), 200);
    return c.json({ ok: true });
  });

  // ---- everything below needs a session ----
  app.use('/api/*', async (c, next) => {
    const s = session(c);
    if (!s) return c.json({ error: 'Not signed in', code: 'notSignedIn' } satisfies ApiErrorBody, 401);
    c.set('sessionId' as never, s.id as never);
    await next();
  });

  notifyRoutes(app);

  app.post('/api/auth/logout', (c) => {
    const s = session(c);
    if (s) auth.revokeSession(s.id);
    c.header('Set-Cookie', auth.cookieHeader(auth.COOKIE, '', 0, isSecure(c)));
    return c.json({ ok: true });
  });

  app.post('/api/auth/password', async (c) => {
    const { current, next } = await c.req.json<{ current: string; next: string }>();
    const cfg = getConfig();
    const r = await auth.attemptLogin(cfg.user!.username, current, undefined);
    if (r === 'invalid' || r === 'locked') throw new HttpError(401, 'The current password is wrong', 'currentPasswordWrong');
    if (!auth.passwordAcceptable(cfg.user!.username, next)) throw new HttpError(400, 'The new password does not meet the requirements', 'newPasswordWeak');
    const passwordHash = await auth.hashPassword(next);
    const me = session(c)!;
    updateConfig((cf) => {
      cf.user!.passwordHash = passwordHash;
      cf.user!.passwordChangedAt = Date.now();
      cf.sessions = cf.sessions.filter((s) => s.id === me.id); // sign out every other device
    });
    return c.json({ ok: true });
  });

  app.post('/api/auth/totp/start', async (c) => c.json(await auth.startTotp()));
  app.post('/api/auth/totp/verify', async (c) => {
    const { code } = await c.req.json<{ code: string }>();
    const codes = auth.verifyTotp(code ?? '');
    if (!codes) throw new HttpError(400, 'That code is not right. Check the time on your phone and try again.', 'totpWrong');
    return c.json({ ok: true, recoveryCodes: codes });
  });
  app.post('/api/auth/totp/disable', async (c) => {
    const { password } = await c.req.json<{ password: string }>();
    const cfg = getConfig();
    const { verify } = await import('@node-rs/argon2');
    if (!(await verify(cfg.user!.passwordHash, password ?? '').catch(() => false))) throw new HttpError(401, 'Wrong password', 'wrongPassword');
    updateConfig((cf) => {
      cf.user!.totpSecret = undefined;
      cf.user!.recoveryCodes = undefined;
    });
    return c.json({ ok: true });
  });

  app.get('/api/auth/passkeys', (c) => c.json(passkeys.listPasskeys()));
  app.post('/api/auth/passkey/register/options', async (c) => c.json(await passkeys.registrationOptions(session(c)!.id, c.req.header('origin'))));
  app.post('/api/auth/passkey/register/verify', async (c) => {
    const { response } = await c.req.json<{ response: RegistrationResponseJSON }>();
    return c.json(await passkeys.verifyRegistration(session(c)!.id, c.req.header('origin'), response, auth.deviceLabel(c.req.header('user-agent'))));
  });
  app.put('/api/auth/passkeys/:id', async (c) => {
    const { name } = await c.req.json<{ name: string }>();
    passkeys.renamePasskey(c.req.param('id'), name ?? '');
    return c.json({ ok: true });
  });
  app.delete('/api/auth/passkeys/:id', (c) => {
    passkeys.deletePasskey(c.req.param('id'));
    return c.json({ ok: true });
  });

  app.get('/api/auth/devices', (c) => {
    const me = session(c)!;
    const list: Device[] = getConfig().sessions.map((s) => ({ id: s.id, label: s.label, createdAt: s.createdAt, lastSeen: s.lastSeen, current: s.id === me.id }));
    return c.json(list.sort((a, b) => b.lastSeen - a.lastSeen));
  });
  app.delete('/api/auth/devices/:id', (c) => {
    auth.revokeSession(c.req.param('id'));
    return c.json({ ok: true });
  });

  // ---- setup completion ----
  app.post('/api/setup/complete', async (c) => {
    const body = await c.req.json<SetupCompleteRequest>();
    const lanChanged = !!body.lan !== getConfig().lan;
    updateConfig((cf) => {
      for (const p of body.profiles ?? []) {
        const existing = cf.profiles.find((x) => x.dir === p.dir);
        if (existing) Object.assign(existing, { label: p.label?.trim() || existing.label, enabled: !!p.enabled, isDefault: !!p.isDefault });
      }
      if (!cf.profiles.some((p) => p.isDefault && p.enabled)) {
        const first = cf.profiles.find((p) => p.enabled);
        cf.profiles.forEach((p) => (p.isDefault = p === first));
      }
      cf.keepAwake = !!body.keepAwake;
      cf.lan = !!body.lan;
      cf.autostart = !!body.autostart;
      cf.setupComplete = true;
      cf.setupToken = undefined;
    });
    invalidateOverview();
    let serviceError: string | undefined;
    if (body.autostart && !process.env.CLOUDCC_SERVICE) {
      try {
        await sys.installService();
      } catch (e) {
        serviceError = (e as Error).message;
      }
    }
    // Re-bind only after this response has gone out, or the restart would cut it off.
    if (lanChanged) setTimeout(() => hooks.onNetworkChange?.(), 400);
    const info = await sys.systemInfo();
    // When the background service took over, hand the port to it.
    if (body.autostart && !serviceError && !process.env.CLOUDCC_SERVICE && info.service.installed) setTimeout(() => hooks.onHandoff?.(), 1500);
    return c.json({ ...info, serviceError });
  });

  // ---- profiles ----
  app.get('/api/profiles', (c) => {
    syncProfiles();
    return c.json(buildOverview().profiles.map((p) => ({ ...p, chrome: insight.chromeFor(p.id), artifacts: insight.artifactsOn(p.id) })));
  });
  app.post('/api/profiles/rescan', (c) => {
    syncProfiles();
    invalidateOverview();
    return c.json(buildOverview().profiles);
  });
  app.post('/api/profiles', async (c) => {
    const { dir } = await c.req.json<{ dir: string }>();
    try {
      addProfileDir(dir ?? '');
    } catch (e) {
      throw new HttpError(400, (e as Error).message);
    }
    invalidateOverview();
    return c.json(buildOverview().profiles);
  });
  app.put('/api/profiles/:id', async (c) => {
    const patch = await c.req.json<{ label?: string; enabled?: boolean; isDefault?: boolean; chrome?: boolean | null; artifacts?: boolean }>();
    const id = c.req.param('id');
    updateConfig((cf) => {
      const p = cf.profiles.find((x) => profileIdFor(x.dir) === id);
      if (!p) throw new HttpError(404, 'Unknown profile', 'unknownProfile');
      if (patch.label !== undefined) p.label = patch.label.trim() || p.label;
      if (patch.enabled === false && p.enabled) {
        // at least one Claude profile stays on; the default moves to another one that is on
        const others = cf.profiles.filter((x) => x !== p && x.enabled);
        if (!others.length) throw new HttpError(400, 'Keep at least one Claude profile turned on.', 'keepOneProfile');
        p.enabled = false;
        if (p.isDefault) { p.isDefault = false; others[0].isDefault = true; }
      } else if (patch.enabled !== undefined) p.enabled = patch.enabled;
      if (patch.isDefault && p.enabled) cf.profiles.forEach((x) => (x.isDefault = x === p));
      if (patch.artifacts !== undefined) p.artifacts = !!patch.artifacts;
      if (patch.chrome !== undefined) {
        if (patch.chrome === null) delete p.chrome;
        else p.chrome = !!patch.chrome;
      }
    });
    // idle probes keep the old --chrome choice; new chats and probes pick up the new one
    if (patch.chrome !== undefined || patch.artifacts !== undefined) insight.closeProbesFor(id);
    invalidateOverview();
    return c.json({ ok: true });
  });

  // ---- overview, projects, sessions ----
  app.get('/api/overview', (c) => c.json({ ...buildOverview(), terminals: terminals.runningTerminals() } satisfies OverviewResponse));

  app.get('/api/projects/:id', (c) => {
    const project = findProject(c.req.param('id'));
    if (!project) throw new HttpError(404, 'Unknown project', 'unknownProject');
    const res: ProjectDetailResponse = { project, sessions: projectSessions(project.id), claudeMd: files.claudeMdPreview(project.path) };
    return c.json(res);
  });

  app.put('/api/projects/:id', async (c) => {
    const project = findProject(c.req.param('id'));
    if (!project) throw new HttpError(404, 'Unknown project', 'unknownProject');
    const patch = await c.req.json<{ name?: string; pinned?: boolean; kind?: 'project' | 'chat' }>();
    updateMeta((m) => {
      const cur = (m.projects[project.path] ??= {});
      if (patch.name !== undefined) cur.name = patch.name.trim() || undefined;
      if (patch.pinned !== undefined) cur.pinned = patch.pinned;
      if (patch.kind) cur.kind = patch.kind;
    });
    invalidateOverview();
    return c.json({ ok: true });
  });

  app.get('/api/sessions/:profileId/:sessionId/messages', (c) => {
    const { profileId, sessionId } = c.req.param();
    const prof = profileById(profileId);
    if (!prof) throw new HttpError(404, 'Unknown profile', 'unknownProfile');
    const s = findSession(profileId, sessionId);
    const file = sessionFile(prof.dir, sessionId);
    if (!s || !file) throw new HttpError(404, 'Session not found', 'sessionNotFound');
    const live = liveForSession(profileId, sessionId);
    const session = live ? { ...s, status: 'running' as const, liveSource: 'app' as const, liveId: live.liveId } : s;
    const res: TranscriptResponse = { session, messages: readTranscript(file), cutByRestart: live ? undefined : cutByRestart(profileId, sessionId) };
    return c.json(res);
  });

  app.get('/api/sessions/:profileId/:sessionId/agents', (c) => {
    const { profileId, sessionId } = c.req.param();
    const prof = profileById(profileId);
    if (!prof) throw new HttpError(404, 'Unknown profile', 'unknownProfile');
    const file = sessionFile(prof.dir, sessionId);
    if (!file) throw new HttpError(404, 'Session not found', 'sessionNotFound');
    const s = findSession(profileId, sessionId);
    const active = !!liveForSession(profileId, sessionId) || s?.status === 'running' || s?.status === 'waiting';
    return c.json(sessionAgents(file, { active, cwd: s?.cwd }));
  });

  app.put('/api/sessions/:profileId/:sessionId', async (c) => {
    const { profileId, sessionId } = c.req.param();
    const patch = await c.req.json<{ title?: string; pinned?: boolean }>();
    updateMeta((m) => {
      const k = `${profileId}:${sessionId}`;
      const cur = (m.sessions[k] ??= {});
      if (patch.title !== undefined) cur.title = patch.title.trim() || undefined;
      if (patch.pinned !== undefined) cur.pinned = patch.pinned;
    });
    invalidateOverview();
    return c.json({ ok: true });
  });

  // ---- Claude Code facts: plan usage, MCP servers, slash commands ----
  const insightTarget = (c: Context) => {
    const cfg = getConfig();
    const enabled = cfg.profiles.filter((p) => p.enabled);
    const fallback = enabled.find((p) => p.isDefault) ?? enabled[0];
    const profileId = c.req.query('profileId') || (fallback ? profileIdFor(fallback.dir) : undefined);
    if (!profileId || !enabled.some((p) => profileIdFor(p.dir) === profileId)) throw new HttpError(400, 'Unknown profile', 'unknownProfile');
    const projectId = c.req.query('projectId');
    const cwd = projectId ? findProject(projectId)?.path : c.req.query('cwd') || os.homedir();
    if (!cwd || !fs.existsSync(cwd)) throw new HttpError(404, 'Folder not found', 'folderNotFound');
    return { profileId, cwd };
  };
  app.get('/api/dictation', async (c) => c.json(await dictationStatus(c.req.query('profileId') ?? '')));
  app.get('/api/usage', async (c) => c.json(await insight.allUsage(c.req.query('fresh') === '1')));
  app.get('/api/mcp', async (c) => {
    const t = insightTarget(c);
    try { return c.json(await insight.mcpServers(t.profileId, t.cwd)); } catch (e) { throw new HttpError(502, (e as Error).message); }
  });
  app.get('/api/claude-status', async (c) => {
    const t = insightTarget(c);
    try { return c.json(await insight.claudeStatus(t.profileId, t.cwd)); } catch (e) { throw new HttpError(502, (e as Error).message); }
  });
  app.get('/api/instructions', (c) => { const t = insightTarget(c); return c.json(insight.instructions(t.profileId, t.cwd)); });
  app.put('/api/instructions', async (c) => {
    const t = insightTarget(c);
    const { scope, content } = await c.req.json<{ scope: 'user' | 'project' | 'local'; content: string }>();
    if (!['user', 'project', 'local'].includes(scope) || typeof content !== 'string') throw new HttpError(400, 'Bad request', 'badRequest');
    insight.writeInstructions(t.profileId, t.cwd, scope, content);
    return c.json({ ok: true });
  });
  app.get('/api/commands', async (c) => {
    const t = insightTarget(c);
    try { return c.json(await insight.commands(t.profileId, t.cwd)); } catch (e) { throw new HttpError(502, (e as Error).message); }
  });

  // ---- plugins, skills and connectors ----
  const pluginTarget = (c: Context, body?: { profileId?: string; projectId?: string }): plugins.Target => {
    const cfg = getConfig();
    const enabled = cfg.profiles.filter((p) => p.enabled);
    const fallback = enabled.find((p) => p.isDefault) ?? enabled[0];
    const profileId = body?.profileId || c.req.query('profileId') || (fallback ? profileIdFor(fallback.dir) : undefined);
    const prof = enabled.find((p) => profileIdFor(p.dir) === profileId);
    if (!profileId || !prof) throw new HttpError(400, 'Unknown profile', 'unknownProfile');
    const projectId = body?.projectId || c.req.query('projectId') || undefined;
    if (projectId) {
      const project = findProject(projectId);
      if (!project || !fs.existsSync(project.path)) throw new HttpError(404, 'Unknown project', 'unknownProject');
      return { profileId, dir: prof.dir, cwd: project.path, projectId };
    }
    return { profileId, dir: prof.dir, cwd: os.homedir() };
  };
  const pbody = async <T extends object>(c: Context) => (await c.req.json<T & { profileId?: string; projectId?: string }>().catch(() => ({} as T & { profileId?: string; projectId?: string })));
  const srcOf = (v: unknown) => { if (v !== 'personal' && v !== 'project') throw new HttpError(400, 'Pick personal or project', 'pickSource'); return v; };

  app.get('/api/plugins', async (c) => c.json(await plugins.overview(pluginTarget(c))));
  app.get('/api/plugins/available', async (c) => c.json(await plugins.available(pluginTarget(c), c.req.query('q') ?? '', c.req.query('marketplace') ?? '',
    Number(c.req.query('page') ?? 0), Number(c.req.query('pageSize') ?? 30), c.req.query('fresh') === '1')));
  app.get('/api/plugins/details', async (c) => c.json(await plugins.details(pluginTarget(c), c.req.query('id') ?? '')));
  // icons found and cached by the server: same origin, so the page never calls other sites (see icons.ts)
  app.get('/api/plugins/icon/:key', async (c) => {
    const icon = await getIcon(c.req.param('key'));
    if (!icon) return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, max-age=600' } });
    return new Response(new Uint8Array(icon.body), {
      headers: {
        'Content-Type': icon.type,
        'Content-Length': String(icon.body.length),
        'Cache-Control': 'private, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  });
  app.post('/api/plugins/install', async (c) => {
    const b = await pbody<{ id: string; scope: string; confirm?: boolean; acceptCommand?: string }>(c);
    // answers PluginCommandApproval when the plugin installs by running a command the person must see first
    return c.json(await plugins.install(pluginTarget(c, b), b.id, b.scope, b.confirm, b.acceptCommand));
  });
  app.post('/api/plugins/uninstall', async (c) => { const b = await pbody<{ id: string }>(c); return c.json(await plugins.uninstall(pluginTarget(c, b), b.id)); });
  app.post('/api/plugins/enable', async (c) => { const b = await pbody<{ id: string; enabled: boolean }>(c); return c.json(await plugins.setEnabled(pluginTarget(c, b), b.id, b.enabled !== false)); });
  app.post('/api/plugins/update', async (c) => { const b = await pbody<{ id: string }>(c); return c.json(await plugins.update(pluginTarget(c, b), b.id)); });

  app.post('/api/plugins/marketplaces', async (c) => { const b = await pbody<{ source: string; scope?: string }>(c); return c.json(await plugins.marketplaceAdd(pluginTarget(c, b), b.source, b.scope)); });
  app.post('/api/plugins/marketplaces/remove', async (c) => { const b = await pbody<{ name: string }>(c); return c.json(await plugins.marketplaceRemove(pluginTarget(c, b), b.name)); });
  app.post('/api/plugins/marketplaces/update', async (c) => { const b = await pbody<{ name?: string }>(c); return c.json(await plugins.marketplaceUpdate(pluginTarget(c, b), b.name)); });

  app.post('/api/plugins/connectors', async (c) => { const b = await pbody<ConnectorAddRequest>(c); return c.json(await plugins.addConnector(pluginTarget(c, b), b)); });
  app.post('/api/plugins/connectors/remove', async (c) => { const b = await pbody<{ name: string; scope: string }>(c); return c.json(await plugins.removeConnector(pluginTarget(c, b), b.name, b.scope)); });
  app.post('/api/plugins/connectors/toggle', async (c) => { const b = await pbody<{ name: string; enabled: boolean }>(c); return c.json(await plugins.toggleConnector(pluginTarget(c, b), b.name, b.enabled !== false)); });

  app.get('/api/plugins/skill', (c) => c.json(plugins.readSkill(pluginTarget(c), srcOf(c.req.query('source')), c.req.query('name') ?? '')));
  app.post('/api/plugins/skills', async (c) => { const b = await pbody<SkillWriteRequest>(c); return c.json(await plugins.writeSkill(pluginTarget(c, b), srcOf(b.source), b.name, b.description, b.body, true)); });
  app.put('/api/plugins/skills', async (c) => { const b = await pbody<SkillWriteRequest>(c); return c.json(await plugins.writeSkill(pluginTarget(c, b), srcOf(b.source), b.name, b.description, b.body, false)); });
  app.post('/api/plugins/skills/delete', async (c) => { const b = await pbody<{ source: string; name: string }>(c); return c.json(await plugins.deleteSkill(pluginTarget(c, b), srcOf(b.source), b.name)); });

  app.post('/api/plugins/create', async (c) => {
    const b = await pbody<{ name: string; description?: string; with?: string[] }>(c);
    return c.json(await plugins.createPlugin(pluginTarget(c, b), b.name, b.description ?? '', b.with ?? []));
  });
  app.get('/api/plugins/files', (c) => c.json(plugins.listPluginFiles(pluginTarget(c), c.req.query('plugin') ?? '')));
  app.get('/api/plugins/file', (c) => c.json(plugins.readPluginFile(pluginTarget(c), c.req.query('plugin') ?? '', c.req.query('path') ?? '')));
  app.put('/api/plugins/file', async (c) => {
    const b = await pbody<{ plugin: string; path: string; content: string; create?: boolean }>(c);
    return c.json(await plugins.writePluginFile(pluginTarget(c, b), b.plugin, b.path, b.content, !!b.create));
  });
  app.post('/api/plugins/file/delete', async (c) => { const b = await pbody<{ plugin: string; path: string }>(c); return c.json(await plugins.deletePluginFile(pluginTarget(c, b), b.plugin, b.path)); });
  app.get('/api/plugins/validate', async (c) => c.json(await plugins.validatePlugin(pluginTarget(c), c.req.query('plugin') ?? '')));

  app.post('/api/plugins/upload', async (c) => {
    const form = await c.req.formData();
    const f = form.get('file');
    if (!f || typeof f === 'string') throw new HttpError(400, 'Choose a file', 'chooseFile');
    if (f.size > 25 * 1024 * 1024) throw new HttpError(413, 'The file is larger than 25 MB', 'fileTooLarge25');
    const t = pluginTarget(c, { profileId: String(form.get('profileId') ?? '') || undefined });
    return c.json(await plugins.uploadPreview(t, f.name, Buffer.from(await f.arrayBuffer())));
  });
  app.post('/api/plugins/upload/confirm', async (c) => { const b = await pbody<{ token: string; confirm?: boolean }>(c); return c.json(await plugins.uploadConfirm(pluginTarget(c, b), b.token, b.confirm)); });

  app.get('/api/meta', (c) => {
    const res: MetaResponse = {
      models: MODELS,
      efforts: ['low', 'medium', 'high', 'xhigh', 'max'],
      permissionModes: [
        { value: 'auto', label: 'Auto' },
        { value: 'plan', label: 'Plan' },
        { value: 'acceptEdits', label: 'Accept edits' },
        { value: 'default', label: 'Manual' },
      ],
      commands: COMMANDS,
    };
    return c.json(res);
  });

  // ---- a local file Claude mentions in a message (absolute path), read-only ----
  app.get('/api/local-file', (c) => {
    const file = files.localFile(c.req.query('path') ?? '');
    if (c.req.query('raw') === '1') {
      const type = files.mediaType(file.path);
      if (!type.startsWith('image/')) throw new HttpError(415, 'Only images are served raw');
      if (file.size > files.LOCAL_MAX_IMAGE) throw new HttpError(413, 'That image is too large to show', 'imageTooLarge');
      // read whole (size-capped above): a Node stream handed to Response can crash the process on close
      return new Response(fs.readFileSync(file.path), {
        headers: {
          'Content-Type': type,
          'Content-Length': String(file.size),
          'Cache-Control': 'private, max-age=60',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        },
      });
    }
    return c.json(files.readLocalFile(file.path, file.size));
  });

  // ---- files ----
  // ---- terminals (per project, kept on the server) ----
  const terminalScope = (projectId?: string, root?: string): terminals.TerminalScope => {
    if (projectId) {
      const p = findProject(projectId);
      if (!p) throw new HttpError(404, 'Unknown project', 'unknownProject');
      return { key: p.id, projectId: p.id, root: p.path };
    }
    if (!root || !path.isAbsolute(root)) throw new HttpError(400, 'Pick a project or a folder for the terminal', 'terminalPickFolder');
    let real: string;
    try {
      real = fs.realpathSync(root);
      if (!fs.statSync(real).isDirectory()) throw new Error('not a folder');
    } catch {
      throw new HttpError(404, 'That folder does not exist', 'terminalFolderMissing');
    }
    return { key: `dir:${real}`, projectId: null, root: real };
  };
  app.get('/api/terminals', (c) => c.json({ terminals: terminals.listTerminals(terminalScope(c.req.query('projectId'), c.req.query('root')).key) }));
  app.post('/api/terminals/ensure', async (c) => {
    const b = await c.req.json<{ projectId?: string; root?: string; profileId?: string }>();
    return c.json({ terminals: terminals.ensureTerminal(terminalScope(b.projectId, b.root), b.profileId && profileById(b.profileId) ? b.profileId : undefined) });
  });
  app.post('/api/terminals', async (c) => {
    const b = await c.req.json<TerminalCreateRequest>();
    const scope = terminalScope(b.projectId, b.root);
    const kind = b.kind === 'claude' ? 'claude' : 'shell';
    let cwd = scope.root;
    if (b.path && b.path.replace(/^[/\\]+|[/\\]+$/g, '')) {
      cwd = files.safeJoin(scope.root, b.path);
      try {
        if (!fs.statSync(cwd).isDirectory()) throw new Error('not a folder');
      } catch {
        throw new HttpError(400, 'Pick a folder inside the project', 'terminalFolderOutside');
      }
    }
    if (b.resume && !/^[0-9a-f-]{36}$/i.test(b.resume)) throw new HttpError(400, 'Not a session id');
    const profileId = b.profileId && profileById(b.profileId) ? b.profileId : undefined;
    if (kind === 'claude' && b.resume && profileId) {
      // one writer at a time: the chat's own Claude process (if any) steps aside for the CLI
      const live = liveForSession(profileId, b.resume);
      if (live && live.state === 'running') throw new HttpError(409, 'Claude is working in this chat. Stop it or let it finish before opening it in the CLI.', 'chatBusyInCli');
      live?.stop();
    }
    return c.json(terminals.createTerminal(scope, { kind, cwd, profileId, resume: kind === 'claude' ? b.resume : undefined }));
  });
  app.put('/api/terminals/:id', async (c) => {
    const { label } = await c.req.json<{ label?: string }>();
    return c.json(terminals.renameTerminal(c.req.param('id'), label ?? ''));
  });
  app.delete('/api/terminals/:id', (c) => {
    terminals.closeTerminal(c.req.param('id'));
    return c.json({ ok: true });
  });

  app.get('/api/files/list', async (c) => c.json({ entries: await files.listDir(c.req.query('root') ?? '', c.req.query('path') ?? '') }));
  app.get('/api/files/read', (c) => c.json(files.readFile(c.req.query('root') ?? '', c.req.query('path') ?? '')));
  app.put('/api/files/write', async (c) => {
    const { root, path: p, content } = await c.req.json<{ root: string; path: string; content: string }>();
    files.writeFile(root, p, content ?? '');
    return c.json({ ok: true });
  });
  app.get('/api/files/raw', (c) => {
    const file = files.rawPath(c.req.query('root') ?? '', c.req.query('path') ?? '');
    const name = path.basename(file);
    const download = c.req.query('download') === '1';
    const type = files.mediaType(file);
    const headers: Record<string, string> = {
      'Content-Type': download ? 'application/octet-stream' : type,
      'Content-Length': String(fs.statSync(file).size),
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(name)}`,
      // Never let a project file run script in our origin.
      'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; sandbox",
    };
    const stream = fs.createReadStream(file);
    return new Response(stream as unknown as ReadableStream, { headers });
  });
  app.post('/api/files/upload', async (c) => {
    const root = c.req.query('root') ?? '';
    const dir = c.req.query('path') ?? '';
    const form = await c.req.formData();
    const saved: string[] = [];
    for (const v of form.getAll('files')) {
      if (typeof v === 'string') continue;
      saved.push(files.saveUpload(root, dir, v.name, Buffer.from(await v.arrayBuffer())));
    }
    return c.json({ ok: true, saved });
  });
  app.post('/api/files/mkdir', async (c) => {
    const { root, path: p } = await c.req.json<{ root: string; path: string }>();
    files.makeDir(root, p);
    return c.json({ ok: true });
  });
  app.post('/api/files/rename', async (c) => {
    const { root, from, to } = await c.req.json<{ root: string; from: string; to: string }>();
    files.renamePath(root, from, to);
    return c.json({ ok: true });
  });
  app.post('/api/files/delete', async (c) => {
    const { root, path: p } = await c.req.json<{ root: string; path: string }>();
    files.deletePath(root, p);
    return c.json({ ok: true });
  });

  // ---- git ----
  const repo = (root: string | undefined) => files.projectRoot(root ?? '');
  const wrap = async <T>(fn: () => Promise<T>) => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof HttpError) throw e;
      const err = e as { stderr?: string; message: string };
      throw new HttpError(400, (err.stderr || err.message).trim().split('\n').slice(-3).join('\n'));
    }
  };
  app.get('/api/git/status', async (c) => c.json(await git.gitStatus(repo(c.req.query('root')))));
  app.get('/api/git/diff', async (c) => c.json({ diff: await wrap(() => git.gitDiff(repo(c.req.query('root')), c.req.query('path') || undefined, c.req.query('staged') === '1')) }));
  for (const action of ['stage', 'unstage', 'discard'] as const) {
    app.post(`/api/git/${action}`, async (c) => {
      const { root, paths } = await c.req.json<{ root: string; paths: string[] }>();
      await wrap(async () => {
        await git[action](repo(root), paths ?? []);
      });
      return c.json({ ok: true });
    });
  }
  app.post('/api/git/commit', async (c) => {
    const { root, message } = await c.req.json<{ root: string; message: string }>();
    return c.json({ ok: true, hash: await wrap(() => git.commit(repo(root), message ?? '')) });
  });
  app.post('/api/git/push', async (c) => {
    const { root } = await c.req.json<{ root: string }>();
    return c.json({ ok: true, output: await wrap(() => git.push(repo(root))) });
  });
  app.post('/api/git/pull', async (c) => {
    const { root } = await c.req.json<{ root: string }>();
    return c.json({ ok: true, output: await wrap(() => git.pull(repo(root))) });
  });
  app.get('/api/git/branches', async (c) => c.json(await wrap(() => git.branches(repo(c.req.query('root'))))));
  app.post('/api/git/checkout', async (c) => {
    const { root, branch, create } = await c.req.json<{ root: string; branch: string; create?: boolean }>();
    await wrap(() => git.checkout(repo(root), branch, create));
    invalidateOverview();
    return c.json({ ok: true });
  });
  app.get('/api/git/log', async (c) => c.json({ commits: await wrap(() => git.log(repo(c.req.query('root')))) }));
  app.post('/api/git/suggest-message', async (c) => {
    const { root } = await c.req.json<{ root: string }>();
    const project = findProject(root);
    return c.json({ message: await wrap(() => git.suggestMessage(repo(root), claudeEnvFor(project?.profileIds[0]))) });
  });
  app.get('/api/git/account', async (c) => c.json(await git.account()));

  // ---- add project: folder browser, clone, new project (addproject.ts) ----
  addProjectRoutes(app);

  // ---- system ----
  app.get('/api/system', async (c) => c.json(await sys.systemInfo()));
  app.post('/api/system/service', async (c) => {
    const { action } = await c.req.json<{ action: 'install' | 'uninstall' }>();
    await wrap(() => (action === 'install' ? sys.installService() : sys.uninstallService()));
    return c.json(await sys.systemInfo());
  });
  app.post('/api/system/settings', async (c) => {
    const body = await c.req.json<{ lan?: boolean; keepAwake?: boolean }>();
    const lanChanged = body.lan !== undefined && body.lan !== getConfig().lan;
    updateConfig((cf) => {
      if (body.lan !== undefined) cf.lan = body.lan;
      if (body.keepAwake !== undefined) cf.keepAwake = body.keepAwake;
    });
    if (lanChanged) setTimeout(() => hooks.onNetworkChange?.(), 400);
    const info = await sys.systemInfo();
    if (lanChanged) info.lan = { enabled: getConfig().lan, urls: getConfig().lan ? sys.lanUrls(getConfig().port) : [] };
    return c.json(info);
  });
  app.get('/api/system/qr', async (c) => {
    const url = c.req.query('url') || getConfig().remote.publicUrl || sys.lanUrls(getConfig().port)[0] || `http://localhost:${getConfig().port}`;
    return c.json({ dataUrl: await sys.qrDataUrl(url) });
  });

  app.post('/api/remote/cloudflare/login', async (c) => c.json({ loginUrl: await wrap(() => sys.cloudflareLogin()) }));
  app.get('/api/remote/cloudflare/login-status', (c) => c.json({ done: sys.cloudflareLoggedIn() }));
  app.post('/api/remote/cloudflare/setup', async (c) => {
    const { hostname } = await c.req.json<{ hostname: string }>();
    await wrap(() => sys.cloudflareSetup((hostname ?? '').trim().toLowerCase()));
    return c.json(await sys.systemInfo());
  });
  app.post('/api/remote/tailscale', async (c) => {
    await wrap(() => sys.tailscaleEnable());
    return c.json(await sys.systemInfo());
  });
  app.post('/api/remote/manual', async (c) => {
    const { publicUrl } = await c.req.json<{ publicUrl: string }>();
    await wrap(async () => sys.setManual(publicUrl ?? ''));
    return c.json(await sys.systemInfo());
  });
  app.post('/api/remote/disable', async (c) => {
    await sys.disableRemote();
    return c.json(await sys.systemInfo());
  });

  app.all('/api/*', (c) => c.json({ error: 'Not found', code: 'notFound' } satisfies ApiErrorBody, 404));

  // ---- the web app ----
  const dir = webDir();
  app.get('*', (c) => {
    if (!dir) return c.text('CloudCC web app is not built. Run `pnpm build`, or use the Vite dev server on port 5173.', 503);
    const urlPath = decodeURIComponent(new URL(c.req.url).pathname);
    let file = path.join(dir, path.normalize(urlPath).replace(/^([/\\])+/, ''));
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dir, 'index.html');
    const ext = path.extname(file);
    const type = ext === '.html' ? 'text/html; charset=utf-8' : ext === '.js' ? 'text/javascript' : ext === '.css' ? 'text/css' : ext === '.webmanifest' ? 'application/manifest+json' : files.mediaType(file);
    // Only Vite's hashed files never change; sw.js, the manifest and the icons keep their names across builds.
    const cache = urlPath.startsWith('/assets/') && ext !== '.html' ? 'public, max-age=31536000, immutable' : 'no-cache';
    return new Response(fs.readFileSync(file), { headers: { 'Content-Type': type, 'Cache-Control': cache } });
  });

  return app;
}

export const hooks: { onNetworkChange?: () => void; onHandoff?: () => void; onShutdown?: () => void } = {};

/** Creates the HTTP server with the REST app and both WebSocket endpoints. */
export function createServer() {
  const app = createApp();
  const server = http.createServer(getRequestListener(app.fetch));
  const wss = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024 * 1024 });

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const cookies = auth.parseCookies(req.headers.cookie);
    const s = auth.sessionFromCookie(cookies[auth.COOKIE]);
    const okOrigin = originOk(req.headers.origin, req.headers.host, req.headers['x-forwarded-host'] as string | undefined);
    if (!s || !okOrigin || !['/ws/chat', '/ws/terminal', '/ws/events', '/ws/dictation'].includes(url.pathname)) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      if (url.pathname === '/ws/chat') return handleChatSocket(ws);
      if (url.pathname === '/ws/events') return handleEventsSocket(ws, s.id);
      if (url.pathname === '/ws/dictation') return handleDictationSocket(ws, s.id, url.searchParams.get('profileId') ?? '', url.searchParams.get('lang'));
      terminals.attachTerminal(ws, url.searchParams.get('id') ?? '');
    });
  });

  return { server, wss };
}

export { getMeta };
