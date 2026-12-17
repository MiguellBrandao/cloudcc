import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { cli: 'src/cli.ts' },
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  clean: false,
  sourcemap: false,
  banner: { js: '#!/usr/bin/env node' },
  external: ['@lydell/node-pty', '@node-rs/argon2', '@anthropic-ai/claude-agent-sdk', 'web-push'],
});
