# Number scoring (`metanum-scorer.js`)

`createScorer(segments)` maps values onto a Float64 score: each segment is a value range, a local
coordinate `func(x)`, and a score width (`weight`). `createBandScorer()` is the ready-made curve, from 1 to the
largest value MetaNum can hold. The older `createDefaultScorer()` (0 to `1ε100`) was removed on 2026-12-30: larger
values could score lower, whole stretches were flat, and its inverse was up to 6.9 points off.

## `createBandScorer`

`tools/score-demo/index.html` shows it. Tests: `test_scorer.js`, and `test_display.js` for the text at every score.

```js
const bands = MetaNum.createBandScorer();
bands.score("1e100");         // 10.38
bands.fromScore(23.7);        // a number: every score from 0 to 110 has one
bands.fromScore(110);         // the largest layer
```

| Score | Values | Coordinate (steady progress) |
|---|---|---|
| 0–10 | 1 to 1e10 | digits: `log10 x` |
| 10–20 | 1e10 to F10 | tower height: `slog x` |
| 20–30 | F10 to F1e10 | digits of the height: `log10(slog x)` |
| 30–40 | F1e10 to N10 = `10{10}10` | arrow level: `L(x)` below |
| 40–50 | N10 to `10{1e10}10` | digits of the level: `log10 L(x)` |
| 50–60 | to about `10{ω+1}10` | how often `10{ω}y` is nested: x = Aa(Aa(…y)), y from the bands before |
| 60–70 | to `10{ω+10}10` = `10{ω·2}10` | `n` of the level ω+n |
| 70–80 | to `10{ω·10}10` = `10{ω²}10` | `n` of ω·n |
| 80–90 | to `10{ω^10}10`, about `10{ω^ω}10` | `n` of ω^n |
| 90–100 | to a tower of 10 ω, `1ε10` | `n` of ω^^n |
| 100–110 | to `ε9.007e15` | digits of that height |

- 100 is a practical end for a game; the last band is only there so that every number has a score. The band to ω·2 was added on
  2026-12-30, and moved everything from ω² on up by 10.
- **Why ω·2 has a band although ω+1 to ω² looks small.** With ω read as 10 the levels ω+1, ω·2 and ω² are 11, 20 and 100, close together next to
  1e10 for ω^ω. But differences between levels say little: each step from ω+n to ω+n+1 is a whole new operation. What the bands go by is what is
  counted to 10: ω+n (adding), ω·n (multiplying), ω^n (powers), ω^^n (towers). Without the split one band would first add and then multiply.
- From 60 to 100 the coordinate is the level itself, read with ω = 10 (`ω·3 + 4.5` is 34.5, `ω²` is 100), so one
  ordinary number indexes every ordinal level and fractions move the value.
- In the 50s each nesting starts with the values below `10{1e10}10`, which the score 0–50 already covers. The end of a step,
  y = `10{L}10` with L from 10 to 1e10, is all the same argument one letter up, so it goes by quickly.
- Values up to 1 score 0. From 30 up `score()` searches, 1 to 5 ms; below that it takes microseconds. `fromScore()` takes 0.01 to 0.1 ms.

### The pace at every ten, and in every step

Each band counts something coarser than the one before. With a constant rate per band (`{ ramp: 0 }`, the only way until
2026-12-31) the numbers suddenly grow faster at every ten:

| Score | 10 | 20 | 30 | 40 | 70 | 80 | 90 | 100 |
|---|---|---|---|---|---|---|---|---|
| Pace after / before | 42 | 26 | 345 | 26 | 9 | 23 | 53 | 43 |

(The derivative of a coordinate that both sides have, such as the digits of the count at 30. At 50 and 60 the argument starts
at 10 again and goes through every smaller size, so the jump was larger still.)

- **The ramp.** A band starts at exactly the pace the band before ended with, and speeds up exponentially to its own over `ramp`
  points (3 by default, up to 9). Exponential means that the pace doubles again and again after the same time, which looks
  steady. The rest of the band makes up for the slow start: its pace is 22 to 32% above the average. F1e10 is at 30, `1.2e10`
  at 30.05 and `5e10` at 30.3; before, 30.014 was `F7.6e39` and 30.1 was `1.28F4`.
- **Why not slow down before the ten as well?** `{ curve: true }` did (until 2026-12-31). The slower side of a join then sets the
  pace for both, so each band started at three times its average and ended at 0.9 to 12% of it: a pulse in every band.
- **The steps inside 30–40 and 60–72.5.** `10{{8}}10` is where `10{{9}}h` begins, at h = 2. From there to `10{{9}}3`, which is
  `10{{8}}10{{8}}10`, the number is `10{{8}}y` with y from 10 to `10{{8}}10`: *every smaller number once more*. MetaNum's rule for a fraction,
  `Γ(n + f) = Γ₋₁ⁿ(10^f)`, goes down through every level below, and each of them multiplies the slope at f = 0 by another ln 10 or more. So with h as the
  coordinate y ran from 10 to `Ab3` in 1/100,000 of a level (67.777778 to 67.77814), and slowly from there. That is right for the numbers and
  looks like a jump. Now y has the first 40% of a step, on this same scale, with a pace that goes on from the step before and into the rest of this one, where h goes from 3 to 10.
- From `10{ω·4}10` up the text has no y in it, so the level's own fraction is the coordinate again.

To let a text glide to a new score, as `tools/score-demo` does, close the distance by the same share per time:

```js
shown += (goal - shown) * (1 - Math.exp(-dt / 140)); // dt: milliseconds since the last frame
element.textContent = bands.fromScore(shown).format();
```

- The same scale is the fuzzer's value generator: a random score is a random value, and all sizes are equally
  likely. About 80% of the values from scores 0 to 50 have a fraction in their first entry, and 96% above.
  See [fuzzing.md](fuzzing.md).

## How precise it is

The score is one double. Largest `|score(fromScore(s)) - s|` over 400 to 750 scores per stretch (2026-12-31):

| Score | Error | How `score(x)` gets there |
|---|---|---|
| 0–30, 40–50 | 1e-14 | a formula |
| 50–60 | 4e-14 | search for the score that gives x |
| 30–40, 60–110 | 4e-14 | an estimate from the stored level, then a search around it |

**Promotion boundary** is our name for the point where a stored part passes 2^53 = 9.007e15 and MetaNum keeps its logarithm instead. The number of
digits then falls to about 14 (from 16) and starts to shrink again: a mantissa has 14.4 digits at e16, 9.9 at e1,000,000, 3.9 at e1e12 and none at e9e15.
The styles that write out every level (`nesting: Infinity`) still change there. The default does not: it goes by round numbers, F from F5 on.
The *text* loses decimals much earlier and on purpose, at 10,000, 100,000 and 1,000,000 in the exponent or count (`gradualDecimals`), so that it never
shows a digit that is not stored. That is a **decimal step**.

## What "continuity" means here

1. **Monotone**: a larger value never gets a smaller score. A higher value with the *same* score is
   allowed only where the library itself cannot tell the values apart (representation-level absorption).
2. **No jumps**: along any dense ladder of values (a fine step in a height, level, or ordinal
   parameter), the score changes by a small amount per step. No staircases (long flat runs) either.
3. **Curved**: the *rate* at which the score grows changes gradually, including across region
   boundaries. A value growing at a steady pace in its natural coordinate should not suddenly speed up
   or stall on screen.

## Coordinates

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

## Acceptance checks

- `test_display.js` (gate): the text at every score from 0 to 110, read back by the README's rules, never steps down.
  `node test_display.js 50 60 0.001` checks a finer stretch and `--list` prints the texts.
- `test_scorer.js` (gate): no decrease and no tie from 0 to 110, and `score(fromScore(s))` close to `s`.
- `npm run fuzz:scorer` (exploratory): ladders of values. It still reports flat stretches where MetaNum itself stores
  neighbouring heights as one value (`epsilonate` with a fraction), jumps where a band covers a ladder in a few steps
  (`10^^h` from h = 2: the slow start gives the first 0.245 of a height 2.2 points), and where two values differ by less than a double
  can show (`10{ω+1}11` and `10{ω+1}11.24` both read `10{{1}}11.000`).
