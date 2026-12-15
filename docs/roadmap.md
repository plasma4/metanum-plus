# MetaNum+ roadmap and open findings

Status as of 2026-12-14. Agent-facing working notes for this checkout live in `AGENTS.md` (local, not
committed). This page lists what is known and not yet done.

## Upstream (dlsdl/metanum) state

- #51–#66 merged. #64 repaired `main`, which did not load after the #56–#62 merges, and made CI
  pass on Node 22, 24, and 26. `upstream/main` is 2ec3d11.

### Fixes written but never filed upstream

Four branches from 2026-12-10 are pushed to the fork (plasma4/metanum) with no PR. All four bugs
still reproduce on upstream `main`; MetaNum+ has its own fixes for each. They append tests at the same
spot in `test_mixed.js` as #66, so file them **one at a time**: rebase each on
`upstream/main`, renumber its G10.5x block, rerun on Node 22.

| Branch | Bug on upstream `main` | Who files |
|---|---|---|
| `fix/zero-over-huge` | `0 / F5` is 0.1 (`1E-1`), and `0 mod` misbehaves through it | agent (correctness) |
| `fix/format-in-node` | `require("./metanum.js")` then `x.format()` throws "MetaNum is not defined" | agent (correctness) |
| `fix/tostring-reciprocal-parse` | `fromString(toString(1/F500))` is 0 ("E^498 10000000000⁻¹" is not parsed) | user (parser change) |
| `fix/format-small-flag` | `format(x, p, true)` / `formatSmall` ignore the small flag since v2.1.2 | user (formatter change) |

### Fixes from 2026-12-14, pushed to the fork without a PR

Nine branches in `../metanum-upstream`, pushed to `origin` (plasma4/metanum) on 2026-12-14. Eight are independent, each one commit on `upstream/main`
(2ec3d11); `feat/hypere-levels` is stacked on two of them. MetaNum+ carries all of them. Each has a
regression block in `test_mixed.js` that fails before the change, checked on Node 22 and 26.

| Branch | Bug on upstream `main` | Tests | Who files |
|---|---|---|---|
| `fix/root-subunit-eform` | `sqrt(1e-20)` is `1e10`: `root()` of a value below 2^-53 returns the root of its reciprocal. Also `root(1e400, 0.5)` is `1e200`, `root(16, -2)` is 4, `root(1e400, 1e20)` is `1e400` | G10.54 | agent (correctness). MetaNum+ already had this fix |
| `fix/normalize-fractional-count` | `MetaNum("F5507.164")` is `[[1e10, 5505.164]]`, `"F0.5"` is `[[1e10, -1.5]]`, `"3.3G5"` has a fractional top count that `arrow()` floors | G10.52; three G7.12 expectations corrected | agent (correctness) |
| `fix/pentate-log-fraction` | `pent(3.5).pent_log()` is 3.316, the result is not increasing in x, and every non-whole height above 100 returns 100 | G10.55 | agent (correctness) |
| `fix/pow10-subnormal` | `TEN.pow(-320)` is `10^-320.000004834948` (subnormal `Math.pow`) | G10.53 | agent (correctness) |
| `fix/beaf-huge-level` | `BEAF(10,10,c)` ignores a `c` with ordinal rows and does not return for a single-row `c` past 2^53 (`BEAF(10,10,"F10")`) | G10.56 | agent (correctness) |
| `fix/hypere-prefix-forms` | `fromHyperE("EE100")` is a googol, `"E400"` is NaN, `toHyperE()` of `1e-320` overflows the stack, `toHyperE(12345)` is `E4.091491` | G10.51 | agent (correctness); it reads the `⁻¹` suffix it writes, no other new syntax |
| `fix/tobeaf-single-row` | `toBeaf()` prints only `r0[0]` past 10^e: `EE100` is `{100}`, `GGFF10` is `{10000000000}`. Now nested arrays, `{ flat: true }` for one `{10,h,L}`; `fromBeaf` reads nested arrays and `{0}` | G4.6b | user: the writer is a correctness fix, but it needs the nested reader to round-trip, and that is a parser change |
| `fix/resolve-frac-noise` | `epsilonate(2 + 1 ulp, 2)` overflows the stack; `aperioguate(3, y)` is above `aperioguate(3, 2.5)` just above y = 2.47098 (open finding 14) | G10.57; G9.5.f.aperioguate now expects the plateau edge | agent (correctness) |
| `feat/hypere-levels` (on the two above) | past tetration `toHyperE()` returns letter text and `fromHyperE("E1#1#3")` is 0. Now `E1#1#3`, `E1#1#(E1#1#3)#2`, `{ flat: true }`, and a reader for `#` chains and parenthesised arguments | G4.6c | user (new notation and parser), may be rejected |

The independent branches add their tests at different places in `test_mixed.js`, so they do not
conflict with each other; they may still need a rebase after the four older branches above. File
one at a time.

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

1. **Ordinal rows in BEAF and Hyper-E.** `toBeaf()` still throws and `toHyperE()` still returns letter
   text for ordinal rows and layers. Nested BEAF is exact there (`10{ω·a+b}s = {10,s,b,a+1}`, a limit
   level is `{10,10,s,a}`), up to a nesting limit. Hyper-E needs Extended Hyper-E (`##` is the ω level)
   and only approximates the rows, so decide the rounding rule first.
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
4. **Core property-suite failures** (`test_properties.known.json`: 760 assertions in 72 entries). Most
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
7. **`format()` writes `αΓβ` with two meanings, and the text does not say which.** The README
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
8. **Core letter text.** `new MetaNum("FG10")` equals `GF10` and `"EF100"` equals `FE100`: the core
   parser sorts letters by level. `MetaNum.parseNotation` reads them in written order and reads
   `F1.000F10`; the core still returns the sorted value, or 0.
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
