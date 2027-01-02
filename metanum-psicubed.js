/**
 * metanum-psicubed.js: PsiCubed2's letter notation, values to letters and back.
 *
 * Used by the notation "psicubed" of metanum-format.js and by the notation builder (metanum-notation.js).
 */
(function (root, factory) {
  var node = typeof module !== "undefined" && module.exports;
  if (node) module.exports = factory(require("./metanum-plus.js").Core);
  else root.MetaNumPsiCubed = factory(root.MetaNum.Core);
})(typeof globalThis !== "undefined" ? globalThis : this, function (Core) {
  "use strict";
  var LOG5 = Math.log(5);

  function isPlain(c) {
    return c.layer === 0 && c.array.length === 1 && c.array[0].length === 1 && isFinite(c.array[0][0]);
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
    if (a > 40) a = 40;                       // (the same double from there on, and a call for each)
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
  function psiState(c, counted) {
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
    return counted === "raw" || counted && s.u >= 10 && s.u < 1e9 ? s : psiCanon(s);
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
    if (!depth) {                             // too many steps down: the core's own row for that level
      var found = psiValue(a, b, x, 1);
      if (!found.isNaN() || a === 0) return found;
      // (a,0)|x and an x below 2 go one step down first, as below
      if (b === 0) return x < 2 ? psiValue(a - 1, 2, Math.pow(10, x - 1)) : psiValue(a - 1, Math.floor(x) + 1, 2 * Math.pow(5, x % 1));
      if (x < 2) return psiValue(a, b - 1, Math.pow(10, x - 1));
      // (100,1)|2.5 has the rows of (20,1)|2.5, 80 families up
      var low = a > 20 && x % 1 ? psiValue(20, b, x, 1) : found;
      if (low.isNaN() || low.layer !== 0 || low.array.slice(1).some(function (row) { return row.length !== 3; })) return Core._hyperopFromOrdinal(Core.TEN, new Core(x), [b, a]);
      low = low.clone();
      for (var j = 1; j < low.array.length; j++) low.array[j][2] += a - 20;
      return low;
    }
    if (depth > 400) return Core.NaN.clone();
    if (x <= 1) return new Core(Math.pow(10, x));
    if (a === 0) return b === 1 ? Core.TEN.pow(x) : Core.arrow(Core.TEN, b, x);
    var i = Math.floor(x), f = x - i;
    if (b === 0) {
      if (x < 2) return psiValue(a - 1, 2, Math.pow(10, x - 1), depth + 1);
      return psiValue(a - 1, i + 1, 2 * Math.pow(5, f), depth + 1);
    }
    // far up in a family: the core has a row for each level and drops the lowest ones
    if (a > 0 && (b > 25 || a > 50) && x >= 2 && (i === x || b > 25)) return Core._hyperopFromOrdinal(Core.TEN, new Core(x), [b, a]);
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
      if (Math.abs(t - ti) < 1e-9) return psiValue(i, ti, 10);              // N9.9 is (9,9)|10, and (9,10)|2.00000001 not quite
      return psiValue(i, ti + 1, 2 * Math.pow(5, Math.max(0, t - ti)));
    }
    if (letter === "P") {                     // (10^frac x, 0, ..., 0)|10 with int(x) zeros: the digits are the entries
      if (x <= 1) return psiValue(0, 1, x);
      if (x < 2) {                            // (1,0,1)|x = (1,0,0)|10^(x-1), and (1,0,0)|y below 2 is (0,2,0)|10^(y-1)
        var y = Math.pow(10, x - 1);
        return y < 2 ? psiLetterValue("M", Math.pow(10, y - 1)) : psiLetterValue("N", y);
      }
      return Core._atLevel(Math.pow(10, x < 10 ? x : Math.log10(x)), x < 10 ? 0 : 1);
    }
    return null;
  }

  // letter(y) for any y >= 1 as a core value, "J" of "JJ3.1"
  function applyLetter(letter, y) {
    if (isPlain(y) && y.sign === 1 && y.array[0][0] < 1e15) return psiLetterValue(letter, y.array[0][0]);
    if (y.sign !== 1) return null;
    var level = PSI_SUCCESSOR[letter];
    if (level) return psiApply(level[0], level[1], y);
    if (letter === "P") return null;
    return Core._hyperopFromOrdinal(Core.TEN, y.clone(), letter === "J" ? [0, 1] : letter === "M" ? [0, 2] : [0, 0, 1]);
  }

  return {
    // { a, b, u } with value = (a,b)|u; u can be past 10, as it was counted (past 10^9 too with "raw"). Null from 10{ω^2}10 on
    state: psiState,
    canonical: psiCanon,
    coordinate: psiCoordinate,
    letterValue: psiLetterValue,
    value: psiValue,
    applyLetter: applyLetter
  };
});
