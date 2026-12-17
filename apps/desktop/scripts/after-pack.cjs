// electron-builder afterPack hook, once per platform and architecture, before signing and before the dmg / zip /
// installer is made:
//   1. puts the CloudCC engine for this target into the app's resources (outside app.asar, because Node loads its
//      native modules and runs the Claude Code binary from disk);
//   2. sets the Electron fuses. RunAsNode must stay on: the background service runs the engine with this binary as
//      Node.js (ELECTRON_RUN_AS_NODE=1);
//   3. on macOS without a Developer ID (`identity: null`), signs the app ad hoc, which Apple Silicon needs to run it.
//      This is done here and not with electron-builder's `identity: "-"`, which also matches any keychain identity with
//      a dash in its name. A Developer ID build is signed by electron-builder right after this hook.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ARCH = { 0: 'ia32', 1: 'x64', 2: 'armv7l', 3: 'arm64', 4: 'universal' };

exports.default = async function afterPack(context) {
  const platform = context.electronPlatformName;
  const arch = ARCH[context.arch];
  if (arch !== 'x64' && arch !== 'arm64') throw new Error(`CloudCC desktop builds for x64 and arm64 only (got ${arch})`);
  const name = context.packager.appInfo.productFilename;
  const appPath = path.join(context.appOutDir, `${name}.app`);

  // 1. engine
  const { stageEngine } = await import('./stage-engine.mjs');
  const staged = stageEngine(platform, arch);
  const resources = platform === 'darwin' ? path.join(appPath, 'Contents', 'Resources') : path.join(context.appOutDir, 'resources');
  const dest = path.join(resources, 'engine');
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(staged, dest, { recursive: true, verbatimSymlinks: true });
  console.log(`  • CloudCC engine (${platform}-${arch}) -> ${path.relative(process.cwd(), dest)}`);

  // 2. fuses
  const { flipFuses, FuseVersion, FuseV1Options } = await import('@electron/fuses');
  const exe =
    platform === 'darwin'
      ? path.join(appPath, 'Contents', 'MacOS', name)
      : platform === 'win32'
        ? path.join(context.appOutDir, `${name}.exe`)
        : path.join(context.appOutDir, context.packager.executableName);
  await flipFuses(exe, {
    version: FuseVersion.V1,
    [FuseV1Options.RunAsNode]: true,
    [FuseV1Options.EnableCookieEncryption]: true,
    [FuseV1Options.EnableNodeCliInspectArguments]: false,
  });
  console.log('  • Electron fuses set (RunAsNode on)');

  // 3. ad hoc signature for unsigned Mac builds
  if (platform === 'darwin' && context.packager.platformSpecificBuildOptions.identity === null) {
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', appPath], { stdio: 'inherit' });
    execFileSync('codesign', ['--verify', '--deep', '--strict', appPath], { stdio: 'inherit' });
    console.log('  • signed ad hoc (no Developer ID)');
  }
};
