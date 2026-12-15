"use strict";

const assert = require("assert");
const { performance } = require("perf_hooks");
const MetaNum = require("./metanum-plus.js");
const Codec = require("./metanum-plus.js"); // codec functions are statics on the class
const { createFormatter } = require("./metanum-format.js");
const { formatHierarchy, maximize, hereditaryOrdinal } = require("./metanum-ordinals.js");

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failed++;
    console.error("FAIL |", name, "|", err.message);
  }
}

// ── 1. Lossless Codec (Canonical String, Binary, Base64URL) ───────────────
check("Lossless canonical string, binary & base64 round-trips across all regimes", () => {
  const highArr = new Array(26).fill(0);
  highArr[0] = 10.123456789; highArr[25] = 2; highArr[24] = 3; highArr[10] = 7;
  const samples = [
    MetaNum.ZERO,
    MetaNum.NaN,
    MetaNum.POSITIVE_INFINITY,
    MetaNum.NEGATIVE_INFINITY,
    new MetaNum(1234.567890123456),
    new MetaNum(-0.25),
    MetaNum.TEN.pow(-500),
    new MetaNum("1e500"),
    new MetaNum("ee500"),
    new MetaNum("F100"),
    new MetaNum("G10"),
    MetaNum.GRAHAMS_NUMBER,
    new MetaNum("!Aa10"),
    new MetaNum("1ε100"),
    new MetaNum("1ε100").rec(),
    MetaNum.fromArray([highArr])
  ];

  for (const s of samples) {
    const cStr = Codec.toCanonicalString(s);
    const fromC = Codec.fromCanonicalString(cStr);
    const bin = Codec.toBinary(s);
    const fromB = Codec.fromBinary(bin);
    const b64 = Codec.toBase64(s);
    const from64 = Codec.fromBase64(b64);

    if (s.isNaN()) {
      assert.ok(fromC.isNaN() && fromB.isNaN() && from64.isNaN());
    } else if (s.isInfinite()) {
      assert.strictEqual(fromC.isNegative(), s.isNegative());
      assert.strictEqual(fromB.isNegative(), s.isNegative());
      assert.strictEqual(from64.isNegative(), s.isNegative());
    } else {
      assert.ok(fromC.eq(s), `Canonical mismatch for ${cStr}`);
      assert.ok(fromB.eq(s), `Binary mismatch for ${cStr}`);
      assert.ok(from64.eq(s), `Base64 mismatch for ${cStr}`);
    }
  }
  // Verify compact binary size for Tier-0 1e500 (1 header + 1 varint + 8 f64 = 10 bytes!)
  assert.strictEqual(Codec.toBinary(new MetaNum("1e500")).length, 10);
});

// ── 2. Compiled Formatter & Parser ────────────────────────────────────────
check("Custom suffixes + paired suffix parser", () => {
  const fmt = createFormatter({
    suffixes: ["", "K", "M", "B", "T", "Qa", "Qi"],
    precision: 2
  });
  assert.strictEqual(fmt.format(1500), "1.50K");
  assert.strictEqual(fmt.format(2.5e15), "2.50Qa");
  assert.ok(fmt.parse("2.50Qa", { mode: "suffix" }).eq(2.5e15));
});

check("PsiCubed variants: prefixed, lazy, and RLE (G{n} ONLY when n >= 4)", () => {
  const fPref = createFormatter({ psiVariant: "prefixed", precision: 3 });
  const fLazy = createFormatter({ psiVariant: "lazy", precision: 4 });
  const fRle = createFormatter({ psiVariant: "rle", precision: 0 });

  assert.strictEqual(fPref.format(new MetaNum("F100")), "1.000F100");
  assert.strictEqual(fLazy.format(new MetaNum("F100")), "F100.0000");

  // RLE rule: n = 1, 2, 3 -> repeated letters; n >= 4 -> X{n}
  // Use base 20 (> MAX_E ≈ 15.95) so e-count is not folded into r0[0]
  const vSmall = MetaNum.fromArray([[20, 2, 2, 3]]); // G*3, F*2, e*2, base 20
  assert.strictEqual(fRle.format(vSmall), "GGGFFee20");
  assert.ok(fRle.parse("GGGFFee20", { mode: "psi" }).eq(vSmall));

  const vBig = MetaNum.fromArray([[20, 5, 2, 4]]);   // G*4, F*2, e*5, base 20
  assert.strictEqual(fRle.format(vBig), "G{4}FFe{5}20");
  assert.ok(fRle.parse("G{4}FFe{5}20", { mode: "psi" }).eq(vBig));
});

check("Hyper-E, Arrow, and fullPrecision lossless modes", () => {
  const fHyp = createFormatter({ notation: "hypere", precision: 0 });
  assert.strictEqual(fHyp.format(new MetaNum("ee500")), "E500#2");
  assert.ok(fHyp.parse("E500#2", { mode: "hypere" }).eq(new MetaNum("ee500")));

  const fArr = createFormatter({ notation: "arrow", precision: 0 });
  assert.strictEqual(fArr.format(new MetaNum("G10")), "10{3}10");
  assert.ok(fArr.parse("10{3}5", { mode: "arrow" }).eq(MetaNum.TEN.arrow(3)(5)));

  const fFull = createFormatter({ fullPrecision: true });
  const g = MetaNum.GRAHAMS_NUMBER;
  assert.ok(fFull.parse(fFull.format(g), { mode: "canonical" }).eq(g));
});

// ── 3. Ordinals, Hierarchy Readings (ASCII / Unicode / LaTeX) & Maximize ──
check("Hierarchy readings in ASCII, Unicode, and LaTeX", () => {
  const f100 = new MetaNum("F100");
  const g10 = new MetaNum("G10");
  const eps = new MetaNum("1ε100");

  assert.strictEqual(formatHierarchy(f100, { hierarchy: "fgh", style: "unicode" }), "f_{3}(100)");
  assert.strictEqual(formatHierarchy(f100, { hierarchy: "hh", style: "unicode" }), "H_{ω³}(100)");
  assert.strictEqual(formatHierarchy(f100, { hierarchy: "hh", style: "ascii" }), "H_{w^3}(100)");
  assert.strictEqual(formatHierarchy(f100, { hierarchy: "hh", style: "latex" }), "H_{\\omega^{3}}(100)");

  assert.strictEqual(formatHierarchy(g10, { hierarchy: "fgh", style: "unicode" }), "f_{4}(10)");
  assert.strictEqual(formatHierarchy(eps, { hierarchy: "fgh", style: "ascii" }), "f_{e_0}(99)");
  assert.strictEqual(formatHierarchy(eps, { hierarchy: "fgh", style: "unicode" }), "f_{ε₀}(99)");
  assert.strictEqual(formatHierarchy(eps, { hierarchy: "fgh", style: "latex" }), "f_{\\varepsilon_0}(99)");
});

check("Ordinal Markup maximize() and hereditaryOrdinal() in ASCII/Unicode/LaTeX", () => {
  // Base 10: 9 + 1 -> 10 (which is ω)
  const m1 = maximize(9, 1, 10);
  assert.strictEqual(m1.ord, 10);
  assert.strictEqual(m1.over, 0);
  assert.strictEqual(m1.carried, true);

  assert.strictEqual(hereditaryOrdinal(10, 10, "ascii"), "w");
  assert.strictEqual(hereditaryOrdinal(10, 10, "unicode"), "ω");
  assert.strictEqual(hereditaryOrdinal(10, 10, "latex"), "\\omega");

  // Base 3: 27 = 3^3 -> ω^ω
  assert.strictEqual(hereditaryOrdinal(27, 3, "ascii"), "w^w");
  assert.strictEqual(hereditaryOrdinal(27, 3, "unicode"), "ω^ω");
  assert.strictEqual(hereditaryOrdinal(27, 3, "latex"), "\\omega^{\\omega}");

  // Base 10: 235 = 2*10^2 + 3*10 + 5 -> ω²·2+ω·3+5
  assert.strictEqual(hereditaryOrdinal(235, 10, "ascii"), "w^2*2+w*3+5");
  assert.strictEqual(hereditaryOrdinal(235, 10, "unicode"), "ω²·2+ω·3+5");
  assert.strictEqual(hereditaryOrdinal(235, 10, "latex"), "\\omega^{2}\\cdot 2+\\omega\\cdot 3+5");
});

// ── 4. Quick compiled formatter speed check ───────────────────────────────
const fastFmt = createFormatter({ psiVariant: "prefixed", precision: 3 });
const e500 = new MetaNum("1e500");
const f100 = new MetaNum("F100");
for (let i = 0; i < 2000; i++) { fastFmt.format(e500); fastFmt.format(f100); }
const t0 = performance.now();
for (let i = 0; i < 100000; i++) fastFmt.format(e500);
const nsE500 = ((performance.now() - t0) / 100000) * 1e6;
const t1 = performance.now();
for (let i = 0; i < 100000; i++) fastFmt.format(f100);
const nsF100 = ((performance.now() - t1) / 100000) * 1e6;

console.log(`MetaNum+ Round 3 tests: ${passed} passed, ${failed} failed`);
console.log(`Compiled createFormatter speed: 1e500=${nsE500.toFixed(0)} ns/op, F100=${nsF100.toFixed(0)} ns/op`);
if (failed > 0) process.exit(1);
