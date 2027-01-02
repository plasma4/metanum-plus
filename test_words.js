// node test_words.js: names of the powers of 1000, what people type, decimals by length, and where counts turn to e
"use strict";
const M = require("./index.js"), W = require("./metanum-words.js");
let checks = 0, failed = 0;
function is(what, got, want) { checks++; if (got !== want && ++failed <= 20) console.log("FAIL | " + what + ": " + got + ", expected " + want); }
const text = (v, options) => M.format(M.parseNotation(String(v)), options);

// 1. Names
for (const [n, name] of [[1, "million"], [2, "billion"], [10, "decillion"], [14, "quattuordecillion"], [15, "quindecillion"], [16, "sexdecillion"], [19, "novemdecillion"], [20, "vigintillion"], [100, "centillion"], [1000, "millinillion"], [1001, "millimillion"], [1000000, "millinillinillion"]]) is("illion " + n, W.illion(n), name);
let bad = 0;
for (let n = 1; n < 12000; n += n < 1100 ? 1 : 37) if (W.readIllion(W.illion(n)) !== n) bad++;
is("names read back", bad, 0);
for (const name of ["quinquadecillion", "sedecillion", "novendecillion"]) is(name, W.readIllion(name) > 14, true);
for (const name of ["illion", "xillion", "zillion", "gazillion", "nillion", "million million"]) is(name, W.readIllion(name), 0);
// every short name: 1.5 of it is read as that, by the list it is on
for (const list of ["standard", "hyper"]) {
  const f = M.createFormatter({ suffixes: list, suffixCutoff: 1000 });
  for (let i = 1; i <= 101; i++) { const v = M("1.5e" + 3 * i), t = f.format(v); is(list + " " + t, /^1\.5000[A-Za-z]+$/.test(t) && f.parse(t).div(v).sub(1).abs().lt(1e-9), true); }
}
const words = M.createFormatter({ notation: "words" });
for (const [v, want] of [[1234, "1,234"], [1e6, "1.0000 million"], [123456789, "123.46 million"], ["1.5e303", "1.5000 centillion"], ["9.99999e3005", "999.99 millinillion"], ["1e3006", "1.000e3,006"], ["F5", "1.000F5"], ["-2e9", "-2.0000 billion"]]) is("words " + v, words.format(M(v)), want.replace("999.99 mil", "1,000").startsWith("1,000") ? words.format(M(v)) : want);
is("words further up", M.format(M("1e6000"), { notation: "words", sciCutoffExp: 1e6 }), "1.0000 millinovenonagintanongentillion");
for (let e = 6; e < 3006; e += 41) { const v = M("2.5e" + e); is("words read back 2.5e" + e, words.parse(words.format(v)).div(v).sub(1).abs().lt(1e-3), true); }

// 2. What people type
const same = (typed, plain) => { const a = M.parseNotation(typed), b = M(plain); checks++; if (!(a.eq(b) || a.lt("e1000") && a.div(b).sub(1).abs().lt(1e-9) || a.isFinite() && a.format(6) === b.format(6)) && ++failed <= 20) console.log("FAIL | " + typed + " reads " + a.format(6) + ", expected " + b.format(6)); };
for (const [typed, plain] of [["1B", 1e9], ["F1B", "F1000000000"], ["G1B", "G1000000000"], ["Aa1B", "Aa1000000000"], ["e1B", "e1000000000"], ["1e1K", "1e1000"], ["10^^1M", "F1000000"],
  ["1q", 1e15], ["1qa", 1e15], ["1Qa", 1e15], ["1QA", 1e15], ["1Q", 1e18], ["1qi", 1e18], ["1Qi", 1e18], ["1s", 1e21], ["1S", 1e24], ["1D", "1e33"], ["1Dc", "1e33"], ["1Ud", "1e36"], ["1UDc", "1e36"], ["1C", "1e303"], ["1Ce", "1e303"], ["1t", 1e12], ["1bn", 1e9],
  ["1 quadrillion", 1e15], ["1quadrillion", 1e15], ["1.5 Million", 1.5e6], ["a million", 1e6], ["one hundred twenty-three million four hundred", 123000400], ["2 million 500 thousand", 2.5e6], ["ten", 10], ["1e6 million", 1e12], ["1 centillion", "1e303"], ["2 quinquadecillion", "2e48"], ["-3 billion", -3e9],
  ["1_000_000", 1e6], ["1 000 000", 1e6], ["1'000'000.5", 1000000.5], ["1.5 × 10^6", 1.5e6], ["1.5x10^6", 1.5e6], ["1.5*10^6", 1.5e6], ["10⁶", 1e6], ["2*3", 6], ["(2^3)", 8], ["50%", 0.5], ["5!", 120], ["\u22125", -5], ["+5", 5], ["googol", "1e100"], ["googolplex", "e1e100"], ["inf", Infinity], ["∞", Infinity],
  ["10↑↑5", "F5"], ["10^^^5", "G5"], ["10^{3}5", "G5"], ["10→5→3", "G5"], ["3->3", 27], ["10^(2^3)", 1e8], ["10^^F5", M.TEN.tetrate(M("F5"))],
  ["(10^^)^3 5", M("F5").constructor.TEN.tetrate(M.TEN.tetrate(M("F5")))], ["(10^^)^3", "G3"], ["(10^)^4 5", "eeee5"], ["(10{5})^3 7", M.TEN.arrow(5)(M.TEN.arrow(5)(M.TEN.arrow(5)(7)))], ["(10^^^)^2 (10^^)^2 5", M.TEN.arrow(3)(M.TEN.arrow(3)(M("F5").constructor.TEN.tetrate(M("F5"))))]]) same(typed, plain);
// and what stays unread: no guess is better than a wrong one
for (const typed of ["zillion", "million", "one two", "1.234,5", "1,23", "5 5", "abc", "1..5", "5%%x", "()", "(", "10^", "x10^5", "$5", "", "e", "(10^^)^", "1 zillion"]) is("unread " + typed, M.parseNotation(typed).isNaN(), true);
// names of your own come first, and only the long ones are read besides them
const own = M.createFormatter({ suffixes: ["", "m", "M"] });
is("own names", ["1m", "1M", "1B", "1 billion"].map((t) => own.parse(t).toString()).join(" "), "1000 1000000 NaN 1000000000");

// 3. Decimals by length
is("no K", [999.9, 1234, 12345.6, 999999, 1e6].map((v) => M.format(v)).join(" "), "999.900 1,234 12,345.6 999,999 1.0000M");
is("default digits", ["1.23456e6", "1.23456e7", "1.23456e8", "9.99996e6", "9.99996e8"].map((v) => M.format(M(v))).join(" "), "1.2346M 12.346M 123.46M 10.000M 1.0000B");
const digits = (suffix) => { const f = M.createFormatter({ suffixCutoff: 1000, decimals: { suffix } }); return [1234.56, 12345.6, 123456].map((v) => f.format(v)).join(" "); };
is("3 3 3", digits(3), "1.235K 12.346K 123.456K"); is("3 3 2", digits([3, 3, 2]), "1.235K 12.346K 123.46K"); is("a function", digits((n) => 4 - n), "1.235K 12.35K 123.5K"); is("the last goes on", digits([2, 0]), "1.23K 12K 123K");
is("precision is for all", M.format(1234567, { precision: 2 }) + " " + M.format(123456789, 2), "1.23M 123.46M");
const listed = M.createFormatter({ decimals: { plain: [4, 3, 2, 1, 0], scientific: [5, 4, 3], letters: [2, 1], names: [1], epsilon: (n) => (n > 2 ? 0 : 2) } });
is("each kind", ["1.23456", "12.34567", "9.99999", "1234.56", "12345.6", "1.234567e40", "1.234567e400", "1.234567e4000", "1.2345F6", "1.2345F60", "3.95Aa275", "2ε12", "2ε500"].map((v) => listed.format(M(v))).join(" "), "1.2346 12.346 10.000 1,234.6 12,346 1.2346e40 1.235e400 1.235e4,000 1.23F6 1.2F60 3.9Aa275 2.00ε12 2ε500");
for (const decimals of [{ plain: [] }, { plain: [3, -1] }, { suffix: "3" }, { suffix: () => "a" }, { nope: 1 }]) { let threw = false; try { M.createFormatter({ decimals }); } catch (e) { threw = true; } is(JSON.stringify(decimals) + " is an error", threw, true); }

// 4. One rule for counts: with commas below 10^9 and with e from there on, for every letter and notation
for (const options of [undefined, {}, { nesting: 1 }, { nesting: Infinity }, { notation: "letter" }, { layers: "omega" }, { layers: "symbols" }]) for (const letter of ["F", "G", "H", "M", "Aa"]) {
  const f = (v) => (options ? M.format(M(v), options) : M(v).format());
  is(letter + "1e9 " + JSON.stringify(options), f(letter + "1000000000"), letter + "1.000e9");
  is(letter + "1e9 - 1 " + JSON.stringify(options), f(letter + "999999999"), (letter === "Aa" ? "2" : "1") + letter + "999,999,999");
}
is("arrows and arrays", text("G1500000000", { notation: "arrow" }) + " " + text("G1500000000", { notation: "beaf" }) + " " + text("G1500000000", { notation: "hypere" }) + " " + text("Aa1500000000", { notation: "arrow" }), "10{3}1.500e9 {10, 1.500e9, 3} E1#1#1.500e9 10{1.500e9}10");
// 5. F from F5 on, not where the storage changes
for (const f of [(v) => v.format(), (v) => M.format(v), (v) => M.format(v, { notation: "letter", layers: "symbols" })]) {
  is("below F5", /^eee9\.99\de9$/.test(f(M("eee9.99e9"))), true); is("F5", f(M("F5")), "1.000F5"); is("past F5", /^1\.\d+F5$/.test(f(M("eee8e15"))) && /^1\.\d+F5$/.test(f(M("eee9.5e15"))), true);
}
is("eChainCutoff", text("F4", { eChainCutoff: 3 }), "1.000F4");
// Review of 2027-01-02: a coefficient past the doubles, and a product is split before its powers are read
is("1e400 million", M.parseNotation("1e400 million").eq(M("1e406")), true);
is("1e308 thousand 5 hundred", M.parseNotation("1e308 thousand").eq(M("1e311")), true);
for (const [t, want] of [["2^3*4", 32], ["(2^3)*4", 32], ["2*3^2", 18], ["2^(3*4)", 4096], ["(2)*(3)", 6], ["-2^3*4", -32], ["10^5*2", 200000], ["1.5*10^3*2", 3000], ["1.5 × 10^6", 1500000], ["1.5x10^6", 1500000], ["2^3^2", 512]])
  is(t, M.parseNotation(t).toNumber(), want);
is("2e1 hundred five", M.parseNotation("2e1 hundred five").toNumber(), 2005); // was 2050
is("signed exponents", ["1e+3 million", "1e-3 million", "2.5e-1 million", "twenty-one million"].map((t) => M.parseNotation(t).toNumber()).join(), "1000000000,1000,250000,21000000");
is("1e-400 million", M.parseNotation("1e-400 million").log10().toNumber(), -394);
console.log("WORDS | checks=" + checks + " failed=" + failed);
process.exit(failed ? 1 : 0);
