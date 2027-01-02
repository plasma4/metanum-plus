"use strict";
// createFormatter(): digit grouping, decimals by kind, gradualDecimals, and the styles for levels from ω up
// (layers: "ordinal", notation: "beaf" as arrays and with braces), each read back over the whole score range.
//   node test_styles.js [step]
// The straight scale: distances mean the same everywhere. The default one starts each step slowly, so there one right text
// (1.000Ab6) can cover a tenth of a score.
const M = require("./index.js"), bands = M.createBandScorer({ ramp: 0 });
let checks = 0, failed = 0;
function is(what, got, want) { checks++; if (got !== want && failed++ < 15) console.log("FAIL | " + what + ": " + got + ", expected " + want); }
const text = (value, options) => M.createFormatter(options).format(M(value));

// 1. Commas
is("exponent", text("1.5e12345"), "1.50e12,345");
is("small", text("1.5e-12345"), "1.50e-12,345");
const every = { gradualDecimals: { letters: false } }; // all decimals, and then the default
is("tower", text("ee12345.5", every), "ee12,345.500");
is("F", text("F12345.5", every), "3.162F12,345");
is("G", text("G12345.5", every), "3.162G12,345");
is("lazy", text("F12345.5", { ...every, psiVariant: "lazy" }), "F12,345.500");
is("Hyper-E", text("F12345.5", { ...every, notation: "hypere" }), "E1#12,345.500");
is("arrow", text("F12345.5", { ...every, notation: "arrow" }), "10{2}12,345.500");
is("BEAF keeps its commas for entries", text("F12345.5", { ...every, notation: "beaf" }), "{10, 12345.500, 2}");
is("gradual tower", text("ee12345.5"), "ee12,345.50");
is("gradual F", text("F12345.5"), "3.16F12,345");
is("gradual G", text("G12345.5"), "3.16G12,345");
is("gradual lazy", text("F12345.5", { psiVariant: "lazy" }), "F12,345.50");
is("gradual Hyper-E", text("F12345.5", { notation: "hypere" }), "E1#12,345.50");
is("gradual arrow", text("F12345.5", { notation: "arrow" }), "10{2}12,345.50");
is("gradual BEAF keeps its commas for entries", text("F12345.5", { notation: "beaf" }), "{10, 12345.50, 2}");
is("plain", text(1234567, { suffixCutoff: 1e9 }), "1,234,567");
["1.5e12345", "F12345.5", "2.000Aa12345", "1.5e-12345"].forEach((v) => is("no commas " + v, /,/.test(text(v, { useCommas: false })), false));
["1.5e12,345", "F12,345.500", "E1#12,345.500", "10{2}12,345.500", "ee12,345.500", "1,234.5", "10{12,345}10"].forEach((t) => {
  is("reads " + t, M.parseNotation(t).eq(M.parseNotation(t.replace(/,/g, ""))) && !M.parseNotation(t).isNaN(), true);
});
is("an array is not a grouped number", M.parseNotation("{10,100,2}").eq("F100"), true);

// 2. Decimals
const long = ["1.56789e999", "1.56789e1000", "1.56789e12345", "1.56789e123456", "1.56789e1234567"];
const row = (options) => long.map((v) => text(v, options)).join(" ");
is("default", row(), "1.568e999 1.568e1,000 1.57e12,345 1.6e123,456 2e1,234,567");
is("off", row({ gradualDecimals: false }), "1.568e999 1.568e1,000 1.568e12,345 1.568e123,456 1.568e1,234,567");
is("after 3", row({ gradualDecimals: { after: 3 } }), "1.568e999 1.57e1,000 1.6e12,345 2e123,456 2e1,234,567");
is("step 2", row({ gradualDecimals: { step: 2 } }), "1.568e999 1.568e1,000 1.57e12,345 1.57e123,456 1.6e1,234,567");
is("min 1", row({ gradualDecimals: { min: 1 } }), "1.568e999 1.568e1,000 1.57e12,345 1.6e123,456 1.6e1,234,567");
is("function", row({ gradualDecimals: (digits) => (digits > 3 ? 1 : 3) }), "1.568e999 1.6e1,000 1.6e12,345 1.6e123,456 1.6e1,234,567");
is("letters", text("1.56789e12345", { notation: "letter", gradualDecimals: { after: 3 } }), "1.6e12,345");
const kinds = { decimals: { plain: 1, suffix: 2, scientific: 4, letters: 0 } };
is("kinds", [1.23456, 1234567, "1.23456e50", "3.162F7", "Ab7"].map((v) => text(v, kinds)).join(" "), "1.2 1.23M 1.2346e50 3F7 1Ab7");
for (const bad of [{ decimals: { sufix: 2 } }, { mantissa: "leters" }, { mantissa: { F: false } }, { gradualDecimals: { afer: 3 } }, { gradualDecimals: { step: 0 } }, { beafStyle: "brace" }]) {
  let threw = false;
  try { M.createFormatter(bad); } catch (e) { threw = true; }
  is(JSON.stringify(bad) + " is an error", threw, true);
}

// 2b. mantissa: "3.162F5" or "F5.500", by kind of number
const many = ["1.5e50", "1.5e-50", "ee1234.5", "1.2345F6", "3.95Aa275", "2.024Ab6", "!1.769K7", "3ε12"];
const each = (options) => many.map((v) => text(v, options)).join(" ");
const symbols = { layers: "symbols" };
is("mantissa everywhere", each({}), "1.500e50 1.500e-50 ee1,234.500 1.235F6 3.950Aa275 2.024Ab6 10{ω^6×6.309}10 3.000ε12");
is("mantissa for e", each({ mantissa: "scientific" }), "1.500e50 1.500e-50 ee1,234.500 F6.091 Aa275.423 Ab6.306 10{ω^6×6.309}10 ε12.477");
is("no mantissa", each({ mantissa: false }), "e50.176 e-49.824 ee1,234.500 F6.091 Aa275.423 Ab6.306 10{ω^6×6.309}10 ε12.477");
is("mantissa: names off", each({ mantissa: { names: false } }), "1.500e50 1.500e-50 ee1,234.500 1.235F6 Aa275.423 Ab6.306 10{ω^6×6.309}10 3.000ε12");
is("mantissa: function", each({ mantissa: (letter) => letter !== "Ab" }), "1.500e50 1.500e-50 ee1,234.500 1.235F6 3.950Aa275 Ab6.306 10{ω^6×6.309}10 3.000ε12");
const omega = { layers: "omega" };
is("omega: mantissa everywhere", each(omega), "1.500e50 1.500e-50 ee1,234.500 1.235F6 3.950Aa275 2.024Ab6 6.309ω6 3.000ε12");
is("omega: mantissa for e", each({ ...omega, mantissa: "scientific" }), "1.500e50 1.500e-50 ee1,234.500 F6.091 Aa275.423 Ab6.306 ω6.800 ε12.477");
is("omega: no mantissa", each({ ...omega, mantissa: false }), "e50.176 e-49.824 ee1,234.500 F6.091 Aa275.423 Ab6.306 ω6.800 ε12.477");
is("omega: mantissa: names off", each({ ...omega, mantissa: { names: false } }), "1.500e50 1.500e-50 ee1,234.500 1.235F6 Aa275.423 Ab6.306 ω6.800 3.000ε12");
is("omega: mantissa: function", each({ ...omega, mantissa: (letter) => letter !== "Ab" }), "1.500e50 1.500e-50 ee1,234.500 1.235F6 3.950Aa275 Ab6.306 6.309ω6 3.000ε12");
is("symbols: mantissa everywhere", each(symbols), "1.500e50 1.500e-50 ee1,234.500 1.235F6 3.950Aa275 2.024Ab6 !1.769K7 3.000ε12");
is("symbols: mantissa for e", each({ ...symbols, mantissa: "scientific" }), "1.500e50 1.500e-50 ee1,234.500 F6.091 Aa275.423 Ab6.306 !K7.248 ε12.477");
is("symbols: no mantissa", each({ ...symbols, mantissa: false }), "e50.176 e-49.824 ee1,234.500 F6.091 Aa275.423 Ab6.306 !K7.248 ε12.477");
is("symbols: mantissa: names off", each({ ...symbols, mantissa: { names: false } }), "1.500e50 1.500e-50 ee1,234.500 1.235F6 Aa275.423 Ab6.306 !K7.248 3.000ε12".replace("!K7.248", "!1.769K7"));
is("symbols: mantissa: function", each({ ...symbols, mantissa: (letter) => letter !== "Ab" }), "1.500e50 1.500e-50 ee1,234.500 1.235F6 3.950Aa275 Ab6.306 !1.769K7 3.000ε12");
is("letter notation", text("1.5e50", { notation: "letter", mantissa: false }) + " " + text("1.5e12345", { notation: "letter", mantissa: false }), "e50.176 e12,345.18");
is("floor of a long argument", text("5F1234567", { mantissa: false, precision: 2, rounding: "floor", ...every }), "F1,234,567.69");
is("floor of a long argument, gradual", text("5F1234567", { mantissa: false, precision: 2, rounding: "floor" }), "F1,234,567");
is("floor of a negative", text(M("1.2345F6").neg(), { mantissa: false, precision: 2, rounding: "floor" }), "-F6.10");
is("gradual letters", ["F12345.5", "F1234567.5"].map((v) => text(v, { gradualDecimals: { letters: true } }) + " " + text(v, { mantissa: false, gradualDecimals: { letters: true } })).join(" "), "3.16F12,345 F12,345.50 3F1,234,567 F1,234,568");
is("one more digit", text("9.9996e9999", { mantissa: false }), "e10,000.00");
{ const log = console.log; console.log = () => {}; try { require("./examples/formatter.js"); checks++; } finally { console.log = log; } } // throws where a text differs

// 2c. The complete configs in README are the defaults
const blocks = require("fs").readFileSync(__dirname + "/README.md", "utf8").match(/```js\n[^]*?```/g).map((b) => b.slice(6, -3));
const config = (name) => {
  const block = blocks.find((b) => b.includes("const " + name + " = MetaNum.createFormatter("));
  return new Function("MetaNum", block + "\nreturn " + name + ";")(M);
};
const spelled = config("defaults"), letterSpelled = config("letters"), plain = M.createFormatter();
const wide = [];
for (let score = 0.05; score <= bands.maxScore; score += 0.1) wide.push(bands.fromScore(score));
for (let i = -400; i < 400; i++) wide.push(M(Math.pow(10, i / 20)), M(i * 1.37), M("1.5e" + i));
const differ = (a, b) => wide.reduce((n, v) => n + [v, v.neg(), v.rec()].filter((x) => a(x) !== b(x)).length, 0);
is("README: defaults", differ((x) => spelled.format(x), (x) => plain.format(x)), 0);
// The lines switched off with // are valid too, and each one changes some text
for (const name of ["defaults", "letters"]) {
  const block = blocks.find((b) => b.includes("const " + name + " = ")), off = block.match(/^ *\/\/ \w+: .*$/gm);
  is(name + ": switched-off lines", off.length > 5, true);
  for (const line of off) {
    const on = (src) => new Function("MetaNum", src + "\nreturn " + name + ";")(M);
    // the 1/66,667 form needs the other switch as well, and hierarchyForm its notation
    const base = /hierarchyForm|ordinals/.test(line) ? block.replace(/notation: "\w+"/, 'notation: "fgh"') : /reciprocal/.test(line) ? block.replace("smallNotationUseE: true", "smallNotationUseE: false") : block;
    const a = on(base), b = on(base.replace(line, line.replace("// ", "")));
    is(line.trim().slice(0, 50) + " does something", wide.some((v) => [v, v.rec()].some((x) => a.format(x) !== b.format(x))), true);
  }
}
const engine = require("./format-metanum.js").FORMAT_OPTIONS, was = engine.rounding;
engine.rounding = "round"; // the one setting createFormatter() does not have is "default"
try { is("README: letters", differ((x) => letterSpelled.format(x), (x) => x.format()), 0); } finally { engine.rounding = was; }

// 2d. Suffixes: the formatter reads its own, whatever they look like, and refuses those nobody could read
const near = (a, b) => M(a).div(b).sub(1).abs().lt(1e-3);
for (const suffixes of [["", "K", "e", "B"], ["", "E", "F", "Aa"], ["", "k", "m", "M"], ["", " K", " million", " billion"], ["", "x10", "x2"], ["", "-k", ".M", "³"],
  ["", "千", "万", "ω"], ["", ",k", "k,"], ["", "NaN", "Infinity"], ["", "e", "ee", "eee"], ["", "\u00a0k", "%", "(M)"], ["", "constructor", "__proto__"]]) {
  const f = M.createFormatter({ suffixes });
  for (let i = 1; i < suffixes.length; i++) for (const sign of [1, -1]) {
    const v = M("1.5e" + 3 * i).mul(sign), t = f.format(v);
    is(t + " with " + JSON.stringify(suffixes), t === (sign < 0 ? "-" : "") + "1.5000" + suffixes[i] && near(f.parse(t), v) && near(f.parse(t, { mode: "suffix" }), v), true);
  }
  for (const v of ["1.5e50", "1.5e12345", "ee12.5", "F6.5", "1.5e-50"]) is(v + " with " + JSON.stringify(suffixes), Math.abs(bands.score(f.parse(f.format(M(v)))) - bands.score(M(v))) < 0.01, true);
  is("count with " + JSON.stringify(suffixes), bands.score(f.parse(f.format(M("F2000000000")))).toFixed(4), bands.score(M("F2000000000")).toFixed(4));
}
for (const suffixes of [["", "K", "K"], ["", "K", " K"], ["", "e5"], ["", "E5"], ["", "K", "Ab3"], ["", "5x"], ["", ".5"], ["", "⁻¹"], ["", "ε5"], ["", " e5"]]) {
  let threw = false;
  try { M.createFormatter({ suffixes }); } catch (e) { threw = /^suffixes: /.test(e.message); }
  is(JSON.stringify(suffixes) + " is an error", threw, true);
}
const cased = M.createFormatter({ suffixes: ["", "k", "m", "M", "Qa", "QA"] });
is("exact case first", ["1.5m", "1.5M", "1.5K", "1.5Qa", "1.5qa"].map((t) => cased.parse(t).toString()).join(" "), "1500000 1500000000 1500 1500000000000 NaN");
is("spaces and case", ["1.5k", "1.5 M", "1,234K", "1 / 1.5K", "1.5QA", "1.5 million", "1.5e", "1.5F", "1.5e3K"].map((t) => M.parseNotation(t).toString()).join(" "), "1500 1500000 1234000 0.0006666666666666666 1500000000000000 1500000 NaN NaN " + M("1.5e3000").toString());
const gap = { suffixes: ["", "", "M", "", "T"] };
is("no name, no suffix", [1500, 1.5e6, 1.5e9, 999999999, 1.5e12, 1.5e15].map((v) => text(v, gap)).join(" "), "1.500e3 1.5000M 1.500e9 1.000e9 1.5000T 1.500e15");
is("no name, plain until the first", text(123456, { suffixes: gap.suffixes, suffixCutoff: 1e6 }), "123,456");

const step = +process.argv[2] || 0.1;
// Reciprocals: "1/X", "X⁻¹" or your own text wherever one is written, and all are read
const tiny = ["1.5e-5", "-1.5e-5", "1/ee12345678901", "1/F100", "-1/F100", "1/Ab6", "1/!1.769K7"].map((v) => M.parseNotation(v));
for (const base of [{}, { notation: "letter", letter: { smallNotationUseE: false } }, { notation: "beaf" }, { notation: "hypere" }, { layers: "ordinal" }, { layers: "epsilon", mantissa: false }]) {
  for (const [reciprocal, form] of [[undefined, /^-?1\/[^ (]/], ["slash", /^-?1\/[^ (]/], ["power", /⁻¹$/], [(x) => "1 / " + x, /^-?1 \/ [^(]/], [(x) => "1/(" + x + ")", /^-?1\/\(.*\)$/], [(x) => "one in " + x, /^-?one in /], [(x) => "[" + x + "]^-1", /^-?\[.*\]\^-1$/]]) {
    const f = M.createFormatter(Object.assign({ reciprocal }, base));
    for (const v of tiny) {
      const t = f.format(v), back = f.parse(t);
      if (!/^-?(\d\.\d+e|E-|e-)/.test(t)) is(t + " has the form " + form, form.test(t), true); // (1.500e-5 is not written as one divided by X)
      is(JSON.stringify(base) + " " + reciprocal + " reads back " + t, back.isNegative() === v.isNegative() && Math.abs(bands.score(back.abs().rec()) - bands.score(v.abs().rec())) < 0.05, true);
    }
  }
}
const inverse = (reciprocal, more) => tiny.map((v) => text(v, Object.assign({ reciprocal }, more))).join(" ");
is("power", inverse("power"), "1.500e-5 -1.500e-5 ee1.235e10⁻¹ 1.000F100⁻¹ -1.000F100⁻¹ 1.000Ab6⁻¹ 10{ω^6×6.309}10⁻¹");
is("power, symbols", inverse("power", symbols), "1.500e-5 -1.500e-5 ee1.235e10⁻¹ 1.000F100⁻¹ -1.000F100⁻¹ 1.000Ab6⁻¹ !1.769K7⁻¹");
is("letters with a slash", inverse("slash", { notation: "letter", letter: { smallNotationUseE: false } }).slice(0, 23), "1/66,666.7 -1/66,666.7 ");
for (const reciprocal of ["auto", (x) => x, () => "tiny", (x) => x + x]) {
  let threw = false;
  try { M.createFormatter({ reciprocal }); } catch (e) { threw = /^reciprocal/.test(e.message); }
  is("reciprocal: " + reciprocal + " is an error", threw, true);
}

// The exponent has a small e, behind a letter E (Fe is a name), and exponentLetter: "E" makes them all capital
const powers = ["1.5e50", "1.5e-50", "ee1234.5", "FEE1.147E19", "F2463.2", "Ab5000000000", "1e1319000000", "1/ee12345678901"].map((v) => M.parseNotation(v));
const row2 = (options) => powers.map((v) => text(v, options)).join(" ");
is("small e", row2({}), "1.500e50 1.500e-50 ee1,234.500 F1.280F4 1.585F2,463 10{{1}}5.000e9 e1.319e9 1/ee1.235e10");
is("one level, small e", row2({ oneLevel: true }), "1.500e50 1.500e-50 ee1,234.500 4.107G2 1.585F2,463 10{{1}}5.000e9 e1.319e9 1/ee1.235e10");
is("every level, small e", row2({ oneLevel: false }), "1.500e50 1.500e-50 ee1,234.500 FEE1.147e19 1.585F2,463 10{{1}}5.000e9 e1.319e9 1/ee1.235e10");
is("omega: small e", row2({ layers: "omega" }), "1.500e50 1.500e-50 ee1,234.500 4.107G2 1.585F2,463 Ab5.000e9 e1.319e9 1/ee1.235e10");
is("one level, omega: small e", row2({ oneLevel: true, layers: "omega" }), "1.500e50 1.500e-50 ee1,234.500 4.107G2 1.585F2,463 Ab5.000e9 e1.319e9 1/ee1.235e10");
is("every level, omega: small e", row2({ oneLevel: false, layers: "omega" }), "1.500e50 1.500e-50 ee1,234.500 FEE1.147e19 1.585F2,463 Ab5.000e9 e1.319e9 1/ee1.235e10");
is("capital E", row2({ exponentLetter: "E" }), "1.500E50 1.500E-50 EE1,234.500 F1.280F4 1.585F2,463 10{{1}}5.000E9 E1.319E9 1/EE1.235E10");
is("one level, capital E", row2({ oneLevel: true, exponentLetter: "E" }), "1.500E50 1.500E-50 EE1,234.500 4.107G2 1.585F2,463 10{{1}}5.000E9 E1.319E9 1/EE1.235E10");
is("every level, capital E", row2({ oneLevel: false, exponentLetter: "E" }), "1.500E50 1.500E-50 EE1,234.500 FEE1.147E19 1.585F2,463 10{{1}}5.000E9 E1.319E9 1/EE1.235E10");
is("omega: capital E", row2({ layers: "omega", exponentLetter: "E" }), "1.500E50 1.500E-50 EE1,234.500 4.107G2 1.585F2,463 Ab5.000E9 E1.319E9 1/EE1.235E10");
is("one level, omega: capital E", row2({ oneLevel: true, layers: "omega", exponentLetter: "E" }), "1.500E50 1.500E-50 EE1,234.500 4.107G2 1.585F2,463 Ab5.000E9 E1.319E9 1/EE1.235E10");
is("every level, omega: capital E", row2({ oneLevel: false, layers: "omega", exponentLetter: "E" }), "1.500E50 1.500E-50 EE1,234.500 FEE1.147E19 1.585F2,463 Ab5.000E9 E1.319E9 1/EE1.235E10");
is("x.format()", powers.map((v) => v.format()).join(" "), "1.500e50 1.500e-50 EE1.000E1,234".replace("EE1.000E1,234", M("ee1234.5").format()) + " F1.280F4 1.585F2,463 10{{1}}5.000e9 e1.319e9 E-E1.235e10");
{ const o = require("./format-metanum.js").FORMAT_OPTIONS; o.exponentLetter = "E"; try { is("x.format(), capital", M("1.5e50").format(), "1.500E50"); } finally { o.exponentLetter = "e"; } }
for (const [name, f, end] of [["default", (x) => M.format(x), 100], ["capital", (x) => M.format(x, { exponentLetter: "E" }), 100], ["x.format()", (x) => x.format(), 100]]) {
  for (let score = 3.03; score <= end; score += step * 2) for (const small of [false, true]) {
    if (small && name === "x.format()" && Math.abs(score - 19) < 1) continue; // 1/10^^10.5 is shown as E-F9, without the fraction
    const v = bands.fromScore(score), t = f(small ? v.rec() : v), b = M.parseNotation(t, {}, name === "capital" ? { exponentLetter: "E" } : undefined);
    checks++;
    if (!(Math.abs(bands.score(small ? b.rec() : b) - score) < 0.05) && failed++ < 15) console.log("FAIL | " + name + " at " + score.toFixed(2) + ": " + t);
  }
}
// transform: the last word, by range if wanted
const shown = config("shown"), seen = [];
is("README: transform", [0, 1234567, "1e500", "F10", Infinity, "1e99"].map((v) => shown.format(v)).join(" "), "none 1.2346M <b>1.000e500</b> " + M.format("F10") + " ∞ 1.000e99");
M.createFormatter({ exponentLetter: "E", transform: (t, x) => { seen.push(t, x instanceof M, x.toString()); } }).format(1.5e50);
is("transform sees the finished text and a MetaNum", seen.join(" "), "1.500E50 true " + M(1.5e50).toString());
is("transform, null and numbers", text(5, { transform: () => null }) + text(5, { transform: () => 7 }), "57");
{ let threw = false; try { M.createFormatter({ transform: "x" }); } catch (e) { threw = true; } is("transform must be a function", threw, true); }

// toString() has letters, and not JSON, for every score up to 90; and is exact everywhere
for (let score = 30.04; score < bands.maxScore; score += 0.21) {
  const v = bands.fromScore(score), t = v.toString();
  is("toString at " + score.toFixed(2) + " is exact", JSON.stringify(M(t)) === JSON.stringify(v) && (score > 90 || t[0] !== "{"), true);
}

// Fewer decimals as a number gets longer
const line = (values, options) => values.map((v) => (options ? text(v, options) : M(v).format())).join(" ");
const plains = [999.5, 999.9996, 1000, 1000.4, 1234.5678, 9999.996, 12345.678, 99999.96, 123456.78, -1234.567], wideSuffix = { suffixCutoff: 1e12 };
is("plain, x.format()", line(plains), "999.500 1,000 1,000 1,000.40 1,234.57 10,000.0 12,345.7 100,000 123,456 -1,234.57");
is("plain, no suffixes", line(plains, wideSuffix), "999.500 1,000.00 1,000 1,000.40 1,234.57 10,000.0 12,345.7 100,000 123,457 -1,234.57");
is("plain: false", line([1234.5678, 12345.678], Object.assign({ gradualDecimals: { plain: false } }, wideSuffix)), "1,234.568 12,345.678");
is("plain, own rule", line([1234.5678, 12345.678], Object.assign({ gradualDecimals: (digits, decimals, kind) => (kind === "plain" && digits > 4 ? 1 : decimals) }, wideSuffix)), "1,234.568 12,345.7");
const eps = ["1.5ε12", "1.2345ε9999", "1.2345ε12345", "1.2345ε123456", "1.2345ε1000000", "1ε1000000000"];
is("epsilon", line(eps, {}), "1.500ε12 1.234ε9,999 1.23ε12,345 1.2ε123,456 1ε1,000,000 ε1.000e9");
is("epsilon, x.format()", line(eps), line(eps, {}));
const counts = ["2.919F9999", "2.9149F12345", "9.99F999999", "2.919F277332010", "9.99Aa9999999", "AaAa3.469Aa188961260", "9.7e1234567", "1/9.7e1234567"].map((v) => M.parseNotation(v));
const longText = "2.919F9,999 2.91F12,345 1F1,000,000 3F277,332,010 2Aa10,000,000 1.000Ab4 1e1,234,568 1e-1,234,568";
is("letters", line(counts, {}), longText);
is("letters, x.format()", line(counts), longText);
is("letters, symbols", line(counts, symbols), longText.replace("1.000Ab4", "AaAa3Aa188,961,260"));
is("letters: false", line(counts.slice(1, 4), { gradualDecimals: { letters: false } }), "2.915F12,345 9.990F999,999 2.919F277,332,010");
is("letters, no mantissa", line(counts.slice(0, 4), { mantissa: false }), "F9,999.465 F12,345.46 F1,000,000 F277,332,010");
is("letters, Hyper-E and arrows", line(counts.slice(1, 2), { notation: "hypere" }) + " " + line(counts.slice(1, 2), { notation: "arrow" }), "E1#12,345.46 10{2}12,345.46");
is("letters, own rule", text(counts[1], { gradualDecimals: (digits, decimals, kind) => (kind === "letters" ? 1 : decimals) }), "2.9F12,345");
for (let score = 8; score < bands.maxScore; score += 0.13) { // the two defaults without suffixes agree, but for plain numbers, which x.format() cuts
  const v = bands.fromScore(score);
  if (score > 10) is("x.format() and letters at " + score.toFixed(2), v.format(), text(v, { notation: "letter" }));
  is("length at " + score.toFixed(2), v.format().length <= (score > 72.5 && score < 72.54 ? 28 : 26), true);
}
is("epsilon: false", line(eps.slice(2, 4), { gradualDecimals: { epsilon: false } }), "1.234ε12,345 1.234ε123,456");
{ let last = 0; for (let v = 990; v < 2e6; v = v * 1.00037 + 0.0137) { const n = Number(M(v).format().replace(/,/g, "")); checks++; if (n < last && failed++ < 15) console.log("FAIL | goes down at " + v); last = n; } }
is("the name Ee keeps its E", M("1/EeEe1.366Eb3").format({ notation: "letter", layers: "symbols" }), "E-EeEe1.366Eb3");
is("!I5 is !1.000I5", ["I5", "K12", "J5000"].map((t) => M("!" + t).eq("!1.000" + t)).join(), "true,true,true");
for (let i = 0; i < 300; i++) { // 10{level}10 with up to nine digits in the level
  const level = Array.from({ length: 2 + (i % 8) }, (_, k) => (i * 7919 + k * 104729 + ((i * k) ^ 5)) % 10); level[level.length - 1] ||= 1;
  if (level.length === 2) continue;
  const v = M.fromArray([[10], [1].concat(level)], 1, 0);
  is("one row " + level + ": " + v.format(), Math.abs(bands.score(M(v.format())) - bands.score(v)) < 0.02, true);
}

// The sign between ω and its coefficient
{
  const v = M("10{ω^9×8.695}10"), signs = ["×", "·", "*", " × ", "x", "⋅"];
  is("times", [undefined, ...signs].map((times) => text(v, { times })).join(" | "), "10{ω^9×8.695}10 | 10{ω^9×8.695}10 | 10{ω^9·8.695}10 | 10{ω^9*8.695}10 | 10{ω^9 × 8.695}10 | 10{ω^9x8.695}10 | 10{ω^9⋅8.695}10");
  is("times in the hierarchies", ["hh", "fgh", "sgh"].map((notation) => text("ee1e13", { notation, times: "·" })).join(" ").includes("×"), false);
  for (const times of signs) for (const more of [{}, { layers: "ordinal" }, { notation: "hh" }, { notation: "fgh" }, { notation: "sgh" }]) {
    const f = M.createFormatter({ ...more, times }), g = M.createFormatter(more);
    for (let score = 11; score < 88; score += 3.1) { const x = bands.fromScore(score); is(JSON.stringify(more) + times + " at " + score.toFixed(1) + " reads back: " + f.format(x), f.parse(f.format(x)).eq(g.parse(g.format(x))), true); }
  }
  for (const times of ["", " ", "3", "+", "ω", ".", 5]) { let threw = false; try { M.createFormatter({ times }); } catch (e) { threw = true; } is("times: " + times + " is an error", threw, true); }
}

// Spaces around a number
for (const [t, want] of [["    123 ", 123], ["\t123\n", 123], ["\u00a0123\u00a0", 123], [" -5 ", -5], [" 1,234 ", 1234]]) {
  is("spaces: " + JSON.stringify(t), [M(t), M.fromString(t), M.parseNotation(t), new M.Core(t)].every((v) => v.toNumber() === want), true);
}
is("spaces, other notations", [" 1.5M ", " {10,3,2} ", " 1.000F100 ", " 1 / 1.5K "].map((t) => M.parseNotation(t).eq(M.parseNotation(t.trim())) && !M.parseNotation(t).isNaN()).join(), "true,true,true,true");

// 2e. Options that clash: each text still reads back as its number, whatever the digits
is("run-length text is not a name", ["FEE2463.168", "FE24.103", "GFFFEEE3250.843", "ee2463.168"].map((v) => text(v, { notation: "psi", psiVariant: "rle" })).join(" "), "FEE2,463.168 FE24.103 GFFFEEE3,250.843 ee2,463.168");
for (const options of [{ precision: 0 }, { significantDigits: 1 }, { precision: 0, mantissa: false }, { notation: "psi", psiVariant: "rle" }, { notation: "psi", psiVariant: "rle", mantissa: false },
  { suffixCutoff: 1e40 }, { sciCutoffExp: 6 }, { sciCutoffExp: 100 }, { suffixes: [] }, { eChainCutoff: 1 }, { eChainCutoff: 9 }, { useCommas: false, suffixes: ["", "e", "E"] }]) {
  const f = M.createFormatter(options), room = options.precision === 0 || options.significantDigits === 1 ? 1 : 0.05;
  // no mantissa and no decimals: names shown as whole numbers are too coarse to compare
  const end = options.precision === 0 && options.mantissa === false ? 50 : 100;
  for (let score = 0.07; score <= end; score += step * 2) {
    const t = f.format(bands.fromScore(score)), back = bands.score(f.parse(t));
    checks++;
    if (!(Math.abs(back - score) < room) && failed++ < 15) console.log("FAIL | " + JSON.stringify(options) + " at " + score.toFixed(2) + ": " + t + " reads as " + back);
  }
}

// 3. Levels from ω up
const ordinal = { layers: "ordinal" }, beaf = { notation: "beaf" }, braces = { notation: "beaf", beafStyle: "braces" };
[["Aa25", "10{ω}25", "{10, 10, 25}", "10{25}10"], ["Ab3", "10{ω+1}3", "{10, 3, 1, 2}", "10{{1}}3"], ["Bc4", "10{ω×2+2}4", "{10, 4, 2, 3}", "10{{{2}}}4"],
  ["Ba4", "10{ω+4}10", "{10, 10, 4, 2}", "10{{4}}10"], ["Aaa3", "10{ω×2+10}10", "{10, 10, 10, 3}", "10{{{10}}}10"],
  ["Aac10", "10{ω^2×1.020}10", "{10, 10, 2, 1, 2}", "{10, 10, 2, 1, 2}"]].forEach(function (p) {
  is("ordinal " + p[0], text(p[0], ordinal), p[1]); is("array " + p[0], text(p[0], beaf), p[2]); is("braces " + p[0], text(p[0], braces), p[3]);
});
is("reciprocal", text(M("Ab3").rec(), ordinal), "1/10{ω+1}3");
is("negative", text(M("Ab3").neg(), beaf), "-{10, 3, 1, 2}");
[["10{{1}}4", [10, 4, 1, 2]], ["10{{2}}3", [10, 3, 2, 2]], ["10{{{1}}}3", [10, 3, 1, 3]], ["{10,3,1,1,2}", [10, 3, 1, 1, 2]], ["10{3}4", [10, 4, 3]],
  ["10{ω+1}4", [10, 4, 1, 2]], ["10{ω^2+ω×3+2}5", [10, 5, 2, 4, 2]], ["{3,3,2}", [3, 3, 2]], ["{10,10,{10,10,3}}", [10, 10, M.TEN.arrow(3)(10)]]].forEach(function (p) {
  is("reads " + p[0], M.parseNotation(p[0]).eq(M.BEAF.apply(M, p[1])), true);
});
["10{{1}4", "{10,,3}", "{10,3", "10{{x}}3", "10{ω+}3", "{10,10(1)2}"].forEach((t) => is(t + " is NaN", M.parseNotation(t).isNaN(), true));

const digits = "1".repeat(400); // past the range of a double: not Infinity
["1.000Ab" + digits, digits + "Ab5", "10{ω+1}" + digits + ".5"].forEach((t) => is(t.slice(0, 12) + "… is NaN or finite", M.parseNotation(t).isInfinite(), false));
is("400 digits", M("1.000Ab" + digits).isNaN(), true);

// 4. Over the whole range: every text reads back near its value, and a larger value never reads lower
for (const options of [ordinal, beaf, braces, { notation: "arrow", layers: "ordinal" }, { mantissa: false }, { mantissa: "scientific", rounding: "floor" }, { mantissa: "scientific", rounding: "floor", layers: "symbols" }, { notation: "letter", layers: "epsilon", mantissa: false }]) {
  const f = M.createFormatter(options), room = options.rounding && !options.layers ? 0.06 : 0.05; // (Ab2.317 is 2.3179 with the rest cut)
  let last = 0;
  for (let score = 1; score <= bands.maxScore; score += step) {
    const t = f.format(bands.fromScore(score)), back = bands.score(f.parse(t));
    checks++;
    if (!(Math.abs(back - score) < room && back >= last - 1e-3) && failed++ < 15) console.log("FAIL | " + JSON.stringify(options) + " at " + score.toFixed(2) + ": " + t + " reads as " + back);
    last = back;
  }
}
// 8b. layers: "braces" (the default) and oneLevel: one level that never jumps back, and it reads back
{
  const def = M.createFormatter(), precise = { ...braces, oneLevel: false };
  for (const [value, want] of [["10{{1}}10", "10{{1}}10"], ["10{{6}}4.472", "10{{6}}4.472"], ["10{{2}}64", "10{{2}}64"], ["10{{{8}}}10", "10{{{8}}}10"], ["{10,10,10,6}", "{10, 10, 10, 6}"],
    ["10{ω^2}10", "10{ω^2×1.000}10"], ["7.204ω2", "10{ω^2×7.204}10"], ["10{ω^ω}10", "1.000ε2"], ["Aa79", "2.000Aa79"], ["Ab1000", "10{{1}}1,000"], ["Ab20", "10{{1}}20"], ["9.99Ab9", "9.990Ab9"], ["Ab6", "1.000Ab6"]])
    for (const [name, f] of [["format", def.format], ["x.format", (x) => x.format()]]) is("braces, " + name + ": " + value, f(M.parseNotation(value)), want);
  is("braces: below 0 and 1", ["-10{{6}}4.5", "1/10{{6}}4.5"].map((t) => M(t).format() + " " + def.format(t)).join(" "), "-10{{6}}4.500 -10{{6}}4.500 1/10{{6}}4.500 1/10{{6}}4.500");
  is("the constructor reads them", ["10{{6}}4.5", "{10, 2.5, 5, 6}", "10{ω^2×6.309}10", "10{ω+1}{10, 3, 2}", "1/10{{6}}4.5"].every((t) => !M(t).isNaN() && M(t).eq(M.parseNotation(t))), true);
  is("and not anything", ["10{ab}3", "{10, x}", "10{{2}}", "10{{2}3", "10{{2}}10{{x}}4", "{10, {10, x}, 3}"].map((t) => String(M(t))).join(), "NaN,NaN,NaN,NaN,NaN,NaN");
  const shown = ["10{{1}}1.5e11", "7.204ω2", "2.858ε8", "-10{ω^3}10", "1/1ε4", "F100"].map((t) => M.parseNotation(t)), plain = M.createFormatter({ ascii: true });
  is("ascii", shown.map(plain.format).join(" "), "10{{1}}1.500e11 10{w^2*7.204}10 2.858eps8 -10{w^3*1.000}10 1/1.000eps4 1.000F100");
  is("ascii in the hierarchies", ["fgh", "hh"].map((notation) => text("F5", { notation, ascii: true })).join(" "), "f_{2}^4 o f_{1}(15.021) H_{w^2*4+w+5.021}(10)");
  for (const options of [{}, { layers: "ordinal" }, { notation: "fgh" }, { notation: "hh" }, { reciprocal: "power" }]) {
    const f = M.createFormatter({ ...options, ascii: true }), g = M.createFormatter(options);
    let wrong = "";
    for (let score = 2; score < 110; score += 0.7) for (const v of [bands.fromScore(score), bands.fromScore(score).rec()]) {
      const t = f.format(v), full = g.format(v), a = M.parseNotation(t), b = M.parseNotation(full);
      if (!/^[ -~]+$/.test(t) || !(a.eq(b) || a.isNaN() && b.isNaN())) wrong = wrong || t + " and " + full;
    }
    is("ascii " + JSON.stringify(options), wrong, "");
  }
  // nesting: 2, the default. One level goes from H7.033e15 to 1.121I2; the numbers in between are H of something that grows
  const H = (x) => M.TEN.arrow(4)(x), climb = ["9.9", "16", "4674", "7e15", "7.6e16", "1e863", "E1319000000", "EE10", "F9", "4G4", "2H3", "9.9H9"].map((x) => H(M(x)));
  is("two levels", climb.concat(H(H(10)), H(H(16))).map(def.format).join(" "), "7.943H9 1.000H16 1.000H4,674 H7.000e15 H7.600e16 H1.000e863 He1.319e9 H1.000F3 H1.000F9 H4.000G4 H2.000H3 H9.900H9 1.000I3 1.014I3".replace("He1", "HE1"));
  is("scores 50.004 to 51.4", [50.004, 50.005, 50.02, 50.1, 51, 51.2, 51.4].map((s) => def.format(bands.fromScore(s))).join(" "), "Aa6.583e15 Aa9.621e17 Aa5.719e301 Aa9.375F3 Aa7.312J6 Aa7.125N5 1.552Ab3");
  is("two levels, x.format()", climb.map((x) => x.format()).join(), climb.map(def.format).join());
  is("score 32.4365 and 32.4366", [32.4365, 32.4366].map((s) => def.format(bands.fromScore(s))).join(" "), "H7.033e15 H7.581e16");
  is("the same as one level", text(bands.fromScore(32.4366), { oneLevel: true }) + " " + text(bands.fromScore(32.4366), { nesting: 1 }), "1.121I2 1.121I2");
  for (const [value, want] of [["Aa7e15", "Aa7.000e15"], ["AaF5", "Aa1.000F5"], ["Aa3.3M4", "Aa3.300M4"], ["AaAa10", "1.000Ab3"], ["10{{1}}1e17", "10{{1}}1.000e17"], ["10{{1}}5Ab7", "10{{1}}5.000Ab7"],
    ["10{{5}}10{{3}}4.4", "10{{5}}10{{3}}4.400"], ["10{{5}}10{{5}}10", "10{{6}}3"], ["10{ω×2}F5", "10{{1.000F5}}10"], ["10{ω×3}10{{3}}4.4", "10{{{10{{3}}4.400}}}10"], ["10{ω×2}12345", "10{{12,345}}12,345"],
    ["10{ω×5}F5", "{10, 10, 1.000F5, 5}"], ["{10, 1.5F1234567, 1, 6}", "{10, 2F1234567, 1, 6}"], ["{10, {10, 4, 1, 6}, 2, 6}", "{10, 2.205, 3, 6}"], ["10{ω×18}10", "{10, 10, 10, 18}"]]) {
    is("two levels: " + value, def.format(M.parseNotation(value)), want);
    is("two levels: " + want + " reads back", def.format(M.parseNotation(want)) + " " + M(want).eq(M.parseNotation(want)), want + " true");
  }
  // just past every whole level, where the counts end and the arguments start: read back in order
  for (const [from, to] of [[31.19, 31.25], [32.43, 32.45], [50, 50.02], [60.03, 60.12], [61.1, 61.2], [70, 70.02], [70.13, 70.14], [70.26, 70.27], [71.25, 71.27], [73.1, 73.14], [76.4, 76.5]]) {
    let last = 0, wrong = "";
    for (let i = 0; i <= 200; i++) {
      const score = from + (to - from) * i / 200, t = def.format(bands.fromScore(score)), at = bands.score(def.parse(t));
      if (!(Math.abs(at - score) < 0.01 && at >= last - 1e-6)) wrong = wrong || score + ": " + t + " reads as " + at;
      last = at;
    }
    is("two levels from " + from + " to " + to, wrong, "");
  }
  { let threw = 0; for (const nesting of [0, 3, "2"]) try { M.createFormatter({ nesting }); } catch (e) { threw++; } is("nesting is 1, 2 or Infinity", threw, 3); }
  is("one level", text("10{ω×3}10{{{9}}}6.191", braces), "10{{{{1}}}}2.940"); // 10{ω×3}8.702, and 2 + log10(8.702)
  is("every level", text("10{ω×3}10{{{9}}}6.191", precise), "10{{{10{{{9}}}6.191}}}10");
  // A level that is itself a big number stays in braces: 70.01 and 71.26 were arrays for three steps, between braces on both sides
  for (const [from, to] of [[51.2, 51.3], [69.98, 70.06], [71.23, 71.32]]) {
    let other = "";
    for (let i = 0; i <= 80; i++) { const s = from + (to - from) * i / 80, t = text(bands.fromScore(s), precise); if (t[0] === "{" || !M.parseNotation(t).lt(bands.fromScore(s + 0.01)) || !M.parseNotation(t).gt(bands.fromScore(s - 0.01))) other = other || s + ": " + t; }
    is("every level in braces from " + from, other, "");
  }
  for (const t of ["10{10{51}3.513}10", "10{{10{{1}}6}}10", "10{{{{10{{{{1}}}}4}}}}10"]) is("reads " + t, text(M(t), precise), t);
  is("10{F5}10", M("10{F5}10").eq(M("AaF5")), true);
  { let mixed = ""; for (let i = 0; i <= 200; i++) { const s = 72.5 + i / 500, t = def.format(bands.fromScore(s)); if (t[0] === "{" && t.includes("10{") || Math.abs(bands.score(def.parse(t)) - s) > 0.01) mixed = mixed || s + ": " + t; } is("no braces inside an array", mixed, ""); }
  // from ω×4 on one level: no array in an array, unless every level is asked for
  { let nested = ""; for (let i = 0; i <= 1500; i++) { const s = 72.54 + i * 0.005, t = def.format(bands.fromScore(Math.min(s, 80))); if (/\{.*\{/.test(t) && t[0] === "{") nested = nested || s + ": " + t; } is("no array in an array", nested, ""); }
  is("score 72.76", [{}, { nesting: 1 }, { nesting: Infinity }].map((o) => text(bands.fromScore(72.76), o)).join(" "), "{10, 2.274, 3, 5} {10, 2.274, 3, 5} {10, {10, 7.610, 1, 5}, 2, 5}");
  is("score 72.76, x.format()", bands.fromScore(72.76).format(), "{10, 2.274, 3, 5}");
  is("{10, {10, 4, 1, 6}, 2, 6} is still read", text(M("{10, {10, 4, 1, 6}, 2, 6}"), { nesting: Infinity }), "{10, {10, 4, 1, 6}, 2, 6}");
  // ({10, 2.000, 2, 6} is 10{ω×5+1}10, less than {10, 1.000Ab5, 1, 6} before it)
  is("just past 10", ["{10, 10, 1, 6}", "{10, {10, 4, 1, 3}, 1, 6}", "{10, 10, 10, 6}"].map((t) => text(M(t))).concat(text(bands.fromScore(73.751))).join(" "), "{10, 10, 1, 6} {10, 1.000Bb4, 1, 6} {10, 10, 10, 6} {10, 10, 6.456Bb2, 5}");
  // a bare whole number is exact, what is only close to it has decimals
  is("whole or close to it", [M("10{{2}}4"), bands.fromScore(60.48), M("10{{{3}}}7"), M("{10, 7, 1, 5}"), bands.fromScore(72.6004), M("10{{10}}10")].map(def.format).join(" "), "10{{2}}4 10{{2}}4.000 10{{{3}}}7 {10, 7, 1, 5} {10, 7.000, 1, 5} 10{{10}}10");
  is("whole levels", ["10{ω^2}10", "10{ω^3}10"].map((t) => text(t, braces) + " " + text(t, precise)).join(" "), "{10, 10, 10, 10} {10, 10, 10, 10} {10, 10, 10, 10, 10} {10, 10, 10, 10, 10}");
  is("one letter", ["F20", "G5.5", "FEE1.147e19", "4.472Aa11", "AaAa5F341,995,678"].map((t) => text(t, { oneLevel: true })).join(" "), "1.000F20 3.162G5 4.107G2 4.472Aa11 2.083Ab3");
  const shape = (t) => t.replace(/[\d.,]+(?:e\d+)?/g, "#").replace(/(#[ ]?)+/g, "#");
  for (const [options, most, from] of [[braces, 8, 0], [{ oneLevel: true }, 40, 0], [{ nesting: 1, notation: "letter" }, 40, 0], [{}, 330, 0]]) {
    const f = M.createFormatter(options);
    let last = null, before = "", changes = 0;
    for (let i = from * 20; i <= 2200; i++) {
      const score = i / 20, t = f.format(bands.fromScore(score)), at = bands.score(f.parse(t)), now = shape(t);
      if (!(Math.abs(at - score) < 0.05)) is(JSON.stringify(options) + ": " + t + " at " + score + " reads back", at, score);
      if (last !== null && at < last - 1e-3) is(JSON.stringify(options) + ": down at " + score + " to " + t, at, last);
      if (now !== before) changes++;
      last = at; before = now;
    }
    is(JSON.stringify(options) + ": the form changes " + changes + " times, at most " + most, changes <= most, true);
  }
}
// 9. layers: "omega": one letter at most, never down, and it reads back
{
  const f = M.createFormatter({ layers: "omega" }), bare = M.createFormatter({ layers: "omega", mantissa: false });
  for (const [value, want, short] of [["GcaGca1.341Gbk5", "7.204ω2", "ω2.858"], ["~GcaGca1.341Gbk5", "2.858ε8", "ε8.456"], ["10{ω×2}10", "2.0000ω1", "ω1.3010"], ["10{ω^2}10", "1.000ω2", "ω2.000"],
    ["10{ω^ω}10", "1.000ε2", "ε2.000"], ["Aa79", "2.000Aa79", "Aa79.000"], ["1.234M", "1.2340M", "1.2340M"]]) {
    is("omega: " + value, f.format(M.parseNotation(value)), want);
    is("omega without mantissa: " + value, bare.format(M.parseNotation(value)), short);
  }
  is("omega: negative and reciprocal", f.format(M.parseNotation("-2.5ω3")) + " " + f.format(M.parseNotation("1/2.5ω3")), "-2.500ω3 1/2.500ω3");
  is("omega: ωx", M.parseNotation("ω3").eq(M.parseNotation("1ω3")), true);
  for (const formatter of [f, bare]) {
    let last = null;
    for (let i = 0; i <= 7000; i++) {
      const score = +(40 + i * 0.01).toFixed(2), text = formatter.format(bands.fromScore(score)), at = bands.score(formatter.parse(text));
      if (!(Math.abs(at - score) < 0.12)) is("omega: " + text + " at " + score + " reads back", at, score);
      if (last !== null && at < last - 1e-3) is("omega: down at " + score + " to " + text, at, last);
      if (score >= 50 && !/^[\d.]*(ω|ε|[A-Z][a-z]+)[\d.,eE]+$/.test(text)) is("omega: one letter", text, "");
      last = at;
    }
  }
  is("omega: every score checked", true, true);
}

// 12. One-level styles go up past every new level too: "10{ω×2}10" and "10{{2}}2" came after 10{ω×2}45.6 and 10{{1}}1e12
{
  const F = (o) => M.createFormatter(o), scorer = M.createBandScorer(), u = F({});
  is("just past ω×2", F({ layers: "ordinal" }).format(scorer.fromScore(70.14)), "10{ω×2}6.932F8");
  is("in an array", F({ notation: "beaf" }).format(scorer.fromScore(70.14)), "{10, 10, 6.932F8, 2}");
  is("one more decimal", F({ layers: "ordinal", precision: 1 }).format(scorer.fromScore(61)).replace(/2\.\d+$/, "2.0x"), "10{ω+2}2.0x");
  is("(1,152)|M151 reads as 10{{152}}10{{151}}10", M.createFormatter({ notation: "psicubed" }).parse("(1,152)|M151").lt(u.parse("10{{153}}3")), true);
  const inner = u.parse("ε2(Aa39)"), symbols = F({ layers: "symbols" });
  is("!Aa39 is ! of Aa39", symbols.format(inner), "!2.000Aa39");
  for (const o of [{}, { layers: "omega" }, { precision: 6 }]) { // !Aa19 was 1.279ε2, and !Aa20 1.000ε2
    const f = F(o), at = ["!Aa9", "!Aa10", "!Aa15", "!Aa19", "!Aa20", "!Aa500", "!Aa1e10", "!Aa1e25", "@Aa9", "@Aa19", "@Aa20"].map((t) => scorer.score(f.parse(f.format(M(t)))));
    is(JSON.stringify(o) + " !Aa9 to @Aa20 read upwards", at.every((s, i) => !i || s >= at[i - 1] - 1e-9), true);
  }
  is("and reads back", [symbols.parse("!2.000Aa39").eq(inner), M("!(Aa39)").eq(inner), symbols.parse("1/!(Aa39)").eq(inner.rec())].join(), "true,true,true");
  is("4 decimals of ε2 keep the order", F({ precision: 6 }).format(u.parse("ε2(Aa1e10)")) < F({ precision: 6 }).format(u.parse("ε2(Aa1e25)")), true);
  for (const options of [{ nesting: 1 }, { nesting: 1, precision: 0 }, { layers: "ordinal" }, { layers: "omega" }, { notation: "psicubed" }, { notation: "beaf", beafStyle: "braces" }]) {
    const f = F(options), fell = [];
    let last = -1;
    for (let x = 60.02; x < 74; x += 0.0231) {
      const text = f.format(scorer.fromScore(x)), back = scorer.score(f.parse(text));
      if (!(back >= last - 1e-3)) fell.push(x.toFixed(2) + " " + text);
      last = back;
    }
    is(JSON.stringify(options) + " never goes down, 60 to 74", fell.slice(0, 3).join(), "");
  }
}

// 13. Review of 2027-01-02
{
  const F = (o) => M.createFormatter(o), again = (o, t) => { const f = F(o), v = f.parse(t); return f.format(v); };
  // An argument too small to move the level above still shows, and no call per level: 10{{50}}1e20 was 10{{50}}10, 10{{20000}}1e20 a stack overflow
  const levels = [1, 10, 11, 20, 50, 150, 20000, 1e8], arguments_ = ["3", "10", "50", "1e8", "1e9", "1e11", "1e20", "ee20", "F5", "G5", "10{50}10", "10{{1}}5"];
  for (const options of [{}, { layers: "ordinal" }, { nesting: 1 }, { nesting: Infinity }, { notation: "beaf" }, { notation: "psicubed" }, { layers: "symbols" }]) {
    const f = F(options);
    let fell = "";
    for (const k of levels) for (const d of [2, 3]) {
      let last = M(0);
      for (const y of arguments_) {
        const t = f.format(M("10" + "{".repeat(d) + k + "}".repeat(d) + y)), back = f.parse(t);
        if (!back.gte(last)) fell = fell || k + " " + y + ": " + t;
        last = back;
      }
    }
    is(JSON.stringify(options) + " 10{{k}}y rises with y", fell, "");
  }
  is("10{{50}}1e20", M.format("10{{50}}1e20"), "10{{50}}1.000e20");
  is("10{{1e9}}10 has a 10", M("10{{1e9}}10").eq(M("10{{1000000000}}10")) && M("10{{1e9}}10").lt(M("10{{1e9}}11")), true); // it was 10{ω+1e9}1e9
  is("psicubed (2,2)|1e9", again({ notation: "psicubed" }, "(2,2)|1e9"), "(2,2)|1.000e9"); // was N2.2000, (2,2)|10
  // Every formatter reads its own reciprocals and capital exponents
  const J = M.parseNotation("2.000J5", { mode: "psicubed" }).rec();
  for (const [options, want] of [[{ reciprocal: "power", ascii: true }, "2.000J5^-1"], [{ reciprocal: (x) => "1 / (" + x + ")" }, "1 / (2.000J5)"], [{ reciprocal: (x) => "[" + x + "]" }, "[2.000J5]"]]) {
    const o = { notation: "psicubed", ...options };
    is("psicubed reciprocal", F(o).format(J) + " " + again(o, want), want + " " + want);
  }
  for (const [notation, t] of [["hh", "H_{ω↑↑1.000E10}(10)"], ["fgh", "f_{ω↑↑1.000E10}(10)"], ["prss", "(0,1,2,…,1.000E10)[10]"], ["hypere", "E1#1.000E10"], ["hypere", "1/E1#1#1.000E12"]])
    is("exponentLetter E, " + notation, again({ notation, exponentLetter: "E" }, t), t);
  const sgh = F({ notation: "sgh", ordinals: { terms: 2, depth: 3 } });
  is("sgh with a depth reads back", [36, 41, 46].every((s) => !sgh.parse(sgh.format(bands.fromScore(s))).isNaN()), true);
  const options = require("./format-metanum.js").FORMAT_OPTIONS;
  options.useCommas = false;
  try { is("x.format() without commas", M("F12345").format() + " " + M("10{{2}}12345").format(), "1.00F12345 10{{2}}12345"); } finally { options.useCommas = true; }
  is("(10^^)^n 100 rises by one", [2000, 2001, 2002, 2003].map((n) => M.parseNotation("(10^^)^" + n + " 100").format()).join(" "), "1.301G2,001 1.301G2,002 1.301G2,003 1.301G2,004");
  is("times: x leaves suffixes alone", F({ times: "x" }).parse("10{ω}1.500Sx").eq(F({}).parse("10{ω}1.500Sx")) && F({ times: "x" }).parse("10{ωx2+3}4").eq(M("10{{{3}}}4")), true);
  is("words, rounded up past the names", F({ notation: "words" }).format(M.fromMantissaExponent(999.9999, 3003)), "1.000e3,006");
  const keys = [];
  for (const key in M(5)) keys.push(key);
  is("no method is enumerable", keys.join(), "tier,sign,eLayer,mag,inner");
}

// 14. The same review, second round
{
  const F = (o) => M.createFormatter(o), P = M.parseNotation;
  // {10, 1.000Ab5, 1, 5} was followed by {10, 2.000, 2, 5}, which is 10{ω×4+1}10
  const ys = ["3", "10", "1e9", "9e15", "1e16", "1e300", "1e1000", "1e10000000", "1e1000000000", "ee10", "F5", "F12345", "H10", "10{20}10", "10{{1}}3", "10{{1}}5", "10{{1}}10", "10{{2}}10"];
  for (const options of [{}, { notation: "beaf" }, { nesting: 1 }, { nesting: Infinity }, { notation: "psicubed" }, { mantissa: false }, { layers: "ordinal" }]) {
    const f = F(options);
    let fell = "";
    for (const a of [1, 3, 4, 5, 9]) for (const b of [0, 1, 3, 9, 10, 26, 50]) {
      let last = M(0);
      for (const y of ys) { const t = f.format(M("10{ω×" + a + "+" + b + "}" + y)), back = f.parse(t); if (!back.gte(last)) fell = fell || a + " " + b + " " + y + ": " + t; last = back; }
    }
    is(JSON.stringify(options) + " 10{ω×a+b}y rises with y", fell, "");
  }
  is("10{ω×4+1}10{{1}}10", M.format("10{ω×4+1}10{{1}}10"), "{10, 1.000Ab10, 1, 5}");
  is("no comma inside an entry", F({ nesting: Infinity }).parse(F({ nesting: Infinity }).format(M("10{ω×4+1}F12345"))).lt(M("10{ω×4+2}10")), true);
  // Counts behind braces and in arrays
  for (const t of ["{10, 10, 1e9, 2}", "10{{1e9}}10", "10{{1.000e9}}10"]) is(t, P(t).eq(M("10{{1000000000}}10")), true);
  is("10{{e9.301}}10", P("10{{e9.301}}10").lt(P("10{{e9.301}}11")), true);
  is("N9.9 in psicubed", F({ notation: "psicubed" }).parse("N9.9000").eq(M("10{ω×9+9}10")), true);
  is("Ac61(50) is Ac1(Ac60(50))", P("Ac61(50)").eq(P("Ac1(Ac60(50))")), true);
  for (const [options, value, want] of [[{ notation: "hypere", mantissa: false }, "1e1000000000", "Ee9.000"], [{ notation: "hypere", mantissa: false }, "ee1e9", "Ee9.000#2"], [{ notation: "arrow", precision: 0 }, "G1e10", "10{3}1e10"],
    [{ notation: "hypere", precision: 0 }, "G1e10", "E1#1#1e10"], [{ notation: "sgh", hierarchyForm: "psi", times: "x" }, "F100", "g_{ψ(Ωxω)}(10)"], [{ notation: "psicubed", layers: "symbols" }, "1ε2", "!1.000N10"], [{ notation: "psicubed" }, "10{ω×10000+1}5", "(10000,1)|5"]])
    is(JSON.stringify(options) + " " + value, F(options).format(M(value)) + " " + (Math.abs(bands.score(F(options).parse(want)) - bands.score(M(value))) < 1e-3), want + " true");
  // The product comes last, in front of every notation too
  for (const [t, want] of [["10{1}2*3", 300], ["10{2}1*2", 20], ["1.5 × 10^-1", 0.15], ["2*3^-1", 2 / 3], ["(2^3)^2", 64], ["(1+1)^2", 4]]) is(t, Math.abs(P(t).toNumber() - want) < 1e-12 || P(t).isNaN() && isNaN(want), true);
  is("X is a letter", P("1.000X10").eq(M("10{20}10")), true);
  is("10^^1 million, 10^^1 000", P("10^^1 million").eq(M("F1000000")) && P("10^^1 000").eq(M("F1000")), true);
}

// 15. The same review, third round
{
  const F = (o) => M.createFormatter(o), P = M.parseNotation;
  // Past the names an array holds an array: {10, 1.000Az5, 1, 6} was followed by {10, 2.000, 2, 6}, which is less
  for (const options of [{}, { notation: "beaf" }]) {
    const f = F(options), vs = ["10{ω×5+1}10{{25}}5", "10{ω×5+1}10{{26}}5", "10{ω×5+1}10{{{1}}}5", "10{ω×30+1}10{ω×26+1}5", "10{ω×30+1}10{ω×27+1}5", "10{ω×30+1}10{ω×28}5"].map((t) => M(t));
    is(JSON.stringify(options) + " levels past the names", vs.map((v) => f.parse(f.format(v)).eq(v)).join(), "true,true,true,true,true,true");
  }
  is("10{ω×5+1}10{{26}}5", M.format("10{ω×5+1}10{{26}}5"), "{10, {10, 5, 26, 2}, 1, 6}");
  for (const layers of ["omega", "epsilon", "names", "symbols", "ordinal"]) {
    const f = F({ notation: "beaf", layers }), v = M("10{ω×4+1}10{{1}}10");
    is("beaf, " + layers, Math.abs(bands.score(f.parse(f.format(v))) - bands.score(v)) < 1e-3, true);
  }
  is("10{{1e20}}y", P("10{{1e20}}11").gte(P("10{{1e20}}10")) && P("10{{1e20}}1e30").lt(P("10{{1e21}}10")) && P("10{{1e20}}10{{{1}}}10").eq(M("10{{{1}}}10")), true);
  is("a W is no Ω", F({ times: "x" }).parse("{10, 1.000Wx5, 1, 6}").eq(M("10{ω×5+1}10{ω×23+23}5")), true);
  is("but in g_{} it is", F({ times: "x", notation: "sgh", hierarchyForm: "psi", ascii: true }).parse("g_{psi(Wxw)}(10)").eq(M("F100")), true);
  for (const [t, want] of [["2⁻¹ * 3", 1.5], ["10²*3", 300], ["2 * -3", -6], ["2^3*-4", -32], ["(2)^(3)^2", 512], ["((2))^3", 8], ["(2)^3*4", 32], ["10x10", 100], ["(2+1)^(1)*2", 6]]) is(t, Math.abs(P(t).toNumber() - want) < 1e-12, true);
  is("0x10 is no product", P("0x10").eq(0), false);
}

// 16. The same review, the other half of the third round
{
  const F = (o) => M.createFormatter(o), P = M.parseNotation;
  for (const [options, ts] of [[{}, ["10{ω×5+1}10{{26}}1e9", "10{ω×5+1}10{{26}}1e20", "10{ω×5+1}10{{26}}F5", "10{ω×5+1}10{{27}}3"]], [{}, ["10{ω×5+1}10{{3}}1e9", "10{ω×5+1}10{{3}}1e20", "10{ω×5+1}10{{4}}3"]],
    [{ layers: "epsilon", nesting: 1, precision: 1, mantissa: false }, ["Aa1e15", "Aa1e16", "Ab3"]], [{ notation: "beaf", nesting: Infinity, precision: 1 }, ["Aa1e15", "Aa1e16", "Ab3"]]]) {
    const f = F(options), read = ts.map((t) => f.parse(f.format(M(t))));
    is(JSON.stringify(options) + " " + ts[0] + " and on", read.every((v, i) => !v.isNaN() && (i === 0 || v.gte(read[i - 1]))), true);
  }
  for (const c of [22, 23, 24]) { const f = F({ layers: "ordinal" }), v = M("10{ω×5+1}10{{" + c + "}}5"); is("ordinal layers and a w in the name " + c, f.parse(f.format(v)).eq(v), true); }
  is("ascii", P("10{w*2+3}5").eq(M("10{ω×2+3}5")) && P("f_{w^w}(10)").eq(P("f_{ω^ω}(10)")), true);
  is("0x10*2", [P("0x10*2").toNumber(), P("2*0x10").toNumber(), P("0x10^2").eq(0), P("0 x 10").toNumber(), P("10x10").toNumber()].join(), "32,32,false,0,100");
  is("10{{n}} below 0", [P("10{{1e15}}-1").isNaN(), P("10{{1e20}}-1").isNaN()].join(), "true,true");
}

// 17. The same review, fourth round
{
  const P = M.parseNotation;
  is("hexadecimal numbers", ["2e0x3", "0xF0x2", "0xFF*2", "2*0xFF", "0x10^2", "0x10", "10x10"].map((t) => P(t).toNumber()).join(), "6,480,510,510,256,16,100");
  for (const options of [{ precision: 1 }, { precision: 1, nesting: 1 }, { precision: 2, nesting: 1 }]) {
    const f = M.createFormatter(options), read = (t) => f.parse(f.format(M(t)));
    for (const front of ["", "10{ω×4+1}10{{3}}"]) is(JSON.stringify(options) + " " + front + "Aa1e16 after Aa1e15", read(front + "Aa1e16").gte(read(front + "Aa1e15")), true);
  }
  // each level once, and not twice as often with every one more (this took 1.6 seconds, and the next one 3)
  let deep = "1e20";
  for (let i = 4; i <= 26; i++) deep = "10{ω×" + i + "+1}" + deep;
  const began = Date.now();
  M(deep).format();
  is("22 levels in time", Date.now() - began < 1000, true);
}

// 18. notation "metanum": the letters of base MetaNum, which "letter" had until the braces became the default
{
  const f = M.createFormatter({ notation: "metanum" }), F = (o) => M.createFormatter(Object.assign({ notation: "metanum" }, o));
  const base = [["1234567", "1,234,567"], ["2e35", "2.000E35"], ["1e-34", "1.000E-34"], ["FE1e100", "FE1.000E100"], ["10{{1}}10", "1.000Ab10"], ["10{{{1}}}10{{5}}3", "Bb1.000Af3"], ["10{ω×26+3}5", "1.000Zd5"], ["F5", "1.000F5"]];
  for (const [t, want] of base) is("base MetaNum " + t, f.format(M(t)), want);
  is("symbols", /^!/.test(f.format(M("10{ω^2×10}10{ω}10"))) || /^[!@#$%&~<>?]/.test(f.format(bands.fromScore(88))), true);
  let wrong = "";
  for (let s = 0; s < 110; s += 0.37) { const v = bands.fromScore(s), t = f.format(v), back = f.parse(t); if (back.isNaN() || Math.abs(bands.score(back) - s) > 0.1) wrong = wrong || s.toFixed(2) + " " + t; if (/10\{|\{10/.test(t)) wrong = wrong || "a brace: " + t; }
  is("metanum reads back, without braces", wrong, "");
  is("its options can be set", [F({ exponentLetter: "e" }), F({ nesting: 1 }), F({ precision: 1 })].map((g) => g.format(M("FE1e100"))).join(" ").replace(/^(\S+) \S+ /, "$1 _ "), "FE1.000e100 _ FE1.0E100");
}

console.log("STYLES | checks=" + checks + " failed=" + failed);
process.exit(failed ? 1 : 0);
