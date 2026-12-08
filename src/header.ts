// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The bar of a SwissMicros web app: the logo and the app's name, its nav, its controls, then the language picker and
// the theme switch. Styled by base.css; the app fills nav and controls and places the bar.
import { mountLangPicker } from './lang-picker.js';
import { SWISSMICROS_LOGO } from './logo.js';
import { mountThemeSwitch } from './theme.js';

export interface HeaderOptions {
  /** The app's name: text in the brand unless nameSvg is given. */
  name: string;
  /** The app's lettering, inline SVG in currentColor. Without its own aria-label or aria-labelledby it gets
   *  role="img" and aria-label=name. */
  nameSvg?: string;
  /** Default SWISSMICROS_LOGO; false for none. */
  logo?: string | false;
  /** The theme's storage key. */
  themeKey: string;
  /** Asked before a language change; see PickerOptions.beforeChange. */
  beforeLangChange?: () => boolean | Promise<boolean>;
}

export interface Header {
  /** <header class="topbar">. */
  bar: HTMLElement;
  /** .site-brand: the logo, then the name. */
  brand: HTMLElement;
  /** <nav class="bar-nav">: the app's tabs or links; empty. The app sets its id and aria-label, or removes it when it has no links. */
  nav: HTMLElement;
  /** .bar-controls: the app's buttons; empty. */
  controls: HTMLElement;
  /** .bar-switches#theme-host: the language picker, then the theme switch. */
  switches: HTMLElement;
}

const el = <K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, cls: string): HTMLElementTagNameMap[K] => {
  const e = doc.createElement(tag);
  e.className = cls;
  return e;
};

/** Builds the bar, not inserted: the app places it. Call configureI18n first. */
export function createHeader(o: HeaderOptions, doc: Document = document): Header {
  const bar = el(doc, 'header', 'topbar');
  const brand = el(doc, 'div', 'site-brand');
  if (o.logo !== false) brand.insertAdjacentHTML('beforeend', o.logo ?? SWISSMICROS_LOGO);
  if (o.nameSvg) {
    brand.insertAdjacentHTML('beforeend', o.nameSvg);
    // The lettering is the bar's only name: without its own label it is named by o.name.
    const svg = brand.lastElementChild;
    if (svg && !svg.hasAttribute('aria-label') && !svg.hasAttribute('aria-labelledby')) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', o.name);
    }
  } else {
    const name = el(doc, 'span', 'site-model-name');
    name.textContent = o.name;
    brand.append(name);
  }
  const nav = el(doc, 'nav', 'bar-nav');
  const spacer = el(doc, 'span', 'spacer');
  const controls = el(doc, 'div', 'bar-controls');
  const switches = el(doc, 'div', 'bar-switches');
  switches.id = 'theme-host';
  bar.append(brand, nav, spacer, controls, switches);
  mountLangPicker(switches, o.beforeLangChange ? { beforeChange: o.beforeLangChange } : {});
  mountThemeSwitch(switches, o.themeKey);
  return { bar, brand, nav, controls, switches };
}
