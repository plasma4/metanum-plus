// Property tests for MetaNum.  See docs/property-tests.md.
//
//   node test_properties.js                 run everything, summary per group
//   node test_properties.js --verbose       also print every PASS line
//   node test_properties.js --only=mono     run groups whose id contains "mono"
//   node test_properties.js --list-known    print the known-failure table
//   node test_properties.js --lib=<dir>     test another build (dir with metanum.js)
//
// Output follows test_mixed.js: one "PASS | …" / "FAIL | …" / "ERROR | …" line per assertion and a
// GATE line at the end.  A failing assertion listed in test_properties.known.json prints "XFAIL | …"
// and does not fail the gate; a listed assertion that passes prints "XPASS | …" and DOES fail the gate,
// so the list cannot go stale.
"use strict";
var path = require("path");
var fs = require("fs");
var ARGS = {};
process.argv.slice(2).forEach(function (a) {
  var m = a.match(/^--([a-z-]+)(?:=(.*))?$/);
  if (m) ARGS[m[1]] = m[2] === undefined ? true : m[2];
});
var LIB = path.resolve(ARGS.lib || __dirname);
// --impl=plus tests the MetaNum+ class (metanum-plus.js) instead of the core class.
var IMPL = ARGS.impl === "plus" ? "plus" : "core";
var MetaNum = require(path.join(LIB, IMPL === "plus" ? "metanum-plus.js" : "metanum.js"));
global.MetaNum = MetaNum;
var KNOWN_FILE = ARGS.known || path.join(__dirname, IMPL === "plus" ? "test_properties.plus.known.json" : "test_properties.known.json");
var KNOWN = fs.existsSync(KNOWN_FILE) ? JSON.parse(fs.readFileSync(KNOWN_FILE, "utf8")) : {};
var MSI = Number.MAX_SAFE_INTEGER;

// ───────────────────────── reporting ─────────────────────────
var COUNTS = { pass: 0, fail: 0, error: 0, xfail: 0, xpass: 0 };
var GROUPS = {};
var SEEN_KNOWN = {};
var currentGroup = "";
function group(id, title, body) {
  if (ARGS.only && id.indexOf(ARGS.only) === -1) return;
  currentGroup = id;
  GROUPS[id] = { title: title, pass: 0, fail: 0, error: 0, xfail: 0, xpass: 0 };
  body();
}
// id must be stable: it is the key in test_properties.known.json
var FAILED_IDS = [];
// Groups whose known failures are listed per family ("<group> <family> *") instead of per assertion:
// the family entry covers every failing member, and goes stale only when the whole family passes.
var COARSE = { "roundtrip.string": 1 };
function knownKey(full) {
  if (Object.prototype.hasOwnProperty.call(KNOWN, full)) return full;
  if (COARSE[currentGroup]) {
    var fam = full.split(" @")[0] + " *";
    if (Object.prototype.hasOwnProperty.call(KNOWN, fam)) return fam;
  }
  return null;
}
function report(id, ok, detail, threw) {
  var full = currentGroup + " " + id;
  if (!ok || threw) FAILED_IDS.push(COARSE[currentGroup] ? full.split(" @")[0] + " *" : full);
  var key = knownKey(full);
  var coarse = key !== null && key !== full;
  var known = key !== null && !(coarse && ok && !threw); // a passing member of a known family is a plain pass
  if (key !== null && (!ok || threw || !coarse)) SEEN_KNOWN[key] = true;
  var kind = threw ? (known ? "xfail" : "error") : ok ? (known ? "xpass" : "pass") : known ? "xfail" : "fail";
  COUNTS[kind]++;
  GROUPS[currentGroup][kind]++;
  if (kind === "pass" && !ARGS.verbose) return;
  if (kind === "xfail" && !ARGS.verbose) return;
  console.log(kind.toUpperCase() + " | " + full + (detail ? " | " + detail : "") + (known ? " | known: " + KNOWN[key] : ""));
}
function attempt(id, fn) {
  var r;
  try { r = fn(); } catch (e) { report(id, false, String(e && e.message).slice(0, 120), true); return; }
  report(id, r === true, r === true ? "" : String(r));
}

// ───────────────────────── helpers ─────────────────────────
var M = function (x) { return new MetaNum(x); };
var TEN = function () { return new MetaNum(10); };
// The stored form as {sign, array, layer}. Core values are that already; MetaNum+ values store a
// compact tier and expose the same shape through toJSON().
function raw(x) { return x.array ? x : x.toJSON(); }
function show(x) {
  if (!(x instanceof MetaNum)) return String(x);
  x = raw(x);
  var s = JSON.stringify(x.array) + (x.layer ? " L" + x.layer : "") + (x.sign < 0 ? " neg" : "");
  return s.length > 90 ? s.slice(0, 87) + "…" : s;
}
function isBad(x) {
  if (!(x instanceof MetaNum) || x.isNaN()) return true;
  if (!x.isFinite()) return false; // Infinity is a legitimate "past the ceiling" result
  return /null|NaN/.test(JSON.stringify(raw(x).array));
}
// Equality at representable precision.  Same stored value; or two plain doubles within `tol`; or the same
// structure (sign, layer, every count) with only the bottom mantissa array[0][0] differing within `tol`.
function close(a, b, tol) {
  tol = tol || 1e-9;
  if (isBad(a) || isBad(b)) return false;
  if (a.cmp(b) === 0) return true;
  var na = a.toNumber(), nb = b.toNumber();
  if (isFinite(na) && isFinite(nb)) return Math.abs(na - nb) <= tol * Math.max(1, Math.abs(na), Math.abs(nb));
  a = raw(a); b = raw(b);
  if (a.sign !== b.sign || a.layer !== b.layer || a.array.length !== b.array.length) return false;
  for (var i = 0; i < a.array.length; i++) {
    if (a.array[i].length !== b.array[i].length) return false;
    for (var j = 0; j < a.array[i].length; j++) {
      var u = a.array[i][j], v = b.array[i][j];
      if (i === 0 && j === 0) { if (Math.abs(u - v) > tol * Math.max(1, Math.abs(u), Math.abs(v))) return false; }
      else if (u !== v) return false;
    }
  }
  return true;
}
function grid(lo, hi, step) {
  var out = [];
  for (var i = 0; lo + i * step <= hi + 1e-12; i++) out.push(+(lo + i * step).toFixed(10));
  return out;
}
function uniqSorted(xs) {
  return xs.slice().sort(function (a, b) { return a - b; }).filter(function (v, i, a) { return i === 0 || v !== a[i - 1]; });
}

// ───────────────────────── value families ─────────────────────────
// A family is a list of { label, make } in strictly increasing mathematical order.
function fam(labels, make) {
  return labels.map(function (l) { return { label: String(l), make: function () { return make(l); } }; });
}
var HEIGHTS = uniqSorted(grid(0.25, 6, 0.125).concat([6.5, 7, 9, 9.5, 10, 10.5, 11, 15.5, 20, 100, 1e5, 1e10, 1e15, MSI, 1e16, 1e17, 1e20, 1e54, 1e300]));
var ARGS_Y = uniqSorted(grid(1, 6, 0.25).concat([9, 9.5, 10, 10.5, 11, 15, 15.5, 20, 100, 1e6, 1e15, 1e16, 1e20]));
var ARROW_LEVELS = [3, 4, 5, 10, 18, 19, 20, 21, 22, 23, 24, 25, 29, 30, 31, 32, 38, 39, 40, 41, 50, 100, 1000, 1e6];
var FAMILIES = {
  plain: fam([0.5, 1, 2, 5, 9.99, 10, 10.5, 99, 1000, 1e9, 9999999999, 1e10, 10000000001, 1e15, MSI - 1, MSI, 9007199254740992, 9007199254740994, 1e16, 1e17, 1e100, 1e308], M),
  exp: fam(["1e400", "1e1000000", "e1e10", "e1e15", "e1e16", "e1e100", "ee1000", "eee5", "eee10", "eee15", "eee16", "eee1e10", "eeee10"], M),
  tetr: fam(HEIGHTS, function (h) { return TEN().tetr(h); }),
};
ARROW_LEVELS.forEach(function (k) {
  FAMILIES["arrow" + k] = fam(uniqSorted(grid(0.25, 5, 0.125).concat([9.5, 10, 10.5, 25.5, 100, 1e6, 1e16, 1e20])), function (h) { return TEN().arrow(k)(h); });
});
[2, 2.5, 3, 10].forEach(function (h) {
  FAMILIES["arrowsAt" + h] = fam(uniqSorted(grid(1, 45, 1).concat([50, 100, 1000, 1e6, 1e15, 1e16, 1e20])), function (k) { return TEN().arrow(k)(h); });
});
[3, 10, 100].forEach(function (y) {
  FAMILIES["fracArrows(" + y + ")"] = fam(uniqSorted(grid(1, 8, 0.25).concat(grid(18, 23, 0.25))), function (k) { return TEN().arrow(k)(y); });
});

var OPS = [
  ["aperiote", "ω", "i_aper"], ["expande", "ω+1", "i_expa"], ["multiexpande", "ω+2", "i_muea"], ["powerexpande", "ω+3", "i_poea"],
  ["aperioexpande", "ω·2", "i_apea"], ["explode", "ω·2+1", "i_expl"], ["multiexplode", "ω·2+2", "i_muel"], ["aperioexplode", "ω·3", "i_apel"],
  ["detonate", "ω·3+1", "i_deto"], ["aperiodetonate", "ω·4", "i_apdt"], ["aperionate", "ω²", "i_apeo"], ["megote", "ω²+1", "i_mego"],
  ["multimegote", "ω²+2", "i_mume"], ["aperimegote", "ω²+ω", "i_apmg"], ["megoexpande", "ω²+ω+1", "i_mgea"], ["aperimegoexpande", "ω²+ω·2", "i_apme"],
  ["megoaperionate", "ω²·2", "i_mgao"], ["gigote", "ω²·2+1", "i_gigo"], ["aperigigote", "ω²·2+ω", "i_apgg"], ["gigoaperionate", "ω²·3", "i_ggap"],
  ["aperiatote", "ω³", "i_apat"], ["powiainate", "ω³+1", "i_pwan"], ["expandainate", "ω³+ω", "i_epan"], ["megodainate", "ω³+ω²", "i_mgan"],
  ["powiairate", "ω³·2", "i_pwar"], ["aperioguate", "ω⁴", "i_apgu"], ["iterate", "ω^ω", "inv_iter"], ["itermult", "ω^ω+1", "i_itmu"],
  ["iteraperiate", "ω^ω+ω", "i_itap"], ["cuboiter", "ω^ω·2", "i_cube"], ["expoiter", "ω^(ω+1)", "i_expo"], ["trioterate", "ω^(ω·2)", "i_tria"],
  ["trixxate", "ω^(ω²)", "i_trix"], ["aperixxate", "ω^(ω^ω)", "i_apix"], ["epsilonate", "ε₀", "i_epsl"],
];
var BASES = { "10": TEN, "3": function () { return M(3); }, "100": function () { return M(100); }, "1e20": function () { return M(1e20); } };
OPS.forEach(function (op) {
  Object.keys(BASES).forEach(function (bn) {
    FAMILIES[op[0] + "(" + bn + ")"] = fam(ARGS_Y, function (y) { return BASES[bn]()[op[0]](y); });
  });
});
FAMILIES.hardy = fam([1, 2, 5, 9, 10, 11, 99, 100, 1000, 1e5, 1e9, 9.99e9, 1e10, 1.5e10, 9e10, 9.99e10, 1e11, 1.1e11, 5e11, 1e12, 1e13, 1e15, 1e16, 1e20, 1e50, 1e100], function (n) { return MetaNum.hardy(n); });

function evalFamily(name) {
  return FAMILIES[name].map(function (p) {
    var v = null, err = null;
    try { v = p.make(); } catch (e) { err = e; }
    return { label: p.label, v: v, err: err };
  });
}
var CACHE = {};
function values(name) { return CACHE[name] || (CACHE[name] = evalFamily(name)); }

// ───────────────────────── P1: order within a family ─────────────────────────
// Non-decreasing is required.  "flat" (equal neighbours) is reported separately in the summary only,
// because at this precision two different inputs may legitimately share one stored value.
var FLATS = [];
group("valid", "every family member is a number (no NaN, no throw)", function () {
  Object.keys(FAMILIES).forEach(function (name) {
    values(name).forEach(function (p) {
      attempt(name + " @" + p.label, function () {
        if (p.err) throw p.err;
        return isBad(p.v) ? "got " + show(p.v) : true;
      });
    });
  });
});
group("mono", "each family is non-decreasing", function () {
  Object.keys(FAMILIES).forEach(function (name) {
    var vs = values(name).filter(function (p) { return !p.err && !isBad(p.v); });
    var flat = 0;
    for (var i = 1; i < vs.length; i++) {
      (function (a, b) {
        var c = b.v.cmp(a.v);
        if (c === 0) flat++;
        attempt(name + " " + a.label + "→" + b.label, function () {
          return c >= 0 ? true : "decreases: " + show(a.v) + " > " + show(b.v);
        });
      })(vs[i - 1], vs[i]);
    }
    if (flat) FLATS.push(name + ": " + flat + "/" + (vs.length - 1));
  });
});
group("cmp", "cmp is antisymmetric and agrees with lt/gt/eq", function () {
  ["plain", "exp", "tetr", "arrow3", "arrow20", "arrow31", "arrowsAt2.5", "aperiote(10)", "iterate(10)", "epsilonate(10)"].forEach(function (name) {
    var vs = values(name).filter(function (p) { return !p.err && !isBad(p.v); });
    for (var i = 0; i < vs.length; i += 3) for (var j = i; j < vs.length; j += 4) {
      (function (a, b) {
        attempt(name + " " + a.label + "/" + b.label, function () {
          var c1 = a.v.cmp(b.v), c2 = b.v.cmp(a.v);
          if (c1 !== -c2) return "cmp " + c1 + " but reverse " + c2;
          if ((c1 < 0) !== a.v.lt(b.v) || (c1 > 0) !== a.v.gt(b.v) || (c1 === 0) !== a.v.eq(b.v)) return "lt/gt/eq disagree with cmp " + c1;
          return true;
        });
      })(vs[i], vs[j]);
    }
  });
});

// ───────────────────────── P2: serialisation round trips ─────────────────────────
group("roundtrip.json", "fromJSON(toJSON(x)) is x", function () {
  Object.keys(FAMILIES).forEach(function (name) {
    values(name).forEach(function (p) {
      if (p.err || isBad(p.v)) return;
      attempt(name + " @" + p.label, function () {
        var back = MetaNum.fromJSON(JSON.parse(JSON.stringify(p.v.toJSON())));
        return back.cmp(p.v) === 0 ? true : show(p.v) + " → " + show(back);
      });
    });
  });
});
group("roundtrip.string", "MetaNum(x.toString()) is x (to the printed precision)", function () {
  Object.keys(FAMILIES).forEach(function (name) {
    values(name).forEach(function (p) {
      if (p.err || isBad(p.v)) return;
      attempt(name + " @" + p.label, function () {
        var s = p.v.toString();
        var back = new MetaNum(s);
        if (isBad(back)) return '"' + s + '" → ' + show(back);
        // toString prints a limited number of digits, so allow that much drift, then require a fixed point
        if (!close(back, p.v, 1e-6)) return show(p.v) + ' → "' + s + '" → ' + show(back);
        var s2 = back.toString();
        return s2 === s ? true : 'not stable: "' + s + '" → "' + s2 + '"';
      });
    });
  });
});

// ───────────────────────── P3: maps that must preserve order ─────────────────────────
var UNARY = {
  log10: function (x) { return x.log10(); }, ln: function (x) { return x.ln(); }, sqrt: function (x) { return x.sqrt(); },
  cbrt: function (x) { return x.root(3); }, square: function (x) { return x.pow(2); }, pow10: function (x) { return TEN().pow(x); },
  exp: function (x) { return x.exp(); }, fact: function (x) { return x.fact(); }, slog: function (x) { return x.slog(10); },
  "tetr(10,x)": function (x) { return TEN().tetr(x); }, "x^x": function (x) { return x.pow(x); }, "x+x": function (x) { return x.add(x); },
  "x*x": function (x) { return x.mul(x); }, "x+1": function (x) { return x.add(1); }, "x*10": function (x) { return x.mul(10); },
};
group("map.mono", "increasing functions keep a family in order", function () {
  ["plain", "exp", "tetr", "arrow3", "arrow4", "arrow20", "arrow25", "aperiote(10)", "expande(10)", "aperionate(10)"].forEach(function (name) {
    var vs = values(name).filter(function (p) { return !p.err && !isBad(p.v) && p.v.gte(1); });
    Object.keys(UNARY).forEach(function (fn) {
      var prev = null;
      vs.forEach(function (p) {
        var r, err = null;
        try { r = UNARY[fn](p.v); } catch (e) { err = e; }
        var here = { label: p.label, r: r };
        attempt(fn + " " + name + " @" + p.label, function () {
          if (err) throw err;
          if (isBad(r)) return fn + "(" + show(p.v) + ") = " + show(r);
          if (prev && r.cmp(prev.r) < 0) return "order lost after " + prev.label + ": " + show(prev.r) + " > " + show(r);
          return true;
        });
        if (!err && !isBad(r)) prev = here;
      });
    });
  });
});
// f(x) ≥ x (or ≤ x) wherever that is true mathematically
group("map.bound", "results stay on the right side of the argument", function () {
  var above = { square: 1, pow10: 1, exp: 1, fact: 3, "x^x": 2, "x+x": 0, "x*x": 1, "x+1": 0, "x*10": 0, "tetr(10,x)": 1 };
  var below = { log10: 1, ln: 1, sqrt: 1, cbrt: 1, slog: 1 };
  ["plain", "exp", "tetr", "arrow3", "arrow20", "aperiote(10)"].forEach(function (name) {
    values(name).forEach(function (p) {
      if (p.err || isBad(p.v)) return;
      Object.keys(above).forEach(function (fn) {
        if (p.v.lt(above[fn])) return;
        attempt(fn + " ≥ x " + name + " @" + p.label, function () {
          var r = UNARY[fn](p.v);
          return !isBad(r) && r.cmp(p.v) >= 0 ? true : fn + "(" + show(p.v) + ") = " + show(r);
        });
      });
      Object.keys(below).forEach(function (fn) {
        if (p.v.lt(below[fn])) return;
        attempt(fn + " ≤ x " + name + " @" + p.label, function () {
          var r = UNARY[fn](p.v);
          return !isBad(r) && r.cmp(p.v) <= 0 ? true : fn + "(" + show(p.v) + ") = " + show(r);
        });
      });
    });
  });
});

// ───────────────────────── P4: inverse pairs ─────────────────────────
group("inverse.elementary", "g(f(x)) returns x", function () {
  var PAIRS = {
    "10^log10": function (x) { return TEN().pow(x.log10()); }, "log10(10^)": function (x) { return TEN().pow(x).log10(); },
    "sqrt²": function (x) { return x.sqrt().pow(2); }, "sqrt(x²)": function (x) { return x.pow(2).sqrt(); },
    "cbrt³": function (x) { return x.root(3).pow(3); }, "exp(ln)": function (x) { return x.ln().exp(); },
    "tetr(slog)": function (x) { return TEN().tetr(x.slog(10)); }, "slog(tetr)": function (x) { return TEN().tetr(x).slog(10); },
  };
  ["plain", "exp", "tetr", "arrow3", "arrow4", "arrow20"].forEach(function (name) {
    values(name).forEach(function (p) {
      if (p.err || isBad(p.v) || p.v.lt(2)) return;
      Object.keys(PAIRS).forEach(function (pair) {
        attempt(pair + " " + name + " @" + p.label, function () {
          var r = PAIRS[pair](p.v);
          return close(r, p.v, 1e-9) ? true : show(p.v) + " → " + show(r);
        });
      });
    });
  });
});
group("inverse.hyperlog", "hyper_log(10)(k) undoes arrow(k)(h)", function () {
  [2, 3, 4, 5, 10, 19, 20, 21, 25, 31].forEach(function (k) {
    [1.5, 2, 2.5, 3, 3.75, 5, 10, 10.5, 100].forEach(function (h) {
      attempt("k=" + k + " h=" + h, function () {
        var v = TEN().arrow(k)(h);
        var back = v.hyper_log(10)(k);
        return close(back, M(h), 1e-6) ? true : "got " + show(back) + " from " + show(v);
      });
    });
  });
});
group("inverse.ordinal", "the log and root inverses of each named level reproduce the value they were given", function () {
  // The levels from itermult up are stored as base-independent markers (see the operation descriptors in
  // metanum.js), so their root form cannot recover the base; only the log form is checked there.
  var MARKER = { itermult: 1, cuboiter: 1, expoiter: 1, trioterate: 1, trixxate: 1, aperixxate: 1, epsilonate: 1 };
  OPS.forEach(function (op) {
    [2, 3, 3.5, 5, 10, 15, 100].forEach(function (y) {
      // Several fractional heights can share one stored value, so the inverse need not return y itself.
      // What it must do is return a height that gives the same value back.
      attempt(op[0] + " log y=" + y + " reproduces", function () {
        var v = TEN()[op[0]](y);
        var back = v[op[2]](10);
        if (isBad(back)) return "inverse is " + show(back);
        var again = TEN()[op[0]](back);
        return again.cmp(v) === 0 ? true : "inverse " + show(back) + " gives " + show(again) + ", not " + show(v);
      });
      if (y === Math.floor(y)) attempt(op[0] + " log y=" + y + " exact", function () {
        var back = TEN()[op[0]](y)[op[2]](10);
        return close(back, M(y), 1e-9) ? true : "got " + show(back);
      });
    });
    if (!MARKER[op[0]]) [3, 5, 10].forEach(function (y) {
      attempt(op[0] + " root y=" + y, function () {
        var v = TEN()[op[0]](y);
        var back = v[op[0] + "_root"](y);
        return close(back, TEN(), 1e-6) ? true : "got " + show(back) + " from " + show(v);
      });
    });
  });
});

// ───────────────────────── P5: defining identities ─────────────────────────
group("identity.arrow", "a{k}(h+1) = a{k−1}(a{k}h), a{k}1 = a, a{k}2 = a{k−1}a", function () {
  [2, 3, 4, 5, 10, 19, 20, 21, 22, 25, 30, 31, 32, 40].forEach(function (k) {
    attempt("k=" + k + " h=1", function () { var r = TEN().arrow(k)(1); return r.eq(10) ? true : show(r); });
    attempt("k=" + k + " h=2", function () {
      var a = TEN().arrow(k)(2), b = TEN().arrow(k - 1)(10);
      return a.cmp(b) === 0 ? true : show(a) + " vs " + show(b);
    });
    [1.25, 1.5, 2, 2.5, 3, 3.5, 4].forEach(function (h) {
      attempt("k=" + k + " h=" + h + "+1", function () {
        var a = TEN().arrow(k)(h + 1), b = TEN().arrow(k - 1)(TEN().arrow(k)(h));
        return a.cmp(b) === 0 ? true : show(a) + " vs " + show(b);
      });
    });
    [0.25, 0.5, 0.75].forEach(function (f) {
      attempt("k=" + k + " seed h=" + f, function () {
        var a = TEN().arrow(k)(f), b = TEN().pow(f);
        return close(a, b, 1e-12) ? true : show(a) + " vs 10^" + f + " = " + show(b);
      });
    });
  });
});
group("identity.successor", "x{α+1}(y+1) = x{α}(x{α+1}y) for the named successor levels", function () {
  // [successor op, the level below it]
  [["expande", "aperiote"], ["multiexpande", "expande"], ["powerexpande", "multiexpande"], ["explode", "aperioexpande"], ["multiexplode", "explode"],
    ["detonate", "aperioexplode"], ["megote", "aperionate"], ["multimegote", "megote"], ["megoexpande", "aperimegote"], ["gigote", "megoaperionate"],
    ["powiainate", "aperiatote"], ["itermult", "iterate"]].forEach(function (pr) {
    attempt(pr[0] + " y=1", function () { var r = TEN()[pr[0]](1); return r.eq(10) ? true : show(r); });
    [1, 2, 3, 5, 2.5].forEach(function (y) {
      attempt(pr[0] + " y=" + y + "+1", function () {
        var a = TEN()[pr[0]](y + 1), b = TEN()[pr[1]](TEN()[pr[0]](y));
        return a.cmp(b) === 0 ? true : show(a) + " vs " + show(b);
      });
    });
  });
});
group("identity.limit", "limit levels agree with their fundamental sequence at whole y", function () {
  // x{ω}y = x{y}x is MetaNum's stated convention (README: aperiote diagonalises the arrow count)
  [2, 3, 4, 5, 10, 15, 25].forEach(function (y) {
    attempt("aperiote y=" + y + " = arrow(y)", function () {
      var a = TEN().aperiote(y), b1 = TEN().arrow(y)(10), b2 = TEN().arrow(y)(y);
      return a.cmp(b1) === 0 || a.cmp(b2) === 0 ? true : show(a) + " vs 10{y}10 " + show(b1) + " / 10{y}y " + show(b2);
    });
  });
});

// ───────────────────────── P6: arithmetic sanity on small numbers (exact reference: Number / BigInt) ─────────────────────────
group("exact.small", "arithmetic below 2^53 matches JavaScript numbers", function () {
  var xs = [0, 1, 2, 3, 7, 10, 255, 1000, 65536, 123456789, 4294967296, 94906265, 94906266, 9007199254740991];
  xs.forEach(function (a) {
    xs.forEach(function (b) {
      if (a + b <= MSI) attempt(a + "+" + b, function () { var r = M(a).add(b); return r.eq(a + b) && r.toNumber() === a + b ? true : show(r); });
      if (a * b <= MSI) attempt(a + "*" + b, function () { var r = M(a).mul(b); return r.toNumber() === a * b ? true : show(r) + " ≠ " + a * b; });
      if (a >= b) attempt(a + "-" + b, function () { var r = M(a).sub(b); return r.toNumber() === a - b ? true : show(r); });
    });
  });
  [[2, 10], [2, 52], [2, 53], [2, 54], [3, 33], [3, 34], [10, 15], [10, 16], [7, 18], [7, 19]].forEach(function (pr) {
    var exact = BigInt(pr[0]) ** BigInt(pr[1]);
    attempt(pr[0] + "^" + pr[1], function () {
      var r = M(pr[0]).pow(pr[1]);
      var want = Number(exact);
      return close(r, M(want), 1e-12) ? true : show(r) + " ≠ " + want;
    });
    attempt(pr[0] + "^" + pr[1] + " ordered vs neighbours", function () {
      var r = M(pr[0]).pow(pr[1]);
      var lo = M(Number(exact) * (1 - 1e-12)), hi = M(Number(exact) * (1 + 1e-12));
      return r.gt(lo) && r.lt(hi) ? true : show(lo) + " < " + show(r) + " < " + show(hi) + " fails";
    });
  });
});

// ───────────────────────── known failures ─────────────────────────
// Why an assertion is expected to fail today.  First matching rule wins.  `--update-known` rewrites
// test_properties.known.json from the current run using these; review the diff before committing it.
var REASONS = [
  [/^roundtrip\.json /, "Infinity does not survive JSON text: JSON.stringify(toJSON()) writes null"],
  [/^roundtrip\.string iteraperiate/, "toString: iteraperiate stores [3,4] where the reader stores the same number as [1000,3]: nothing is lost, but eq() is false"],
  [/^roundtrip\.string trioterate/, "toString: !Aa10010 is level 100 on a 10, and reads back as level 10010 without a layer: far smaller. Use toExactString() or JSON"],
  [/^roundtrip\.string (itermult|expoiter)/, "toString: a value with a layer is written like one without (!Aa0.125, !AaAa10) and reads back far smaller: 10{ω^ω+1}3 comes back as 279. Use toExactString() or JSON"],
  [/^roundtrip\.string /, "toString: does not read back; say here what is lost (order, a shared text, or digits only)"],
  [/^mono arrow/, "#38 follow-up: fractional height above maxCols (lost above maxCols+10; wrong below 1)"],
  [/^mono epsilonate/, "#40: epsilonate ignores the integer part of a fractional y"],
  [/^mono iteraperiate/, "#43 follow-up: iteraperiate decreases when y passes 2^53"],
  [/itermult/, "itermult is a linear marker for y >= 3: it does not follow x{α+1}(y+1) = x{α}(x{α+1}y) and is constant from y = 10"],
  [/^(map\.mono|map\.bound|inverse\.elementary) .*@(9007199254740992|9007199254740994)$/, "2^53: values stored as E-form [log10 x, 1] lose the last digits"],
  [/^(map\.mono|inverse\.hyperlog|identity\.arrow) .*(arrow2[1-9]|arrow[3-9]\d|arrow\d{3,}|k=(2[1-9]|[3-9]\d))/, "#38 follow-up: arrow above maxCols (fractional heights; a level applied to a huge operand)"],
  [/^(map\.mono|map\.bound|inverse\.elementary) /, "#35 follow-up: elementary functions on 10{k}h for k >= 3, and roots of 10^^h for h from 4.5 to 1e15"],
  [/^identity\.successor multiexpande/, "truncated rows: the first kept row differs by one between the two ways of building the value"],
  [/^inverse\.ordinal /, "inverse does not reproduce the value it was given"],
  [/^exact\.small /, "2^53: values stored as E-form [log10 x, 1] lose the last digits"],
];
// ───────────────────────── summary ─────────────────────────
if (ARGS["update-known"]) {
  var next = {};
  FAILED_IDS.forEach(function (id) {
    var why = "unclassified";
    for (var i = 0; i < REASONS.length; i++) if (REASONS[i][0].test(id)) { why = REASONS[i][1]; break; }
    next[id] = why;
  });
  fs.writeFileSync(KNOWN_FILE, JSON.stringify(next, null, 0).replace(/","/g, '",\n"').replace(/^\{/, "{\n").replace(/\}$/, "\n}") + "\n");
  console.log("wrote " + Object.keys(next).length + " known failures to " + KNOWN_FILE);
}
if (ARGS["list-known"]) {
  Object.keys(KNOWN).forEach(function (k) { console.log(k + "  ←  " + KNOWN[k]); });
}
console.log("\n=== property summary (" + (function () { try { return fs.readFileSync(path.join(LIB, "metanum.js"), "utf8").split("\n")[0].replace(/^\/\/\s*/, "").trim(); } catch (e) { return LIB; } })() + ") ===");
Object.keys(GROUPS).forEach(function (id) {
  var g = GROUPS[id];
  console.log("GROUP | " + id + " | pass=" + g.pass + " fail=" + g.fail + " error=" + g.error + " xfail=" + g.xfail + " xpass=" + g.xpass + " | " + g.title);
});
(function () {
  var byReason = {};
  Object.keys(KNOWN).forEach(function (k) { byReason[KNOWN[k]] = (byReason[KNOWN[k]] || 0) + 1; });
  Object.keys(byReason).sort(function (a, b) { return byReason[b] - byReason[a]; }).forEach(function (r) {
    console.log("KNOWN | " + byReason[r] + " | " + r);
  });
})();
if (FLATS.length && ARGS.verbose) console.log("FLAT (equal neighbours, informational) | " + FLATS.join("; "));
var stale = ARGS.only ? [] : Object.keys(KNOWN).filter(function (k) { return !SEEN_KNOWN[k] && KNOWN[k].indexOf("Node-dependent") < 0; });
stale.forEach(function (k) { console.log("FAIL | known-failure entry matches no assertion: " + k); });
var bad = COUNTS.fail + COUNTS.error + COUNTS.xpass + stale.length;
console.log("GATE | PASS=" + COUNTS.pass + " FAIL=" + COUNTS.fail + " ERROR=" + COUNTS.error + " XFAIL=" + COUNTS.xfail + " XPASS=" + COUNTS.xpass + " => exit code " + (bad ? 1 : 0));
process.exitCode = bad ? 1 : 0;
