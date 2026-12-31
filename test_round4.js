"use strict";

const assert = require("assert");
const MetaNum = require("./metanum-plus.js");
const { createFormatter } = require("./metanum-format.js");
const { toRank, megaLog, megaRoot, megaLevel } = require("./metanum-plus.js");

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

// ── 1. Expanded Hyper-E & BEAF formatting & parsing ───────────────────────
check("BEAF formatting and round-trip parsing across regimes", () => {
  const fBeaf = createFormatter({ notation: "beaf", precision: 0 });
  assert.strictEqual(fBeaf.format(42), "{42}");
  assert.strictEqual(fBeaf.format(new MetaNum("1e500")), "{10, 500}");
  assert.strictEqual(fBeaf.format(MetaNum.TEN.pow(-500)), "1/{10, 500}");
  assert.strictEqual(fBeaf.format(new MetaNum("F100")), "{10, 100, 2}");
  assert.strictEqual(fBeaf.format(new MetaNum("G10")), "{10, 10, 3}");

  assert.ok(fBeaf.parse("{10, 500}", { mode: "beaf" }).eq("1e500"));
  assert.ok(fBeaf.parse("{10, 500}⁻¹", { mode: "beaf" }).eq(MetaNum.TEN.pow(-500)));
  assert.ok(fBeaf.parse("1/{10, 500}", { mode: "beaf" }).eq(MetaNum.TEN.pow(-500)));
  assert.ok(fBeaf.parse("{10, 5, 3}", { mode: "beaf" }).eq(MetaNum.TEN.arrow(3)(5)));
  assert.ok(fBeaf.parse("{10, 4, 1, 2}", { mode: "beaf" }).eq(MetaNum.TEN.expande(4)));
});

check("Hyper-E formatting and parsing (single & multi-hash)", () => {
  const fHyp = createFormatter({ notation: "hypere", precision: 0 });
  assert.strictEqual(fHyp.format(new MetaNum("1e500")), "E500");
  assert.strictEqual(fHyp.format(new MetaNum("ee500")), "E500#2");
  // E a#b is E applied b times to a: 10^^h is E1#h (E10#h is 10^^(h+1)), and
  // 10{L}h is E1#1#…#h with L-1 hyperions. "E10##10" is Extended Hyper-E for
  // E10#10#…#10 with ten 10s, far past 10^^^10, so it must not be printed for G10.
  assert.strictEqual(fHyp.format(new MetaNum("F100")), "E1#100");
  assert.strictEqual(fHyp.format(new MetaNum("G10")), "E1#1#10");
  assert.strictEqual(fHyp.format(new MetaNum("H10")), "E1#1#1#10");

  assert.ok(fHyp.parse("E1#5", { mode: "hypere" }).eq(MetaNum.TEN.tetrate(5)));
  assert.ok(fHyp.parse("E10#5", { mode: "hypere" }).eq(MetaNum.TEN.tetrate(6)));
  assert.ok(fHyp.parse("E1#1#5", { mode: "hypere" }).eq(MetaNum.TEN.arrow(3)(5)));
  assert.ok(fHyp.parse("E1#1#1#4", { mode: "hypere" }).eq(MetaNum.TEN.arrow(4)(4)));
  assert.ok(fHyp.parse("E1#(E100)", { mode: "hypere" }).eq(new MetaNum("FE100")));
  // the formatter and the core agree on every spelling the formatter writes
  for (const t of ["ee500", "eeee100", "F100", "FE100", "G10", "GGFF10", "H10"]) {
    const v = new MetaNum(t), text = createFormatter({ notation: "hypere", precision: 12 }).format(v);
    const back = createFormatter({ notation: "hypere" }).parse(text, { mode: "hypere" });
    assert.ok(back.toCore().eq(MetaNum.fromHyperE(text).toCore()), t + " " + text);
    const Core = v.toCore().constructor;
    const p = Core._arrowCoordinate(v.toCore()), q = Core._arrowCoordinate(back.toCore());
    assert.ok(back.eq(v) || (q && p.level === q.level && Math.abs(p.height - q.height) < 1e-9), t + " " + text);
  }
});

check("arrow, BEAF and Hyper-E heights come from the whole value, not the top count", () => {
  const f = (n) => createFormatter({ notation: n, precision: 3 });
  // GGFF10 = 10{4}(3 + log10 3): between 10{4}3 and 10{4}4, not 10{4}4
  const gg = new MetaNum("GGFF10");
  assert.strictEqual(f("arrow").format(gg), "10{4}3.477");
  assert.strictEqual(f("beaf").format(gg), "{10, 3.477, 4}");
  assert.strictEqual(f("hypere").format(gg), "E1#1#1#3.477");
  // 10^^(10^100) is below 10^^^3 = 10^^10^^10
  const fe = new MetaNum("FE100");
  assert.strictEqual(f("arrow").format(fe), "10{3}2.362");
  assert.ok(fe.lt(MetaNum.TEN.arrow(3)(3)));
  assert.notStrictEqual(f("beaf").format(fe), f("beaf").format(new MetaNum("FF10")));
  assert.strictEqual(f("beaf").format(new MetaNum("FF10")), "{10, 3, 3}");
  // each spelling reads back to the digits shown
  for (const n of ["arrow", "beaf", "hypere"]) {
    const back = f(n).parse(f(n).format(gg), { mode: n });
    assert.ok(back.gt(MetaNum.TEN.arrow(4)(3)) && back.lt(MetaNum.TEN.arrow(4)(4)), n);
    assert.strictEqual(f(n).format(back), f(n).format(gg), n);
  }
  assert.ok(f("beaf").parse("{10,{10,100},2}", { mode: "beaf" }).eq(fe));
});

// ── 2. R-Space Rank Monotonicity ──────────────────────────────────────────
check("toRank(x) is strictly increasing across all regimes", () => {
  const ladder = [
    new MetaNum("-1e500"),
    new MetaNum(-100),
    new MetaNum(-0.5),
    MetaNum.ZERO,
    new MetaNum("F100").rec(),
    MetaNum.TEN.pow(-500),
    new MetaNum(0.25),
    MetaNum.ONE,
    new MetaNum(10),
    new MetaNum(1234.5),
    new MetaNum("1e500"),
    new MetaNum("ee500"),
    new MetaNum("F10"),
    new MetaNum("F100"),
    new MetaNum("G5"),
    new MetaNum("G10"),
    MetaNum.GRAHAMS_NUMBER,
    new MetaNum("1ε100")
  ];
  for (let i = 1; i < ladder.length; i++) {
    const rPrev = toRank(ladder[i - 1]);
    const rCurr = toRank(ladder[i]);
    assert.ok(rCurr > rPrev, `toRank not strictly increasing at ${i}: ${rPrev} >= ${rCurr}`);
  }
});

// ── 3. Unified Mega-Inverse (megaLog, megaRoot, megaLevel) ────────────────
check("megaLog solves finite, fractional, and ordinal hyperop heights", () => {
  const t1 = MetaNum.TEN.tetrate(5.5);
  assert.ok(Math.abs(megaLog(t1, 10, 2).toNumber() - 5.5) < 1e-9);

  const t2 = MetaNum.TEN.arrow(3)(4);
  assert.ok(Math.abs(megaLog(t2, 10, 3).toNumber() - 4) < 1e-6);

  const t3 = MetaNum.TEN.aperiote(5);
  assert.ok(Math.abs(megaLog(t3, 10, "ω").toNumber() - 5) < 0.01);

  const t4 = MetaNum.TEN.expande(4);
  assert.ok(Math.abs(megaLog(t4, 10, "ω+1").toNumber() - 4) < 0.01);
});

check("megaRoot solves continuous real bases", () => {
  const t = new MetaNum(3).tetrate(3);
  assert.ok(Math.abs(megaRoot(t, 3, 2).toNumber() - 3) < 1e-6);

  const tPow = new MetaNum(7.5).pow(4);
  assert.ok(Math.abs(megaRoot(tPow, 4, 1).toNumber() - 7.5) < 1e-9);
});

check("megaLevel solves for hyperoperation level L (integer & fractional)", () => {
  const t2 = MetaNum.TEN.arrow(2)(5);
  assert.ok(Math.abs(megaLevel(t2, 10, 5).toNumber() - 2) < 1e-6);

  const t3 = MetaNum.TEN.arrow(3)(4);
  assert.ok(Math.abs(megaLevel(t3, 10, 4).toNumber() - 3) < 1e-4);

  const tFrac = MetaNum.TEN.arrow(2.5)(4);
  assert.ok(Math.abs(megaLevel(tFrac, 10, 4).toNumber() - 2.5) < 1e-3);
});

// ── 4. K01, K02, K04, K05 Guards in MetaNum+ ──────────────────────────────
check("K01/K02/K04/K05 guards hold in MetaNum+", () => {
  // K04: 1{L}b = 1 and 1.aperiote(b) = 1
  assert.ok(new MetaNum(1).aperiote(20).eq(1));
  assert.ok(new MetaNum(1).arrow(39)(39).eq(1));

  // K02: fractional base in (2, 3) does not stack-overflow megote
  const m25 = new MetaNum(2.5).megote(3);
  assert.ok(!m25.isNaN() && m25.gt(10));

  // K01: expande(4, 2.5) does not collapse to 10 and is > expande(3, 2.5)
  const e4 = new MetaNum(4).expande(2.5);
  const e3 = new MetaNum(3).expande(2.5);
  assert.ok(e4.gt(10) && e4.gt(e3), `Expected expande(4,2.5) > expande(3,2.5), got ${e4} vs ${e3}`);

  // K05: epsilonate(10, 1.5) is strictly < epsilonate(10, 2.5) (no collision)
  const ep15 = new MetaNum(10).epsilonate(1.5);
  const ep25 = new MetaNum(10).epsilonate(2.5);
  assert.ok(ep15.lt(ep25), "epsilonate(10, 1.5) must be < epsilonate(10, 2.5)");
});

// ── 5. Tier-1 Zero-GC Saturation & Fast Fractional Arrow ──────────────────
check("Tier-1 zero-GC saturation returns dominant operand without cloning", () => {
  const t1 = MetaNum.fromCore(new MetaNum.Core([[10], [1, 1], [1, 0, 1]], 1, 0));
  const t2 = MetaNum.fromCore(new MetaNum.Core([[20], [1, 1], [2, 0, 1]], 1, 0));
  assert.strictEqual(t1.add(t2), t2, "t1.add(t2) should return t2 directly (zero-GC)");
  assert.strictEqual(t2.add(t1), t2, "t2.add(t1) should return t2 directly (zero-GC)");
  assert.strictEqual(t1.mul(t2), t2, "t1.mul(t2) should return t2 directly (zero-GC)");
  assert.strictEqual(t2.sub(t1), t2, "t2.sub(t1) should return t2 directly (zero-GC)");
  assert.ok(t2.sub(t2).isZero(), "t2.sub(t2) should equal 0");
});

check("Fast fractional arrow matches core and accelerates megaLevel", () => {
  const fast = MetaNum.TEN.arrow(2.5)(4);
  const core = MetaNum.fromCore(MetaNum.Core.TEN.arrow(2.5)(4));
  assert.ok(fast.eq(core) || Math.abs(fast.toRank() - core.toRank()) < 1e-6, `Mismatch: ${fast} vs ${core}`);

  const t325 = MetaNum.TEN.arrow(3.25)(5);
  assert.ok(Math.abs(megaLevel(t325, 10, 5).toNumber() - 3.25) < 1e-3);
});

// ── 6. Bidirectional Hierarchy Parsing (ASCII / Unicode / LaTeX) ──────────
check("parseHierarchy parses FGH, Hardy, and SGH in ASCII, Unicode, and LaTeX", () => {
  const { formatHierarchy, parseHierarchy } = require("./metanum-ordinals.js");
  assert.ok(parseHierarchy("f_{0}(42)").eq(42));
  assert.ok(parseHierarchy("f_{2}(500)").eq("1e500"));
  assert.ok(parseHierarchy("f_{3}(100)").eq(MetaNum.TEN.tetr(100)));
  assert.ok(parseHierarchy("H_{ω³}(100)").eq(MetaNum.TEN.tetr(100)));
  assert.ok(parseHierarchy("H_{\\omega^{3}}(100)").eq(MetaNum.TEN.tetr(100)));
  assert.ok(parseHierarchy("f_{4}(10)").eq(MetaNum.TEN.arrow(3)(10)));
  assert.ok(parseHierarchy("f_{ω}(10)").gt(MetaNum.TEN.arrow(5)(10)));
  assert.ok(parseHierarchy("f_{w+1}(10)").gt(parseHierarchy("f_{w}(10)")));
  assert.ok(parseHierarchy("f_{\\varepsilon_0}(99)").gt(MetaNum.from("1ε50")));
  // Round-trip formatHierarchy -> parseHierarchy preserves regime ordering
  const samples = [MetaNum.from(42), MetaNum.from("1e500"), MetaNum.from("F100"), MetaNum.from("G10"), MetaNum.from("1ε50")];
  for (let i = 1; i < samples.length; i++) {
    const pPrev = parseHierarchy(formatHierarchy(samples[i - 1], { style: "latex" }));
    const pCurr = parseHierarchy(formatHierarchy(samples[i], { style: "latex" }));
    assert.ok(pCurr.gt(pPrev), `Expected monotone hierarchy parse at index ${i}: ${pPrev} < ${pCurr}`);
  }
});

console.log(`MetaNum+ Round 4 tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
