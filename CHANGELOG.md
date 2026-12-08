# Changelog

## 0.2.0

New: `FooterOptions.holder`, a copyright holder shown before SwissMicros, for an app that SwissMicros publishes but
does not own: line 1 reads `© {year} {holder}, SwissMicros · {name} · {version}`. Nothing to change for an app that
doesn't use it.

## 0.1.1

Fixes from the review of 0.1.0. Consumers need not change anything.

- `src/tsconfig.json` sets `exactOptionalPropertyTypes`, and `src/` passes it: `createHeader` passes
  `beforeLangChange` to the picker only when given, and the i18n state's `lang` takes `undefined`. An app that
  compiles the base under that flag no longer fails. Nothing to change.
- `createHeader`: an SVG from `nameSvg` without its own `aria-label` or `aria-labelledby` gets `role="img"` and
  `aria-label` set to `name`, so the bar's lettering has an accessible name. Nothing to change (an app that labelled
  its lettering keeps its label).
- `resetCatalogues` and `catalogueCount` are marked `@internal`: for the base's tests, not for apps. Nothing to
  change; an app that called them should stop.
- `src/logo.ts` and `LICENSE`: the logo is outside the base's MIT licence, and a SwissMicros web app may show it
  (the wording said the shell's licence and a model app). Nothing to change.
- README and AGENTS: an app without nav links removes `header.nav`, one with links gives it an `aria-label`; one
  copy of the base per page (a model uses it through the shell only); `--bar-h` and `scroll-padding-top` for a bar
  that wraps. Nothing to change.

## 0.1.0

First release. The shared look of the SwissMicros web apps, taken out of swissmicros-calc-web 0.2.2.

Moved from the shell, with the same behaviour: the i18n code (`configureI18n`, `t`, `currentLang`, `setLang`,
`applyI18n`, `LANG_LABEL`), the focus helper, the theme switch and boot script, the language picker, the SwissMicros
logo, and the tokens, `.btn` and bar rules of the stylesheet (now `src/base.css`).

New:

- `createHeader`: the bar (logo, name or the app's `nameSvg`, nav, controls, language picker, theme switch).
- `createFooter`: two lines, the copyright with name and version, then swissmicros.com and the source link.
- `.bar-nav a`: link styles for the bar's nav (muted, the current one, `aria-current="page"` or `aria-selected`, underlined; focus ring).
- `.field`: inputs and textareas in the tokens.
- `registerCatalogues`: a library adds its strings to the lookup.
- `beforeChange` on the language picker (and `beforeLangChange` on the header): asked before a language change.
- `web-theme`: the theme event. The old `shell-theme` still fires.

A consumer must: call `configureI18n` first, link `base.css` before its own CSS, and listen for `web-theme`
(`shell-theme` keeps working for now).
