# `1.000Ab9` and `1.000ε2` stand still (draft, 2026-12-31)

Nothing here is decided or built. All numbers are measured with prototypes, `createBandScorer()` and three decimals. "Stands for" is the
longest stretch of score during which one text does not change. Most texts change within 0.01.

## Where it happens

| Scores | Longest standing text | Stands for |
|---|---|---|
| 0 to 50 (`e`, `F` … `M`, `Aa`) | none | under 0.002 |
| 50 to 60 | `1.000Ab3` … `1.000Ab9` | **0.112** |
| 60 to 90 | `10{ω^2×1.003}10` | 0.012 |
| 90 to 91 | `1.000ε2`, then `1.011ε2` | **0.086**, 0.050 |
| 100 to 110 | none | 0.002 |

**J and K do not have it.** The rule is `αΓn = Pⁿ(α)`, with P the letter before. `9.999K4` ends where `1.000K5` begins only if `P(1) = 10`, and
`J(1) = 10{8}1 = 10`. That holds for every letter from F to M. They also nest already: `K6.998J3`, `F1.005e10`.

**`Ab` has a hole.** `Aa(1) = 10{1}10` is 1e10, not 10. `9.999Ab8` ends at `Aa⁸(10)` and `1.000Ab9` begins at `Aa⁸(1e10)`. No α exists for what is between, so
more decimals cannot help.

**`ε2` has no hole, but a bad ruler.** The number before ε is close to a logarithm of an exponent of the ordinal: `αε2` is about `10{ω^(ω×a)}10`, α = 1 + log₁₀(a).
Everything from ω^ω to ω^(ω×1.001) is `1.000ε2`, although the level goes from ω^ω through ω^ω+ω^2 and ω^ω×8 there. More decimals add zeros first.
They also show a separate bug: with four decimals or more the text goes backwards once, at score 90.0825 (`!Aa1e10` is `1.000434ε2` and the larger `!Aa1e25` is
`1.000249ε2`). The values themselves are in order, and three decimals do not show it. Nesting would not need this number at all.

So `Ab` lacks a number to write, and ε writes the wrong one. Nesting answers both: keep the outer count, and write what is inside in full.

## Possibilities for `Ab`

| Score | now | D: `(y)Ab8` | B: `Aa^8 y` | E: `Ab8(y)` |
|---|---|---|---|---|
| 59.04 | `9.959Ab8` | `9.959Ab8` | `9.959Ab8` | `Ab7(2.337N9)` |
| 59.05 | `1.000Ab9` | `(10.579)Ab8` | `Aa^8 10.579` | `Ab8(10.579)` |
| 59.12 | `1.000Ab9` | `(67,982.9)Ab8` | `Aa^8 67,982.9` | `Ab8(67,982.9)` |
| 59.15 | `1.000Ab9` | `(4.227B)Ab8` | `Aa^8 4.227B` | `Ab8(4.227B)` |
| 59.16 | `1.040Ab9` | `1.040Ab9` | `1.040Ab9` | `Ab8(35.353Sx)` |
| 59.25 | `2.008Ab9` | `2.008Ab9` | `2.008Ab9` | `Ab8(2.508F14)` |
| 59.97 | `9.000Ab9` | `9.000Ab9` | `9.000Ab9` | `Ab8(1.924M17)` |
| Stands for | 0.112 | 0.020 | 0.020 | **0.005** |

**E. Nest all the way.** `Ab8(y)` is `Aa⁸(y)`. y runs from 10 to `1.000N10` through all the forms the player already knows, and then the count goes up:
`Ab8(1.924M17)` → `Ab9(10.000)`. `Ab8(10)` is `Ab8`, so the bracket adds to the notation and contradicts nothing. It removes the `1.000Ab9` stretch and the slow
part near `2.08Ab9`, which D and B keep. Against it: two numbers to read, and the α form goes away for `Ab`.

**D. Let α run past 10.** The same rule, no change of form. It needs the brackets: `386.804Ab8` without them is already read as another number (its logarithm is
added to the count). The switch from `(4.227B)Ab8` to `1.007Ab9` is still there.

**B. Count the letters.** The one form that is read today, for plain numbers and `e`. `Aa^8 3.1F5` is NaN, so it cannot go past the hole.

**A. Change what α means.** Let α from 1 to 2 cover the hole too: `1.243Ab9` where E has `Ab8(386.804)`. One number, no new form. But `1.5Ab9` becomes another number in
MetaNum and in saved text, so it is an upstream decision.

**C. Give the stretch less of the scale.** Hides the problem instead of solving it. Rejected.

## Possibilities for ε

`!X` in MetaNum puts X one ω-step up: its 10s become ω. `1.000ε2` is `!1.000N10`, and `1.000ε3` is `@1.000N10`. X is an ordinary number that never stands still.

| Score | now | G: `!X` | G2: `ε2(X)` | H: `fgh` |
|---|---|---|---|---|
| 90.001 | `1.000ε2` | `!N4.416N4` | `ε2(N4.416N4)` | `f_{ω^ω+1}^9∘f_{ω^ω}^9∘…` |
| 90.03 | `1.000ε2` | `!2.000Aa25` | `ε2(2.000Aa25)` | `f_{ω^ω+ω+3}(…)` |
| 90.10 | `1.003ε2` | `!Aa4.230F5` | `ε2(Aa4.230F5)` | `f_{ω^ω+ω^2×5+2}∘…` |
| 91.00 | `1.096ε2` | `!Ah8.084Ah2` | `ε2(Ah8.084Ah2)` | `f_{ω^(ω+2)×3+…}(…)` |
| 92.40 | `2.164ε2` | `@1.332J7` | `ε3(1.332J7)` | `f_{ω^(ω^2+ω×4+5)×8+…}(…)` |
| Stands for | 0.086 | 0.019 | 0.019 | **0.011** |

**G. `!X`** exists: `layers: "symbols"`. But 2 of 365 texts read back as another number: `!2.000Aa39` is taken for `!Aa39`, which is 10{ω^39}10 by
decision 1 in [notation-semantics.md](notation-semantics.md).

**G2. `ε2(X)`** is the same thing with a visible count, and looks like E. New text, so it can have one meaning only and avoids that clash. The number after ε changes
meaning a little: at 92.40 the count is 3 where it is `2.164ε2` now, since `@` starts at `1.000N10` as well as at 10.

**H. The ordinal itself.** `hh` and `fgh` move best and say the most, but they are long and end in `…`. Both exist.

**I. A better ruler.** Keep `αε2`, but let α grow evenly from ω^ω to ω^ω^ω. Any choice is arbitrary and changes saved text, as A does.

What is left at 0.019 is `!1.000Ab5`: the hole of `Ab` inside ε. With E used inside as well it should go. Not measured.

## Recommended

E and G2 together, as one option of `createFormatter`: `nested: true`, off by default, for both places. The rule is one sentence: *the count
outside, the rest in full inside*. `Ab8(4.227B)`, `ε2(Aa4.230F5)`. `parse()` has to read both, and fuzzing has to show that it does, before it can become the default.
