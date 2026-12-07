// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// A static file server for a built page (the demo's, or a model's web/dist for the before/after screenshots):
// tsx tools/serve.ts <dir> [port]. serveDir is what the screenshot tests use.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.json': 'application/json', '.png': 'image/png', '.map': 'application/json', '.pdf': 'application/pdf',
};

/** Serves dir on 127.0.0.1 (port 0: any free one); resolves with the server and its base URL. */
export async function serveDir(dir: string, port = 0): Promise<{ server: Server; url: string }> {
  const base = resolve(dir);
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0]!)).replace(/^\/+/, '');
    let file = join(base, path);
    if (!(file === base || file.startsWith(base + sep))) { res.writeHead(403).end(); return; }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    createReadStream(file).pipe(res);
  });
  await new Promise<void>((r) => server.listen(port, '127.0.0.1', r));
  const a = server.address();
  return { server, url: `http://127.0.0.1:${typeof a === 'object' && a ? a.port : port}/` };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [dir = 'demo/dist', port = '8091'] = process.argv.slice(2);
  const { url } = await serveDir(dir, Number(port));
  console.log(`serving ${dir} at ${url}`);
}
