// Tests for the notation builder prototype (metanum-notation.js).
// Run: node test_notation.js
// Heights come from Math.log10, so text is pinned to the digits shown and
// never to the last bit.
"use strict";
const assert = require("assert");
const M = require("./metanum.js");
const NB = require("./metanum-notation.js");
const { defineNotation } = NB;
const T = M.TEN;

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log("PASS | " + name); }
  catch (e) { failed++; console.log("FAIL | " + name + " | " + e.message); }
}
const fmt = (cfg, v) => defineNotation(cfg).format(v);
const sci = (o, out, extra) => Object.assign({ output: out || "plain", bands: [Object.assign({ codec: "scientific" }, o)] }, extra || {});

check("PsiCubed2 letters match the published vectors (E through N)", () => {
  // value, letter, argument, tolerance — from PsiCubed2's Letter Notation
  // posts (parts I–III); each was recomputed, see docs/notation-builder.md
  const vec = [
    [new M(100), "E", 2, 1e-9], [new M("1e10"), "F", 2, 1e-9], [new M("1e12"), "F", 2.0330944, 1e-6],
    [new M("1e100"), "F", 2.30103, 1e-5], [new M("ee100"), "F", 3.30103, 1e-5], [new M("F10"), "G", 2, 1e-9],
    [new M("F100"), "G", 2.1142873, 1e-6], [M.arrow(10, 2, new M("1e100")), "G", 2.3619, 1e-4],
    [M.arrow(10, 3, 4), "G", 4, 1e-9], [M.arrow(10, 3, 10), "H", 2, 1e-9], [M.arrow(10, 3, 11), "H", 2.0032810, 1e-6],
    [M.arrow(10, 3, 100), "H", 2.0470, 1e-4], [M.arrow(10, 4, 4), "H", 4, 1e-9], [M.arrow(10, 4, 10), "J", 4, 1e-9],
    [M.arrow(10, 4, 100), "J", 4.00617, 1e-5], [M.arrow(10, 5, 10), "J", 5, 1e-9], [M.arrow(10, 6, 4), "J", 5.4306766, 1e-6],
    [M.arrow(10, 5, 100), "J", 5.00266, 1e-5], [M.arrow(10, 6, 100), "J", 6.00115, 1e-5], [M.arrow(10, 7, 100), "J", 7.00050, 1e-5],
    [M.arrow(10, 10, 10), "K", 2, 1e-9], [M.arrow(10, 100, 10), "K", 2.0469972, 1e-6],
    [T.expande(3), "K", 3, 1e-9], [T.expande(10), "L", 2, 1e-9], [T.expande(11), "L", 2.0014226, 1e-6],
    [T.expande(64), "L", 2.0174914, 1e-6], [T.expande(100), "L", 2.0199455, 1e-6],
    [M.BEAF(10, 3, 2, 2), "L", 3, 1e-9], [M.BEAF(10, 10, 2, 2), "M", 2, 1e-9], [M.BEAF(10, 3, 3, 2), "M", 2.2519296, 1e-6],
    [M.BEAF(10, 4, 3, 2), "M", 2.4306766, 1e-6], [M.BEAF(10, 10, 3, 2), "M", 3, 1e-9], [M.BEAF(10, 10, 4, 2), "M", 4, 1e-9],
    [M.BEAF(10, 10, 10, 2), "N", 2, 1e-9], [M.BEAF(10, 3, 1, 3), "N", 2.0251930, 1e-6], [M.BEAF(10, 4, 1, 3), "N", 2.0430677, 1e-6],
    [M.BEAF(10, 10, 1, 3), "N", 2.1, 1e-9], [M.BEAF(10, 10, 2, 3), "N", 2.2, 1e-9], [M.BEAF(10, 10, 10, 3), "N", 3, 1e-9],
    [M.BEAF(10, 10, 10, 4), "N", 4, 1e-9], [M.BEAF(10, 10, 7, 6), "N", 5.7, 1e-9], [new M("GFE42"), "H", 2.3700443, 1e-6]
  ];
  for (const [v, letter, arg, tol] of vec) {
    const p = NB.psiCoordinate(v);
    assert.ok(p && p.letter === letter && Math.abs(p.arg - arg) <= tol, letter + arg + " got " + (p && p.letter + p.arg));
  }
});

check("PsiCubed2 letters read back: each letter value returns its own coordinate", () => {
  for (const [letter, arg] of [["F", 5.3], ["G", 2.5], ["H", 3.477], ["J", 4.5], ["J", 9.25], ["K", 2.047], ["K", 3], ["K", 4.5],
    ["L", 2.5], ["L", 3], ["M", 2.252], ["M", 5.5], ["N", 2.025], ["N", 3.14], ["N", 5.7]]) {
    const p = NB.psiCoordinate(NB.psiLetterValue(letter, arg));
    assert.ok(p && p.letter === letter && Math.abs(p.arg - arg) < 1e-6, letter + arg + " got " + (p && p.letter + p.arg));
  }
  // order follows the letters
  const asc = [["H", 9.9], ["J", 4.1], ["J", 9.9], ["K", 2.1], ["K", 9.9], ["L", 2.1], ["L", 9.9], ["M", 2.1], ["M", 9.9], ["N", 2.01], ["N", 9.5]]
    .map((p) => NB.psiLetterValue(p[0], p[1]));
  for (let i = 1; i < asc.length; i++) assert.ok(asc[i - 1].lt(asc[i]), "order at " + i);
});

check("default notation: plain, scientific, PsiCubed letters; check() is clean", () => {
  const N = defineNotation();
  assert.strictEqual(N.format(999999), "999,999");
  assert.strictEqual(N.format(1234567), "1.235e6");
  assert.strictEqual(N.format("3.5e123456"), "3.500e123456");
  assert.strictEqual(N.format("F100"), "G2.114");
  assert.strictEqual(N.format("GGFF10"), "H3.477");
  assert.strictEqual(N.format(M.arrow(10, 100, 10)), "K2.047");
  assert.strictEqual(N.format(M.BEAF(10, 3, 3, 2)), "M2.252");
  assert.strictEqual(N.format(-42), "-42");
  assert.strictEqual(N.format(new M("GGFF10").neg()), "-H3.477");
  assert.strictEqual(N.format(NaN), "NaN");
  const r = N.check();
  assert.ok(r.ok, JSON.stringify(r.failures.slice(0, 3)));
  assert.ok(r.checked > 70);
});

check("scientific styles: e, E, ×10^, superscript, LaTeX, engineering", () => {
  assert.strictEqual(fmt(sci({}), 6.02e23), "6.020e23");
  assert.strictEqual(fmt(sci({ style: "E" }), 6.02e23), "6.020E23");
  assert.strictEqual(fmt(sci({ style: "times" }), 6.02e23), "6.020x10^23");
  assert.strictEqual(fmt(sci({ style: "times" }, "unicode"), 6.02e23), "6.020×10²³");
  assert.strictEqual(fmt(sci({ style: "times" }, "unicode", { superscript: false }), 6.02e23), "6.020×10^23");
  assert.strictEqual(fmt(sci({ style: "times" }, "latex"), 6.02e23), "6.020 \\times 10^{23}");
  assert.strictEqual(fmt(sci({ style: "times" }, "unicode"), "1e-5000"), "1.000×10⁻⁵⁰⁰⁰");
  assert.strictEqual(fmt(sci({ style: "times" }, "latex"), "1e-5000"), "1.000 \\times 10^{-5000}");
  assert.strictEqual(fmt(sci({ engineering: true }), 6.02e23), "602.0e21");
  assert.strictEqual(fmt(sci({ engineering: true }), "1e1000"), "10.00e999");
  assert.strictEqual(fmt(sci({ mantissa: false }), "1e1000"), "e1000");
  assert.strictEqual(fmt(sci({ exponent: { group: true, plus: true } }), "1.5e1234567"), "1.500e+1,234,567");
  // an exponent past nestFrom is written by the notation itself
  assert.strictEqual(fmt(sci({}), "ee20"), "e1.000e20");
  assert.strictEqual(fmt(sci({ style: "times" }, "latex"), "ee20"), "10^{1.000 \\times 10^{20}}");
  assert.strictEqual(fmt(sci({ exponent: { nestFrom: 1e6 } }), "1.5e1234567"), "e1.235e6");
});

check("digits: significant or fixed, trim, floor, and the rounding carry", () => {
  assert.strictEqual(fmt(sci({ mantissa: { fixed: 2, trim: true } }), 1e6), "1e6");
  assert.strictEqual(fmt(sci({ mantissa: { fixed: 2, trim: true } }), 1.5e6), "1.5e6");
  assert.strictEqual(fmt(sci({ mantissa: { sig: 6, round: "floor" } }), 1999999.9), "1.99999e6");
  assert.strictEqual(fmt(sci({ mantissa: { sig: 3 } }), 9.996e8), "1.00e9");
  assert.strictEqual(fmt(sci({ mantissa: { sig: 3 } }), 9.994e8), "9.99e8");
  assert.strictEqual(fmt({ digits: { fixed: 2 } }, 9.999), "10");
  assert.strictEqual(fmt({ digits: { fixed: 2 } }, 9.5), "9.50");
  assert.strictEqual(fmt({ digits: 6 }, "GGFF10"), "H3.47712");
  assert.strictEqual(fmt({ group: false }, 999999), "999999");
  assert.strictEqual(fmt({ decimal: ",", group: { mark: "." } }, 123456), "123.456");
  assert.strictEqual(fmt({ decimal: ",", group: { mark: "." } }, 0.5), "0,5000");
});

check("values below 1: decimal, scientific, reciprocal, and the auto thresholds", () => {
  const tiny = new M("F100").rec();
  assert.strictEqual(fmt({}, 0.0123), "0.01230");
  assert.strictEqual(fmt({}, 0.00001234), "1.234e-5");
  assert.strictEqual(fmt({}, "1e-5000"), "1.000e-5000");
  assert.strictEqual(fmt({}, tiny), "1/G2.114");
  assert.strictEqual(fmt({ small: { style: "scientific" } }, 0.5), "5.000e-1");
  assert.strictEqual(fmt({ small: { style: "reciprocal" } }, 0.5), "1/2");
  assert.strictEqual(fmt({ small: { style: "reciprocal", reciprocal: "1 / (#)" } }, "1e-5000"), "1 / (1.000e5000)");
  assert.strictEqual(fmt({ small: { decimalUntil: 0.1 } }, 0.0123), "1.230e-2");
  assert.strictEqual(fmt({ small: { scientificUntil: 1e-100 } }, 1e-300), "1/1.000e300");
  assert.strictEqual(fmt({ output: "latex", small: { style: "reciprocal" } }, tiny), "\\frac{1}{G2.114}");
  assert.strictEqual(fmt({ small: { style: "decimal", digits: { sig: 3 } } }, 0.00001234), "0.0000123");
});

check("arrow, Hyper-E and BEAF bands", () => {
  const bands = (b) => ({ bands: [{ below: 1e6, codec: "plain" }, b, { codec: "engine" }] });
  const gg = new M("GGFF10");
  assert.strictEqual(fmt(bands({ codec: "arrow" }), gg), "10{4}3.477");
  assert.strictEqual(fmt(Object.assign({ output: "unicode" }, bands({ codec: "arrow", style: "arrows" })), gg), "10↑↑↑↑3.477");
  assert.strictEqual(fmt(Object.assign({ output: "latex" }, bands({ codec: "arrow", style: "arrows" })), gg), "10 \\uparrow\\uparrow\\uparrow\\uparrow 3.477");
  assert.strictEqual(fmt(bands({ codec: "arrow" }), "F100"), "10{2}100");
  assert.strictEqual(fmt(bands({ codec: "arrow", canonical: true }), "F100"), "10{3}2.114");
  assert.strictEqual(fmt(bands({ codec: "hypere" }), gg), "E1#1#1#3.477");
  assert.strictEqual(fmt(bands({ codec: "hypere", nested: true }), gg), "E1#1#(E1#1#3)#2");
  assert.strictEqual(fmt(Object.assign({ output: "latex" }, bands({ codec: "hypere" })), gg), "E1\\#1\\#1\\#3.477");
  assert.strictEqual(fmt(bands({ codec: "beaf" }), gg), "{10, 3.477, 4}");
  assert.strictEqual(fmt(bands({ codec: "beaf", nested: true }), gg), "{10, {10, {10, 3, 3}, 3}, 3}");
  assert.strictEqual(fmt(bands({ codec: "beaf", separator: "," }), "F100"), "{10,100,2}");
  for (const b of [{ codec: "arrow" }, { codec: "arrow", style: "arrows" }, { codec: "hypere" }, { codec: "hypere", nested: true },
    { codec: "beaf" }, { codec: "beaf", nested: true }]) {
    for (const out of ["plain", "unicode", "latex"]) {
      const r = defineNotation(Object.assign({ output: out }, bands(b))).check();
      assert.ok(r.ok, out + " " + JSON.stringify(b) + " " + JSON.stringify(r.failures.slice(0, 2)));
    }
  }
});

check("letters: binary (mantissa) form, and the base library's own letters", () => {
  const bin = { bands: [{ below: 1e6, codec: "plain" }, { codec: "letters", form: "binary" }] };
  assert.strictEqual(fmt(bin, "F100"), "1.301G2");                    // G(2 + log10 1.301)
  assert.strictEqual(fmt(bin, "GGFF10"), "3.000H3");
  assert.strictEqual(fmt(bin, M.arrow(10, 7, 5)), "5.000J6");         // diagonal: J(6 + log5(5/2))
  assert.strictEqual(fmt(bin, M.BEAF(10, 3, 3, 2)), "3.000M2");
  assert.ok(defineNotation(bin).check().ok);
  const own = { bands: [{ below: 1e6, codec: "plain" }, { codec: "letters", table: "metanum" }, { codec: "engine" }] };
  assert.strictEqual(fmt(own, M.arrow(10, 7, 5)), "K5.000");          // the base library's K is 7 arrows
  assert.strictEqual(fmt({}, M.arrow(10, 7, 5)), "J6.569");           // PsiCubed2's J is the arrow count
});

check("parse reads all three dialects, whatever the config prints", () => {
  const N = defineNotation();
  for (const t of ["1.5e45", "1.5x10^45", "1.5×10⁴⁵", "1.5 \\times 10^{45}"]) assert.strictEqual(N.format(N.parse(t)), "1.500e45", t);
  assert.strictEqual(N.format(N.parse("\\frac{1}{1.5 \\times 10^{45}}")), "6.667e-46");
  assert.strictEqual(N.format(N.parse("1{,}234{,}567")), "1.235e6");
  assert.strictEqual(N.format(N.parse("2.000J4")), "J4.000");
  assert.throws(() => N.parse("not a number"));
  const U = defineNotation({ output: "unicode", bands: [{ below: 1e6, codec: "plain" }, { codec: "arrow", style: "arrows" }] });
  assert.ok(U.parse("10↑↑↑3.5").toCore().eq(M.arrow(10, 3, 3.5)));
  assert.ok(U.parse("10 \\uparrow\\uparrow\\uparrow 3.5").toCore().eq(M.arrow(10, 3, 3.5)));
});

check("check() catches a band edge the upper band cannot print", () => {
  // ee6 is F2.778…, which a 4-digit F prints as F2.778 = below ee6: the text
  // reads back into the scientific band. ee10 = F3 has no such gap.
  const bad = defineNotation({ bands: [{ below: 1e6, codec: "plain" }, { below: "ee6", codec: "scientific" }, { codec: "letters" }] }).check();
  assert.ok(!bad.ok && /reads back as/.test(bad.failures[0].problem));
  assert.throws(() => defineNotation({ bands: [{ below: "10{5}10", codec: "plain" }] }), /cannot read the bound/);
  const ok = defineNotation({ bands: [{ below: 1e6, codec: "plain" }, { below: { arrow: [5, 10] }, codec: "arrow" }, { codec: "letters" }, { codec: "engine" }] });
  assert.strictEqual(ok.format(M.arrow(10, 4, 3.3)), "10{4}3.300");
  assert.strictEqual(ok.format(M.arrow(10, 6, 4)), "J5.431");
});

// the default bands with another scientific one, up to eee10 = F4 so that exponents nest
const defaults = (o, out, extra) => Object.assign({ output: out || "plain", bands: [{ below: 1e6, codec: "plain" },
  Object.assign({ codec: "scientific", below: "eee10" }, o), { codec: "letters", table: "psicubed" }, { codec: "engine" }] }, extra || {});

check("nested exponents with a decimal comma read back", () => {
  const N = defineNotation(defaults({}, "plain", { decimal: ",", group: { mark: "." } }));
  const x = M.TEN.pow("3.162e15");
  assert.strictEqual(N.format(x), "e3,162e15");
  assert.ok(Math.abs(N.parse("e3,162e15").log10().toNumber() / 3.162e15 - 1) < 1e-9);
  assert.deepStrictEqual(N.check().failures, []);
});

check("a plus sign and digit groups in the exponent", () => {
  const L = defineNotation(defaults({ style: "times", exponent: { plus: true } }, "latex"));
  assert.ok(/\^\{\+9\}$/.test(L.format(1e9)), L.format(1e9));
  assert.ok(L.parse(L.format(1e9)).eq(1e9));
  assert.deepStrictEqual(L.check().failures, []);
  // exponent.group without a group setting used to throw
  assert.strictEqual(defineNotation(sci({ exponent: { group: true } }, "plain", { group: false })).format("1e123456"), "1.000e123456");
});

check("a scientific-only notation hands tall towers to the core's text", () => {
  const N = defineNotation(sci({}));
  assert.ok(typeof N.format(T.tetr(10000)) === "string"); // was a stack overflow
  assert.ok(N.format(T.tetr(5)).indexOf("ee1.000e") === 0);
});

check("unreadable nested exponents fail quickly", () => {
  const N = defineNotation(sci({}));
  const t0 = Date.now();
  assert.throws(() => N.parse("e".repeat(40) + "x")); // twice the time per "e" before
  assert.ok(Date.now() - t0 < 2000);
});

console.log("notation builder tests: " + passed + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
