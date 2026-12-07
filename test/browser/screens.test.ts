// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The base in a real browser: the demo build (npm run screens builds it) in a headless Chromium at four viewports,
// light and dark, in English and German. Each is checked (nothing wider than the window, the bar's children not
// overlapping, the footer below <main>) and compared with its baseline in test/browser/baseline (npm run
// screens:update writes them anew; a missing one is written and reported). The screenshots of a run are in
// test/browser/out.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findChrome, withChrome, type Send } from '../../tools/chrome-cdp.js';
import { serveDir } from '../../tools/serve.js';

const root = new URL('../..', import.meta.url).pathname;
const dist = join(root, 'demo/dist');
const baseDir = join(root, 'test/browser/baseline');
const outDir = join(root, 'test/browser/out');
const UPDATE = !!process.env.UPDATE_SCREENS;
/** A pixel differs when a channel is off by more than this; a screenshot when more than MAX_SHARE of its pixels do
 *  (antialiasing and font hinting move a few pixels between machines, a layout change moves many). */
const CHANNEL = 40;
const MAX_SHARE = 0.004;

interface Viewport { name: string; width: number; height: number; dpr: number; mobile: boolean }
const VIEWPORTS: readonly Viewport[] = [
  { name: 'desktop', width: 1280, height: 800, dpr: 1, mobile: false },
  { name: 'tablet-portrait', width: 820, height: 1180, dpr: 2, mobile: true },
  { name: 'phone-portrait', width: 390, height: 844, dpr: 3, mobile: true },
  { name: 'phone-landscape', width: 844, height: 390, dpr: 3, mobile: true },
];
const THEMES = ['light', 'dark'] as const;
const LANGS = ['en', 'de'] as const;

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const chrome = findChrome();
const ready = !!chrome && existsSync(join(dist, 'index.html'));

let send: Send;
let release: () => void;
let session: Promise<unknown>;
let server: Server;
let base: string;
const written: string[] = [];

beforeAll(async () => {
  if (!ready) return;
  ({ server, url: base } = await serveDir(dist));
  mkdirSync(outDir, { recursive: true });
  mkdirSync(baseDir, { recursive: true });
  await new Promise<void>((started) => {
    session = withChrome('screens-test', (s) => {
      send = s;
      started();
      return new Promise<void>((r) => { release = r; });
    });
  });
});
afterAll(async () => {
  release?.();
  await session;
  server?.close();
  if (written.length) console.log(`baselines written: ${written.join(', ')}`);
});

async function ev<T>(expression: string): Promise<T> {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`${expression}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
  return r.result?.value as T;
}
async function until(expr: string, ms = 10_000): Promise<void> {
  for (let t = 0; t < ms; t += 50) {
    try { if (await ev(`!!(${expr})`)) return; } catch { /* still loading */ }
    await sleep(50);
  }
  throw new Error(`timed out waiting for ${expr}`);
}

/** Opens the demo at a viewport, theme and language in a fresh document (the storage cleared first). */
async function open(vp: Viewport, theme: string, lang: string): Promise<void> {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile });
  await send('Emulation.setTouchEmulationEnabled', { enabled: vp.mobile });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: base });
  await sleep(50);
  await ev('localStorage.clear(), 0').catch(() => undefined);
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: `${base}?lang=${lang}` });
  await until('document.readyState === "complete" && document.querySelector(".site-footer") && document.querySelector(".theme-switch")');
  await ev('document.fonts.ready.then(() => true)');
  await sleep(100);
}

async function shot(vp: Viewport): Promise<Buffer> {
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: vp.width, height: vp.height, scale: 1 / vp.dpr }, captureBeyondViewport: false });
  return Buffer.from(r.data, 'base64');
}

/** Compares a screenshot with its baseline (writing it when missing or updating); the share of pixels that differ. */
function compare(name: string, png: Buffer): number {
  writeFileSync(join(outDir, `${name}.png`), png);
  const file = join(baseDir, `${name}.png`);
  if (UPDATE || !existsSync(file)) {
    writeFileSync(file, png);
    written.push(name);
    return 0;
  }
  const a = PNG.sync.read(png), b = PNG.sync.read(readFileSync(file));
  if (a.width !== b.width || a.height !== b.height) return 1;
  let off = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (Math.abs(a.data[i]! - b.data[i]!) > CHANNEL || Math.abs(a.data[i + 1]! - b.data[i + 1]!) > CHANNEL || Math.abs(a.data[i + 2]! - b.data[i + 2]!) > CHANNEL) off++;
  }
  return off / (a.width * a.height);
}

interface Geometry { vw: number; scrollW: number; overlaps: string[]; mainBottom: number; footerTop: number; footerLines: number; footerText: string; bg: string; lang: string }
const geometry = (): Promise<Geometry> => ev<Geometry>(`(() => {
  const bar = document.querySelector('.topbar');
  const kids = [...bar.children].filter((c) => c.getBoundingClientRect().width > 0 && getComputedStyle(c).display !== 'none');
  const overlaps = [];
  for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
    const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
    if (a.width && b.width && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) overlaps.push(kids[i].className + ' x ' + kids[j].className);
  }
  const f = document.querySelector('.site-footer');
  return {
    vw: innerWidth, scrollW: document.documentElement.scrollWidth, overlaps,
    mainBottom: document.querySelector('main').getBoundingClientRect().bottom,
    footerTop: f.getBoundingClientRect().top,
    footerLines: f.querySelectorAll('p').length, footerText: f.textContent,
    bg: getComputedStyle(document.body).backgroundColor, lang: document.documentElement.lang,
  };
})()`);

describe.skipIf(!ready)('the demo at every viewport', () => {
  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      for (const lang of LANGS) {
        it(`${vp.name} ${theme} ${lang}`, async () => {
          await open(vp, theme, lang);
          const g = await geometry();
          expect(g.scrollW, 'nothing wider than the window').toBeLessThanOrEqual(g.vw);
          expect(g.overlaps, "the bar's children do not overlap").toEqual([]);
          expect(g.footerTop, 'the footer below <main>').toBeGreaterThanOrEqual(g.mainBottom - 0.5);
          expect(g.footerLines).toBe(2);
          expect(g.footerText).toContain('© 2026 SwissMicros · Base demo · v0.1.0');
          expect(g.footerText).toContain(lang === 'de' ? 'Quellcode & Lizenz' : 'Source & licence');
          expect(g.lang).toBe(lang);
          expect(await ev('document.querySelector("main h1").textContent')).toBe(lang === 'de' ? 'Das gemeinsame Aussehen' : 'The shared look');
          expect(g.bg === 'rgb(20, 21, 23)', 'the dark theme is dark').toBe(theme === 'dark');
          expect(compare(`${vp.name}-${theme}-${lang}`, await shot(vp))).toBeLessThanOrEqual(MAX_SHARE);
        });
      }
    }
  }

  it('a theme forced in the switch beats the system one, and is kept', async () => {
    const vp = VIEWPORTS[0]!;
    await open(vp, 'light', 'en');
    await ev('document.querySelector(\'.theme-switch button[data-theme="dark"]\').click()');
    expect(await ev('getComputedStyle(document.body).backgroundColor')).toBe('rgb(20, 21, 23)');
    await send('Page.reload');
    await until('document.readyState === "complete" && document.querySelector(".theme-switch")');
    expect(await ev('document.documentElement.dataset.theme')).toBe('dark');
  });
});

describe.skipIf(ready)('the screenshot tests', () => {
  it('need a Chromium and the demo build (npm run screens)', () => {
    if (process.env.CI && !chrome) throw new Error('no Chromium found (CI must have one)');
    console.warn(chrome ? 'no demo build: npm run screens builds it' : 'no Chromium found: the screenshot tests did not run');
  });
});
