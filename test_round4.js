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
  assert.ok(parseHierarchy("f_{0}(42)").eq(43)); // n + 1, as H_{ω^0}
  assert.ok(parseHierarchy("H_{ω^0}(42)").eq(43));
  assert.ok(parseHierarchy("H_{0}(42)").eq(42));
  assert.strictEqual(formatHierarchy(42), "f_{0}(41)");
  assert.strictEqual(formatHierarchy(42, { hierarchy: "hh" }), "H_{0}(42)");
  assert.strictEqual(formatHierarchy(0), "0");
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

// The review of 2027-01-02
check("A value and its negative and reciprocal round on their own in one formatter", () => {
  const v = MetaNum.parseNotation("10{ω×4+1}10{{3}}1e20");
  for (const rounding of ["floor", "ceil"]) {
    const one = MetaNum.createFormatter({ rounding });
    for (const x of [v, v.neg(), v.rec(), v.neg().rec(), v]) assert.strictEqual(one.format(x), MetaNum.createFormatter({ rounding }).format(x));
  }
});

check("Hexadecimal text is a number or NaN, not 0", () => {
  for (const text of ["0x10.5", "0x10K", "0x10Qa", "0x10G5", "0x10,000", "0xfg", "-0x10.5"]) assert.ok(MetaNum.parseNotation(text).isNaN(), text);
  for (const [text, value] of [["0x10", 16], ["-0xff", -255], ["0x10x2", 32], ["2e0x3", 6], ["0x10+1", 17]]) assert.ok(MetaNum.parseNotation(text).eq(value), text);
  const long = MetaNum.parseNotation("0x" + "f".repeat(300));
  assert.ok(long.div(MetaNum.from(16).pow(300)).sub(1).abs().lt(1e-9), String(long));
});

check("A smaller term of H does not carry a larger one into the next ordinal", () => {
  require("./metanum-hardy.js");
  const f = MetaNum.createFormatter({ notation: "fgh" }), read = (s) => f.parse("H_{" + s + "}(10)");
  const a = read("ω^(ω^ω+1)·100"), b = read("ω^(ω^ω+1)·100+ω^(ω^ω)·3");
  assert.ok(b.gte(a));
  assert.ok(b.lt(read("ω^(ω^ω+2)·2")));
  assert.ok(b.lt(read("ω^(ω^ω+3)")));
});

check("H_{ω^(ω^k)·c} stays below H_{ω^(ω^(ω+1))} for a k past the row", () => {
  const read = (s) => MetaNum.parseHierarchy("H_{ω^(" + s + "}(10)"), above = read("ω^(ω+1))");
  for (const k of [18, 19, 20, 30]) for (const c of [2, 3]) {
    const x = read("ω^" + k + ")·" + c);
    assert.ok(x.gte(read("ω^" + k + ")")), k + " " + c);
    assert.ok(x.lt(read("ω^" + (k + 1) + ")")), k + " " + c);
    assert.ok(x.lt(above), k + " " + c);
  }
});

check("_repeatArrow ends for a count or an argument that is not finite", () => {
  const { Core } = MetaNum;
  assert.ok(Core._repeatArrow(new Core(1e10), 3, Infinity).eq(Infinity));
  assert.ok(Core._repeatArrow(new Core(NaN), 3, 1e15).isNaN());
  assert.ok(Core._repeatArrow(new Core(Infinity), 3, 1e15).eq(Infinity));
});

// The second review of 2027-01-02
check("Arrow levels from 20 up with a base past 2^53", () => {
  const from = (text) => MetaNum(text), big = from(10).arrow(25)(3);
  for (const text of ["1e16", "1e20", "1e300", "ee20", "F5", "G5", "10{19}3", "10{20}3", "10{25}3", "10{40}7"]) for (const level of [20, 21, 25, 30, 60]) {
    let before = null;
    for (const height of [0.5, 0.99, 1, 1.5, 2, 3, 10, 100, 1e17]) {
      const value = from(text).arrow(level)(height);
      assert.ok(!value.isNaN() && (before === null || value.gte(before)), text + "{" + level + "}" + height);
      assert.ok(from(value.toString()).eq(value), "reads back " + text + "{" + level + "}" + height);
      before = value;
    }
  }
  assert.ok(big.arrow(25)(100).gt(big.arrow(25)(3)));
  assert.ok(from("1e20").arrow(25)(0.5).eq(1e10));
  assert.ok(big.aperiote(50).gt(big) && MetaNum.BEAF(big, 3, 60).eq(big.arrow(60)(3)));
});

check("Ordinal operators keep one rule up to 2^53, and x^h for a height below 1", () => {
  assert.ok(MetaNum(9.9e9).aperionate(1.5).lte(MetaNum(1e10).aperionate(1.5)));
  assert.ok(MetaNum(1e10).multiexplode(2.1).lte(MetaNum(1e15).multiexplode(2.1)));
  for (const name of ["aperiote", "expande", "megote", "iterate", "epsilonate"]) for (const x of [1e10, 1e20]) assert.ok(MetaNum(x)[name](0.5).div(Math.sqrt(x)).sub(1).abs().lt(1e-9), name + " " + x);
});

check("toString of the names Ee to Ze reads back", () => {
  for (const v of [MetaNum.BEAF("F5", 3, 5, 7), MetaNum("Aa5").aperionate(9.5)]) assert.ok(MetaNum(v.toString()).eq(v), v.toString());
});

check("Roots, logs and remainders of the review", () => {
  const near = (a, b) => assert.ok(MetaNum(a).div(b).sub(1).abs().lt(1e-9), a + " " + b), { Core } = MetaNum;
  for (const [x, h] of [["1e302", 9], ["1e200", 10], ["F100", 2]]) near(MetaNum(x).pent_root(h), MetaNum.megaRoot(x, h, 3));
  for (const [x, y] of [["1", "1e-310"], ["1e-305", "3e-312"]]) assert.ok(MetaNum(x).mod(y).lt(y) && MetaNum(x).mod(y).gte(0));
  near(new Core(1e-16).mod(3e-17).toNumber(), 1e-17);
  for (const [x, y] of [[13, 0.013], [1.664, 0.026], [1e9, 0.013]]) near(new Core(x).mod(y).add(1).toNumber(), 1 + x % y);
  for (const h of [0.5, 2, 3, 1000.5]) assert.ok(MetaNum(1).pent_root(h).eq(1));
  for (const x of [-20, -1, -5]) assert.ok(MetaNum(x).layeradd(0).eq(x));
  for (const x of [2.71829, 3, 1e10]) { // (just above and far past e, where the root is found by a formula)
    const roots = [999999, 1000001, 2e6, 1e8].map((degree) => MetaNum(x).linear_sroot(degree));
    roots.forEach((root, i) => assert.ok(i === 0 || root.lte(roots[i - 1].mul(1 + 1e-15)), x + " " + i));
  }
  near(MetaNum(2.7182818).linear_sroot(1e9), Math.exp(1 / Math.E));
  for (const h of [2.0001, 2.5]) near(MetaNum(5).iteratedlog(h), new Core(5).iteratedlog(h).toNumber());
  near(MetaNum(-0.5).layeradd(1), Math.pow(10, -0.5));
  assert.ok(MetaNum(10).slog(0.1).isNaN() && MetaNum(100).slog(0.5).isNaN() && MetaNum(2).pent_log(0.5).isNaN());
  near(MetaNum("ee308").linear_sroot(0.5), MetaNum("ee308").root(0.5));
  const began = Date.now();
  near(MetaNum(3).linear_sroot(1e9), Math.exp(1 / Math.E));
  assert.ok(Date.now() - began < 1000);
  assert.ok(new Core(0).root(-1).eq(Infinity) && MetaNum(0).tetr(1, 3).eq(0) && MetaNum(0).tetr(2, 3).eq(1));
});

check("A count past the doubles is not a small one", () => {
  const many = "9".repeat(400), f = MetaNum.createFormatter({ notation: "fgh" }), H = MetaNum.parseHierarchy;
  assert.ok(f.parse("f_{ω+1}^" + many + "(10)").gt(f.parse("f_{ω+1}^5(10)")));
  for (const a of ["ω^(ω+1)", "ω^ω"]) assert.ok(H("H_{" + a + "·" + many + "+ω}(10)").gt(H("H_{" + a + "·5+ω}(10)")));
});

check("Typed text: sums, signs, powers, percent, superscripts", () => {
  const P = MetaNum.parseNotation, near = (text, value) => assert.ok(P(text).sub(value).abs().lte(1e-12 * Math.abs(value)), text + " is " + P(text));
  for (const [text, value] of [["-2+3", 1], ["2*2+3", 7], ["2+3*4", 14], ["1/2+3", 3.5], ["10+4%", 10.04], ["-1+2+3", 4], ["1e+5*2", 2e5], ["2^2^-1", Math.SQRT2], ["10^10^-1", Math.pow(10, 0.1)],
    ["2^-1", 0.5], ["10⁶ million", 1e12], ["10⁶M", 1e12], ["2²K", 4000], ["10^5%", Math.pow(10, 0.05)], ["50%", 0.5], ["1.5e−5", 1.5e-5], ["1.5×10⁻⁵", 1.5e-5], ["+5", 5], ["1/2^-1", 2], ["-e3+e3", 0], ["-1e3+e3", 0], ["2+e3", 1002], [".5+.5+.5", 1.5], ["E+5", 1e5], ["e+5", 1e5], ["1e+5", 1e5]]) near(text, value);
  assert.ok(MetaNum("-2+3").eq(1));
  assert.ok(P("1/F5⁻¹").eq(MetaNum("F5")) && P("F5^-1").eq(MetaNum("F5").rec()));
  assert.ok(P("F+5").eq(MetaNum("F5")) && P("f_{2}^2(14.846)^-1").eq(P("f_{2}^2(14.846)").rec()));
  assert.ok(P("+Ab5.301").eq(P("Ab5.301")) && P("+AaE9.000").eq(P("AaE9.000")));
  assert.ok(P("FG{4}10").eq(P("FGGGG10")));
  const psi = MetaNum.createFormatter({ notation: "psicubed" });
  assert.ok(psi.parse("+K5").eq(psi.parse("K5")));
  for (const text of ["0x10 000", "0x10'500", "0x1,0x100"]) assert.ok(P(text).isNaN(), text);
  const layered = MetaNum("! [10] [5,308] [3,309]");
  for (const x of [layered, layered.neg(), layered.rec()]) assert.ok(P(x.toString()).eq(x), x.toString());
});

check("Text goes up with the value", () => {
  const P = MetaNum.parseNotation, rises = (options, values) => {
    const f = MetaNum.createFormatter(options), read = values.map((v) => f.parse(f.format(v)));
    read.forEach((v, i) => assert.ok(!v.isNaN() && (i === 0 || v.gte(read[i - 1].mul(1 - 1e-9))), JSON.stringify(options) + " " + f.format(values[i])));
  };
  const heights = (level, list) => list.map((h) => MetaNum.TEN.arrow(level)(h));
  for (const notation of ["beaf", "arrow", "hypere"]) for (const precision of [0, 1, 3]) for (const level of [2, 10]) for (const v of heights(level, [1e16, 1e30])) { // (it was 10{level}10, by its text)
    const f = MetaNum.createFormatter({ notation, precision });
    assert.ok(f.parse(f.format(v)).gt(MetaNum.TEN.arrow(level)(1e8)), notation + " " + precision + " " + f.format(v));
  }
  rises({ nesting: 1 }, heights(10, [999999999, 1e9, 1e12, 9e15]));
  for (const mantissa of [true, false]) for (const level of [5, 8, 20, 39, 60]) rises({ notation: "psicubed", mantissa }, heights(level, [999999000, 999999999.5, 1e9, 1.001e9, 1e10, 1e16]));
  for (const options of [{ layers: "ordinal" }, { notation: "beaf", layers: "braces" }]) rises({ nesting: Infinity, ...options }, ["AaAa1e10", "AaAa1.2e10", "AaAa1e12"].map((t) => P(t)));
});

check("1/F6.3 without a mantissa is E-F5.3", () => {
  const f = MetaNum.createFormatter({ notation: "letter", mantissa: false });
  assert.strictEqual(f.format(MetaNum.parseNotation("F6.3").rec()), "E-F5.300");
  assert.strictEqual(f.format(MetaNum.parseNotation("F1000.5").rec()), "E-F999.500");
  assert.strictEqual(MetaNum.createFormatter({ notation: "metanum" }).format(MetaNum.fromArray([[10000000000.3, 4]]).rec()), "E-F5");
});

check("notation metanum: whole numbers from 1,000 up, and undefined is the default", () => {
  const f = MetaNum.createFormatter({ notation: "metanum", layers: undefined, exponentLetter: undefined });
  assert.deepStrictEqual([12.5, 1258.9, 123456.7].map((x) => f.format(x)), ["12.500", "1,259", "123,457"]);
  assert.strictEqual(f.format(MetaNum("10{{1}}1e50")), "Ab1.000E50");
});

check("A shortened save throws", () => {
  const save = MetaNum("1.5e500").toBase64();
  assert.throws(() => MetaNum.fromBase64(save.slice(0, -1)));
  for (const text of ["", save.slice(0, 1)]) assert.throws(() => MetaNum.fromBase64(text));
  assert.throws(() => MetaNum.fromBase64("*" + save.slice(1)));
  assert.throws(() => MetaNum.fromBinary(MetaNum("1.5e500").toBinary().slice(0, -2)));
});

console.log(`MetaNum+ Round 4 tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
