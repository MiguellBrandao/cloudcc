// Bundles the main process and the preload into dist/ (CommonJS, Electron's Node). The app then has no node_modules
// of its own: electron-updater is bundled in, and the CloudCC engine ships separately under resources/engine.
// CLOUDCC_MAC_SIGNED=1 marks a build signed with an Apple Developer ID (it may then install updates by itself).
import { build } from 'esbuild';

const common = {
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  external: ['electron'],
  logLevel: 'info',
  legalComments: 'none',
  define: { __MAC_SIGNED__: JSON.stringify(process.env.CLOUDCC_MAC_SIGNED === '1') },
};
await build({ ...common, entryPoints: ['src/main.ts'], outfile: 'dist/main.cjs' });
await build({ ...common, entryPoints: ['src/preload.ts'], outfile: 'dist/preload.cjs' });
