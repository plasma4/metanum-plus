# MetaNum+ (`metanum-plus`)

A faster, expanded fork of [MetaNum](https://github.com/dlsdl/metanum) for working with huge numbers up to $`f_{\varepsilon_0}(9 \times 10^{15})`$ and tiny numbers down to $`1 / f_{\varepsilon_0}(9 \times 10^{15})`$.

Based on [MetaNum](https://github.com/dlsdl/metanum) by dlsdl (with major contributions from Pixel5222, MarchBeta2087, and zwork). See the [original MetaNum repository](https://github.com/dlsdl/metanum) for full core documentation, math specs, and upstream fixes.

Note: This fork was built with substantial AI assistance.

## What's Different from Base MetaNum

| Feature | Base MetaNum | MetaNum+ |
|---|---|---|
| **Two-level storage** | Stores every number in a 2D array | Uses three simple numbers up to `F(9e15)` (`10^^9e15`), then switches to the full 2D ordinal array automatically for larger numbers |
| **Speed** | ~240 ns per game tick (with PR #56) | ~85 ns per game tick in Chrome/Node (5x to 19x faster than `break_eternity.js`, 14x to 259x faster than `omega_num.js`), and tested fast in Firefox and Safari |
| **Memory use** | Creates a new copy even when adding a tiny number to a huge one | Skips copying when the smaller number makes no difference (like `1e500 + 1234`, `F100 + ee500`, or `TERR3 + TERR3`), saving memory |
| **Extra helper methods** | Core MetaNum methods | Adds common methods from BreakEternity and OmegaNum (`isPos`, `isNeg`, `isInt`, `isZero`, `sgn`, `log2`, `pLog10`, `pow10`, `sqr`, `clamp`, `sin` through `atanh`, and more) alongside all core MetaNum methods |
| **Display** | `x.format()` prints letter notation, with settings in one shared `FORMAT_OPTIONS` object | `x.format(options)`, `MetaNum.format(x, options)` and `createFormatter(config)`: suffixes, scientific, PsiCubed styles (`prefixed`, `lazy`, and run-length `G{n}` when $`n \ge 4`$), Hyper-E, BEAF, arrows, or the base letter notation. `parseNotation` reads these spellings back (to the digits shown) |
| **Exact text** | `toString()` rounds to 6 to 8 significant digits, and merges levels from arrow level 23 up | `toString()` never rounds: `MetaNum.fromString(x.toString())` is `x` to the last bit. So are `toJSON()`, and the canonical string, raw bytes (10 bytes for `1e500`) and Base64 from `metanum-codec.js` |
| **Hierarchy reading and parsing** | Core Hardy and BEAF helpers | `metanum-ordinals.js` converts to and from FGH ($`f_\alpha(n)`$), Hardy ($`H_\alpha(n)`$), and SGH ($`g_\alpha(n)`$) in ASCII, Unicode, or LaTeX, plus Ordinal Markup `maximize` and `hereditaryOrdinal` |
| **Faster inverses** | Slower search for `hyper_log` (~105 µs) and fractional arrows | `metanum-inverse.js` adds `megaLog` (4.3 µs), `megaRoot`, and `megaLevel` (380 µs, 48x faster) |
| **Number scoring** | Not included | `metanum-scorer.js` maps ranges of huge numbers onto a score (useful for progress bars and balancing). `createScorer` takes your own segments; the built-in default curve is being reworked above F100 (see [docs/scorer.md](docs/scorer.md)) |
| **Bug fixes** | Includes some open edge-case bugs (`K01`, `K02`, `K05`, some sub-unit math) | Includes every upstream fix through #64, plus #65 and #66 (open upstream: arrow levels above 20 with a `MetaNum` height, and one spelling for sub-unit values past 2^53), safeguards for `K01`, `K02`, and `K05`, and correct arithmetic on reciprocals of huge values (`2 / (1/G5)`, `(1/F100) * (1/G5)`, `sqrt(1/F5)`, ...) |

## Text: `toString()` is exact, `format()` is for display

```js
const x = MetaNum.from(10).tetrate(7.123456789);

x.toString();                         // "E^6 21.320203210531165"  every digit, reads back exactly
MetaNum.fromString(x.toString()).eq(x); // true, and the stored value is identical
x.toRoundedString();                  // "E^6 21.3202032"          the base MetaNum spelling

x.format();                           // "1.329F7"   letter notation, as in base MetaNum
x.format({ psiVariant: "lazy" });     // "F7.123"
x.format({ notation: "hypere" });     // "E1#7.123"  (E1#h = 10^^h)
MetaNum.format(1234567);              // "1.235M"
MetaNum.format(1234567, { notation: "letter" }); // "1,234,567"
MetaNum.parseNotation("1.235M");      // 1235000
MetaNum.parseNotation("1/E1#100");    // reciprocal of 10^^100; "E1#100⁻¹" and "E1#100^-1" read the same
MetaNum.parseNotation("FG10");        // F(G10) = 10^^(10^^^10): letters apply in the order written
MetaNum.fromHyperE("hello").isNaN();  // true (base MetaNum returns a number for most text)
```

`toString()` uses the usual spellings (`0.5`, `E500.39794000867204`, `E^98 10000000000`, `FFFE^8 10000000000⁻¹`).
For the few values those spellings cannot hold exactly (arrow level 23 and up, some ordinal levels) it returns the
JSON form, which `fromString` also reads. The core class has the same thing as `toExactString()`; its `toString()`
is unchanged.

Formatter options (`createFormatter(config)`, or pass the same object to `x.format` / `MetaNum.format`):

| Option | Default | Meaning |
|---|---|---|
| `notation` | `"auto"` | `auto` (suffixes, then scientific, then letters), `suffix`, `scientific`, `psi`, `hypere`, `beaf`, `arrow`, `letter` (base MetaNum letter notation for every value), `full` (the exact canonical string) |
| `precision` | `3` | Decimals shown |
| `suffixes` | `["", "K", "M", "B", "T", "Qa", ...]` | Names for each power of 1000 |
| `suffixCutoff` | `1000` | Below this, numbers print plainly |
| `sciCutoffExp` | `suffixes.length * 3` | Exponent where suffixes give way to `e` notation |
| `eChainCutoff` | `4` | `e`, `ee`, `eee` before switching to `F` |
| `psiVariant` | `"prefixed"` | `prefixed` (`3.162F100`), `lazy` (`F100.500`), `rle` (`G{4}FFe{5}20`) |
| `letter` | none | Overrides for the letter engine's `FORMAT_OPTIONS` (`useCommas`, `sciThreshold`, ...), applied to this formatter only |

Values above tetration (pentation and up, ordinal levels) are spelled by the base letter-notation engine in every
notation that has no form for them, so they always show at their real size.

## Minimum JavaScript Version

- **ES2015 (ES6)** is required (`class`, `Map`, typed arrays, `Number.isInteger`, and ES2015 `Math` functions).
- Works in **Node.js 6+**, **Chrome 49+**, **Firefox 45+**, **Safari 10+**, and **Edge 14+**.
- **ES2020** is only needed if you call `MetaNum.fromBigInt(...)`.

## Prebuilt Files and Usage

Ready-to-use single-file builds are in `dist/` (rebuild anytime with `npm run build`):

| File | Type | Size | When to use |
|---|---|---:|---|
| `dist/metanum-plus.min.js` | Single `<script>` (minified) | ~234 KB | Drop-in browser `<script>` tag or Node `require` |
| `dist/metanum-plus.js` | Single `<script>` (readable) | ~527 KB | Same as above, unminified for debugging |
| `dist/metanum-plus.min.mjs` | ES Module (minified) | ~235 KB | `<script type="module">` or modern `import` |
| `dist/metanum-plus.mjs` | ES Module (readable) | ~505 KB | Same as above, unminified |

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
  createDefaultScorer,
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
const MetaNum = require("./index.js"); // Full MetaNum+ with all modules
const CoreMetaNum = require("./metanum.js"); // Core engine only
```

## Included Files

- `metanum.js`: Core MetaNum engine: upstream `main` through PR #64, with #65 and #66 applied, plus the fixes listed above.
- `metanum-plus.js`: Fast two-level `MetaNum` engine with extra helper methods, fast saturation, and bug guards.
- `metanum-scorer.js`: Number-to-score converter (`createScorer`, `createDefaultScorer`). Known issues and the rewrite plan: [docs/scorer.md](docs/scorer.md).
- `metanum-codec.js`: Exact, lossless text, binary, and Base64 save/load helpers.
- `metanum-format.js`: Formatter and parser (`createFormatter`, `MetaNum.format`, `MetaNum.parseNotation`, `x.format(options)`).
- `metanum-parse.js`: Lenient readers behind `MetaNum.fromHyperE`, `MetaNum.fromBeaf` and `parseNotation` (`MetaNum.Parse`): the reciprocal spellings `1/X`, `X⁻¹`, `X^-1`; `NaN` for text that is not the notation; letter text read in written order, with a mantissa before any letter (`F1.000F10`). `metanum.js` keeps the strict readers.
- `format-metanum.js`: The base MetaNum letter-notation engine (`x.format()`), also used for values above tetration.
- `metanum-ordinals.js`: FGH, Hardy, and SGH formatting/parsing (ASCII, Unicode, LaTeX) plus Ordinal Markup `maximize`.
- `metanum-inverse.js`: Fast hyperoperation inverses (`toRank`, `megaLog`, `megaRoot`, `megaLevel`).
- `bench-matrix.js`: Performance, memory, and accuracy test matrix generator.
- `bench-browser.html`: Simple browser benchmark page for Chrome, Firefox, and Safari.
- `docs/metanum-base-README.md`: The base MetaNum README (core API and notation reference).
- `test_subunit.js`, `test_exact.js`: Sub-unit arithmetic truths for both classes, and exact save / format checks.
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
