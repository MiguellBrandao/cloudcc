// The desktop app runs this file with its own runtime (Electron's Node, ELECTRON_RUN_AS_NODE=1). The variable has done
// its job once the process started: drop it so shells and tools started from CloudCC do not inherit it.
delete process.env.ELECTRON_RUN_AS_NODE;
import readline from 'node:readline';
import { Command } from 'commander';
import pc from 'picocolors';
import open from 'open';
import { VERSION } from './server/version.js';
import { DATA_DIR, ensureDataDir, getConfig, updateConfig } from './server/store.js';
import { LANGS, displayWidth, padEnd, t } from './i18n.js';

const HELP_TITLES: Record<string, Parameters<typeof t>[0]> = {
  'Usage:': 'help.usage',
  'Options:': 'help.options',
  'Global Options:': 'help.globalOptions',
  'Commands:': 'help.commands',
  'Arguments:': 'help.arguments',
};

/** Commander's own messages, in the user's language when we know them. */
function translateCommanderError(msg: string): string {
  const suggestion = /\n\(Did you mean (?:one of )?(.+)\?\)/.exec(msg);
  const hint = suggestion ? `\n${t('err.didYouMean', { x: suggestion[1] })}` : '';
  let m: RegExpExecArray | null;
  if ((m = /^error: unknown option '([^']+)'/.exec(msg))) return `${t('err.prefix')} ${t('err.unknownOption', { flag: m[1] })}${hint}\n`;
  if ((m = /^error: unknown command '([^']+)'/.exec(msg))) return `${t('err.prefix')} ${t('err.unknownCommand', { name: m[1] })}${hint}\n`;
  if ((m = /^error: option '([^']+)' argument missing/.exec(msg))) return `${t('err.prefix')} ${t('err.optionMissingArgument', { flags: m[1] })}\n`;
  if (/^error: too many arguments/.test(msg)) return `${t('err.prefix')} ${t('err.tooManyArguments')}\n`;
  return msg;
}

const program = new Command();
program
  .name('cloudcc')
  .description(t('program.desc'))
  .version(VERSION, '-v, --version', t('opt.version'))
  .helpOption('-h, --help', t('opt.help'))
  .helpCommand('help [command]', t('cmd.help'))
  .option('--lang <code>', t('opt.lang', { list: LANGS.join(', ') }))
  .configureHelp({
    styleTitle: (str) => (HELP_TITLES[str] ? t(HELP_TITLES[str]) : str),
    displayWidth,
  })
  .configureOutput({ outputError: (str, write) => write(translateCommanderError(str)) });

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
  const { ensureDesktopToken } = await import('./server/desktop.js');

  sys.secureLogDir(); // logs can hold paths and errors: only this user may read them
  if (opts.port) updateConfig({ port: Number(opts.port) });
  const port = getConfig().port;

  if (await alreadyRunning(port)) {
    const url = `http://localhost:${port}`;
    console.log(`${logo}\n\n  ${t('start.alreadyRunning', { url: pc.cyan(url) })}`);
    if (opts.open && canOpenBrowser()) await open(url).catch(() => {});
    return;
  }

  syncProfiles();
  fixPtyPermissions();
  ensureDesktopToken();
  const token = ensureSetupToken();
  const { server } = createServer();

  // --host keeps a single listener on that address. Otherwise the server always listens on 127.0.0.1 and the local
  // network gets its own listener, opened and closed with the setting, so localhost pages never lose their connection.
  const { createLanListener } = await import('./server/listeners.js');
  const lan = opts.host ? null : createLanListener(server, port);
  const syncLan = async () => {
    if (!lan) return;
    if (getConfig().lan) await lan.open();
    else lan.close();
  };

  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, opts.host || '127.0.0.1', () => {
        server.off('error', reject);
        resolve();
      });
    });
    await syncLan();
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.error(pc.red(err.code === 'EADDRINUSE' ? t('start.portInUse', { port, cmd: 'cloudcc start --port 4318' }) : err.message));
    process.exit(1);
  }

  hooks.onNetworkChange = () => void syncLan().catch((e) => console.error(pc.red((e as Error).message)));
  hooks.onHandoff = () => {
    console.log(`\n  ${pc.green('✓')} ${t('start.handoff')}\n    ${t('start.canClose')}\n`);
    shutdown(0);
  };
  hooks.onShutdown = () => shutdown(0);

  sys.startRemote();

  const uiPort = opts.dev ? 5173 : port;
  const base = `http://localhost:${uiPort}`;
  const setupUrl = token ? `${base}/setup?token=${token}` : '';
  console.log(`\n${logo}\n`);
  // Labels share one column, measured in terminal cells so Japanese, Korean and Chinese line up too.
  const labels = [t('start.dataFolder'), t('start.profiles'), t('start.runningOn')];
  const col = Math.max(...labels.map(displayWidth)) + 2;
  const row = (label: string, value: string) => console.log(`  ${pc.green('✓')} ${padEnd(label, col)}${value}`);
  const more = (value: string) => console.log(`${' '.repeat(4 + col)}${value}`);
  row(labels[0], pc.dim(DATA_DIR));
  const profiles = getConfig().profiles.filter((p) => p.enabled);
  row(labels[1], profiles.length ? profiles.map((p) => p.dir.replace(process.env.HOME ?? '', '~')).join(', ') : pc.yellow(t('start.noProfiles')));
  row(labels[2], pc.cyan(base));
  for (const u of getConfig().lan ? sys.lanUrls(port) : []) more(pc.cyan(u));
  if (getConfig().remote.publicUrl) more(pc.cyan(getConfig().remote.publicUrl!));
  if (setupUrl) {
    console.log(`\n  ${pc.yellow('→')} ${t('start.finishSetup')}\n    ${pc.bold(pc.cyan(setupUrl))}\n`);
  } else {
    console.log('');
  }

  const target = setupUrl || base;
  if (opts.open && canOpenBrowser()) await open(target).catch(() => console.log(`  ${t('start.openManually', { url: target })}`));

  let closing = false;
  function shutdown(code: number) {
    if (closing) return;
    closing = true;
    stopAllLive();
    closeProbes();
    killAllPtys();
    sys.stopRemoteProcesses();
    lan?.close();
    server.close();
    setTimeout(() => process.exit(code), 300).unref();
  }
  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));
}

program
  .command('start', { isDefault: true })
  .description(t('start.desc'))
  .option('-p, --port <port>', t('start.opt.port'))
  .option('--host <host>', t('start.opt.host'))
  .option('--no-open', t('start.opt.noOpen'))
  .option('--dev', t('start.opt.dev'))
  .action(start);

program
  .command('setup')
  .description(t('setup.desc'))
  .action(async () => {
    ensureDataDir();
    const { ensureSetupToken } = await import('./server/auth.js');
    if (getConfig().setupComplete) {
      console.log(t('setup.alreadyDone', { url: `http://localhost:${getConfig().port}` }));
      return;
    }
    const url = `http://localhost:${getConfig().port}/setup?token=${ensureSetupToken()}`;
    console.log(`${t('setup.link', { url: pc.cyan(url) })}\n${t('setup.startHint', { cmd: pc.bold('cloudcc start') })}`);
    if (canOpenBrowser()) await open(url).catch(() => {});
  });

const service = program.command('service').description(t('service.desc'));
service.command('install').description(t('service.install.desc')).action(async () => {
  ensureDataDir();
  const sys = await import('./server/system.js');
  await sys.installService();
  const s = await sys.serviceStatus();
  console.log(`${pc.green('✓')} ${t('service.installed', { manager: s.manager, location: s.location })}`);
});
service.command('uninstall').description(t('service.uninstall.desc')).action(async () => {
  const sys = await import('./server/system.js');
  await sys.uninstallService();
  console.log(`${pc.green('✓')} ${t('service.removed')}`);
});
service.command('start').description(t('service.start.desc')).action(async () => {
  ensureDataDir();
  const sys = await import('./server/system.js');
  if (!(await sys.serviceStatus()).installed) return console.log(t('service.notInstalled', { cmd: 'cloudcc service install' }));
  await sys.startService();
  console.log(`${pc.green('✓')} ${t('service.started')}`);
});
service.command('stop').description(t('service.stop.desc')).action(async () => {
  ensureDataDir();
  const sys = await import('./server/system.js');
  const { DESKTOP_HEADER, ensureDesktopToken } = await import('./server/desktop.js');
  const port = getConfig().port;
  const shutdownRequest = async () => {
    await fetch(`http://127.0.0.1:${port}/api/desktop/shutdown`, {
      method: 'POST',
      headers: { [DESKTOP_HEADER]: ensureDesktopToken() },
      signal: AbortSignal.timeout(3000),
    });
  };
  await sys.stopService(shutdownRequest);
  console.log(`${pc.green('✓')} ${t('service.stopped')}`);
});
service
  .command('status')
  .description(t('service.status.desc'))
  .option('--json', t('service.status.opt.json'))
  .action(async (opts: { json?: boolean }) => {
    const sys = await import('./server/system.js');
    const s = await sys.serviceStatus();
    const port = getConfig().port;
    const running = await alreadyRunning(port);
    if (opts.json) {
      console.log(JSON.stringify({ ...s, owner: (await sys.serviceOwner()) ?? null, running, port, version: VERSION }));
      return;
    }
    const labels = [t('service.label.service'), t('service.label.location'), t('service.label.server')];
    const col = Math.max(...labels.map(displayWidth)) + 2;
    const state = s.installed ? pc.green(t('service.state.installed')) : pc.yellow(t('service.state.notInstalled'));
    const server = running ? pc.green(t('service.state.running', { port })) : pc.yellow(t('service.state.notRunning'));
    console.log([`${state} (${s.manager})`, s.location, server].map((v, i) => padEnd(`${labels[i]}:`, col) + v).join('\n'));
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
  .description(t('reset.desc'))
  .action(async () => {
    ensureDataDir();
    const cfg = getConfig();
    if (!cfg.user) {
      console.log(t('reset.noAccount', { cmd: 'cloudcc start' }));
      return;
    }
    const auth = await import('./server/auth.js');
    const pw = await askHidden(t('reset.newPassword'));
    const again = await askHidden(t('reset.repeat'));
    if (pw !== again) return console.log(pc.red(t('reset.mismatch')));
    if (!auth.passwordAcceptable(cfg.user.username, pw)) return console.log(pc.red(t('reset.weak')));
    const passwordHash = await auth.hashPassword(pw);
    updateConfig((c) => {
      c.user!.passwordHash = passwordHash;
      c.user!.totpSecret = undefined;
      c.user!.recoveryCodes = undefined;
      c.sessions = [];
      c.failedLogins = { count: 0, lockedUntil: 0 };
    });
    console.log(`${pc.green('✓')} ${t('reset.done', { user: cfg.user.username })}`);
  });

program
  .command('status')
  .description(t('status.desc'))
  .action(async () => {
    const running = await alreadyRunning(getConfig().port);
    console.log(running ? `${pc.green('●')} ${t('status.running', { url: `http://localhost:${getConfig().port}` })}` : `${pc.yellow('○')} ${t('status.notRunning', { cmd: 'cloudcc start' })}`);
  });

// `from: 'node'`: under the desktop app's runtime (Electron as Node) Commander would otherwise guess the Electron
// argv layout and take this file's path for a command.
program.parseAsync(process.argv, { from: 'node' }).catch((e) => {
  console.error(pc.red((e as Error).message));
  process.exit(1);
});
