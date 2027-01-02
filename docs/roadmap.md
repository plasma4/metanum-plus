# MetaNum+ roadmap and open findings

Status as of 2026-12-31. The bug scan of that day is in [bug-scan-2026-12-26.md](bug-scan-2026-12-26.md);
its open entries are not repeated here. Agent-facing working notes for this checkout live in `AGENTS.md` (local, not
committed). This page lists what is known and not yet done.

## Upstream (dlsdl/metanum) state

- #51–#71, #74, #75 and #76 merged. `upstream/main` is 6dc89d3, merged into MetaNum+ on 2026-12-15.
  The 2026-12-15 batch, each merged after a local run on Node 22, 24 and 26 (CI passed on all):
  - #67 `fix/format-in-node`: `x.format()` threw under Node without a global `MetaNum` (G10.58).
  - #68 `fix/root-subunit-eform`: `sqrt(1e-20)` was `1e10`, and other `root()` cases (G10.54).
  - #69 `fix/pow10-subnormal`: `TEN.pow(-320)` was `10^-320.000004834948` (G10.53).
  - #70 `fix/pentate-log-fraction`: `pent_log()` between whole heights and above 100 (G10.55).
  - #71 `fix/beaf-huge-level`: `BEAF(10,10,c)` with a level past 2^53 (G10.56).
  - #75 `fix/zero-over-huge`: `0 / F5` was `1E-1` (G10.59).
  - #74 `fix/hypere-prefix-forms`: `fromHyperE("EE100")` was a googol, `"E400"` Infinity, `toHyperE()`
    of `1e-320` overflowed the stack (G10.51). It also fixed a regression on `upstream/main` since npm
    2.2.1: `toHyperE()` of `1e-100` and of `1 / 10^^5` overflowed the stack (now `E-100`, `E1#5⁻¹`).
  - #76 `fix/tobeaf-infinity`: `toBeaf()` of Infinity was `"{NaN}"`, now `Infinity` (G10.60).

- #72 and #73 merged on 2026-12-16 with a syntax error in `test_mixed.js`; #77 repaired it on 2026-12-18.
- npm has `metanum` 2.2.2 (2026-12-30), which is d68d1a6 plus the version number.

### Merged 2026-12-26: #79–#85

`upstream/main` is d68d1a6, merged into MetaNum+ the same day. #79 `slog` below 1 (G10.61), #80 NaN and
Infinity through JSON (G10.64), #81 `fromBigInt` (G10.65), #82 `afford*Series` (G10.63), #83 `lambertw`
(G10.66), #84 `eq_tolerance` (G10.67), #85 `iteratedlog` (G10.62). A `null` from an old base-MetaNum save
reads as 0 in MetaNum+ too now (it was NaN). `perf/fromstring-json-guard` is ready but not filed.

New test blocks go in different places in `test_mixed.js`, so that open PRs do not conflict. Do not set
`merge=union` for that file: two added blocks share their closing lines, and a union merge drops one of
them, leaving a file that does not parse.

### Merged 2026-12-30: #86–#101

`upstream/main` is a5050d1, merged into MetaNum+ the same day; npm still has 2.2.2, without these. Reviewed by
two agents (Opus 5.6 and Gemini Neon). The final `plainArrow` in #97 was rewritten after the last review: it was
checked by the tests and against ExpantaNum (no pair ordered the other way round), not by a second reader.

| PR | Branch | What | Tests |
|---|---|---|---|
| #86 | `fix/format-small-mantissa` | `2e-20` was `5.000E-19` | G10.68 |
| #87 | `fix/format-huge-arrow-level` | `10{10^10}10` took 10 s to format | G10.69 |
| #88 | `fix/format-level20-heights` | `10{20}10^16` was `X1.204E2` | G10.70 |
| #89 | `fix/format-letter-rule` | αΓβ always means Γ(β + log α) (finding 7) | G10.71 |
| #90 | `fix/format-small-flag` | `format(x, p, true)` ignored the flag | G8.12 |
| #96 | `fix/format-mantissa-carry` | `9.99996e11` was `10.000E11`; stacked on #90 | G10.72 |
| #91 | `fix/pow-edge-cases` | `10^Infinity`, `0^-1` | G10.74 |
| #92 | `fix/mod-edge-cases` | large dividends, divisors below 1 | G10.75 |
| #93 | `fix/from-subunit` | `fromString("1e-20")` compared above 1e-19 | G10.80 |
| #94 | `perf/fromstring-json-guard` | faster `fromString` | |
| #95 | `test/quiet` | `node test_mixed.js --quiet` | |
| #97 | `fix/arrow-level20` | arrow levels from 20 up (scan: W4, W5, W11, O2) | G10.73 |
| #98 | `fix/choose-edge-cases` | `choose(1e15, 1)` was 1 (E5, E6) | G10.76 |
| #99 | `fix/tetr-edge-cases` | payloads and huge heights for bases up to e^(1/e) (W1, W9) | G10.77 |
| #100 | `fix/parse-valid-text` | `1e+400`, `1e1e10`, `10^10`, 309+ digits (T2, T3) | G10.78 |
| #101 | `fix/parse-invalid-nan` | text that is not a number is NaN; stacked on the one above | G10.79 |

Issue #102 asks for required CI on `main` and offers `toExactString()`.

Fixed in MetaNum+ after that, on the same day, and carried upstream (next section): E10, E13–E17, E19, T4, T6–T8, T12, W2, W3,
W8, W10, W12–W14, O1, O3–O10, O12, K01, K02, `(e^7)1234`, letters above Z in `format()`, letters read in the order
they are written (`FG10` is F(G10); it was read as G(F10)), and names over 10 letters.

Left open on purpose: `format(x, precision)` ignoring its precision (T9; the user put it on hold), `ee-5` (#78), and
the rounded digits of core `toString()` (#102; since 2026-12-31 it writes every row). Bases between 2 and 2.2 still have a few order errors at ordinal levels.

### Second batch of 2026-12-30: #103–#108 (all merged)

#103 letters in written order (`FG10`), `25F3`, `(e^N)x`; #104 exact roots and logs, gamma, ssqrt; #105 inverses past
1e16, `arrow(Infinity)`; #106 `toString` digits, `toFixed`, serializeMode 1; #107 letters above Z in `format()`
(G10.81–G10.85). `format-metanum.js` is the same file in both repositories again.
#108 ordinal levels: merged on the user's decision. Fractional ordinal levels start at x{γ}y for f = 0, `Ab5` is evaluated
(so `Aaa10` = `!Aa2`), and plain numbers up to 2^53 have one stored form (G10.86).

### ε, rounding and notation borders, 2026-12-30 (MetaNum+ only so far)

Done here, not proposed upstream: `αεβ` and `εx` as the README defines them ([notation-semantics.md](notation-semantics.md)), three rounding
modes, `significantDigits`, `layerStyle: "epsilon"`, counts in scientific form from 10^9 after every letter, texts that round up
to a border read as the border does, and `9.99996F999999999` (was `9.989F999,999,999`), and `gradualDecimals` (on by
default: `1.568E9,999`, `1.57E10,000`, `1.6E100,000`; upstream goes from `1.500E999` to `1E1,000`). Tests: `test_rounding.js`.

Open:

- `%Aa1.9` compares above `%Aa2`: a symbol with a fraction is the letter token (`!Aa2.5` = `Aaa2.5`, decision 1B). `1.9ε5` does not have this.
- **Fixed in MetaNum+ 2026-12-30, upstream issue dlsdl/metanum#117, no PR yet:** `epsilonate(y)` ended its tower in 3 for every y ≥ 3. By the README's rule x{ε₀}y = x{ω^…^ω^y}y with y-1 ω's:
  `4ε3`, `6ε5` and `1.000ε10` for y = 4, 6, 10, where it stored `3ε3`, `3ε5`, `3ε9`. The inverse reads the new form; `hardy()` keeps its own marker and its values.
  Numbers saved before keep their old value, and `inv_epsilonate` does not take those for whole heights any more.
- `iteraperiate(5.5)` equals `iteraperiate(5)`; `epsilonate(5.5)` keeps the fraction in the first entry only (#40).
- Borders that are a matter of taste: `x.format()` writes F5 as `EEE1.000E10` and
  `createFormatter()` as `1.000F5`; `5` but `5.000` for 5.0001 in `createFormatter()`; `1.000e-999999999` to `1 / e1.000B`.
- **Fixed here, not upstream:** `hardy(n)` cut H_{ω^n}(n) for n > 21 at arrow level 19 (`hardy(1e10+47)` was `X273`, now `Aa271`)
  and then jumped to `Aa1.351E16`. Six assertions in `test_mixed.js` pinned the cut and were changed on the user's decision of
  2026-12-30, so the file differs from upstream's there.
- A fractional `b` in BEAF text follows the letters' rule, `MetaNum.BEAF()` its own interpolation: they differ for four and more entries.
- Core `fromString("Ab3.5")` uses the hyperoperation's own interpolation, not Γ(β + log α); `parseNotation()` uses the letters' rule, as `format()` does.
- **Fixed here, upstream in #113 (merged):** with 0 decimals (or 1 significant digit) the letter engine wrote `Aa3.F6` and `Aa1GG2G9`, which are not
  numbers (`ensureBinaryForm`); now `Aa3F6` and `AaGG2G9`.
- **Fixed here, upstream in #114 (merged):** the reader took a letter behind a symbol wrongly: every one in base MetaNum, and those with a
  count of 10 or more here (`!1.881K4,674` read as score 80, not 76.251, on the scale without the band to ω·2). The text was right. `!I5` now reads as `!1.000I5` here only.
- **Fixed here, upstream in #115 (merged):** 10{ω^5 + ...}10 with one row of digits was printed with the first digit alone (`!1.000K10`).
- **Fixed here, not upstream:** `1/EeEe1.366Eb3` was `E-eEe1.366Eb3`: the E of a name was taken for a power of ten.
- **Fixed here:** `toString()` gave JSON for a third of the values between scores 40 and 50, because the short text (`1Aa58`) does not read
  back; it now writes all rows (`1Aa58 5Aa57 ... 10`). JSON is left for levels past 11 ω's, about score 100 up.
- **Upstream in #116 (merged):** base `toString()` (here `toRoundedString()`) wrote that short text too; it now writes `1Aa58 10`, which reads back.
  Since 2026-12-31 it writes every row (`1Aa57 8Aa56 ... 9Aa39 10` for 10{58}3): the top row alone read back too small, and as less than 10{58}2.5.
- **Added:** the notations `hh` and `fgh` (`metanum-hardy.js`). The fraction in `H_{ω+2.219}(10)` is `hardy()`'s own way of filling the gap between whole
  ordinals; `hierarchyFraction: false` leaves it out. SGH readings are whole ordinals and became `notation: "sgh"` on 2026-12-31 (`metanum-sgh.js`, `sgh/`);
  since 2026-12-30 every reading also has its ψ (Buchholz) text, `near(x)` is one ψ with a fraction, `g()` takes ψ(…), and all of it has an ASCII spelling.
- **Open, minor:** `hardy()` rounds the argument of f_3 and above down when it counts repetitions, so it jumps by a whole level: F384 and F384.2
  have the same `hh`/`fgh` reading (`f_{3}(383)`). It never goes down. A fractional repetition count in `hardy()` would close the gap.
- **`1.000Ab9` stands still for a tenth of a score:** why, and the ways out (also for `1.000ε2`, without the symbols), in [ab-plateau.md](ab-plateau.md).
  `nested: true` is built (2026-12-31, `test_nested.js`), off by default.
- **Speed, 2026-12-30:** one update of the score page (8 formats, 6 `hh`/`fgh`, SGH) went from 14 ms (up to 726) to 2 ms (up to 17). What did it:
  `_hyperArgument` in `metanum.js` reads the x of `10{k}x = v` off the counts, where the letter formatter searched for it (60 `arrow()` calls);
  `hardy()` no longer writes out the zeros of 1e800000; `readHardy()` finds the terms from the top, not all of y; SGH keeps its steps.
  The core and `format-metanum.js` parts give the same values and texts and could go upstream as a speed PR.
- MetaNum+ style, decided 2026-12-30: `e` in exponents, `1/X`, fewer decimals for longer plain numbers and in front of ε. The engine
  options `gradualPlain`, `gradualEpsilon` and `gradualLetters` (F and later, towers, arguments) are off in the shared file and switched on by `metanum-format.js`.
- **Default since 2026-12-30 (the user's decision):** `layers: "braces"`: BEAF with braces or as an array from ω+1 to ω², `10{ω^β·α}10` to ω^ω, then ε; also for
  `x.format()`, by a function in `layerStyle`. With `oneLevel` (on for braces, BEAF and ordinals) only the highest level is written. Since
  the same day letters too, and then **two levels** (the user's decision, `nesting: 2`): with one, `H7.033e15` is followed by `1.121I2`, because the letter changes at the largest
  stored count (2^53) and not at a round number. `oneLevel: true` and `false` stay as short forms of `nesting` 1 and Infinity.
  Arrays (from ω·4) have one level by default as well (the user's decision, 2026-12-30): `{10, 2.274, 3, 5}`, not `{10, {10, 7.610, 1, 5}, 2, 5}`.
- Fixed with it: levels ω·c with c past 10 (`10{ω·500}10`) had a position, and so a score, far above 10{ω^2+1}3 (82.1 and not 80.0002).
  Upstream in #118 (merged 2026-12-30), with the letters past the limit (`10{ω^3·500}10` was `!1.000H501`, now `!1.002H10`).
- **Open, how it reads** (all correct; found by going through the scores, 2026-12-30): `1K3,266,612` and `2Aa100,461,579` (one digit in front that says
  nothing, scores 36.21 and 47.78); `e1.319B` to `e8.546Qa` between `2e898,768,112` and `ee16.773` (a suffix in an exponent, 11.20 to 11.35);
  `10{{6}}10{{2}}3.269` (two levels, 60 to 72); `10{ω·500}10` is `{10, 2, 1, 501}`, where `{10, 10, 10, 500}` is the same number and clearer.
- **Fixed 2026-12-31** (`test_mixed.js` G10.109 to G10.112, `test_styles.js` 12, `test_bugscan.js`):
  - Core: `AaAa50` and `Aa^2 50` are equal; 10{ω+k}y with k past 100 and a huge y was 10{ω·2}y; `tetr` at heights -2 to 0; `layeradd` and `iteratedlog` with a negative count;
    `fact` and `gamma` of negative numbers, NaN at the poles; `slog` of a number the base never reaches is NaN; `1/1` printed `1E-0`; `toNumber()` of 1e-310.
  - Text: styles with one level (`ordinal`, `beaf`, `omega`, `nesting: 1`) went backwards just past a new level at any precision. They now show more decimals or
    what the level is applied to, `10{ω×2}6.932F8`. ε2 is in order at every precision.
  - `formatHierarchy()`: 10{ω+1}10 is `f_{ω+1}(10)` (was `f_{ω·8}(10)`), and `H_{ω^(ω+1)}(10)`.
- **Open, small:** without decimals (`precision: 0`) `names` and `symbols` go back by up to 0.1 of a score in three places (`AaAaAa1e9`, then `1Ab4`); `notation: "beaf"` by 0.005 where the text
  would need an array in an array.
- **Review of 2027-01-02** (`3c186cd..7347637`, by Gemini Neon and GPT Astra; fixed with tests in `test_styles.js` 13, `test_hardy.js`, `test_words.js`, G10.109, G10.110).
  In shared files, upstream as dlsdl/metanum #138 (`tetr`, `slog`), #139 (`gamma`) and #140 (`format()`), open since 2027-01-02: `tetr` of bases below 1 on a payload of 0 or less, height -1 on a payload of 0 or less, `gamma` of -1e-310, `slog` near e^(1/e) (all since #133 and #134), and the
  stack overflow of `format()` on `10{{20000}}1e20` (`letterArgument`).
  The second round changed a text of the default format: an argument that is an ω-level itself, just past 10{ω×d+c}10 from d = 4 on, is a name,
  `{10, 1.000Bb4, 1, 6}`. It was `{10, 2.000, 2, 6}`, less than the `{10, 1.000Ab5, 1, 6}` before it.
- **Open, minor:** `tetr` and `slog` with a base within about 1e-12 of e^(1/e) (or at e^(-e)) stop after 10^7 steps: a finite height past that gives the value reached by then, and `slog` gives NaN. It would take an approximation of the slow passage.
- **Open, minor:** `sgh.forBase(b).read(x)` for bases from about 1,500 up overflows the stack for a value past ε_0: its text nests b deep. Base 10 (all the formatter uses) is not affected.
- **Open, minor:** `notation: "psicubed"` with `nesting: 1` goes back by a rounding step where a plain count passes 10^9 (`1L999,999,999`, then `2.019M2`).
- **Open, minor:** `layers: "ordinal"` writes 10{ω+10^9}9 as `10{ω×2}1,000,000,000`, which reads above 10{ω+10^9}10. Only from levels of 10^9 on.
- **Fixed 2026-12-31 (the user's decision), not upstream yet:** `!Aa20` to `!Aa9999999999` were stored as a marker that means 10{ω^ω+1}, above `!Aa1e10`, and `!Aa19.5` as a small number.
  They are ! of `Aa20` written out now, as from `!Aa1e6` on, and rise throughout (`test_mixed.js`), and so does their text (`!Aa19` was `1.279ε2`, `!Aa20` `1.000ε2`; `test_styles.js`). Values saved as JSON before keep the old rows. Left: fractions below 19, `!Aa1.3` under `!Aa1` (decision 1B).
- How exact the scores are, and what "promotion boundary" and "decimal step" mean: [scorer.md](scorer.md).
- For a few hours before that the default was `layers: "omega"`, also for `x.format()`: one letter `αωβ` = `10{ω^β·α}10` in place of stacked
  names and symbols up to ω^ω, then `αεβ`. It is `layerStyle: "omega"` in the shared engine, off there. The suggestion to limit repeated names to two
  is moot with it. Longest text over scores 40 to 110: 14 characters.
- The rounding tolerance is 3e-14 for plain numbers, up to 3e-6 for letters: the letter engine itself is not more exact there.

### Filed 2026-12-17

- #78 (issue): core `fromString("(e^7)1234")` is NaN (0 before #101); also asks whether `"ee-5"` should follow
  break_eternity (1/ee5, what MetaNum+ does) or stay literal (10^(10^-5), what core does).

### Merged 2026-12-31: #133–#136

`upstream/main` is bc8ccc6, merged into MetaNum+ the same day. #133 heights below 0 and negative counts (G10.109), #134 `fact`/`gamma` of negative numbers (G10.110), #135 cut rows and
levels past ω+100, which changes the stored rows of those values (G10.111), #136 `1/1` and `toNumber()` of 1e-310 (G10.112). Base MetaNum now lacks only what was held back: `toBeaf()` for
every arrow level, and `hardy(n)` past level 19.

### Closed for now: #137 (2026-12-31)

`fix/tostring-all-rows`: core `toString()` writes every row above Z, also on a 10 (G10.113). Already in MetaNum+. Closed on the user's decision until dlsdl
answers in #102 (https://github.com/dlsdl/metanum/issues/102#issuecomment-8272051103), which proposes the middle ground: `toString()` may round digits but never loses rows or layers. Causes 3 and 4 of #46
asked the same and got no answer. The layer half is not written yet (see "Core text of values with a layer" below). A trial passed `test_mixed.js`
and left 52 known property failures of 296. Do not reopen or refile before an answer.

### Agent-filable, not yet filed

- Not written yet, already fixed in MetaNum+'s core: `mod` (the exact remainder for plain doubles,
  dividends past E-form) and reciprocals of ordinal-level values in `add`, `pow` and `log10`.
- From the bug scan, one small PR each: `choose` (E5, E6), `10^m mod n` (E7), `toString` digits (T6),
  `tetrate` payloads (W1), then the rest of its sections 1, 3 and 4. Ordinal levels and arrow levels from
  20 up need an issue first: fixes there change stored values.

### For the user to file (parser or formatter changes)

- `fix/tostring-reciprocal-parse`: `fromString(toString(1/F500))` is 0 ("E^498 10000000000⁻¹" is not parsed).
- `fix/format-small-flag`: `format(x, p, true)` / `formatSmall` ignore the small flag since v2.1.2.
- `fix/tobeaf-single-row`: `toBeaf()` prints only `r0[0]` past 10^e (`EE100` is `{100}`); the fix needs
  the nested reader to round-trip, which is a parser change.
- `feat/hypere-levels` (stacked on `fix/tobeaf-single-row` and `fix/hypere-prefix-forms`): Hyper-E
  spellings past tetration (`E1#1#3`) and a reader for them. New notation, may be rejected.
- Upstream issue #63 (`Z10` printing as `8Aa21 8Aa20 W^8 …`) is `toString()`, not `format()`, which
  still prints `1.000Z10`; answered in the thread, nothing to fix.

### Branches that never reached MetaNum+

Pushed to `origin`, not merged here, and not mentioned anywhere else in the docs:

- `feat/letter-notation` (2026-12-08): `letter-notation.js`, letter notation E to Z with real
  arguments (about 300 lines with tests). The notation builder covers E to N with the published
  rules, so this is probably superseded; compare before deleting.
- `tools/notation-viewer` (stacked on `plasma4/fixes`): `tools/sgh/` (an SGH engine with
  several-argument Veblen up to the large Veblen ordinal, inverses, a reference table) and a
  notation viewer, about 6,000 lines. It would sit next to `metanum-ordinals.js`, whose SGH support
  is far smaller. Decide whether it becomes a module, stays a tool, or is dropped.
- `plasma4/fixes` and `test/property-suite`: older integration branches. Their fixes merged upstream
  as #52–#55 and the property suite is in MetaNum+; only `feat/letter-notation` above is not.

## Notation: where it stands and what is next

- **Core, done:** `toBeaf` / `fromBeaf` and `toHyperE` / `fromHyperE` are exact for every value made of
  finite arrow levels, including `[count, level]` rows past `maxCols`. `MetaNum._arrowCoordinate(x)`
  returns `{ level, height }` with `x = 10{level}height`. Spec: `notation-semantics.md` §4 and §4b.
- **MetaNum+ formatter, done:** `notation: "hypere" | "beaf" | "arrow"` use that coordinate
  (`E1#1#1#3.477`, not `E10###4`).
- **MetaNum+ readers, done:** `MetaNum.Parse` (in `metanum-plus.js`) sits in front of the core readers: `1/X`, `X⁻¹` and
  `X^-1` in any notation, NaN for text that is not Hyper-E, letters in written order, a mantissa
  before any letter. Tests: `test_parse.js`.
- **Notation builder, prototype:** `metanum-notation.js` (not loaded by `index.js` or the build yet),
  `test_notation.js` (in `npm run test:plus`),
  [notation-builder.md](notation-builder.md). One config gives `format`, `parse` and `check()`;
  PsiCubed2's letters E to N with the published real-argument rules.

Next, in order:

1. **Ordinal rows in Hyper-E and in the exact `toBeaf()`.** `createFormatter({ notation: "beaf" })` writes and reads
   them up to ω^ω (`test_styles.js`), as arrays or with braces (`10{{2}}4.5`). `toBeaf()` still throws there and
   `toHyperE()` returns letter text. Hyper-E needs Extended Hyper-E (`##` is the ω level) and only approximates the
   rows, so decide the rounding rule first. BEAF past ω^ω needs dimensional arrays (`{10,10(1)2}`), neither read nor written.
2. **P in the PsiCubed table** (ω² to ω^ω, four-entry rows and up), then a decision on what prints past
   P10. Upstream has no real-argument rule for Q and above.
3. **A seeded fuzz mode for `check()`** (random values per band, as `test_fuzz.js` does), then the
   builder replaces the hand-written branches in `metanum-format.js` and `parseNotation`.
4. **The scorer's coordinate** ([scorer.md](scorer.md)) is the same arithmetic: `L(x)` there is
   PsiCubed2's J argument minus 1, and "the same idea through fundamental sequences" is what
   `psiState` / `psiCoordinate` in the builder do up to ω². Lift those into a shared module and build
   `G(x)` from them; the `scorer.*` acceptance checks then cover the notation's coordinate too.
5. **Replace the letter engine's bisection** (finding 9 below) with the same coordinate.

## Open findings, not fixed

1. **The parser accepts anything.** Unrecognised strings become 0: `"10^10"`, `"2^3"`, `"10{4}10"`,
   `"1e10x"`, `"1e1e10"`. Any word made of notation letters parses as letter notation: `"hello"` is a huge
   number. `"10^^10"` happens to work. This is malformed-input validation, so it is filed by hand and
   may be rejected upstream. Suggested behaviour: throw `MetaNumError` (or return NaN) for input that no
   rule consumed completely.
2. **Fixed 2026-12-14: the MetaNum+ class needed `new`.** `MetaNum(10)` now works. The export is a
   plain function that builds the class and shares its prototype and statics; code inside
   `metanum-plus.js` keeps constructing the class directly. Measured (Node 26, one process per
   variant): construction, statics, `instanceof` and arithmetic all within noise of the class; a
   `Proxy` with an `apply` trap was 2–40x slower on construction, statics and `instanceof`. Do not put
   the export on the class's prototype chain (`Object.setPrototypeOf(Class, Export)`): the export
   holds ~600 statics, and that made plain `add` and `mul` twice as slow.
3. **K05 in MetaNum+: fixed for every base above 1; core and bases below 1 remain.** The MetaNum+
   marker for `epsilonate(x, y)`, y in (1, 2), now picks the highest row level (ω³, ω², ω, 1), then
   arrow level, that stays under `epsilonate(x, 2)`, and below that interpolates (`x·(ε₂/x)^t`), so
   `epsilonate(3, y)` and every base from 1.01 to 4.2 increase through y = 2 (`test_plus.js`). It is
   still a marker, not a value from a rule. Not covered: core `epsilonate` (K05 upstream), and bases in
   (0, 1). Side findings in core: `epsilonate(x, 2)` takes about 12 ms near x = 2.2, and
   `new Core(2.000000000000001).epsilonate(2)` overflows the stack (the same in MetaNum+, which
   forwards it), which looks like K02 again.
4. **Core property-suite failures** (`test_properties.known.json`: 296 assertions in 27 entries). Most
   are `roundtrip.string`, because core `toString()` rounds (MetaNum+'s is exact). The rest are the
   `itermult` linear marker and #40's `epsilonate` integer part. These are candidates for upstream
   issues.
5. **The scorer:** see [scorer.md](scorer.md).
6. **Sub-unit numbers are stored as their reciprocal, which does not keep the double.**
   `new MetaNum(x).toNumber() !== x` for 17% of random doubles in (0, 1) (3,482 of 20,000), and for
   44% in (0.9, 1): 0.9673480992053394 comes back as 0.9673480992053395. This is the source of every
   elementary-operation error above 2 ulp measured on values at or above 2^-53: `log10` and `ln` of a
   value just below 1 (79,000 ulp at 0.9999937, a relative error of about 2e-11), `sub` of nearly
   equal values (770 ulp), `pow` with a fractional exponent (7 ulp). Computing `-log10(r)` from the
   stored reciprocal instead of `log10(1 / r)` removes 6% of the worst case (measured), so it is not
   a fix. A fix means storing a plain sub-unit double as itself and keeping the reciprocal form for
   values below 2^-53; that changes the representation `sign ±2` describes, so it is a design
   decision, not a patch. Values above 2^53 and below 2^-53 are E-form and resolve to about
   `2.3 · e` ulp at exponent `e`, which is expected.
7. **Fixed 2026-12-30 (#89). `format()` wrote `αΓβ` with two meanings, and the text did not say which.** The README
   defines `αΓβ = Γ(β + log α)`. `formatR0AsChainRaw` in `format-metanum.js` has a second form for a
   chain that would need more than two letter types from F up: it prints the top letter, then
   `c₂ − 1` copies of the second letter, then `bottom Γ repeation` from `polarizeFiniteChain`, where
   that last token means Γ applied `repeation` times to `bottom`, and already includes the copies
   printed before it. So `10{5}2.45` prints `H6.582G2` (meant: H(G(G(6.582))); by the README rule it
   is `10{5}2.16`), `4{9}4` prints `LLK3.550K3` (by the README rule `10{9}3.41`; the value is
   `10{9}3.55`), and the README's own `3{9}3 → L2.376K2` reads as `10{9}2.14` against `10{9}2.376`.
   On 4,081 two-letter texts (levels 5 to 22, heights 1.01 to 5.99): 3,411 are right only under the
   second meaning, 588 only under the README rule, 76 under both, and 6 under neither
   (`10{6}2.61` prints `IL1.532L1`, a letter above the value's own level). The shape is the same in
   both cases (`H1.004G6` is the README rule, `H6.582G2` is not), so no reader can recover the value.
   One letter type with the README rule is always available and is what the engine already prints
   elsewhere: `H6.582H2`, `LL3.550L3` or `3.550M3`, `2.376M2`. That is a formatter change upstream
   (it changes pinned strings and README examples), for the user to file.
   Compared with ExpantaNum's `format-expantanum.js` (2026-12-26, `tools/letter-notation/compare.js`) on
   1,881 values from chains of E to H: its text gives the value back under the README's rule every time,
   MetaNum's 1,016 times. Of the 865 others, 295 are right with the last letter one higher
   (`H6.582G2` for `H6.582H2`), and 480 more when the copies of that letter in front are dropped too.
8. **Core letter text (upstream, open; fixed in MetaNum+ 2026-12-26).** The core parser sorts letters by
   level: `"FG10"` is read as `GF10`, `"EF100"` as `FE100`, `"eHGF10"` moves the `e` to the end. It also adds
   log10 of any mantissa to the height, which is only right from 1 to 10: `"25F3"` is `F4.398`, not
   EEE25 = `F4.146`. MetaNum+ reads both as written, in `fromString` and `parseNotation`.
   `parseNotation` returns NaN for text it cannot read; `fromString` keeps the core's 0. Any word made
   of notation letters still parses (finding 1). Parser change upstream, for the user to file.
9. **The letter engine is slow where a height is fractional above tetration.** Measured on Node 26,
   per `format()` call: `GGFF10` 0.48 ms, `10{4}3.3` 0.09 ms, `10{15}3.3` 2.6 ms, Graham's number
   0.2 ms, against about 1 µs for plain numbers and whole heights. `format-metanum.js` recovers the
   letter argument by bisection on the forward function (line 966): one `format()` of `10{15}3.3`
   builds 3,359 `arrow()` values and makes 43,402 `cmp` calls. The argument has a closed form
   (`MetaNum._arrowCoordinate`, about 20 float operations), which the notation builder uses at about
   1 µs per value.
10. **Core `hyper_log` returns NaN for values it cannot land on; MetaNum+ falls back.**
    `new Core("GGFF10").hyper_log(10)(4)` and `hyper_log(x, 10, 3)` for `GF10`, `GGG10`, `GE100` report
    "stagnated": the bisection works on a double height and these values carry more than 53 bits of
    structure. MetaNum+ `hyper_log` (method and static) now retries a NaN at base 10 and a whole arrow
    level through `_arrowCoordinate` and the library's own height rules (`test_plus.js`). Still NaN:
    other bases, fractional arrow levels, and values with ordinal rows. Below the value's own level
    the answer carries the double height's precision (`GE100` at level 3 is `1e100` to about 3e-14).
11. **Rows `[count, level]` are not canonicalised.** `MetaNum.fromArray([[1e10], [3, 22]])` is kept
    as written and is not `eq` to the same value built with `arrow()`, which expands the lower levels.
    Build such values through the API.
12. **Core `toString()` keeps about 7 decimals of `r0[0]`** (`FEE28.381824` for
    `[[28.38182395437815, 2, 1]]`), so `new MetaNum(x.toString()).eq(x)` is false for most
    non-integer E-form values. MetaNum+ `toString()` prints every digit; the core has
    `toExactString()`.
13. **Docs batch (base README):** say that `x.aperiote(y)` is `x{y}y` while the letter `Aa y` is
    `10{y}10`, so `aperiote(2.43)` is not `Aa2.43`.

14. **Core stack overflows in `_hyperopFromOrdinalRaw`.** Two separate causes:
    - **Fixed 2026-12-14 in MetaNum+; upstream branch `fix/resolve-frac-noise`, no PR yet:** `epsilonate(2 + 1 ulp, 2)`
      overflowed. `_resolveFracLevel` skipped a coefficient fraction below 1e-9 but kept it
      (`ω²·1.0000000000000007`), and the fundamental-sequence steps then subtracted 1 from crumbs
      like 8.9e-16 until the coefficients ran negative without end. Now the noise is dropped, as
      `r[0]` already was. Regression G10.57. The same noise made `aperioguate(3, y)` sit above
      `aperioguate(3, 2.5)` for y just above 2.4709793798888713, so G9.5.f.aperioguate, which
      expected the inverse to fail there, now expects the plateau edge (it reproduces the target).
      The branch is one commit on `upstream/main`, pushed to the fork, agent-fileable (correctness).
    - **K02, open:** `MetaNum(2.5).megote(3)` (and `multimegote`, `aperimegote`; MetaNum+ is
      affected for the last two). Not a loop: at a successor level `ω+c` with an argument in (1, 2),
      the successor rule `x{α}(1+f) = x{α-1}(x^f)` recurses once per level, and the cascade reaches
      `ω+4561`, so the depth is the coefficient. A fix turns that tail call into a loop in
      `_hyperopFromOrdinalRaw` (or iterates the successor chain explicitly). That restructures
      shared core code, so it is a separate upstream PR, after `fix/resolve-frac-noise`.

15. **Plain `<script>` tags: `x.format()` throws once `metanum-plus.js` is loaded.** The letter
    engine (`format-metanum.js`, shared with upstream) looks up the global `MetaNum` at call time.
    With separate script tags that global is the MetaNum+ export, so `format(num)` rebuilds a core
    value as a MetaNum+ value with no `array` and reads `array[0]` of undefined. The `dist/`
    bundles are unaffected (the engine gets the core through `require`), and the README only
    documents `dist/` for browsers. Fix if separate tags should be supported: have the engine take
    the core class from the value it is given, or keep the core reachable under a second global.

16. **Fixed 2026-12-31.** `formatHierarchy` read a row's application count as a multiplier on the ordinal.

17. **Fixed 2026-12-31.** Core `tetr` was NaN for heights in (-1, 0).
18. **Fixed 2026-12-31.** Core `layeradd` returned 0 for a negative count.
19. **break_eternity.js issues worth filing by hand** (found by the compat differential test,
    [break-eternity-compat.md](break-eternity-compat.md)): in 2.2.2 `affordArithmeticSeries` is one
    short at exact cost boundaries (`(403, 100, 7, 14)` gives 1, answer 2) and returns -1 for 0
    resources with some owned; not reported (only #189, geometric, fixed in 2.2.1; no downstream
    fork corrects it). Cause: `pow` rounds 194.5² low (#173). Draft issue written 2026-12-17, not
    filed. 2.2.2's `slog` costs 0.1–0.26 ms per call at large heights.
20. **Fixed 2026-12-31.** `fact(x)` for negative x was `-fact(|x|)`, and `gamma(0)` was 1.
21. **break_eternity.js vs OmegaNum** (`scripts/diff-libs.js`, 2026-12-17, 2.2.2 and 0.8.0, both the
    latest code). Arithmetic, comparisons, `exp`, `cbrt`, `floor`/`ceil` and whole-height tetration
    agree. OmegaNum bugs, none reported (draft written, not filed): `0 · eee20 = eee20`;
    `gamma(x) = 1/x` for 0 < x < 1; `0.5^-2000` is NaN; `mod` signs; `lambertw` throws from about
    1e400; `ssqrt(1)` is NaN. break_eternity: `sqrt` of values below 1e-16 is NaN and of negatives keeps
    a sign (both #164, open); `0^-1` is 0; `round(-0.5)` is -1 (rounds half away from zero);
    `pow` of small integers rounds low (#173), which causes item 19.

22. **Core text of values with a layer (found 2026-12-31 by `test_fuzz.js --mode=text`).** MetaNum+ `toString()`, `toExactString()`
    and JSON are exact; only core `toString()` and `serializeMode: 1` are affected.
    - **Far smaller:** `MetaNum(10).itermult(3)` is written `!Aa0.125` and reads back as 279 (score 90.08 to 2.45). `expoiter(3)` is
      `!AaAaAa10` and loses its layer; `trioterate(100)` is `!Aa10010`, which reads as level 10010.
    - **NaN:** about 1% of the values from score 90 up, such as `fromScore(92.14)`.
    - **Direction for a fix:** write the array form (`! [0.125] [1,0,1]`) where the letters do not read back, as `toExactString()` does.
      Always writing arrays is wrong: it breaks `cuboiter`, whose letters do read back.
    - **Harmless:** `iteraperiate(3)(4)` is stored as `[3,4]` and read as `[1000,3]`, the same number in two forms (`eq()` is false).

## Suggestions

- **Upstream the property suite** (`test_properties.js` with the core known list) as its own PR,
  after #66. It is test infrastructure (about 470 lines plus the list), so ask first in an issue. The
  known list keeps it from blocking anyone, and it would have caught #65.
- **Run the fuzzer on a schedule.** A weekly GitHub Actions job in metanum-plus running
  `node test_fuzz.js` with a fresh seed, which opens an issue when it fails, would find regressions
  between hunting sessions. It is cheap: under 2 minutes per seed.
- **When to separate MetaNum+ from MetaNum.** Today `metanum.js` and `format-metanum.js` are kept
  identical to `upstream/main` plus queued fixes, which makes upstream merges cheap and keeps the
  core usable as a cross-check. Make the core MetaNum+'s own (a hard fork of those two files) when
  one of these happens: MetaNum+ needs a representation change (open finding 6, storing sub-unit
  doubles as themselves; a precision or interval mode), upstream stops taking the fixes, or the
  TypeScript conversion becomes worth it. Until then, keep everything MetaNum+-only outside those
  two files.
- **`ceil` just past ω^ω.** From score 89.5 to 100 a text like `1.003ε2` reads back as up to 0.07 of a score below its value:
  `ordinalPosition()` (the writer) and `_atLevel()` (the reader) place values between two whole levels differently. Correcting the
  writer alone moved `ε20` to `1.001ε20`; both need one shared scale, which changes what existing text reads as.
- **Ordinal operators with a base past 2^53** and a fractional height above 1 still take the older path, which rounds the
  height: `aperiote(1.5)` falls from 10^78729 to 10^23.9 as the base passes 2^53 (until 2027-01-02 the border was at 10^10).
- The shared fixes of the Opus review of 2027-01-02 are upstream PRs #141 to #145.
- **Formatters go upstream separately** from the speed work, as a discussion first (see `AGENTS.md`).

## TypeScript?

**Recommendation: ship types, don't convert the code (yet).**

- **What users gain** is autocompletion and checked call sites, and a declaration file
  (`index.d.ts`) delivers all of that. Generate it from JSDoc with
  `tsc --allowJs --declaration --emitDeclarationOnly` so it cannot drift from the code, and add
  `"types"` to `package.json`.
- **Converting `metanum.js` is a bad trade.** It is about 9,200 lines shared with upstream, which is
  plain JS, so every upstream merge would turn into a conflict. TypeScript also adds no speed: it
  compiles to the same JS.
- **Type-check the MetaNum+-only modules where they are.** Add `// @ts-check` with JSDoc types to
  `metanum-plus.js`, `metanum-scorer.js`, `metanum-format.js`, `metanum-ordinals.js` and
  `metanum-notation.js`, and run `tsc --noEmit --allowJs --checkJs` in CI.
  That catches most of what a conversion would, with no build change.
- **New, self-contained code can be TypeScript.** esbuild, already used by `npm run build`, compiles
  TS natively, so the scorer rewrite is a low-risk place to try it if you want to.
