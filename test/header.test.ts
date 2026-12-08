// @vitest-environment happy-dom
// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The header (src/header.ts): the bar's parts in order, the name, the logo and the switches.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureI18n, resetCatalogues } from '../src/i18n.js';
import { createHeader } from '../src/header.js';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  configureI18n({ langs: ['en', 'de'], lang: 'en', storageKey: 'web-lang' });
});
afterEach(() => {
  vi.restoreAllMocks();
  resetCatalogues();
});

describe('createHeader', () => {
  it('builds the bar: logo, name, nav, spacer, controls, switches', () => {
    const h = createHeader({ name: 'Decoder', themeKey: 'th' });
    expect(h.bar.tagName).toBe('HEADER');
    expect(h.bar.classList.contains('topbar')).toBe(true);
    expect([...h.bar.children].map((c) => c.className)).toEqual(['site-brand', 'bar-nav', 'spacer', 'bar-controls', 'bar-switches']);
    expect(h.nav.tagName).toBe('NAV');
    expect(h.nav.id).toBe('');
    expect(h.nav.hasAttribute('aria-label')).toBe(false);
    expect(h.switches.id).toBe('theme-host');
    expect(h.brand.firstElementChild?.classList.contains('site-logo')).toBe(true);
    expect(h.brand.querySelector('.site-model-name')?.textContent).toBe('Decoder');
  });

  it('nameSvg replaces the text name; logo false drops the logo', () => {
    const svg = '<svg id="lettering" viewBox="0 0 10 8"><path d="M0 0"/></svg>';
    const a = createHeader({ name: 'X', nameSvg: svg, themeKey: 'th' });
    expect(a.brand.querySelector('.site-model-name')).toBeNull();
    expect(a.brand.querySelector('#lettering')).not.toBeNull();
    expect(a.brand.querySelector('.site-logo')).not.toBeNull();
    const b = createHeader({ name: 'X', logo: false, themeKey: 'th' });
    expect(b.brand.querySelector('.site-logo')).toBeNull();
    expect(b.brand.querySelector('.site-model-name')?.textContent).toBe('X');
  });

  it('nameSvg without a label is named by name; its own label is kept', () => {
    const a = createHeader({ name: 'Decoder', nameSvg: '<svg id="l" viewBox="0 0 10 8"><path d="M0 0"/></svg>', themeKey: 'th' });
    const s = a.brand.querySelector('#l')!;
    expect(s.getAttribute('role')).toBe('img');
    expect(s.getAttribute('aria-label')).toBe('Decoder');
    const b = createHeader({ name: 'Decoder', nameSvg: '<svg id="m" aria-label="Own"><path d="M0 0"/></svg>', themeKey: 'th' });
    expect(b.brand.querySelector('#m')!.getAttribute('aria-label')).toBe('Own');
    expect(b.brand.querySelector('#m')!.hasAttribute('role')).toBe(false);
    const c = createHeader({ name: 'Decoder', nameSvg: '<svg id="n" aria-labelledby="t"><title id="t">T</title></svg>', themeKey: 'th' });
    expect(c.brand.querySelector('#n')!.hasAttribute('aria-label')).toBe(false);
  });

  it('the switches: a language picker then the theme switch', () => {
    const h = createHeader({ name: 'X', themeKey: 'th' });
    expect([...h.switches.children].map((c) => c.className)).toEqual(['lang-picker', 'theme-switch']);
  });

  it('has no language picker for one language', () => {
    configureI18n({ langs: ['en'], lang: 'en', storageKey: 'web-lang' });
    const h = createHeader({ name: 'X', themeKey: 'th' });
    expect([...h.switches.children].map((c) => c.className)).toEqual(['theme-switch']);
  });

  it('passes beforeLangChange to the picker: false keeps the language', async () => {
    const before = vi.fn(() => false);
    const h = createHeader({ name: 'X', themeKey: 'th', beforeLangChange: before });
    const sel = h.switches.querySelector<HTMLSelectElement>('.lang-picker')!;
    sel.value = 'de';
    sel.dispatchEvent(new Event('change'));
    await new Promise<void>((r) => setTimeout(r, 0));
    expect(before).toHaveBeenCalledOnce();
    expect(sel.value).toBe('en');
    expect(localStorage.getItem('web-lang')).toBeNull();
  });

  it('works with site data blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const h = createHeader({ name: 'X', themeKey: 'th' });
    const dark = h.switches.querySelector<HTMLButtonElement>('button[data-theme="dark"]');
    expect(dark).toBeTruthy();
    dark!.click();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
