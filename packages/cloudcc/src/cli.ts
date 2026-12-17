import readline from 'node:readline';
import { Command } from 'commander';
import pc from 'picocolors';
import open from 'open';
import { VERSION } from './server/version.js';
import { DATA_DIR, ensureDataDir, getConfig, updateConfig } from './server/store.js';

const program = new Command();
program.name('cloudcc').description('Your own cloud for Claude Code.').version(VERSION, '-v, --version');

const logo = `${pc.bgYellow(pc.black(' >_ '))} ${pc.bold('CloudCC')} ${pc.dim(`v${VERSION}`)}`;

async function alreadyRunning(port: number): Promise<boolean> {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/status`, { signal: AbortSignal.timeout(1500) });
    const j = (await r.json()) as { version?: string };
    return typeof j.version === 'string';
  } catch {
    return false;
  }
}

function canOpenBrowser() {
  if (process.env.CLOUDCC_SERVICE || process.env.CI) return false;
  if (process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) return false;
  if (process.env.SSH_CONNECTION && process.platform !== 'darwin') return false;
  return true;
}

async function start(opts: { port?: string; host?: string; open: boolean; dev?: boolean }) {
  ensureDataDir();
  const { syncProfiles } = await import('./server/indexer.js');
  const { ensureSetupToken } = await import('./server/auth.js');
  const { fixPtyPermissions, killAllPtys } = await import('./server/shell.js');
  const { createServer, hooks } = await import('./server/app.js');
  const sys = await import('./server/system.js');
  const { stopAllLive } = await import('./server/live.js');
  const { closeProbes } = await import('./server/insight.js');

  if (opts.port) updateConfig({ port: Number(opts.port) });
  const port = getConfig().port;

  if (await alreadyRunning(port)) {
    const url = `http://localhost:${port}`;
    console.log(`${logo}\n\n  Already running at ${pc.cyan(url)}`);
    if (opts.open && canOpenBrowser()) await open(url).catch(() => {});
    return;
  }

  syncProfiles();
  fixPtyPermissions();
  const token = ensureSetupToken();
  const { server } = createServer();

  const bindHost = () => opts.host || (getConfig().lan ? '0.0.0.0' : '127.0.0.1');
  const listen = () =>
    new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, bindHost(), () => {
        server.off('error', reject);
        resolve();
      });
    });

  try {
    await listen();
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.error(pc.red(err.code === 'EADDRINUSE' ? `Port ${port} is in use by another program. Try: cloudcc start --port 4318` : err.message));
    process.exit(1);
  }

  hooks.onNetworkChange = () => {
    server.close(() => void listen().catch((e) => console.error(pc.red((e as Error).message))));
    server.closeAllConnections?.();
  };
  hooks.onHandoff = () => {
    console.log(`\n  ${pc.green('✓')} CloudCC now runs in the background and starts when you log in.\n    You can close this terminal.\n`);
    shutdown(0);
  };

  sys.startTunnel();

  const uiPort = opts.dev ? 5173 : port;
  const base = `http://localhost:${uiPort}`;
  const setupUrl = token ? `${base}/setup?token=${token}` : '';
  console.log(`\n${logo}\n`);
  console.log(`  ${pc.green('✓')} Data folder   ${pc.dim(DATA_DIR)}`);
  const profiles = getConfig().profiles.filter((p) => p.enabled);
  console.log(`  ${pc.green('✓')} Claude profiles found: ${profiles.length ? profiles.map((p) => p.dir.replace(process.env.HOME ?? '', '~')).join(', ') : pc.yellow('none yet')}`);
  console.log(`  ${pc.green('✓')} Running on    ${pc.cyan(base)}`);
  for (const u of getConfig().lan ? sys.lanUrls(port) : []) console.log(`                  ${pc.cyan(u)}`);
  if (getConfig().remote.publicUrl) console.log(`                  ${pc.cyan(getConfig().remote.publicUrl!)}`);
  if (setupUrl) {
    console.log(`\n  ${pc.yellow('→')} Finish the setup here (one-time link):\n    ${pc.bold(pc.cyan(setupUrl))}\n`);
  } else {
    console.log('');
  }

  const target = setupUrl || base;
  if (opts.open && canOpenBrowser()) await open(target).catch(() => console.log(`  Open ${target} in your browser.`));

  let closing = false;
  function shutdown(code: number) {
    if (closing) return;
    closing = true;
    stopAllLive();
    closeProbes();
    killAllPtys();
    sys.stopRemoteProcesses();
    server.close();
    setTimeout(() => process.exit(code), 300).unref();
  }
  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));
}

program
  .command('start', { isDefault: true })
  .description('Start CloudCC (default command)')
  .option('-p, --port <port>', 'port to listen on (default 4317)')
  .option('--host <host>', 'address to bind (default 127.0.0.1, or 0.0.0.0 with LAN access on)')
  .option('--no-open', 'do not open the browser')
  .option('--dev', 'development mode (UI served by Vite on 5173)')
  .action(start);

program
  .command('setup')
  .description('Print (and open) the one-time setup link')
  .action(async () => {
    ensureDataDir();
    const { ensureSetupToken } = await import('./server/auth.js');
    if (getConfig().setupComplete) {
      console.log(`Setup is already complete. Open http://localhost:${getConfig().port}`);
      return;
    }
    const url = `http://localhost:${getConfig().port}/setup?token=${ensureSetupToken()}`;
    console.log(`Setup link: ${pc.cyan(url)}\n(Start the server with ${pc.bold('cloudcc start')} if it is not running.)`);
    if (canOpenBrowser()) await open(url).catch(() => {});
  });

const service = program.command('service').description('Manage the background service (starts CloudCC when you log in)');
service.command('install').action(async () => {
  ensureDataDir();
  const sys = await import('./server/system.js');
  await sys.installService();
  const s = await sys.serviceStatus();
  console.log(`${pc.green('✓')} Installed (${s.manager}) · ${s.location}`);
});
service.command('uninstall').action(async () => {
  const sys = await import('./server/system.js');
  await sys.uninstallService();
  console.log(`${pc.green('✓')} Background service removed`);
});
service.command('status').action(async () => {
  const sys = await import('./server/system.js');
  const s = await sys.serviceStatus();
  const running = await alreadyRunning(getConfig().port);
  console.log(`Service: ${s.installed ? pc.green('installed') : pc.yellow('not installed')} (${s.manager})\nLocation: ${s.location}\nServer: ${running ? pc.green(`running on port ${getConfig().port}`) : pc.yellow('not running')}`);
});

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const write = (rl as unknown as { _writeToOutput: (s: string) => void });
    write._writeToOutput = (s: string) => {
      if (s.includes(question)) process.stdout.write(s);
      else process.stdout.write('*'.repeat(Math.min(s.length, 1)));
    };
    rl.question(question, (a) => {
      rl.close();
      process.stdout.write('\n');
      resolve(a);
    });
  });
}

program
  .command('reset-password')
  .description('Set a new password (also turns off two-factor and signs out every device)')
  .action(async () => {
    ensureDataDir();
    const cfg = getConfig();
    if (!cfg.user) {
      console.log('No account yet. Run cloudcc start and finish the setup.');
      return;
    }
    const auth = await import('./server/auth.js');
    const pw = await askHidden('New password: ');
    const again = await askHidden('Repeat it: ');
    if (pw !== again) return console.log(pc.red('The passwords do not match.'));
    if (!auth.passwordAcceptable(cfg.user.username, pw)) return console.log(pc.red('Use at least 6 characters with a letter, a number and a symbol; not a common password and not your username.'));
    const passwordHash = await auth.hashPassword(pw);
    updateConfig((c) => {
      c.user!.passwordHash = passwordHash;
      c.user!.totpSecret = undefined;
      c.user!.recoveryCodes = undefined;
      c.sessions = [];
      c.failedLogins = { count: 0, lockedUntil: 0 };
    });
    console.log(`${pc.green('✓')} Password changed for ${cfg.user.username}. Restart CloudCC if it is running as a service.`);
  });

program
  .command('status')
  .description('Show whether CloudCC is running')
  .action(async () => {
    const running = await alreadyRunning(getConfig().port);
    console.log(running ? `${pc.green('●')} Running on http://localhost:${getConfig().port}` : `${pc.yellow('○')} Not running. Start it with: cloudcc start`);
  });

program.parseAsync().catch((e) => {
  console.error(pc.red((e as Error).message));
  process.exit(1);
});
