# `1.000Ab9` stands still (draft, 2026-12-31)

Nothing here is decided or built. Measured with `createBandScorer()` and `format()`: between scores 50 and 60 each of
`1.000Ab3` to `1.000Ab9` stays for 0.112 of a score. Almost every other text changes within 0.002 to 0.012. The second worst is `1.000ε2`
with 0.086, which is only the slow start of the band at 90, not the gap below.

## Why

The letter rule is `αΓn = Pⁿ(α)`, with P the letter before. It joins up where `P(1) = 10`: `9.999G4` ends where `1.000G5` begins, since F(1) = 10.
`Aa(1)` is `10{1}10` = 1e10, not 10. So

    Ab9 is Aa⁸(10), and αAb9 for α just above 1 is Aa⁹(1) = Aa⁸(10^10)

and `Aa⁸(y)` for every y from 10 to 1e10 has no α. All of it is written `1.000Ab9`. More decimals do not help, and the values do grow. It is the same for every
letter that begins a limit level, and inside others (`10{{8}}1.000Ab3`).

## Three ways out

| Score | now | A: a new rule for α | B: say what y is |
|---|---|---|---|
| 59.040 | `9.959Ab8` | `9.959Ab8` | `9.959Ab8` |
| 59.050 | `1.000Ab9` | `1.006Ab9` | `Aa^8 10.579` |
| 59.080 | `1.000Ab9` | `1.075Ab9` | `Aa^8 21.818` |
| 59.100 | `1.000Ab9` | `1.243Ab9` | `Aa^8 386.804` |
| 59.120 | `1.000Ab9` | `1.403Ab9` | `Aa^8 67,982.9` |
| 59.150 | `1.000Ab9` | `1.579Ab9` | `Aa^8 4.227e9` |
| 59.155 | `1.007Ab9` | `1.592Ab9` | `1.007Ab9` |

**A. Close the gap in the rule.** `Aa(v) = 10^(2·5^v)` goes on below v = 0, and is 10 at v₀ = -log₅2 = -0.431. Let α from 1 to 2 stand for v from v₀ to 2,
`v = v₀ + (α - 1)(2 - v₀)`, and leave α from 2 to 10 as it is. Then every letter joins up, and texts keep their shape.
Against it: `1.5Ab9` becomes another number, in MetaNum and in PsiCubed2's convention that it follows, and in saved text. It has to be an upstream
decision, for `fromString`, `format` and the letter reader at the same time. The three numbers 10, 1e10 and `Aa(2)` are at 1, 1.589 and 2.

**B. Another text for the stretch.** No text changes its meaning and `M("Aa^8 387")` is read today. It is a third form in a place where the
others are letters or braces, about ten places in the whole scale, and `Aa^8 4.2e9` followed by `1.007Ab9` has to be learned. As an option of `createFormatter`
it touches nothing else.

**C. Give the stretch less room on the scale.** It is 11% of a step now. At 1% nobody sees it, but a number that grows at a steady pace then jumps
over it, and it does nothing for `format()` without the scorer.

Recommended: B as an option first (`limits: "count"`, off), and A as a question to dlsdl/metanum. If A is accepted, B goes again.
