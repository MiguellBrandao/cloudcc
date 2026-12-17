// Stages the CloudCC engine for one platform and architecture: packages/cloudcc/dist plus its production
// dependencies, with the native pieces for that target (node-pty and argon2 prebuilds, the Claude Code binary of the
// Agent SDK). They are N-API modules or plain executables, so they run unchanged under the app's Electron runtime and
// need no rebuild. The direct dependencies are pinned to the versions in the workspace (the lockfile's).
//
//   node scripts/stage-engine.mjs <darwin|win32|linux> <x64|arm64>   ->  build/engine/<platform>-<arch>/
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const pkgDir = path.resolve(root, '..', '..', 'packages', 'cloudcc');

export function stageEngine(platform, arch) {
  if (!['darwin', 'win32', 'linux'].includes(platform) || !['x64', 'arm64'].includes(arch)) throw new Error(`Unsupported target ${platform}-${arch}`);
  if (!fs.existsSync(path.join(pkgDir, 'dist', 'cli.js')) || !fs.existsSync(path.join(pkgDir, 'dist', 'web', 'index.html'))) {
    throw new Error('CloudCC is not built. Run: pnpm --filter cloudcc build');
  }
  const stageRoot = path.join(root, 'build', 'engine');
  const out = path.join(stageRoot, `${platform}-${arch}`);
  if (path.dirname(out) !== stageRoot) throw new Error('Unexpected staging path');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
  const pinned = {};
  for (const name of Object.keys(pkg.dependencies)) {
    // The installed version in the workspace, i.e. the one in pnpm-lock.yaml.
    pinned[name] = JSON.parse(fs.readFileSync(path.join(pkgDir, 'node_modules', name, 'package.json'), 'utf8')).version;
  }
  fs.writeFileSync(
    path.join(out, 'package.json'),
    JSON.stringify({ name: 'cloudcc', version: pkg.version, private: true, type: 'module', license: pkg.license, dependencies: pinned }, null, 2),
  );
  fs.cpSync(path.join(pkgDir, 'dist'), path.join(out, 'dist'), { recursive: true });
  for (const f of ['LICENSE', 'README.md']) if (fs.existsSync(path.join(pkgDir, f))) fs.copyFileSync(path.join(pkgDir, f), path.join(out, f));

  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  execFileSync(
    npm,
    ['install', '--omit=dev', '--omit=peer', '--no-audit', '--no-fund', '--ignore-scripts', '--no-package-lock', '--install-links', `--os=${platform}`, `--cpu=${arch}`],
    { cwd: out, stdio: 'inherit', shell: process.platform === 'win32' },
  );
  fs.rmSync(path.join(out, 'node_modules', '.bin'), { recursive: true, force: true });
  fs.writeFileSync(path.join(out, '.cloudcc-engine'), `${platform}-${arch}\n`);
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [platform = process.platform, arch = process.arch] = process.argv.slice(2);
  console.log(stageEngine(platform, arch));
}
