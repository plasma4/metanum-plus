"use strict";

const assert = require("assert");
const TierNum = require("./metanum-plus.js");
const { createScorer, createBandScorer } = require("./metanum-scorer.js");
const parse = require("./index.js").parseNotation;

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

check("band scorer: joins, inverse, order, input outside the bands", () => {
  for (const ramp of [3, 0, 9]) {
    const bands = createBandScorer({ ramp });
    assert.strictEqual(bands.maxScore, 110);
    [[1, 0], [1e10, 10], ["F10", 20], ["F10000000000", 30], ["N10", 40], [parse("10{ω·2}10"), 70], [parse("10{ω^2}10"), 80], [parse("10{ω^ω}10"), 90]].forEach(([x, want]) =>
      assert.ok(Math.abs(bands.score(x) - want) < 1e-9, `${x} scores ${bands.score(x)}, not ${want}`));
    let prev = null;
    for (let i = 0; i <= 1100; i++) {
      const s = i / 10, v = bands.fromScore(s);
      if (prev) assert.ok(v.gte(prev), `fromScore decreases at ${s}`);
      prev = v;
      assert.ok(Math.abs(bands.score(v) - s) < (s < 100 ? 1e-9 : 2e-6), `score(fromScore(${s})) = ${bands.score(v)}`);
    }
    assert.strictEqual(bands.score(0), 0);
    assert.strictEqual(bands.score(Infinity), 110);
    assert.ok(Number.isNaN(bands.score(NaN)) && bands.fromScore(111).isNaN());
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
  assert.ok(prev > 109);
});

check("band scorer: just past a whole height of the ordinal tower", () => {
  const bands = createBandScorer(); // 90.002 came back as 90.0002
  for (let k = 0; k < 8; k++) for (const past of [1e-4, 1e-3, 2e-3, 5e-3, 0.02]) {
    const s = 90 + 1.25 * k + past, at = bands.score(bands.fromScore(s));
    assert.ok(Math.abs(at - s) < 2e-6, `score(fromScore(${s})) = ${at}`);
  }
});

check("band scorer: ω·c with c past 10 stays just past ω^2", () => {
  const bands = createBandScorer(), at = (text) => bands.score(TierNum.parseNotation ? TierNum.parseNotation(text) : TierNum(text));
  let prev = at("10{ω·9+9}10");
  for (const text of ["10{ω^2}10", "10{ω·10+1}10", "10{ω·18}10", "10{ω·500}10", "10{ω·1000000}10", "10{ω^2+1}3", "10{ω^2·2}10", "10{ω^2·300}10", "10{ω^3+1}3"]) {
    const s = at(text);
    assert.ok(s > prev, `${text} scores ${s}, not above ${prev}`);
    prev = s;
  }
});

check("band scorer: the pace goes on at every ten", () => {
  // The score's rate per digit, tower level… just below and above a join, in a coordinate both sides have
  const bands = createBandScorer(), ten = TierNum.from(10), rate = (f, a, b) => (bands.score(f(b)) - bands.score(f(a))) / (b - a);
  const joins = [["1e10", (d) => ten.pow(d)], ["F10", (h) => ten.tetrate(h)], ["F1e10", (d) => ten.tetrate(Math.pow(10, d))], ["10{1e10}10", (d) => parse("Aa1").constructor.fromCore(TierNum.Core(10).aperiote(Math.pow(10, d)))]];
  for (const [name, f] of joins) {
    const below = rate(f, 10 - 1e-4, 10), above = rate(f, 10, 10 + 1e-4);
    assert.ok(Math.abs(above / below - 1) < 0.02, `${name}: ${below} and ${above}`);
  }
});

check("band scorer: near a ten and in a step the text moves a little at a time", () => {
  // The score of a value on the old scale of constant rates says how much changed. 0.01 past 30 was 5 orders of magnitude in F's count
  const bands = createBandScorer(), digits = (x) => x.slog().log10().toNumber();
  assert.ok(digits(bands.fromScore(30.05)) < 10.2 && digits(bands.fromScore(30.05)) > 10);
  assert.ok(bands.fromScore(20.1).slog().toNumber() < 14 && bands.fromScore(10.1).log10().toNumber() < 10.2);
  // 10{{7}}10 to 10{{8}}3: y of 10{{7}}y goes through the numbers of every size, none of them skipped
  const seen = new Set();
  for (let s = 67.2; s < 67.7; s += 0.002) seen.add(bands.fromScore(s).format().replace(/(\d)[\d.,]*/g, "#"));
  for (const want of ["#{{#}}#", "#{{#}}#F#", "#{{#}}#Ab#", "#{{#}}#{{#}}#"]) assert.ok(seen.has(want), want + " is not among " + [...seen].join(" "));
});

check("band scorer: options", () => {
  for (const bad of [{ curve: true }, { ramp: -1 }, { ramp: 10 }, { ramp: "a" }]) assert.throws(() => createBandScorer(bad));
});

console.log(`MetaNum+ scorer tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
