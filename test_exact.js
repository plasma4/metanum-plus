"use strict";
// MetaNum+ exact text, formatter entry points, and core/plus agreement on edge cases.
const assert = require("assert");
const MetaNum = require("./index.js");
const Core = MetaNum.Core;

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log("PASS | " + name); }
  catch (e) { failed++; console.log("FAIL | " + name + " | " + (e && e.message)); }
}

// Stored state, bit for bit (−0 and non-finite values kept apart)
function state(x) {
  const c = x.tier === 0 ? ["T0", x.sign, x.eLayer, x.mag] : ["T1", x.inner.sign, x.inner.layer, x.inner.array];
  return JSON.stringify(c, (k, v) => typeof v === "number" && !isFinite(v) ? String(v) : Object.is(v, -0) ? "-0" : v);
}
let seed = 20261210;
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }

const families = {
  "plain doubles": () => (rnd() < 0.3 ? -1 : 1) * Math.pow(10, rnd() * 616 - 308),
  "integers below 2^53": () => Math.floor(rnd() * 9007199254740991) * (rnd() < 0.5 ? 1 : -1),
  "10^±x": () => MetaNum.from(10).pow((rnd() < 0.5 ? -1 : 1) * Math.pow(10, rnd() * 15 + 2.5)),
  "10^10^x": () => MetaNum.from(10).pow(MetaNum.from(10).pow(Math.pow(10, rnd() * 14 + 1.3))),
  "10^^h": () => MetaNum.from(10).tetrate(2 + rnd() * 500),
  "10^^(huge h)": () => MetaNum.from(10).tetrate(Math.pow(10, rnd() * 15.9)),
  "1 / 10^^h": () => MetaNum.from(10).tetrate(3 + rnd() * 50).rec(),
  "10^^^h": () => MetaNum.from(10).arrow(3)(2 + rnd() * 20),
  "10{k}h": () => MetaNum.from(10).arrow(3 + Math.floor(rnd() * 40))(2 + rnd() * 6),
  "-1 / 10{k}h": () => MetaNum.from(10).arrow(3 + Math.floor(rnd() * 30))(2 + rnd() * 6).rec().neg(),
  "ordinal levels": () => {
    const ops = ["aperiote", "expande", "megote", "iterate", "epsilonate", "multiexpande", "explode"];
    return MetaNum.from(3 + Math.floor(rnd() * 8))[ops[Math.floor(rnd() * ops.length)]](2 + Math.floor(rnd() * 5) + (rnd() < 0.3 ? 0.5 : 0));
  }
};
const specials = [0, NaN, Infinity, -Infinity, 1, -1, 0.5, 1 / 3, 2 ** 53, 2 ** 53 - 1, 5e-324, 1.7976931348623157e308];
const paths = {
  "toString / fromString": x => MetaNum.fromString(x.toString()),
  "toString / new MetaNum": x => new MetaNum(x.toString()),
  "JSON text": x => MetaNum.fromJSON(JSON.parse(JSON.stringify(x))),
  "canonical string": x => MetaNum.fromCanonicalString(MetaNum.toCanonicalString(x)),
  "binary": x => MetaNum.fromBinary(MetaNum.toBinary(x)),
  "Base64": x => MetaNum.fromBase64(MetaNum.toBase64(x))
};

check("every save path returns the identical stored value", () => {
  let n = 0;
  const one = (label, x) => {
    const want = state(x);
    for (const p in paths) {
      n++;
      const got = state(paths[p](x));
      assert.strictEqual(got, want, label + " through " + p + " (text " + String(x.toString()).slice(0, 60) + ")");
    }
  };
  for (const f in families) {
    const count = /ordinal|\{k\}/.test(f) ? 60 : 400;
    for (let i = 0; i < count; i++) one(f, MetaNum.from(families[f]()));
  }
  specials.forEach(v => one("special " + v, MetaNum.from(v)));
  assert.ok(n > 15000);
});

check("toString() keeps every digit; toRoundedString() is the base MetaNum spelling", () => {
  assert.strictEqual(MetaNum.from(1 / 3).toString(), "0.3333333333333333");
  assert.strictEqual(MetaNum.from(1 / 3).toRoundedString(), "3.33333E-1");
  assert.strictEqual(MetaNum.from(9.87654321e15).toString(), "E" + Math.log10(9.87654321e15));
  assert.ok(MetaNum.fromString("1e-500").eq(MetaNum.from(10).pow(-500)) && !MetaNum.fromString("1e-500").isZero());
  assert.strictEqual(MetaNum.from("1e500").mul(2.5).toString(), "E500.39794000867204");
  // The last digit of a fractional tower depends on the engine's Math.log10 / Math.pow
  // (Node 22 prints ...53117, Node 26 ...531165). Pin the spelling, and that it reads back exactly.
  const tower = MetaNum.from(10).tetrate(7.123456789);
  assert.match(tower.toString(), /^E\^6 21\.32020321053\d+$/);
  assert.deepStrictEqual(MetaNum.fromString(tower.toString()).array, tower.array);
  assert.strictEqual(new MetaNum("F100").toString(), "E^98 10000000000");
  assert.strictEqual(MetaNum.from(-0.001).toString(), "-0.001");
});

check("core toExactString() reads back exactly; toString() is unchanged", () => {
  const vals = [Core(Math.PI), Core(1 / 3), Core(1e-5), Core(2 ** 60), Core(10).tetrate(7.123456789), Core(10).arrow(3)(5.5),
    Core(10).arrow(100)(1.234567), Core("1.23456789e-400"), Core(10).tetrate(20.123456789).rec(), Core(10).expande(2.5),
    Core(10).epsilonate(15.5), Core(10).arrow(50)(3), Core(10).megote(3), Core.hardy(9e10), Core("-1/G5"), Core(0)];
  vals.forEach(v => {
    const back = Core(v.toExactString());
    assert.strictEqual(JSON.stringify([back.sign, back.array, back.layer]), JSON.stringify([v.sign, v.array, v.layer]), v.toString());
  });
  assert.strictEqual(Core(1 / 3).toString(), "3.33333E-1");
  assert.strictEqual(Core(10).tetrate(7.123456789).toString(), "E^6 21.3202032");
});

check("reciprocal text and non-finite JSON read back", () => {
  const tiny = Core("F500").rec();
  assert.strictEqual(tiny.toString(), "E^498 10000000000⁻¹");
  assert.ok(Core(tiny.toString()).eq(tiny) && Core(tiny.toString()).sign === 2);
  assert.ok(MetaNum.fromJSON(JSON.parse(JSON.stringify(MetaNum.from(Infinity)))).isInfinite());
  assert.ok(MetaNum.fromJSON(JSON.parse(JSON.stringify(MetaNum.from(-Infinity)))).lt(0));
  assert.ok(MetaNum.fromJSON(JSON.parse(JSON.stringify(MetaNum.from(NaN)))).isNaN());
  assert.ok(Core.fromJSON(JSON.stringify(Core(Infinity))).isInfinite());
});

check("x.format() works under Node; options and formatters go through one entry point", () => {
  const g7 = MetaNum.from(10).arrow(3)(7);
  assert.strictEqual(g7.format(), "1.000G7");
  assert.strictEqual(Core("G600").format(), "1.000G600");
  assert.strictEqual(MetaNum.from(0.123456).format(3, true), "0.12346");
  assert.strictEqual(g7.format({ notation: "arrow" }), "10{3}7");
  assert.strictEqual(g7.format({ notation: "beaf" }), "{10, 7, 3}");
  assert.strictEqual(g7.format({ notation: "hypere" }), "E1#1#7");   // 10^^^7; "E10##7" is Extended Hyper-E for E10#10#…#10
  assert.strictEqual(g7.format({ psiVariant: "lazy" }), "G7.000");
  assert.strictEqual(MetaNum.format(1234567), "1.2346M");
  assert.strictEqual(MetaNum.format(1234567, { notation: "letter" }), "1,234,567");
  assert.strictEqual(MetaNum.format(1234567, { notation: "letter", letter: { useCommas: false } }), "1234567");
  assert.strictEqual(MetaNum.format("1e500", { notation: "hypere" }), "E500.000");
  const fmt = MetaNum.createFormatter({ precision: 2 });
  assert.strictEqual(g7.format(fmt), fmt.format(g7));
  // per-formatter letter options do not leak into the shared defaults
  const opts = require("./format-metanum.js").FORMAT_OPTIONS;
  assert.strictEqual(opts.useCommas, true);
  assert.strictEqual(opts.decimalPlaces, 3);
});

check("values above tetration are shown at their own level", () => {
  const a30 = MetaNum.from(10).arrow(30)(5);
  assert.strictEqual(MetaNum.format(a30), "5.000Aa29");
  assert.strictEqual(MetaNum.format(a30, { notation: "arrow" }), "10{30}5");
  assert.strictEqual(MetaNum.format(a30, { notation: "beaf" }), "{10, 5, 30}");
  assert.strictEqual(MetaNum.format(MetaNum.from(10).arrow(3)(7.5)), "3.162G7");
  // ordinal levels have no arrow / BEAF spelling: letter notation, not an invented array
  const exp3 = MetaNum.from(10).expande(3);
  assert.strictEqual(MetaNum.format(exp3, { notation: "arrow" }), MetaNum.format(exp3, { notation: "letter" }));
  assert.strictEqual(MetaNum.format(MetaNum.from("G5").rec()), "1/1.000G5");
  assert.strictEqual(MetaNum.format(g7neg()), "-1.000G7");
  function g7neg() { return MetaNum.from(10).arrow(3)(7).neg(); }
});

check("parseNotation reads what the formatter writes", () => {
  assert.ok(MetaNum.parseNotation("1.235M").eq(1235000));
  assert.ok(MetaNum.parseNotation("2.50Qa").eq(2.5e15));
  assert.ok(MetaNum.parseNotation("F100.5").eq(MetaNum.from(10).tetrate(100.5)));
  assert.ok(MetaNum.parseNotation("1.000G7").eq(MetaNum.from(10).arrow(3)(7)));
  assert.ok(MetaNum.parseNotation("G7.000").eq(MetaNum.from(10).arrow(3)(7)));
  assert.ok(MetaNum.parseNotation("10{30}5").eq(MetaNum.from(10).arrow(30)(5)));
  assert.ok(MetaNum.parseNotation("{10, 5, 30}").eq(MetaNum.from(10).arrow(30)(5)));
  assert.ok(MetaNum.parseNotation("1/1.000G5").eq(MetaNum.from("G5").rec()));
  assert.ok(MetaNum.parseNotation("1 / (1.000G5)").eq(MetaNum.from("G5").rec()));
  assert.ok(MetaNum.parseNotation("-1 / (1.000G5)").eq(MetaNum.from("G5").rec().neg()));
  assert.ok(MetaNum.parseNotation("1.000e-500").eq(MetaNum.from(10).pow(-500)));
  assert.ok(MetaNum.parseNotation("2.5e500").eq(MetaNum.from("1e500").mul(2.5)));
  const lazy = MetaNum.parseNotation("F100.5");
  assert.ok(lazy.tier === 0 && Number.isInteger(lazy.eLayer), "tower height is a whole number of layers");
});

check("2^53 boundary keeps its order on every path", () => {
  const a = MetaNum.from(2 ** 53 - 1), b = MetaNum.from(2 ** 53), viaCore = MetaNum.fromCore(Core(2 ** 53));
  assert.ok(b.gt(a) && b.gt(2 ** 53 - 1) && viaCore.gt(a) && a.lt(viaCore));
  assert.strictEqual(b.cmp(2 ** 53), 0);
  let prev = null;
  [9007199254740000, 9007199254740990, 9007199254740991, 9007199254740992, 9007199254740994, 9.1e15, 1e16].forEach(v => {
    const xx = MetaNum.from(v).pow(MetaNum.from(v));
    assert.ok(prev === null || xx.gte(prev), "x^x decreased at " + v);
    prev = xx;
  });
});

check("special values agree between the core and MetaNum+", () => {
  // `want` is a number (compared with eq), or true for a boolean result
  const both = (f, want) => {
    [Core, MetaNum].forEach(K => {
      const mk = v => K === Core ? Core(v) : MetaNum.from(v);
      const got = f(mk);
      const ok = want === true ? got === true : (Number.isNaN(want) ? got.isNaN() : got.eq(mk(want)));
      assert.ok(ok, (K === Core ? "core: " : "plus: ") + f + " gave " + got);
    });
  };
  both(n => n(0).div(n("F5")), 0);
  both(n => n(0).pow(n(-1)), Infinity);
  both(n => n(100).pow(n(-Infinity)), 0);
  both(n => n(0.5).pow(n(Infinity)), 0);
  both(n => n(Infinity).exp(), Infinity);
  both(n => n(-Infinity).exp(), 0);
  both(n => n(5).mod(n(0)), 0);
  both(n => n(-8).root(n(3)), -2);
  both(n => n(2).root(n(-1)), 0.5);
  both(n => n(7).root(n("G100")), 1);
  both(n => n(3).mod(n(0.00001)).gte(n(0)), true);
  both(n => n(9007199254740991).mod(n(1.5)), 1);
  both(n => n("F5").sqrt().pow(n(2)).eq(n("F5")), true);
});

console.log("MetaNum+ exact / format tests: " + passed + " passed, " + failed + " failed");
if (failed) process.exit(1);
