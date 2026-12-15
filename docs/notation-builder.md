# Notation builder (`metanum-notation.js`): prototype

Status: prototype, 2026-12-14. Not exported from `index.js`, not in `dist/`, not committed.
Tests: `node test_notation.js`.

One config object gives a formatter and the parser that reads its output:

```js
const { defineNotation } = require("./metanum-notation.js");

const N = defineNotation({
  output: "unicode",                       // "plain" | "unicode" | "latex"
  digits: { sig: 4 },
  bands: [
    { below: 1e6,    codec: "plain" },
    { below: "ee10", codec: "scientific", style: "times" },
    {                codec: "letters", table: "psicubed" },
    {                codec: "engine" },
  ],
});

N.format(1234567);                 // "1.235×10⁶"
N.format("GGFF10");                // "H3.477"
N.parse("1.235×10⁶");              // MetaNum 1235000
N.parse("1.235 \\times 10^{6}");   // the same value: parse reads all three dialects
N.check();                         // { ok, checked, failures, unreadable }
N.describe();                      // one row per band with a sample
```

`format` accepts a number, a string the core reads, a core `MetaNum` or a MetaNum+ value. `parse`
returns a MetaNum+ value and throws on text it cannot read (it never returns 0 for unknown text).

## How it works

A notation is an ordered list of **bands**. Each band names a **codec** and the size `below` which it
applies. `format` takes the first band whose bound is above the value and whose codec can spell it; a
codec that cannot spell a value returns nothing and the next band is tried. `parse` normalises the text
to one canonical ASCII form (so `×10⁶`, `\times 10^{6}` and `x10^6` are the same input) and offers it to
each codec in band order.

A codec keeps its encoder and decoder next to each other and both read the same band options. That is
the point of the design: the two directions cannot be edited separately.

## Always run `check()`

`check()` formats about 80 values (every size class, every band edge, negatives, values below 1), parses
each text, formats again and reports:

- **fixed point**: `format(parse(format(x)))` is the same text;
- **order**: the parsed values never decrease along the ladder;
- **codec**: the text was read by the band that wrote it.

`failures` fails the check. `unreadable` lists text from the `engine` band, which is the fallback and
does not promise to read back.

The usual failure is a band edge the upper band cannot print. `ee6` is `F2.778151…`, which a 4-digit
letter band prints as `F2.778`. That is below `ee6`, so it reads back into the scientific band:

```js
defineNotation({ bands: [{ below: 1e6, codec: "plain" }, { below: "ee6", codec: "scientific" },
                         { codec: "letters" }] }).check();
// { ok: false, failures: [{ text: "F2.778", problem: "reads back as 8.047e995200" }] }
```

Put edges where the upper band is exact at its own precision: `ee10` is `F3`, `F10` is `G2`,
`{ arrow: [4, 10] }` is `J4`.

## Options

### Top level

| Option | Default | Meaning |
|---|---|---|
| `output` | `"plain"` | `plain` is ASCII (`x10^6`, `10^^3`). `unicode` uses `×`, `↑` and superscript exponents. `latex` writes KaTeX source (`\times`, `\uparrow`, `\frac`, `\{ \}`, `\#`, `{,}`) |
| `superscript` | on for `unicode` | `false` keeps `×10^6` in Unicode output |
| `times` | `x` / `×` / ` \times ` | the multiplication sign for `style: "times"` |
| `digits` | `{ sig: 4 }` | default digit rule, see below; every band can override it |
| `decimal` | `"."` | decimal mark |
| `group` | `{ mark: ",", size: 3, minDigits: 5 }` | digit grouping of whole parts; `false` turns it off |
| `bands` | plain < 1e6, scientific < ee10, PsiCubed letters, engine | see below |
| `small` | see below | values between 0 and 1 |
| `words` | `NaN`, `Infinity` / `∞` / `\infty`, `-#` | special values; `negative: "(#)"` gives accounting style |

### Digits

`digits` is a number (significant digits) or an object:

| Key | Meaning |
|---|---|
| `sig: n` | n significant digits (`1.235`, `12.35`, `123.5`) |
| `fixed: n` | n decimals |
| `trim: true` | drop trailing zeros (`1.5e6`, `1e6`) |
| `round` | `"nearest"` (default), `"floor"` (never show more than the value), `"ceil"` |

A value that rounds up to the next power carries (`9.996e8` at 3 digits is `1.00e9`). A whole number,
or a value that rounds to one, prints without decimals in the `plain` band and as a height, so the
text and its read-back agree.

### Values below 1 (`small`)

| Key | Default | Meaning |
|---|---|---|
| `style` | `"auto"` | `decimal` (`0.001230`), `scientific` (`1.230e-3`), `reciprocal` (`1/813.0`), or `auto` |
| `decimalUntil` | `1e-4` | auto: decimals down to this size |
| `scientificUntil` | `"1e-1000000"` | auto: scientific down to this size, the reciprocal form below it |
| `reciprocal` | `"1/#"`, `\frac{1}{#}` in LaTeX | template; `"1 / (#)"` and `"#⁻¹"` are read back too |
| `digits` | top-level `digits` | digits for the decimal form |

With a `fixed` top-level `digits`, give `small.digits` a `sig` rule: at two fixed decimals `0.001`
prints as `0.00`, which reads back as 0 (`check()` reports it).

Scientific text for small values uses the options of the first `scientific` band, so `1.5×10⁻⁷` and
`1.5×10⁷` always look alike. The reciprocal form writes `1/x` with `x` formatted by the bands above.

### Codecs

| Codec | Options | Sample |
|---|---|---|
| `plain` | `digits`, `integers: "rounded"` to apply `digits` to whole numbers too | `999,999` |
| `suffix` | `suffixes` (default `K M B T Qa Qi Sx Sp Oc No Dc`), `space` | `1.235M` |
| `scientific` | `style: "e" \| "E" \| "times"`, `engineering`, `mantissa` (digits, or `false`), `exponent: { group, plus, nestFrom }` | `1.235e6`, `1.235E6`, `1.235×10⁶`, `1.235 \times 10^{6}`, `123.5e21` |
| `arrow` | `style: "braces" \| "arrows"`, `maxArrows` (4), `canonical` | `10{4}3.477`, `10↑↑↑↑3.477` |
| `hypere` | `nested`, `canonical` | `E1#1#1#3.477`, nested `E1#1#(E1#1#3)#2` |
| `beaf` | `nested`, `maxNest`, `separator`, `canonical` | `{10, 3.477, 4}`, nested `{10, {10, {10, 3, 3}, 3}, 3}` |
| `letters` | `table: "psicubed" \| "metanum"`, `form: "lazy" \| "binary"` | `H3.477`, `3.000H3` |
| `engine` | `digits` | the base library's letter text for anything else |

Notes:

- **`scientific`**: an exponent at or past `exponent.nestFrom` (default 1e15, where the mantissa is
  below double resolution) is written by the notation itself and the mantissa is dropped:
  `e1.000e20`, `10^(1.000×10²⁰)`, `10^{1.000 \times 10^{20}}`. `engineering` keeps the exponent a
  multiple of 3 with a mantissa in [1, 1000).
- **`arrow` / `hypere` / `beaf`** share one coordinate, `MetaNum._arrowCoordinate`: the value is
  `10{level}height`. `canonical: true` keeps the height in [2, 10) by moving up a level (`10^^100` is
  `10{3}2.114`). `nested: true` asks the core for its exact text (`toHyperE()`, `toBeaf()`).
- **`letters`, `table: "metanum"`**: the base library's single letters, E to Z for 1 to 22 arrows.
- **`letters`, `table: "psicubed"`**: see the next section.
- **`engine`** is the last resort for ordinal rows and layers. Its text is not always readable
  (`F1.000F10` is not), which is why `check()` reports it separately.

A band's `below` is a number, a MetaNum, text the core reads (`"ee10"`, `"F100"`), or one of
`{ arrow: [level, height] }`, `{ psi: "K2" }`, `{ hyperE: "E1#1#5" }`, `{ beaf: "{10,5,3}" }`. Use the
object forms for values whose core letter text means something else (the core's `N` is 10 arrows;
PsiCubed2's `N` is the ω² level). Text the core cannot read is an error, not 0.

## PsiCubed2's letters

`table: "psicubed"` follows the published real-argument rules, so `J`, `K`, `L`, `M`, `N` mean what
they mean on the googology wiki, and the letters `I` and `O` are not used.

| Letter | Level | Integer value | Real-argument rule |
|---|---|---|---|
| E, F, G, H | 1 to 4 arrows | $`10\uparrow^{k} n`$ | $`X_k(x) = X_{k-1}^{\lfloor x \rfloor}(10^{x - \lfloor x \rfloor})`$ |
| J | ω | $`10\uparrow^{n} 10`$ | $`J(x) = 10\uparrow^{\lfloor x \rfloor + 1}(2 \cdot 5^{x - \lfloor x \rfloor})`$ for x ≥ 2, G below |
| K, L | ω+1, ω+2 | `{10,n,1,2}`, `{10,n,2,2}` | as F from E: K iterates J, L iterates K |
| M | ω·2 | `{10,10,n,2}` | the J rule one family up |
| N | ω² | `{10,10,10,n}` | $`N(a.b\ldots) = (a,\ 10 \cdot 0.b\ldots)\,|\,10`$: the decimal point separates two coordinates |

Formulas are KaTeX source; KaTeX is the renderer to use for them.

- Output is the universal canonical form: the argument is in [2, 10), and J starts at 4
  (`H10 = J4`). So `10{7}5` is `J6.569` and `10{100}10` is `K2.047`.
- `form: "binary"` writes a mantissa: `3.000H3` is `H(3 + log10 3)`, and on the diagonal letters J and M
  `5.000J6` is `J(6 + log5(5/2))`. N has no mantissa form.
- 42 published vectors are checked in `test_notation.js`, from `E2 = 100` to `N5.7 = (5,7)|10`,
  including `G4 = J2.4307`-style conversions, `K11 = L2.001423`, `{10,3,3,2} = M2.252` and
  `{10,3,1,3} = N2.0252`.
- The table stops at N10 (the ω² level). P has a published real-argument rule and is not implemented;
  Q and above are integer-only upstream. Values past N, layers, and a limit operation applied to a
  small non-integer go to the next band.
- The core's own ω-level operations use a different real-argument rule (`x{ω}y = x{y}y`, so
  `aperiote(2.43)` is not `J2.43`). The codec does its own arithmetic and only calls the core with
  whole or tower-sized arguments, where the two agree.

Sources: PsiCubed2's wiki blog posts "My Letter Notation", "Letter Notation Part II", "Part III" and
"Compact and Simple Rules for My Letter Notation (up to P)".

## Speed

Formatting is float arithmetic on the row counts: about 1 µs per value at every size. The base
letter engine takes 0.1 to 2.6 ms for values with a fractional height above tetration, because it finds
the letter argument by bisection on `arrow()` (see `docs/roadmap.md`).

## Not done

- P (ω² and up, four-entry ordinal rows), and Extended Hyper-E (`##`).
- Nested BEAF for ordinal rows (the core's `toBeaf()` throws for them).
- A seeded fuzz mode for `check()`, and wiring into `MetaNum.format` / `parseNotation`.
- The `engine` band reading its own text back.
