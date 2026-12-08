// @vitest-environment happy-dom
// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The footer (src/footer.ts): the two lines, the optional parts, no shop link, the year.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureI18n, resetCatalogues, t } from '../src/i18n.js';
import { createFooter } from '../src/footer.js';

beforeEach(() => {
  configureI18n({ langs: ['en', 'de'], lang: 'en', storageKey: 'web-lang' });
});
afterEach(() => {
  vi.useRealTimers();
  resetCatalogues();
});

const links = (f: HTMLElement) =>
  [...f.querySelectorAll('a')].map((a) => ({ text: a.textContent, href: a.getAttribute('href') }));

describe('createFooter', () => {
  it('is a labelled footer, not inserted', () => {
    const f = createFooter({ name: 'X', year: 2026 });
    expect(f.tagName).toBe('FOOTER');
    expect(f.className).toBe('site-footer');
    expect(f.getAttribute('aria-label')).toBe(t('footer.label'));
    expect(f.parentNode).toBeNull();
  });
  it('line 1: © year SwissMicros · name · version', () => {
    const f = createFooter({ name: 'DM41 Encoder/Decoder', version: '2026-10-08', year: 2026 });
    expect(f.querySelector('p')!.textContent).toBe('© 2026 SwissMicros · DM41 Encoder/Decoder · 2026-10-08');
  });
  it('holder: © year holder, SwissMicros · name · version', () => {
    const f = createFooter({ name: 'App', version: '1.0', holder: 'A. Author', year: 2026 }, document);
    expect(f.querySelector('p')!.textContent).toBe('© 2026 A. Author, SwissMicros · App · 1.0');
  });
  it('no holder: line 1 is unchanged', () => {
    const f = createFooter({ name: 'App', version: '1.0', year: 2026 }, document);
    expect(f.querySelector('p')!.textContent).toBe('© 2026 SwissMicros · App · 1.0');
  });
  it('no version: no trailing separator', () => {
    const f = createFooter({ name: 'X', year: 2026 });
    expect(f.querySelector('p')!.textContent).toBe('© 2026 SwissMicros · X');
  });
  it('line 2: swissmicros.com, and Source & licence only with sourceHref', () => {
    const a = createFooter({ name: 'X', year: 2026 });
    expect(links(a)).toEqual([{ text: 'swissmicros.com', href: 'https://www.swissmicros.com/' }]);
    const b = createFooter({ name: 'X', year: 2026, sourceHref: 'https://example.org/src' });
    expect(links(b)).toEqual([
      { text: 'swissmicros.com', href: 'https://www.swissmicros.com/' },
      { text: t('footer.source'), href: 'https://example.org/src' },
    ]);
    expect(b.querySelectorAll('p')[1]!.textContent).toBe(`swissmicros.com · ${t('footer.source')}`);
    expect(b.querySelector('a[target]')).toBeNull();
  });
  it('no shop link', () => {
    const f = createFooter({ name: 'X', year: 2026, sourceHref: 'https://example.org/src' });
    expect(f.querySelector('a[href*="shop"]')).toBeNull();
  });
  it('the year defaults to now', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2031-03-01'));
    expect(createFooter({ name: 'X' }).querySelector('p')!.textContent).toContain('© 2031');
  });
});
