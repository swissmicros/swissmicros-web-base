// @vitest-environment happy-dom
// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The strings (src/i18n.ts): the language picked from the query, the stored choice, the browser; the app's strings,
// then registered library catalogues, then the base's; English filling a gap; the three catalogues in step.
import { afterEach, describe, expect, it } from 'vitest';
import de from '../i18n/de.json' with { type: 'json' };
import en from '../i18n/en.json' with { type: 'json' };
import fr from '../i18n/fr.json' with { type: 'json' };
import { applyI18n, BASE_STRINGS, configureI18n, registerCatalogues, currentLang, pickLang, setLang, t, translate, type Catalogues } from '../src/i18n.js';

const allowed = ['en', 'de', 'fr'];

afterEach(() => {
  localStorage.clear();
  configureI18n({ strings: {}, lang: undefined as unknown as string, storageKey: 'web-lang' });
});

describe('pickLang', () => {
  it('the query first, then the stored choice, then the browser, then English', () => {
    expect(pickLang({ query: 'fr', stored: 'de', nav: ['de-CH'], allowed })).toBe('fr');
    expect(pickLang({ query: null, stored: 'de', nav: ['fr'], allowed })).toBe('de');
    expect(pickLang({ query: null, stored: null, nav: ['it-IT', 'fr-CH'], allowed })).toBe('fr');
    expect(pickLang({ query: 'xx', stored: 'yy', nav: ['it'], allowed })).toBe('en');
  });
  it('only a language the model offers', () => {
    expect(pickLang({ query: 'de', stored: null, nav: [], allowed: ['en'] })).toBe('en');
    expect(pickLang({ query: null, stored: null, nav: [], allowed: ['de', 'fr'] })).toBe('de');
  });
});

describe('translate', () => {
  const cats: Catalogues[] = [{ en: { a: 'model A', b: 'Hi {name}' }, de: { a: 'Modell A' } }, { en: { a: 'shell A', c: 'shell C' }, de: { c: 'Shell C' } }];
  it('the model first, then the shell, then English, then the key', () => {
    expect(translate(cats, 'de', 'a')).toBe('Modell A');
    expect(translate(cats, 'de', 'c')).toBe('Shell C');
    expect(translate(cats, 'de', 'b', { name: 'x' })).toBe('Hi x');
    expect(translate(cats, 'de', 'nope')).toBe('nope');
  });
  it('leaves an unknown parameter as it is', () => {
    expect(translate(cats, 'en', 'b', {})).toBe('Hi {name}');
  });
});

describe('the page', () => {
  it('t uses the configured language and strings; <html lang> follows', () => {
    configureI18n({ lang: 'de', strings: { de: { 'theme.label': 'Farbe!' } } });
    expect(t('theme.label')).toBe('Farbe!');
    expect(t('lang.label')).toBe(de['lang.label']);
    configureI18n({ strings: {}, lang: undefined as unknown as string, storageKey: 'm-lang' });
    localStorage.setItem('m-lang', 'fr');
    expect(currentLang()).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
  });
  it('a registered catalogue comes after the app strings and before the base', () => {
    configureI18n({ strings: { en: { 'x.app': 'app' } }, lang: 'en' });
    registerCatalogues({ en: { 'x.app': 'lib', 'x.lib': 'lib', 'theme.label': 'lib theme' } });
    expect(t('x.app')).toBe('app');
    expect(t('x.lib')).toBe('lib');
    expect(t('theme.label')).toBe('lib theme');
    expect(t('lang.label')).toBe(BASE_STRINGS.en!['lang.label']);
  });
  it('registering the same catalogue twice adds it once', () => {
    const a: Catalogues = { en: { 'x.both': 'A', 'x.a': 'A' } };
    const b: Catalogues = { en: { 'x.both': 'B', 'x.b': 'B' } };
    configureI18n({ lang: 'en' });
    registerCatalogues(a);
    registerCatalogues(b);
    registerCatalogues(a);
    expect(t('x.both')).toBe('A');
    expect(t('x.a')).toBe('A');
    expect(t('x.b')).toBe('B');
  });
  it('applyI18n fills text and attributes', () => {
    configureI18n({ lang: 'en' });
    document.body.innerHTML = '<span data-i18n="footer.label"></span><button data-i18n-attr="aria-label:lang.label; title:lang.label"></button>';
    applyI18n(document.body);
    expect(document.querySelector('span')!.textContent).toBe(en['footer.label']);
    expect(document.querySelector('button')!.getAttribute('aria-label')).toBe(en['lang.label']);
    expect(document.querySelector('button')!.title).toBe(en['lang.label']);
  });
  it('setLang stores the choice and goes to the page without ?lang', () => {
    configureI18n({ storageKey: 'm-lang' });
    const went: string[] = [];
    setLang('de', (u) => went.push(u), 'https://x.org/dm42/?lang=fr&a=1#manual/02');
    expect(localStorage.getItem('m-lang')).toBe('de');
    expect(went).toEqual(['https://x.org/dm42/?a=1#manual/02']);
  });
});

describe('the catalogues', () => {
  it('have the same keys and the same parameters in every language', () => {
    const keys = Object.keys(en).sort();
    for (const [name, cat] of [['de', de], ['fr', fr]] as const) {
      expect(Object.keys(cat).sort(), name).toEqual(keys);
      for (const k of keys) {
        const params = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
        expect(params((cat as Record<string, string>)[k]!), `${name} ${k}`).toEqual(params((en as Record<string, string>)[k]!));
      }
    }
  });
  it('name no model', () => {
    for (const cat of [en, de, fr]) for (const [k, v] of Object.entries(cat)) expect(v, k).not.toMatch(/\b(DM\d+\w*|HP\s?\d+|R47|REA48)\b/);
  });
});
