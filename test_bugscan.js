"use strict";
// Regressions from the 2026-12-26 bug scan (docs/bug-scan-2026-12-26.md), sections 1 (E11) and 5.
// The core's own fixes have their vectors in test_mixed.js (G10.62, G10.63).
const { spawnSync } = require("child_process");
const M = require("./index.js");
const Core = require("./metanum.js");

let passed = 0, failed = 0;
function check(label, got, want) {
  if (Object.is(got, want)) passed++;
  else { failed++; console.log("FAIL | " + label + " | got " + String(got) + " want " + String(want)); }
}
function near(label, got, want, rel) {
  const ok = typeof got === "number" && Math.abs(got - want) <= (rel || 1e-9) * Math.max(Math.abs(want), 1e-300);
  if (ok) passed++;
  else { failed++; console.log("FAIL | " + label + " | got " + String(got) + " want about " + want); }
}
const m = (x) => new M(x);

console.log("=== core root(): sub-unit degrees and subnormal results ===");
check("root(EE308, 0.5) is EE308 squared", new Core("ee308").root(0.5).eq(new Core("ee308").pow(2)), true);
check("root(EE300, -1e-10) is not 0", new Core("ee300").root(-1e-10).gt(0), true);
near("root(0.1, 1/323) is 1e-323", new Core(0.1).root(1 / 323).log10().toNumber(), -323);

console.log("=== text and tiny values ===");
{
  let bad = 0;
  for (let i = 0; i < 400; i++) {
    const v = Number((1 + (i * 7919 % 8999) / 1000) + "e" + (i % 2 ? 300 + (i % 8) : -300 - (i % 8)));
    const x = m(v);
    if (!M.fromString(x.toString()).eq(x) || (v < 1 && M.fromString(String(v)).toNumber() !== v)) bad++;
  }
  check("toString() round trips near both ends of the double range", bad, 0);
}
{
  const x = m(1e-308 - 5e-324); // log10 rounds to -308
  check("the double below 1e-308 has readable text", M.fromString(x.toString()).eq(x), true);
  check("... and is not 0", x.gt(0), true);
}
check("(e^1e16)5 is a tower, not 0", M.fromString("(e^10000000000000000)5").gt(M.TEN.tetrate(9e15)), true);
check("(e^1e+21)5 is a tower, not 0", M.fromString("(e^1e+21)5").gt(M.fromString("(e^10000000000000000)5")), true);
check("fromComponents(1, 3, -20) is 1/eee20", M.fromComponents(1, 3, -20).eq(m("eee20").rec()), true);

console.log("=== text and values below 1 as arguments ===");
check("times(text, 2)", M.times("(e^7)1234", 2).eq(M.mul("(e^7)1234", 2)), true);
check("compare(text, 1)", M.compare("(e^3)5", 1), 1);
check("pentate(text)", m(10).pentate("(e^3)5").eq(m(10).pentate(m("(e^3)5"))), true);
check("affordArithmeticSeries(text) is not 0", M.affordArithmeticSeries("(e^1)20", 10, 1, 0).gt(1e9), true);
for (const name of ["expande", "explode", "expandainate"]) {
  check(name + "(0.5): number and object agree", m(2.5)[name](0.5).eq(m(2.5)[name](m(0.5))), true);
  check(name + "(0.5) is not " + name + "(2)", m(2.5)[name](0.5).lt(m(2.5)[name](2)), true);
}

console.log("=== short names and statics are the class's methods ===");
check("mego is megote", m(2.5).mego(3).eq(m(2.5).megote(3)), true);
check("static megote", M.megote(2.5, 3).eq(m(2.5).megote(3)), true);
check("megote(1) is the base", m(2.5).megote(1).toNumber(), 2.5);
check("epsl is epsilonate", m(10).epsl(1.5).eq(m(10).epsilonate(1.5)), true);
check("epsl(1.5) < epsl(2.5)", m(10).epsl(1.5).lt(m(10).epsl(2.5)), true);
check("expl is explode", m(2.5).expl(0.5).eq(m(2.5).explode(0.5)), true);
check("static log is exact where the method is", M.log(1000, 10).toNumber(), 3);
check("cube(x) is x^3", M.cube(2).toNumber(), 8);
check("x.cube() is x^3", m(2).cube().toNumber(), 8);
check("cube(x, y) is cuboiter", M.cube(10, 3).eq(m(10).cuboiter(3)) && m(10).cube(3).eq(m(10).cuboiter(3)), true);
{
  let bad = [];
  for (const k of Object.keys(Core.prototype)) {
    if (typeof M[k] !== "function" || typeof m(7)[k] !== "function" || /^(to|format|clone|constructor|iteratedlog|cube$)/.test(k)) continue;
    if (!/^(add|plus|sub|minus|mul|times|div|divide|pow|toPower|root|log|logBase|logarithm|mod|modular|ln|naturalLogarithm|exp|exponential|cbrt|cubeRoot|sqrt|squareRoot|rec|reciprocate|abs|neg|negate|floor|ceil|round|cmp|compareTo|min|max|gt|lt|eq)$/.test(k)) continue;
    const a = String(M[k](m(12.7), 3)), b = String(m(12.7)[k](3));
    if (a !== b) bad.push(k + ": " + a + " / " + b);
  }
  check("elementary statics equal their methods", bad.join("; "), "");
}

console.log("=== functions ===");
check("trunc of G5", m("G5").trunc().eq("G5"), true);
check("trunc of 1/G5", m("G5").rec().trunc().toNumber(), 0);
check("trunc of -1/G5", m("G5").rec().neg().trunc().isZero(), true);
for (const t of [m("e-400"), m(1e-320), m("G5").rec(), m("e-400").neg()]) {
  for (const f of ["sin", "tan", "asin", "atan", "sinh", "tanh", "asinh", "atanh"]) check(f + "(" + t + ") = x", t[f]().eq(t), true);
  for (const f of ["cos", "cosh"]) check(f + "(" + t + ") = 1", t[f]().toNumber(), 1);
}
check("slog(1e-400) = -1", m("e-400").slog().toNumber(), -1);
check("slog is increasing through 0..1", m("e-400").slog().lt(m(0.5).slog()) && m(0.5).slog().lt(m(2).slog()), true);
check("pow(E1000, 1e308) = pow of the object", m("e1000").pow(1e308).eq(m("e1000").pow(m(1e308))), true);
check("pow(E1000, 1e308) is finite", m("e1000").pow(1e308).isFinite(), true);
check("pow(E1000, -1e308) is not 0", m("e1000").pow(-1e308).gt(0), true);
check("log with no base is NaN", m(100).log().isNaN(), true);
check("log base 1 is NaN", m(8).log(1).isNaN(), true);
check("log base 0 is NaN", m(5).log(0).isNaN(), true);
near("exp(20)", m(20).exp().toNumber(), Math.exp(20), 5e-16);
near("iteratedlog(1.3, 101) stays at the fixed point", m(3).iteratedlog(1.3, 101).toNumber(), m(3).iteratedlog(1.3, 100).toNumber());
near("iteratedlog(1.3, 1e9)", m(3).iteratedlog(1.3, 1e9).toNumber(), m(3).iteratedlog(1.3, 100).toNumber());
check("afford past 2^53 (geometric)", M.affordGeometricSeries("e1e16", 10, 1.15, 0).gt(1e17), true);
near("afford past 2^53 (arithmetic)", M.affordArithmeticSeries("1e40", 1, 2, 0).log10().toNumber(), 20);

console.log("=== megaLog at named levels ===");
near("ω, height 1", M.megaLog(m(10).aperiote(1), 10, "ω").toNumber(), 1);
near("ω, height 2.5, base 1e6", M.megaLog(m(1e6).aperiote(2.5), 1e6, "ω").toNumber(), 2.5);
near("ω+1, height 3", M.megaLog(m(10).expande(3), 10, "ω+1").toNumber(), 3);

console.log("=== configuration and exports ===");
{
  const saved = M.maxRows;
  M.maxRows = 50;
  check("MetaNum.maxRows reaches the core", Core.maxRows, 50);
  M.maxRows = saved;
  check("config returns MetaNum", M.config({ maxRows: saved }), M);
  check("maxRows restored", M.maxRows, saved);
}
check("MetaNum.default is MetaNum", M.default, M);
check("format module exports format", typeof require("./metanum-format.js").format, "function");

console.log("=== formatter ===");
check("1e-300", M.format(1e-300), "1.000e-300");
check("below 1e-308 (unchanged)", M.format(M.pow(10, -309)), "1.000e-309");
check("0.25", M.format(0.25), "0.250");
check("999999.9 carries", M.format(999999.9), "1.0000M");
check("999.99999 carries", M.format(999.99999), "1,000.00");
check("scientific carry", M.format(999999.9, { notation: "scientific" }), "1.000e6");
check("E-form carry", M.format(M.pow(10, 500.99999)), "1.000e501");
check("small carry", M.format(M.pow(10, -499.000001)), "1.000e-499");
check("tower carry", M.format(M.tetrate(10, 7.99999)), "1.000F8");
check("a number as the options is the precision", M.format(1234567, 1), "1.2M");

console.log("=== hierarchy text ===");
check("0.001 is a reciprocal", M.formatHierarchy(0.001), "1/f_{0}(999)");
for (const x of [m(0.001), m("1e-500"), m("F10").rec(), m(-0.01), m(0), m(1), m(42), m(-42)]) check("reads back " + x, M.parseHierarchy(M.formatHierarchy(x)).eq(x), true);
check("f_{ω}(10) is aperiote", M.parseHierarchy("f_{ω}(10)").eq(m(10).aperiote(10)), true);
check("f_{ω+1}(10) is expande", M.parseHierarchy("f_{ω+1}(10)").eq(m(10).expande(10)), true);
check("ascii powers read back", M.parseHierarchy("f_{w^(10)}(10)").isNaN(), false);

console.log("=== letter text is read as written ===");
{
  // the letters' levels, outermost first, applied to x
  const chain = (levels, x) => levels.slice().reverse().reduce((v, l) => M.TEN.arrow(l)(v), m(x));
  const same = (a, b) => a.eq(b) || Math.abs(a.sub(b).div(b).toNumber()) < 1e-9 ||
    Math.abs(m(1).sub(a.log10().div(b.log10())).toNumber()) < 1e-9;
  for (const [text, want] of [
    ["eHGGFee3e14", chain([1, 4, 3, 3, 2, 1, 1], 3e14)], ["eF100", chain([1, 2], 100)], ["FG10", chain([2, 3], 10)],
    ["HGF1e1,041", chain([4, 3, 2, 1], 1041)], ["-eF100", chain([1, 2], 100).neg()],
    // a mantissa outside [1, 10): the letter below, that many times, on it
    ["25F3", chain([1, 1, 1], 25)], ["0.5F3", chain([1, 1, 1], 0.5)], ["25G2", chain([2, 2], 25)],
    ["H25G2", chain([4, 2, 2], 25)], ["25F0", m(25)], ["5F3", chain([1, 1, 1], 5)], ["F100", chain([2], 100)]
  ]) {
    check("parseNotation " + text, same(M.parseNotation(text), want), true);
    check("fromString " + text, same(M.fromString(text), want), true);
  }
  for (const text of ["3e14F3", "eHGGFee3e14F3", "hello!", "10^x", "", "25F3.5x"]) {
    check("parseNotation '" + text + "' is NaN", M.parseNotation(text).isNaN(), true);
  }
  for (const [text, want] of [["10^10", 1e10], ["2^3", 8], ["2^3^2", 512]]) {
    check("parseNotation " + text, M.parseNotation(text).toNumber(), want);
  }
  for (const text of ["0", "-0.00", "0e5", "0.000", '{"sign":1,"array":[[0]],"layer":0}']) {
    check("parseNotation '" + text + "' is 0", M.parseNotation(text).isZero(), true);
  }
}

console.log("=== one class for import and require ===");
{
  const src = 'import A, { createFormatter } from "./index.mjs"; import B from "./metanum-compat.js";' +
    'console.log(A === B, typeof createFormatter, new B(10).mul(new A("1e500")).eq("1e501"));' +
    'console.log(JSON.stringify([B.dLayerMin.lt(1e-300), new B(1.4578901189379394).slog("1e500").toNumber(),' +
    ' new B(-0.3).lambertw(false).toNumber(), ["ee-17", "eee-20"].map((t) => { const x = new B(t); return [x.sign, x.layer, x.mag]; }),' +
    ' (() => { const x = new B(1234); x.exponent = 20; return x.toNumber(); })()]));';
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", src], { cwd: __dirname, encoding: "utf8" });
  const lines = run.stdout.split("\n");
  check("import and compat share the class", lines[0], "true function true");
  const c = JSON.parse(lines[1] || "[]");
  check("compat: dLayerMin is tiny", c[0], true);
  near("compat: slog just above 1 (break_eternity 2.2.2)", c[1], 0.00032744958494988215);
  near("compat: lambertw(false) is the other branch (break_eternity 2.2.2)", c[2], -1.7813370234216277);
  check("compat: fields of tiny towers", JSON.stringify(c[3]), "[[1,2,-17],[1,3,-20]]");
  near("compat: x.exponent = 20", c[4], 1.234e20);
}

console.log("=== 2026-12-30 comprehensive scan fixes ===");
{
  const D = require("./metanum-compat.js");
  const N = require("./metanum-notation.js");
  // Core hangs, crashes, monotonicity & edge cases
  check("BEAF(10,3,2.5) between c=2 and c=3", Core.BEAF(10, 3, 2.5).gt(Core.BEAF(10, 3, 2)) && Core.BEAF(10, 3, 2.5).lt(Core.BEAF(10, 3, 3)), true);
  check("BEAF(10,3,-1) is NaN", Core.BEAF(10, 3, -1).isNaN(), true);
  check("_hyperArgument(Infinity, 2) is null", Core._hyperArgument(Core(Infinity), 2), null);
  check("toHyperE large finite arrow bounded", Core(10).arrow(1e10)(5).toHyperE().length < 1000, true);
  check("epsilonate(0.001) < 10", Core(10).epsilonate(0.001).lt(10), true);
  check("iterate(0.001) < 10", Core(10).iterate(0.001).lt(10), true);
  check("fgh(10,51) < fgh(10,100)", Core.fgh(10, 51).lt(Core.fgh(10, 100)), true);
  check("fgh(100,2) < fgh(100,3)", Core.fgh(100, 2).lt(Core.fgh(100, 3)), true);
  check("toNumber 2^53 monotone", Core(2 ** 53 - 1).toNumber() <= Core(2 ** 53).toNumber(), true);
  check("arrow(20) 2^53 monotone", !Core(10).arrow(20)(2 ** 53 - 1).gt(Core(10).arrow(20)(2 ** 53)), true);
  check("fromString 1/0 is Infinity", Core("1/0").isInfinite() && Core("1/0").sign === 1, true);
  check("fromString 1/Infinity is 0", Core("1/Infinity").eq(0), true);
  check("fromString @3Aa2 valid", !Core("@3Aa2").isNaN() && Core("@1.000Aa5").eq(Core("@Aa5")), true);
  near("0.5^^Infinity", Core(0.5).tetr(Infinity).toNumber(), 0.6411857445, 1e-6);
  near("0.5^^1e20", Core(0.5).tetr(1e20).toNumber(), 0.6411857445, 1e-6);
  check("1^^5(10) = 1", Core(1).tetr(5, 10).eq(1), true);
  near("10^^2(-1)", Core(10).tetr(2, -1).toNumber(), Math.pow(10, 0.1), 1e-9);
  check("hardy(NaN) is NaN", Core.hardy(NaN).isNaN(), true);
  check("fgh(-1,3) is NaN", Core.fgh(-1, 3).isNaN(), true);
  check("toBeaf 1/Aa25", Core("1/Aa25").toBeaf(), "{10,10,25}\u207B\u00B9");
  check("fromString 1ω309 and 1ω1e20", !Core("1\u03C9309").isNaN() && !Core("1\u03C91e20").isNaN(), true);
  // MetaNum+ & compat
  check("NaN.min/max/clamp", M.NaN.min(5).isNaN() && M.NaN.max(5).isNaN() && M.NaN.clamp(1, 10).isNaN() && M(5).clamp(M.NaN, 10).isNaN(), true);
  check("compat fromJSON small tower", D.fromJSON(JSON.stringify(new D("eee-371.7"))).toString(), "eee-371.7");
  check("epsilonate(1.5) large base monotone", !M(10).epsilonate(50).epsilonate(1.5).lt(M(10).epsilonate(50)), true);
  check("iteratedlog base 0/1 is NaN", M(10).iteratedlog(1, 1).isNaN() && M(10).iteratedlog(0, 1).isNaN(), true);
  near("compat layeradd crossing below 1", new D(2).layeradd(-1.5, 10).toNumber(), -0.07832239111023395, 1e-6);
  check("exact root(64,3) and log(125,5)", M(64).root(3).toNumber() === 4 && M(125).log(5).toNumber() === 3, true);
  check("compat toStringWithDecimalPlaces(NaN)", D.dNaN.toStringWithDecimalPlaces(2), "NaN");
  // Formatters
  const fAscOm = M.createFormatter({ ascii: true, layers: "omega" });
  check("ascii omega roundtrip", !fAscOm.parse(fAscOm.format(M.parseNotation("10{w^2*3.5}10"))).isNaN(), true);
  const fHH = M.createFormatter({ notation: "hh", reciprocal: "power" });
  check("hh reciprocal power roundtrip", !fHH.parse(fHH.format(M(10).tetrate(5).rec())).isNaN(), true);
  check("epsilonate(20) displays ε20", M.format(M(10).epsilonate(20)), "1.000\u03B520");
  const fAscNoM = M.createFormatter({ ascii: true, mantissa: false });
  check("ascii mantissa:false epsE roundtrip", !fAscNoM.parse(fAscNoM.format(M.parseNotation("1.5\u03B510000000000"))).isNaN(), true);
  const fNoM = M.createFormatter({ mantissa: false });
  check("mantissa:false braces roundtrip", !fNoM.parse(fNoM.format(M.parseNotation("10{{1.5e11}}10"))).isNaN(), true);
  check("nearWhole does not snap F500M", M.format(M.fromCore(Core(10).tetrate(500000000 + Math.log10(5))), { mantissa: false, notation: "letter", gradualDecimals: false, rounding: "floor" }), "F500,000,000.698");
  check("roundDecimals floor precision 6", M.format(M.fromCore(Core(10).tetrate(500.9999)), { notation: "letter", precision: 6, rounding: "floor" }), "9.997697F500");
  check("parse mode:beaf braces", !M.createFormatter({ notation: "beaf", beafStyle: "braces" }).parse("10{{2}}5.500", { mode: "beaf" }).isNaN(), true);
  check("no negative zero", M.format(-0.4, { precision: 0 }), "0");
  check("beaf zero", M.format(0, { notation: "beaf" }), "{0}");
  check("formatELevel 1e9 carry", M.format(M.fromMantissaExponent(9.99996, 999999999)), "e1.000e9");
  // Hardy, Scorer, Ordinals, Notation
  check("readHardy MSI layer null", M.readHardy(M.fromCore(new Core([[10]], 1, 9007199254740991))), null);
  check("hardy below 20 stays under 10", M.format(19.99999995, { notation: "hh", hierarchyFraction: false }), "H_{9}(10)");
  const sc = M.createScorer([{ min: 0, max: 10, weight: 10, func: (x) => x.toNumber() }, { min: 20, max: 30, weight: 10, func: (x) => x.toNumber() }], { checkContiguity: false });
  check("scorer gap returns previous segment end", sc.score(15), 10);
  check("hereditaryOrdinal non-finite", M.hereditaryOrdinal(Infinity) + "/" + M.hereditaryOrdinal(NaN), "Infinity/NaN");
  check("maximize(9,100,10)", JSON.stringify(M.maximize(9, 100, 10)), '{"ord":100,"over":9,"carried":true}');
  check("parseHierarchy large w^N", !M.parseHierarchy("f_{w^1000000000}(10)").isNaN() && M.parseHierarchy("f_{\u03C9+banana}(10)").isNaN(), true);
  check("notation reciprocal power BEAF", N.defineNotation({ small: { reciprocal: "#\u207B\u00B9" }, bands: [{ below: 1e6, codec: "plain" }, { below: "N10", codec: "beaf" }, { codec: "engine" }] }).check().failures.length, 0);
  check("notation sig:1 lazy carry", N.defineNotation({ digits: { sig: 1 } }).check().failures.length, 0);
  check("notation ceil fixed-point", N.defineNotation({ digits: { sig: 4, round: "ceil" } }).check().failures.length, 0);
  check("notation decimal comma BEAF", N.defineNotation({ decimal: ",", group: { mark: "." }, bands: [{ below: 1e6, codec: "plain" }, { below: "N10", codec: "beaf" }, { codec: "engine" }] }).check().failures.length, 0);
  // Regression fixes from Opus 5.6 High review (R1, R2, R3, P5)
  check("fgh(20,2) matches hardy(2^20,2)", Core.fgh(20, 2).eq(Core.hardy(Math.pow(2, 20), 2)), true);
  check("notation H9.9996 promotes to J4.000", N.defineNotation({}).format(Core(10).arrow(4)(9.9996)), "J4.000");
  check("hereditaryOrdinal accepts strings and MetaNums", M.hereditaryOrdinal("100") === M.hereditaryOrdinal(100) && M.hereditaryOrdinal(M(100)) === M.hereditaryOrdinal(100), true);
  check("iteraperiate(0.5) < iteraperiate(1)", M(10).iteraperiate(0.5).lt(M(10).iteraperiate(1)), true);
  // Opus 5.6 High pre-existing bugs (P1–P4, P6–P10)
  const x11 = M(10).arrow(11)(3), y11 = M.parseNotation(M.format(x11));
  check("P1: parseNotation(format(10{11}3)) == 10{11}3", y11.eq(x11) && y11.lt(M(10).arrow(19)(9)), true);
  check("P1: parseNotation('10{ω}3.5') < N10", M.parseNotation("10{\u03C9}3.5").lt(M.parseNotation("N10")), true);
  check("P2: C('F-3') and C('G-9') are NaN; C('F-1') is 0", Core("F-3").isNaN() && Core("G-9").isNaN() && Core("F-1").eq(0), true);
  check("P3: negative base tetr(91) is NaN", Core(-2).tetr(91).isNaN() && Core(-0.5).tetr(91).isNaN(), true);
  check("P4: 10.tetr(101,-1) > 10.tetr(100,-1)", Core(10).tetr(101, -1).gt(Core(10).tetr(100, -1)), true);
  near("P4: 1.4.tetr(101,-1)", Core(1.4).tetr(101, -1).toNumber(), 1.8866633, 1e-5);
  near("P4: 0.5.tetr(3,0.2)", Core(0.5).tetr(3, 0.2).toNumber(), 0.684471, 1e-5);
  near("P4: 1.4.tetr(-1,2)", Core(1.4).tetr(-1, 2).toNumber(), Math.log(2) / Math.log(1.4), 1e-6);
  const engComma = N.defineNotation({ decimal: ",", group: { mark: "." }, bands: [{ below: 1e6, codec: "plain" }, { codec: "engine" }] });
  check("P6: engine band decimal comma roundtrip", engComma.format(Core("1.5e20")) === "1,500E20" && engComma.parse("1,500E20").eq("1.5e20"), true);
  const savedCols = Core.maxCols;
  Core.maxCols = 10;
  check("P7: 1ω9.5 > 1ω9 and 1ω12 > 1ω10 at maxCols=10", Core("1\u03C99.5").gt(Core("1\u03C99")) && Core("1\u03C912").gt(Core("1\u03C910")), true);
  Core.maxCols = savedCols;
  check("P8: (-3).root(0.5) == 9", M(-3).root(0.5).eq(9), true);
  check("P9: 10{ω^18}10 equals 10{ω^18×1.0}10", M.parseNotation("10{\u03C9^18}10").eq(M.parseNotation("10{\u03C9^18\u00B71.0}10")), true);
  near("P10: compat (-0.5).layeradd(1.5,10)", new D(-0.5).layeradd(1.5, 10).toNumber(), 0.8613, 1e-3);
  near("P10: compat (0.5).layeradd(-1.5,10)", new D(0.5).layeradd(-1.5, 10).toNumber(), -1.08896, 1e-3);
}

check("formatHierarchy: f applied 9 times is the next level", M.formatHierarchy(m(10).expande(10)), "f_{ω+1}(10)");
check("formatHierarchy: Hardy has ω^", M.formatHierarchy(m(10).expande(10), { hierarchy: "hh" }), "H_{ω^(ω+1)}(10)");
for (const h of ["fgh", "hh"]) for (const style of ["unicode", "ascii", "latex"]) check("reads back " + h + " " + style, M.parseHierarchy(M.formatHierarchy(m(10).expande(10), { hierarchy: h, style })).eq(m(10).expande(10)), true);
check("iteratedlog of a negative count", m(2).iteratedlog(10, -2).eq("1e100"), true);
console.log("GATE | bugscan passed=" + passed + " failed=" + failed);
process.exit(failed ? 1 : 0);
