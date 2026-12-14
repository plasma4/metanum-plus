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
