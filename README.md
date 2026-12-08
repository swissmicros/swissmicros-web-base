# swissmicros-web-base

The shared look of the SwissMicros web apps: the header (logo, the app's name, nav, controls, language picker, theme
switch), the footer, the colour tokens, `.btn` and `.field`, and the i18n and theme code behind them. No framework,
no runtime dependency, no build step: TypeScript source and one stylesheet that an app compiles with its own esbuild.

## Who uses it

- [swissmicros-calc-web](https://github.com/swissmicros/swissmicros-calc-web), the calculator shell, at `base/`. The
  models get the base through the shell (clone with `--recursive`).
- [dm42decoder](https://github.com/swissmicros/dm42decoder), at `base/`.
- dm41decoder, to come.

## Using it

```ts
import { configureI18n, createHeader, createFooter, t } from './base/src/index.js';

configureI18n({ storageKey: 'my-lang', strings: MY_STRINGS });          // before anything calls t()
const header = createHeader({ name: 'My app', themeKey: 'my-theme' });  // the logo, the name, the switches
header.nav.append(/* the app's links: styled by base.css; aria-current="page" marks the current one */);
header.controls.append(/* the app's buttons */);
const footer = createFooter({ name: 'My app', version: 'v1.0.0', sourceHref: 'https://…' });
document.body.prepend(header.bar);
document.body.append(footer);
```

- Link `base.css` before the app's own CSS, so the app wins.
- Put the theme boot script in `<head>` (`themeBootScript('my-theme')` gives the line; `demo/index.html` has it
  inline): the reader's stored light or dark pick is applied before the first paint.
- A library with its own strings registers them: `registerCatalogues({ en: {…}, de: {…}, fr: {…} })`. The app's
  strings win, then the libraries', then the base's.
- The nav: an app with no links removes it (`header.nav.remove()`), or the page has an empty, unnamed nav landmark;
  an app that uses it gives it an `aria-label`.
- `--bar-h` (47px in `base.css`) is the bar's height and drives `scroll-padding-top`. A page whose bar can wrap sets
  `--bar-h` on `<html>` from the bar's measured height (the shell does, in its `layout.ts`).
- One copy of the base per page: the i18n state (language, strings, catalogues) lives in the module, so a second
  copy splits it. A calculator model uses the base only through the shell (`web/shell/base`, through the shell's
  re-exports), never a copy of its own.
- `resetCatalogues` and `catalogueCount` are `@internal`, for the base's tests; not for apps.
- `demo/main.ts` is a complete page, about 40 lines.

## Commands

Node ≥ 22.19.

```sh
npm install
npm test              # unit tests (vitest, happy-dom)
npm run typecheck     # the tools and tests, and src (src/tsconfig.json is the strict one apps compile against)
npm run screens       # the demo in headless Chrome at 4 viewports × light/dark × en/de, against test/browser/baseline
npm run screens:update   # a deliberate visual change: rewrite the baselines, then look at each
npm run demo:serve    # the demo at http://127.0.0.1:8091/
```

## Licence

MIT, except the SwissMicros logo (`src/logo.ts`), a trademark: see the header of that file. See `LICENSE`.
