"use strict";

const assert = require("assert");
const { performance } = require("perf_hooks");
const CoreMetaNum = require("./metanum.js");
const TierNum = require("./metanum-plus.js");
const MetaNum = CoreMetaNum;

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

// 1. Tier classification & round-trip with MetaNum
check("Tier-0 vs Tier-1 classification", () => {
  assert.strictEqual(TierNum.from(42).tier, 0);
  assert.strictEqual(TierNum.from(0.25).tier, 0);
  assert.strictEqual(TierNum.from("1e500").tier, 0);
  assert.strictEqual(TierNum.from("ee500").tier, 0);
  assert.strictEqual(TierNum.from("F100").tier, 0);
  assert.strictEqual(TierNum.from(MetaNum.GRAHAMS_NUMBER).tier, 1);
  assert.strictEqual(TierNum.from("1ε100").tier, 1);
  assert.strictEqual(TierNum.from(42).inner, null);
});

check("Round-trip TierNum <-> MetaNum across regimes", () => {
  const vals = [
    0, 1, -1, 0.25, -0.25, 1e-320, 1234.5, -1234.5, 9e15,
    "1e20", "-1e20", "1e500", "ee500", "F100", "G10", "1ε100"
  ];
  for (const v of vals) {
    const m = new MetaNum(v);
    const t = TierNum.from(m);
    const m2 = t.toMetaNum();
    assert.ok(m2.eq_tolerance(m, 1e-12), `Round-trip mismatch for ${v}: got ${m2.toString()} vs ${m.toString()}`);
  }
});

// 2. Strict monotonicity across Tier-0 <-> Tier-1 boundaries
check("Strict monotonicity across all regime boundaries", () => {
  const ladder = [
    TierNum.from("-1e500"),
    TierNum.from("-1e20"),
    TierNum.from(-100),
    TierNum.from(-0.5),
    TierNum.from(-1e-320),
    TierNum.ZERO,
    TierNum.from(1e-320),
    TierNum.from(0.25),
    TierNum.from(0.5),
    TierNum.ONE,
    TierNum.from(9e15),
    TierNum.from(9007199254740991),
    TierNum.from("1e16"),
    TierNum.from("1e500"),
    TierNum.from("E9007199254740990"),
    TierNum.from("ee17"),
    TierNum.from("ee500"),
    TierNum.from("F10"),
    TierNum.from("F100"),
    TierNum.from(MetaNum.TRITRI),
    TierNum.from("F9007199254740990"),
    TierNum.from("G5"),
    TierNum.from(MetaNum.GRAHAMS_NUMBER),
    TierNum.from("1ε100")
  ];
  for (let i = 0; i < ladder.length; i++) {
    assert.strictEqual(ladder[i].cmp(ladder[i]), 0, `Reflexive cmp failed at ${i}`);
    for (let j = i + 1; j < ladder.length; j++) {
      assert.strictEqual(ladder[i].cmp(ladder[j]), -1, `Expected ladder[${i}] < ladder[${j}]`);
      assert.strictEqual(ladder[j].cmp(ladder[i]), 1, `Expected ladder[${j}] > ladder[${i}]`);
    }
  }
});

// 3. Arithmetic & saturation equivalence
check("Plain, E-level, EE-level, and cross-tier arithmetic", () => {
  assert.ok(TierNum.from(1234.5).add(6789.1).eq(8023.6));
  assert.ok(TierNum.from(6789.1).sub(1234.5).eq(5554.6));
  assert.ok(TierNum.from(1234.5).sub(6789.1).eq(-5554.6));
  assert.ok(TierNum.from(1234.5).mul(2).eq(2469));
  assert.ok(TierNum.from(1234.5).div(0.5).eq(2469));

  const e500 = TierNum.from("1e500");
  const e498 = TierNum.from("1e498");
  const e100 = TierNum.from("1e100");
  assert.ok(Math.abs(e500.add(e498).mag - (500 + Math.log10(1.01))) < 1e-12);
  assert.strictEqual(e500.add(e100), e500); // zero-alloc saturation!
  assert.ok(Math.abs(e500.sub(e498).mag - (500 + Math.log10(0.99))) < 1e-12);
  assert.strictEqual(e500.sub(e100), e500); // zero-alloc saturation!
  assert.ok(e500.mul(e498).eq(TierNum.from("1e998")));
  assert.ok(e500.div(e498).toMetaNum().eq_tolerance(100, 1e-9));
  assert.ok(e500.pow(12.5).eq(TierNum.from("1e6250")));

  // EE / F / Tier-1 saturation returns exact same reference (0 allocations!)
  const f100 = TierNum.from("F100");
  const f95 = TierNum.from("F95");
  const g = TierNum.from(MetaNum.GRAHAMS_NUMBER);
  assert.strictEqual(f100.add(f95), f100);
  assert.strictEqual(f100.mul(f95), f100);
  assert.strictEqual(g.add(f100), g);
  assert.strictEqual(f100.add(g), g);
  assert.strictEqual(g.mul(f100), g);
});

check("floor / ceil / round / trunc on negative & sub-unit", () => {
  for (const v of [-3.9, -3.1, -3, -0.7, -0.5, -0.3, 0, 0.3, 0.5, 0.7, 3, 3.1, 3.9]) {
    const t = TierNum.from(v);
    assert.strictEqual(t.floor().toNumber(), Math.floor(v) || 0, `floor(${v})`);
    assert.strictEqual(t.ceil().toNumber(), Math.ceil(v) || 0, `ceil(${v})`);
    assert.strictEqual(t.round().toNumber(), Math.round(v) || 0, `round(${v})`);
    assert.strictEqual(t.trunc().toNumber(), Math.trunc(v) || 0, `trunc(${v})`);
  }
});

check("Tier-1 hyperoperation delegation & demotion", () => {
  const t = TierNum.from(10).tetrate(3);
  assert.strictEqual(t.tier, 0);
  assert.ok(t.toMetaNum().eq(new MetaNum(10).tetrate(3)));
  const big = TierNum.from(10).expande(5);
  assert.strictEqual(big.tier, 1);
  assert.ok(big.toMetaNum().eq(new MetaNum(10).expande(5)));
});

console.log(`MetaNum+ Tier-0 tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);

// 4. Quick benchmark: MetaNum (PR #56) vs TierNum (2-tier flat)
function bench(name, iters, fn) {
  let sink = 0;
  for (let i = 0; i < 5000; i++) sink ^= fn() ? 1 : 0;
  const t0 = performance.now();
  for (let i = 0; i < iters; i++) sink ^= fn() ? 1 : 0;
  const dt = performance.now() - t0;
  return { name, mops: iters / (dt / 1000) / 1e6, ns: (dt / iters) * 1e6, sink };
}

const mA = new MetaNum(1234.5), mB = new MetaNum(6789.1);
const mE1 = new MetaNum("1e500"), mE2 = new MetaNum("1e498"), mE3 = new MetaNum("1e100");
const mF1 = new MetaNum("F100"), mF2 = new MetaNum("F95");
const mG = MetaNum.GRAHAMS_NUMBER;

const tA = TierNum.from(1234.5), tB = TierNum.from(6789.1);
const tE1 = TierNum.from("1e500"), tE2 = TierNum.from("1e498"), tE3 = TierNum.from("1e100");
const tF1 = TierNum.from("F100"), tF2 = TierNum.from("F95");
const tG = TierNum.from(mG);

const pairs = [
  ["cmp (1e500)", () => mE1.cmp(mE2), () => tE1.cmp(tE2)],
  ["add (plain)", () => mA.add(mB), () => tA.add(tB)],
  ["add (1e500 + 1e498)", () => mE1.add(mE2), () => tE1.add(tE2)],
  ["add (1e500 + 1e100 sat)", () => mE1.add(mE3), () => tE1.add(tE3)],
  ["sub (1e500 - 1e498)", () => mE1.sub(mE2), () => tE1.sub(tE2)],
  ["mul (1e500 * 1e498)", () => mE1.mul(mE2), () => tE1.mul(tE2)],
  ["div (1e500 / 1e498)", () => mE1.div(mE2), () => tE1.div(tE2)],
  ["add (F100 + F95 sat)", () => mF1.add(mF2), () => tF1.add(tF2)],
  ["mul (F100 * F95 sat)", () => mF1.mul(mF2), () => tF1.mul(tF2)],
  ["add (Graham + F100 sat)", () => mG.add(mF1), () => tG.add(tF1)],
  ["game-loop mixed tick", () => {
    let x = mE1.mul(1.05).add(mE2);
    if (x.gt(mE1)) x = x.sub(mE3);
    return x.div(2);
  }, () => {
    let x = tE1.mul(1.05).add(tE2);
    if (x.gt(tE1)) x = x.sub(tE3);
    return x.div(2);
  }]
];

console.log("\n=== MetaNum (PR #56) vs MetaNum+ TierNum (2-Tier Flat) ===");
for (const [label, fnM, fnT] of pairs) {
  const iters = label.includes("tick") ? 100000 : 300000;
  const rM = bench(label, iters, fnM);
  const rT = bench(label, iters, fnT);
  const ratio = (rM.ns / rT.ns).toFixed(1) + "x";
  console.log(
    `${label.padEnd(26)} MetaNum: ${rM.ns.toFixed(1).padStart(6)} ns | TierNum: ${rT.ns.toFixed(1).padStart(5)} ns | ${ratio.padStart(5)} faster`
  );
}
