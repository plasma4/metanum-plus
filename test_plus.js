"use strict";

const assert = require("assert");
const MetaNum = require("./metanum-plus.js");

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

// 1. Aliases & predicates
check("isPos / isNeg / isInt / isNan / isZero", () => {
  assert.strictEqual(new MetaNum(5).isPos(), true);
  assert.strictEqual(new MetaNum(0).isPos(), false);
  assert.strictEqual(new MetaNum(-5).isNeg(), true);
  assert.strictEqual(new MetaNum(0).isZero(), true);
  assert.strictEqual(new MetaNum(0.25).isZero(), false);
  assert.strictEqual(new MetaNum(0.25).isPos(), true);
  assert.strictEqual(new MetaNum(-0.25).isNeg(), true);
  assert.strictEqual(new MetaNum(42).isInt(), true);
  assert.strictEqual(new MetaNum(42.5).isInt(), false);
  assert.strictEqual(MetaNum.NaN.isNan(), true);
  assert.strictEqual(MetaNum.isZero(0), true);
  assert.strictEqual(MetaNum.isPos(10), true);
  assert.strictEqual(MetaNum.isNeg(-10), true);
});

check("sgn()", () => {
  assert.strictEqual(new MetaNum(10).sgn(), 1);
  assert.strictEqual(new MetaNum(0.25).sgn(), 1);
  assert.strictEqual(new MetaNum(0).sgn(), 0);
  assert.strictEqual(new MetaNum(-10).sgn(), -1);
  assert.strictEqual(new MetaNum(-0.25).sgn(), -1);
  assert.ok(Number.isNaN(MetaNum.NaN.sgn()));
});

check("recip / fmod", () => {
  assert.ok(new MetaNum(4).recip().eq(0.25));
  assert.ok(new MetaNum(0.25).recip().eq(4));
  assert.ok(new MetaNum(17).fmod(5).eq(2));
});

// 2. Logs & powers
check("log2 plain, sub-unit, E-level, EE-level", () => {
  assert.ok(Math.abs(new MetaNum(1024).log2().toNumber() - 10) < 1e-12);
  assert.ok(Math.abs(new MetaNum(0.25).log2().toNumber() - -2) < 1e-12);
  assert.ok(Math.abs(new MetaNum("1e300").log2().toNumber() - 300 * Math.log2(10)) < 1e-9);
  assert.ok(new MetaNum("ee100").log2().gt(new MetaNum("1e99")));
  assert.ok(new MetaNum(-1).log2().isNaN());
  assert.strictEqual(new MetaNum(0).log2().isInfinite(), true);
  assert.ok(MetaNum.log2(8).eq(3));
});

check("pLog10 and absLog10", () => {
  assert.ok(new MetaNum(1000).pLog10().eq(3));
  assert.ok(new MetaNum(0).pLog10().eq(0));
  assert.ok(new MetaNum(-100).pLog10().eq(0));
  assert.ok(new MetaNum(-1000).absLog10().eq(3));
  assert.ok(new MetaNum("1e500").pLog10().eq(500));
});

check("pow10, pow_base, sqr, square, trunc", () => {
  assert.ok(new MetaNum(500).pow10().eq(new MetaNum("1e500")));
  assert.ok(MetaNum.pow10(3).eq(1000));
  assert.ok(new MetaNum(10).pow_base(2).eq(1024));
  assert.ok(new MetaNum(12).sqr().eq(144));
  assert.ok(new MetaNum("1e500").square().eq(new MetaNum("1e1000")));
  assert.ok(new MetaNum(3.9).trunc().eq(3));
  assert.ok(new MetaNum(-3.9).trunc().eq(-3));
});

// 3. Clamping & abs comparison
check("clamp, clampMin, clampMax", () => {
  assert.ok(new MetaNum(5).clamp(10, 20).eq(10));
  assert.ok(new MetaNum(25).clamp(10, 20).eq(20));
  assert.ok(new MetaNum(15).clamp(10, 20).eq(15));
  assert.ok(new MetaNum(5).clampMin(10).eq(10));
  assert.ok(new MetaNum(25).clampMax(20).eq(20));
});

check("cmpabs, minabs, maxabs", () => {
  assert.strictEqual(new MetaNum(-10).cmpabs(5), 1);
  assert.strictEqual(new MetaNum(-5).cmpabs(5), 0);
  assert.ok(new MetaNum(-10).minabs(5).eq(5));
  assert.ok(new MetaNum(-10).maxabs(5).eq(-10));
});

// 4. BreakEternity-style constructors
check("fromValue / fromValue_noAlloc", () => {
  const x = new MetaNum("1e500");
  assert.strictEqual(MetaNum.fromValue_noAlloc(x), x);
  assert.notStrictEqual(MetaNum.fromValue(x), x);
  assert.ok(MetaNum.fromValue_noAlloc(42).eq(42));
});

check("fromMantissaExponent", () => {
  assert.ok(Math.abs(MetaNum.fromMantissaExponent(2.5, 4).toNumber() - 25000) < 1e-9);
  assert.ok(Math.abs(MetaNum.fromMantissaExponent(3, 500).log10().toNumber() - (500 + Math.log10(3))) < 1e-12);
  assert.ok(MetaNum.fromMantissaExponent(-3, 500).isNeg());
  assert.ok(MetaNum.fromMantissaExponent(0, 500).isZero());
  assert.ok(MetaNum.fromMantissaExponent(5, -3).eq_tolerance(0.005, 1e-12));
});

check("class name is MetaNum, trig/hyperbolic, huge * 1/huge, and core forwarding", () => {
  assert.strictEqual(MetaNum.name, "MetaNum");
  assert.ok(Math.abs(new MetaNum(Math.PI / 2).sin().toNumber() - 1) < 1e-12);
  assert.ok(Math.abs(new MetaNum(0).cos().toNumber() - 1) < 1e-12);
  assert.ok(new MetaNum(1000).sinh().gt(new MetaNum("1e400")));
  assert.ok(new MetaNum(1000).cosh().eq(new MetaNum(1000).sinh()));
  assert.strictEqual(new MetaNum(1000).tanh().toNumber(), 1);
  assert.ok(new MetaNum("1e500").asinh().log10().gt(2));
  // Huge * (1/huge) == 1
  assert.ok(new MetaNum("F100").mul(new MetaNum("F100").rec()).eq(1));
  assert.ok(new MetaNum("1ε100").mul(new MetaNum("1ε100").rec()).eq(1));
  // Raw number fast paths
  assert.ok(new MetaNum("1e500").add(0).eq("1e500"));
  assert.ok(new MetaNum("1e500").mul(1).eq("1e500"));
  assert.ok(new MetaNum("1e500").mul(2).div(2).eq_tolerance("1e500", 1e-12));
  // Core hyperop forwarding
  assert.ok(new MetaNum(10).expande(5).gt("G10"));
  assert.ok(new MetaNum("1e500").slog().gt(2));
  assert.ok(new MetaNum(5).factorial().eq(120));
});

check("fromComponents", () => {
  assert.ok(MetaNum.fromComponents(1, 0, 42).eq(42));
  assert.ok(MetaNum.fromComponents(-1, 0, 42).eq(-42));
  assert.ok(MetaNum.fromComponents(0, 0, 0).isZero());
  assert.ok(MetaNum.fromComponents(1, 1, 500).eq(new MetaNum("1e500")));
  assert.ok(MetaNum.fromComponents(1, 2, 500).eq(new MetaNum("ee500")));
  assert.ok(MetaNum.fromComponents(-1, 1, 500).eq(new MetaNum("-1e500")));
});

// Roadmap finding 3: the K05 marker for epsilonate(x, y), y in (1, 2), sat above
// epsilonate(x, 2) for bases below about 3 (base 3 decreased from y = 1.75 to 2).
check("epsilonate(x, y) increases through y in (1, 2] for small bases", () => {
  for (const x of [1.5, 2, 2.1, 2.16, 2.2, 2.21, 2.3, 2.5, 3, 3.5, 10, 1e20]) {
    let prev = new MetaNum(x);
    for (const y of [1.001, 1.25, 1.5, 1.75, 1.999, 2]) {
      const v = new MetaNum(x).epsilonate(y);
      assert.ok(v.gt(prev), `epsilonate(${x}, ${y}) = ${v} is not above ${prev}`);
      prev = v;
    }
  }
});

// Roadmap finding 10: hyper_log(10)(k) returned NaN ("stagnated") for values with more
// structure than a double height. Check that 10{k}h lands back on x, to a tolerance.
check("hyper_log(10)(k) of GGFF10, GF10, GGG10, GE100, F10 at levels 2 to 6", () => {
  for (const s of ["GGFF10", "GF10", "GGG10", "GE100", "F10"]) {
    const x = new MetaNum(s);
    const cx = MetaNum._arrowCoordinate(x);
    for (const k of [2, 3, 4, 5, 6]) {
      for (const h of [x.hyper_log(10)(k), MetaNum.hyper_log(x, 10, k)]) {
        assert.ok(!h.isNaN() && h.gte(1), `${s} hyper_log(10)(${k}) = ${h}`);
        const back = MetaNum._arrowCoordinate(MetaNum.TEN.arrow(k)(h));
        assert.ok(back && back.level === cx.level &&
          Math.abs(back.height - cx.height) <= 1e-9 * cx.height,
          `${s}: 10{${k}}(${h}) is ${JSON.stringify(back)}, not ${JSON.stringify(cx)}`);
      }
    }
  }
  assert.ok(new MetaNum("GGG10").hyper_log(10)(4).eq(4));
  assert.ok(new MetaNum("F10").hyper_log(10)(3).eq(2));
  assert.ok(new MetaNum("F10").hyper_log(10)(4).gt(1.3) && new MetaNum("F10").hyper_log(10)(4).lt(1.31));
  // Not base 10, or not a finite-arrow value: the core result is kept
  assert.ok(new MetaNum(-5).hyper_log(10)(3).isNaN());
});

// Roadmap finding 2: the MetaNum+ class threw "cannot be invoked without 'new'".
check("MetaNum(x) works without new, like core MetaNum", () => {
  const a = MetaNum(10), b = new MetaNum(10);
  assert.ok(a instanceof MetaNum && b instanceof MetaNum);
  assert.strictEqual(a.constructor, MetaNum);
  assert.strictEqual(Object.getPrototypeOf(a), MetaNum.prototype);
  assert.ok(a.eq(b) && MetaNum("F100").eq(new MetaNum("F100")) && MetaNum().eq(0));
  assert.strictEqual(MetaNum("1e500").add(MetaNum(1)).toString(), "E500");
  assert.ok(MetaNum.from(5).add(MetaNum.TEN).eq(15));
  assert.strictEqual(MetaNum.TierNum, MetaNum);
  // Statics that modules attach to the export later (megaLog, used by fractional arrows)
  // are visible to the class's own lookups
  const Full = require("./index.js");
  assert.strictEqual(Full, MetaNum);
  assert.strictEqual(typeof Full.megaLog, "function");
  const f = Full(3).arrow(2.5)(3);
  assert.ok(f.gt(Full(3).arrow(2)(3)) && f.lt(Full(3).arrow(3)(3)));
});

console.log(`MetaNum+ parity tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
