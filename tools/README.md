# tools

Development tools that are not part of the published package (`package.json` `files` does not list
this directory). Nothing in the library imports from here.

- `notation-viewer/`: a single-page HTML workbench for MetaNum+ values (storage, notations, FGH /
  Hardy / SGH readings, a calculator, an SGH engine card). Build with
  `node tools/notation-viewer/build.mjs`; the output in `notation-viewer/dist/` is git-ignored. See
  its README.
- `letter-notation/`: compares MetaNum's letter display with ExpantaNum's `format-expantanum.js` on the
  same values (`node tools/letter-notation/compare.js`). Both libraries are vendored.
- `score-demo/index.html`: the score bands of `createBandScorer`, with a slider, the number in each
  notation, its FGH, Hardy and SGH readings, a number-to-score box, playing and stepping with a gliding score, and random scores. Open it in a browser; it
  loads `dist/metanum-plus.min.js`.
- `merge-candidates/`: features from old branches ported to the current API as temporary
  `*.tmp.js` files, each with a Node test, waiting to be merged into a library module or dropped.
  The README there lists each candidate, what it overlaps with, and where it should go. The viewer
  loads them from here.

Tests here are run by hand (`node tools/<dir>/test-*.cjs`); `npm test` does not include them.
