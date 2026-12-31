# `1.000Ab9` and `1.000ε2` stand still (draft, 2026-12-31)

Nothing here is decided. `notation: "psicubed"` is built, the rest is not. All numbers are measured with prototypes, `createBandScorer()` and three decimals. "Stands for" is the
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

So `Ab` lacks a number to write, and ε writes the wrong one.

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

**A2. What PsiCubed2 does.** He met the same hole. {10, 10, 1} is 10^10, so his J would start there. He defined Jx as Gx below 2, which makes J1 = 10, and nothing is missing: the stretch
that is all `1.000Ab9` reads `1.005K9` to `1.3K9` in his letters. It is A with a published rule. For MetaNum: `Aa(x) = G(x)` for x from 1 to 2. Whole numbers stay (`Ab5` = `K5`), `1.5Ab9`
changes. Available without touching MetaNum: `notation: "psicubed"`, where no text up to ε2 stands for more than 0.06.

**C. Give the stretch less of the scale.** Hides the problem instead of solving it. Rejected.

## Possibilities for ε, without symbols

Base MetaNum writes `!`, `@`, `#`, `$` … here. `!X` is X with every 10 in its level turned into ω: from 10{ω}10 to 10{ω^ω}10. The order of the symbols has to be learned, they have no
meaning outside MetaNum, and `!Aa39` and `!2.000Aa39` are read as the same number though `format()` means two. So they are out. What could stand in their place:

| Score | now | 1: `P` goes on | 2: the level | 3: `ω[X]` | 4: FGH, 2 terms |
|---|---|---|---|---|---|
| 89.90 | `7.921P9` | `P9.899` | `10{ω^9×7.921}10` | `ω[3.140N8]` | `f_{ω^9×7+ω^8×9+…}(…)` |
| 90.03 | `1.000ε2` | `P10.001` | `10{ω^(ω×1.000)}10` | `ω[2.000Aa25]` | `f_{ω^ω+ω+…}(…)` |
| 90.10 | `1.003ε2` | `P10.064` | `10{ω^(ω×1.006)}10` | `ω[Aa4.230F5]` | `f_{ω^ω+ω^2×5+…}(…)` |
| 91.00 | `1.096ε2` | `P12.482` | `10{ω^(ω×1.248)}10` | `ω[2.216Ad4]` | `f_{ω^(ω+2)×3+…}(…)` |
| 92.40 | `2.164ε2` | `P145.997` | `10{ω^(ω^2×1.460)}10` | `ωω[1.332J7]` | `f_{ω^(ω^2+ω×4+…)×8+…}(…)` |
| 94.50 | `2.058ε4` | `Pe2.231e114` | `2.058ε4` | `ωωω[AbeAbe1.557Abe3]` | `f_{ω↑↑4.313}(10)` |
| Stands for | 0.086 | 0.042 | 0.050 | 0.020 | **0.012** |

**1. Let `P` go on.** Px is 10{ω^x}10 with the digits of x as powers of ω, so P12.5 is ω^(ω+2.5) and P100 is ω^(ω^2). It is one letter and one number, no new sign, and the number grows as numbers do.
PsiCubed2 stopped at P10, but his rule does not need to. `parse()` reads `P12.482` and `P100` today; past that some texts come back up to 0.04 of a score lower, because MetaNum stores fewer digits there.
From about P1e10 = `1.000ε3` on, ε is shorter.

**2. The level in full.** Exists: `layers: "ordinal"`. No key to learn, but long, and it crawls at the start like ε.

**3. The count of ω's in front.** `!X` with a sign that says what it does: `ω[X]` is X with ω for 10, `ωω[X]` twice. Always moves. X has names of three letters, which is no easier to read than the symbol was.

**4. FGH.** Exists: `notation: "fgh"`, `ordinals: { terms: 2 }`. Moves best. It is another notation, not a style of this one.

**5. BEAF's planar arrays.** `{10, 10 (1) 2}` is 10{ω^ω}10, and established. MetaNum's arrays do not go there, and what follows needs `(1)` several times over. Not measured.

## Recommended: nesting, for both

`Ab8(y)` for Aa applied 8 times to y, and `ε2(X)` for `!X`. Always the same sentence: *the count outside, the rest in full inside*. The caret form `Aa^8 y` (B) is out: it says the same, but has no end
mark, so two of them in a row (`Ac^3 Ab^8 4.2B`) have to be taken apart by the reader, and `^` already means a power.

| Score | now | nested |
|---|---|---|
| 59.05 | `1.000Ab9` | `Ab8(10.579)` |
| 59.15 | `1.000Ab9` | `Ab8(4.2266B)` |
| 59.97 | `9.000Ab9` | `Ab8(1.924M17)` |
| 61.70 | `10{{1}}2.085Ab7` | the same |
| 90.10 | `1.003ε2` | `ε2(Aa4.230F5)` |
| 90.30 | `1.016ε2` | `ε2(Ab2(3.807I7))` |
| 91.00 | `1.096ε2` | `ε2(10{{3}}4.345)` |
| 92.40 | `2.164ε2` | `ε2(10{ω^2×1.460}10)` |
| 93.00 | `5.789ε2` | `ε3(1.332J7)` |

Measured with a prototype: `Ab` stands for 0.004 of a score at most (0.112 now), ε2 for 0.020 (0.088 now). What is left of ε2 is `ε2(Ab4(10.000))`, where the prototype takes X from a text that has the
hole itself; a real one would take it from the value.

Rules that keep it from stacking:

1. At most two numbers: a count and what is inside. The inside has one level (`nesting: 1`).
2. The one exception is `ε2(Ab2(3.807I7))`, a short stretch. Without it the hole would be back, inside ε. The longest text is 32 characters.
3. Behind braces nothing changes. `10{{1}}2.085Ab7` stands for 0.004 at most there.

To build it: one option of `createFormatter`, `nested: true`, off by default, for `Ab` and ε together; `parse()` for both forms in every formatter; a test that each text over the whole scale reads back where it was.
`P` going on past 10 stays a good idea for `notation: "psicubed"`, which has no hole at `Ab` to fill. A2 stays the question for dlsdl/metanum, if the names themselves should change.
