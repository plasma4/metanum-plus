"use strict";

const assert = require("assert");
const TierNum = require("./metanum-tier0.js");
const { createScorer, createDefaultScorer } = require("./metanum-scorer.js");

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

console.log(`MetaNum+ scorer tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
