# break_eternity.js compatibility (`metanum-compat.js`)

`metanum-compat.js` makes the MetaNum+ class answer to break_eternity.js's API, so a game
written for break_eternity can switch by replacing one `<script>`. It adds names, it doesn't
wrap values: `Decimal === MetaNum`, every MetaNum+ method still works, and values above
break_eternity's ceiling (`F9e15` and beyond) keep working.

```html
<!-- in place of break_eternity.js -->
<script src="dist/metanum-plus.min.js"></script>
<script src="dist/metanum-compat.min.js"></script>   <!-- sets window.Decimal -->
<script>Decimal.linearTetration = true;</script>     <!-- only for break_eternity builds older than ~1.3 -->
```

```js
const Decimal = require("metanum-plus/compat"); // Node or a bundler
```

For an ES module page, `import MetaNum from "./dist/metanum-plus.min.mjs"`, set
`globalThis.MetaNum = MetaNum`, then load `dist/metanum-compat.min.js` as a classic script.

## What it adds and changes

The file header lists everything; in short:

- Fields and names: `x.layer` (an alias of MetaNum+'s `eLayer`), `x.m`, `x.e`, `x.s`,
  `x.mantissa`, `x.exponent`; `Decimal.dZero` … `dNumberMax`, `dLayerMax`;
  aliases `subtract`, `multiply`, `dividedBy`, `reciprocal`, `compare`, `equals`,
  `lngamma` and so on; `fromComponents_noNormalize`, `fromDecimal`, `efficiencyOfPurchase`.
- Text: `toString()`, `toJSON()` and `valueOf()` write break_eternity's text (`"1.5e500"`,
  `"ee1000"`, `"(e^7)1234"`, `"eee-371.7"`), and `toFixed`, `toExponential`, `toPrecision`
  and `toStringWithDecimalPlaces` round as it does. `x.toMetaNumString()` still gives the
  exact MetaNum+ text. MetaNum+ itself (with or without compat) reads all of these
  spellings, so existing saves load unchanged.
- Conventions that differ between the libraries follow break_eternity once compat is loaded,
  for all code on the page, because there is only one class:
  - `iteratedlog(base, times)`: one argument is the base. Without compat it is the count.
  - `sumGeometricSeries` / `sumArithmeticSeries`: the 4th argument is the number already
    owned, not the index the sum starts from.
  - `tetrate`, `iteratedexp` and `pentate` default to height 2.
  - Fractional heights in `tetrate`, `slog`, `layeradd` and `iteratedlog` use
    break_eternity 2.x's "critical section" interpolation (tables from break_eternity.js
    2.2.2, MIT). `Decimal.linearTetration = true` selects the linear rule
    `10^^h = 10^^floor(h)` applied to `10^frac(h)` instead, which is what MetaNum uses and
    what older break_eternity copies did (Incremental Mass Rewritten ships one). Each
    method also takes break_eternity's trailing `linear` argument.
- `affordGeometricSeries` returns the exact count (break_eternity returns an estimate that
  can be one off), except above 2^53, where it returns the estimate as break_eternity does.
- Any non-MetaNum object passed in reads as 0 unless it has `sign`, `layer` and `mag`, as in
  break_eternity. DodecaDragons depends on this: it multiplies by a DOM element once.

## Differences that remain

- Not provided: `penta_log`, `linear_penta_root`, `excess_slog`, `increasingInverse`,
  `ascensionPenalty`, `randomDecimalForTesting` and the `*_core` / `critical_*` internals. MetaNum's
  own `pentate_log` and `pentate_root` cover the first two for whole heights (`pentate_root` is wrong for values above 1e16: W2 in the bug scan).
- On values past layer 9e15 and on reciprocals of towers (`"ee-17"`), `sign`, `layer` and `mag` can be
  read but writing them has no effect. `m`, `e`, `mantissa` and `exponent` can be set everywhere.
- `slog` of values between 0 and 1 is linear (`0.5` gives -0.5, break_eternity -0.389), and so is
  `pentate` with a fractional height.
- `0^^1.5` is 0. break_eternity 2.2.2 gives 0.5, and IMR's old copy 1.
- `round(-0.5)` is 0 (break_eternity: -1).
- `x / 0` is `Infinity`; break_eternity gives `NaN`.
- Bugs in some old break_eternity copies aren't copied: `floor` / `ceil` of negative
  non-integers truncating (DodecaDragons' and IMR's copies), `pow` of a negative base with a
  fractional exponent dropping the sign, `log10(0)` giving `"(e^NaN)NaN"`, and
  `layeradd10(1)` of 0 giving 0 (IMR's copy).
- Plain-number results are correctly rounded. break_eternity's are often a few ulps off:
  `11^2` is `121.00000000000006`, `27953^3` is `21841641452176.984`, `10^1016` is
  `1.0000000000005236e1016`. A game that compares such a value against a threshold can take
  a different branch, and from then on the runs drift apart.
- MetaNum+ keeps values down to `1e-308` on layer 0, where break_eternity moves below
  `1/9e15` to layer 1, so `x.layer` differs for tiny values.
- Results can be shared objects (constants, or the receiver for `x.pow(1)`). Writing
  `x.sign` / `x.layer` / `x.mag` is fine on a value you made with `new Decimal(...)`, not on
  a result you didn't copy.

## How it was checked (2026-12-16)

- **Differential test** against three break_eternity builds (DodecaDragons' copy, IMR's copy
  and npm 2.2.2), 3,000 random cases on about 50 operations. The only differences are the
  ones listed above. Every fractional `slog`, `tetrate`, `layeradd10` and `iteratedlog`
  matches (critical mode against DodecaDragons and 2.2.2, linear mode against IMR).
- **DodecaDragons**, all 38 saves in its save bank, 300 ticks each in headless Chromium with
  a fixed clock and seeded `Math.random`, compared field by field with the game running on
  its own break_eternity:
  - 35 saves end identical.
  - The three "sigil upgrade 5" saves drift (worst: `magic` 3.59e124 against 3.19e124). Traced
    to the ulp-level rounding above. MetaNum+ gives the correctly rounded result.
  - MetaNum+ was faster on 37 of 38 saves: 2.55 s in total against 3.85 s (−34%). A longer run gives −8% (next section).
- **Incremental Mass Rewritten**, a fresh game for 300 ticks with `Decimal.linearTetration =
  true`: all 331 `player` fields identical, same speed (134 ms against 136 ms; the early game
  is plain numbers).

## Whole games (2026-12-31)

Headless Chromium, fixed clock, seeded `Math.random`, the saved state compared field by field. Times are for the whole
game, drawing included, so they say what a player gets, not how fast the library is.

| Game | Its own library | States | Time, own library → MetaNum+ |
|---|---|---|---|
| DodecaDragons, 38 saves | an old break_eternity | 35 identical, 3 drift from the last digit | 3439 → 3149 ms (−8%; 2.2.2: 4036 ms) |
| Antimatter Dimensions, 333 saves, logic only | break_infinity 2.0 | 322 identical, 11 drift | 53.5 → 43.4 s (−19%) |
| Incremental Mass Rewritten, 6 made-up states | an old break_eternity | 3 identical, 3 differ | 2.58 → 3.00 s (+16%) |

- In DodecaDragons the library's share fell from 998 to 629 ms, but the page is the larger part.
- IMR got slower. 40% of its time was a scan of the save with `for (k in number)`, which visited MetaNum+'s 426
  methods. They are no longer enumerable; before that it was +55%. In two of the three states that differ it is
  `0^^1.5` (below); the third is a difference in the 9th digit of an exponent.
- No public IMR saves were found, so its states are generated. Real late saves are untested.

**Games written for break_infinity** (Antimatter Dimensions) need more than compat, with break_eternity as well:
`log10()`, `ln()` and the other logarithms return plain numbers there, `sign()` is a method, `Decimal.MAX_VALUE` and
`NUMBER_MAX_VALUE` exist, and `NaN.max(1)` is 1. A NaN is also not always recovered from: three old saves in the bank
have no `dilation.totalTachyonGalaxies`, so the game computes `1.2^NaN` once. With break_infinity it recovers; with
MetaNum+ the NaN spread, and one save hung in the game's random sampler. With the field set to 0 all three are identical.

## Size

| file | minified | gzip |
|---|---:|---:|
| `dist/metanum-plus.min.js` (everything) | 398 KB | 130 KB |
| `dist/metanum-compat.min.js` | 14 KB | 6 KB |
| break_eternity.js 2.2.2 (`break_eternity.min.js`) | 48 KB | 13 KB |
| DodecaDragons' break_eternity copy (unminified) | 105 KB | 22 KB |

## break_eternity issues found along the way

Checked against 2.2.2 (2026-12-17) unless noted; a draft report is in the MetaNum+ roadmap.

- `affordArithmeticSeries` floors the closed-form root with no check, so it comes out one short
  when the resources equal a total cost exactly: `(403, 100, 7, 14)` gives 1, but buying 2 costs
  198 + 205 = 403. About 6.7% of exact-boundary cases with integer prices undercount; none
  overcount. With 0 resources and some already owned it returns −1 (`(0, 100, 7, 14)`). Older
  copies (DodecaDragons', IMR's) also undercount away from the boundary: `(599, 100, 7, 14)` gives
  1 there and 2 in 2.2.2. Issue #189 (fixed in 2.2.1) covered the geometric case only.
- 2.2.2's `slog` with the default 100 iterations costs about 0.1–0.26 ms per call at large
  heights. DodecaDragons calls it many times per tick, so it shows up in profiles.
- Older copies only: the `floor` / `ceil` and negative-`pow` bugs above (fixed in later releases).
