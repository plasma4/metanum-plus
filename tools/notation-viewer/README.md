# Notation viewer

A single-page workbench for MetaNum+ values: how a value is stored, how the common notations write it,
and what ordinal it is in the fast-growing, Hardy and slow-growing hierarchies. It also has a
calculator (grow, reduce, hierarchy operations), an SGH engine card (ordinal → g_α(b) and back), and a
ladder of landmark values.

```bash
node tools/notation-viewer/build.mjs      # → tools/notation-viewer/dist/notation-viewer.html
open tools/notation-viewer/dist/notation-viewer.html
```

The build bundles `src/main.js` with esbuild (the repository's devDependency) and inlines it and
`src/style.css` into `src/index.html`. The result is one self-contained HTML file (about 770 KB) that
needs no server. `dist/` is git-ignored. Rebuild after changing the library or anything here.
`#expr=…` in the URL sets the starting value (`notation-viewer.html#expr=10^^^12`).

What it loads:

- MetaNum+ through `index.js` (the package entry point), plus `format-metanum.js` (letter format) and
  `metanum-notation.js` (notation builder prototype: PsiCubed2 letters, arrows, Hyper-E rows). It
  does not import any other root module directly.
- From `../merge-candidates/`: `sgh.tmp.js` (SGH engine), `hardy-read.tmp.js` (Hardy reading,
  hereditary base b) and `letter-string-parse.tmp.js` (reads format()'s prefix forms). When one of
  these moves into the library, switch `src/main.js` and `test-core.cjs` to the library call.

Files:

- `src/core.js`: parsing, notations, hierarchy readings (no DOM). `makeCore(MetaNum, Letter, deps)`.
- `src/app.js`: the page.
- `src/notes.js`: the notes shown at the bottom.
- `src/main.js`: the bundle entry; wires the above together.

The current value is shown first; the landmark ladder at the bottom is filled in one landmark at a time
while the page is idle (about 10 s in headless Chromium).

## Tests

```bash
node tools/notation-viewer/test-core.cjs      # core functions, in Node (no build needed)
node tools/notation-viewer/build.mjs && node tools/notation-viewer/test-ui.mjs        # the bundle against a stub DOM (~35 s)
node tools/notation-viewer/test-browser.mjs [shot.png]  # headless Chromium: every calculator button (~3.5 min)
```

`test-browser.mjs` drives Chromium over the DevTools protocol with Node's built-in `WebSocket`
(Node 22+); it needs no npm packages. `CHROME=/path/to/chrome` overrides the browser path.
