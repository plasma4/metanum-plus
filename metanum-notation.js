/**
 * MetaNum+ notation builder (`metanum-notation.js`) — PROTOTYPE, not part of
 * the package and not wired into index.js / dist.
 *
 *   var N = defineNotation(config);
 *   N.format(x)      text for x
 *   N.parse(text)    the value that text stands for (same config, same tables)
 *   N.check()        formats a ladder of values, parses each back, and reports
 *                    any that do not come back to the same text or order
 *   N.describe()     one line per band with a sample
 *
 * One config drives both directions. A notation is an ordered list of BANDS;
 * each band names a CODEC (plain, suffix, scientific, arrow, hypere, beaf,
 * letters, engine) and the size below which it applies. A codec holds its
 * encoder and its decoder side by side and both read the same band options,
 * which is what keeps format and parse from drifting apart.
 *
 * Output dialects: "plain" (ASCII), "unicode" (×, ↑, superscripts) and
 * "latex". The LaTeX is written for KaTeX (https://katex.org), which is the
 * renderer to use for it: only \times, \uparrow, \frac, \{ \}, \# and {,} are
 * emitted, all of which KaTeX supports without extensions. parse() accepts
 * any of the three dialects whatever the config says.
 *
 * Usage notes and the option reference are in docs/notation-builder.md.
 */
(function (globalScope) {
  "use strict";

  var hasRequire = typeof module !== "undefined" && module.exports;
  var Core = hasRequire ? require("./metanum.js") : globalScope.MetaNum;
  var Plus = null, Letter = null;
  if (hasRequire) {
    try { Plus = require("./metanum-plus.js"); } catch (e) { Plus = null; }
    try { Letter = require("./format-metanum.js"); } catch (e2) { Letter = null; }
  }
  var MSI = 9007199254740991;
  var LOG5 = Math.log(5);

  function toCore(x) {
    if (x instanceof Core) return x;
    if (x && typeof x.toCore === "function") return x.toCore();
    return new Core(x);
  }
  function fromCore(c) { return Plus && typeof Plus.fromCore === "function" ? Plus.fromCore(c) : c; }
  function isPlain(c) {
    return c.layer === 0 && c.array.length === 1 && c.array[0].length === 1 && isFinite(c.array[0][0]);
  }
  // real value of a plain core number (sub-unit values store the reciprocal)
  function plainValue(c) {
    var v = c.array[0][0];
    if (c.sign === 2 || c.sign === -2) v = 1 / v;
    return c.sign < 0 ? -v : v;
  }
  // A band's upper bound: a number, a MetaNum, text the core parser reads
  // ("ee10", "F100"), or one of { arrow: [level, height] }, { psi: "K2" },
  // { hyperE: "E1#1#5" }, { beaf: "{10,5,3}" } for values the core's letter
  // text would name differently.
  function boundOf(b) {
    if (b === undefined || b === null) return null;
    var c;
    if (typeof b === "object" && !(b instanceof Core) && typeof b.toCore !== "function") {
      if (b.arrow) c = Core.arrow(Core.TEN, b.arrow[0], b.arrow[1]);
      else if (b.psi) c = psiLetterValue(b.psi.charAt(0), Number(b.psi.slice(1)));
      else if (b.hyperE) c = Core.fromHyperE(b.hyperE);
      else if (b.beaf) c = Core.fromBeaf(b.beaf);
      if (!c || c.isNaN()) throw new Error("defineNotation: cannot read the bound " + JSON.stringify(b));
      return c;
    }
    c = toCore(b);
    // the core parser returns 0 for text it does not recognise
    if (c.isNaN() || (typeof b === "string" && c.eq(0) && !/^[-+]?0*\.?0*$/.test(b.trim()))) {
      throw new Error("defineNotation: cannot read the bound '" + b + "'");
    }
    return c;
  }

  // ── Number text ───────────────────────────────────────────────────────────
  // digits: { sig: n } or { fixed: n }, with trim (drop trailing zeros) and
  // round ("nearest" | "floor" | "ceil"). A bare number means { sig: n }.
  function digitSpec(d, fallback) {
    if (d === undefined || d === null) return fallback;
    if (typeof d === "number") return { sig: d, trim: false, round: "nearest" };
    return {
      sig: d.fixed === undefined ? (d.sig === undefined ? (fallback && fallback.sig) || 4 : d.sig) : undefined,
      fixed: d.fixed,
      trim: !!d.trim,
      round: d.round || "nearest"
    };
  }
  function placesFor(v, d) {
    if (d.fixed !== undefined) return d.fixed;
    var a = Math.abs(v);
    if (a === 0) return Math.max(0, d.sig - 1);
    return Math.max(0, d.sig - 1 - Math.floor(Math.log10(a)));
  }
  function roundTo(v, places, mode) {
    if (mode === "nearest" || places > 15) return v.toFixed(Math.min(places, 100));
    var scale = Math.pow(10, places), s = v * scale;
    // the relative nudge keeps 0.3 (stored as 0.29999999999999998) at 0.3, and absorbs
    // Float64 mantissa noise (~1e-11) on large-exponent scientific round-trips
    var r = mode === "floor" ? Math.floor(s * (1 + 1e-10)) : Math.ceil(s * (1 - 1e-10));
    return (r / scale).toFixed(places);
  }
  function numberText(v, d, env) {
    var places = placesFor(v, d);
    var t = roundTo(v, places, d.round);
    // a carry can add a digit (9.9996 → "10.000"); re-fit the significant count
    if (d.fixed === undefined && places > 0) {
      var p2 = placesFor(Number(t), d);
      if (p2 < places) t = roundTo(Number(t), p2, "nearest");
    }
    if (d.trim && t.indexOf(".") !== -1) t = t.replace(/0+$/, "").replace(/\.$/, "");
    return localize(t, env);
  }
  // decimal mark and digit grouping of the integer part
  function localize(t, env) {
    var neg = t.charAt(0) === "-";
    if (neg) t = t.slice(1);
    var dot = t.indexOf("."), ip = dot === -1 ? t : t.slice(0, dot), fp = dot === -1 ? "" : t.slice(dot + 1);
    var g = env.group;
    if (g && ip.length >= g.minDigits) {
      var out = "";
      for (var i = ip.length; i > 0; i -= g.size) out = ip.slice(Math.max(0, i - g.size), i) + (out ? env.groupMark + out : "");
      ip = out;
    }
    return (neg ? "-" : "") + ip + (fp ? env.decimal + fp : "");
  }
  var NUM = "(?:\\d[\\d,]*\\.?\\d*|\\.\\d+)";      // canonical number (group mark already ",")
  function readNumber(t) {
    if (!/^-?(?:\d[\d,]*\.?\d*|\.\d+)$/.test(t)) return NaN;
    return Number(t.replace(/,/g, ""));
  }

  // ── Arrow coordinates ─────────────────────────────────────────────────────
  // H_L(y): the height h with 10{L}h = y for a plain y > 0, under the rule
  //   10\{L\}h = (10\{L-1\})^{\lfloor h \rfloor}(10^{h-\lfloor h \rfloor})
  // (KaTeX source; it is the rule the core's arrow() uses).
  function arrowH(L, y) {
    if (y < 10) return Math.log10(y);
    var t = Math.log10(y);
    for (var l = 2; l <= L; l++) {
      var next = 1 + arrowH(l, t);
      if (next === t) break;
      t = next;
    }
    return t;
  }
  // { level, height } of a positive core value built from finite arrow levels
  // (10^e included as level 1), or null.
  function arrowCoordinate(c) {
    if (c.sign !== 1) return null;
    if (isPlain(c)) return c.array[0][0] >= 1 ? { level: 1, height: Math.log10(c.array[0][0]) } : null;
    return Core._arrowCoordinate(c);
  }
  // the same value with the height brought into [2, 10): 10^^100 → 10{3}2.114
  function canonicalArrow(co) {
    var L = co.level, h = co.height;
    while (h >= 10) { L += 1; h = 1 + arrowH(L, h); }
    while (h < 2 && L > 1) { h = Math.pow(10, h - 1); L -= 1; }
    return { level: L, height: h };
  }

  // ── PsiCubed2's letter notation ───────────────────────────────────────────
  // Source: googology.fandom.com, User blog:PsiCubed2 — "My Letter Notation",
  // "Letter Notation Part II" / "Part III", and "Compact and Simple Rules for
  // My Letter Notation (up to P)". The supporting array (a,b)|x is the
  // (ω·a + b)-level function, with
  //   (0,b)|x = 10{b}x                                   E F G H = (0,1..4)
  //   (a,b+1)|x = ((a,b)|)^{int x}(10^{frac x})          successor
  //   (a+1,0)|x = (a,2)|10^{x-1}            for 1 < x < 2
  //   (a+1,0)|x = (a, int x + 1)|(2·5^{frac x})  for x ≥ 2   ("2·5^frac" rule)
  //   J = (1,0)   K = (1,1)   L = (1,2)   M = (2,0)
  //   Nx = (int x, 10·frac x)|10 for x ≥ 2, (2,1)|x below
  // The letters I and O are not used. Real arguments are published up to P;
  // this table stops at N (below ω²), and Q and up are integer-only upstream.
  //
  // A value is held as { a, b, u }: value = (a,b)|u.

  // C_(a,b)(y): the argument x with (a,b)|x = y, for a plain number y.
  function psiPlain(a, b, y) {
    if (y < 10) return Math.log10(y);
    if (a === 0) return arrowH(b, y);
    var t = psiPlain(a - 1, 3, y);            // every plain y is below (a-1,3)|2
    for (var l = 1; l <= b; l++) {
      var next = 1 + (t < 10 ? Math.log10(t) : psiPlain(a, l, t));
      if (next === t) break;
      t = next;
    }
    return t;
  }
  // bring { a, b, u } to the unique form with u in [2, 10) (or level E)
  function psiCanon(s) {
    var a = s.a, b = s.b, u = s.u, guard = 0;
    for (;;) {
      if (++guard > 400) return null;
      if (u >= 10) { b += 1; u = 1 + psiPlain(a, b, u); continue; }
      if (u >= 2 || (a === 0 && b === 1)) break;
      if (b > (a === 0 ? 1 : 0)) { u = Math.pow(10, u - 1); b -= 1; continue; }   // (a,b)|u = (a,b-1)|10^(u-1)
      // b = 0, a ≥ 1, u < 2: (a,0)|u = (a-1,3)|u
      a -= 1; b = 3;
    }
    if (a >= 1 && b === 0) {                  // (a,0)|u with u ≥ 2 = (a-1, int u + 1)|(2·5^frac u)
      var i = Math.floor(u);
      return psiCanon({ a: a - 1, b: i + 1, u: 2 * Math.pow(5, u - i) });
    }
    return { a: a, b: b, u: u };
  }
  // the argument at level (A,B) of the value s, for (A,B) at or above s
  function psiRaise(s, A, B) {
    var a = s.a, b = s.b, u = s.u;
    while (a < A) {
      var c = psiCanon({ a: a, b: b, u: u });
      if (!c) return null;
      if (c.a < a) {                          // still below (a,1)|2: small-argument rule
        u = psiRaiseWithin(a, b, u, 3); a += 1; b = 0;
      } else if (c.b >= 3) {
        u = c.b - 1 + Math.log(c.u / 2) / LOG5; a += 1; b = 0;
      } else {
        u = psiRaiseWithin(c.a, c.b, c.u, 3); a += 1; b = 0;
      }
    }
    return psiRaiseWithin(a, b, u, B);
  }
  function psiRaiseWithin(a, b, u, B) {
    for (var l = b + 1; l <= B; l++) {
      var next = 1 + psiPlain(a, l, u);
      if (next === u) break;
      u = next;
    }
    return u;
  }
  // { a, b, u } for a positive core value; null when it is outside the table
  // (four-entry ordinal rows, layers, or a limit operation applied to a
  // non-integer plain number, where the core's own rule differs).
  function psiState(c) {
    if (c.sign !== 1 || c.layer !== 0) return null;
    var finite = [c.array[0]], rows = [], i;
    for (i = 1; i < c.array.length; i++) {
      var row = c.array[i];
      if (row.length === 2) finite.push(row);
      else if (row.length === 3) rows.push(row);
      else return null;
    }
    var base = finite.length > 1 ? Core.fromArray(finite, 1, 0) : Core.fromArray([c.array[0]], 1, 0);
    var s;
    var co = arrowCoordinate(base);
    if (!co) return null;
    var plainBase = isPlain(base) ? base.array[0][0] : null;
    s = { a: 0, b: co.level, u: co.height };
    rows.sort(function (p, q) { return p[2] - q[2] || p[1] - q[1]; });
    for (i = 0; i < rows.length; i++) {
      var cnt = rows[i][0], rb = rows[i][1], ra = rows[i][2];
      if (i === 0 && plainBase !== null && plainBase < 1e10) {
        // first operation lands on a small number n: only an integer n is
        // convention-free. (a,b≥1) applied to n is (a,b)|n; the core's limit
        // rule gives 10{ω·a}n = 10{ω(a-1)+n}n = (a-1,n)|n.
        if (plainBase !== Math.floor(plainBase) || plainBase < 2) return null;
        if (rb >= 1) s = { a: ra, b: rb, u: plainBase };
        else s = { a: ra - 1, b: plainBase, u: plainBase };
        cnt -= 1;
        if (cnt === 0) continue;
      }
      var w = psiRaise(s, ra, rb + 1);
      if (w === null) return null;
      s = { a: ra, b: rb + 1, u: cnt + w };
    }
    return psiCanon(s);
  }
  var PSI_SUCCESSOR = { E: [0, 1], F: [0, 2], G: [0, 3], H: [0, 4], K: [1, 1], L: [1, 2] };
  // { letter, arg } in the universal canonical form (argument in [2,10), J in
  // [4,10)), or null
  function psiCoordinate(c) {
    var s = psiState(c);
    if (!s) return null;
    var j, w;
    if (s.a === 0) {
      if (s.b <= 4) return { letter: "EFGH".charAt(s.b - 1), arg: s.u };
      j = s.b - 1 + Math.log(s.u / 2) / LOG5;
      if (j < 10) return { letter: "J", arg: j };
      return { letter: "K", arg: 1 + psiPlain(1, 1, j) };          // K(1 + C_K(j))
    }
    if (s.a === 1 && s.b <= 2) return { letter: s.b === 1 ? "K" : "L", arg: s.u };
    var m = s.b - 1 + Math.log(s.u / 2) / LOG5;
    if (s.a === 1 && m < 10) return { letter: "M", arg: m };
    var A = s.a, t = m;
    if (m >= 10 || s.a === 1) {               // past (A,10)|10: one family up
      w = 1 + psiPlain(A + 1, 1, m);
      var cn = psiCanon({ a: A + 1, b: 1, u: w });
      if (!cn || cn.a !== A + 1) return null;
      A = cn.a; t = cn.b - 1 + Math.log(cn.u / 2) / LOG5;
    }
    var n = A + t / 10;
    return n < 10 ? { letter: "N", arg: n } : null;
  }

  // (a,b)|x as a core value, for a real x.
  // For a huge v the core's 10{ω·a+b}v is (a,b)|v to within the representation
  // (its limit rule diagonalises with v in place of 10, which v absorbs).
  function psiApply(a, b, v) {                // one application to a huge or whole value
    if (a === 0) return b === 1 ? Core.TEN.pow(v) : Core.arrow(Core.TEN, b, v);
    return Core._hyperopFromOrdinal(Core.TEN, new Core(v), [b, a]);
  }
  function psiValue(a, b, x, depth) {
    depth = depth || 0;
    if (depth > 400) return Core.NaN.clone();
    if (x <= 1) return new Core(Math.pow(10, x));
    if (a === 0) return b === 1 ? Core.TEN.pow(x) : Core.arrow(Core.TEN, b, x);
    var i = Math.floor(x), f = x - i;
    if (b === 0) {
      if (x < 2) return psiValue(a - 1, 2, Math.pow(10, x - 1), depth + 1);
      return psiValue(a - 1, i + 1, 2 * Math.pow(5, f), depth + 1);
    }
    var v = psiValue(a, b - 1, Math.pow(10, f), depth + 1);
    for (var k = 1; k < i; k++) {
      if (k > 64) return psiApply(a, b, i);            // long runs: the fraction is below resolution
      v = isPlain(v) && v.sign === 1 && v.array[0][0] < 1e15 ?
        psiValue(a, b - 1, v.array[0][0], depth + 1) : psiApply(a, b - 1, v);
    }
    return v;
  }
  function psiLetterValue(letter, x) {
    if (PSI_SUCCESSOR[letter]) return psiValue(PSI_SUCCESSOR[letter][0], PSI_SUCCESSOR[letter][1], x);
    if (letter === "J") return psiValue(1, 0, x);
    if (letter === "M") return psiValue(2, 0, x);
    if (letter === "N") {
      if (x < 2) return psiValue(2, 1, x);
      var i = Math.floor(x), t = 10 * (x - i), ti = Math.floor(t + 1e-9);
      return psiValue(i, ti + 1, 2 * Math.pow(5, Math.max(0, t - ti)));
    }
    return null;
  }

  // ── Dialects ──────────────────────────────────────────────────────────────
  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "+": "⁺" };
  var UNSUP = {};
  Object.keys(SUP).forEach(function (k) { UNSUP[SUP[k]] = k; });
  function superscript(t) {
    var o = "";
    for (var i = 0; i < t.length; i++) { if (!SUP[t.charAt(i)]) return null; o += SUP[t.charAt(i)]; }
    return o;
  }
  // matching "}" for the "{" at index i
  function closing(s, i, open, close) {
    var depth = 0;
    for (var k = i; k < s.length; k++) {
      if (s.charAt(k) === open) depth++;
      else if (s.charAt(k) === close && --depth === 0) return k;
    }
    return -1;
  }
  // Any dialect → the canonical ASCII text the decoders read:
  //   1.5x10^45   10^(…)   10^^3.5   10{4}3.5   E1#1#3.5   {10, 3.5, 4}   1/(…)
  function canonicalText(s, env) {
    var t = String(s).trim();
    if (env.decimal !== "." || env.groupMark !== ",") {
      // only digits-adjacent marks are numeric; swap them to "." and ","
      var D = env.decimal, G = env.groupMark, o = "";
      for (var i = 0; i < t.length; i++) {
        var ch = t.charAt(i), prev = t.charAt(i - 1), next = t.charAt(i + 1);
        if (ch === D && /\d/.test(next)) o += ".";
        else if (G && ch === G && /\d/.test(prev) && /\d/.test(next)) o += ",";
        else o += ch;
      }
      t = o;
    }
    // LaTeX
    t = t.replace(/\\(?:left|right|,|;|!)/g, "").replace(/\{,\}/g, ",");
    t = t.replace(/\\times/g, "x").replace(/\\cdot/g, "x").replace(/\\uparrow/g, "^").replace(/\\infty/g, "Infinity");
    t = t.replace(/\\#/g, "#");
    for (var guard = 0; guard < 200; guard++) {
      var fi = t.indexOf("\\frac{1}{");
      if (fi === -1) break;
      var end = closing(t, fi + 8, "{", "}");
      if (end === -1) break;
      t = t.slice(0, fi) + "1/(" + t.slice(fi + 9, end) + ")" + t.slice(end + 1);
    }
    for (guard = 0; guard < 200; guard++) {
      var mi = t.search(/\\(?:mathrm|text|mathit)\{/);
      if (mi === -1) break;
      var mo = t.indexOf("{", mi), me = closing(t, mo, "{", "}");
      if (me === -1) break;
      t = t.slice(0, mi) + t.slice(mo + 1, me) + t.slice(me + 1);
    }
    for (guard = 0; guard < 200; guard++) {
      var pi = t.indexOf("^{");
      if (pi === -1) break;
      var pe = closing(t, pi + 1, "{", "}");
      if (pe === -1) break;
      t = t.slice(0, pi) + "^(" + t.slice(pi + 2, pe) + ")" + t.slice(pe + 1);
    }
    t = t.replace(/\\\{/g, "{").replace(/\\\}/g, "}");
    // Unicode
    t = t.replace(/[×·]/g, "x").replace(/↑/g, "^").replace(/−/g, "-").replace(/∞/g, "Infinity");
    t = t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, function (run) {
      if (run === "⁻¹") return run;            // reciprocal mark, read by the wrapper
      var o2 = "";
      for (var k = 0; k < run.length; k++) o2 += UNSUP[run.charAt(k)];
      return "^" + o2;
    });
    // spaces around operators carry no meaning
    t = t.replace(/\s*x\s*10\s*\^/g, "x10^").replace(/\s+/g, " ").replace(/\s*\^\s*/g, "^").replace(/\s*#\s*/g, "#").trim();
    t = t.replace(/\^\(([+-]?\d[\d,]*)\)/g, "^$1");
    return t;
  }

  // ── Codecs ────────────────────────────────────────────────────────────────
  // encode(core, band, env) → canonical-or-dialect text, or null when the
  //   codec cannot spell the value (the next band is tried)
  // decode(text, band, env) → core value, or null when the text is not this
  //   codec's
  var CODECS = {};

  CODECS.plain = {
    encode: function (c, band, env) {
      if (!isPlain(c)) return null;
      var v = c.array[0][0];
      if (c.sign === 2) v = 1 / v;
      if (v > MSI) return null;
      if (Number.isInteger(v) && band.integers !== "rounded") return localize(String(v), env);
      var text = numberText(v, band.digits, env);
      // 9.9996 rounds to a whole number: print it as one ("10", not "10.00"),
      // which is also what the text reads back to
      if (band.integers !== "rounded" && /^-?[\d]+\.0+$/.test(canonNum(text, env))) {
        return localize(canonNum(text, env).replace(/\.0+$/, ""), env);
      }
      return text;
    },
    decode: function (t) {
      var v = readNumber(t);
      return isNaN(v) ? null : new Core(v);
    }
  };

  CODECS.suffix = {
    encode: function (c, band, env) {
      var lg = log10Number(c);
      if (lg === null || lg < 3) return null;
      var list = band.suffixes, idx = Math.floor(lg / 3 + 1e-12);
      if (idx >= list.length) return null;
      var scaled = Math.pow(10, lg - idx * 3);
      var text = numberText(scaled, band.digits, env);
      if (readNumber(canonNum(text, env)) >= 1000) {       // 999.9996K → 1.000M
        idx += 1;
        if (idx >= list.length) return null;
        text = numberText(1, band.digits, env);
      }
      return text + band.space + list[idx];
    },
    decode: function (t, band) {
      var m = new RegExp("^(" + NUM + ") ?([A-Za-z]+)$").exec(t);
      if (!m) return null;
      var idx = band.suffixes.indexOf(m[2]);
      if (idx < 1) return null;
      return sciValue(readNumber(m[1]), idx * 3);
    }
  };
  function canonNum(text, env) {
    return text.split(env.groupMark || "\u0000").join("").replace(env.decimal, ".");
  }
  // log10 of a positive core value when that is an ordinary number, else null
  function log10Number(c) {
    if (c.sign !== 1 || c.layer !== 0 || c.array.length !== 1) return null;
    var r0 = c.array[0];
    if (r0.length === 1) return r0[0] > 0 ? Math.log10(r0[0]) : null;
    if (r0.length === 2 && r0[1] === 1) return r0[0];
    return null;
  }
  // mantissa × 10^exp as a core value, exact for ordinary sizes
  function sciValue(mant, exp) {
    if (!(mant > 0)) return new Core(0);
    if (exp >= -300 && exp <= 300) {
      var direct = Number(mant + "e" + exp);
      if (isFinite(direct) && direct !== 0 && (direct >= 1 ? direct <= MSI : true)) return new Core(direct);
    }
    var lg = exp + Math.log10(mant);
    if (lg >= 0) return Core.fromArray([[lg, 1]], 1, 0);
    return Core.fromArray([[-lg, 1]], 1, 0).rec();
  }

  var MAX_NESTED_EXPONENTS = 64;
  // Scientific. band.style: "e" | "E" | "times"; band.engineering; band.mantissa
  // (digits, or false to drop it); band.exponent { group, plus, nestFrom }.
  CODECS.scientific = {
    encode: function (c, band, env, negativeExp) {
      var lg = log10Number(c);
      var nested = null, mant = null, exp = null;
      if (lg === null || lg >= band.exponent.nestFrom) {
        // one more level of nesting per E: a tall tower has no scientific form
        var r0 = c.array[0];
        if (c.layer > 0 || c.array.length > 1 || r0.length > 2 || r0[1] > MAX_NESTED_EXPONENTS) return null;
        // the exponent is itself written by the notation; the mantissa is
        // below resolution here, so it is dropped
        var inner = c.log10();
        if (inner.isNaN() || !inner.lt(c)) return null;
        nested = env.format(inner);
      } else {
        exp = Math.floor(lg + 1e-12);
        if (band.engineering) exp = Math.floor(exp / 3) * 3;
        mant = Math.pow(10, lg - exp);
        if (isPlain(c) && c.array[0][0] <= MSI && exp <= 300) mant = c.array[0][0] / Math.pow(10, exp);
      }
      var sign = negativeExp ? "-" : (band.exponent.plus ? "+" : "");
      if (nested !== null) {
        if (band.style === "times") return "10" + env.power(sign + nested, false);
        return (band.style === "E" ? "E" : "e") + sign + nested;
      }
      var mText = null;
      if (band.mantissa !== false) {
        mText = numberText(mant, band.mantissa, env);
        var lim = band.engineering ? 1000 : 10;
        if (negativeExp) {
          // 10^-lg is written as (lim/mant) × 10^-(exp + step): keep it in [1, lim)
          var step = band.engineering ? 3 : 1;
          var m2 = lim / mant, e2 = exp + step;
          if (m2 >= lim) { m2 /= lim; e2 -= step; }
          mText = numberText(m2, band.mantissa, env);
          if (readNumber(canonNum(mText, env)) >= lim) { mText = numberText(1, band.mantissa, env); e2 -= step; }
          exp = e2;
        } else if (readNumber(canonNum(mText, env)) >= lim) {
          mText = numberText(1, band.mantissa, env);
          exp += band.engineering ? 3 : 1;
        }
      } else if (negativeExp) {
        exp = Math.round(lg);
      }
      var eText = String(exp);
      if (band.exponent.group && env.group && eText.length >= env.group.minDigits) eText = localize(eText, env);
      eText = sign + eText;
      if (band.style === "times") {
        return (mText === null ? "" : mText + env.times) + "10" + env.power(eText, true);
      }
      return (mText === null ? "" : mText) + (band.style === "E" ? "E" : "e") + eText;
    },
    decode: function (t, band, env) {
      var m = new RegExp("^(" + NUM + ")?[eE]([+-]?)(\\d[\\d,]*)$").exec(t) ||
              new RegExp("^(?:(" + NUM + ")x)?10\\^([+-]?)(\\d[\\d,]*)$").exec(t);
      if (m) {
        var e = readNumber(m[3]);
        return sciValue(m[1] === undefined ? 1 : readNumber(m[1]), m[2] === "-" ? -e : e);
      }
      // no mantissa and a written-out exponent: e1.5e20, 10^(1.5x10^20)
      m = /^[eE]([+-]?)(.+)$/.exec(t) || /^10\^\(([+-]?)(.+)\)$/.exec(t);
      if (!m) return null;
      var inner = env.parseCore(m[2]);
      if (!inner || inner.isNaN()) return null;
      var out = Core.TEN.pow(inner);
      return m[1] === "-" ? out.rec() : out;
    }
  };

  // A whole height prints bare ("10{3}10"), and so does one that rounds to a
  // whole number, so the text and its read-back agree.
  function heightText(h, band, env) {
    var bare = { group: null, decimal: env.decimal };
    if (Number.isInteger(h) && h <= MSI) return localize(String(h), bare);
    var t = canonNum(numberText(h, band.digits, bare), bare);
    return localize(/^\d+\.0+$/.test(t) ? t.replace(/\.0+$/, "") : t, bare);
  }
  function bandCoordinate(c, band) {
    var co = arrowCoordinate(c);
    if (!co) return null;
    return band.canonical ? canonicalArrow(co) : co;
  }

  // Arrows. band.style: "braces" (10{4}3.5) | "arrows" (10↑↑↑↑3.5, up to
  // band.maxArrows, then braces). band.canonical keeps the height in [2,10).
  CODECS.arrow = {
    encode: function (c, band, env) {
      var co = bandCoordinate(c, band);
      if (!co) return null;
      var h = heightText(co.height, band, env);
      if (band.style === "arrows" && co.level <= band.maxArrows) return "10" + env.arrows(co.level) + h;
      return "10" + env.lbrace + co.level + env.rbrace + h;
    },
    decode: function (t) {
      var m = new RegExp("^10\\{(\\d+)\\} ?(" + NUM + ")$").exec(t) || new RegExp("^10(\\^+) ?(" + NUM + ")$").exec(t);
      if (!m) return null;
      var L = m[1].charAt(0) === "^" ? m[1].length : Number(m[1]);
      return L === 1 ? Core.TEN.pow(readNumber(m[2])) : Core.arrow(Core.TEN, L, readNumber(m[2]));
    }
  };

  // Hyper-E. Flat: E1#1#…#h with level-1 hyperions (the core's toHyperE({flat})
  // with this band's digits). band.nested: the exact chain from toHyperE().
  CODECS.hypere = {
    encode: function (c, band, env) {
      if (band.nested) {
        var exact = c.toHyperE();
        return /^E/.test(exact) || /^[\d.]+$/.test(exact) ? exact.replace(/#/g, env.hash) : null;
      }
      var co = bandCoordinate(c, band);
      if (!co) return null;
      var h = heightText(co.height, band, env);
      if (co.level === 1) return "E" + h;
      var ones = "";
      for (var i = 0; i < co.level - 2; i++) ones += env.hash + "1";
      return "E1" + ones + env.hash + h;
    },
    decode: function (t) {
      if (!/^E+[\d.(]/.test(t)) return null;
      if (!/^[E\d.,#() -]+$/.test(t)) return null;
      var v = Core.fromHyperE(t.replace(/,/g, ""));
      return v.isNaN() ? null : v;
    }
  };

  // BEAF. Flat: {10, h, L} (= 10{L}h), {10, e} for 10^e. band.nested: the
  // exact nested arrays from toBeaf(). band.separator defaults to ", ".
  CODECS.beaf = {
    encode: function (c, band, env) {
      if (band.nested) {
        var exact;
        try { exact = c.toBeaf({ maxNest: band.maxNest }); } catch (e) { return null; }
        return exact.replace(/,/g, band.separator).replace(/\{/g, env.lbrace).replace(/\}/g, env.rbrace);
      }
      // no digit grouping inside an array: the comma is the entry separator
      if (isPlain(c)) return env.lbrace + CODECS.plain.encode(c, band, { group: null, decimal: env.decimal, groupMark: "" }) + env.rbrace;
      var co = bandCoordinate(c, band);
      if (!co) return null;
      var h = heightText(co.height, band, env);
      return env.lbrace + "10" + band.separator + h + (co.level === 1 ? "" : band.separator + co.level) + env.rbrace;
    },
    decode: function (t, band) {
      if (t.charAt(0) !== "{" || t.charAt(t.length - 1) !== "}") return null;
      var sep = band && band.separator ? band.separator.trim() : ",";
      var s = sep !== "," ? t.split(sep).join(",") : t;
      var v = Core.fromBeaf(s);
      return v.isNaN() ? null : v;
    }
  };

  // Letters. band.table: "psicubed" (E F G H J K L M N, PsiCubed2's rules) or
  // "metanum" (E..Z as 1..22 arrows, the base library's single letters).
  // band.form: "lazy" (H3.477) | "binary" (3.000H3, mantissa × letter).
  var METANUM_LETTERS = "EFGHIJKLMNOPQRSTUVWXYZ";
  CODECS.letters = {
    encode: function (c, band, env) {
      var letter, arg, diagonal = false;
      if (band.table === "psicubed") {
        var p = psiCoordinate(c);
        if (!p) return null;
        letter = p.letter; arg = p.arg; diagonal = letter === "J" || letter === "M";
      } else {
        var co = arrowCoordinate(c);
        if (!co) return null;
        co = canonicalArrow(co);
        if (co.level > METANUM_LETTERS.length) return null;
        letter = METANUM_LETTERS.charAt(co.level - 1); arg = co.height;
      }
      // N has no mantissa form upstream (its decimal point is already a separator)
      if (band.form !== "binary" || letter === "N") {
        var argText = numberText(arg, band.digits, env);
        if (letter !== "N" && readNumber(canonNum(argText, env)) >= 10) {
          var nextLetter = band.table === "psicubed"
            ? (letter === "F" ? "G" : letter === "G" ? "H" : letter === "H" ? "J" : null)
            : (letter >= "F" && letter < "Z" ? String.fromCharCode(letter.charCodeAt(0) + 1) : null);
          if (nextLetter) {
            var promotedArg = band.table === "psicubed" && letter === "H" ? 4 : 2;
            return env.letter(nextLetter) + numberText(promotedArg, band.digits, env);
          }
        }
        return env.letter(letter) + argText;
      }
      // binary: m·X·n with X(n + log10 m), or X(n + log5(m/2)) on a diagonal letter
      var n = Math.floor(arg + 1e-12), f = Math.max(0, arg - n);
      var m = diagonal ? 2 * Math.pow(5, f) : Math.pow(10, f);
      var mText = numberText(m, band.digits, env);
      if (readNumber(canonNum(mText, env)) >= 10) { mText = numberText(diagonal ? 2 : 1, band.digits, env); n += 1; }
      return mText + env.letter(letter) + n;
    },
    decode: function (t, band) {
      var set = band.table === "psicubed" ? "EFGHJKLMN" : METANUM_LETTERS;
      var m = new RegExp("^(" + NUM + ")?([" + set + "])(" + NUM + ")$").exec(t);
      if (!m) return null;
      var arg = readNumber(m[3]);
      if (m[1] !== undefined) {
        var mant = readNumber(m[1]);
        var diag = band.table === "psicubed" && (m[2] === "J" || m[2] === "M");
        arg += diag ? Math.log(mant / 2) / LOG5 : Math.log10(mant);
      }
      if (band.table === "psicubed") return psiLetterValue(m[2], arg);
      var L = METANUM_LETTERS.indexOf(m[2]) + 1;
      return L === 1 ? Core.TEN.pow(arg) : Core.arrow(Core.TEN, L, arg);
    }
  };

  // The base library's letter engine (format-metanum.js): every level the
  // library has. Its text does not always read back, so it is the last resort.
  CODECS.engine = {
    lossy: true,
    encode: function (c, band, env) {
      if (!Letter) return c.toString();
      var opts = Letter.FORMAT_OPTIONS, saved = {}, k, p = band.digits.fixed !== undefined ? band.digits.fixed : Math.max(0, band.digits.sig - 1);
      var over = { decimalPlaces: p, sciDecimalPlaces: p, singleLetterDigits: p, multiLetterDigits: p };
      for (k in over) { saved[k] = opts[k]; opts[k] = over[k]; }
      try {
        var out = Letter.format(c, p);
        if (env && (env.decimal !== "." || env.groupMark !== ",")) {
          out = out.replace(/,/g, "\u0000").replace(/\./g, env.decimal).replace(/\u0000/g, env.groupMark);
        }
        return out;
      } finally { for (k in saved) opts[k] = saved[k]; }
    },
    decode: function (t) {
      var v;
      try { v = new Core(t.replace(/(\d),(?=\d)/g, "$1")); } catch (e) { return null; }
      return v.isNaN() || (v.eq(0) && !/^0(\.0*)?$/.test(t)) ? null : v;
    }
  };

  // ── defineNotation ────────────────────────────────────────────────────────
  var DEFAULT_SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
  var DEFAULT_BANDS = [
    { below: 1e6, codec: "plain" },
    { below: "ee10", codec: "scientific" },          // ee10 = F3: the next band prints its own edge exactly
    { codec: "letters", table: "psicubed" },      // no bound: it hands over when a value is past N
    { codec: "engine" }
  ];

  function defineNotation(userConfig) {
    var cfg = userConfig || {};
    var output = cfg.output || "plain";                 // "plain" | "unicode" | "latex"
    var baseDigits = digitSpec(cfg.digits, { sig: 4, trim: false, round: "nearest" });
    var env = {
      output: output,
      decimal: cfg.decimal || ".",
      groupMark: cfg.group === false ? "" : ((cfg.group && cfg.group.mark) || ","),
      group: cfg.group === false ? null : {
        size: (cfg.group && cfg.group.size) || 3,
        minDigits: (cfg.group && cfg.group.minDigits) || 5
      }
    };
    if (output === "latex" && env.group && env.groupMark === ",") env.groupOut = "{,}";
    var superOn = cfg.superscript === undefined ? output === "unicode" : !!cfg.superscript;
    env.times = cfg.times !== undefined ? cfg.times :
      (output === "latex" ? " \\times " : output === "unicode" ? "×" : "x");
    env.hash = output === "latex" ? "\\#" : "#";
    env.lbrace = output === "latex" ? "\\{" : "{";
    env.rbrace = output === "latex" ? "\\}" : "}";
    env.letter = function (l) { return l; };
    env.arrows = function (n) {
      var one = output === "latex" ? "\\uparrow" : output === "unicode" ? "↑" : "^", o = "";
      for (var i = 0; i < n; i++) o += one;
      return output === "latex" ? " " + o + " " : o;
    };
    // base^exponent; `simple` = the exponent is a signed integer
    env.power = function (expText, simple) {
      if (output === "latex") return "^{" + expText + "}";
      if (output === "unicode" && superOn && simple) {
        var sup = superscript(expText.split(env.groupMark || "\u0000").join(""));
        if (sup) return sup;
      }
      return simple ? "^" + expText : "^(" + expText + ")";
    };

    // bands
    var bands = (cfg.bands || DEFAULT_BANDS).map(function (b) {
      var o = {}, k;
      for (k in b) o[k] = b[k];
      if (!CODECS[o.codec]) throw new Error("defineNotation: unknown codec '" + o.codec + "'");
      o.bound = boundOf(o.below);
      o.digits = digitSpec(o.digits, baseDigits);
      if (o.codec === "scientific") {
        o.style = o.style || "e";
        o.mantissa = o.mantissa === false ? false : digitSpec(o.mantissa, o.digits);
        var ex = o.exponent || {};
        o.exponent = { group: !!ex.group, plus: !!ex.plus, nestFrom: ex.nestFrom === undefined ? 1e15 : ex.nestFrom };
      }
      if (o.codec === "suffix") {
        o.suffixes = o.suffixes || DEFAULT_SUFFIXES;
        o.space = o.space === true ? " " : (o.space || "");
      }
      if (o.codec === "arrow") { o.style = o.style || "braces"; o.maxArrows = o.maxArrows || 4; }
      if (o.codec === "beaf") {
        o.separator = o.separator === undefined ? (env.decimal === "," ? "; " : ", ") : o.separator;
        if (o.separator.trim() === env.decimal) throw new Error("defineNotation: beaf separator cannot equal decimal mark '" + env.decimal + "'");
        o.maxNest = o.maxNest === undefined ? 4 : o.maxNest;
      }
      if (o.codec === "letters") { o.table = o.table || "psicubed"; o.form = o.form || "lazy"; }
      return o;
    });

    // values below 1
    var sm = cfg.small || {};
    var small = {
      style: sm.style || "auto",                         // "auto" | "decimal" | "scientific" | "reciprocal"
      decimalUntil: sm.decimalUntil === undefined ? 1e-4 : sm.decimalUntil,
      scientificUntil: boundOf(sm.scientificUntil === undefined ? "1e-1000000" : sm.scientificUntil),
      reciprocal: sm.reciprocal || (output === "latex" ? "\\frac{1}{#}" : "1/#"),
      digits: digitSpec(sm.digits, baseDigits)
    };
    var sciBand = null;
    bands.forEach(function (b) { if (!sciBand && b.codec === "scientific") sciBand = b; });
    if (!sciBand) {
      sciBand = { codec: "scientific", style: "e", digits: baseDigits, mantissa: baseDigits, exponent: { group: false, plus: false, nestFrom: 1e15 } };
    }
    var words = {
      nan: (cfg.words && cfg.words.nan) || "NaN",
      infinity: (cfg.words && cfg.words.infinity) || (output === "latex" ? "\\infty" : output === "unicode" ? "∞" : "Infinity"),
      negative: (cfg.words && cfg.words.negative) || "-#"
    };

    function outText(t) { return env.groupOut ? t.replace(/(\d),(?=\d{3})/g, "$1" + env.groupOut) : t; }

    function formatPositive(c, trace) {
      for (var i = 0; i < bands.length; i++) {
        var b = bands[i];
        if (b.bound && !c.lt(b.bound)) continue;
        var t = CODECS[b.codec].encode(c, b, env);
        if (t !== null && t !== undefined) { if (trace) trace.band = i; return t; }
      }
      return c.toString();
    }
    function formatSmall(c, trace) {
      // c is in (0,1); r = 1/c is above 1
      var r = c.rec(), style = small.style;
      if (style === "auto") {
        if (isPlain(c) && plainValue(c) >= small.decimalUntil) style = "decimal";
        else if (c.gte(small.scientificUntil)) style = "scientific";
        else style = "reciprocal";
      }
      if (style === "decimal" && isPlain(c)) {
        if (trace) trace.band = "small.decimal";
        return numberText(plainValue(c), small.digits, env);
      }
      if (style === "scientific" || style === "decimal") {
        var t = CODECS.scientific.encode(r, sciBand, env, true);
        if (t !== null) { if (trace) trace.band = "small.scientific"; return t; }
      }
      if (trace) trace.band = "small.reciprocal";
      var inner = formatPositive(r, null);
      var bare = /^[\w.,]+$/.test(inner) || small.reciprocal.indexOf("{#}") !== -1 || /^\{.*\}$/.test(inner);
      return small.reciprocal.replace("#", bare || small.reciprocal.indexOf("(") !== -1 ? inner : "(" + inner + ")");
    }
    function formatCore(c, trace) {
      if (c.isNaN()) return words.nan;
      var neg = c.sign < 0;
      var a = neg ? c.neg() : c;
      var t;
      if (a.isInfinite()) t = words.infinity;
      else if (a.eq(0)) t = "0";
      else if (a.lt(1)) t = formatSmall(a, trace);
      else t = formatPositive(a, trace);
      if (neg && /^\{?0(?:[.,]0+)?\}?$/.test(t)) return t;
      return neg ? words.negative.replace("#", t) : t;
    }
    env.format = function (c) { return formatCore(c, null); };

    function parsePositive(t, trace) {
      var seen = {};
      for (var i = 0; i < bands.length; i++) {
        // One try per decoder. The scientific one ignores the band's style and calls back
        // here for a nested exponent: a second try per level made unreadable text take
        // twice as long with every nested "e".
        var b = bands[i], key = b.codec === "scientific" ? b.codec : b.codec + "|" + (b.table || "") + "|" + (b.style || "");
        if (seen[key]) continue;
        seen[key] = true;
        var v = CODECS[b.codec].decode(t, b, env);
        if (v !== null && v !== undefined && !v.isNaN()) { if (trace) trace.band = i; return v; }
      }
      // scientific is also what small values are written in
      if (seen.scientific) return null;
      var s = CODECS.scientific.decode(t, sciBand, env);
      if (s && !s.isNaN()) { if (trace) trace.band = "small.scientific"; return s; }
      return null;
    }
    function parseCore(text, trace) { return parseCanonical(canonicalText(text, env), trace); }
    // t is canonical text already, as are the parts of it the decoders pass back
    // (converting twice read the "." of "e3,162e15" as a group mark when decimal is ",").
    var parseDepth = 0;
    function parseCanonical(t, trace) {
      if (parseDepth >= 100) return null;
      parseDepth++;
      try {
        if (t === words.nan || t === "NaN") return Core.NaN.clone();
        var neg = false;
        if (t.charAt(0) === "-") { neg = true; t = t.slice(1).trim(); }
        else if (/^\(.*\)$/.test(t) && words.negative === "(#)") { neg = true; t = t.slice(1, -1); }
        var out;
        if (t === "Infinity" || t === canonicalText(words.infinity, env)) out = Core.POSITIVE_INFINITY.clone();
        else {
          var rec = false;
          var rm = /^1 ?\/ ?\((.*)\)$/.exec(t) || /^1 ?\/ ?(.+)$/.exec(t);
          if (rm) { rec = true; t = rm[1].trim(); }
          else if (/\)(?:⁻¹|\^-1)$/.test(t) && t.charAt(0) === "(") { rec = true; t = t.replace(/^\((.*)\)(?:⁻¹|\^-1)$/, "$1"); }
          else if (/⁻¹$/.test(t)) { rec = true; t = t.slice(0, -2); }
          out = parsePositive(t, trace);
          if (out === null) return null;
          if (rec) out = out.rec();
        }
        return neg ? out.neg() : out;
      } finally {
        parseDepth--;
      }
    }
    env.parseCore = function (t) { return parseCanonical(t.trim(), null); };

    function format(x) { return outText(formatCore(toCore(x), null)); }
    function parse(text) {
      var c = parseCore(text, null);
      if (c === null) throw new Error("notation.parse: cannot read '" + text + "'");
      return fromCore(c);
    }

    // The ladder check() walks: every size class, band edges included.
    function ladder() {
      var L = [];
      [1, 1.5, 9.999, 10, 42, 999.5, 1000, 12345.678, 999999, 1e6, 1234567, 9.9996e8, 1e9, 6.02e23, 1e33, 1e100, 1.797e308]
        .forEach(function (v) { L.push(new Core(v)); });
      ["1e1000", "3.5e123456", "1e1000000", "ee9", "ee15.5", "eee6", "eeee100"].forEach(function (s) { L.push(new Core(s)); });
      [[2, 5.3], [2, 9.99], [2, 10], [2, 100], [2, 1e6], [3, 2.5], [3, 3], [3, 4], [3, 9.5], [3, 100], [4, 2.36], [4, 3.3], [4, 10],
       [5, 3], [6, 4], [7, 9.9], [10, 10], [15, 3.3], [22, 10], [30, 5], [100, 10], [1000, 7]]
        .forEach(function (p) { L.push(Core.arrow(Core.TEN, p[0], p[1])); });
      L.push(new Core("GGFF10"), new Core("FE100"));
      [Core.TEN.expande(3), Core.TEN.expande(11), Core.BEAF(10, 3, 2, 2), Core.BEAF(10, 3, 3, 2), Core.BEAF(10, 10, 4, 2),
       Core.BEAF(10, 3, 1, 3), Core.BEAF(10, 10, 7, 6)].forEach(function (v) { L.push(v); });
      // every band edge, where a coarse upper band can read back into the lower one
      bands.forEach(function (b) { if (b.bound) L.push(b.bound); });
      L.sort(function (p, q) { return p.cmp(q); });
      L = L.filter(function (v, i) { return i === 0 || !v.eq(L[i - 1]); });
      var small = [0.5, 0.123456, 0.001, 1.5e-7, 1e-300].map(function (v) { return new Core(v); });
      small.push(new Core("1e-5000"), new Core("F100").rec());
      return { up: L, small: small };
    }

    // Formats each ladder value, parses the text and formats again.
    //   fixed point   format(parse(format(x))) === format(x)
    //   order         parse(format(x)) never decreases along the ladder
    //   codec         the text is read by the band that wrote it
    // Text from a lossy codec (the engine band) is reported under `unreadable`
    // and does not fail the check: that band is the fallback, not a promise.
    function check(extra) {
      var lad = ladder(), failures = [], unreadable = [], n = 0, prev = null, prevText = null;
      function one(c, ordered) {
        n++;
        var tw = {}, tr = {}, text, back, again;
        try {
          text = formatCore(c, tw);
          var lossyBand = typeof tw.band === "number" && CODECS[bands[tw.band].codec].lossy;
          back = parseCore(outText(text), tr);
          if (back === null) {
            (lossyBand ? unreadable : failures).push({ value: c.toString(), text: text, problem: "does not parse" });
            return;
          }
          again = formatCore(back, null);
        } catch (e) {
          failures.push({ value: c.toString(), text: text, problem: "throws: " + e.message });
          return;
        }
        var lossy = typeof tw.band === "number" && CODECS[bands[tw.band].codec].lossy;
        if (again !== text && lossy) unreadable.push({ value: c.toString(), text: text, problem: "reads back as " + again });
        if (again !== text && !lossy) failures.push({ value: c.toString(), text: text, problem: "reads back as " + again });
        if (tw.band !== tr.band && typeof tw.band === "number" && !lossy) {
          var sameCodec = typeof tr.band === "number" && bands[tr.band].codec === bands[tw.band].codec;
          if (!sameCodec && !back.eq(c) && again !== text) failures.push({ value: c.toString(), text: text, problem: "written by band " + tw.band + ", read by band " + tr.band });
        }
        if (ordered) {
          if (prev !== null && back.lt(prev) && !lossy) failures.push({ value: c.toString(), text: text, problem: "orders below the previous value (" + prevText + ")" });
          prev = back; prevText = text;
        }
      }
      lad.up.forEach(function (c) { one(c, true); });
      lad.small.forEach(function (c) { one(c, false); one(c.neg(), false); });
      lad.up.slice(0, 12).forEach(function (c) { one(c.neg(), false); });
      (extra || []).forEach(function (v) { one(toCore(v), false); });
      return { ok: failures.length === 0, checked: n, failures: failures, unreadable: unreadable };
    }

    function describe() {
      return bands.map(function (b, i) {
        var sample = null, lad = ladder().up;
        for (var k = 0; k < lad.length && sample === null; k++) {
          var tw = {}, t = formatCore(lad[k], tw);
          if (tw.band === i && k > 3) sample = outText(t);
        }
        return { band: i, codec: b.codec, below: b.below === undefined ? "(no limit)" : String(b.below), sample: sample };
      });
    }

    return { format: format, parse: parse, check: check, describe: describe, config: cfg };
  }

  var api = {
    defineNotation: defineNotation,
    codecs: CODECS,
    // exposed for tests and for building other codecs
    psiCoordinate: function (x) { return psiCoordinate(toCore(x)); },
    psiLetterValue: function (letter, arg) { return psiLetterValue(letter, arg); },
    arrowCoordinate: function (x) { return arrowCoordinate(toCore(x)); },
    canonicalText: canonicalText
  };
  if (hasRequire) module.exports = api;
  else globalScope.MetaNumNotation = api;
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
