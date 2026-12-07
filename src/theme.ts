// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// Ported from the swissmicros-calc-web shell (src/theme.ts).
/**
 * The light / dark theme switch: two icon buttons in the top bar, the theme in effect pressed. The colour tokens live
 * on :root in base.css: the default :root is light, a `@media (prefers-color-scheme: dark)` block guarded by
 * `:root:not([data-theme="light"])` is the system-dark palette, and `:root[data-theme="dark"]` the forced-dark one.
 * Until the reader picks one, nothing is stored and the page follows the system (as it changes, too); a pick sets
 * `data-theme` on <html> and is stored, and kept from then on. themeBootScript() is the line for the page's <head>
 * that applies a stored choice before first paint (no flash).
 */
import { letGoAfterMouseClick } from './focus.js';
import { t } from './i18n.js';

export type ThemeChoice = 'light' | 'system' | 'dark';
export type Theme = 'light' | 'dark';

const ICON = (path: string): string =>
  `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
const SUN = ICON('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');
const MOON = ICON('<path d="M21 12.8A8 8 0 1 1 11.2 3a6 6 0 0 0 9.8 9.8z"/>');

/** The event the switch fires on the window after a change: anything that draws with the theme's tokens redraws. */
export const THEME_EVENT = 'web-theme';
/** The name the calculator shell used before the base: also fired, right after THEME_EVENT, for listeners that predate
 *  it. onThemeChange does not listen to it, so its callbacks run once per change. */
export const LEGACY_THEME_EVENT = 'shell-theme';

/** The saved choice under key: "light" or "dark" if the reader picked one, else "system" (nothing stored, or site data
 *  blocked): the page follows the system. */
export function kept(key: string): ThemeChoice {
  try {
    const v = localStorage.getItem(key);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

/** The theme in effect now: the forced one, else the OS's. */
export function effectiveTheme(doc: Document = document): 'light' | 'dark' {
  const forced = doc.documentElement.getAttribute('data-theme');
  if (forced === 'light' || forced === 'dark') return forced;
  return doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Calls fn after every change of the theme in effect (the switch, or the OS's while on "system"); returns the undo. */
export function onThemeChange(fn: (theme: 'light' | 'dark') => void, doc: Document = document): () => void {
  const win = doc.defaultView;
  if (!win) return () => {};
  const run = (): void => fn(effectiveTheme(doc));
  win.addEventListener(THEME_EVENT, run);
  const mq = win.matchMedia?.('(prefers-color-scheme: dark)');
  mq?.addEventListener?.('change', run);
  return () => { win.removeEventListener(THEME_EVENT, run); mq?.removeEventListener?.('change', run); };
}

/** The <head> script that applies the choice stored under key before the first paint. */
export function themeBootScript(key: string): string {
  return `<script>try{var t=localStorage.getItem(${JSON.stringify(key)});if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>`;
}

/** Builds the switch, wires its two buttons, and appends it to host; key is where the choice is kept. */
export function mountThemeSwitch(host: HTMLElement, key: string): HTMLElement {
  const doc = host.ownerDocument;
  const box = doc.createElement('div');
  box.className = 'theme-switch';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', t('theme.label'));
  const buttons: HTMLButtonElement[] = [];
  // The theme in effect is the one pressed: the system's until the reader picks one.
  const mark = (): void => {
    const now = effectiveTheme(doc);
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.theme === now));
  };
  const choices: [Theme, string, string][] = [['light', t('theme.light'), SUN], ['dark', t('theme.dark'), MOON]];
  for (const [value, label, icon] of choices) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.dataset.theme = value;
    b.title = label;
    b.setAttribute('aria-label', label);
    b.innerHTML = icon;
    b.addEventListener('click', () => {
      doc.documentElement.setAttribute('data-theme', value);
      try {
        localStorage.setItem(key, value);
      } catch {
        // Site data blocked: switched, not remembered.
      }
      doc.defaultView?.dispatchEvent(new Event(THEME_EVENT));
      doc.defaultView?.dispatchEvent(new Event(LEGACY_THEME_EVENT));
    });
    letGoAfterMouseClick(b);
    buttons.push(b);
    box.append(b);
  }
  // A stored pick is in effect even where no boot script applied it before the first paint.
  const picked = kept(key);
  if (picked !== 'system' && !doc.documentElement.hasAttribute('data-theme')) doc.documentElement.setAttribute('data-theme', picked);
  onThemeChange(mark, doc);
  mark();
  host.append(box);
  return box;
}
