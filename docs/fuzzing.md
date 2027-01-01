# Stress testing and oddity hunting

Six test layers, from fixed examples to random exploration:

| Tool | What it checks | Gate? |
|---|---|---|
| `test_mixed.js` (`npm test`) | chosen inputs against chosen outputs (core) | yes, CI |
| `test_plus.js`, `test_subunit.js`, `test_exact.js`, … (`npm run test:plus`) | MetaNum+ behaviour; sub-unit truth tables for both classes | yes, CI |
| `test_display.js` (in `npm run test:plus`) | what `format()` prints for every score from 0 to 110, read back by the README's rules: no step down | yes, CI |
| `test_rounding.js` (in `npm run test:plus`) | `rounding: "floor"` never reads above the value and `"ceil"` never below, at every score; the borders between notations | yes, CI |
| `test_properties.js` (`npm run test:properties`) | rules over ordered families (monotone, inverses, identities, round trips); see [property-tests.md](property-tests.md) | yes, with known-failure lists |
| `test_fuzz.js` (`npm run fuzz`) | rules over *pairs* of values from different families, edge cases, core vs MetaNum+, slow calls | no, exploratory |

## `test_fuzz.js`

```bash
npm run fuzz                               # new seed each run; prints it
node test_fuzz.js --seed=42 --n=5000       # reproduce a run, or make it bigger (n random pairs per pairing)
node test_fuzz.js --mode=edge              # edge | edge-random | random (default: all three)
node test_fuzz.js --impl=plus              # core | plus | both (default both, plus a core-vs-plus diff)
node test_fuzz.js --only=sub               # properties whose id contains "sub"
node test_fuzz.js --known=none             # ignore fuzz.known.json and show everything
npm run fuzz:scorer                        # the band scorer: monotone, jumps, flat runs, inverse
node test_fuzz.js --mode=order             # a larger score or height never gives a smaller value
node test_fuzz.js --mode=format            # letter text reads back by the README's rule
node test_fuzz.js --mode=text                # saved text: order, no shared texts, reads back (core and MetaNum+)
node test_fuzz.js --oracle --ms=20000      # order of arrow values against ExpantaNum
```

**Values** are built through the API, never parsed from strings (a typo in a string is NaN at best). The edge corpus covers 0, ±1, 0.5, 1e-320,
2^53 ± 1, 1e308, `MAX_VALUE`, NaN, ±Infinity, `E_MAX_SAFE_INTEGER`, `EE_MAX_SAFE_INTEGER`, 10↑↑MSI, the
MetaNum+ tier switch at 10↑↑9e15, arrow levels 19–23 around `maxCols`, 10{1e6}3, Graham's number,
ordinal levels, and reciprocals and negatives of large values. Random families: plain doubles, near
2^53, E, EE, tetration, arrows (any level and around `maxCols`), `expande`, `aperiote`, `epsilonate`.
About 12% of random values are reciprocals and 10% are negatives.

**Added 2026-12-30.** The checks above were clean while the level-20+ arrow code was wrong, because they
used base 10 almost everywhere and compared the library only with itself. New: values from a random score
(`score(23.7)`, see [scorer.md](scorer.md)), bases in (1, 2), exactly 2 and with a fraction (`arrowBase`),
`order.*` (which value is larger follows from how it was made), `format.reads-back`, and `--oracle`. On the
code of that day a default run plus one oracle run reported 72 failures; the old fuzzer reported none.

**Added 2026-12-31: `text.*`.** Core text was only checked one value at a time, in a list of known failures, so nobody saw that
two numbers could share a text or change places. `text.reads-back`, `text.distinct` and `text.order` compare neighbouring values after
`toString()` and `fromString()`. Core may round digits (relative 1e-5); MetaNum+ gets no allowance. On the code before #137, seed 1 reported
1,243 failures in values without a layer; now none. Values with a layer have their own ids (`text.order-layer`).

**Writing a known-failure reason:** say what the user loses (order, two numbers with one text, a far smaller value, or digits only),
not just that the check fails.

**Properties** (per implementation): `cmp.antisymmetric`, `add.commutes`, `mul.commutes`, `add.bound`,
`sub.sign`, `mul.bound`, `div.undoes-mul`, `div.is-mul-rec`, `pow.log`, `binary.no-nan`,
`binary.immutable`, `json.roundtrip`, `string.roundtrip` (MetaNum+), `rec.involution`, `unary.no-nan`,
`unary.immutable`. `diff.<op>` compares core and MetaNum+ on add, sub, mul, div, pow, cmp. A difference
is DIFF, not FAIL: MetaNum+ fixes some core bugs on purpose, so a human decides which side is wrong.
`SLOW` flags any single check over 25 ms (`--slow-ms`).

**Tolerances** follow the repo norms. Float64 resolution is not a bug: `2^53 − 1` minus E-form `2^53`
can be 0, and `(a·b)/b` keeps the product exponent's last-bit error. Results compare "close" in log10,
or structurally with only the bottom mantissa differing. "Same Number, but `eq()` is false" is reported
separately because it means two stored spellings of one value. That is how the sub-unit bug in
upstream #66 showed up.

**Output** groups failures by signature (`FAIL | property | impl | family of a × family of b`), largest
first, with examples and a `node -e` repro that rebuilds both operands from JSON. `fuzz.known.json`
lists signatures that are already triaged (`{"match": "<regex>", "reason": "<id>"}`). Those print as
KNOWN and do not fail the run. Seeds 1–6 at the default size (about 214,000 checks each) are clean on
2026-12-14.

## Oddity hunting plan

The goals: find the problems that matter in practice, make edge cases boring, and find slow paths to
speed up without losing accuracy.

1. **Random × random, inside the scoring system too.** `npm run fuzz` pairs random values from
   every family. `--scorer` does the same for the scorer: random values sorted by `cmp` must get
   non-decreasing scores.
2. **Edge × random and edge × edge.** These are the `edge-random` and `edge` modes; `edge` is exhaustive
   over the corpus. When a bug involves a boundary that is not in the corpus, add it to `EDGE`.
3. **Several Node versions.** V8 releases differ in the last bit of `Math.log10` / `Math.pow`, and
   ill-conditioned values amplify that (10{21}2.5 stores different arrays on Node 22 and 26). CI runs
   22, 24, and 26. Locally: `npm i --no-save node@22` in a scratch folder, then run with
   `<folder>/node_modules/.bin/node`.
4. **Speed.** SLOW signatures point at pathological inputs. Confirm with `npm run bench`
   (`bench-matrix.js`) before and after any change. A speedup counts only if the suites and the fuzzer
   stay clean.
5. **Grow the generators, not just the seed count.** A new family or edge value finds more than ten
   more seeds of the same families. Families still missing: `megote` and above, layers (`1ε` towers via
   the API), fractional arrow levels, non-integer bases, and values built by chains of
   operations (results of results).

### When to use a group of agents

Run the fuzzer for finding failures: it is free and repeatable. Use agents for what it cannot do, once
before a release or after a change to arrows, the parser or `format()`:

1. `node test_fuzz.js` with 3 new seeds and one `--oracle` run. If it fails, fix that first.
2. Two to four agents, each with one area and about 40 generated cases from it, asked which results look
   wrong and why, not to generate more cases.
3. Every confirmed finding becomes a rule or a value family in the fuzzer, so it is found for free next time.

### Brief for a hunting agent

Paste this, with one focus area filled in:

> Hunt for oddities in MetaNum / MetaNum+ in `<focus: e.g. sub-unit arithmetic | arrow levels 15–30 |
> ordinal levels | the scorer | slow paths>`. Use `node test_fuzz.js` with new seeds and `--only` /
> `--mode`, `node test_properties.js [--impl=plus]`, and small `node -e` probes. Build values through the
> API, not strings. Judge results by the "Bug vs. Expected" norms in AGENTS.md: float64 resolution and
> representation-level absorption are expected; monotonicity breaks, value collapse, NaN from finite
> input, round-trip failures, mutation, and non-termination are bugs. For each finding: reduce it to the
> smallest operands, say whether it is core or MetaNum+ (check both), check `docs/defects.md`,
> `fuzz.known.json`, `test_properties*.known.json`, and open upstream issues/PRs for duplicates, and give
> a runnable repro with expected vs actual. Do not fix anything. Report a table: finding, impl, repro,
> class (bug / expected / unsure), duplicate of. Add a generator or edge value to `test_fuzz.js` for any
> family you had to probe by hand.
