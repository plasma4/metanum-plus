// notation "psicubed" (metanum-psicubed.js, metanum-format.js): PsiCubed2's letters, written and read; layers "names" and "omega"
"use strict";
const M = require("./index.js");
let passed = 0, failed = 0;
function check(name, got, want) {
  if (String(got) === String(want)) { passed++; return; }
  failed++;
  console.log("FAIL | " + name + "\n   got  " + got + "\n   want " + want);
}
const psi = M.createFormatter({ notation: "psicubed" }), real = M.createFormatter({ notation: "psicubed", mantissa: false }), usual = M.createFormatter();
const score = M.createBandScorer(), near = (a, b, d) => Math.abs(score.score(a) - score.score(b)) <= (d || 1e-6);
const read = (t) => psi.parse(t), value = (t) => usual.parse(t);

// His letters against BEAF, from his posts: J10 = K2, K10 = L2, L10 = M2, M10 = N2, N10 = P2
for (const [text, beaf] of [["J7", "{10, 10, 7}"], ["J10", "{10, 10, 10}"], ["K2", "{10, 10, 10}"], ["K3", "{10, 3, 1, 2}"], ["K10", "{10, 10, 1, 2}"], ["L2", "{10, 10, 1, 2}"],
  ["L3", "{10, 3, 2, 2}"], ["L10", "{10, 10, 2, 2}"], ["M2", "{10, 10, 2, 2}"], ["M4", "{10, 10, 4, 2}"], ["N2.1", "{10, 10, 1, 3}"], ["N5.7", "{10, 10, 7, 6}"], ["N2", "{10, 10, 10, 2}"],
  ["1P2", "10{ω^2×1.0}10"], ["1.2P3", "10{ω^3×1.2}10"], ["1P10", "1ε2"], ["(1,4)|3", "{10, 3, 4, 2}"], ["(2,1)|3", "{10, 3, 1, 3}"], ["7|3", "{10, 3, 7}"], ["(1,2,3)|10", "10{ω^2+ω×2+3}10"],
  ["4J6", "10{7}4"], ["5.7N5", "N5.57"], ["1K3", "K3"], ["GFE42", "GFE42"], ["-J7", "-10{7}10"], ["1/J7", "1/10{7}10"]]) {
  check(text + " = " + beaf, near(read(text).abs().max(1), (/^[NK]\d/.test(beaf) ? read(beaf) : value(beaf)).abs().max(1), 1e-3) && read(text).isNegative() === value(beaf).isNegative(), true);
}
// published approximations
check("Graham's number is K64.492", near(read("K64.491898"), M.from("10{ω}10").constructor.fromCore(M.Core.GRAHAMS_NUMBER || M.GRAHAMS_NUMBER.toCore()), 1e-3), true);
check("JJ3.1 = K(2 + log 3.1)", near(read("JJ3.1"), read("K" + (2 + Math.log10(3.1)))), true);
check("L3 = P1.068", near(read("L3"), read("P1.06796"), 2e-3), true);

// what format() writes
for (const [v, want, wantReal] of [["1.5e50", "1.500e50", "e50.176"], ["1.235F6", "1.235F6", "F6.092"], ["10{4}5", "1.000H5", "H5.000"], ["10{7}4", "4.000J6", "J6.431"], ["10{7}346", "7|346", "7|346"],
  ["10{346}10", "2.000J346", "J346.000"], ["10{{1}}5", "1.000K5", "K5.000"], ["10{{1}}346", "1.000K346", "K346.000"], ["10{{2}}4", "1.000L4", "L4.000"], ["10{{4}}5", "5.000M3", "M3.569"],
  ["10{{4}}346.88", "(1,4)|346.880", "(1,4)|346.880"], ["{10, 4, 7, 6}", "N5.6431", "N5.6431"], ["10{ω^2×7.2}10", "7.200P2", "P2.857"], ["2.858ε8", "2.858ε8", "ε8.456"], ["1234", "1,234", "1,234"], ["0", "0", "0"], ["-10{{1}}5", "-1.000K5", "-K5.000"], ["1/10{{1}}5", "1/1.000K5", "1/K5.000"]]) {
  check("psicubed " + v, psi.format(value(v)), want);
  check("psicubed, no mantissa " + v, real.format(value(v)), wantReal);
}

// The other formatters keep base MetaNum's letters, and read his with a mode
check("J5 without the notation is 10{6}5", value("J5.0").eq(M.TEN.arrow(6)(5)), true);
check("mode", M.parseNotation("K3", { mode: "psicubed" }).eq(read("K3")), true);
for (const bad of ["(1,,2)|3", "0|5", "0.5K3", "12K3", "|5", "K", "(1,2)|"]) check("not a number: " + bad, read(bad).isNaN(), true);

// Up the whole scale: every text is read back where it was, never goes down, and none stands for long before ε2
// (nesting: 1 has one letter and few decimals: 2.000M9 stands for all of 10{{9}}10^9 to 10{{10}}2.07, a fifth of a score)
for (const [name, f, stands, off] of [["psicubed", psi, 0.06, 0.02], ["psicubed, no mantissa", real, 0.12, 0.02], ["nesting: 1", M.createFormatter({ notation: "psicubed", nesting: 1 }), 0.16, 0.25],
  ["names", M.createFormatter({ layers: "names" }), 0.16, 0.02]]) {
  let wrong = [], down = [], long = [], last = -1, text = null, since = 0;
  for (let i = 0; i <= 2200; i++) {
    const x = i / 20 + 0.013, v = score.fromScore(Math.min(x, 109.9)), t = f.format(v);
    if (t !== text) { text = t; since = x; }
    if (x - since > stands && x < 90) long.push(t);
    const back = score.score(f.parse(t));
    if (!(Math.abs(back - Math.min(x, 109.9)) < 0.25)) wrong.push(x.toFixed(2) + " " + t + " is " + back);
    if (back < last - off) down.push(x.toFixed(2) + " " + t);
    last = back;
  }
  check(name + " reads back", wrong.slice(0, 3), "");
  check(name + " never goes down", down.slice(0, 3), "");
  check(name + " does not stand still", long.slice(0, 3), "");
}

// layers: "omega" has one letter from ω+1 to ω^ω, and "names" has names up to ω^2 (it changed between them at each level)
const omega = M.createFormatter({ layers: "omega" }), names = M.createFormatter({ layers: "names" });
for (let x = 60.7; x < 89.9; x += 0.013) {
  const t = omega.format(score.fromScore(x));
  if (x > 61.1 && !/^\d\.\d+ω\d$/.test(t)) { check("omega at " + x.toFixed(3), t, "αωβ"); break; }
  const n = names.format(score.fromScore(x));
  if (/ω/.test(n) !== x > 80) { check("names at " + x.toFixed(3), n, x > 80 ? "αωβ" : "a name"); break; }
}
check("7.594Ae346", [omega.format(value("7.594Ae346")), names.format(value("7.594Ae346"))].join(" "), "1.4002ω1 7.594Ae346");
check("6.161Bb19", [omega.format(value("6.161Bb19")), names.format(value("6.161Bb19"))].join(" "), "2.1004ω1 6.161Bb19");

// with braces chosen for the levels their ω is not a letter: 10{P^2×7.200}10 was no number
const bracedPsi = M.createFormatter({ notation: "psicubed", layers: "braces" });
check("psicubed with braces", bracedPsi.parse(bracedPsi.format(M("10{ω^2×7.2}10"))).eq(M("10{ω^2×7.2}10")), true);

// families from 20 up, where the steps down ran out: NaN
const deep = M.createFormatter({ notation: "psicubed" });
let below = M(0);
for (const a of [25, 38, 39, 40, 49, 50, 51, 100]) for (const b of [1, 3, 7]) for (const x of [2, 2.5, 3, 9, 9.5, 10]) {
  const v = deep.parse("(" + a + "," + b + ")|" + x);
  if (!v.gte(below)) { check("(" + a + "," + b + ")|" + x + " rises", v.format(), "more than " + below.format()); break; }
  below = v;
}
check("(a,1)|2.5", [30, 60, 100].map((a) => deep.parse("(" + a + ",1)|2.5").format()).join(" "), "{10, 2.500, 1, 31} {10, 2.500, 1, 61} {10, 2.500, 1, 101}");

for (const [a, b] of [["(39,0)|2", "(38,3)|2"], ["(100,0)|2.5", "(99,3)|4.47213595499958"], ["(100,1)|1.5", "(100,0)|3.1622776601683795"]]) {
  const v = deep.parse(a), w = deep.parse(b);
  check(a + " is " + b, !v.isNaN() && Math.abs(score.score(v) - score.score(w)) < 1e-6, true);
}

console.log("psicubed: " + passed + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
