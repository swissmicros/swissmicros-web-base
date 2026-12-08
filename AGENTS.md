# Working on swissmicros-web-base

For coding agents (and people) changing the base. Read `README.md` and `demo/` (a complete page) first.

## Ground rules

- **No app in the base.** No app or model names, no calculator or decoder logic in `src/`. What an app needs is
  an option or a slot (`nav`, `controls`) that it fills.
- **Source, not a package.** Apps compile `src/` with their own esbuild. No build step, no runtime dependency, no
  framework. Imports use `.js` specifiers; `src/tsconfig.json` is strict with `moduleResolution: Bundler`.
- **Licence.** MIT in every file (`SPDX-License-Identifier: MIT`, `Copyright © 2026 SwissMicros GmbH`), except
  `src/logo.ts` (`LicenseRef-SwissMicros-Trademark`; keep its header as is).
- **Strings** go in `i18n/en.json`, `de.json` and `fr.json` together (`test/i18n.test.ts` checks the keys). The
  demo's strings are in `demo/strings.ts`, not there.
- **Footer copy, exactly:** line 1 `© {year} SwissMicros · {name}` (`© {year} {holder}, SwissMicros · {name}` with
  `holder`), then ` · {version}` when given; line 2 a link `swissmicros.com`, then ` · ` and the `footer.source`
  link when `sourceHref` is given. No Shop link.
- **Theme:** light and dark only. The system's until the reader picks; then the pick is stored and kept. A
  calculator reader's stored theme and language under the app's own keys keep working.
- **Every interface change gets a `CHANGELOG.md` entry** saying what a consumer must change (or that it need not).
- **No push, no tag pushed, no GitHub repo created** without the owner's go-ahead.

## Commands and checks

Node ≥ 22.19. `npm install`, then before calling a change done:

```sh
npm run typecheck
npm test
npm run screens       # against test/browser/baseline
```

A deliberate visual change: `npm run screens:update`, then look at every changed baseline before committing.
Declarations in `src/base.css` for the shell's selectors came from swissmicros-calc-web unchanged; change one only
together with the shell's CHANGELOG.

## Releases and consumers

Releases are tags `v0.x.y`; `main` follows the latest release. Work happens on a branch.

| Repo | Where | Notes |
|---|---|---|
| swissmicros-calc-web (the shell) | `base/` (a submodule) | models get the base through the shell: clone with `--recursive` |
| dm41decoder, dm42decoder | to come | |

One copy of the base per page (its i18n state is module state): a model uses it only through the shell
(`web/shell/base`, by the shell's re-exports), never a second copy. An app with no nav links removes `header.nav`;
one that has links gives the nav an `aria-label`. A page whose bar wraps sets `--bar-h` (it drives
`scroll-padding-top`) from the bar's measured height, as the shell's `layout.ts` does.

An app pins a tag on its default branch. Update: `git -C base fetch --tags && git -C base checkout v0.x.y`, run the
app's checks, commit the pointer. Read the CHANGELOG entries in between first.
