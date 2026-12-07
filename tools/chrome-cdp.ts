// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// Copied from swissmicros-calc-web tools/chrome-cdp.ts, ported there from dm35-firmware tools/chrome-cdp.ts (4765c15).
// A headless Chromium session over the DevTools protocol (Node's WebSocket), for the screenshot tests:
// Chromium is $CHROME, else google-chrome / google-chrome-stable / chromium on PATH, else the newest Playwright
// Chromium in ~/.cache/ms-playwright. It is spawned detached (its own process group) with a temporary profile and
// a port Chromium picks itself (--remote-debugging-port=0, read from DevToolsActivePort), and the whole group is
// killed afterwards.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

export type Send = (method: string, params?: object) => Promise<any>;

/** The first of names found on PATH, else null. */
function onPath(names: string[]): string | null {
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    for (const n of names) {
      const p = join(dir, n);
      if (dir && existsSync(p)) return p;
    }
  }
  return null;
}

/** The Chromium binary: $CHROME, else google-chrome, google-chrome-stable or chromium on PATH, else the newest
 *  Playwright browser in ~/.cache/ms-playwright (chromium-N, then chromium_headless_shell-N); null when there is none. */
export function findChrome(): string | null {
  if (process.env.CHROME) return process.env.CHROME;
  const found = onPath(['google-chrome', 'google-chrome-stable', 'chromium']);
  if (found) return found;
  const base = join(homedir(), '.cache/ms-playwright');
  const newest = (prefix: string): string[] => (existsSync(base)
    ? readdirSync(base).filter((d) => d.startsWith(`${prefix}-`) && /^\d+$/.test(d.slice(prefix.length + 1))).sort((x, y) => +y.slice(prefix.length + 1) - +x.slice(prefix.length + 1))
    : []);
  for (const [prefix, rel] of [['chromium', 'chrome-linux64/chrome'], ['chromium_headless_shell', 'chrome-headless-shell-linux64/chrome-headless-shell']] as const) {
    for (const d of newest(prefix)) {
      const p = join(base, d, rel);
      if (existsSync(p)) return p;
    }
  }
  return null;
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Chromium gave no page target in time (it can die at start on a busy CI runner); withChrome launches a fresh one. */
class NotStarted extends Error {}

/** Runs fn with a DevTools session on a blank page of a fresh headless Chromium; tag names the caller in errors.
 *  A Chromium that does not start is replaced by a fresh one, up to three launches in all. */
export async function withChrome<T>(tag: string, fn: (send: Send) => Promise<T>, chrome: string | null = findChrome()): Promise<T> {
  if (!chrome) throw new Error(`${tag}: no Chromium (set CHROME, or install one with \`npx playwright install chromium\`)`);
  for (let launch = 1; ; launch++) {
    try { return await launchOnce(tag, fn, chrome); } catch (e) { if (!(e instanceof NotStarted) || launch === 3) throw e; }
  }
}

async function launchOnce<T>(tag: string, fn: (send: Send) => Promise<T>, chrome: string): Promise<T> {
  const prof = mkdtempSync(join(tmpdir(), 'web-base-cdp-chrome-'));
  const p = spawn(chrome, ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files',
    '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore', detached: true });
  try {
    // up to 30 s for the DevTools port Chromium chose (DevToolsActivePort in the profile), then for the page target:
    // the endpoint can answer before about:blank's page exists
    let port = 0;
    let t: { type: string; webSocketDebuggerUrl: string } | undefined;
    for (let i = 0; i < 300 && !t; i++) {
      try {
        if (!port) port = Number(readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || 0;
        if (port) {
          const targets: { type: string; webSocketDebuggerUrl: string }[] = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
          t = targets.find((x) => x.type === 'page');
        }
      } catch { /* not listening yet */ }
      if (!t) await sleep(100);
    }
    if (!t) throw new NotStarted(`${tag}: Chromium did not start`);
    const ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
    let id = 0;
    const pend = new Map<number, (m: any) => void>();
    ws.addEventListener('message', (e) => { const m = JSON.parse(String(e.data)); if (m.id && pend.has(m.id)) { pend.get(m.id)!(m); pend.delete(m.id); } });
    // A Chromium that dies or hangs mid-call fails the call instead of waiting for the CI job's timeout.
    ws.addEventListener('close', () => { for (const f of pend.values()) f({ error: { message: 'the DevTools connection closed' } }); pend.clear(); });
    const send: Send = (method, params = {}) => new Promise((r, j) => {
      const i = ++id;
      const timer = setTimeout(() => { pend.delete(i); j(new Error(`${tag}: ${method}: no reply in 120 s`)); }, 120_000);
      pend.set(i, (m) => { clearTimeout(timer); if (m.error) j(new Error(`${tag}: ${method}: ${m.error.message}`)); else r(m.result); });
      ws.send(JSON.stringify({ id: i, method, params }));
    });
    try { return await fn(send); } finally { ws.close(); }
  } finally {
    // kill the group (Chrome's helpers outlive the browser), wait for the exit, then remove the profile
    const exited = p.exitCode !== null || p.signalCode !== null ? Promise.resolve() : new Promise<void>((r) => p.once('exit', () => r()));
    try { process.kill(-p.pid!, 'SIGKILL'); } catch { p.kill('SIGKILL'); }
    await Promise.race([exited, sleep(5000)]);
    await sleep(200);
    try { rmSync(prof, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* a temp dir */ }
  }
}
