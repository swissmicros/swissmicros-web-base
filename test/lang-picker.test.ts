// @vitest-environment happy-dom
// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The language switch (src/lang-picker.ts): beforeChange can hold the change back, and one change runs at a time.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureI18n, resetCatalogues } from '../src/i18n.js';
import { mountLangPicker } from '../src/lang-picker.js';

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

function setup(beforeChange?: () => boolean | Promise<boolean>) {
  document.body.innerHTML = '<div id="slot"></div>';
  const navigate = vi.fn();
  const sel = mountLangPicker(document.getElementById('slot')!, { navigate, href: 'http://x.test/', beforeChange })!;
  return { sel, navigate };
}
const pick = (sel: HTMLSelectElement, v: string) => {
  sel.value = v;
  sel.dispatchEvent(new Event('change'));
};

beforeEach(() => configureI18n({ langs: ['en', 'de', 'fr'], lang: 'en', storageKey: 'web-lang' }));
afterEach(() => {
  resetCatalogues();
  localStorage.clear();
});

describe('mountLangPicker', () => {
  it('changes language when beforeChange allows it', async () => {
    const { sel, navigate } = setup(() => true);
    pick(sel, 'de');
    await tick();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('web-lang')).toBe('de');
  });

  it('changes language without beforeChange', async () => {
    const { sel, navigate } = setup();
    pick(sel, 'fr');
    await tick();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('web-lang')).toBe('fr');
  });

  it('stays when beforeChange returns false', async () => {
    const { sel, navigate } = setup(() => false);
    pick(sel, 'de');
    await tick();
    expect(navigate).not.toHaveBeenCalled();
    expect(sel.value).toBe('en');
    expect(localStorage.getItem('web-lang')).toBeNull();
  });

  it('stays when beforeChange resolves false or rejects', async () => {
    for (const bc of [() => Promise.resolve(false), () => Promise.reject(new Error('no'))]) {
      const { sel, navigate } = setup(bc);
      pick(sel, 'de');
      await tick();
      expect(navigate).not.toHaveBeenCalled();
      expect(sel.value).toBe('en');
      expect(localStorage.getItem('web-lang')).toBeNull();
    }
  });

  it('ignores a second change while beforeChange is pending', async () => {
    let release!: (ok: boolean) => void;
    const bc = vi.fn(() => new Promise<boolean>((r) => (release = r)));
    const { sel, navigate } = setup(bc);
    pick(sel, 'de');
    pick(sel, 'fr');
    expect(bc).toHaveBeenCalledTimes(1);
    release(true);
    await tick();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('web-lang')).toBe('de');
  });

  it('takes a new change after a refused one', async () => {
    let ok = false;
    const { sel, navigate } = setup(() => ok);
    pick(sel, 'de');
    await tick();
    ok = true;
    pick(sel, 'fr');
    await tick();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('web-lang')).toBe('fr');
  });

  it('no picker with one language', () => {
    configureI18n({ langs: ['en'] });
    document.body.innerHTML = '<div id="slot"></div>';
    const slot = document.getElementById('slot')!;
    expect(mountLangPicker(slot)).toBeNull();
    expect(slot.children.length).toBe(0);
  });
});
