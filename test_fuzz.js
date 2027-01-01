// Randomized stress test for MetaNum and MetaNum+.  See docs/fuzzing.md.
//
//   node test_fuzz.js                    seeded run: edge x edge, edge x random, random x random
//   node test_fuzz.js --seed=42 --n=5000 reproduce a run / make it bigger
//   node test_fuzz.js --mode=edge        only one pairing (edge | edge-random | random)
//   node test_fuzz.js --impl=core        only one implementation (core | plus | both, default both)
//   node test_fuzz.js --only=div         properties whose id contains "div"
//   node test_fuzz.js --scorer           check the band scorer instead (monotone, no jumps, inverse)
//   node test_fuzz.js --oracle           arrow values against ExpantaNum instead, --ms=20000 per run
//   node test_fuzz.js --examples=5       examples printed per failure signature (default 2)
//
// test_properties.js walks ordered families; this file pairs values from different families and
// checks that binary operations obey rules that hold for every pair. It is exploratory, not a gate:
// it prints failures grouped by signature (property, implementation, family of each operand) with a
// runnable repro, then exits 1 if anything failed. Every run prints its seed.
"use strict";
var path = require("path");
var ARGS = {};
process.argv.slice(2).forEach(function (a) {
  var m = a.match(/^--([a-z-]+)(?:=(.*))?$/);
  if (m) ARGS[m[1]] = m[2] === undefined ? true : m[2];
});
var Core = require(path.join(__dirname, "metanum.js"));
var Plus = require(path.join(__dirname, "metanum-plus.js"));
var SEED = ARGS.seed !== undefined ? Number(ARGS.seed) >>> 0 : (Date.now() % 4294967296) >>> 0;
var N = Number(ARGS.n || 1500);
var EXAMPLES = Number(ARGS.examples || 2);
var SLOW_MS = Number(ARGS["slow-ms"] || 25);
var IMPLS = ARGS.impl === "core" ? ["core"] : ARGS.impl === "plus" ? ["plus"] : ["core", "plus"];
// fuzz.known.json: [{ "match": "<regex on the signature>", "reason": "<why, issue/defect id>" }]. A matching
// signature prints as KNOWN and does not count as a failure. --known=none shows everything.
var KNOWN = ARGS.known === "none" ? [] : (function () {
  var f = path.join(__dirname, ARGS.known || "fuzz.known.json");
  return require("fs").existsSync(f) ? JSON.parse(require("fs").readFileSync(f, "utf8")) : [];
})();
function knownReason(sig) {
  for (var i = 0; i < KNOWN.length; i++) if (new RegExp(KNOWN[i].match).test(sig)) return KNOWN[i].reason;
  return null;
}

// ───────────────────────── seeded random ─────────────────────────
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
var rnd = mulberry32(SEED);
function uni(lo, hi) { return lo + (hi - lo) * rnd(); }
function logUni(lo, hi) { return Math.pow(10, uni(Math.log10(lo), Math.log10(hi))); }
function pick(xs) { return xs[Math.floor(rnd() * xs.length)]; }
function r4(x) { return Number(x.toPrecision(4)); }

// ───────────────────────── values ─────────────────────────
// A value is {desc, make}: make() builds a fresh core MetaNum, desc says how (family and parameters),
// so a failure names the families involved and a repro can rebuild the operand from its JSON.
var T10 = function () { return new Core(10); };
function V(desc, make) { return { desc: desc, make: make }; }

var BANDS = require(path.join(__dirname, "metanum-scorer.js")).createBandScorer();
var EDGE = [
  V("0", function () { return new Core(0); }),
  V("1", function () { return new Core(1); }),
  V("-1", function () { return new Core(-1); }),
  V("2", function () { return new Core(2); }),
  V("0.5", function () { return new Core(0.5); }),
  V("10", function () { return new Core(10); }),
  V("1e-320", function () { return new Core(1e-320); }),
  V("2^53-1", function () { return new Core(9007199254740991); }),
  V("2^53", function () { return new Core(9007199254740992); }),
  V("2^53+2", function () { return new Core(9007199254740994); }),
  V("1e308", function () { return new Core(1e308); }),
  V("MAX_VALUE", function () { return new Core(Number.MAX_VALUE); }),
  V("NaN", function () { return new Core(NaN); }),
  V("Infinity", function () { return new Core(Infinity); }),
  V("-Infinity", function () { return new Core(-Infinity); }),
  V("E_MAX_SAFE", function () { return Core.E_MAX_SAFE_INTEGER.clone(); }),
  V("EE_MAX_SAFE", function () { return Core.EE_MAX_SAFE_INTEGER.clone(); }),
  V("10^^MSI", function () { return Core.TETRATED_MAX_SAFE_INTEGER.clone(); }),
  V("10^^9e15", function () { return T10().tetr(9e15); }),       // MetaNum+ tier switch
  V("10^^9.1e15", function () { return T10().tetr(9.1e15); }),
  V("10^^2.5", function () { return T10().tetr(2.5); }),
  V("10{19}10", function () { return T10().arrow(19)(10); }),
  V("10{20}10", function () { return T10().arrow(20)(10); }),       // maxCols
  V("10{21}10", function () { return T10().arrow(21)(10); }),
  V("10{21}2.5", function () { return T10().arrow(21)(2.5); }),
  V("10{23}3", function () { return T10().arrow(23)(3); }),
  V("10{1e6}3", function () { return T10().arrow(1e6)(3); }),
  V("Graham", function () { return Core.GRAHAMS_NUMBER.clone(); }),
  V("expande(3)", function () { return T10().expande(3); }),
  V("aperiote(5)", function () { return T10().aperiote(5); }),
  V("epsilonate(3)", function () { return T10().epsilonate(3); }),
  V("epsilonate(100)", function () { return T10().epsilonate(100); }),
  V("rec(1e500)", function () { return T10().pow(500).rec(); }),
  V("rec(10^^20)", function () { return T10().tetr(20).rec(); }),
  V("rec(10{30}5)", function () { return T10().arrow(30)(5).rec(); }),
  V("-1e500", function () { return T10().pow(500).neg(); }),
  V("-(10^^5.5)", function () { return T10().tetr(5.5).neg(); })
];

var FAMILIES = [
  function () { var x = logUni(1e-300, 1e300); return V("plain(" + r4(x) + ")", function () { return new Core(x); }); },
  function () { var x = Math.floor(uni(2 ** 52, 2 ** 54)); return V("near2^53(" + x + ")", function () { return new Core(x); }); },
  function () { var e = logUni(300, 1e15); return V("E(" + r4(e) + ")", function () { return T10().pow(e); }); },
  function () { var e = logUni(1, 300); return V("EE(" + r4(e) + ")", function () { return T10().pow(T10().pow(e)); }); },
  function () { var h = logUni(0.1, 1e15); return V("tetr(" + r4(h) + ")", function () { return T10().tetr(h); }); },
  function () { var k = Math.floor(logUni(3, 1e6)), h = logUni(0.25, 1e3); return V("arrow(" + k + "," + r4(h) + ")", function () { return T10().arrow(k)(h); }); },
  function () { var k = pick([19, 20, 21, 22, 23, 30]), h = uni(0.25, 12); return V("arrowEdge(" + k + "," + r4(h) + ")", function () { return T10().arrow(k)(h); }); },
  function () { var y = uni(1, 50); return V("expande(" + r4(y) + ")", function () { return T10().expande(y); }); },
  function () { var y = uni(1, 50); return V("aperiote(" + r4(y) + ")", function () { return T10().aperiote(y); }); },
  function () { var y = uni(2, 1e3); return V("epsilonate(" + r4(y) + ")", function () { return T10().epsilonate(y); }); },
  // A random score is a random value: every size is equally likely, and nearly all heights are fractions
  scoreValue, scoreValue, scoreValue,
  function () { var a = randomArrow(); return V("arrowBase(" + a.join(",") + ")", function () { return arrowOf(Core, a); }); }
];
function scoreValue() {
  var s = r4(uni(0, BANDS.maxScore));
  return V("score(" + s + ")", function () { return BANDS.fromScore(s).toCore(); });
}
// [base, level, height]: bases in (1, 2), whole bases, bases with a fraction, and exactly 2
function randomArrow() {
  var b = pick([uni(1.05, 2), Math.floor(uni(2, 13)), uni(2, 12), 2]);
  return [r4(b), Math.floor(uni(2, 50)), rnd() < 0.3 ? Math.floor(uni(1, 7)) : r4(uni(0.2, 6))];
}
function arrowOf(Lib, a) { return new Lib(a[0]).arrow(a[1])(a[2]); }
function randomValue() {
  var v = pick(FAMILIES)();
  var u = rnd();
  if (u < 0.12) return V("rec(" + v.desc + ")", function () { return v.make().rec(); });
  if (u < 0.22) return V("-" + v.desc, function () { return v.make().neg(); });
  return v;
}
function familyOf(desc) { return desc.replace(/\([^()]*\)/g, "").replace(/\(.*\)/, "()") || desc; }

// ───────────────────────── helpers ─────────────────────────
function raw(x) { return x && x.array ? x : x.toJSON(); }
function bad(x) { return !x || typeof x.isNaN !== "function" || x.isNaN(); }
function pos(x) { return !bad(x) && x.isFinite() && x.gt(0); }
function lg(x) { var l = x.log10(); return l.isFinite() ? l.toNumber() : NaN; }
// Equal at representable precision: same value, or close log10, or same structure with only the
// bottom mantissa differing.  Representation-level absorption is equality, not an error.
function close(a, b, tol) {
  tol = tol || 1e-9;
  if (bad(a) || bad(b)) return bad(a) && bad(b);
  if (a.cmp(b) === 0) return true;
  // compare real signs: a sub-unit value may be spelled sign 2 (reciprocal) or sign 1 (plain < 1)
  if ((a.gt(0) ? 1 : a.lt(0) ? -1 : 0) !== (b.gt(0) ? 1 : b.lt(0) ? -1 : 0)) return false;
  if (!a.eq(0) && !b.eq(0)) {
    var la = lg(a.abs()), lb = lg(b.abs());
    if (isFinite(la) && isFinite(lb)) return Math.abs(la - lb) <= tol * Math.max(1, Math.abs(la), Math.abs(lb));
  }
  var ra = raw(a), rb = raw(b);
  if (ra.layer !== rb.layer || ra.array.length !== rb.array.length) return false;
  for (var i = 0; i < ra.array.length; i++) {
    if (ra.array[i].length !== rb.array[i].length) return false;
    for (var j = 0; j < ra.array[i].length; j++) {
      var u = ra.array[i][j], v = rb.array[i][j];
      if (i === 0 && j === 0) { if (Math.abs(u - v) > tol * Math.max(1, Math.abs(u), Math.abs(v))) return false; }
      else if (u !== v) return false;
    }
  }
  return true;
}
// "Ordinary" values: a finite log10 a double can hold, so arithmetic identities hold to ~1e-9.
// Same double, different verdict: both print the identical Number, yet eq() says they differ. That is a
// spelling bug (two stored forms of one value that cmp tells apart), not float noise.
function eqBug(x, y) {
  var nx = x.toNumber(), ny = y.toNumber(), ax = Math.abs(nx);
  // near 2^53 an E-form's toNumber() is lossy (2^53 reads back as 9007199254740982), so equal
  // Numbers there do not mean equal values
  if (ax > 1e15 && ax < 1e17 || ax > 1e-17 && ax < 1e-15) return false;
  return isFinite(nx) && nx !== 0 && nx === ny && !x.eq(y);
}
function ordinary(x) { return pos(x) && isFinite(lg(x)) && Math.abs(lg(x)) < 1e12; }
function show(x) {
  if (x === undefined) return "undefined";
  if (typeof x !== "object") return String(x);
  var s = JSON.stringify(raw(x));
  return s.length > 110 ? s.slice(0, 107) + "…" : s;
}

// ───────────────────────── recording ─────────────────────────
var SIGS = {};           // signature -> {count, examples}
var COUNTS = { checks: 0, fail: 0, slow: 0, diff: 0, known: 0 };
var ONLY = ARGS.only;
function record(kind, prop, impl, A, B, detail) {
  var sig = kind + " | " + prop + " | " + impl + " | " + familyOf(A.desc) + (B ? " × " + familyOf(B.desc) : "");
  var reason = knownReason(sig);
  if (reason) sig = "KNOWN | " + sig.slice(kind.length + 3) + " | " + reason;
  var s = SIGS[sig] || (SIGS[sig] = { kind: reason ? "KNOWN" : kind, count: 0, examples: [] });
  s.count++;
  if (s.examples.length < (reason ? 1 : EXAMPLES)) s.examples.push({ A: A, B: B, detail: detail, impl: impl });
  COUNTS[reason ? "known" : kind === "FAIL" ? "fail" : kind === "SLOW" ? "slow" : "diff"]++;
}
function timed(fn) {
  var t0 = process.hrtime.bigint();
  var out, err = null;
  try { out = fn(); } catch (e) { err = e; }
  return { out: out, err: err, ms: Number(process.hrtime.bigint() - t0) / 1e6 };
}
// check(prop, impl, A, B, fn): fn returns true, or a string describing the failure.
function check(prop, impl, A, B, fn) {
  if (ONLY && prop.indexOf(ONLY) < 0) return;
  COUNTS.checks++;
  var r = timed(fn);
  if (r.ms > SLOW_MS) record("SLOW", prop, impl, A, B, r.ms.toFixed(1) + " ms");
  if (r.err) record("FAIL", prop, impl, A, B, "threw " + (r.err && r.err.constructor ? r.err.constructor.name : "") + ": " + String(r.err && r.err.message).slice(0, 120));
  else if (r.out !== true) record("FAIL", prop, impl, A, B, String(r.out));
}

// ───────────────────────── properties ─────────────────────────
var lift = { core: function (c) { return c; }, plus: function (c) { return Plus.from(c); } };

function unary(impl, A) {
  var a = lift[impl](A.make());
  var snap = JSON.stringify(raw(a));
  check("json.roundtrip", impl, A, null, function () {
    var back = impl === "plus" ? Plus.fromJSON(JSON.stringify(a)) : Core.fromJSON(JSON.stringify(a));
    return bad(a) ? true : back.eq(a) || "read back " + show(back);
  });
  if (impl === "plus") check("string.roundtrip", impl, A, null, function () {
    if (bad(a)) return true;
    var back = Plus.fromString(a.toString());
    return back.eq(a) || "\"" + a.toString().slice(0, 60) + "\" read back as " + show(back);
  });
  check("rec.involution", impl, A, null, function () {
    if (bad(a) || a.eq(0) || !a.isFinite()) return true;
    var back = a.rec().rec();
    if (!close(back, a)) return "rec(rec(a)) = " + show(back);
    return !eqBug(back, a) || "same Number, but eq() is false: rec(rec(a)) is spelled " + show(back);
  });
  check("unary.no-nan", impl, A, null, function () {
    if (bad(a) || !a.isFinite() || !a.gt(0)) return true;
    var outs = { log10: a.log10(), sqrt: a.sqrt(), rec: a.rec(), abs: a.abs(), neg: a.neg() };
    for (var k in outs) if (bad(outs[k])) return k + " gave " + show(outs[k]);
    return true;
  });
  check("unary.immutable", impl, A, null, function () {
    return JSON.stringify(raw(a)) === snap || "a changed to " + show(a);
  });
}

function binary(impl, A, B) {
  var a = lift[impl](A.make()), b = lift[impl](B.make());
  var snapA = JSON.stringify(raw(a)), snapB = JSON.stringify(raw(b));
  if (bad(a) || bad(b)) return;
  check("cmp.antisymmetric", impl, A, B, function () {
    var ab = a.cmp(b), ba = b.cmp(a);
    if (ab !== -ba) return "cmp(a,b)=" + ab + " cmp(b,a)=" + ba;
    if (a.eq(b) !== (ab === 0) || a.lt(b) !== (ab < 0) || a.gt(b) !== (ab > 0)) return "eq/lt/gt disagree with cmp=" + ab;
    return true;
  });
  check("add.commutes", impl, A, B, function () {
    var x = a.add(b), y = b.add(a);
    return close(x, y, 1e-12) || "a+b=" + show(x) + " b+a=" + show(y);
  });
  check("mul.commutes", impl, A, B, function () {
    if ((a.eq(0) && !b.isFinite()) || (b.eq(0) && !a.isFinite())) return true;
    var x = a.mul(b), y = b.mul(a);
    return close(x, y, 1e-12) || "a*b=" + show(x) + " b*a=" + show(y);
  });
  check("add.bound", impl, A, B, function () {
    if (!pos(a) || !pos(b)) return true;
    var s = a.add(b);
    return (s.gte(a) && s.gte(b)) || "a+b=" + show(s) + " is below an operand";
  });
  check("sub.sign", impl, A, B, function () {
    if (!a.isFinite() || !b.isFinite()) return true;
    var d = a.sub(b), c = a.cmp(b);
    if (bad(d)) return "a-b=" + show(d);
    var sd = d.gt(0) ? 1 : d.lt(0) ? -1 : 0;
    // a - b = 0 for a != b only when they differ below float64 resolution (2^53 - 1 vs E-form 2^53)
    if (sd === 0 && close(a, b, 4e-16)) return true;
    return sd === c || "cmp(a,b)=" + c + " but a-b=" + show(d);
  });
  check("mul.bound", impl, A, B, function () {
    if (!pos(a) || !pos(b)) return true;
    var p = a.mul(b);
    if (a.gte(1) && b.gte(1)) return (p.gte(a) && p.gte(b)) || "a*b=" + show(p) + " is below an operand >= 1";
    if (a.lte(1) && b.lte(1)) return (p.lte(a) && p.lte(b)) || "a*b=" + show(p) + " is above an operand <= 1";
    return true;
  });
  check("div.undoes-mul", impl, A, B, function () {
    if (!ordinary(a) || !ordinary(b)) return true;
    var p = a.mul(b);
    if (!ordinary(p)) return true;
    var q = p.div(b);
    // the exponent of a*b carries |log10 p| * 2^-52 absolute error, and the quotient keeps it
    var slack = 4 * 2.2e-16 * (Math.abs(lg(p)) + Math.abs(lg(b)));
    return Math.abs(lg(q) - lg(a)) <= 1e-9 * Math.max(1, Math.abs(lg(a))) + slack || "(a*b)/b=" + show(q);
  });
  check("div.is-mul-rec", impl, A, B, function () {
    if (!pos(a) || !pos(b)) return true;
    var x = a.div(b), y = a.mul(b.rec());
    if (!close(x, y)) return "a/b=" + show(x) + " a*(1/b)=" + show(y);
    return !eqBug(x, y) || "same Number, but eq() is false: a/b=" + show(x) + " a*(1/b)=" + show(y);
  });
  check("pow.log", impl, A, B, function () {
    if (!ordinary(a) || !a.gt(1) || !ordinary(b) || lg(b) > 6) return true;
    var p = a.pow(b), want = b.toNumber() * lg(a);
    if (!isFinite(want) || Math.abs(want) > 1e12) return true;
    var got = lg(p);
    return Math.abs(got - want) <= 1e-9 * Math.max(1, Math.abs(want)) || "log10(a^b)=" + got + " want " + want;
  });
  check("binary.no-nan", impl, A, B, function () {
    if (!a.isFinite() || !b.isFinite()) return true;
    var outs = { add: a.add(b), sub: a.sub(b), mul: a.mul(b) };
    if (!b.eq(0)) outs.div = a.div(b);
    if (pos(a)) outs.pow = a.pow(b.abs());
    for (var k in outs) if (bad(outs[k]) || outs[k] === undefined) return k + " gave " + show(outs[k]);
    return true;
  });
  check("binary.immutable", impl, A, B, function () {
    return (JSON.stringify(raw(a)) === snapA && JSON.stringify(raw(b)) === snapB) || "an operand changed";
  });
}

// MetaNum+ and core should agree. A difference is reported as DIFF (not FAIL): MetaNum+ fixes some core
// bugs on purpose, so one of the two is wrong and the hunter decides which.
function differential(A, B) {
  var ca = A.make(), cb = B.make();
  if (bad(ca) || bad(cb)) return;
  var pa = Plus.from(ca), pb = Plus.from(cb);
  [["add", function (x, y) { return x.add(y); }], ["sub", function (x, y) { return x.sub(y); }],
   ["mul", function (x, y) { return x.mul(y); }], ["div", function (x, y) { return x.div(y); }],
   ["pow", function (x, y) { return pos(x) ? x.pow(y) : null; }], ["cmp", function (x, y) { return x.cmp(y); }]].forEach(function (op) {
    if (ONLY && ("diff." + op[0]).indexOf(ONLY) < 0) return;
    COUNTS.checks++;
    var c, p;
    try { c = op[1](ca, cb); } catch (e) { c = "threw " + e.message; }
    try { p = op[1](pa, pb); } catch (e) { p = "threw " + e.message; }
    if (c === null || p === null) return;
    var same = typeof c === "number" || typeof p === "number" ? c === p
      : typeof c === "string" || typeof p === "string" ? c === p
      : close(Core.fromJSON(JSON.stringify(p)), c, 1e-9);
    if (!same) record("DIFF", "diff." + op[0], "core vs plus", A, B, "core " + show(c) + " | plus " + show(p));
  });
}

// ───────────────────────── order along one parameter ─────────────────────────
// A higher score or a larger height never gives a smaller value. Unlike the pair rules above, this knows
// which value should be larger from how it was made, not from cmp() alone.
function order() {
  for (var i = 0; i < N; i++) {
    var s = uni(0, BANDS.maxScore), s2 = Math.min(BANDS.maxScore, s + logUni(1e-6, 5));
    ordered("order.score", "score(" + r4(s) + ")", BANDS.fromScore(s).toCore(), "score(" + r4(s2) + ")", BANDS.fromScore(s2).toCore());
    var a = randomArrow(), b = [a[0], a[1], r4(a[2] + logUni(1e-3, 3))];
    if (b[2] > a[2]) ordered("order.height", "arrowBase(" + a.join(",") + ")", arrowOf(Core, a), "arrowBase(" + b.join(",") + ")", arrowOf(Core, b));
  }
}
function ordered(prop, d1, lo, d2, hi) {
  check(prop, "core", V(d1, function () { return lo; }), V(d2, function () { return hi; }), function () { return lo.lte(hi) || "the larger input gives the smaller value"; });
}

// ───────────────────────── format() text ─────────────────────────
// Reads letter text E to Z by the README's rule αΓβ = Γ(β + log α), and compares arrow coordinates.
function readLetters(text) {
  var m = /^([E-Z]*)([\d,]+(?:\.\d+)?)(?:([E-Z])([\d,]+))?$/.exec(text);
  if (!m) return null;
  var num = function (t) { return Number(t.replace(/,/g, "")); }, level = function (c) { return c.charCodeAt(0) - 68; };
  var x = m[3] ? T10().arrow(level(m[3]))(num(m[4]) + Math.log10(num(m[2]))) : new Core(num(m[2]));
  return m[1].split("").reverse().reduce(function (v, c) { return T10().arrow(level(c))(v); }, x);
}
function display() {
  for (var i = 0; i < N; i++) {
    var s = uni(4, 43), A = scoreAt(s), x = A.make(), text = x.format(), back = readLetters(text);
    if (back === null) continue;                        // Aa and above
    check("format.reads-back", "core", A, null, function () {
      var d = Math.abs(BANDS.score(Plus.from(back)) - s);
      return d < 0.02 || text + " reads as score " + BANDS.score(Plus.from(back)).toFixed(3) + ", not " + s.toFixed(3);
    });
  }
}
function scoreAt(s) { return V("score(" + r4(s) + ")", function () { return BANDS.fromScore(s).toCore(); }); }

// ───────────────────────── toString() text, read back ─────────────────────────
// Two numbers that are really different must not share one text or change places when saved as text. Core
// toString() rounds the last digits on purpose, so values that differ by less than TEXT_TOL are skipped;
// MetaNum+ text is exact and gets no allowance. Values with a layer are their own properties ("…-layer"),
// so that a known failure there cannot hide a new one in the rows below.
var TEXT_TOL = 1e-5;
var TEXT_OPS = ["aperiote", "expande", "multiexpande", "aperioexpande", "megote", "gigote", "iterate", "itermult", "iteraperiate", "expoiter", "trioterate", "epsilonate"];
function arrowV(b, k, h) { return V("arrowText(" + [b, k, h].join(",") + ")", function () { return new Core(b).arrow(k)(h); }); }
function textPair() {
  var b = pick([10, 10, 3, r4(uni(2, 12))]), k = Math.floor(logUni(2, 1e6)), h = rnd() < 0.5 ? Math.floor(uni(2, 13)) : r4(uni(2, 13));
  switch (Math.floor(uni(0, 5))) {
    case 0: return [arrowV(b, k, h), arrowV(b, k, r4(h + logUni(1e-2, 2)))];
    case 1: return [arrowV(b, k, Math.floor(h)), arrowV(b, k, Math.floor(h) + pick([-0.5, 0.5, 1]))];
    case 2: return [arrowV(b, k, h), arrowV(pick([3, 10, 12]), k, h)];
    case 3:
      var s = uni(0, BANDS.maxScore);
      return [scoreAt(s), scoreAt(Math.min(BANDS.maxScore, s + logUni(1e-3, 2)))];
    default:
      var op = pick(TEXT_OPS), y = Math.floor(uni(2, 12)), of = function (z) { return V(op + "Text(" + b + "," + z + ")", function () { return new Core(b)[op](z); }); };
      return [of(y), of(y + pick([0.5, 1, 2]))];
  }
}
function text() {
  for (var i = 0; i < N; i++) {
    var p = textPair();
    IMPLS.forEach(function (impl) {
      var a = lift[impl](p[0].make()), b = lift[impl](p[1].make());
      if (bad(a) || bad(b)) return;
      var exact = impl === "plus", suffix = raw(a).layer || raw(b).layer ? "-layer" : "";
      var ta = a.toString(), tb = b.toString(), Lib = exact ? Plus : Core, ra = Lib.fromString(ta), rb = Lib.fromString(tb), c = a.cmp(b);
      [[a, ta, ra, p[0]], [b, tb, rb, p[1]]].forEach(function (u) {
        check("text.reads-back" + (raw(u[0]).layer ? "-layer" : ""), impl, u[3], null, function () {
          return (exact ? u[2].eq(u[0]) : close(u[2], u[0], TEXT_TOL)) || "\"" + u[1].slice(0, 60) + "\" read back as " + show(u[2]);
        });
      });
      if (c === 0 || (!exact && close(a, b, TEXT_TOL))) return;
      check("text.distinct" + suffix, impl, p[0], p[1], function () { return ta !== tb || "both are \"" + ta.slice(0, 60) + "\""; });
      check("text.order" + suffix, impl, p[0], p[1], function () {
        var d = ra.cmp(rb);
        return d === c || "cmp(a,b)=" + c + ", but " + d + " after saving as text: \"" + ta.slice(0, 40) + "\", \"" + tb.slice(0, 40) + "\"";
      });
    });
  }
}

// ───────────────────────── ExpantaNum ─────────────────────────
// The order of two arrow values, by a library with its own arrow code. ExpantaNum keeps more rows than
// MetaNum, so a tie here is not an error. It is slow (15 to 60 ms a pair), hence the time limit.
function oracle() {
  var X = require(path.join(__dirname, "tools/letter-notation/vendor/ExpantaNum.js")); X = X.ExpantaNum || X;
  var until = Date.now() + Number(ARGS.ms || 20000), ties = 0;
  while (Date.now() < until) {
    var a = randomArrow(), b = a.slice();
    if (rnd() < 0.6) b[2] = r4(b[2] + uni(0.05, 1.2)); else b[1] += Math.floor(uni(1, 4));
    var want;
    try { want = arrowOf(X, a).cmp(arrowOf(X, b)); } catch (e) { continue; }
    if (!want) continue;
    var got = arrowOf(Core, a).cmp(arrowOf(Core, b));
    if (got === 0) ties++;
    check("oracle.order", "core vs ExpantaNum", V("arrowBase(" + a.join(",") + ")", function () { return arrowOf(Core, a); }), V("arrowBase(" + b.join(",") + ")", function () { return arrowOf(Core, b); }),
      function () { return got === 0 || got === want || "cmp " + got + ", ExpantaNum " + want; });
  }
  console.log("ORACLE | pairs=" + COUNTS.checks + " ties=" + ties);
}

// ───────────────────────── scorer mode ─────────────────────────
function scorerMode() {
  var def = require(path.join(__dirname, "metanum-scorer.js")).createBandScorer();
  var MAX_JUMP = Number(ARGS["max-jump"] || 1);       // the ladders have 200 to 400 steps over up to 90 points
  // Dense ladders: a jump is a score step larger than MAX_JUMP between neighbouring ladder points;
  // a flat run is a stretch where the value rises and the score does not.
  var ladders = {
    "plain 10^x, x 0..10": { n: 400, make: function (t) { return new Core(Math.pow(10, 10 * t)); } },
    "E 10^10^x, x 1..15": { n: 400, make: function (t) { return T10().pow(Math.pow(10, 1 + 14 * t)); } },
    "tetr 10^^h, h 2..100": { n: 400, make: function (t) { return T10().tetr(2 + 98 * t); } },
    "pent 10^^^h, h 2..10": { n: 400, make: function (t) { return T10().arrow(3)(2 + 8 * t); } },
    "levels 10{k}10, k 3..30": { n: 400, make: function (t) { return T10().arrow(3 + 27 * t)(10); } },
    "ordinal 10{w+1}y, y 2..30": { n: 200, make: function (t) { return T10().expande(2 + 28 * t); } },
    "ordinal epsilonate(y), y 2..100": { n: 200, make: function (t) { return T10().epsilonate(2 + 98 * t); } }
  };
  Object.keys(ladders).forEach(function (name) {
    var L = ladders[name], prevV = null, prevS = null, maxJump = 0, at = "", decreases = 0, flat = 0, steps = 0;
    for (var i = 0; i <= L.n; i++) {
      var v, s;
      try { v = L.make(i / L.n); s = def.score(v); } catch (e) { record("FAIL", "scorer.throws", "scorer", V(name, null), null, e.message); continue; }
      if (prevV !== null && v.gt(prevV)) {
        steps++;
        var ds = s - prevS;
        if (ds < 0) { decreases++; record("FAIL", "scorer.monotone", "scorer", V(name, null), null, "at t=" + (i / L.n).toFixed(4) + ": score " + prevS.toFixed(4) + " -> " + s.toFixed(4)); }
        if (ds === 0) flat++;
        if (ds > maxJump) { maxJump = ds; at = (i / L.n).toFixed(4); }
      }
      prevV = v; prevS = s;
    }
    COUNTS.checks += steps;
    if (maxJump > MAX_JUMP) record("FAIL", "scorer.jump", "scorer", V(name, null), null, "max step " + maxJump.toFixed(3) + " at t=" + at + " (limit " + MAX_JUMP + ")");
    if (flat > steps * 0.05) record("FAIL", "scorer.flat", "scorer", V(name, null), null, flat + " of " + steps + " steps gain no score");
    console.log("LADDER | " + name + " | steps=" + steps + " decreases=" + decreases + " flat=" + flat + " maxJump=" + maxJump.toFixed(4));
  });
  // Random values sorted by cmp must get non-decreasing scores.
  var vals = [];
  for (var i = 0; i < N; i++) { var R = pick(FAMILIES)(); try { var x = R.make(); if (pos(x)) vals.push({ R: R, x: x }); } catch (e) {} }
  vals.sort(function (p, q) { return p.x.cmp(q.x); });
  for (var j = 1; j < vals.length; j++) {
    COUNTS.checks++;
    var s0 = def.score(vals[j - 1].x), s1 = def.score(vals[j].x);
    if (s1 < s0 - 1e-12 && vals[j].x.gt(vals[j - 1].x)) record("FAIL", "scorer.monotone.random", "scorer", vals[j - 1].R, vals[j].R, "score " + s0.toFixed(4) + " > " + s1.toFixed(4));
  }
  // Inverse: score(fromScore(s)) = s.
  for (var k = 0; k <= 400; k++) {
    var sv = def.minScore + (def.maxScore - def.minScore) * k / 400, back;
    COUNTS.checks++;
    try { back = def.score(def.fromScore(sv)); } catch (e) { back = NaN; }
    if (!(Math.abs(back - sv) <= 1e-6)) record("FAIL", "scorer.inverse", "scorer", V("s in segment " + segmentOf(def, sv), null), null, "score(fromScore(" + sv.toFixed(3) + ")) = " + back);
  }
}
function segmentOf(def, s) {
  for (var i = 0; i < def.bands.length; i++) if (s <= 10 * (i + 1)) return def.bands[i].label;
  return "end";
}

// ───────────────────────── run ─────────────────────────
console.log("FUZZ | seed=" + SEED + " n=" + N + " impl=" + IMPLS.join("+") + (ARGS.scorer ? " mode=scorer" : ARGS.oracle ? " mode=oracle" : " mode=" + (ARGS.mode || "all")) + " | node " + process.version);
if (ARGS.scorer) scorerMode();
else if (ARGS.oracle) oracle();
else {
  if (!ARGS.mode || ARGS.mode === "order") order();
  if (!ARGS.mode || ARGS.mode === "format") display();
  if (!ARGS.mode || ARGS.mode === "text") text();
  var mode = ARGS.mode || "all";
  var pairs = [];
  if (mode === "all" || mode === "edge") EDGE.forEach(function (A) { EDGE.forEach(function (B) { pairs.push([A, B]); }); });
  if (mode === "all" || mode === "edge-random") for (var i = 0; i < N; i++) { pairs.push([pick(EDGE), randomValue()]); pairs.push([randomValue(), pick(EDGE)]); }
  if (mode === "all" || mode === "random") for (var j = 0; j < N; j++) pairs.push([randomValue(), randomValue()]);
  var seen = {};
  pairs.forEach(function (pr) {
    IMPLS.forEach(function (impl) {
      [pr[0], pr[1]].forEach(function (U) { if (!seen[impl + U.desc]) { seen[impl + U.desc] = 1; unary(impl, U); } });
      binary(impl, pr[0], pr[1]);
    });
    if (IMPLS.length === 2) differential(pr[0], pr[1]);
  });
}

// ───────────────────────── report ─────────────────────────
function repro(ex) {
  function build(U) {
    var c; try { c = U.make(); } catch (e) { return "/* " + U.desc + ": " + e.message + " */"; }
    return (ex.impl === "plus" || ex.impl === "core vs plus" ? "P.from(" : "(") + "C.fromJSON(" + JSON.stringify(JSON.stringify(c)) + "))";
  }
  if (!ex.A.make) return "";
  return "node -e 'const C=require(\"./metanum.js\"),P=require(\"./metanum-plus.js\");const a=" + build(ex.A) +
    (ex.B && ex.B.make ? ",b=" + build(ex.B) : "") + ";console.log(a" + (ex.B ? ",b" : "") + ")'";
}
var ORDER = { FAIL: 0, SLOW: 1, DIFF: 2, KNOWN: 3 };
var keys = Object.keys(SIGS).sort(function (p, q) { return (ORDER[SIGS[p].kind] - ORDER[SIGS[q].kind]) || SIGS[q].count - SIGS[p].count; });
keys.forEach(function (sig) {
  var s = SIGS[sig];
  console.log(sig + " | x" + s.count);
  s.examples.forEach(function (ex) {
    console.log("    a = " + ex.A.desc + (ex.B ? "   b = " + ex.B.desc : "") + "\n      " + ex.detail);
    var r = repro(ex);
    if (r && r.length < 1200) console.log("      " + r);
  });
});
console.log("SUMMARY | seed=" + SEED + " checks=" + COUNTS.checks + " fail=" + COUNTS.fail + " diff=" + COUNTS.diff + " slow=" + COUNTS.slow + " known=" + COUNTS.known +
  " signatures=" + keys.length);
process.exit(COUNTS.fail > 0 ? 1 : 0);
