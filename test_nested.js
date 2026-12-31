// nested: true (metanum-format.js): Ab8(4.2266B) for Aa applied 8 times to 4.2266B, ε2(X) for f_β(10) where X is H_β(10)
"use strict";
const M = require("./index.js");
let passed = 0, failed = 0;
function check(name, got, want) {
  if (String(got) === String(want)) { passed++; return; }
  failed++;
  console.log("FAIL | " + name + "\n   got  " + got + "\n   want " + want);
}
const score = M.createBandScorer(), usual = M.createFormatter(), f = M.createFormatter({ nested: true });
const make = (o) => M.createFormatter(Object.assign({ nested: true }, o));

// Texts
for (const [x, want] of [[52, "Aa9.395F12"], [59.05, "Ab8(10.579)"], [59.15, "Ab8(4.2266B)"], [59.25, "Ab8(2.508F14)"], [59.97, "Ab8(1.924M17)"], [61.7, "10{{1}}2.085Ab7"],
  [90.1, "ε2(1.643Ab2)"], [90.3, "ε2(Ab2(3.807I7))"], [91, "ε2(10{{3}}4.345)"], [92.4, "ε2(10{ω^2×1.460}10)"], [93, "ε2(10{ω^5×6.157}10)"]]) check("score " + x, f.format(score.fromScore(x)), want);
const ab = score.fromScore(59.15), eps = score.fromScore(91);
check("off by default", usual.format(ab) + " " + usual.format(eps), "1.000Ab9 1.096ε2");
check("negative and reciprocal", [ab.neg(), ab.rec(), eps.neg().rec()].map(f.format).join(" "), "-Ab8(4.2266B) 1/Ab8(4.2266B) -1/ε2(10{{3}}4.345)");
check("letters", [ab, ab.rec(), eps.rec()].map(make({ notation: "letter", layers: "names" }).format).join(" "), "Ab8(4.227e9) E-Ab8(4.227e9) E-ε2(2.216Ad4)");
check("ascii", make({ ascii: true }).format(score.fromScore(92.4)), "eps2(10{w^2*1.460}10)");
check("no mantissa", make({ mantissa: false }).format(score.fromScore(59.25)), "Ab8(F14.399)");
check("psicubed has no hole at K", make({ notation: "psicubed" }).format(ab), M.createFormatter({ notation: "psicubed" }).format(ab));
check("small numbers", ["0", "-1234", "1.5e50", "NaN", "Infinity"].map((t) => f.format(M(t))).join(" "), ["0", "-1234", "1.5e50", "NaN", "Infinity"].map((t) => usual.format(M(t))).join(" "));
let threw = false; try { make({ nested: 1 }); } catch (e) { threw = true; } check("nested: 1 is an error", threw, true);

// If X is H_β(10), ε2(X) is f_β(10)
const ordinal = (t) => /_\{([^{}]*)\}/.exec(t)[1], hardy = M.createFormatter({ notation: "hh" }), fast = M.createFormatter({ notation: "fgh" });
for (const x of ["10{{3}}4.345", "10{{5}}2.5"]) check("ε2 of " + x, ordinal(fast.format(usual.parse("ε2(" + x + ")"))), ordinal(hardy.format(usual.parse(x))));

// Rounding goes the right way inside the brackets, and turns for negatives and reciprocals
const down = make({ rounding: "floor" }), up = make({ rounding: "ceil" });
check("floor", [ab, ab.neg(), ab.rec()].map(down.format).join(" "), "Ab8(4.2266B) -Ab8(4.2267B) 1/Ab8(4.2267B)");
check("ceil", [ab, ab.neg(), ab.rec()].map(up.format).join(" "), "Ab8(4.2267B) -Ab8(4.2266B) 1/Ab8(4.2266B)");

// Reading, by every formatter and the constructor
for (const [text, same] of [["Ab1(50)", "Aa50"], ["Ab2(50)", "Aa^2 50"], ["ε1(Aa50)", "Aa50"], ["ε2(5)", "5"], ["Ac2(50)", "AbAb50"], ["Ab2(3.1F5)", "AaAa3.1F5"], ["1/Ab2(50)", "1/Aa^2 50"], ["-Ab2(50)", "-Aa^2 50"], ["(Ab2(50))", "Aa^2 50"], ["Ab2(Ab3(50))", "Ab5(50)"], ["eps2(Aa50)", "ε2(Aa50)"], ["E-Ab2(50)", "1/Aa^2 50"]]) {
  check("parse " + text, usual.parse(text).eq(usual.parse(same)), true);
  if (text[0] !== "(") check("MetaNum " + text, M(text).eq(M(same)), true);
}
for (const bad of ["Ab8(", "Ab8()", "Ab8(5", "Ab8(5))", "Ab8(5)(6)", "Ab0(5)", "Ab8(-5)", "Ab8(0.5)", "Ab1.5(50)", "ε0(5)", "ε2(foo)", "Ba5(10)", "Aa3(5)"]) check("not a number: " + bad, usual.parse(bad).isNaN() && M(bad).isNaN(), true);

// Over the whole scale: read back where it was, never down, and nothing stands still below ω^2 or in ε2
const scores = [];
for (let x = 0; x < 109.9; x += x < 50 || x > 61 && x < 89.9 || x > 92 ? 0.23 : 0.029) scores.push(x);
for (const [name, options] of [["default", {}], ["names", { notation: "letter", layers: "names" }], ["no mantissa", { mantissa: false }], ["psicubed", { notation: "psicubed" }], ["precision 1", { precision: 1 }], ["ascii", { ascii: true }]]) {
  const g = make(options), wrong = [], fell = [], stood = [], long = [];
  let last = -1, text = null, since = 0;
  for (const x of scores) {
    const t = g.format(score.fromScore(x));
    if (t !== text) { text = t; since = x; }
    if (x - since > 0.06 && (x > 50 && x < 61 || x > 90 && x < 92)) stood.push(x.toFixed(2) + " " + t);
    if (t.length > 40) long.push(t);
    const back = score.score(g.parse(t));
    if (!(Math.abs(back - x) < (options.precision === 1 ? 0.4 : 0.05))) wrong.push(x.toFixed(2) + " " + t + " is " + back);
    if (back < last - 1e-3) fell.push(x.toFixed(2) + " " + t);
    last = back;
  }
  check(name + " reads back", wrong.slice(0, 3), "");
  check(name + " never goes down", fell.slice(0, 3), "");
  check(name + " does not stand still", stood.slice(0, 3), "");
  check(name + " stays short", long.slice(0, 3), "");
}
console.log("nested: " + passed + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
