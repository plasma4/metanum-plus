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
- Above 60 the coordinate is the level itself, read with ω = 10 (`ω·3 + 4.5` is 34.5, `ω²` is 100), so one
  ordinary number indexes every ordinal level and fractions move the value. Until 2026-12-30 it went through
  `hardy(n)`, which reads whole digits: levels up to ω^ω moved in whole-number steps.
- In the 50s each nesting starts with the values below `10{1e10}10`, which the score 0–50 already covers. They get
  3% of each step; without that the text ran through every notation again at 50, 51.3, 52.6 and so on.
- Values up to 1 score 0. From 50 up `score()` searches, about 10 ms; below that it takes microseconds.
- **Straight by default.** `{ curve: true }` makes the rate equal on both sides of the first four joins, but the
  average rates differ by factors of 23 to 400, so each band then starts at three times its average rate and
  ends at 0.9 to 12 percent of it. F1e6 scores 29.1 of 30 that way and 25.6 with straight bands. To a player
  that reads as a pulse in every band; the straight version is steady with a change of pace at each ten.
- The same scale is the fuzzer's value generator: a random score is a random value, and all sizes are equally
  likely. About 80% of the values from scores 0 to 50 have a fraction in their first entry, and 96% above.
  See [fuzzing.md](fuzzing.md).

## How precise it is

The score is one double. Largest `|score(fromScore(s)) - s|` over 600 scores per band (2026-12-30):

| Score | Error | How `score(x)` gets there |
|---|---|---|
| 0–50 | 7e-15 | a formula |
| 50–60 | 7e-15 | search for the score that gives x, about 1 ms |
| 60–100 | 1e-6 | a formula, then a search around it: the level read off a stored value can be 0.03 off |
| 100–110 | 1.5e-6 | a formula |

Until 2026-12-30 the band 90–100 had no search, and was up to 0.002 off just past 90, 91.25, 92.5 and so on.

**Promotion boundary** is our name for the point where a stored part passes 2^53 = 9.007e15 and MetaNum keeps its logarithm instead. The number of
digits then falls to about 14 (from 16) and starts to shrink again: a mantissa has 14.4 digits at e16, 9.9 at e1,000,000, 3.9 at e1e12 and none at e9e15.
Scores of these boundaries: 10.1003 (the number), 11.3503 (its exponent), then every 1.25 up to 20; 30.0058 (F), 31.1994 (G), 32.4365 (H) and every 1.25
or so up to 40; 50.0041 (`Aa`), 60.0389 (`Ab`), 61.1274 (`Ac`), 70.0033 (ω·2).
The *text* loses decimals much earlier and on purpose, at 10,000, 100,000 and 1,000,000 in the exponent or count (`gradualDecimals`), so that it never
shows a digit that is not stored. That is a **decimal step**: 10.76, 10.88 and 10.98, the same three 1.25 later, 23.34, 24.45 and 25.56 for F.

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
  neighbouring heights as one value (`epsilonate` with a fraction) and where a band covers a ladder in one step
  (Ab10 to Ab30 all score 60.000).
