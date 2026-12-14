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

### Fixes committed locally on 2026-12-14 and not pushed

Eight branches in `../metanum-upstream`. Seven are independent, each one commit on `upstream/main`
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
| `feat/hypere-levels` (on the two above) | past tetration `toHyperE()` returns letter text and `fromHyperE("E1#1#3")` is 0. Now `E1#1#3`, `E1#1#(E1#1#3)#2`, `{ flat: true }`, and a reader for `#` chains and parenthesised arguments | G4.6c | user (new notation and parser), may be rejected |

The independent branches add their tests at different places in `test_mixed.js`, so they do not
conflict with each other; they may still need a rebase after the four older branches above. File
one at a time.

## Notation: where it stands and what is next

- **Core, done:** `toBeaf` / `fromBeaf` and `toHyperE` / `fromHyperE` are exact for every value made of
  finite arrow levels, including `[count, level]` rows past `maxCols`. `MetaNum._arrowCoordinate(x)`
  returns `{ level, height }` with `x = 10{level}height`. Spec: `notation-semantics.md` §4 and §4b.
- **MetaNum+ formatter, done:** `notation: "hypere" | "beaf" | "arrow"` use that coordinate
  (`E1#1#1#3.477`, not `E10###4`).
- **MetaNum+ readers, done:** `metanum-parse.js` sits in front of the core readers: `1/X`, `X⁻¹` and
  `X^-1` in any notation, NaN for text that is not Hyper-E, letters in written order, a mantissa
  before any letter. Tests: `test_parse.js`.
- **Notation builder, prototype, uncommitted:** `metanum-notation.js`, `test_notation.js`,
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
2. **The MetaNum+ class needs `new`.** Core allows `MetaNum(10)`; MetaNum+ throws "Class constructor
   cannot be invoked without 'new'". That makes MetaNum+ less than drop-in. One fix: export a plain
   function that forwards to the class and shares its prototype and statics (keeps `instanceof`). A
   `Proxy` with an `apply` trap is simpler but slows every static access. Measure with `npm run bench`
   before choosing.
3. **The K05 guard misses base 3.** MetaNum+ fixes `epsilonate(y)` for y in (1, 2) at bases 10, 100,
   and 1e20, but `MetaNum.from(3).epsilonate(y)` still decreases from y = 1.75 to 2
   (`test_properties.plus.known.json`).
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
7. **`format()` text that the documented rule reads as a different value.** The README defines
   `αΓβ = Γ(β + log α)`. Reading the letter engine's output by that rule (`metanum-parse.js`) returns
   the value for whole heights and for 39 of 40 ladder values, but for fractional heights at level 5
   and up it often does not: `10{5}2.45` prints `H6.582G2`, which the rule reads as `10{5}2.16`
   (`H6.582H2` would be right), and `10{22}2.5` prints `YX1.453X3` (reads as 2.40). On a sweep of
   levels 2 to 22 and heights 1.05 to 5.95, 328 of 1,022 letter texts read back more than 0.2% off in
   the top height. Either the engine names the wrong inner letter there or its compressed chains have
   a second, undocumented meaning (the README's `3{9}3 → L2.376K2` only fits `K` applied twice).
   Not investigated further; it decides whether `format()` output can be read back at all.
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
10. **`hyper_log` returns NaN for values it cannot land on.** `new MetaNum("GGFF10").hyper_log(10)(4)`
    and `hyper_log(x, 10, 3)` for `GF10`, `GGG10`, `GE100` report "stagnated": the bisection works on
    a double height and these values carry more than 53 bits of structure. `_arrowCoordinate` returns
    the height directly. `pentate_log` no longer depends on it for these.
11. **Rows `[count, level]` are not canonicalised.** `MetaNum.fromArray([[1e10], [3, 22]])` is kept
    as written and is not `eq` to the same value built with `arrow()`, which expands the lower levels.
    Build such values through the API.
12. **Core `toString()` keeps about 7 decimals of `r0[0]`** (`FEE28.381824` for
    `[[28.38182395437815, 2, 1]]`), so `new MetaNum(x.toString()).eq(x)` is false for most
    non-integer E-form values. MetaNum+ `toString()` prints every digit; the core has
    `toExactString()`.
13. **Docs batch (base README):** say that `x.aperiote(y)` is `x{y}y` while the letter `Aa y` is
    `10{y}10`, so `aperiote(2.43)` is not `Aa2.43`.

## Suggestions

- **Upstream the property suite** (`test_properties.js` with the core known list) as its own PR,
  after #66. It is test infrastructure (about 470 lines plus the list), so ask first in an issue. The
  known list keeps it from blocking anyone, and it would have caught #65.
- **Run the fuzzer on a schedule.** A weekly GitHub Actions job in metanum-plus running
  `node test_fuzz.js` with a fresh seed, which opens an issue when it fails, would find regressions
  between hunting sessions. It is cheap: under 2 minutes per seed.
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
  `metanum-plus.js`, `metanum-tier0.js`, `metanum-scorer.js`, `metanum-codec.js`, `metanum-format.js`,
  `metanum-inverse.js`, and `metanum-ordinals.js`, and run `tsc --noEmit --allowJs --checkJs` in CI.
  That catches most of what a conversion would, with no build change.
- **New, self-contained code can be TypeScript.** esbuild, already used by `npm run build`, compiles
  TS natively, so the scorer rewrite is a low-risk place to try it if you want to.
