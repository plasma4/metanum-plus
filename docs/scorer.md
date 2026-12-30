# Number scoring (`metanum-scorer.js`): status and rewrite plan

`createScorer(segments)` maps values onto a Float64 score: each segment is a value range, a local
coordinate `func(x)`, and a score width (`weight`). `createDefaultScorer()` is one such curve from 0 to
`1ε100`. The generic `createScorer` machinery is sound. **The default curve is not**, and is due for a
rewrite (planned for mid-December 2026). This page records what is wrong, what the new curve should
do, and how to check it.

## Status (2026-12-30): `createBandScorer`, for review

`createBandScorer()` implements the target curve below and continues it to the largest value MetaNum can
hold; `tools/score-demo/index.html` shows it. Tests: `test_scorer.js`. `createDefaultScorer()` is unchanged
until the bands are agreed.

```js
const bands = MetaNum.createBandScorer();
bands.score("1e100");         // 10.38
bands.fromScore(23.7);        // a number: every score from 0 to 100 has one
bands.fromScore(100);         // the largest layer
```

| Score | Values | Coordinate (steady progress) |
|---|---|---|
| 0–10 | 1 to 1e10 | digits: `log10 x` |
| 10–20 | 1e10 to F10 | tower height: `slog x` |
| 20–30 | F10 to F1e10 | digits of the height: `log10(slog x)` |
| 30–40 | F1e10 to N10 = `10{10}10` | arrow level: `L(x)` below |
| 40–50 | N10 to `10{1e10}10` | digits of the level: `log10 L(x)` |
| 50–60 | to about `10{ω+1}10` | how often `10{ω}y` is nested: x = Aa(Aa(…y)), y from the bands before |
| 60–70 | to about `10{ω²}10` | ordinal level: `log10 e` for x = `hardy(10^e)` |
| 70–80 | to about `10{ω^ω}10` | ordinal level, as before |
| 80–90 | to a tower of 9 ω | height of the ordinal tower: `slog n` for x = `hardy(n)` |
| 90–100 | to `ε9.007e15` | digits of that height |

- Above 60 the scale is Hardy-hierarchy style, not Hyper-E: `hardy(n)` reads the digits of `n` as an ordinal
  (`10^k` is `ω^k`), so one ordinary number indexes every ordinal level, and `10^n` is one more layer. It never
  decreased in the ranges scanned. Hyper-E past `#` needs a separate extension for each ordinal level.
- Values up to 1 score 0. From 50 up `score()` searches, about 10 ms; below that it takes microseconds.
- **Straight by default.** `{ curve: true }` makes the rate equal on both sides of the first four joins, but the
  average rates differ by factors of 23 to 400, so each band then starts at three times its average rate and
  ends at 0.9 to 12 percent of it. F1e6 scores 29.1 of 30 that way and 25.6 with straight bands. To a player
  that reads as a pulse in every band; the straight version is steady with a change of pace at each ten.
- The same scale is the fuzzer's value generator: a random score is a random value, and all sizes are equally
  likely. About 80% of the values from scores 0 to 50 have a fraction in their first entry, and 96% above.
  See [fuzzing.md](fuzzing.md).

## Measured defects of the default curve

From `npm run fuzz:scorer` (`node test_fuzz.js --scorer --seed=7 --n=800`, 2026-12-14):

| Defect | Where | Measured |
|---|---|---|
| **Decreases** (larger value, smaller score) | `Aa100` scores 38.75, `1ε1` scores 37.25, although `Aa100 < 1ε1`; 10{k}10 for k ≈ 21..30 | 40 decreases on the 10{k}10 ladder, 70 out-of-order pairs among random values |
| **Flat runs** (value rises, score does not) | G segment: `func` reads the integer `array[0][2]`, so 10↑↑↑h is a staircase; everything from G10 to about J10 scores exactly 35 | 386 of 400 steps flat on 10↑↑↑h (h 2..10); 317 of 400 on 10{k}10 |
| **Jumps** | 10↑↑h (h 2..100): 6.2 points in one step; 10↑↑↑h: 1.5; 10{k}10: 2.25 | a 0.25 limit is exceeded on 4 of 6 ladders |
| **Inverse off** | `score(fromScore(s))` in the G and ordinal segments: `invFunc` rounds the height and returns fixed points (`GRAHAMS_NUMBER`, `Aa100`) | up to 6.9 points off in a 5-point segment |
| **Kinks** | each segment is scaled on its own, so the rate of score gain changes abruptly at 1e10, 1e1000, F100, G10 | visible as slope ratios far from 1 across joins |

The first three segments (0..1e10, 1e10..1e1000, 1e1000..F100) are monotone with exact inverses. The
problems are from F100 up.

## What "continuity" means here

1. **Monotone**: a larger value never gets a smaller score. A higher value with the *same* score is
   allowed only where the library itself cannot tell the values apart (representation-level absorption).
2. **No jumps**: along any dense ladder of values (a fine step in a height, level, or ordinal
   parameter), the score changes by a small amount per step. No staircases (long flat runs) either.
3. **Curved**: the *rate* at which the score grows changes gradually, including across region
   boundaries. A value growing at a steady pace in its natural coordinate should not suddenly speed up
   or stall on screen.

## Target curve (first sketch, 2026-12-14)

| Value range | Score | Natural coordinate |
|---|---|---|
| 1 → 1e10 | 0 → 10 | `log10 x` (one point per digit) |
| 1e10 → F10 (10↑↑10) | 10 → 20 | super-logarithm `slog x` (2 → 10) |
| F10 → F1e10 (10↑↑1e10) | 20 → 30 | `log10(slog x)` (1 → 10) |
| F1e10 → N10 (10{10}10) | 30 → 40 | arrow level plus height (below) |
| above N10 | to be decided | level, then ordinal coordinates |

Open choice: "nine letters after F" would be O10 = 10{11}10. N10 = 10{10}10 is eight letters after F.
Values below 1 (sub-unit, 0) need a rule too, e.g. score 0, or negative scores mirroring `log10`.

### A coordinate that works for every arrow level

`10{k}10 = 10{k+1}2`, so any value between 10{3}2 and 10{K}10 can be written as `10{k+1}h` with
`2 ≤ h ≤ 10` and a unique whole `k`. Define

    L(x) = k + log(h / 2) / log(5)        (0 ≤ fraction < 1)

`L` rises by exactly 1 per level, is continuous where levels meet (h = 10 at level k is h = 2 at level
k + 1), is monotone wherever `arrow(k)(h)` is monotone in h, and inverts exactly:
`x = 10{k+1}(2 · 5^(L − k))`. Tetration is the k = 1 case and lines up with `slog`. The same idea
extends to ordinal levels through their fundamental sequences, which is the hard part.

Since 2026-12-14 the pieces exist. `MetaNum._arrowCoordinate(x)` (core) returns `{ level, height }`
for any value made of finite arrow levels, so `L(x)` needs no bisection. `L(x) + 1` is PsiCubed2's `J`
argument, and the notation builder prototype (`metanum-notation.js`, `psiState` / `psiCoordinate`)
carries the same coordinate through the ordinal levels below ω² as the letters K, L, M, N, checked
against 42 published values. See [notation-builder.md](notation-builder.md) and the "Notation" section
of [roadmap.md](roadmap.md).

### Smoothing the rate (the "curve")

Linear maps from each region's coordinate to its score range are continuous but have kinks: the slope
jumps at 1e10, F10, F1e10. Two ways to curve it:

- **One global coordinate, then a monotone spline.** Build `G(x)` from the coordinates above so it is
  continuous and increasing everywhere (for example `G = log10 x` up to 1e10, then `10 + slog`-based,
  then `L`-based). Then map `G` to the score with a monotone cubic (PCHIP, Fritsch–Carlson) through the
  knots in the table. PCHIP is monotone by construction and has a continuous slope at the knots. Any
  kink left *inside* `G` at a region boundary gets a knot placed on it, so the spline can absorb it.
- **Blend windows.** Keep the per-region formulas and cross-fade neighbours over a short window with a
  smoothstep weight. This is simpler, but it is monotone only if the two formulas are close inside the
  window, so check it numerically.

Either way, the inverse `fromScore` must be exact (spline inverse by bisection or closed form, then
`G⁻¹`), because `sampleGrid` and game-balance curves depend on it.

## Acceptance checks

`npm run fuzz:scorer` must report no failures for the new default curve:

- `scorer.monotone` (dense ladders) and `scorer.monotone.random` (random values sorted by `cmp`): no decreases;
- `scorer.jump`: no ladder step above `--max-jump` (default 0.25 points);
- `scorer.flat`: under 5% of ladder steps flat;
- `scorer.inverse`: `|score(fromScore(s)) − s| ≤ 1e-6` over the whole range.

Add a ladder there for every new region (the `ladders` table in `scorerMode`). Add a slope check
across each knot once the curve exists (for example, the ratio of mean slopes on either side within 1.5×).
