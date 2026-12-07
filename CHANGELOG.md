# Changelog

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
