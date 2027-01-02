"use strict";
// MetaNum+ game-facing paths (break_eternity text, tetrate / slog / iteratedlog / afford
// fast paths, statics) and the break_eternity.js compatibility layer (metanum-compat.js).
// Part 1 runs before the compat layer is loaded, part 2 after: loading it changes
// conventions for the whole class.
//
// Reference values for part 2 come from break_eternity.js 2.2.2 (npm) and are checked
// with a tolerance, so CI does not need break_eternity installed.
const MetaNum = require("./metanum-plus.js");

let passed = 0, failed = 0;
function check(label, got, want) {
  const ok = Object.is(got, want) || (typeof want === "function" ? want(got) : false);
  if (ok) passed++;
  else { failed++; console.log("FAIL | " + label + " | got " + String(got) + (typeof want === "function" ? "" : " want " + String(want))); }
}
function near(want, rel) { rel = rel || 1e-9; return (g) => typeof g === "number" && Math.abs(g - want) <= rel * Math.max(1, Math.abs(want)); }
function noThrow(f) { try { return f(); } catch (e) { return "threw " + e.message; } }

// ── Part 1: MetaNum+ without compat ──────────────────────────────────────
console.log("=== MetaNum+ game paths ===");

// break_eternity's text reads back as the value it names
const T = (s) => MetaNum.fromString(s);
check("'1.5e500' == 10^500.176", T("1.5e500").log10().toNumber(), near(500 + Math.log10(1.5), 1e-15));
check("'ee1000' == 10^10^1000", T("ee1000").eq(MetaNum(10).pow(MetaNum(10).pow(1000))), true);
check("'(e^7)1234' == 7 E's", T("(e^7)1234").eq(T("eeeeeee1234")), true);
check("'(e^7)1234' is not 0", T("(e^7)1234").gt(T("eeeeee1e10")), true);
check("'eee-371.7' == 1 / eee371.7", T("eee-371.7").eq(T("eee371.7").rec()), true);
check("'(e^7)-5' == 1 / (e^7)5", T("(e^7)-5").eq(T("(e^7)5").rec()), true);
check("'-(e^3)5' is negative", T("-(e^3)5").eq(T("eee5").neg()), true);
check("'e-5' == 1e-5", T("e-5").toNumber(), near(1e-5, 1e-15)); // Math.pow's last bit varies by Node version
check("'1e-500' < 1e-499", T("1e-500").lt(T("1e-499")) && T("1e-500").gt(0), true);
check("'Infinity'", T("Infinity").isInfinite(), true);
check("'-Infinity'", T("-Infinity").lt(0) && T("-Infinity").isInfinite(), true);
check("'NaN'", T("NaN").isNaN(), true);
check("'1e308' is a double", T("1e308").toNumber(), 1e308);
check("new MetaNum('e1000') == fromString", new MetaNum("e1000").eq(T("1e1000")), true);
check("JSON text still reads", T(JSON.stringify(MetaNum(10).tetrate(100).toJSON())).eq(MetaNum(10).tetrate(100)), true);
check("add coerces strings", MetaNum(1).add("1e500").eq(T("1e500")), true);

// toString of normal values reads back exactly
for (const v of [MetaNum("1.5e500"), MetaNum("ee1000"), MetaNum(10).tetrate(7.25), MetaNum("1e-500"), MetaNum(0.5)]) {
  check("round trip " + v, MetaNum.fromString(v.toString()).eq(v), true);
}

// tetrate / slog / layeradd with base 10 and a Tier-0 payload
check("10^^3 == ee10", MetaNum(10).tetrate(3).eq(T("ee10")), true);
check("tetrate(10, 3, 1000) == eee1000", MetaNum(10).tetrate(3, 1000).eq(T("eee1000")), true);
check("iteratedexp(10, 1, 499.7) == 10^499.7", MetaNum.iteratedexp(10, 1, 499.7).log10().toNumber(), near(499.7, 1e-15));
check("slog(ee20) == 3 + log10(log10(20))", MetaNum("ee20").slog().toNumber(), near(3 + Math.log10(Math.log10(20)), 1e-12));
check("slog(1e10) == 2", MetaNum(1e10).slog().toNumber(), 2);
check("slog(0.5) == -0.5", noThrow(() => MetaNum(0.5).slog().toNumber()), -0.5);
check("slog(tetrate(7.25)) == 7.25", MetaNum(10).tetrate(7.25).slog().toNumber(), near(7.25, 1e-12));
check("layeradd10(1e10, 2) == eee10", MetaNum(1e10).layeradd10(2).eq(T("eee10")), true);
check("layeradd10(ee20, -1) == 1e20", MetaNum("ee20").layeradd10(-1).eq(1e20), true);

// iteratedlog: one argument is the count, two are (base, times)
check("ee20.iteratedlog(2) == 20", MetaNum("ee20").iteratedlog(2).toNumber(), near(20, 1e-12));
check("1024.iteratedlog(2, 1) == 10", MetaNum(1024).iteratedlog(2, 1).toNumber(), near(10, 1e-12));
check("MetaNum.iteratedlog(1e50, 10, 1) == 50", MetaNum.iteratedlog("1e50", 10, 1).toNumber(), near(50, 1e-12));
check("(10^^300).iteratedlog(290) == 10^^10", MetaNum(10).tetrate(300).iteratedlog(290).eq(MetaNum(10).tetrate(10)), true);

// Series: MetaNum's 4th argument is the start index
check("sumGeometricSeries(5, 1, 2) == 31", MetaNum.sumGeometricSeries(5, 1, 2).toNumber(), 31);
function largestAffordable(res, p0, r, own, n) {
  const first = MetaNum(p0).mul(MetaNum(r).pow(own));
  const cost = (k) => MetaNum.sumGeometricSeries(k, first, r);
  return cost(n).lte(res) && cost(n + 1).gt(res);
}
for (const c of [["1e80", 1e10, 1.5, 120], ["e1e6", 100, 1.15, 0], [1e10, 100, 1.15, 0], ["1e300", 10, 1.01, 1e6]]) {
  const n = MetaNum.affordGeometricSeries(c[0], c[1], c[2], c[3]).toNumber();
  check("affordGeometricSeries" + JSON.stringify(c) + " = " + n + " is exact", Number.isInteger(n) && largestAffordable(c[0], c[1], c[2], c[3], n), true);
}
check("affordGeometricSeries(50, 100, 1.15, 0) == 0", MetaNum.affordGeometricSeries(50, 100, 1.15, 0).toNumber(), 0);

// Statics give the same values as the instance methods
const big = MetaNum("1e500"), mid = MetaNum(12345.678);
check("MetaNum.add == x.add", MetaNum.add(big, mid).eq(big.add(mid)), true);
check("MetaNum.pow(10, x) == x.pow10()", MetaNum.pow(10, mid).eq(MetaNum(10).pow(mid)), true);
check("MetaNum.div == x.div", MetaNum.div(big, mid).eq(big.div(mid)), true);
check("MetaNum.cmp", MetaNum.cmp(big, mid), 1);

// ── Part 2: break_eternity compatibility ─────────────────────────────────
console.log("=== metanum-compat.js ===");
const Decimal = require("./metanum-compat.js");
check("compat returns the MetaNum+ class", Decimal === MetaNum, true);
check("installed flag", Decimal.breakEternityCompat, true);
check("loading twice is harmless", require("./metanum-compat.js") === Decimal, true);

// Text
const D = (x) => new Decimal(x);
check("toString 1.5e500", D("1.5e500").toString(), (s) => /^1\.5(0*\d*)?e500$/.test(s));
check("toString ee1000", D("ee1000").toString(), "ee1000");
check("toString 1234.5", D(1234.5).toString(), "1234.5");
check("toString 1e20", D(1e20).toString(), "1e20");
check("toString 1e-500", D("1e-500").toString(), "1e-500");
check("toString eee-371.7", D("eee-371.7").toString(), "eee-371.7");
check("toString 10^^7 is (e^k)x", Decimal.tetrate(10, 7).toString(), (s) => /^\(e\^\d+\)\d/.test(s) || /^e{5,}/.test(s));
check("toJSON == toString", D("1.5e500").toJSON(), D("1.5e500").toString());
check("toMetaNumString keeps exact text", D("1.5e500").toMetaNumString(), MetaNum.prototype.toMetaNumString.call(D("1.5e500")));
for (const s of ["1.5e500", "ee1000", "eee-371.7", "1e-500", "(e^7)1234", "-ee20"]) {
  check("text round trip " + s, D(D(s).toString()).eq(D(s)), true);
}
const big2 = Decimal.tetrate(10, 3).pow(2), tiny = D(10).pow(-400);
check("JSON.stringify / parse round trip", D(JSON.parse(JSON.stringify({ v: big2 })).v).eq(big2), true);
check("tiny round trip", D(tiny.toString()).eq(tiny), true);
check("toFixed", D(1234.5678).toFixed(2), "1234.57");
check("toFixed big", D("1.23456e500").toFixed(2), "1.23e500");
check("toExponential", D("1.23456e500").toExponential(3), "1.235e500");
check("toPrecision", D(1234.5678).toPrecision(6), "1234.57");

// Fields and names
check("layer / mag", D("1.5e500").layer === 1 && Math.abs(D("1.5e500").mag - 500.1760912590557) < 1e-12, true);
check("mantissa / exponent", Math.abs(D("1.5e500").mantissa - 1.5) < 1e-12 && D("1.5e500").exponent === 500, true);
check("aliases", D(10).multiply(3).subtract(5).dividedBy(5).toNumber(), 5);
check("compare / equals", D(3).compare(2) === 1 && D(3).equals(3), true);
check("dZero / dOne / dInf", Decimal.dZero.eq(0) && Decimal.dOne.eq(1) && Decimal.dInf.isInfinite(), true);
check("fromComponents", Decimal.fromComponents(1, 2, 3).eq(D("ee3")), true);
check("foreign object reads as 0", D(5).mul({}).eq(0), true);
check("foreign {sign, layer, mag}", D(1).mul({ sign: 1, layer: 1, mag: 500 }).eq(D("1e500")), true);

// Fractional heights: break_eternity 2.x's critical-section interpolation
check("tetrate(10, 2.5)", Decimal.tetrate(10, 2.5).log10().toNumber(), near(Math.log10(8.320004641000848) + 299, 1e-9));
check("tetrate(10, 1.5)", Decimal.tetrate(10, 1.5).toNumber(), near(299.9201235685456, 1e-9));
check("tetrate(10, 0.5)", Decimal.tetrate(10, 0.5).toNumber(), near(2.477005606344964, 1e-9));
check("tetrate(2, 3.5)", Decimal.tetrate(2, 3.5).toNumber(), near(105.52196273006295, 1e-9));
check("tetrate default height 2", Decimal.tetrate(10).toNumber(), 1e10);
check("slog(1000)", D(1000).slog().toNumber(), near(1.5878523863253342, 1e-9));
check("slog(ee20)", D("ee20").slog().toNumber(), near(3.154815313043178, 1e-9));
check("slog(100, 2)", D(100).slog(2).toNumber(), near(3.491056864377164, 1e-9));
check("slog inverts tetrate", D(10).tetrate(3.7).slog().toNumber(), near(3.7, 1e-9));
check("layeradd10(5, -0.3)", D(5).layeradd10(-0.3).toNumber(), near(2.4284406862778622, 1e-9));
check("iteratedlog(ee20, 10, 1.5)", D("ee20").iteratedlog(10, 1.5).toNumber(), near(3274.6916561552807, 1e-9));
check("iteratedlog one argument is the base", D(1024).iteratedlog(2).toNumber(), near(10, 1e-12));

// linearTetration: MetaNum's rule, as in older break_eternity builds
Decimal.linearTetration = true;
check("linear tetrate(10, 2.5) == 10^10^10^0.5", Decimal.tetrate(10, 2.5).log10().log10().toNumber(), near(Math.sqrt(10), 1e-12));
check("linear slog(1000) == 1 + log10(3)", D(1000).slog().toNumber(), near(1 + Math.log10(3), 1e-12));
check("linear argument overrides", Decimal.tetrate(10, 2.5, 1, false).toNumber() > 0 && D(1000).slog(10, 100, false).toNumber(), near(1.5878523863253342, 1e-9));
Decimal.linearTetration = false;

// Series: break_eternity's 4th argument is the number owned
check("sumGeometricSeries(10, 100, 1.15, 5)", Decimal.sumGeometricSeries(10, 100, 1.15, 5).toNumber(), near(4083.8029611082184, 1e-12));
check("sumArithmeticSeries(10, 100, 7, 5)", Decimal.sumArithmeticSeries(10, 100, 7, 5).toNumber(), 1665);
check("affordGeometricSeries(1e80, 1e10, 1.5, 120)", Decimal.affordGeometricSeries("1e80", 1e10, 1.5, 120).toNumber(), 275);

check("no field of a number is null", Object.values(new Decimal(5)).concat(Object.values(new Decimal("ee50"))).includes(null), false);
check("for (k in number) visits its fields only", [5, "1e500", "10^^^5"].map(function (v) { var n = 0; for (var k in new Decimal(v)) n++; return n; }).join(), "5,5,5");
check("the name of the class", new Decimal(5).constructor.name, "Decimal");
check("Number.MAX_VALUE comes back", new Decimal("1.7976931348623157e+308").toNumber(), Number.MAX_VALUE);
check("-Number.MAX_VALUE comes back", new Decimal(-Number.MAX_VALUE).toNumber(), -Number.MAX_VALUE);
check("above it", new Decimal("1.8e308").toNumber(), Infinity);
check("NaN in max and min", [new Decimal(1).max(NaN), new Decimal(1).min(NaN), new Decimal(1).clampMin(NaN), new Decimal(NaN).max(1)].join(" "), "1 1 1 NaN");
check("NaN in the static max and min", [Decimal.max(5, NaN), Decimal.min(5, NaN), Decimal.clampMax(5, NaN), Decimal.max(NaN, 5), Decimal.max(3, 7), Decimal.min(3, 7)].join(" "), "5 5 5 NaN 7 3");
check("tetr with a payload below 1 is layeradd", new Decimal(10).tetr(0.5, 0.5).eq(new Decimal(0.5).layeradd(0.5, 10)), true);
check("tetr rises through a payload of 1", new Decimal(10).tetr(0.5, 0.999).lt(new Decimal(10).tetr(0.5, 1)) && new Decimal(10).tetr(0.5, 1).lt(new Decimal(10).tetr(0.5, 1.001)), true);
console.log(passed + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
