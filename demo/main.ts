// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// A page on the base: the header, a little content in its tokens, the footer. Build: npm run demo:build.
import { applyI18n, configureI18n, currentLang, createFooter, createHeader, t } from '../src/index.js';
import { DEMO_STRINGS } from './strings.js';

configureI18n({ storageKey: 'demo-lang', strings: DEMO_STRINGS });
document.documentElement.lang = currentLang();

const header = createHeader({ name: 'Base demo', themeKey: 'demo-theme' });
for (const key of ['demo.home', 'demo.docs']) {
  const a = document.createElement('a');
  a.href = '#';
  a.dataset.i18n = key;
  if (key === 'demo.home') a.setAttribute('aria-current', 'page');
  header.nav.append(a);
}
const action = document.createElement('button');
action.className = 'btn';
action.dataset.i18n = 'demo.action';
header.controls.append(action);

const main = document.createElement('main');
main.innerHTML = `
  <h1 data-i18n="demo.title"></h1>
  <p data-i18n="demo.text"></p>
  <label for="demo-name" data-i18n="demo.name"></label>
  <input id="demo-name" class="field" type="text">
  <label for="demo-notes" data-i18n="demo.notes"></label>
  <textarea id="demo-notes" class="field" rows="4"></textarea>
  <div class="row"><button class="btn" data-i18n="demo.primary"></button><button class="btn small" data-i18n="demo.small"></button></div>`;

const footer = createFooter({ name: 'Base demo', version: 'v0.1.0', sourceHref: '#source', year: 2026 });
document.body.append(header.bar, main, footer);
document.title = t('demo.title');
applyI18n(document.body);
