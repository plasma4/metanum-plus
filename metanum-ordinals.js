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

  // the letter engine finds the level of a value (a global with plain <script> tags)
  var Letter = null;
  if (typeof module !== "undefined" && module.exports) {
    try { Letter = require("./format-metanum.js"); } catch (e) { Letter = null; }
  }
  /* global ordinalPosition, leadingLevel */
  function letterEngine() { return Letter || (typeof leadingLevel === "function" ? { leadingLevel: leadingLevel, ordinalPosition: ordinalPosition } : null); }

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
    return terms.length > 0 ? terms.join("+") : "1";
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

    // Below 1 the core holds the reciprocal, which was printed as if it were the value.
    if (!m.isZero() && m.abs().lt(1)) {
      return (m.isNegative() ? "-" : "") + "1/" + formatHierarchy(m.abs().rec(), options);
    }

    var fnSym = hierarchy === "hh" ? "H" : hierarchy === "sgh" ? "g" : "f";
    var core = m.toCore();
    var ordExpr;
    var argExpr = String(base);

    if (core.layer > 0) {
      if (core.layer >= 10) {
        ordExpr = S.eps0;
        argExpr = String(Math.floor(core.layer));
      } else {
        // one number for the level: 11.3 on one ω is ω^(ω+1)·2
        var place = letterEngine() ? letterEngine().ordinalPosition(core.abs()) : null, index = place ? Math.max(1, place.index) : 10;
        var power = Math.floor(index + 1e-9), times = Math.floor(Math.pow(10, Math.max(0, index - power)) + 1e-9);
        ordExpr = wrapTower(S.pow(S.omega, hereditaryOrdinal(power, 10, style)) + (times > 1 ? S.mul + times : ""), core.layer - 1, S);
        if (hierarchy === "hh" && ordExpr !== S.eps0) ordExpr = S.pow(S.omega, ordExpr); // (ω^ε₀ is ε₀)
      }
    } else if (core.array.length > 1) {
      var top = core.array[core.array.length - 1], lead = letterEngine() ? letterEngine().leadingLevel(core.abs()) : null;
      // f_α applied several times is one f_{α+1}: 10{ω+1}10 is f_{ω+1}(10) (it was "f_{ω·8}(10)")
      if (lead !== null) { // 10{ω+1}3 is stored as 10{ω}10{ω}10
        // (close to 2 the decimals are what tells it from f_α(10))
        var rest = core.array.length === 2 && core.array[0].length === 1 ? core.array[0][0] : Infinity;
        if (lead.x === 10 && top[0] === 1 && rest > 10 && top.slice(1).join() === lead.level.join()) {
          // applied to something that 10 does not show: to that number, or f_α(f_α(10)) at least
          lead = rest < 1e15 ? { level: lead.level, x: rest } : { level: [lead.level[0] + 1].concat(lead.level.slice(1)), x: 2.0001 };
        }
        argExpr = String(lead.x < 3 && lead.x % 1 ? Number(lead.x.toFixed(4)) : Math.min(Math.round(lead.x), 9007199254740991));
        top = [1].concat(lead.level);
      } else if (top[0] > 1) {
        argExpr = String(Math.min(top[0], 9007199254740989) + 2);
        top = top.slice();
        top[1] += 1;
      }
      ordExpr = formatOrdinalRow(top, S);
      if (hierarchy === "hh") ordExpr = S.pow(S.omega, ordExpr);
    } else {
      var r0 = core.array[0];
      var highest = r0.length - 1;
      while (highest > 0 && !r0[highest]) highest--;
      if (highest === 0) {
        // f_0(n) is n + 1, H_0(n) is n
        if (hierarchy === "fgh" && m.isZero()) return "0";
        ordExpr = "0";
        argExpr = String(Math.round(r0[0]) - (hierarchy === "fgh" ? 1 : 0));
      } else if (highest === 1 && r0[1] === 1) {
        ordExpr = hierarchy === "hh" ? S.pow(S.omega, 2) : "2";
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
    if (ov === 0 || !isFinite(o) || !isFinite(ov)) return { ord: o, over: ov, carried: false };
    var carried = false;
    if (o % b === b - 1 && ov >= 1) {
      o += 1;
      ov -= 1;
      carried = true;
    }
    if (ov >= b) {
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
    var num = n && typeof n.toNumber === "function" ? n.toNumber() : Number(n);
    if (!isFinite(num)) return isNaN(num) ? "NaN" : num < 0 ? "-Infinity" : "Infinity";
    var b = Math.max(2, Math.floor(base || 10));
    var S = syms(style || "unicode");
    var val = Math.max(0, Math.floor(num));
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

  /**
   * Parse an FGH (`f_α(n)`), Hardy (`H_α(n)`), or SGH (`g_α(n)`) string in
   * ASCII, Unicode, or LaTeX back into a `MetaNum`.
   *
   * Supported examples:
   *   - `f_{0}(42)`                     -> 43, and `H_{0}(42)` -> 42
   *   - `f_{2}(500)`                    -> 1e500
   *   - `f_{3}(100)` / `H_{ω³}(100)`    -> F100
   *   - `f_{4}(10)`  / `H_{\omega^{4}}(10)` -> 10{3}10 (G-level)
   *   - `f_{ω}(10)`  / `f_{w}(10)`      -> 10{ω}10 (aperiote)
   *   - `f_{ω+1}(10)` / `f_{\omega+1}(10)` -> 10{ω+1}10 (expande)
   *   - `f_{ω^2}(10)` / `f_{ω²}(10)`    -> CoreMetaNum([[10], [1, 0, 1]])
   *   - `f_{ε₀}(99)` / `f_{e_0}(99)` / `f_{\varepsilon_0}(99)` -> 1ε99
   */
  function normalizeOrdinalInput(raw) {
    var s = String(raw || "").trim();
    // Convert LaTeX and Unicode symbols to canonical ASCII form
    s = s.replace(/\\varepsilon_?\{?0\}?|ε₀|ε_0|e_0/g, "e0");
    s = s.replace(/\\omega|ω/g, "w");
    s = s.replace(/\\cdot\s*|·/g, "*");
    // Convert Unicode superscripts to ^digits
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function (m) {
      var digits = "";
      for (var i = 0; i < m.length; i++) {
        var idx = SUP_DIGITS.indexOf(m[i]);
        digits += idx >= 0 ? String(idx) : m[i];
      }
      return "^" + digits;
    });
    // Strip braces around exponents like w^{3} -> w^3
    for (var braces = /\^\{([^{}]+)\}/g; s.search(braces) >= 0;) s = s.replace(braces, "^($1)");
    s = s.replace(/\s+/g, "");
    return s;
  }

  // α of ω^α, where that is the whole ordinal: "w^w" and "w^(w+1)", not "w^w+1" or "w^w*2". Null elsewhere, and for an α below ω.
  function towerExponent(ord) {
    if (!/^w\^\(?w/.test(ord)) return null;
    for (var depth = 0, i = 2; i < ord.length; i++) {
      if (ord[i] === "(") depth++;
      else if (ord[i] === ")") { if (--depth === 0 && ord[2] === "(" && i < ord.length - 1) return null; }
      else if (depth === 0 && /[+*]/.test(ord[i])) return null;
    }
    return ord[2] === "(" ? ord.slice(3, -1) : ord.slice(2);
  }
  function termsOf(ord) {
    for (var terms = [], depth = 0, from = 0, i = 0; i <= ord.length; i++) {
      if (i === ord.length || ord[i] === "+" && depth === 0) { terms.push(ord.slice(from, i)); from = i + 1; }
      else if (ord[i] === "(") depth++; else if (ord[i] === ")") depth--;
    }
    return terms;
  }
  // "w^2*3+w+4" as [4, 1, 3]; null from ω^ω on, and past what a row holds
  function levelOf(ord) {
    for (var level = [], terms = termsOf(ord), i = 0; i < terms.length; i++) {
      var t = /^(?:(\d+)|w(?:\^\(?(\d+)\)?)?(?:\*(\d+))?)$/.exec(terms[i]), slot = t ? t[1] !== undefined ? 0 : Number(t[2] || 1) : Infinity;
      if (slot + 1 >= MetaNum.Core.maxCols) return null;
      while (level.length <= slot) level.push(0);
      level[slot] += Number(t[1] !== undefined ? t[1] : t[3] || 1);
    }
    while (level.length && !level[level.length - 1]) level.pop();
    return level.length > 1 ? level : null;
  }
  // 10{level}n for f_α(n). Between two whole n a limit takes the step to the next one, 10{ω}2.9 as 10{3}2.9, and a successor is read as
  // the letters read it.
  function applyLevel(level, n) {
    var Core = MetaNum.Core, x = n.toNumber();
    if (!(x % 1) || !isFinite(x)) return MetaNum.fromCore(Core._hyperopFromOrdinal(Core.TEN, n.toCore(), level));
    if (x < 1) return MetaNum.TEN.pow(n);
    level = level.slice();
    for (var k = 1; level[0] === 0;) {
      for (k = 1; !level[k];) k++;
      level[k]--;
      level[k - 1] = Math.floor(x) + 1;
    }
    while (level.length > 1 && !level[level.length - 1]) level.pop();
    if (level.length === 1) return MetaNum.TEN.arrow(level[0])(n);
    if (!MetaNum.parseNotation) return applyLevel(level, MetaNum.from(Math.floor(x))); // (without metanum-format.js)
    return MetaNum.parseNotation("10{" + level.map(function (c, e) { return !c ? "" : e ? "ω" + (e > 1 ? "^" + e : "") + "·" + c : String(c); }).filter(Boolean).reverse().join("+") + "}" + x);
  }
  // H_α(n) for a sum, its last term first: H_{α+3}(n) is H_α(n+3), H_{ω·2}(n) is 4n, and the others are f_k and f_α again and again
  function readHardySum(ord, n) {
    for (var terms = termsOf(ord), i = terms.length - 1; i >= 0; i--) {
      var t = /^(.+?)(?:\*(\d+))?$/.exec(terms[i]), c = t && t[2] ? Number(t[2]) : 1, e;
      if (!t || c < 1) return MetaNum.NaN;
      if (c === Infinity) return MetaNum.POSITIVE_INFINITY;
      if (/^\d+$/.test(t[1])) { n = n.add(Number(t[1]) * c); continue; }
      if (t[1] === "w" || t[1] === "w^1" || t[1] === "w^(1)") { n = n.mul(MetaNum.from(2).pow(c)); continue; }
      if ((e = /^w\^\(?(\d+)\)?$/.exec(t[1]))) {
        e = Number(e[1]);
        if (e === 0) { n = n.add(c); continue; }
        for (; c > 0 && !n.gte(1e10); c--) { // (10{k}1 is 10, and 10{k}2 is 10{k-1}10)
          var then = MetaNum.TEN.arrow(e - 1)(n);
          if (then.eq(n) || then.isNaN()) return then;
          n = then;
        }
        if (c > 0) n = MetaNum.fromCore(MetaNum.Core._repeatArrow(n.toCore(), e - 1, c)); // from here on it is a count
        continue;
      }
      if (towerExponent(t[1]) === null) return MetaNum.NaN;
      if (n.lt(1e15)) { n = parseHierarchy("H_{" + t[1] + "}(" + n.toNumber() + ")"); c--; }
      var level = levelOf(towerExponent(t[1]));
      if (level !== null) {
        for (; c > 0 && !n.isNaN(); c--) {
          var core = applyLevel(level, n).toCore(), top = core.array[core.array.length - 1];
          if (n.eq(MetaNum.fromCore(core))) break; // a higher level takes it in
          n = MetaNum.fromCore(core);
          if (c > 1 && core.layer === 0 && top.length === level.length + 1 && level.every(function (d, k) { return d === top[k + 1]; })) {
            core = core.clone();
            core.array[core.array.length - 1][0] += c - 1;
            n = MetaNum.fromCore(core.normalize());
            break;
          }
        }
        continue;
      }
      var least = parseHierarchy("H_{" + t[1] + "}(10)"); // takes in all that is less
      if (!/w\^\(?w/.test(towerExponent(t[1]))) { // f_{ω^20}(10) is the marker 10{ω^ω}20, and all of f_{ω^20} again and again is below 10{ω^ω}21
        if (least.isNaN() || n.lt(least)) n = least;
        continue;
      }
      if (c > 0 && n.lt(least)) { n = least; c--; }
      if (c > 0) n = MetaNum.hardy && MetaNum.createFormatter && !n.isNaN() ? MetaNum.createFormatter({ notation: "fgh" }).parse("f_{" + towerExponent(t[1]).replace(/w/g, "ω").replace(/\*/g, "·") + "}^" + c + "(" + n.toString() + ")") : MetaNum.NaN;
    }
    return n;
  }
  // An ordinal as a number, its digits read with ω as 10, and the ω's below it: ω^(ω+1) is 11 on one of them, and ω^ω·2 is log10(2·10^10)
  function readPosition(ord, base) {
    var inner = towerExponent(ord), at;
    if (inner !== null) { at = readPosition(inner, base); return { v: at.v, layers: at.layers + 1 }; }
    var parts = termsOf(ord).map(function (term) {
      var p = /^(?:(\d+)|w(?:\^\(?(\d+)\)?)?(?:\*(\d+))?)$/.exec(term);
      if (p) return { v: p[1] !== undefined ? Number(p[1]) : Math.pow(base, Number(p[2] || 1)) * Number(p[3] || 1), layers: 0 };
      var times = /^(.*)\*(\d+)$/.exec(term), front = times ? times[1] : term;
      if (towerExponent(front) === null) return { v: NaN, layers: 0 };
      var found = readPosition(front, base);
      return times && found.layers === 1 ? { v: found.v + Math.log10(Number(times[2])), layers: 1 } : found;
    }), first = parts[0];
    return parts.slice(1).reduce(function (sum, part) {
      if (isNaN(part.v) || part.layers > sum.layers) return { v: NaN, layers: sum.layers };
      if (sum.layers === 0) return { v: sum.v + part.v, layers: 0 };
      if (sum.layers > 1) return sum; // below its last digit
      return { v: sum.v + Math.log10(1 + (part.layers ? Math.pow(10, part.v - sum.v) : part.v / Math.pow(10, sum.v))), layers: 1 };
    }, first);
  }

  function parseHierarchy(str) {
    var raw = String(str || "").trim();
    var neg = false;
    if (raw.charAt(0) === "-") {
      neg = true;
      raw = raw.slice(1).trim();
    }
    if (raw === "NaN") return MetaNum.NaN;
    if (raw === "0") return MetaNum.ZERO;
    if (raw === "Infinity") return neg ? MetaNum.NEGATIVE_INFINITY : MetaNum.POSITIVE_INFINITY;

    if (/^1\s*\/\s*[fHg]_/.test(raw)) {
      var inverse = parseHierarchy(raw.replace(/^1\s*\/\s*/, "")).rec();
      return neg ? inverse.neg() : inverse;
    }

    // The argument is the last parenthesis; an ordinal may hold its own ("w^(10)").
    var m = raw.match(/^([fHg])_\{?(.+?)\}?\(([^()]+)\)$/);
    if (!m) return MetaNum.NaN;

    var fnSym = m[1];
    var ordRaw = normalizeOrdinalInput(m[2]);
    var argVal = Number(m[3].trim());
    if (!isFinite(argVal)) return MetaNum.NaN;

    var res;
    if (ordRaw === "e0") {
      // f_{ε₀}(n) -> layer = n
      res = MetaNum.fromCore(new MetaNum.Core([[10]], 1, Math.max(1, Math.floor(argVal))));
    } else if (/^\d+$/.test(ordRaw)) {
      var k = parseInt(ordRaw, 10);
      if (fnSym === "H") { // H_k(n) is n + k
        res = MetaNum.from(argVal).add(k);
      } else if (k === 0) {
        res = MetaNum.from(argVal).add(fnSym === "f" ? 1 : 0);
      } else if (k === 1) {
        res = MetaNum.from(argVal * 2);
      } else if (k === 2) {
        res = MetaNum.fromComponents(1, 1, argVal);
      } else if (k === 3) {
        res = MetaNum.TEN.tetr(argVal);
      } else {
        res = MetaNum.TEN.arrow(k - 1)(argVal);
      }
    } else {
      // Hardy H_{ω^k}(n) corresponds to FGH f_k(n)
      var hhMatch = fnSym === "H" ? ordRaw.match(/^w\^\(?(\d+)\)?$/) : null;
      if (hhMatch) {
        var hk = parseInt(hhMatch[1], 10);
        if (hk < 2) {
          res = hk ? MetaNum.from(argVal).mul(2) : MetaNum.from(argVal).add(1);
        } else if (hk === 3) {
          res = MetaNum.TEN.tetr(argVal);
        } else if (hk >= 4) {
          res = MetaNum.TEN.arrow(hk - 1)(argVal);
        } else {
          res = MetaNum.fromComponents(1, 1, argVal);
        }
      } else if (fnSym === "H" && towerExponent(ordRaw) !== null) { // H_{ω^α} is f_α
        return parseHierarchy((neg ? "-" : "") + "f_{" + towerExponent(ordRaw) + "}(" + m[3] + ")");
      } else if (fnSym === "H") {
        res = readHardySum(ordRaw, MetaNum.from(argVal));
      } else if (/w\^\(?w/.test(ordRaw)) {
        // Tower of omegas -> layer >= 1
        // ω^(ω^(ω²·9+3)) is two ω's on top of 903
        // (below 10 f_{ω^ω}(n) is f_{ω^n}(n). From there on it stays far below f_{ω^ω+1}(10), as close as no matter to f_{ω^ω}(10).)
        if (argVal < 2) return MetaNum.NaN;
        var whole = Math.min(Math.ceil(argVal), 10); // (between two whole ones it takes the step to the next, as applyLevel() does)
        var at = readPosition(ordRaw, whole);
        if (!(at.v > 0) || !isFinite(at.v)) return MetaNum.NaN;
        for (; argVal < 10 && at.layers > 1 && Math.pow(whole, at.v) <= 1e10; at.layers--) at.v = Math.pow(whole, at.v);
        if (argVal < 10 && at.layers === 1 && at.v < MetaNum.Core.maxCols - 1) { // f_{ω^5}(5), with its 5
          for (var reduced = [], power = Math.floor(at.v + 1e-9); reduced.length < power;) reduced.push(0);
          reduced.push(Math.max(1, Math.min(9, Math.floor(Math.pow(10, at.v - power) + 1e-9))));
          res = applyLevel(reduced, MetaNum.from(argVal));
        } else res = MetaNum.fromCore(MetaNum.Core._atLevel(at.v, at.layers));
      } else {
        // Cantor Normal Form polynomial in w: sum of w^p * c
        var terms = ordRaw.split("+");
        var row = [1]; // row[0] = count
        for (var i = 0; i < terms.length; i++) {
          var term = terms[i];
          if (!term) continue;
          if (/^\d+$/.test(term)) {
            row[1] = (row[1] || 0) + parseInt(term, 10);
          } else {
            var wm = term.match(/^w(?:\^\(?(\d+)\)?)?(?:\*(\d+))?$/);
            if (!wm) return MetaNum.NaN;
            var deg = wm[1] ? parseInt(wm[1], 10) : 1;
            var coeff = wm[2] ? parseInt(wm[2], 10) : 1;
            var slot = deg + 1;
            if (slot >= MetaNum.Core.maxCols) {
              if (terms.length === 1 && coeff === 1 && isFinite(deg)) {
                res = MetaNum.TEN.iterate(deg);
                return neg ? res.neg() : res;
              }
              return MetaNum.NaN;
            }
            while (row.length <= slot) row.push(0);
            row[slot] = (row[slot] || 0) + coeff;
          }
        }
        if (row.length <= 1) return MetaNum.NaN;
        // row is [count, 1's coefficient, ω's coefficient, ...]
        res = applyLevel(row.slice(1).map(function (c) { return c || 0; }), MetaNum.from(argVal));
      }
    }

    return neg ? res.neg() : res;
  }

  var api = {
    formatHierarchy: formatHierarchy,
    parseHierarchy: parseHierarchy,
    maximize: maximize,
    hereditaryOrdinal: hereditaryOrdinal
  };

  // (not enumerable, like the methods of metanum-plus.js)
  Object.defineProperty(MetaNum.prototype, "toHierarchy", { value: function (opts) { return formatHierarchy(this, opts); }, writable: true, configurable: true, enumerable: false });
  MetaNum.formatHierarchy = formatHierarchy;
  MetaNum.parseHierarchy = parseHierarchy;
  MetaNum.maximize = maximize;
  MetaNum.hereditaryOrdinal = hereditaryOrdinal;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumOrdinals = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
