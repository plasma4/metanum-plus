# MetaNum+ (`metanum-plus`)

A high-performance, feature-rich fork of **[MetaNum](https://github.com/dlsdl/metanum)** supporting numbers up to $f_{\varepsilon_0}(9 \times 10^{15})$ (and reciprocals down to $1 / f_{\varepsilon_0}(9 \times 10^{15})$).

> **Attribution & Naming**: Based on [MetaNum](https://github.com/dlsdl/metanum) by **dlsdl**, with substantial contributions from **Pixel5222**, **MarchBeta2087**, and **zwork**.
> The JavaScript class/type remains **`MetaNum`** (`MetaNum.name === "MetaNum"`); **"MetaNum+"** is project branding only.

---

## Differences vs. Base MetaNum

| Area | Base `MetaNum` (`dlsdl/metanum` v2.2.1) | **MetaNum+** (`plasma4/metanum-plus`) |
|---|---|---|
| **Internal Architecture** | Always allocates 2D `array[][]` + `sign` + `layer` | **2-Tier Flat Engine**: Tier 0 uses flat monomorphic `f64` fields `(tier, sign, eLayer, mag, inner: null)` up to `F(9e15)` with **0 array allocations**; seamlessly promotes/demotes to Tier 1 (`CoreMetaNum`) for `> F(9e15)`, finite arrows $k \ge 3$, ordinal rows, and `layer >= 1` |
| **Game-Loop Speed** | ~240 ns/tick (with PR #56) / >2,000 ns (v2.2.1) | **~85 ns/tick** in V8 (**5×–19× faster than `break_eternity.js`**, **14×–259× faster than `omega_num.js`**); verified fast in Firefox (SpiderMonkey) & Safari (JavaScriptCore) |
| **GC Pressure** | Allocates on every saturation (`TERR3 + TERR3`: 962 B/op) | **0 B/op** on Tier-0 and Tier-1 saturation (`1e500 + 1234`, `F100 + ee500`, `TERR3 + TERR3`, `1ε100 + F100`) and zero-alloc raw-number fast paths (`x.mul(1.05)`) |
| **API Parity** | Core MetaNum methods | Full **BreakEternity / OmegaNum parity** (`isPos`, `isNeg`, `isInt`, `isZero`, `sgn`, `log2`, `pLog10`, `absLog10`, `pow10`, `pow_base`, `sqr`, `clamp*`, `cmpabs`, `minabs`, `maxabs`, `fromMantissaExponent`, `fromComponents`, `fromValue_noAlloc`, trig & hyperbolic `sin`–`atanh`) + all ~470 core methods |
| **Compiled Formatter & Parser** | `format-metanum.js` | **`createFormatter(config)`** (~51 ns/op for `1e500`): custom suffixes, PsiCubed `'prefixed'` / `'lazy'` / `'rle'` (`G{n}` only for $n \ge 4$; `G`/`GG`/`GGG` for $n \le 3$), bidirectional **Hyper-E** & **BEAF**, `fullPrecision`, disambiguated `parse(str, { mode })` |
| **Lossless Codecs** | Lossy `toString()` at high arrow $k \ge 23$; verbose JSON | **`metanum-codec.js`**: 100% lossless `toCanonicalString`/`fromCanonicalString` (`M0:`/`M1:`), compact `toBinary`/`fromBinary` (10 bytes for `1e500`), and `toBase64`/`fromBase64` |
| **Ordinal Hierarchies** | Core Hardy / BEAF helpers | **`metanum-ordinals.js`**: Bidirectional `formatHierarchy` & `parseHierarchy` for **FGH** ($f_\alpha(n)$), **Hardy** ($H_\alpha(n)$), and **SGH** ($g_\alpha(n)$) in **ASCII**, **Unicode**, and **LaTeX**, plus Ordinal Markup/Pringles `maximize` & `hereditaryOrdinal` |
| **Unified Inverses** | Bisection `hyper_log` (~105 µs) & slow fractional `arrow` | **`metanum-inverse.js`**: Continuous monotone R-space `toRank(x)`, `megaLog` (**4.3 µs**, 24× faster), `megaRoot`, and closed-form `megaLevel` (**380 µs**, 48× faster) |
| **Number Scoring** | — | **`metanum-scorer.js`**: Piecewise continuous `createScorer(segments)` / `createDefaultScorer()` with contiguity & monotonicity checks + `fromScore(s)` inverse |
| **Bug Fixes & Guards** | Open defects `K01`, `K02`, `K04`, `K05` + sub-unit bugs | Includes all **7 upstream PRs (#56–#62)** plus `K01`/`K02`/`K04`/`K05` guards in `MetaNum+` |

---

## Minimum ECMAScript Version

- **Minimum target: ES2015 (ES6)**
  - Uses `class`, `Map`, `Uint8Array` / `Float64Array` / `DataView`, `Number.isInteger`, and ES2015 `Math.*` (`log10`, `log2`, `expm1`, `trunc`, `sinh`/`cosh`/`tanh`/`asinh`/`acosh`/`atanh`).
  - Zero ES2016+ syntax (`**`, `?.`, `??`, `Array.prototype.includes`, `async`/`await`, BigInt literals `1n`).
  - Compatible with **Node.js ≥ 6**, **Chrome ≥ 49**, **Firefox ≥ 45**, **Safari ≥ 10**, and **Edge ≥ 14**.
- **Optional ES2020**: Only required if you explicitly call `MetaNum.fromBigInt(bigintVal)`.

---

## Bundle Variants & Usage

Prebuilt bundles live in `dist/` (rebuilt via `npm run build`):

| File | Format | Size | Use Case |
|---|---|---:|---|
| `dist/metanum-plus.min.js` | Classic `<script>` / UMD (minified) | ~226 KB | Drop-in browser `<script>` or CommonJS |
| `dist/metanum-plus.js` | Classic `<script>` / UMD | ~510 KB | Readable single-file UMD bundle |
| `dist/metanum-plus.min.mjs` | ES Module (minified) | ~226 KB | `<script type="module">` or modern bundlers |
| `dist/metanum-plus.mjs` | ES Module | ~488 KB | Readable ESM bundle with named exports |

### Browser (`<script>`)
```html
<script src="dist/metanum-plus.min.js"></script>
<script>
  const x = new MetaNum("1e500").mul(2.5);
  const fmt = MetaNum.createFormatter({ psiVariant: "prefixed", precision: 3 });
  console.log(fmt.format(x)); // "2.500e500"
</script>
```

### Browser / Node ES Module (`<script type="module">`)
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

### Node.js CommonJS
```js
const MetaNum = require("./index.js"); // loads unified MetaNum + all modules
// Or load upstream-clean core only:
const CoreMetaNum = require("./metanum.js");
```

---

## Modules

- **`metanum.js`**: Upstream-clean core engine (all 7 upstream PRs #56–#62 applied).
- **`metanum-plus.js`**: Unified 2-tier `class MetaNum`, BreakEternity/OmegaNum parity, Tier-1 zero-GC saturation, fast cached fractional `arrow`, `K01`/`K02`/`K04`/`K05` guards.
- **`metanum-scorer.js`**: `createScorer(segments, opts)` and `createDefaultScorer()`.
- **`metanum-codec.js`**: Lossless `toCanonicalString`/`fromCanonicalString`, `toBinary`/`fromBinary`, `toBase64`/`fromBase64`.
- **`metanum-format.js`**: Compiled `createFormatter(config)` + bidirectional Hyper-E / BEAF / PsiCubed / suffix parser.
- **`metanum-ordinals.js`**: Bidirectional FGH / Hardy / SGH formatter & parser (ASCII, Unicode, LaTeX) + `maximize` & `hereditaryOrdinal`.
- **`metanum-inverse.js`**: Continuous monotone `toRank(x)` + R-space `megaLog`, `megaRoot`, and closed-form `megaLevel`.
- **`bench-matrix.js`**: 16×16 OKLCH latency, GC (`bytes/op`), precision, parity, `TERR3` variants, and complex-op benchmark report generator.
- **`bench-browser.html`**: Cross-browser ES6 `class` vs. prototype harness.

---

## Scripts

```bash
npm run build      # Rebuild dist/metanum-plus.{js,min.js,mjs,min.mjs}
npm run test:plus  # Run MetaNum+ module & parity test suites
npm test           # Run full upstream MetaNum regression suite (test_mixed.js)
npm run test:all   # Run all MetaNum+ and core regression tests
npm run bench      # Run 16x16 OKLCH performance & GC matrix
```

---

## License

MIT — see [LICENSE](./LICENSE).
