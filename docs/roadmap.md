# MetaNum+ roadmap and open findings

Status as of 2026-12-14. Agent-facing working notes for this checkout live in `AGENTS.md` (local, not
committed). This page lists what is known and not yet done.

## Upstream (dlsdl/metanum) state

- #51–#64 merged. #64 repaired `main`, which did not load after the #56–#62 merges, and made CI
  pass on Node 22, 24, and 26.
- #65 (`10{k}(MetaNum(0.5))` for k > 20) is green and waiting to be merged.
- #66 (one spelling for sub-unit values past 2^53; `rec(rec(1e20)) < 5e19`) is open.
- MetaNum+ already carries both fixes, so merging them upstream later is a no-op here.

### Fixes written but never filed upstream

Four branches from 2026-12-10 are pushed to the fork (plasma4/metanum) with no PR. All four bugs
still reproduce on upstream `main`; MetaNum+ has its own fixes for each. They append tests at the same
spot in `test_mixed.js` as #66, so file them **one at a time after #65 and #66 merge**: rebase each on
`upstream/main`, renumber its G10.5x block, rerun on Node 22.

| Branch | Bug on upstream `main` | Who files |
|---|---|---|
| `fix/zero-over-huge` | `0 / F5` is 0.1 (`1E-1`), and `0 mod` misbehaves through it | agent (correctness) |
| `fix/format-in-node` | `require("./metanum.js")` then `x.format()` throws "MetaNum is not defined" | agent (correctness) |
| `fix/tostring-reciprocal-parse` | `fromString(toString(1/F500))` is 0 ("E^498 10000000000⁻¹" is not parsed) | user (parser change) |
| `fix/format-small-flag` | `format(x, p, true)` / `formatSmall` ignore the small flag since v2.1.2 | user (formatter change) |

### Notation fixes, committed locally on 2026-12-14 and not pushed

Three branches in `../metanum-upstream`, stacked in this order on `upstream/main` (2ec3d11). MetaNum+
carries all three (cherry-picked) plus its own formatter correction. Each has regression vectors in
`test_mixed.js` (G4.6b, G4.6c, G4.6d) that fail before the change, checked on Node 22 and 26.

| Branch | Bug on upstream `main` | Who files |
|---|---|---|
| `fix/tobeaf-single-row` | `toBeaf()` prints only `r0[0]` past 10^e: `EE100` is `{100}`, `GGFF10` is `{10000000000}`, `3↑↑↑3` is `{3638334640023.7783}`. Now nested arrays, `{ flat: true }` for one `{10,h,L}`, and `fromBeaf` reads nested arrays | agent for the `toBeaf` half (correctness); the nested `fromBeaf` is a parser change, so the user decides whether it goes in the same PR |
| `fix/hypere-conversions` | `fromHyperE("EE100")` is 10^100 and `"EEEE100"` is 10^^^100; `toHyperE()` of `1e-320` overflows the stack; past tetration `toHyperE()` returns letter text and `fromHyperE("E1#1#3")` is 0 | user (parser change), may be rejected |
| `fix/beaf-huge-level` | `BEAF(10,10,c)` ignores a `c` with ordinal rows (returns `10{10}10`) and does not return for a single-row `c` past 2^53 (`BEAF(10,10,"F10")`) | agent (correctness); file it before or with the nested `fromBeaf`, which makes the hang reachable from text |

They are stacked because they touch the same lines of `test_mixed.js`. File one at a time, after the
four branches above, rebasing each on `upstream/main`.

## Notation: where it stands and what is next

- **Core, done:** `toBeaf` / `fromBeaf` and `toHyperE` / `fromHyperE` are exact for every value made of
  finite arrow levels, including `[count, level]` rows past `maxCols`. `MetaNum._arrowCoordinate(x)`
  returns `{ level, height }` with `x = 10{level}height`. Spec: `notation-semantics.md` §4 and §4b.
- **MetaNum+ formatter, done:** `notation: "hypere" | "beaf" | "arrow"` use that coordinate
  (`E1#1#1#3.477`, not `E10###4`).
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
6. **`normalize()` is not idempotent for a fractional base under a zero count.**
   `MetaNum.fromArray([5507.164, 0, 1])` is `[[1e10, 5505.164]]`, a fractional count; normalizing again
   floors it to `[[1e10, 5505]]`, and the two are not `eq`. The zero-compression step copies `r0[0]`
   into a count slot without flooring.
7. **`pow(10, a)` loses digits for a in (-324, -308).** `MetaNum.TEN.pow(-320)` goes through a
   subnormal double and is `9.99989E-321`, not equal to `MetaNum("1e-320")`. `rec()` of `10^320` is
   exact.
8. **Letter text that does not read back.** `format()` prints `FF10` as `F1.000F10`, which both the
   core parser and `parseNotation` read as 0. `new MetaNum("FG10")` equals `GF10` (about `10{4}2.3`)
   and not `F(G10) = G11`: letters out of descending order are reordered, not rejected.
   `toHyperE()` of a plain number keeps 6 decimals of its log (`12345` is `E4.091491`).
9. **The letter engine is slow where a height is fractional above tetration.** Measured on Node 26,
   per `format()` call: `GGFF10` 0.48 ms, `10{4}3.3` 0.09 ms, `10{15}3.3` 2.6 ms, Graham's number
   0.2 ms, against about 1 µs for plain numbers and whole heights. `format-metanum.js` recovers the
   letter argument by bisection on the forward function (line 966): one `format()` of `10{15}3.3`
   builds 3,359 `arrow()` values and makes 43,402 `cmp` calls. The argument has a closed form
   (`MetaNum._arrowCoordinate`, about 20 float operations), which the notation builder uses at about
   1 µs per value.
10. **To check:** `MetaNum.arrow(10, 3, 3.5).pent_log()` returned 3.316, not 3.5. Not investigated;
    it may be a different fractional rule in `pentate_log`.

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
