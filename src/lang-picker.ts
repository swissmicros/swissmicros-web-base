// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// Ported from the calculator web shell (src/lang-picker.ts), with beforeChange added.
//
// The site language picker: a <select> of the languages the app offers (the app's langs), in the bar beside the
// theme switch. Choosing one stores it and reloads the page on the same route (setLang). Not shown when the app
// offers one language.
import { allowedLangs, currentLang, LANG_LABEL, setLang, t, type Lang } from './i18n.js';

export interface PickerOptions {
  /** The languages offered (default: the app's). */
  allowed?: readonly Lang[];
  /** Loads a URL (default: reload when it is the current one, else replace). */
  navigate?: (url: string) => void;
  /** The page's URL (default: location.href). */
  href?: string;
  /** Asked before a change (say, to warn of unsaved work); false, or a rejection, keeps the current language. */
  beforeChange?: () => boolean | Promise<boolean>;
}

/** Appends the picker to slot; returns it, or null when there is nothing to pick. */
export function mountLangPicker(slot: HTMLElement, o: PickerOptions = {}): HTMLSelectElement | null {
  const allowed = o.allowed ?? allowedLangs();
  if (allowed.length < 2) return null;
  const doc = slot.ownerDocument;
  const sel = doc.createElement('select');
  sel.className = 'lang-picker';
  sel.setAttribute('aria-label', t('lang.label'));
  for (const l of allowed) {
    const opt = doc.createElement('option');
    opt.value = l;
    opt.textContent = LANG_LABEL[l] ?? l;
    opt.lang = l;
    sel.append(opt);
  }
  sel.value = currentLang();
  let pending = false;
  sel.addEventListener('change', async () => {
    if (pending) { sel.value = currentLang(); return; } // one change at a time
    const to = sel.value;
    pending = true;
    let ok = true;
    try { ok = (await o.beforeChange?.()) !== false; } catch { ok = false; }
    pending = false;
    if (ok) setLang(to, o.navigate, o.href); else sel.value = currentLang();
  });
  slot.append(sel);
  return sel;
}
