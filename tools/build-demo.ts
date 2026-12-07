// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// Builds the demo page into demo/dist: its page, base.css, the bundle (esbuild, as the apps build theirs).
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';

const root = new URL('..', import.meta.url).pathname;
const out = join(root, 'demo/dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: [join(root, 'demo/main.ts')],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  outfile: join(out, 'main.js'),
  sourcemap: true,
  logLevel: 'warning',
});
cpSync(join(root, 'demo/index.html'), join(out, 'index.html'));
cpSync(join(root, 'src/base.css'), join(out, 'base.css'));
cpSync(join(root, 'demo/demo.css'), join(out, 'demo.css'));
console.log(`demo built in ${out}`);
