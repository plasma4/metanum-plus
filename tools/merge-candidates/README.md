# Merge candidates

Features from two old branches (`tools/notation-viewer`, `feat/letter-notation`) that MetaNum+ does
not have yet, ported to the current API and kept here until they are merged into a library module or
dropped. Each `*.tmp.js` is a factory that takes the MetaNum+ class (`require('../../index.js')`) and
returns MetaNum+ values. The notation viewer (`../notation-viewer`) loads them from here.

```bash
node tools/merge-candidates/test-sgh.cjs                   # 1,453 checks
node tools/merge-candidates/test-sgh-high.cjs              # 1,739 checks
node tools/merge-candidates/test-sgh-plus.cjs              # 50 checks
node tools/merge-candidates/test-letter-string-parse.cjs   # 36 checks
```

## Candidates

- **SGH engine with several-argument Veblen** (`sgh.tmp.js` on top of `sgh-engine.tmp.js`,
  `sgh-veblen.tmp.js`, `sgh-inverse.tmp.js`; details and derivations in `SGH.md`, values in
  `SGH-TABLE.md`). Adds the slow-growing hierarchy g_α(b) at any base b ≥ 2 for Cantor normal form
  plus Veblen φ with any number of arguments and ordinal positions (`phi(1@w)`), up to the large
  Veblen ordinal, and the inverse (largest α with g_α(b) ≤ x) for every value up to MetaNum's
  ceiling. Overlaps with `metanum-ordinals.js`: its `formatHierarchy(x, { hierarchy: 'sgh' })` only
  relabels the top operator's level (10↑↑5.5 gives `g_{3}(6)`; the engine reads ε-level values exactly,
  for example 10↑↑10 = g_{ε₀}(10)), and `hereditaryOrdinal` covers integers below ε₀ only. Should
  live in a new module (`metanum-sgh.js`) attached by `index.js`, or inside `metanum-ordinals.js`
  as `MetaNum.sgh(ord, b)` / `MetaNum.sghRead(x, b)`. Accuracy: below Γ₀ every stored digit is read
  and two independent implementations agree (`sgh-literal.tmp.js` is the test oracle, not for
  merging); Γ₀ to level ω^19 the top row's level and count are exact; above that MetaNum stores a
  marker and `g` returns it flagged `marker: true` (a lower bound), and the inverse names the level
  (kind `level`). Limits: the engine works on the core array representation, so the front end converts
  with `toCore()` / `MetaNum.fromCore()` (it uses `MetaNum.Core`); about 1,600 lines without the oracle; the layer
  names depend on what MetaNum's operators above ω^ω return (see SGH.md).
- **Hardy reading at a fixed argument**: merged on 2026-12-30 as `metanum-hardy.js` (`MetaNum.readHardy`, and the
  notations `hh` and `fgh`).
- **Reader for format()'s letter strings** (`letter-string-parse.tmp.js`). Adds `parseLetterString`,
  which reads the forms `format()` prints and that `MetaNum.fromString` and `MetaNum.parseNotation`
  return 0 for: prefix stacks (`AaAa1.000N10`, `Bcc1.000Bcc9`), the ε layer suffix
  (`2.000Aaaa10ε96`), and `F4.202F5`-style cores; it refuses words instead of returning a number.
  On a 22-value ladder `format(read(format(x))) === format(x)` holds for 20 (parseNotation: 15).
  Overlaps with `metanum-format.js` `parseNotation` and `MetaNum.Parse.readLetters`, which already
  handle `3.162F5`, `F^3 2` and `EEF2.5`; it should become a fallback inside `parseNotation`.
  Limits: a mantissa on an ordinal-level core (`3.101Ab64`) is read as "height + 1", which is not
  format()'s rule there, so only the level structure comes back. Under the filing policy in
  AGENTS.md this is a format-text parser change: MetaNum+ only, and if it goes upstream the user
  files it by hand.

## Not ported: already covered or superseded

- **`letter-notation.js`** (`feat/letter-notation`: E…Z with real arguments, `toLetter`,
  `fromLetter`, `decompose`). Superseded. `MetaNum.fromString` / `parseNotation` now read `F5.5`
  (= 10↑↑5.5), `3.162F5`, `EEF2.5` and `F^3 2` correctly, and `metanum-notation.js` with
  `{ codec: 'letters', table: 'metanum' }` formats and parses E…Z with real arguments and a
  mantissa form, with a round-trip `check()`. The branch had no HTML part.
- **PsiCubed2 letters E…N with real arguments and their inverses** (viewer `PC`, `PCinv`).
  Superseded by `metanum-notation.js` (`psiLetterValue`, `psiCoordinate`, `table: 'psicubed'`,
  checked against 42 published vectors). The viewer now takes forward values and the canonical form
  from it and keeps its per-letter inverses only for the "every letter's argument" panel.
- **Corrected elementary functions** (viewer `fixed.*`: log10, ln, pow, sqrt, exp, fact, slog on tall
  towers). The library now returns the right values for every case they covered (log10(10↑↑1e54),
  fact(F10) = F11, fact(1e100), slog(10.01) ≈ 1); removed from the viewer.
- **Game display** (viewer `gameDisplay`: suffixes, e-chains, 10↑↑h / F-prefix / mantissa styles,
  BEAF arrays for ordinal levels). Mostly covered by `metanum-notation.js` bands (suffix,
  scientific, arrow, letters). The one part it lacks is a continuous-height BEAF display for ordinal
  levels below ω^ω (`10{ω+1}9.5` as `{10, 9.5000, 1, 2}`); that would be a new codec with a parser,
  a design question for the notation builder rather than a port, so it stays in the viewer.
- **Viewer-only helpers**: the expression parser, the array decoder, `peel` / `strip`, the dominant
  level solver, the ExpantaNum/OmegaNum/break_eternity emulations, landmarks. They serve the page and
  stay in `../notation-viewer/src/core.js`.
