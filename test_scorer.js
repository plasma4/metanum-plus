"use strict";

const assert = require("assert");
const TierNum = require("./metanum-plus.js");
const { createScorer, createBandScorer, createDefaultScorer } = require("./metanum-scorer.js");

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

check("custom piecewise scorer: offsets, bounds, monotonicity, inverse", () => {
  const scorer = createScorer([
    {
      label: "small",
      min: 0,
      max: 1e10,
      weight: 10,
      func: (x) => Math.log10(x.toNumber() + 1),
      invFunc: (u) => TierNum.from(Math.pow(10, u * Math.log10(1e10 + 1)) - 1)
    },
    {
      label: "scientific",
      min: 1e10,
      max: "1e1000",
      weight: 15,
      func: (x) => Math.log10(x.log10().toNumber()),
      invFunc: (u) => TierNum.fromComponents(1, 1, Math.pow(10, 1 + u * 2))
    }
  ]);

  assert.strictEqual(scorer.minScore, 0);
  assert.strictEqual(scorer.maxScore, 25);
  assert.strictEqual(scorer.score(0), 0);
  assert.ok(Math.abs(scorer.score(1e10) - 10) < 1e-9);
  assert.ok(Math.abs(scorer.score("1e100") - 17.5) < 1e-9);
  assert.strictEqual(scorer.score("1e1000"), 25);
  assert.strictEqual(scorer.score("F100"), 25); // clamped at max

  // Inverse round-trip
  const v = scorer.fromScore(17.5);
  assert.ok(Math.abs(v.log10().toNumber() - 100) < 1e-9);
});

check("contiguity validation catches gaps", () => {
  assert.throws(() => {
    createScorer([
      { min: 0, max: 10, weight: 5, func: (x) => x.toNumber() },
      { min: 20, max: 100, weight: 5, func: (x) => x.toNumber() }
    ]);
  }, /does not match previous max/);
});

check("default multi-regime scorer spans 0 .. 1ε100 monotonically", () => {
  const def = createDefaultScorer();
  const points = [0, 100, 1e10, "1e100", "1e1000", "ee100", "F100", "G5", "G10", "Aa100", "1ε100"];
  let prev = -Infinity;
  for (const p of points) {
    const s = def.score(p);
    assert.ok(s >= prev, `Non-monotone score at ${p}: ${s} < ${prev}`);
    prev = s;
  }
  const grid = def.sampleGrid(12);
  assert.strictEqual(grid.length, 12);
  for (let i = 1; i < grid.length; i++) {
    assert.ok(grid[i].value.gte(grid[i - 1].value), `Grid not monotone at ${i}`);
  }
});

check("band scorer: joins, inverse, order, input outside the bands", () => {
  for (const curve of [true, false]) {
    const bands = createBandScorer({ curve });
    assert.strictEqual(bands.maxScore, 100);
    [[1, 0], [1e10, 10], ["F10", 20], ["F10000000000", 30], ["N10", 40]].forEach(([x, want]) =>
      assert.ok(Math.abs(bands.score(x) - want) < 1e-9, `${x} scores ${bands.score(x)}, not ${want}`));
    let prev = null;
    for (let i = 0; i <= 2000; i++) {
      const s = i / 20, v = bands.fromScore(s);
      if (prev) assert.ok(v.gte(prev), `fromScore decreases at ${s}`);
      prev = v;
      // above 70 the ordinal index is rounded to a whole number, so a score is only that exact
      if (i % (s < 50 ? 1 : 20) === 0) assert.ok(Math.abs(bands.score(v) - s) < (s < 70 ? 1e-9 : 1e-3), `score(fromScore(${s})) = ${bands.score(v)}`);
    }
    assert.strictEqual(bands.score(0), 0);
    assert.strictEqual(bands.score(Infinity), 100);
    assert.ok(Number.isNaN(bands.score(NaN)) && bands.fromScore(101).isNaN());
  }
});

check("band scorer: named values are in order up to the largest layer", () => {
  const bands = createBandScorer(), ten = TierNum.from(10);
  let prev = -1;
  for (const x of [5, 1e100, "ee100", "F100", "G5", "J10", ten.arrow(25)(7), ten.arrow(1e6)(3), "Aa10000000000", "Ab5", "Ad7", "Ba10", "Aaa50",
    "1ε2", ten.epsilonate(5), "1ε100", "1ε9000000000000000"]) {
    const s = bands.score(x);
    assert.ok(s > prev, `${x} scores ${s}, not above ${prev}`);
    prev = s;
  }
  assert.ok(prev > 99);
});

check("band scorer: with curve, the rate is the same on both sides of a join", () => {
  const bands = createBandScorer({ curve: true });
  // rate per digit just below and above 1e10, per tower level at F10
  const rate = (f, a, b) => (bands.score(f(b)) - bands.score(f(a))) / (b - a);
  const pairs = [[(d) => TierNum.from(10).pow(d), 10], [(h) => TierNum.from(10).tetrate(h), 10]];
  for (const [f, at] of pairs) {
    const below = rate(f, at - 1e-4, at), above = rate(f, at, at + 1e-4);
    assert.ok(Math.abs(above / below - 1) < 0.01, `rates ${below} and ${above}`);
  }
});

console.log(`MetaNum+ scorer tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
