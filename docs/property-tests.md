# Property tests (`test_properties.js`)

`test_mixed.js` checks chosen inputs against chosen outputs. `test_properties.js` checks rules that
must hold for *every* input, over families of generated values. One new rule is tested on every
family, and one new family is tested against every rule, so coverage grows by multiplication.

```bash
npm run test:properties                 # core, then MetaNum+; prints failures and a summary per group
node test_properties.js --impl=plus     # the MetaNum+ class (metanum-plus.js) instead of core
node test_properties.js --verbose       # also print each PASS and XFAIL line
node test_properties.js --only=mono     # groups whose id contains "mono"
node test_properties.js --lib=../other  # test another build (a folder with metanum.js)
node test_properties.js --update-known  # rewrite the known-failure list from this run
```

Each run is about 38,000 assertions in about 11 seconds and prints the same `PASS | …` / `FAIL | …` /
`ERROR | …` lines and final `GATE` line as `test_mixed.js`.

## What is checked

| Group | Rule |
| --- | --- |
| `valid` | No family member is NaN or throws. Infinity is allowed (it is the documented ceiling). |
| `mono` | Each family is non-decreasing in its parameter. |
| `cmp` | `cmp` is antisymmetric and agrees with `lt`, `gt`, `eq`. |
| `roundtrip.json` | `fromJSON(toJSON(x))` is `x`, through JSON text. |
| `roundtrip.string` | `MetaNum(x.toString())` is `x` to the printed precision, and printing it again gives the same string. |
| `map.mono` | Increasing functions (`log10`, `sqrt`, `x^2`, `10^x`, `fact`, `slog`, …) keep a family in order. |
| `map.bound` | `f(x) >= x` or `f(x) <= x` wherever that is true mathematically. |
| `inverse.elementary` | `10^log10(x)`, `sqrt(x)^2`, `tetr(slog(x))`, … return `x`. |
| `inverse.hyperlog` | `hyper_log(10)(k)` undoes `arrow(k)(h)`. |
| `inverse.ordinal` | For each named level, the log inverse returns a height that reproduces the value (and the height itself at whole heights); the root inverse returns the base, for levels that store one. |
| `identity.arrow` | `a{k}1 = a`, `a{k}2 = a{k-1}a`, `a{k}(h+1) = a{k-1}(a{k}h)`, and `a{k}f = a^f` for `0 < f < 1`. |
| `identity.successor` | `x{α+1}(y+1) = x{α}(x{α+1}y)` for the named successor levels. |
| `identity.limit` | `aperiote` agrees with the arrow count at whole heights. |
| `exact.small` | `+`, `-`, `*`, `^` below 2^53 match JavaScript numbers. |

"Is `x`" means equal at representable precision: the same stored value, or two plain doubles within a
relative tolerance, or the same structure with only the bottom mantissa `array[0][0]` differing
within that tolerance. Equal neighbours are allowed in `mono`: far up, two different inputs can share
one stored value. A *decrease* never is.

## Families

A family is a list of values in increasing mathematical order, built by one expression:

- `plain`, `exp`: ordinary numbers and E-towers, with points on both sides of 1e10, 2^53 and 1e16;
- `tetr`: `10^^h` for h from 0.25 to 1e300, including every eighth up to 6;
- `arrow<k>`: `10{k}h` over h, for k from 3 to 1e6 (dense around `maxCols` = 20 and `maxCols + maxRows`);
- `arrowsAt<h>`: `10{k}h` over k; `fracArrows(<y>)`: `10{k}y` over fractional k;
- `<op>(<base>)`: each of the 35 named levels from `aperiote` (ω) to `epsilonate` (ε₀), over y, for bases 3, 10, 100 and 1e20;
- `hardy`.

To add one, add an entry to `FAMILIES`. Every group that loops over families picks it up.

## MetaNum+

`--impl=plus` runs every group against `metanum-plus.js`. MetaNum+ values store a compact tier, so
the suite compares them through `toJSON()` (the same `{sign, array, layer}` shape as core). The plus
run has its own list, `test_properties.plus.known.json`, and is part of `npm run test:plus`.

A rule MetaNum+ fails that core passes is a MetaNum+ bug or a core bug that only shows up with
`MetaNum` arguments (MetaNum+ hands core `MetaNum` values, never plain numbers). The first run found
one: `10{k}(MetaNum(0.5))` for k > 20 (upstream #65).

## Known failures

`test_properties.known.json` maps an assertion id to the reason it fails today. A listed assertion
that fails prints `XFAIL` and does not fail the gate. A listed assertion that **passes** prints
`XPASS` and does fail the gate, and so does an entry that matches no assertion, so the list cannot
go stale. `roundtrip.string` is listed per family (`"roundtrip.string arrow50 *"`): the entry covers
every failing member and goes stale only when the whole family passes.

When a fix makes assertions pass, run `--update-known` and commit the smaller list with the fix.
The reasons come from the `REASONS` table in the test file; an id no rule matches is written as
`unclassified`, which is the cue to add a rule or open an issue.
