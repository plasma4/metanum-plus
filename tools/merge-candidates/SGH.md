# SGH engine (merge candidate)

Convert between ordinals and MetaNum values through the slow-growing hierarchy (SGH) at a base b:

```
g_0(b) = 0      g_{α+1}(b) = g_α(b) + 1      g_λ(b) = g_{λ[b]}(b)   for a limit λ
```

λ[b] is the b-th member of λ's fundamental sequence (the standard list of smaller ordinals that climbs
to λ). At base 10 the result is "write the ordinal, then read every ω as 10".

| File | What it does | Range |
| --- | --- | --- |
| `sgh.tmp.js` | MetaNum+ front end: takes and returns MetaNum+ values, one cached evaluator per base | everything below |
| `sgh-engine.tmp.js` | ordinal → value and value → ordinal, two-argument Veblen φ(λ, η) | below Γ₀ |
| `sgh-veblen.tmp.js` | ordinal → value for φ with any number of arguments, and with ordinal positions (`φ(1@ω)`) | below the large Veblen ordinal; exact while MetaNum can store the value |
| `sgh-inverse.tmp.js` | value → ordinal for any MetaNum value | up to MetaNum's ceiling |
| `sgh-literal.tmp.js` | the first engine: the recurrences evaluated step by step | up to 19 arrows; a test oracle, not for merging |
| `SGH-TABLE.md` | 179 rows of ordinal, stored value, MetaNum print, FGH level | made by `make-sgh-table.cjs` |

The engine files are factories that take a MetaNum constructor with the plain array representation
(`MetaNum.Core`, i.e. `metanum.js`). They build arrays directly. MetaNum+ tier-0 values have no
`array`, so `sgh.tmp.js` converts at the boundary (`toCore()` in, `MetaNum.fromCore()` out). In a
browser the globals are `makeSGH`, `makeSGHEngine`, `makeSGHVeblen`, `makeSGHInverse`.

```js
const MetaNum = require('../../index.js');
const SGH = require('./sgh.tmp.js')(MetaNum);

// ordinal → value
SGH.g('z_0').value;                     // 10↑↑↑12 (base 10 is the default)
SGH.g('phi(1,0,0)').value;              // Γ₀: [[1e10, 8], [9, 0, 1]] in the core representation
SGH.g('phi(1,0,0,0)').value;            // the Ackermann ordinal
SGH.g('phi(1@w)').value;                // the small Veblen ordinal, level ω^9 at base 10
SGH.g('phi(1@w*2)');                    // { value, marker: true, note }: level ω^19, a lower bound
SGH.g('w^w', 3).value;                  // 27

// value → ordinal
SGH.read(MetaNum(10).tetr(10));         // { text: 'ε_0', kind: 'exact', fgh: 'f_3(10)', trunc: false, ord }
SGH.read(MetaNum(10).expande(10.5));    // { text: 'Γ_0 + …', kind: 'counts', fgh: 'f_{ω+1}(11)', trunc: true }
SGH.read(MetaNum(10).iterate(10));      // { text: 'φ(9@ω, 9@9, …)', kind: 'counts' }: position 10 is written ω
SGH.read(MetaNum.epsilonate(10, 3));    // { text: 'φ(1@(ω,0,0))', psi: 'ψ(Ω^(Ω^(Ω^2·ω)))', kind: 'level' }
```

## Notation

Cantor normal form plus the Veblen function. Input accepts
`w ω e_x ε_x z_x ζ_x eta_x η_x G_x Γ_x phi(a,b) phi(a,b,c,…) phi(a@p, …) SVO φ(…) psi(…) ψ(…) + * ^`, and Ω as `W` or `Omega` inside ψ.
Everything has a plain spelling: `SGH.plain('ψ(Ω^2·3 + ε_0)')` is `psi(W^2*3 + e_0)`, and `parse` reads both.

- φ(0, η) = ω^η, φ(1, η) = ε_η, φ(2, η) = ζ_η, φ(3, η) = η_η.
- φ(1, 0, η) = Γ_η. φ(1, 0, 0, 0) is the Ackermann ordinal.
- Any argument may be any ordinal of the notation: `phi(w^2, 0)`, `phi(e_0, 0)`, `phi(G_0, 1, 0)`.
- **Positions with @.** `phi(a@p)` puts a at position p. Positions count from the right and the last
  argument is position 0, so φ(1@2) = φ(1, 0, 0) = Γ₀ and φ(1@n) is 1 followed by n zeros. Several
  can be given: `phi(1@w, 3@2, 5)` (a bare last item is position 0).
- **A position may be an ordinal.** φ(1@ω) is the *small Veblen ordinal* (SVO): the limit of
  φ(1@1), φ(1@2), φ(1@3), …, that is, of adding arguments. Then φ(1@ω, 1) is the next ordinal closed
  under every finite position, φ(2@ω), φ(1@(ω+1)) (the first fixed point of x ↦ φ(x@ω)), φ(1@ε₀),
  φ(1@φ(1@ω)), and so on. The limit of φ(1@φ(1@…)) is the *large Veblen ordinal* (LVO), the first
  P with φ(1@P) = P. The notation ends there, as the two-argument one ends at Γ₀.
- Past the LVO a position is no longer a countable ordinal. It is written as a list: φ(1@(1,0)) is
  the LVO itself ("position Ω"), φ(1@(1@ω)) = ψ(Ω^Ω^Ω^ω). `parse` takes these as ψ only; the inverse
  prints them as names for MetaNum's layers (below). This is the convention of the googology
  Discord's "OCFs up to ε_{Ω+1}" table; ψ(Ω^(Ω^p·a + …)) = φ(a@(1+p), …).

The reader writes ordinals in base b: at base 10, level 20 comes back as `φ(ω·2, 0)`, not `φ(20, 0)`.
Both have the same value. g is only increasing along ordinals written this way.

## ψ for every ordinal

ψ is an *ordinal collapsing function*: it turns an expression in the large symbol Ω into a countable ordinal. This is
Buchholz's ψ₀, and it makes sense from the first number on:

| Number | φ | ψ (`read(x).psi`) | one ψ (`near(x)`) |
| --- | --- | --- | --- |
| 1 | 1 | ψ(0) | ψ(0) |
| 10 | ω | ψ(1) | ψ(1) |
| 316 | ω^2·3 + ω + 6 | ψ(2)·3 + ψ(1) + 6 | ψ(2.499) |
| 10^10 | ω^ω | ψ(ω) | ψ(ψ(1)) |
| 10↑↑10 | ε₀ | ψ(Ω) | ψ(Ω) |
| 10↑↑↑10 | ζ₀ | ψ(Ω^2) | ψ(Ω^2) |
| 10{ω+1}10 | Γ₀ | ψ(Ω^Ω) | ψ(Ω^Ω) |
| 10{ω^ω}10 | φ(1@ω) | ψ(Ω^Ω^ω) | ψ(Ω^Ω^ω) |

(The last three rows are levels. The number itself is a little below g of the ordinal, 10↑↑↑12 for ζ₀, so `read` gives something just
under it; from 10{ω^ω}10 on MetaNum stores no difference.)

- `read(x).psi` is exactly the ordinal of `text`, rewritten: ε_(ζ₀+1) is ψ(Ω^2 + Ω), φ(1@(1,0)) is ψ(Ω^Ω^Ω). Both get long.
- `near(x)` is short and moves evenly, with a fraction. **Ordinals have no fractions**, so this is an interpolation, the one
  MetaNum uses: 10^a is ψ(a), 10{1+k}10 is ψ(Ω^k), and Ω counts as 10 in the digits of k. Base 10 only.
- **Which ψ.** In Madore's ψ, also common, ψ(0) is ε₀, and nothing smaller has a name. Buchholz's starts at 1, so it is the
  one that fits small numbers. ψ(Ω) = ε₀ here is ψ(0) there. From ζ₀ = ψ(Ω^2) here and ψ(Ω) there, both have the same shape.
- `g('psi(W^2+W)')` takes ψ as input. Below the large Veblen ordinal ψ(Ω^Ω^Ω) it is computed like any φ. From there on MetaNum
  stores levels only, and the result is the marker of the first term's level, `{ marker: true }`: a lower bound, with the
  next level as the upper one. `(W^)^312 w` is Ω^ 312 times in front of ω.
- ψ(Ω^(Ω^p·a + …)·(1+η)) = φ(a@(1+p), …, η) as long as no larger fixed point lies below. Past one, Z = ψ(A), it is
  ψ(A + Ω^…·δ) with η = Z + δ. `psiArgument` and `fromPsi` in `sgh-veblen.tmp.js` go both ways.

No agreed "#" extension of the Veblen function was found (two user blogs use # or @@ for different things), so none is
implemented.

## The one idea: a term is a level and a count

MetaNum stores a number as "apply operator 10{level} count times", for a list of levels. An ordinal
term maps onto that directly:

```
φ(a_k, …, a_1, a_0, η)   ↔   the count of the operator 10{β},   β = ω^k·g(a_k) + … + ω·g(a_1) + g(a_0)
```

- φ(k, η): η counts applications of k arrows. φ(1, η) = ε_η counts exponentials, φ(2, η) = ζ_η counts
  tetrations.
- φ(a, b, η): η counts applications of level ω·a + b. Γ_η counts applications of 10{ω} (`aperiote`,
  the operator whose arrow count is its own argument: 10{ω}(y) = 10{y}10).
- One more Veblen argument is one more power of ω in the level. MetaNum's row `[count, a0, a1, a2]`
  is "apply 10{a0 + a1·ω + a2·ω²} count times", so the arguments are written into the row as they are.

### Why ζ₀ is 10↑↑↑12 at base 10

ζ₀ is the first fixed point of η ↦ ε_η. Its fundamental sequence is ε₀, ε_ε₀, ε_ε_ε₀, …, and ζ₀[10]
is ε nested 11 deep.

1. g(ε₀) = 10↑↑10: a tower of ten 10s. That is also 10↑↑↑2.
2. g(ε_η) = 10↑↑(10 + 9·g(η)). With η = ε₀ the height is 10 + 9·(10↑↑10). At that size the "10 +"
   and the "9·" do not change the stored number, so g(ε_ε₀) = 10↑↑(10↑↑10) = 10↑↑↑3.
3. Every further nesting applies 10↑↑ once more: ε_ε_ε₀ is 10↑↑↑4, and so on.
4. Ten nestings on top of ε₀ give 10↑↑↑12.

As an array: `[1e10, 8, 10]` = start at 10^10, apply 10^ eight times (10↑↑10), then apply 10↑↑ ten
times. In general g(ζ_η) is about 10↑↑↑(12 + 9·g(η)), and the same shape repeats one level up each
time: 12 comes from "b applications on top of the previous base, which already had height 2".

## How it computes

1. **g adds over sums.** g(α + β) = g(α) + g(β) for a Cantor normal form.
2. **One term is a level and a count.** g(φ(λ, η)) = S_L^N(start). L = g(λ) is the level; S_L is
   what one successor step of η does to the value; N counts those steps from the nearest fixed
   point below η (or from base(L) = g(φ(λ, 0))).
3. **Levels 0 to 2 use the literal rules**, because there the low-order parts of the number are still
   visible: S_0(E) = b·E; S_L(E) = y_b with y_0 = E+1, y_{k+1} = S_{L−1}^(y_k − E)(E);
   base(L) = y_{b+1} with y_0 = 0, y_{k+1} = S_{L−1}^(y_k)(base(L−1)).
4. **From level 3 the rules are counting.** S_L(E) = "apply b{L} (b−1) more times to E" and
   base(L) = "apply b{L} b times to base(L−1)". A level costs one array edit, so level 10¹⁵ is as
   cheap as level 5.
5. **A level beyond 2⁵³** (λ ≥ ε₀ at base 10) is MetaNum's ω row:
   g(φ(λ, η)) = max(10{ω}(g(λ)), g(η)). Nesting λ = φ(φ(…), 0) raises that row's count; b+1
   nestings is Γ₀[b].
6. **Several arguments** (`sgh-veblen.tmp.js`), with the level β now a list of digits:
   - successor level (a0 ≥ 1): one step of η is b−1 more applications; base(β) is b applications on
     base(β−1).
   - limit level (a0 = 0): one step of η is b more applications; base(β) is b applications on
     base(β with its lowest non-zero digit lowered by one). At β = ω^j the iteration starts from 0,
     which gives a count of b−1.
   - a digit beyond 2⁵³ cannot be stored as a level: the level rounds up to the next limit level and
     the digit becomes its argument. g(φ(1, λ, 0)) = 10{ω·2}(g(λ)), g(φ(λ, 0, 0)) = 10{ω²}(g(λ)).
   - a count beyond 2⁵³ moves up one level.
   - a position P that is an ordinal is the digit index g(P) − 1, because φ(1@ω)[b] = φ(1@b). So at
     base 10, φ(1@ω) is level ω^9 and φ(1@(ω+1)) is level ω^10. A position beyond 2⁵³ rounds up the
     same way a digit does: g(φ(1@P)) = 10{ω^ω}(g(P)).
7. **The inverse** (`sgh-inverse.tmp.js`) runs the same rules backwards from the top row: read the level
   and count, turn them into φ(level; η), then read what is below as η.

## What "accurate" means in each region

`read()` returns `kind`:

| kind | Region | What is read |
| --- | --- | --- |
| `exact` | below Γ₀ | every stored digit. Without `trunc`, g(ord) equals the value. |
| `counts` | Γ₀ up to level ω^19 (layer 0) | the top row's level and count exactly, and the rows below as far as they are stored. |
| `level` | layers | MetaNum stores a marker here, not digits. The reader names the level the marker stands for: `text` as φ with positions, `psi` with ψ and Ω. `ord` is null. |

"Exact" always means "equal at the precision a MetaNum stores": a bottom mantissa plus whole counts.
`trunc` means lower terms exist but are not stored in the number (shown as "+ …").

- **MetaNum keeps 20 rows.** Adding a row on top of a full value drops its lowest row. The reader
  tracks the lowest level that is stored and compares at that depth.
- **Past 2⁵³** a plain number is stored as 10^x and loses its last digits, so a level such as
  9.9·10¹⁵ can come back off by a few units.
- Far up, several ordinals share one stored value (φ(ε₀, 0) and φ(ε₀, 1), for example). The reader
  returns the simplest.
- **Numbers are written in base b, positions too.** At base 10 the 10th position is ω, so
  `iterate(10)` reads φ(9@ω, 9@9, …). At base 2 position 2 is already ω: g(Γ₀)(2) = g(φ(1@ω))(2), and
  the reader returns the larger ordinal.
- **A row holds 19 level digits**, so levels below ω^19 are stored exactly: at base 10 every position
  below ω·2. For anything higher `g()` returns `{ value, marker: true, note }`: the value is MetaNum's
  marker for the level (what `iterate` returns), and the true g is at least that.

### Layers: what a marker is taken to mean

A layer-1 value is read as **one operator 10{Λ}, Λ = Σ ω^(row level)·count, applied to the number in
the first row** (each further layer puts one more ω^ under Λ). This is how MetaNum's README defines a
layer and how `format()` prints one. MetaNum's own functions do not all agree with it:

- `iterate(iterate(1e20))` returns `[[20,1],[2,0,1]]`, using the count for "applied twice", while
  `expoiter(2)` (10{ω^ω·2}2) returns the same shape `[[10],[2,0,1]]`. (10{ω^ω})²(x) is far below
  10{ω^ω·2}(2).
- `cuboiter(3)` and `iteraperiate(y)` put level terms into the first row.
- So 10{ω^ω} applied twice has no MetaNum form, and neither does the large Veblen ordinal's value
  (10{ω^ω} applied 10 times, about 10{ω^ω+1}11). It lies above every `!Aa…` marker with count 1 and
  below `[[10],[2,0,1]]`.

- **A whole level gets its short name.** MetaNum stores 10{ω^ω}10 with the level expanded (`[[1e10,8,8,…]]`
  at layer 1, rows that read ω^9·8 + ω^8·8 + …). When the array is that of a whole level β, the reader names β:
  ψ(Ω^Ω^ω).
- **Any height is read in full** (since 2026-12-30; before, more than 4 layers read ψ(Ω↑↑(layer + 2)), one text
  for all of scores 95 to 96.25). Past 8 more ω^ they are counted: ψ((Ω^)^312 ω) is Ω^ 312 times, then ω.
- **10{ω↑↑6}10 is ψ(Ω^Ω^Ω^Ω^Ω^Ω^ω), not ψ(Ω↑↑7).** ψ(Ω↑↑7) is the limit of x ↦ ψ(Ω^Ω^Ω^Ω^Ω^Ω^x), and each
  round applies 10{ω↑↑6} once. So g_ψ(Ω↑↑7)(10) is about ten applications, 10{ω↑↑6 + 1}11, as Γ₀ is about
  10{ω + 1}11 and the LVO about 10{ω^ω + 1}11. MetaNum has no form for it: it lies between the neighbours
  10{ω↑↑6}10 and the next larger marker.
- The names are as fine as the marker. Whether 10{ω^ω}10 is just above or just below ψ(Ω^Ω^ω) depends on the
  fundamental sequence: φ(1@ω)[10] = φ(1@10) puts it above, ψ(Ω^Ω^ω)[10] = ψ(Ω^Ω^10) = φ(1@11) below.

### What is checked, and how

- **Below Γ₀:** two independent implementations (`sgh-engine.tmp.js`, `sgh-literal.tmp.js`) agree.
- **Γ₀ to the LVO:** each closed form is checked against the fundamental sequence it comes from,
  evaluated as a term: g(φ(1@ω)) = g(φ(1@b)), g(φ(1@ω, 1)) = g(φ(1@b, SVO+1)),
  g(φ(2@ω)) = g(φ(1@ω, 1@b)), g(φ(1@(ω+1))) = x ↦ φ(x@ω) nested b+1 times, at bases 10, 3 and 2. The
  values are also bracketed by MetaNum's operators: Γ₀ between `expande(10)` and `expande(11)`, the
  Ackermann ordinal between `megote(10)` and `megote(11)`, φ(1@(ω+k)) between `iterate(9+k)` and
  `iterate(10+k)`. There is no second implementation here.
- **Layers:** from ω^ω^10 up to 9 million layers, a larger number never gets a smaller reading, and no two of the about
  3,000 numbers tried share one.
- **FGH levels:** `SGH-TABLE.md` puts Γ₀ at f_(ω+1), SVO at f_(ω^ω), LVO at f_(ω^ω+1). The Googology Wiki's
  slow-growing hierarchy page lists the same four landmarks in array notation ({n,n,1,2},
  {n,n,1,1,2}, {n,n+2 (1) 2}, {n,n,2 (1) 2}). The table's last sections give the argument and where
  the f_(ω^ω^ω) figure for the LVO comes from (mixing ψ with Weiermann's ϑ).
- **Layer names** depend on MetaNum's own values, and several of those do not follow their
  definitions (written against MetaNum 2.2.1: `itermult` was issue #49, since closed; `cuboiter` and
  the levels above ignored fractional y then). Recheck these names after any change to those operators.

## Tests

```bash
node tools/merge-candidates/test-sgh.cjs          # 1,453 checks: sgh-engine.tmp.js against sgh-literal.tmp.js, ladders, readings at bases 2, 3, 10
node tools/merge-candidates/test-sgh-high.cjs     # 1,746 checks: several-argument and @ notation, a 68-ordinal ladder, fundamental sequences, operator landmarks, layer names
node tools/merge-candidates/test-sgh-plus.cjs     # sgh.tmp.js on MetaNum+ values
node tools/merge-candidates/make-sgh-table.cjs > tools/merge-candidates/SGH-TABLE.md
```

The first two take a path to another `metanum.js` build as an optional argument; by default they use
`MetaNum.Core` from `index.js`.
