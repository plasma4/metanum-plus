# MetaNum+ (`metanum-plus`)

A faster, expanded fork of [MetaNum](https://github.com/dlsdl/metanum) for working with huge numbers up to $f_{\varepsilon_0}(9 \times 10^{15})$ and tiny numbers down to $1 / f_{\varepsilon_0}(9 \times 10^{15})$.

Based on [MetaNum](https://github.com/dlsdl/metanum) by dlsdl (with major contributions from Pixel5222, MarchBeta2087, and zwork). See the [original MetaNum repository](https://github.com/dlsdl/metanum) for full core documentation, math specs, and upstream fixes.

The goal with this is to rapidly develop changes and additional formatting/parsing options ("mega-formatter") and a set of performance improvements (using three simple numbers, `break-eternity` style, to represent numbers up to `F9e15`). This fork will effectively be "ahead" of MetaNum but may introduce "less wanted" features. Bug fixes will still be applied to `MetaNum`; not merging early also means I can use `MetaNum` as a reference and catch bugs in two places.

Note: This fork was built with substantial AI assistance.

## Changes vs base MetaNum

- Performance changes (more aggressive), using tiering with three simple numbers up to `10^^9e15` rather than a 2D array
  - Includes minimizing copies and other perf tricks, and during "absorption" (for example, `F100+1=F100`)
  - Focus on garbage collector and improvement of performance across a wide range of values and interactions
- Extra helper methods
  - Goal is to get better parity with break-eternity and OmegaNum, plus additional options like SGH/HH/FGH inverse/parsers under specific base (eventually will be converted to module)
- Potential TypeScript rewrite instead of JS(?)
- `createFormatter()` (in-progress)
- Exact `toString()` (matching Omega/ExpantaNum-style, goal is to support both PsiCubed and dlsdl notation)
- Number scoring (in-progress): custom system to help map range two numbers into small scores, meant to feel reasonably continuous, can be used to randomly sample numbers across a wide spectrum for bug-testing and sanity-checking
- Some edge-case bug fixes may be applied here more aggressively before MetaNum (clear fixes will be merged to MetaNum)

## Speed

Rough numbers in nanoseconds per operation, from Node 26 on an Apple M5 Pro. Each library runs in its own process, and each figure is the median of 9 runs; your machine and browser will differ. The "game tick" is `x = a.mul(1.05).add(b); if (x.gt(a)) x = x.sub(c); x.div(2)` with `a = 1e500`, `b = 1e498`, `c = 1e100`. Numbers are listed as MetaNum+ / MetaNum / break_eternity.js 2.2.2 / OmegaNum 0.8.0:

- Game tick: ~75 / ~180 / ~1,000 / ~7,000
- `1234.5 + 6789.1`: ~10 / ~18 / ~190 / ~480
- `1e500 * 1e498`: ~12 / ~17 / ~200 / ~1,200
- `1e500 ^ 1.5`: ~11 / ~50 / ~530 / ~950
- `10^^100 + 10^^95` (the smaller one is absorbed): ~7 / ~55 / ~75 / ~170
- Comparing those two: ~6 / ~30 / ~6 / ~10

So MetaNum+ runs about 1.5–8 times faster than MetaNum (the gap grows with the size of the numbers) and 10–50 times faster than break_eternity.js, apart from comparisons, which are about even. Run `node scripts/bench-libs.js` to check on your own machine (it tells you how to install the other two libraries), or open `bench-browser.html` for a quick browser comparison of MetaNum+ against MetaNum.

## Text

`toString()` is exact, `format()` is for display. `fromString()` reads both: letter text such as `3.000Ad98` or `BaBa1.020J2` gives the value back to the digits shown. Spaces, tabs and line breaks around a number are ignored.

```js
const x = MetaNum.from(10).tetrate(7.123456789);

x.toString();                         // "E^6 21.320203210531165"  every digit, reads back exactly
MetaNum.fromString(x.toString()).eq(x); // true, and the stored value is identical
x.toRoundedString();                  // "E^6 21.3202032"          the base MetaNum spelling

x.format();                           // "1.329F7"   letter notation, as in base MetaNum
x.format({ psiVariant: "lazy" });     // "F7.123"
x.format({ notation: "hypere" });     // "E1#7.123"  (E1#h = 10^^h)
MetaNum.format(1234567);              // "1.2346M"
MetaNum.format(1234567, { notation: "letter" }); // "1,234,567"
MetaNum.parseNotation("1.235M");      // 1235000, and "1.235 million" or "1235K" too
MetaNum.parseNotation("1/E1#100");    // reciprocal of 10^^100; "E1#100⁻¹" and "E1#100^-1" read the same
MetaNum.parseNotation("FG10");        // F(G10) = 10^^(10^^^10): letters apply in the order written
MetaNum.fromHyperE("hello").isNaN();  // true (base MetaNum returns a number for most text)
```

`toString()` writes the same kind of text as MetaNum (`0.5`, `E500.39794000867204`, `E^98 10000000000`, `FFFE^8 10000000000⁻¹`), just without rounding anything off. The largest values (levels with 11 or more ω's in a tower) and a few others can't be written exactly that way, so those come out as JSON instead; `fromString()` reads both. If you're using the core `metanum.js` directly, `toExactString()` does the same thing (its `toString()` still rounds, like upstream). `fromString()` (and `new MetaNum(text)`) also reads break_eternity.js's text: `1.5e500`, `ee1000`, `(e^7)1234`, and `eee-371` or `(e^7)-5` for reciprocals.

The formatter takes one options object ([written out in full below](#the-defaults-written-out)), either through `createFormatter(config)` or passed straight to `x.format(options)` / `MetaNum.format(x, options)`:

- `notation` (default `"auto"`) picks the style:
  - `auto` uses suffixes from a million on, then scientific, then letters as numbers grow
  - `words` writes the names out, `1.2346 million` and `1.5000 centillion`, up to `999.99 millinillion` (raise `sciCutoffExp` to go on)
  - `psicubed` has PsiCubed2's letters: `8.738J5`, `1.000K3`, `(1,4)|346.880`, `N5.7000`. See [PsiCubed2's letters](#psicubed2s-letters)
  - `suffix`, `scientific`, `psi`, `hypere`, `beaf`, and `arrow` force one style
  - `letter` uses letter notation for every value, with the levels as `layers` and `nesting` say
  - `metanum` writes the letters the way base MetaNum does, with every level, its symbols and a capital E: `Fb2.204Ej2`, `!2.000Aa2`, `%KK1.431K2`. It stands for `letter` with `layers: "symbols"`, `nesting: Infinity`, `gradualDecimals: false`, `exponentLetter: "E"` and base MetaNum's decimals, and you can still set each of them. The value shown is the same and only the rounding differs here and there: 1258.9 is `1,259` and not `1,258`
  - `hh` and `fgh` write the number in the Hardy or the fast-growing hierarchy: `H_{ω^3+ω×5+2.219}(10)`, `f_{3}∘f_{1}^5(12.219)`. `prss` writes the same ordinal as a primitive sequence, `(0,1,1,1,0,1)[12.219]`. `sgh` does it in the slow-growing one: `g_{ε_0}(10)`. See [Hardy, fast-growing and slow-growing](#hardy-fast-growing-and-slow-growing).
  - `full` prints the exact canonical string (`M0:1:98:10000000000` for `F100`)
- `precision` (default `3`) is the number of decimals shown, and `decimals` sets it by kind of number: `{ plain, suffix, scientific, letters, names, epsilon }`. Each is a number, a list by length or a function: `suffix: [4, 3, 2]` is the default, `1.2346M`, `12.346M` and `123.46M`. See [Decimals and commas](#decimals-and-commas).
- `significantDigits` (off by default) shows that many digits in all instead: with 4, `1.234K`, `12.35K` and `123.5K`. Digits before the point are never cut.
- `gradualDecimals` (default `true`) shows fewer decimals as a number gets longer (`1,234.57` and `12,345.7`, `1.568e9,999` and `1.57e10,000`, `2.919F9,999` and `2.92F12,345`). See [Decimals and commas](#decimals-and-commas).
- `mantissa` (default `true`) switches between `1.235F6` and `F6.091`, for everything or by kind of number: `"scientific"` keeps the mantissa in front of `e` only. See [Mantissa or not](#mantissa-or-not).
- `reciprocal` (default `"slash"`) is how "one divided by X" is written: `"slash"` gives `1/1.000F100`, `"power"` gives `1.000F100⁻¹`, and a function gives your own text. Ordinary small numbers stay `1.500e-5`. See [Your own functions](#your-own-functions).
- `exponentLetter` (default `"e"`) is the letter in front of an exponent: `1.500e50`, or `1.500E50` with `"E"`. See [Small e and capital E](#small-e-and-capital-e).
- `transform` (none by default) is a function that gets every finished text and the number, and can return another text. See [Changing the finished text](#changing-the-finished-text).
- `useCommas` (default `true`) groups digits everywhere: `1.57e12,345`, `3.16F12,345`, `E1#12,345.50`. BEAF arrays stay ungrouped, since a comma ends an entry there.
- `rounding` (default `"round"`) is `"floor"`, `"round"` or `"ceil"`, of the value, like `Math.floor`: the floor of -1.234 at two decimals is `-1.24`. See [Rounding](#rounding).
- `layers` (default `"braces"`) is how the levels from ω+1 up are written, where base MetaNum stacks names and symbols:
  - `"braces"` is BEAF up to ω², `10{{6}}4.472` and `{10, 2.587, 5, 6}`, then `10{ω^2×6.309}10`, and `2.858ε8` from ω^ω
  - `"omega"` has one letter for the level: `1.5500ω1`, `6.309ω2`, `2.858ε8`
  - `"names"` keeps MetaNum's names up to ω² and has ω from there: `7.594Ae346`, `6.161Bb19`, `6.309ω2`, `2.858ε8`
  - `"ordinal"` writes the level out from ω on: `10{ω×2+3}4.500`
  - `"symbols"` is base MetaNum's way (`Ac1.807Ac4`, `!IG8.194G1`), and `"epsilon"` the same with ε in place of the symbols (`5.040ε1`)

  See [Above the letters](#above-the-letters).
- `ascii` (default `false`) writes plain characters only: `10{w^2*6.309}10` for `10{ω^2×6.309}10`, `2.858eps8` for `2.858ε8`. `parse()` reads these whatever the setting.
- `nesting` (default `2`) is how many levels of a number are written. `2` shows at most two, `H1.000F9` or `10{{5}}10{{3}}4.400`, but never an array in an array. `1` has one letter or brace, `1.291I2`, and `Infinity` every level that is in the number, `GGFF3.763e1,189`. `oneLevel: true` and `oneLevel: false` are short for `1` and `Infinity`. See [How many levels](#how-many-levels).
- `nested` (default `false`) writes `Ab8(4.2266B)` and `ε2(10{{3}}4.345)`, the count outside and the rest inside, where `1.000Ab9` and `1.096ε2` hardly change. See [Above the letters](#above-the-letters).
- `beafStyle` (default `"array"`) is how `notation: "beaf"` writes levels: `"array"` gives `{10, 4.5, 2, 3}`, `"braces"` gives `10{{{2}}}4.500`.
- `suffixes` (default `["", "K", "M", "B", "T", "Qa", ...]` up to `Dc`) names each power of 1000 (see [Suffixes and reading them back](#suffixes-and-reading-them-back)). `"standard"` goes on to a centillion (`UDc`, `Vg`, `Ce`), and `"hyper"` too, with one or two characters each (`q`, `Q`, `Ud`, `C`). `suffixCutoff` is where they start, and anything below prints plainly: a million by default, so there is no `K`, and 1000 with a list of your own.
- `sciCutoffExp` (default `suffixes.length * 3`) is the exponent where suffixes give way to `e` notation.
- `eChainCutoff` (default `4`) is where towers get `F`: with 4 from F5 on, right after `eee9.999e9`.
- `ordinals` sets how long an ordinal gets in `hh`, `fgh` and `sgh`. See [Hardy, fast-growing and slow-growing](#hardy-fast-growing-and-slow-growing).
- `psiVariant` (default `"prefixed"`) picks the PsiCubed style: `prefixed` (`3.162F100`), `lazy` (`F100.500`), or run-length `rle` (`G{4}FFe{5}20`).
- `letter` overrides the letter engine's `FORMAT_OPTIONS` (`useCommas`, `sciThreshold`, ...) for this formatter only.

A misspelled `rounding`, `layers`, `beafStyle` or key of `decimals` is an error. The letter options `sciSignificantDigits` and `epsilonSignificantDigits` are now `sciDecimalPlaces` and `epsilonDecimalPlaces`, since they count decimals; the old names still work.

Values past tetration (pentation and up, ordinal levels) fall back to the base letter-notation engine whenever a notation has no way to write them, so they always show at their real size.

### The defaults, written out

This config does the same as `createFormatter()` with no options. Copy it and change what you need. You can also delete lines: anything you leave out keeps the value shown here. Lines starting with `//` are switched off. Remove the `//` and they replace the setting above them.

```js
const defaults = MetaNum.createFormatter({
  notation: "auto",          // plain, then suffixes, then e, then letters
  // notation: "scientific", // 1.235e6 instead of 1.2346M

  // How many digits
  precision: 3,              // decimals of every kind of number, unless `decimals` says otherwise
  decimals: {
    plain: 3,                // 12.346            (whole numbers show none: 12)
    suffix: [4, 3, 2],       // 1.2346M, 12.346M, 123.46M: by the number of digits in front of the point
    // suffix: 3,            // 1.235M, 12.346M, 123.457M
    scientific: 3,           // 1.568e50
    letters: 3,              // 1.235F6           F to Z, and towers like ee1,234.500
    names: 3,                // 3.950Aa275        Aa and later
    epsilon: 3,              // 3.000ε12
  },
  significantDigits: 0,      // above 0: this many digits in all, instead of the decimals above
  gradualDecimals: {         // fewer decimals as the number gets longer; false keeps them all
    after: 4,                // 1.568e9,999       all of them up to a 4-digit exponent
    step: 1,                 // 1.57e10,000       then one fewer per digit
    min: 0,                  // 2e1,000,000       down to none
    plain: true,             // 1,234.57 and 12,345.7 and 123,457
    epsilon: true,           // 1.23ε12,345 and 1ε1,000,000
    letters: true,           // 2.92F12,345, F12,345.47 and ee12,345.68: letters and towers
  },
  // gradualDecimals: (digits, decimals) => (digits > 6 ? 0 : decimals), // your own rule, by exponent length
  rounding: "round",
  // rounding: "floor",      // never shows more than there is: 1,999,999 is 1.9999M, not 2.0000M
  // rounding: "ceil",       // never shows less, for prices

  // Mantissa or not: 1.235F6 (true) or F6.091 (false)
  mantissa: { scientific: true, letters: true, names: true, epsilon: true },
  // mantissa: "scientific", // 1.500e50 keeps it, F6.091 and everything after does not
  // mantissa: (letter) => letter === "e" || letter === "F", // your own rule, by letter
  useCommas: true,           // 1.57e12,345, F1,234,568
  exponentLetter: "e",       // 1.500e50
  // exponentLetter: "E",    // 1.500E50
  reciprocal: "slash",       // tiny numbers, below about 1e-1,000,000,000: 1/1.000F100
  // reciprocal: "power",    // 1.000F100⁻¹
  // reciprocal: (x) => "1 / " + x, // 1 / 1.000F100, or any other text around x

  // Where each style starts
  suffixCutoff: 1e6,         // plain below this, suffixes from here
  // suffixCutoff: 1000,     // 1.2340K
  suffixes: ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"], // 1000^0, 1000^1, 1000^2, ...
  sciCutoffExp: 36,          // e from 10^36: 3 for each suffix. Change it along with the list, or leave it out
  eChainCutoff: 4,           // eee9.999e9 and then 1.000F5

  // Past the letters
  layers: "braces",          // 10{{6}}4.472, 10{ω^5×1.096}10
  // layers: "omega",        // 1.5500ω1, 1.096ω5: one letter for the level
  times: "×",                // in 10{ω^5×1.096}10 and H_{ω^2×4+ω}(10). Or "·", "*" and so on
  // layers: "symbols",      // !IG8.194G1, base MetaNum's names and symbols. Also "epsilon" (5.040ε1) and "ordinal" (10{ω×2+3}4.500)
  // ascii: true,            // 10{w^5*1.096}10 and 2.858eps8, without ω, · and ε
  nesting: 2,                // at most two levels: H1.000F9, 10{{5}}10{{3}}4.400
  // nesting: 1,             // one: 1.291I2
  // nesting: Infinity,      // every level that is in the number: GGFF3.763e1,189
  nested: false,             // true: Ab8(4.2266B) for 1.000Ab9, ε2(10{{3}}4.345) for 1.096ε2
  letter: {                  // the engine that writes G and later
    repeatLetterThreshold: 3,      // with nesting: Infinity, G1.000G5 for two G's, 5.000H3 for three
    multiLetterRepeatThreshold: 3, // the same for names, from Aa on
    multiLetterLimit: 4,           // names of up to 4 letters, then symbols or ε (with layers: "symbols" or "epsilon")
  },

  // Only for one notation
  psiVariant: "prefixed",    // notation "psi": 3.162F100; or "lazy" (F100.500), "rle" (G{4}FFe{5}20)
  beafStyle: "array",        // notation "beaf": {10, 4.5, 2, 3}; or "braces" (10{{{2}}}4.500)
  hierarchyFraction: true,   // notations "hh", "fgh" and "prss": H_{ω+2.219}(10); false gives H_{ω+2}(10)
  // hierarchyForm: "one",   // also theirs: the largest function only, f_{2}^4(30.042)
  // ordinals: { terms: 3 }, // also theirs: how many terms, and more. See "Hardy, fast-growing and slow-growing"
  fullPrecision: false,      // true is notation "full"

  // The last word on every text
  // transform: (text, x) => (x.gte("F10") ? "[" + text + "]" : text),
});
```

`x.format()` does not use this config. It writes numbers much like base MetaNum does:

| Number | `MetaNum.format(x)` | `x.format()` |
|---|---|---|
| 1234567 | `1.2346M` | `1,234,567` |
| 1.5 trillion | `1.5000T` | `1.500e12` |
| 1 / F100 | `1/1.000F100` | `E-1.000F99` |

It has no suffixes. If you like that style better, start from this config:

```js
const letters = MetaNum.createFormatter({
  notation: "letter",
  precision: 3,
  // significantDigits: 4,           // 1.234, 12.34 and 123.4: always four digits
  // rounding: "floor",
  // mantissa: false,                // e12.176 and F6.091 instead of 1.500e12 and 1.235F6
  // layers: "symbols",              // !2.000Aa4 instead of 10{ω^4×1.000}10
  // nesting: 1,                     // 1.291I2 instead of H1.000F9
  // reciprocal: "power",            // 66,666.7⁻¹ instead of 1/66,666.7 (see smallNotationUseE)
  letter: {
    smallNotationUseE: true,         // 0.000015 is 1.500e-5
    // smallNotationUseE: false,     // 0.000015 is 1/66,666.7
    smallNotationThreshold: 3,       // numbers below 0.001 (10^-3) are written that way
    decimalThreshold: 3,             // all decimals below 10^3, then one fewer per digit: 1,234.57
    sciThreshold: 9,                 // e from 10^9
    sciDecimalThreshold: 4,          // all decimals in front of e up to a 4-digit exponent, then gradualDecimals
    repeatLetterThreshold: 3,
    multiLetterRepeatThreshold: 3,
    multiLetterLimit: 4,
  },
});
```

One small difference remains. Where no decimals are shown, `x.format()` cuts and this formatter rounds: 123456.9 is `123,456` or `123,457`.

### Small e and capital E

`e` is only for exponents: `1.500e50`, `1.500e-5`, `ee1,234.500`, `F3e6,529,877`. Right behind another letter it has to be a capital, as in `FE1.472e2,463`, because `Fe` is a letter name of its own (it comes after `Fd`). There E is one of the letters E, F, G and means "10 to the power of".

`exponentLetter: "E"` writes every exponent with a capital. For `x.format()` without options, set `exponentLetter` in `FORMAT_OPTIONS` of `format-metanum.js`. Both are read back. Engineering notation is something else: exponents that are multiples of 3, which is what the suffixes already do.

### Your own functions

Three options take a function in place of a fixed choice:

```js
const mine = MetaNum.createFormatter({
  // the text of X in, the text of "one divided by X" out
  reciprocal: (x) => "1 / " + x,
  // digits in the exponent and the usual decimals in, decimals to show out
  gradualDecimals: (digits, decimals) => (digits > 4 ? 1 : decimals),
  // a letter in, true for 1.235F6 or false for F6.091 out
  mantissa: (letter) => letter === "e",
});
mine.format(MetaNum.from("F100").rec()); // "1 / F100.000"
mine.format("1.5678e12345");             // "1.6e12,345"
```

A minus sign is put in front of what `reciprocal` returns. `mine.parse()` reads your text back, so the function has to put the same text around every X; one that leaves X out is an error.

### Changing the finished text

`transform` is called last, with the finished text and the number as a MetaNum. Compare the number to pick a range. Where the function returns nothing, the text stays as it is:

```js
const shown = MetaNum.createFormatter({
  transform: (text, x) => {
    if (x.isInfinite()) return "∞";
    if (x.eq(0)) return "none";
    if (x.gte("1e100") && x.lt("F10")) return "<b>" + text + "</b>"; // only from 1e100 to F10
  },
});
shown.format(0);       // "none"
shown.format(1234567); // "1.2346M"
shown.format("1e500"); // "<b>1.000e500</b>"
```

`parse()` does not know what `transform` changed, so it may not read such a text back. If you need both ways, wrap a formatter instead. An object with `format` and `parse` works wherever options do:

```js
const base = MetaNum.createFormatter();
const coins = {
  format: (x) => base.format(x) + " coins",
  parse: (text) => base.parse(text.replace(/ coins$/, "")),
};
MetaNum.format(1234567, coins); // "1.2346M coins"
```

### Suffixes and reading them back

`parse()` reads what the same formatter writes, so a suffix can be almost anything: `" million"`, `"千"`, `"x10"`, even `"e"` or `"F"`. Those two are safe because `e` and the letters need a number after them, and a suffix ends the text: `1.500e` is a suffix and `1.500e50` is scientific. (They are still hard on the reader.)

- **A suffix that makes the text of another number is an error**, as are two that are the same. With `"e5"`, 1.5 thousand would print as `1.500e5`, which is 150,000.
- **Upper and lower case count only where they have to.** `1.5k` reads as `1.5K`, but with both `"m"` and `"M"` in the list each reads as itself. If neither spelling is exact and more than one fits, the result is NaN.
- **A space before the suffix is optional** when reading: `1.5 M` is `1.5M`.
- **`""` in the middle of the list** means that power of 1000 has no name, and it prints as `1.500e3`. To print plain numbers up to the first name instead, raise `suffixCutoff`.
- **Another formatter's suffixes are unknown** where they are its own: read a text with the `parse()` of the formatter that wrote it, and save with `toString()` and not with display text. The names everybody knows are read by every formatter, see below.

### What people type

`parse()` and `MetaNum.parseNotation()` also read what no notation writes. (The constructor, `MetaNum("…")`, stays strict.)

| Typed | Read as |
|---|---|
| `2.5 million`, `1quadrillion`, `a million`, `one hundred twenty-three million four hundred` | names in full, up to any size: `3 millinillion` is 3e3003 |
| `1K`, `1q` `1qa` `1Qa` (10^15), `1Q` `1qi` `1Qi` (10^18), `1s` `1Sx` (10^21), `1S` `1Sp` (10^24), `1D` `1Dc`, `1Ud` `1UDc`, `1C` `1Ce` | short names up to a centillion |
| `G1B`, `F2.5 million`, `1e1K`, `10^^1M` | a named number behind anything |
| `1.5 × 10^6`, `1.5x10^6`, `10⁶`, `2*3`, `(2^3)` | simple arithmetic: one `*`, powers and brackets |
| `1_000_000`, `1 000 000`, `1'000'000`, `50%`, `5!`, `−5`, `googol`, `∞` | |
| `10↑↑5`, `10^{3}5`, `10→5→3`, `(10^^)^3 5` | arrows, Conway's chain of three, and ExpantaNum's text: `(10^^)^3 5` is `10^^10^^10^^5`, and 1 where the last number is missing |

Two lists of short names are in use, and they differ in case only for some: a small `q` or `s` is one name earlier than the capital. `Sp` is a septillion and `No` a nonillion, as in most games, and a small `t` a trillion. (In hyper-number these three are 10^213, 10^270 and 10^93; `suffixes: "hyper"` reads its own.) With a `suffixes` list of your own only the long names are read besides it. All names are short scale: a billion is 10^9. Text that could mean two things, such as `1.234,5`, is NaN.

### Decimals and commas

`decimals` overrides `precision` for one kind of number:

```js
const f = MetaNum.createFormatter({ decimals: { plain: 1, suffix: 2, scientific: 3, letters: 3 } });
f.format(12.345);        // "12.3"         plain: below a million
f.format(1234567);       // "1.23M"        suffix
f.format("1.5678e50");   // "1.568e50"     scientific: the number before e
f.format("F5.5");        // "3.162F5"      letters, towers, arrows and arrays
```

`names` (`Aa` and later, and ordinal levels) and `epsilon` (`ε`) follow `letters` unless you set them.

Each kind also takes a list, by length: the first entry for one digit, the second for two, and the last one goes on. A function of the number of digits does the same. For `plain` and `suffix` it is the digits before the point that count, for the others those of the exponent or count.

| `decimals.suffix` | 1,234,560 | 12,345,600 | 123,456,000 |
|---|---|---|---|
| `[4, 3, 2]` (default) | `1.2346M` | `12.346M` | `123.46M` |
| `3`, or `precision: 3` | `1.235M` | `12.346M` | `123.456M` |
| `[3, 3, 2]` | `1.235M` | `12.346M` | `123.46M` |
| `(digits) => 4 - digits` | `1.235M` | `12.35M` | `123.5M` |

`decimals: { scientific: [4, 3, 2] }` is `1.2346e5`, `1.235e50` and `1.23e500`. A list takes the place of `gradualDecimals` for its kind.

`gradualDecimals` decides how many of the `scientific` decimals stay as the exponent gets longer. The default (without a list in `decimals`) drops one per digit past the fourth, which keeps the text at most 11 characters long up to `e9,999,999`:

| `gradualDecimals` | e999 | e1,000 | e10,000 | e100,000 | e1,000,000 |
|---|---|---|---|---|---|
| `true`, the same as `{ after: 4, step: 1, min: 0 }` | `1.568` | `1.568` | `1.57` | `1.6` | `2` |
| `{ after: 3 }`: start one digit earlier | `1.568` | `1.57` | `1.6` | `2` | `2` |
| `{ step: 2 }`: drop one per two digits | `1.568` | `1.568` | `1.57` | `1.57` | `1.6` |
| `{ min: 1 }`: always keep one | `1.568` | `1.568` | `1.57` | `1.6` | `1.6` |
| `false`: keep them all | `1.568` | `1.568` | `1.568` | `1.568` | `1.568` |

Three more kinds of number follow the rule, and `letters: false`, `plain: false` or `epsilon: false` leaves one out:

- **Counts turn to `e` at 10^9**, in every notation: `1F999,999,999`, then `F1.000e9`, and the same for `G`, `Aa`, `10{{2}}` and `10{3}`.
- **Letters and towers**, by the length of what follows: `2.919F9,999`, `2.92F12,345`, `3F277,332,010`. Without a mantissa it is the argument that gets shorter: `F12,345.47`, `E1#12,345.47`, `ee12,345.68`.
- **Plain numbers from 1,000 on** start one digit earlier, which keeps them at six digits: `999.500`, `1,234.57`, `12,345.7`, `123,457`. Whole numbers show no decimals (`1,000`).
- **The number before ε**, by the length of the count after it: `1.234ε9,999`, `1.23ε12,345`, `1ε1,000,000`.

For any other rule, pass a function of the number of digits (of the exponent or count, or before the point of a plain number), the usual decimals and the kind of number (`"scientific"`, `"letters"`, `"names"`, `"epsilon"`, `"plain"`): `gradualDecimals: (digits, decimals) => digits > 6 ? 0 : decimals`. With `significantDigits` the rule is not used.

### Mantissa or not

`1.235F6` and `F6.091` are the same number: `αFβ` is `F(β + log10 α)`. `mantissa` picks the form:

| `mantissa` | | | | |
|---|---|---|---|---|
| `true` (default) | `1.500e50` | `1.235F6` | `3.950Aa275` | `3.000ε12` |
| `"scientific"` | `1.500e50` | `F6.091` | `Aa275.423` | `ε12.477` |
| `{ letters: false }` | `1.500e50` | `F6.091` | `3.950Aa275` | `3.000ε12` |
| `false` | `e50.176` | `F6.091` | `Aa275.423` | `ε12.477` |

An object sets each kind (`scientific`, `letters` for F to Z, `names` for `Aa` and later, `epsilon`), and what you leave out keeps its mantissa. A function decides by letter: `mantissa: (letter) => letter === "e" || letter === "F"`. Numbers with a suffix (`1.2346M`), towers (`ee12.500`) and counts from 10^9 (`F2.000e9`) stay as they are. For letters ending in "a" the mantissa runs from 2 to 10 in powers of 5, so `Aa275.423` is also the easier one to read. Keep at least one decimal for names if you turn their mantissa off: without either, only whole numbers are left.

[examples/formatter.js](examples/formatter.js) has four complete setups: a game, every kind tuned on its own, numbers up to MetaNum's limit, and rules of your own.

`x.format()` without options takes its settings from `FORMAT_OPTIONS` in `format-metanum.js` (`sciDecimalPlaces`, `sciDecimalThreshold`, `gradualDecimals`, `useCommas`, ...), listed in [the base README](docs/metanum-base-README.md#format-options).

### Rounding

```js
const have = MetaNum.createFormatter({ precision: 2, rounding: "floor" });
const cost = MetaNum.createFormatter({ precision: 2, rounding: "ceil" });
have.format(1999999); // "1.99M", never "2.00M" before it is two million
cost.format(1000001); // "1.01M"
```

With this pair, something that looks affordable is. The other way round it can look 0.01 short when it is not, so compare the values in the code and not the texts. A value within the last few bits of a round number counts as that number (`1.1999999999999997` is `1.200` with `"floor"`).

`x.format()` without options keeps base MetaNum's way: the nearest value, but numbers shown without decimals are cut (`123,456` for 123456.9). Base MetaNum writes a capital E, drops all decimals at once (`1,234` from 1000 on and `1E1,000`), and shows six in front of ε. To get that back, set these in the letter engine's `FORMAT_OPTIONS`: `exponentLetter: "E"`, `gradualDecimals: false`, `sciDecimalThreshold: 3`, `epsilonDecimalPlaces: 6`.

### Hardy, fast-growing and slow-growing

`notation: "hh"`, `"fgh"`, `"prss"` and `"sgh"` say where a number stands in these hierarchies. 10^^5 (`F5`) is:

| `notation` | `hierarchyForm` | |
|---|---|---|
| `"hh"` | `"ordinal"` (default) | `H_{ω^2×4+ω+5.021}(10)` |
| `"hh"` | `"functions"` | `H_{ω^2×4}(H_{ω}(15.021))` |
| `"hh"` | `"one"` | `H_{ω^2×4}(30.042)` |
| `"fgh"` | `"functions"` (default) | `f_{2}^4∘f_{1}(15.021)` |
| `"fgh"` | `"one"` | `f_{2}^4(30.042)` |
| `"prss"` | `"functions"` (default) | `(0,1,1,0,1,1,0,1,1,0,1,1,0,1)[15.021]` |
| `"prss"` | `"ordinal"` | `(0,1,1,0,1,1,0,1,1,0,1,1,0,1,0,0,0,0,0)[10]` |

These all say the same, by two rules: H of a sum is one function after the other, `H_{α+β}(n) = H_α(H_β(n))`, and `H_{ω^α}` is `f_α`. A plain constant only adds to the 10 first: `H_{ω+5}(10)` is `H_ω(15)`.

An ordinal is always whole, so the fraction in `5.021` is not part of the usual definition. It is added to the 10 like the rest of the constant, `H_ω(15.021)`, and shows how far the number is on its way to `H_{…+6}`. With `hierarchyFraction: false` you get the largest whole ordinal that is not above the number.

**Very tall ordinals are one tower with a real height.** `1.000ε10` is `f_{ω↑↑10}(10)`, and `H_{ω↑↑11}(10)`: since `f_α` is `H_{ω^α}`, H always has one ω more. `ω↑↑9.896` is ω^ω^…^(a number between 1 and 10), read with 10 for ω like `10^^9.896`. This starts at `f_{ω↑↑4}`.

**Primitive sequences (PrSS)** are Bashicu matrices with one row. Each 0 begins a term of the ordinal, and the entries behind it are the exponent, one higher: `(0)` is 1, `(0,1)` is ω, `(0,1,1)` is ω², `(0,1,2)` is ω^ω. `(S)[n]` is `H_β(n)`. All of them together reach ε₀, which is as far as these readings go, so a second row is never needed. A tall ordinal is `(0,1,2,…,10)[10]` = `H_{ω↑↑11}(10)`; a fraction in the last entry is that of the height. `(0)(1)(2)[10]` is read too, and a sequence that is not standard, like `(0,0,1)`, is NaN. One that was cut short, `(0,1,…)[10]`, is read as the least it can be, `(0,1)[20]`.

**Slow-growing** is the other direction: `g_α(10)` is roughly α with every ω read as 10, so it takes huge ordinals. `hierarchyForm` picks how they are written, here for F10, 10^^316 and `10{{8}}6.570`:

| `hierarchyForm` | F10 | F316 | `10{{8}}6.570` |
|---|---|---|---|
| `"ordinal"` (default): ω, ε, ζ, η, Γ and φ | `g_{ε_0}(10)` | `g_{ε_(ω×3 + 4)}(10)` | `g_{φ(1, 6, φ(1, 6, …))}(10)` |
| `"psi"`: Buchholz's ψ | `g_{ψ(Ω)}(10)` | `g_{ψ(Ω×(ω×3 + 4))}(10)` | `g_{ψ(Ω^(Ω + 6)×(…))}(10)` |
| `"one"`: one ψ with a fraction | `g_{ψ(Ω)}(10)` | `g_{ψ(Ω^1.043)}(10)` | `g_{ψ(Ω^(Ω + 6.73))}(10)` |

From the large Veblen ordinal on (score 90) `"ordinal"` can be written but not read back. `MetaNum.sgh` has the engine itself, for any base: `MetaNum.sgh.g("z_0", 10).value`, `MetaNum.sgh.read(x, 3).text`. See [docs/sgh.md](docs/sgh.md).

`ordinals` tunes the length of all four:

| `ordinals: { … }` | For | Default | |
|---|---|---|---|
| `terms` | all | 6 (`sgh`: all of them, `"one"`: 3) | terms of a sum: `ω^9×4+ω^8×8+…` with 2. At most 16 for `hh`, `fgh` and `prss` |
| `length` | `prss` | 40 | entries of a sequence: `(0,1,1,0,1,1,…)[10]` with 6 |
| `more` | all | `true` | the mark for what is left out. `false` leaves it out, and any text without digits replaces it (`parse()` knows `…` and `...`) |
| `decimals` | all | `decimals.plain`, or `precision` | of the fraction: `f_{2}^4∘f_{1}(15.0211)` with 4, `ψ(Ω^1.0436)` |
| `powers` | `fgh`, `sgh` | `true` | `f_{2}^4` for `f_{2}∘f_{2}∘f_{2}∘f_{2}`, and `ψ^6(3.162)` for six ψ's in each other. `false` writes them out, and a number is how many it takes (2 for f, 4 for ψ) |
| `tower` | `hh`, `fgh`, `prss` | 4 | from which height `f_{ω↑↑h}` is used. `false` never |
| `depth` | `sgh` | no limit | brackets inside each other: `{ terms: 2, depth: 4 }` keeps a ψ text under about 200 characters |

Numbers below 10 stay plain (below 1 in `"sgh"`), and so do 10 to 20 in `"fgh"`. Long ordinals end in `…`. `parseNotation()` reads all of it back, and typed ones like `f_{1}(f_{2}(12))`. A text takes 1 to 5 ms, about a hundred times as long as other notations, so this is for a detail view and not for every number on a page. `MetaNum.readHardy(x)` gives the ordinal in parts.

### Above the letters

`Aa79` is `10{79}10`, a number with 79 arrows. Past that, arrows are counted with ordinals: `10{ω}n` is `10{n}10`, `10{ω+1}n` repeats that n times, and so on through ω×2, ω² and ω^ω. This is what the default writes for them:

| From | Text | Level |
|---|---|---|
| ω | `2.000Aa79`, `2.083Ab3` | ω and ω+1, with base MetaNum's names |
| ω+1 | `10{{1}}10`, `10{{6}}4.472` | two braces: ω + the number inside |
| ω×2 | `10{{{5}}}8.418` | three braces: ω×2 + 5 |
| ω×3 | `10{{{{1}}}}3.112` | four braces: ω×3 + 1 |
| ω×4 | `{10, 2.587, 5, 6}` | an array: ω×(6-1) + 5, and 2.587 behind it |
| ω² | `10{ω^2×7.204}10` | the digits are lower powers of ω: ω²×7 + ω×2 (and a bit) |
| ω^ω | `1.000ε2`, `2.858ε8` | a tower of ω's |

**Braces and arrays are BEAF.** `10{{c}}b` is `10{ω+c}b`, and each further pair of braces adds one more ω. `{10, b, c, d}` is the same thing with the braces counted: `10{ω×(d-1)+c}b`.

**`10{ω^β·α}10` reads α digit by digit**, as if ω were 10: `ω^3×2.5` is ω³×2 + ω²×5. This works because everything is measured at 10, where `10{ω+10}10` is the same number as `10{ω×2}10`, and `10{ω×10}10` the same as `10{ω²}10`.

**`αεβ` is `10{ω^ω^...^ω^α}10` with β ω's**, as base MetaNum's README defines it, and goes on to MetaNum's limit: `2.858ε8` is a tower of 8 ω's with 2.858 on top.

Good to know:

- A larger number never gets a text that reads smaller.
- The number behind the braces can pass 10: `10{{1}}1,000` is `10{ω+1}1000`.
- The price is detail. Two numbers at nearly the same level can have the same text, as `1.2346M` can stand for 1,234,567 and 1,234,568. Use `toString()` to save a number.
- `MetaNum("10{{6}}4.472")` and `parseNotation()` read all of this, and every form below. Base MetaNum reads the names, symbols and ε.
- To get the old texts back everywhere, pass `layers: "symbols"`. For `x.format()` without options, set `layerStyle: "symbols"` in `FORMAT_OPTIONS` of `format-metanum.js`.

The same numbers in each style:

| `"braces"` | `"omega"` | `"ordinal"` | `"symbols"` | `notation: "beaf"` |
|---|---|---|---|---|
| `1.000Ab6` | `1.000Ab6` | `10{ω+1}6` | `1.000Ab6` | `{10, 6, 1, 2}` |
| `10{{6}}4.472` | `1.5500ω1` | `10{ω+6}4.472` | `2.965Ag4` | `{10, 4.472, 6, 2}` |
| `10{{{5}}}8.418` | `2.4893ω1` | `10{ω×2+5}8.418` | `2.619Bf8` | `{10, 8.418, 5, 3}` |
| `{10, 4, 1, 6}` | `5.0431ω1` | `10{ω×5+1}4` | `EaEaEa6.000Cc7` | `{10, 4, 1, 6}` |
| `10{ω^2×7.204}10` | `7.204ω2` | `10{ω^2×7.204}10` | `GcaGca1.159Gbh3` | `{10, 3.797, 1, 3, 8}` |
| `2.858ε8` | `2.858ε8` | `2.858ε8` | `~Gcb1.666Gcb2` | `2.858ε8` |

`"omega"` is the shortest and always has exactly one letter: `αωβ` is `10{ω^β·α}10`. The number behind ω is a power, so `1.000ω2` is the level ω², not ω×2 (that is `2.0000ω1`). With `mantissa: false` it writes `ω3.398`, which is `10{ω^3.398}10`.

`"names"` has the names of `"symbols"` up to ω² (`7.594Ae346`) and `"omega"` from there. It is longer, but it keeps moving: from `10{{4}}11` to `10{{4}}10^9` it goes from `1.000Ae11` to `Ae1.000e9`, and `"omega"` only from `1.4000ω1` to `1.4003ω1`.

`"epsilon"` keeps the names and replaces only the symbols: `5.040ε1` for `!IG8.194G1`. Add `letter: { multiLetterLimit: 2 }` to start ε at ω² instead of ω⁴.

`"ordinal"` replaces everything from `Aa` up, so the only letters left are single ones. After three ω's in a tower it goes on as `2.000ε4`. You can type any `10{ω^2+ω×3+2}5`.

**`nested: true`** is for a number that grows on screen. `1.000Ab9` stands for everything from `Ab8(10)` to `Ab8(1e10)`, and `1.000ε2` for a long stretch too. With it, two forms have the rest of the number in brackets:

- `Ab8(4.2266B)` is Aa applied 8 times to 4.2266 billion: `Aa(Aa(…Aa(4.2266B)))`. After `Ab8(1.924M17)` comes `Ab9(10.000)`.
- `ε2(X)` uses X as a level. Write X in the Hardy hierarchy, `H_β(10)`, and `ε2(X)` is `f_β(10)`: `10{{3}}4.345` is `H_{ω^(ω+2)×3+…}(10)`, so `ε2(10{{3}}4.345)` is `f_{ω^(ω+2)×3+…}(10)`. `ε3(X)` is `ε2(ε2(X))`. Base MetaNum writes `!X` and `@X`.

Everything else stays as it is, also `10{{1}}2.085Ab7`. The inside has one level, with one exception: `ε2(Ab2(3.807I7))`. `parse()` of every formatter and `MetaNum("…")` read both forms, with or without the option, and other names too: `Ac3(50)` is Ab applied 3 times.

### PsiCubed2's letters

`notation: "psicubed"` writes [PsiCubed2's letter notation](https://googology.fandom.com/wiki/User_blog:PsiCubed2/My_Letter_Notation), and its `parse()` reads it. MetaNum's names (by dlsdl) and his letters describe the same functions. In BEAF, where x is the number that changes:

| BEAF | in words | MetaNum | PsiCubed2 |
|---|---|---|---|
| `{10, x, 2}`, `3`, `4` | 2, 3, 4 arrows | `F`, `G`, `H` | `F`, `G`, `H` |
| `{10, x, 5}` to `{10, x, 22}` | 5 to 22 arrows | `I` to `Z` | no letter: `7\|x` |
| `{10, 10, x}` | x arrows | `Aa` | `J` |
| `{10, x, 1, 2}` | the line above, x times over | `Ab` | `K` |
| `{10, x, 2, 2}` | and that, x times over | `Ac` | `L` |
| `{10, x, c, 2}` | and so on | `Ad`, `Ae` … | no letter: `(1,c)\|x` |
| `{10, 10, x, 2}` | how often "and so on" | `Ba` | `M` |
| `{10, 10, c, d}` | | `Bb` … `Zz` | `N`, with both in one number: N5.7 is `{10, 10, 7, 6}` |
| longer arrays | | `Aaa` …, then symbols | `P`, a digit for each entry: 1.2358P4 is `(1,2,3,5,8)\|10` |

So `Ab5` and `K5` are the same number, `{10, 5, 1, 2}`. Three things differ:

- **The same letter can mean something else.** `J5` is 5 arrows for PsiCubed2 and `10{6}5` for MetaNum. That is why only this formatter, and `parseNotation(text, { mode: "psicubed" })`, read his letters.
- **He goes faster:** one letter for all arrows from the fifth on, and none for most levels, so there is less to learn and more in brackets.
- **Between whole numbers.** `{10, 10, 1}` is 10^10, so a scale that starts at `Aa1` has nothing for 10 to 10^10. PsiCubed2 lets J1 be 10 instead (below 2, J is G). So `K8.9`, `K9.0` and `K9.1` follow each other evenly, where MetaNum's `1.000Ab9` stands still for a while.

Two things are not as in his posts, to match the rest of this formatter. A letter counts on to 10^9 (`1.000K346`), where his form changes letter at 10. And from 10{ω^ω}10, his P10, it goes on with `ε`. `nesting: 1` and `mantissa: false` work here too: `K5.000`.

### How many levels

`G8` is F applied 8 times, `H8` is G applied 8 times, and so on. H(10) is the same number as I2, and H(H(10)) is I3. So everything from H(10) to H(H(10)) can be written in two ways: as H of some number, or as I with a number between 2 and 3. That is the choice `nesting` makes:

| The number | `nesting: 1` | `nesting: 2` (default) | `nesting: Infinity` |
|---|---|---|---|
| H(4,674) | `1.000H4,674` | `1.000H4,674` | `1.000H4,674` |
| H(7e15) | `H7.000e15` | `H7.000e15` | `H7.000e15` |
| H(7.6e16) | `1.121I2` | `H7.600e16` | `H7.600e16` |
| H(F9) | `1.291I2` | `H1.000F9` | `H1.000F9` |
| H(H(10)) | `1.000I3` | `1.000I3` | `H1.000H10` |
| G(G(F(F(e1,189.6)))) | `3.396H3` | `3.396H3` | `GGFF3.763e1,189` |

- **`2` changes the letter where it means something**, at H(H(10)). Until then the number behind H grows through sizes you know: 7e15, 1e863, F9, G4, H3.
- **`1` has the shortest and calmest texts**, but the letter changes at 2^53 (about 9e15), the largest count MetaNum stores. `1.121I2` right after `H7.000e15` is correct and hard to believe.
- **`Infinity` is the closest to the number** and gets long.

**Why 1.121?** `αIβ` is H, β times, on α. So `1.121I2` is H(H(1.121)), and H(1.121) is already about 1e17. The function is that steep near 1: H(1) is 10, H(1.05) is 129, H(1.1) is 3.4 million and H(1.2) is `ee9,953,374`. So numbers that look round to us, such as 1e17 or F9, land on odd ones like 1.121 and 1.291.

The same goes for names and braces: `Aa1.000F5`, then `1.000Ab3` at Aa(Aa(10)), and `10{{5}}10{{3}}4.400`, then `10{{6}}3`. Where a level such as ω×2 is applied, the number goes into the braces: `10{{1.000F5}}10` is `10{ω+F5}10`. From ω×4 on these are arrays, and an array never has another array in it: `{10, 2.274, 3, 5}`, where `Infinity` has `{10, {10, 7.610, 1, 5}, 2, 5}`. A number in letters can be in one, `{10, 1.000F9, 1, 6}`.

A whole number without decimals is exact: `10{{2}}4` is that number, and `10{{2}}4.000` is close to it.

The default is `2`, except: `layers: "omega"` always has one letter, `layers: "symbols"` and `"epsilon"` show every level like base MetaNum, and `notation: "beaf"`, `"arrow"` and `"hypere"` and `layers: "ordinal"` have one level or, with `Infinity`, all. All of these texts read back. `x.format()` without options follows the default.

### BEAF

BEAF's `{a, b, c, d}` is `a{ω×(d-1)+c}b`, so `10{{1}}b` is `{10, b, 1, 2}`. Linear arrays end at ω^ω, and values past that fall back to the letters. A fractional `b` in a text follows the letters' rule, so `{10, 3.5, 2, 3}` can differ from `MetaNum.BEAF(10, 3.5, 2, 3)`; whole numbers agree.

Up to 2026-12-30 `2ε5` was read one ω higher, and a fraction in it was dropped. Text saved with `toString()` before that and containing ε reads one ω lower now; JSON is not affected.

## Minimum JavaScript Version

- **ES2015 (ES6)** is required (`class`, `Map`, typed arrays, `Number.isInteger`, and ES2015 `Math` functions).
- Works in **Node.js 6+**, **Chrome 49+**, **Firefox 45+**, **Safari 10+**, and **Edge 14+**.
- **ES2020** is only needed if you call `MetaNum.fromBigInt(...)`.

## Usage

MetaNum+ isn't on npm, so either clone this repo or install it straight from GitHub:

```sh
npm install github:plasma4/metanum-plus
```

In Node, `require("metanum-plus")` gives you the full class with every module attached (that's `index.js`), and `import MetaNum from "metanum-plus"` gives you the same class as an ES module (`index.mjs`), so values from the two mix freely. If you only want the core engine without the tiers, formatter, or anything else MetaNum+ adds, `require("metanum-plus/core")` gives you `metanum.js` on its own. From a clone, the same files work with relative paths (`require("./index.js")`, `require("./metanum.js")`).

Create numbers with `MetaNum(x)`, `new MetaNum(x)` or `MetaNum.from(x)` (all three are the same), where `x` can be a number, a string like `"1e500"` or `"F100"`, or another MetaNum.

Each module can also be loaded on its own by file name, like `require("metanum-plus/metanum-format.js")` or `require("metanum-plus/metanum-scorer.js")`. Every module attaches itself to the MetaNum+ class when it loads, so it works the same as loading everything; you just skip the parts you don't need. The class itself (`metanum-plus.js`) always includes the lenient readers, the save/load codec and the inverses.

For the browser, there are single-file builds in `dist/` (rebuild them with `npm run build`):

- `dist/metanum-plus.min.js` (~305 KB, ~96 KB gzipped) is a plain `<script>` that sets a global `MetaNum`. It also works with Node's `require`.
- `dist/metanum-plus.min.mjs` (~306 KB) is the ES module version, for `<script type="module">`. It is a self-contained copy, so don't mix its values with ones from `"metanum-plus"`.
- `dist/metanum-plus.js` and `dist/metanum-plus.mjs` (~650–675 KB) are the same two builds without minifying, which is nicer for debugging.
- `dist/metanum-compat.min.js` (~13 KB) is the break_eternity.js compatibility layer; see [Replacing break_eternity.js](#replacing-break_eternityjs).

### Browser (`<script>`)

```html
<script src="dist/metanum-plus.min.js"></script>
<script>
  const x = new MetaNum("1e500").mul(2.5);
  const fmt = MetaNum.createFormatter({ psiVariant: "prefixed", precision: 3 });
  console.log(fmt.format(x)); // "2.500e500"
</script>
```

### Browser or Node ES Module (`<script type="module">`)

```js
import MetaNum, {
  createFormatter,
  createBandScorer,
  formatHierarchy,
  parseHierarchy,
  megaLog,
  megaLevel,
  toBase64,
  fromBase64
} from "./dist/metanum-plus.min.mjs";

const a = MetaNum.from("F100");
console.log(formatHierarchy(a, { hierarchy: "hh", style: "unicode" })); // "H_{ω³}(100)"
console.log(parseHierarchy("H_{ω³}(100)").eq(a)); // true
```

### Node.js (`require`)

```js
const MetaNum = require("metanum-plus"); // Full MetaNum+ with all modules
const CoreMetaNum = require("metanum-plus/core"); // Core engine only

const x = new MetaNum(10).tetrate(100);
console.log(x.toString()); // "E^98 10000000000"
console.log(x.format()); // "1.000F100"
```

### Replacing break_eternity.js

`metanum-compat.js` gives the MetaNum+ class break_eternity.js's names, fields, text and conventions, so a game written for break_eternity can switch by replacing its `<script>`:

```html
<script src="dist/metanum-plus.min.js"></script>
<script src="dist/metanum-compat.min.js"></script> <!-- sets window.Decimal -->
```

In Node, `require("metanum-plus/compat")` returns the same class. Loading it changes a few conventions for the whole page (break_eternity's `toString()`, `iteratedlog(base, times)`, series arguments, fractional tetration), and older break_eternity builds such as Incremental Mass Rewritten's also need `Decimal.linearTetration = true`. Tested on DodecaDragons' 38 saves (35 identical, the game as a whole 8% faster), Antimatter Dimensions' logic on 333 saves (322 identical, 19% faster; it is written for break_infinity and needs a shim) and Incremental Mass Rewritten with a made-up late game (about 16% slower). Details and the remaining differences: [docs/break-eternity-compat.md](docs/break-eternity-compat.md).

## Included Files

- `metanum.js`: Core MetaNum engine: upstream 2.2.2, plus fixes that are filed but not merged there yet, and some not filed (listed in [docs/roadmap.md](docs/roadmap.md)).
- `metanum-plus.js`: Fast two-level `MetaNum` engine with extra helper methods, fast saturation, and bug guards. It also holds:
  - the lenient readers behind `MetaNum.fromHyperE`, `MetaNum.fromBeaf` and `parseNotation` (`MetaNum.Parse`): the reciprocal spellings `1/X`, `X⁻¹`, `X^-1`; `NaN` for text that is not the notation; letter text read in written order, with a mantissa before any letter (`F1.000F10`). `metanum.js` keeps the strict readers.
  - exact, lossless text, binary, and Base64 save/load (`toCanonicalString`, `toBinary`, `toBase64` and their `from` versions).
  - fast hyperoperation inverses (`toRank`, `megaLog`, `megaRoot`, `megaLevel`).
- `metanum-scorer.js`: Number-to-score converter. `createBandScorer` maps every value up to MetaNum's limit onto 0 to 110 and back (100 is a tower of 10 ω's, more than a game needs); `createScorer` builds your own. See [docs/scorer.md](docs/scorer.md).
- `metanum-format.js`: Formatter and parser (`createFormatter`, `MetaNum.format`, `MetaNum.parseNotation`, `x.format(options)`).
- `format-metanum.js`: The base MetaNum letter-notation engine (`x.format()`), also used for values above tetration.
- `metanum-compat.js`: break_eternity.js compatibility layer ([docs/break-eternity-compat.md](docs/break-eternity-compat.md)).
- `metanum-hardy.js`: where a number stands in the Hardy hierarchy at 10: `readHardy()` and the notations `hh` and `fgh`.
- `metanum-sgh.js`, `sgh/`: the slow-growing hierarchy: `MetaNum.sgh` and the notation `sgh`.
- `metanum-words.js`: names of the powers of 1000 (`million`, `Qa`, `1.5 centillion`), written and read.
- `metanum-ordinals.js`: FGH, Hardy, and SGH formatting/parsing (ASCII, Unicode, LaTeX) plus Ordinal Markup `maximize`.
- `metanum-psicubed.js`: PsiCubed2's letters, for the notation `psicubed`.
- `metanum-notation.js`: Notation builder prototype: one config gives `format`, `parse` and `check()` ([docs/notation-builder.md](docs/notation-builder.md)). Not loaded by `index.js` or the build yet.
- `tools/notation-viewer/`: A browser workbench that shows one value in every notation, with a calculator, the stored array, hierarchy readings, and an SGH engine (`node tools/notation-viewer/build.mjs`, then open `tools/notation-viewer/dist/notation-viewer.html`).
- `tools/merge-candidates/`: Features ported from older branches, waiting to move into the library: a reader for `format()`'s letter strings. The tests of the SGH engine are there too ([tools/merge-candidates/README.md](tools/merge-candidates/README.md)).
- `bench-matrix.js`: Performance, memory, and accuracy test matrix generator.
- `bench-browser.html`: Simple browser benchmark page for Chrome, Firefox, and Safari.
- `scripts/bench-libs.js`: The speed comparison in [Speed](#speed) (MetaNum+, MetaNum, break_eternity.js, OmegaNum).
- `scripts/diff-libs.js`: Differential test of break_eternity.js against OmegaNum, with MetaNum+ and plain JS as referees.
- `docs/metanum-base-README.md`: The base MetaNum README (core API and notation reference).
- `test_subunit.js`, `test_exact.js`: Sub-unit arithmetic truths for both classes, and exact save / format checks.
- `test_compat.js`: break_eternity.js text and game paths in MetaNum+, then the compatibility layer.
- `test_bugscan.js`: regressions from the December 2026 bug scan.
- `test_properties.js`: Rules over generated value families for core and MetaNum+ ([docs/property-tests.md](docs/property-tests.md)).
- `test_fuzz.js`: Randomized pairs of edge and random values, core vs MetaNum+, and scorer checks ([docs/fuzzing.md](docs/fuzzing.md)).

## Scripts

```bash
npm run build      # Rebuild all files in dist/
npm run test:plus  # Run MetaNum+ tests
npm test           # Run core MetaNum test suite (test_mixed.js)
npm run test:all   # Run all tests
npm run test:properties  # Property suites for core and MetaNum+
npm run fuzz       # Randomized stress test (new seed each run)
npm run fuzz:scorer  # Check the default scorer for decreases, jumps and flat runs
npm run bench      # Run the performance and accuracy matrix
```

## License

MIT. See [LICENSE](./LICENSE).
