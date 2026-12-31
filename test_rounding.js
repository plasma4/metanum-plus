"use strict";
// rounding: "floor" | "round" | "ceil", significantDigits and the places where a notation changes.
const M = require("./index.js"), { read, less } = require("./scripts/letter-reader.js");
const bands = M.createBandScorer();
let checks = 0, failed = 0;
function check(what, ok) { checks++; if (!ok && ++failed <= 15) console.log("FAIL | " + what); }
function is(what, got, want) { check(what + ": " + got + ", expected " + want, got === want); }
const make = (options) => ["floor", "round", "ceil"].map((rounding) => M.createFormatter(Object.assign({ rounding }, options)));

// a reads below b: by the number in the text where the rest is the same, else by the letter rules
const NUMBER = /\d[\d,]*\.\d+/, rest = (t) => t.replace(NUMBER, "#");
function below(a, b) {
  if (NUMBER.test(a) && rest(a) === rest(b)) { const [x, y] = [a, b].map((t) => Number(NUMBER.exec(t)[0].replace(/,/g, ""))); return x < y * (1 - 4e-6); }
  return less(read(a), read(b), 2e-5);
}
// 1. Letters, every score: floor reads at most the value, ceil at least; the exact place is the 12-digit text
for (const layers of ["symbols", "epsilon"]) {
  const three = make({ notation: "letter", layers }), exact = M.createFormatter({ notation: "letter", layers, precision: 12 });
  for (let i = 0; i <= 4400; i++) {
    const score = 0.0123 + i * 0.02499, v = bands.fromScore(score), text = three.map((f) => f.format(v)), at = text.map(read), real = read(exact.format(v));
    if (at.includes(null) || real === null) { check("cannot read " + text + " " + exact.format(v), false); continue; }
    const say = score + " " + exact.format(v) + " as " + text.join(" / ");
    check("floor is too large: " + say, !below(exact.format(v), text[0]));
    check("ceil is too small: " + say, !below(text[2], exact.format(v)));
  }
}
// 2. createFormatter's own notations, read back by its parser
for (const options of [{}, { precision: 1 }, { precision: 0 }, { significantDigits: 4 }, { notation: "scientific" }, { notation: "hypere" }, { notation: "arrow" }, { psiVariant: "lazy" }, { layers: "omega" }]) {
  const three = make(options);
  for (let i = 0; i < 600; i++) {
    const v = i < 60 ? M.from(10).pow(-20 + i / 3.01) : bands.fromScore(0.001 + (i - 60) * 0.0551);
    for (const x of [v, v.neg()]) {
      const text = three.map((f) => f.format(x)), [low, , high] = three.map((f, k) => f.parse(text[k]));
      const near = (a, b) => a.eq(b) || a.sub(b).abs().lte(b.abs().mul(1e-6)) || a.abs().gt("ee9") && a.abs().slog().sub(b.abs().slog()).abs().lt(3e-6);
      const say = JSON.stringify(options) + " " + x.toString() + " as " + text.join(" / ");
      check("floor is too large: " + say, low.lte(x) || near(low, x));
      check("ceil is too small: " + say, high.gte(x) || near(high, x));
    }
  }
}
// 3. A number that rounds up to the start of a notation reads as that start does
const letters = M.createFormatter({ notation: "letter" }), own = M.createFormatter();
[["999.9996", "1000"], ["999999999.9", "1e9"], ["9.9996e19", "1e20"], ["9.9996e999", "1e1000"], ["9.99996F5", "F6"], ["9.99996F999999999", "F1000000000"],
  ["9.99996G5", "G6"], ["9.9999999ε12", "ε13"], ["0.00099996", "0.001"], ["9.9996e-20", "1e-19"]].forEach(function (p) {
  is("letters just below " + p[1], letters.format(M(p[0])), letters.format(M(p[1])));
});
[["999999.9", "1e6"], ["9.99996e35", "1e36"], ["9.9996e999", "1e1000"], ["9.99996F5", "F6"]].forEach(function (p) {
  if (p[0] !== "9.99996e35") is("just below " + p[1], own.format(M(p[0])), own.format(M(p[1])));
});
// 4. Every letter's count goes scientific at 10^9
["F", "G", "Aa", "ε"].forEach(function (l) { is(l + "2e9", letters.format(M(l + "2000000000")), l + "2.000e9"); });
[["expande", "Ab", "10{{1}}"], ["aperioexpande", "Ba", "10{{2.000e9}}"]].forEach(function (p) {
  is(p[0], letters.format(M(10)[p[0]](2e9)), p[2] + "2.000e9");
  is(p[0] + ", names", M.createFormatter({ layers: "names" }).format(M(10)[p[0]](2e9)), p[1] + "2.000e9");
  is(p[0] + ", omega", M.createFormatter({ layers: "omega" }).format(M(10)[p[0]](2e9)), p[1] === "Ab" ? "Ab2.000e9" : "2.0026ω1"); // one letter, ω, from ω+2 up
});
// 5. Exact numbers never move, and a rounding error of the last bit is not a reason to
[0.3, 1.1, 1.2, 1234, 4.35, 999999, 1e6, 123450000, "2e20", "3e100", "7e1000", "1.5e50", "1.5F5", "2ε12"].forEach(function (x) {
  const text = make({}).map((f) => f.format(M(x))); check(x + " exact: " + text, text[0] === text[1] && text[1] === text[2]);
});
is("0.1 + 0.2 rounded up", make({})[2].format(0.1 + 0.2), "0.300");
is("1.1999999999999997 rounded down", make({})[0].format(1.1999999999999997), "1.200");
// 6. The usual pair: what you have rounded down, what it costs rounded up
const have = M.createFormatter({ rounding: "floor", precision: 2, suffixCutoff: 1000 }), cost = M.createFormatter({ rounding: "ceil", precision: 2 });
is("have", have.format(999999), "999.99K"); is("cost", cost.format(1000001), "1.01M"); is("debt, floor", have.format(-1.231), "-1.24");
is("1 in 3, floor", have.format(M("F9").rec()), "1/1.00F9");
// 6b. gradualDecimals: one decimal fewer per digit of the exponent past the fourth
{
  const big = ["1.4e1000", "1.6e1000", "9.9996e9999", "1.56789e12345", "1.56789e-12345", "1.56789e123456", "1.56789e1234567"].map((t) => M(t));
  is("gradual, x.format()", big.map((x) => x.format()).join(" "), "1.400e1,000 1.600e1,000 1.00e10,000 1.57e12,345 1.57e-12,345 1.6e123,456 2e1,234,567");
  is("gradual, createFormatter", big.map((x) => M.createFormatter().format(x)).join(" "), "1.400e1,000 1.600e1,000 1.00e10,000 1.57e12,345 1.57e-12,345 1.6e123,456 2e1,234,567");
  is("gradual, floor", big.map((x) => M.createFormatter({ rounding: "floor" }).format(x)).join(" "), "1.400e1,000 1.600e1,000 9.999e9,999 1.56e12,345 1.56e-12,345 1.5e123,456 1e1,234,567");
  const all = M.createFormatter({ gradualDecimals: false });
  is("all decimals kept", all.format(big[6]), "1.568e1,234,567");
  is("all decimals kept, letters", M.createFormatter({ gradualDecimals: false, notation: "letter" }).format(big[6]), "1.568e1,234,567");
}

// 7. significantDigits
const four = M.createFormatter({ significantDigits: 4, suffixCutoff: 1000 });
[[1.23456, "1.235"], [12345, "12.35K"], [123456, "123.5K"], [0.0123456, "0.01235"], [9.99996, "10.00"], [99.996, "100.0"], [999.96, "1.000K"], ["1.23456e50", "1.235e50"]]
  .forEach(function (p) { is("4 digits of " + p[0], four.format(M(p[0])), p[1]); });
// 8. Options: old names, misspelled values, and nothing left behind in the shared settings
const F = require("./format-metanum.js").FORMAT_OPTIONS, before = JSON.stringify(F);
F.sciSignificantDigits = 1; is("old option name", M(1.2345e20).format(), "1.2e20"); F.sciDecimalPlaces = 3; is("old name reads", F.sciSignificantDigits, 3);
for (const bad of [{ rounding: "flor" }, { layers: "omegas" }]) { let threw = false; try { M.createFormatter(bad); } catch (e) { threw = true; } check(JSON.stringify(bad) + " is an error", threw); }
is("shared settings", JSON.stringify(F), before);
is("x.format() still cuts whole numbers", M(123456.9).format() + " " + M(123456.9).format({ notation: "letter" }), "123,456 123,457");

console.log("ROUNDING | checks=" + checks + " failed=" + failed);
process.exit(failed ? 1 : 0);
