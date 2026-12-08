// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// Ported from dm48-firmware web/src/i18n.ts (87e62b14), via swissmicros-calc-web.
/**
 * The page's language and its UI text. One language for the whole page, picked at load: ?lang= (then stored), the
 * stored choice, the first browser language the app offers, else English. UI text comes through t(): the app's
 * strings first (configureI18n), then the catalogues libraries registered (registerCatalogues, in order), then the
 * base's own (i18n/<lang>.json), English filling any gap, else the key itself. Changing the language reloads the page
 * (setLang), so nothing has to re-render.
 */
import en from '../i18n/en.json' with { type: 'json' };
import de from '../i18n/de.json' with { type: 'json' };
import fr from '../i18n/fr.json' with { type: 'json' };

export type Lang = string;
export type Catalogue = Record<string, string>;
export type Catalogues = Record<Lang, Catalogue>;

/** The base's own strings, in the languages it ships. */
export const BASE_STRINGS: Catalogues = { en, de, fr };
export const LANG_LABEL: Record<string, string> = { en: 'English', de: 'Deutsch', fr: 'Français' };

interface I18nState { langs: readonly Lang[]; strings: Catalogues; extra: Catalogues[]; storageKey: string; lang?: Lang | undefined }
const state: I18nState = { langs: ['en', 'de', 'fr'], strings: {}, extra: [], storageKey: 'web-lang' };

/** Sets the languages the app offers, its strings and where the choice is kept; the next t() picks the language. */
export function configureI18n(o: { langs?: readonly Lang[]; strings?: Catalogues; storageKey?: string; lang?: Lang }): void {
  if (o.langs?.length) state.langs = o.langs;
  if (o.strings) state.strings = o.strings;
  if (o.storageKey) state.storageKey = o.storageKey;
  state.lang = o.lang;
}

/** Adds a library's catalogues to the lookup, after the app's strings and before the base's; the same object twice counts once. */
export function registerCatalogues(cats: Catalogues): void {
  if (!state.extra.includes(cats)) state.extra.push(cats);
}

/** @internal For tests only, not for apps: forgets every registered catalogue. */
export function resetCatalogues(): void { state.extra = []; }

/** @internal For tests only, not for apps: how many catalogues are registered. */
export const catalogueCount = (): number => state.extra.length;

/** The languages this page offers. */
export const allowedLangs = (): readonly Lang[] => state.langs;

/** The language a page shows, from the query, the stored choice and the browser languages, in that order. */
export function pickLang(o: { query: string | null; stored: string | null; nav: readonly string[]; allowed: readonly Lang[] }): Lang {
  const ok = (v: string | null | undefined): v is Lang => !!v && o.allowed.includes(v);
  if (ok(o.query)) return o.query;
  if (ok(o.stored)) return o.stored;
  for (const n of o.nav) {
    const primary = n.toLowerCase().split('-')[0];
    if (ok(primary)) return primary;
  }
  return o.allowed.includes('en') ? 'en' : (o.allowed[0] ?? 'en');
}

const readStored = (): string | null => { try { return localStorage.getItem(state.storageKey); } catch { return null; } };
const store = (l: Lang): void => { try { localStorage.setItem(state.storageKey, l); } catch { /* not remembered */ } };

/** The page's language (also set as <html lang>; a valid ?lang= is stored). */
export function currentLang(): Lang {
  if (state.lang) return state.lang;
  let query: string | null = null, view: string | null = null;
  try {
    const q = new URL(location.href).searchParams;
    query = q.get('lang');
    view = q.get('view');   // a one-page look in another language: shown, never stored
  } catch { /* no location */ }
  const nav = typeof navigator !== 'undefined' ? (navigator.languages ?? [navigator.language]) : [];
  const l = pickLang({ query: view ?? query, stored: readStored(), nav, allowed: state.langs });
  if (!view && query === l && state.langs.length > 1) store(l);
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  state.lang = l;
  return l;
}

/** Stores l and reloads the page on the same route (the hash is kept; a ?lang= in the URL is dropped). */
export function setLang(l: Lang, navigate?: (url: string) => void, href: string = location.href): void {
  store(l);
  const u = new URL(href);
  u.searchParams.delete('lang');
  u.searchParams.delete('view');
  (navigate ?? ((url: string) => { if (url === location.href) location.reload(); else location.replace(url); }))(u.href);
}

/** key in the first catalogue that has it, for lang then for English, else the key; {name} replaced from params. */
export function translate(cats: readonly Catalogues[], lang: Lang, key: string, params?: Record<string, string | number>): string {
  let s: string | undefined;
  for (const l of [lang, 'en']) {
    for (const c of cats) if ((s = c[l]?.[key]) !== undefined) break;
    if (s !== undefined) break;
  }
  s ??= key;
  return params ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m)) : s;
}

/** The UI text for key in the page's language. */
export function t(key: string, params?: Record<string, string | number>): string {
  return translate([state.strings, ...state.extra, BASE_STRINGS], currentLang(), key, params);
}

/** Fills [data-i18n] elements' text and the attributes listed in [data-i18n-attr] ("attr:key;attr:key") under root. */
export function applyI18n(root: ParentNode): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n]')) el.textContent = t(el.dataset.i18n!);
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
    for (const pair of el.dataset.i18nAttr!.split(';')) {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    }
  }
}
