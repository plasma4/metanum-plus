/**
 * MetaNum+ Ordinals & Hierarchy Readings Module (`metanum-ordinals.js`).
 *
 * Supports:
 *   1. FGH (`f_α(n)`), Hardy Hierarchy (`H_α(n)`), and SGH (`g_α(n)`) readings
 *      of any `MetaNum` up to ε₀.
 *   2. Three rendering styles:
 *        - 'ascii'   : w, w^2, w^w, e_0, f_{w+1}(10)
 *        - 'unicode' : ω, ω², ω^ω, ε₀, f_{ω+1}(10)
 *        - 'latex'   : \omega, \omega^{2}, \omega^{\omega}, \varepsilon_0, f_{\omega+1}(10)
 *   3. Ordinal Markup / Ordinal Pringles hereditary base-b `maximize(ord, over, base)`
 *      and `hereditaryOrdinal(n, base, style)`.
 */
(function (globalScope) {
  "use strict";

  var MetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-plus.js")
      : globalScope.MetaNum;

  var SUP_DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  function toSuperscript(n) {
    var s = String(n);
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var d = s.charCodeAt(i) - 48;
      out += d >= 0 && d <= 9 ? SUP_DIGITS[d] : s[i];
    }
    return out;
  }

  function syms(style) {
    if (style === "latex") {
      return {
        omega: "\\omega",
        eps0: "\\varepsilon_0",
        mul: "\\cdot ",
        pow: function (base, exp) { return base + "^{" + exp + "}"; },
        sub: function (fn, idx) { return fn + "_{" + idx + "}"; }
      };
    }
    if (style === "ascii") {
      return {
        omega: "w",
        eps0: "e_0",
        mul: "*",
        pow: function (base, exp) { return base + "^" + (String(exp).length > 1 ? "(" + exp + ")" : exp); },
        sub: function (fn, idx) { return fn + "_{" + idx + "}"; }
      };
    }
    // default: 'unicode'
    return {
      omega: "ω",
      eps0: "ε₀",
      mul: "·",
      pow: function (base, exp) {
        if (/^\d+$/.test(String(exp))) return base + toSuperscript(exp);
        return base + "^" + (String(exp).length > 1 ? "(" + exp + ")" : exp);
      },
      sub: function (fn, idx) { return fn + "_{" + idx + "}"; }
    };
  }

  // Format a single MetaNum ordinal row [count, c1, c2, ..., ck] as CNF term
  function formatOrdinalRow(row, S) {
    var count = row[0] || 1;
    var deg = row.length - 1; // index 1..deg are exponents of ω
    var terms = [];
    for (var p = deg; p >= 1; p--) {
      var c = row[p] || 0;
      if (c <= 0) continue;
      if (p === 1) {
        terms.push(String(c));
      } else if (p === 2) {
        terms.push(c === 1 ? S.omega : S.omega + S.mul + c);
      } else {
        var wp = S.pow(S.omega, p - 1);
        terms.push(c === 1 ? wp : wp + S.mul + c);
      }
    }
    var ord = terms.length > 0 ? terms.join("+") : "1";
    if (count > 1) return ord + S.mul + count;
    return ord;
  }

  function wrapTower(innerOrd, layer, S) {
    if (layer <= 0) return innerOrd;
    if (layer >= 10) {
      return S.eps0;
    }
    var cur = innerOrd;
    for (var i = 0; i < layer; i++) {
      cur = S.pow(S.omega, cur);
    }
    return cur;
  }

  /**
   * Extract a readable FGH / Hardy / SGH ordinal description for a MetaNum.
   *
   * Options:
   *   hierarchy : 'fgh' | 'hh' | 'sgh' (default: 'fgh')
   *   style     : 'unicode' | 'ascii' | 'latex' (default: 'unicode')
   *   base      : number (default: 10)
   */
  function formatHierarchy(x, options) {
    var opts = options || {};
    var hierarchy = opts.hierarchy || "fgh";
    var style = opts.style || "unicode";
    var base = opts.base !== undefined ? opts.base : 10;
    var S = syms(style);
    var m = MetaNum.fromValue_noAlloc(x);

    if (m.isNaN()) return "NaN";
    if (m.isInfinite()) return m.isNegative() ? "-Infinity" : "Infinity";

    var fnSym = hierarchy === "hh" ? "H" : hierarchy === "sgh" ? "g" : "f";
    var core = m.toCore();
    var ordExpr;
    var argExpr = String(base);

    if (core.layer > 0) {
      if (core.layer >= 20) {
        ordExpr = S.eps0;
        argExpr = String(Math.floor(core.layer));
      } else {
        var topRow = core.array.length > 1 ? core.array[core.array.length - 1] : null;
        var inner = topRow ? formatOrdinalRow(topRow, S) : S.omega;
        ordExpr = wrapTower(inner, core.layer, S);
      }
    } else if (core.array.length > 1) {
      var top = core.array[core.array.length - 1];
      ordExpr = formatOrdinalRow(top, S);
    } else {
      var r0 = core.array[0];
      var highest = r0.length - 1;
      while (highest > 0 && !r0[highest]) highest--;
      if (highest === 0) {
        ordExpr = "0";
        argExpr = String(Math.round(r0[0]));
      } else if (highest === 1 && r0[1] === 1) {
        ordExpr = "2";
        argExpr = String(Math.round(r0[0]));
      } else if (highest === 1 && r0[1] >= 2) {
        // Tetration (F-level): r0 = [mag, eLayer], height ≈ eLayer + slog10(mag)
        var ms = 0, cur = r0[0];
        if (cur > 1) {
          while (cur >= 10) { cur = Math.log10(cur); ms++; }
          ms += Math.log10(cur);
        }
        ordExpr = hierarchy === "hh" ? S.pow(S.omega, 3) : "3";
        argExpr = String(Math.round(r0[1] + ms));
      } else {
        // Finite arrow level k (r0[highest] at index highest >= 2): FGH f_{highest+2}(n)
        var k = highest + 2;
        ordExpr = hierarchy === "hh" ? S.pow(S.omega, k) : String(k);
        argExpr = String(Math.round((r0[highest] || 0) + 2));
      }
    }

    // SGH note: g_{ε_0}(n) ≈ f_ω(n), so SGH displays the corresponding SGH index
    var prefix = m.isNegative() ? "-" : "";
    return prefix + S.sub(fnSym, ordExpr) + "(" + argExpr + ")";
  }

  // ── Ordinal Markup / Ordinal Pringles: Hereditary Base-b & Maximize ─────
  /**
   * Perform Ordinal Markup's "Maximize" base-b carry:
   * Absorbs `over` into `ord` whenever `ord % base === base - 1` or `over >= base`.
   */
  function maximize(ord, over, base) {
    var b = Math.max(2, Math.floor(base || 10));
    var o = Math.max(0, Math.floor(ord || 0));
    var ov = Math.max(0, Math.floor(over || 0));
    if (ov === 0) return { ord: o, over: 0, carried: false };
    var carried = false;
    if (o % b === b - 1 && ov >= 1) {
      // Classic Ordinal Markup carry: (b-1) + over collapses into next base-b power
      var steps = Math.floor((ov + (b - 1)) / b);
      o += steps;
      ov = (ov + (b - 1)) % b;
      carried = true;
    } else if (ov >= b) {
      var full = Math.floor(ov / b);
      o += full * b;
      ov = ov % b;
      carried = true;
    }
    return { ord: o, over: ov, carried: carried };
  }

  /**
   * Render a non-negative integer `n` in hereditary base-b Cantor Normal Form
   * (replacing `b` with ω, recursively in exponents).
   */
  function hereditaryOrdinal(n, base, style) {
    var b = Math.max(2, Math.floor(base || 10));
    var S = syms(style || "unicode");
    var val = Math.max(0, Math.floor(n));
    if (val === 0) return "0";

    var terms = [];
    var exp = 0;
    var tmp = val;
    while (tmp > 0) {
      var digit = tmp % b;
      if (digit > 0) {
        if (exp === 0) {
          terms.push(String(digit));
        } else if (exp === 1) {
          terms.push(digit === 1 ? S.omega : S.omega + S.mul + digit);
        } else {
          var expStr = exp >= b ? hereditaryOrdinal(exp, b, style) : String(exp);
          var wPow = S.pow(S.omega, expStr);
          terms.push(digit === 1 ? wPow : wPow + S.mul + digit);
        }
      }
      tmp = Math.floor(tmp / b);
      exp++;
    }
    terms.reverse();
    return terms.join("+");
  }

  var api = {
    formatHierarchy: formatHierarchy,
    maximize: maximize,
    hereditaryOrdinal: hereditaryOrdinal
  };

  MetaNum.prototype.toHierarchy = function (opts) { return formatHierarchy(this, opts); };
  MetaNum.formatHierarchy = formatHierarchy;
  MetaNum.maximize = maximize;
  MetaNum.hereditaryOrdinal = hereditaryOrdinal;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumOrdinals = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
