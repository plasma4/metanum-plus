"use strict";
// Four complete setups for MetaNum.createFormatter(). Run: node examples/formatter.js
// Each row is a value and the text it gives; the script stops if a text is not what is written here.
const MetaNum = require("../index.js");

function show(title, formatter, rows) {
  console.log("\n" + title);
  for (const [value, text] of rows) {
    const got = formatter.format(MetaNum(value));
    console.log("  " + String(value).padEnd(16) + got);
    if (got !== text) throw new Error(title + ": " + value + " gives " + got + ", not " + text);
  }
}

// ── 1. An incremental game ──────────────────────────────────────────────────
// Few decimals, never showing more than the player has, costs rounded up, and F6.09 instead of 1.23F6
// while e keeps its mantissa.
const game = {
  precision: 2,                            // decimals everywhere, unless `decimals` says otherwise
  decimals: { plain: 1 },                  // 12.3, not 12.30
  suffixes: ["", "K", "M", "B", "T"],      // then scientific
  mantissa: "scientific",                  // a mantissa only in front of e; F and beyond use F6.09
  gradualDecimals: { after: 3 },           // 1.50e999, 1.5e1,000, 2e10,000
};
const have = MetaNum.createFormatter({ ...game, rounding: "floor" });
const cost = MetaNum.createFormatter({ ...game, rounding: "ceil" });

show("1. Game: what you have (floor)", have, [
  [12.39, "12.3"],
  [1239, "1.23K"],
  [999999, "999.99K"],                     // not 1.00M before it is a million
  ["1.239e15", "1.23e15"],
  ["1.239e999", "1.23e999"],
  ["1.239e1000", "1.2e1,000"],
  ["1.239e10000", "1e10,000"],
  ["ee1234.5", "ee1,234.5"],
  ["1.2345F6", "F6.09"],
  ["5F1234567", "F1,234,567"],
  ["2.5G7", "G7.39"],
]);
show("1. Game: what it costs (ceil)", cost, [
  [1231, "1.24K"],
  [1000001, "1.01M"],
  ["1.231e15", "1.24e15"],
  ["1.2345F6", "F6.10"],
]);

// ── 2. Every region tuned on its own ────────────────────────────────────────
// The kinds of number: plain, suffix, scientific (e), letters (F to Z), names (Aa and later), epsilon (ε).
const tuned = MetaNum.createFormatter({
  suffixCutoff: 1e6,                       // 999,999 in full, then suffixes
  decimals: { plain: 0, suffix: 1, scientific: 4, letters: 3, names: 2, epsilon: 5 },
  mantissa: { scientific: true, letters: false, names: false, epsilon: true },
  gradualDecimals: {
    after: 4,                              // all decimals up to e9,999
    step: 2,                               // then one fewer per two more digits
    min: 1,                                // but never fewer than one
    letters: true,                         // the same for F12,345.50 and the letters after it (the default)
  },
  layers: "epsilon",                       // 3.98107ε1 instead of !2.000Aa4 and the other symbols
});
show("2. Tuned by region", tuned, [
  [12.6, "13"],
  [123456, "123,456"],
  [1234567, "1.2M"],
  ["1.23456e50", "1.2346e50"],
  ["1.23456e9999", "1.2346e9,999"],
  ["1.23456e12345", "1.235e12,345"],
  ["1.23456e1234567", "1.23e1,234,567"],
  ["1.23456e-50", "1.2346e-50"],
  ["1.2345F6", "F6.091"],
  ["3.1623F12345", "F12,345.50"],
  ["2.5J7", "J7.398"],
  ["3.95Aa275", "Aa275.42"],               // the mantissas of Aa are base 5, so this says more
  ["2.024Ab6", "Ab6.31"],
  ["2ε500", "2.00000ε500"],
]);

// ── 3. Up to MetaNum's limit without invented letters ───────────────────────
// Ordinal arrows from ω up, or BEAF. One number rises steadily instead of names that keep changing.
const big = { precision: 3, mantissa: false };
show("3. Ordinal arrows", MetaNum.createFormatter({ ...big, layers: "ordinal" }), [
  ["1.5e50", "e50.176"],
  ["1.5e-50", "e-49.824"],
  ["1.5e12345", "e12,345.18"],
  ["1.2345F6", "F6.091"],
  ["3.95Aa275", "10{ω}275.423"],
  ["2.024Ab6", "10{ω+1}6.306"],
  ["2.619Bf8", "10{ω×2+5}8.418"],
  ["!1.769K7", "10{ω^6×6.309}10"],
  ["3ε12", "ε12.477"],
]);
show("3. BEAF with braces", MetaNum.createFormatter({ notation: "beaf", beafStyle: "braces", decimals: { names: 2 } }), [
  ["1.2345F6", "10{2}6.091"],
  ["2.5G12345", "10{3}12,345.40"],
  ["2.024Ab6", "10{{1}}6.31"],
  ["2.619Bf8", "10{{{5}}}8.42"],
]);

// ── 4. Rules of your own ────────────────────────────────────────────────────
const custom = MetaNum.createFormatter({
  notation: "scientific",
  useCommas: false,
  // the letter is "e", "F" … "Z", "Aa" …, or "ε": a mantissa for e and F only
  mantissa: (letter) => letter === "e" || letter === "F",
  // the exponent's number of digits, and the usual decimals: 3, then 1, then none
  gradualDecimals: (digits, decimals) => (digits <= 3 ? decimals : digits <= 6 ? 1 : 0),
});
show("4. Functions", custom, [
  [1234567, "1.235e6"],
  ["1.23456e999", "1.235e999"],
  ["1.23456e123456", "1.2e123456"],
  ["1.23456e1234567", "1e1234567"],
  ["1.2345F6", "1.235F6"],
  ["2.5G12345", "G12345.4"],
]);

// ── Reading a text back, and saving ─────────────────────────────────────────
// parseNotation() reads everything above, to the digits shown. To save a value use toString() or JSON.
const value = MetaNum("1.2345F6");
console.log("\nF6.091 reads as " + MetaNum.parseNotation("F6.091").format() + "; exact: " + MetaNum(value.toString()).eq(value));
