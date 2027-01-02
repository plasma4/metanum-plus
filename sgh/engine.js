// sgh/engine.js — slow-growing hierarchy (SGH) engine for every ordinal below Γ₀, on MetaNum.
// See docs/sgh.md.
//
//   g_0(b) = 0,   g_{α+1}(b) = g_α(b) + 1,   g_λ(b) = g_{λ[b]}(b)
//
// Ordinals: Cantor normal form plus the binary Veblen function φ(λ, η) (φ(0,η) = ω^η, φ(1,η) = ε_η,
// φ(2,η) = ζ_η, …), where the first argument λ is ANY ordinal of the notation: φ(ω², 0), φ(ε₀, 0),
// φ(φ(ω,0), 0), … The notation ends just below Γ₀ = φ(1,0,0).
//
// Fundamental sequences (standard Veblen; the zero case nests n+1 times, so ε₀[n] = ω↑↑n):
//   ω^(η+1)[n] = ω^η·n                       ω^η[n] = ω^(η[n])            (η limit)
//   φ(λ+1, 0)[n]   = φ(λ, φ(λ, … φ(λ, 0)))   n+1 applications
//   φ(λ+1, η+1)[n] = φ(λ, … φ(λ, φ(λ+1,η)+1)) n applications
//   φ(λ, η)[n]     = φ(λ, η[n])                                            (η limit)
//   φ(λ, 0)[n]     = φ(λ[n], 0),   φ(λ, η+1)[n] = φ(λ[n], φ(λ,η)+1)        (λ limit)
//   (α + t)[n] = α + t[n]  for the last term t
//
// What the evaluator rests on (each follows from the definition; docs/sgh.md has the derivations):
//  1. g is additive over Cantor-normal-form sums.
//  2. g(φ(λ, η)) = S_L^N(start): L = g(λ) is the "level", S_L the map for one successor step of η,
//     start = g(Z) for the largest fixed point Z ≤ η of φ(λ,·), or base(L) = g(φ(λ,0)) if there is
//     none, and N = g(η) − g(Z) (or g(η)). S and base depend on λ only through the NUMBER L.
//  3. S_0(E) = b·E;  S_L(E) = y_b with y_0 = E+1, y_{k+1} = S_{L−1}^(y_k − E)(E).
//  4. base(0) = 1;  base(L) = y_{b+1} with y_0 = 0, y_{k+1} = S_{L−1}^(y_k)(base(L−1)).
//  5. From level 3 up, at the precision a MetaNum can hold, 3 and 4 collapse to counting:
//         S_L^N(E) = "apply b{L} (b−1)·N more times to E",     base(L) = "apply b{L} b times to base(L−1)".
//     That is one row [count, level] of the MetaNum array, so the cost does not grow with L.
//  6. When L itself is beyond 2^53 (λ ≥ ε₀ at base 10), b{L}… is MetaNum's ω-level row on L:
//         g(φ(λ, η)) = max(10{ω}(L), g(η)).
// Levels 0 to 2 use the literal recurrences 3 and 4, because there the low-order parts are visible.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.makeSGHEngine = factory;
})(typeof self !== 'undefined' ? self : this, function makeSGHEngine(M) {
  'use strict';
  const TWO53 = 9007199254740992;

  // ───────────────────────── ordinal notation ─────────────────────────
  // An ordinal is an array of terms in strictly decreasing order: [{ lam, arg, c }] = Σ φ(lam, arg)·c.
  // lam = [] means ω^arg. The natural number n is [{ lam: [], arg: [], c: n }].
  const ZERO = Object.freeze([]);
  const nat = (n) => (n <= 0 ? ZERO : [{ lam: ZERO, arg: ZERO, c: n }]);
  const isZero = (a) => a.length === 0;
  const isOneTerm = (t) => isZero(t.lam) && isZero(t.arg); // the term "1"
  const asOrd = (t) => [{ lam: t.lam, arg: t.arg, c: 1 }];
  const isNat = (a) => a.length === 0 || (a.length === 1 && isOneTerm(a[0]));
  const natVal = (a) => (a.length ? a[0].c : 0);

  function cmp(a, b) {
    if (a === b) return 0; // (deep ordinals share most of their parts)
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const c = cmpTerm(a[i], b[i]);
      if (c) return c;
      if (a[i].c !== b[i].c) return a[i].c < b[i].c ? -1 : 1;
    }
    return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
  }
  // Veblen comparison of single terms s = φ(λ1, η1), t = φ(λ2, η2)
  function cmpTerm(s, t) {
    if (s === t) return 0;
    const c = cmp(s.lam, t.lam);
    if (c === 0) return cmp(s.arg, t.arg);
    if (c < 0) return cmp(s.arg, asOrd(t)); // λ1 < λ2: s < t ⇔ η1 < t
    return cmp(asOrd(s), t.arg); //            λ1 > λ2: s < t ⇔ s < η2
  }
  // φ(lam, arg), normalised: if arg is itself a fixed point of φ(lam,·) (a single φ(μ,…) with μ > lam), φ(lam,arg) = arg
  function phiTerm(lam, arg) {
    if (arg.length === 1 && arg[0].c === 1 && cmp(arg[0].lam, lam) > 0) return arg[0];
    return { lam, arg, c: 1 };
  }
  const phi = (lam, arg) => [phiTerm(lam, arg)];
  const omegaPow = (e) => phi(ZERO, e);
  const W = omegaPow(nat(1));

  function add(a, b) {
    if (!b.length) return a;
    if (!a.length) return b;
    const t0 = b[0];
    const out = [];
    for (const t of a) {
      const c = cmpTerm(t, t0);
      if (c > 0) out.push(t);
      else if (c === 0) { out.push({ lam: t0.lam, arg: t0.arg, c: t.c + t0.c }); return out.concat(b.slice(1)); }
      else break;
    }
    return out.concat(b);
  }
  const lexp = (t) => (isZero(t.lam) ? t.arg : asOrd(t)); // t = ω^lexp(t)
  function mulNat(a, n) {
    if (n <= 0 || !a.length) return ZERO;
    return [{ lam: a[0].lam, arg: a[0].arg, c: a[0].c * n }, ...a.slice(1)];
  }
  function mul(a, b) {
    if (!a.length || !b.length) return ZERO;
    let out = ZERO;
    for (const s of b) {
      if (isOneTerm(s)) out = add(out, mulNat(a, s.c));
      else out = add(out, mulNat(omegaPow(add(lexp(a[0]), lexp(s))), s.c)); // α·ω^e = ω^(lexp(α)+e)
    }
    return out;
  }
  function pow(a, b) {
    if (!b.length) return nat(1);
    if (!a.length) return ZERO;
    if (isNat(a) && natVal(a) === 1) return nat(1);
    let out = nat(1);
    for (const s of b) {
      let f;
      if (isOneTerm(s)) {
        if (isNat(a)) { const v = Math.pow(natVal(a), s.c); if (!(v < TWO53)) throw new Error('finite power too large'); f = nat(v); }
        else { if (s.c > 64) throw new Error('exponent too large to expand'); f = nat(1); for (let i = 0; i < s.c; i++) f = mul(f, a); }
      } else {
        const e = lexp(s);
        let x;
        if (isNat(a)) x = isNat(e) ? omegaPow(nat(natVal(e) - 1)) : omegaPow(e); // n^(ω^e) = ω^(ω^(e−1)) (e finite) or ω^(ω^e)
        else x = mul(lexp(a[0]), omegaPow(e)); //                                     α^(ω^e) = ω^(lexp(α)·ω^e)
        f = omegaPow(x);
        if (s.c > 1) f = omegaPow(mul(lexp(f[0]), nat(s.c))); // (ω^x)^c = ω^(x·c)
      }
      out = mul(out, f);
    }
    return out;
  }

  // ── fundamental sequences ──
  const isSucc = (a) => a.length > 0 && isOneTerm(a[a.length - 1]);
  function pred(a) {
    const t = a[a.length - 1];
    return t.c > 1 ? [...a.slice(0, -1), { ...t, c: t.c - 1 }] : a.slice(0, -1);
  }
  function fs(a, n) {
    if (!a.length || isSucc(a)) throw new Error('not a limit ordinal');
    const t = a[a.length - 1];
    const rest = t.c > 1 ? [...a.slice(0, -1), { ...t, c: t.c - 1 }] : a.slice(0, -1);
    return add(rest, fsTerm(t, n));
  }
  function fsTerm(t, n) {
    const { lam, arg } = t;
    if (isZero(lam)) { // ω^arg
      if (isSucc(arg)) return mulNat(omegaPow(pred(arg)), n);
      return omegaPow(fs(arg, n));
    }
    if (isSucc(lam)) {
      const lp = pred(lam);
      if (isZero(arg)) { let x = ZERO; for (let i = 0; i <= n; i++) x = phi(lp, x); return x; }
      if (isSucc(arg)) { let x = add(phi(lam, pred(arg)), nat(1)); for (let i = 0; i < n; i++) x = phi(lp, x); return x; }
      return phi(lam, fs(arg, n));
    }
    // lam limit
    if (isZero(arg)) return phi(fs(lam, n), ZERO);
    if (isSucc(arg)) return phi(fs(lam, n), add(phi(lam, pred(arg)), nat(1)));
    return phi(lam, fs(arg, n));
  }

  // ── text ──
  const NAMES = ['', 'ε', 'ζ', 'η'];
  // (the text is the key of the table of values, too. A term never changes, and the deep ones are asked for again and again)
  const texts = new WeakMap();
  function text(a) {
    if (!a.length) return '0';
    if (a.length === 1) return termText(a[0]);
    return a.map(termText).join(' + ');
  }
  function termText(t) {
    let s = texts.get(t);
    if (s === undefined) texts.set(t, (s = writeTerm(t)));
    return s;
  }
  function writeTerm(t) {
    if (isOneTerm(t)) return String(t.c);
    let s;
    if (isZero(t.lam)) {
      if (isNat(t.arg) && natVal(t.arg) === 1) s = 'ω';
      else s = 'ω^' + wrap(t.arg);
    } else if (isNat(t.lam) && natVal(t.lam) <= 3) s = NAMES[natVal(t.lam)] + '_' + index(wrap(t.arg));
    else s = 'φ(' + text(t.lam) + ', ' + text(t.arg) + ')';
    return t.c === 1 ? s : s + '·' + t.c;
  }
  const index = (s) => (/\^/.test(s) && !/^(?:\(|φ\(.*\)$)/.test(s) ? '(' + s + ')' : s); // ε_(ω^2), since ε_ω^2 reads as (ε_ω)^2
  function wrap(a) {
    if (!a.length) return '0';
    const s = text(a);
    return a.length === 1 && (a[0].c === 1 || isOneTerm(a[0])) && !/ /.test(s) ? s : '(' + s + ')';
  }
  // compact HTML (sub/superscripts, flattened past a few levels)
  function html(a, depth = 0) {
    if (depth > 2) { const s = text(a); return '<span class="flat">' + esc(s.length > 60 ? s.slice(0, 58) + '…' : s) + '</span>'; }
    if (!a.length) return '0';
    return a.map((t) => {
      if (isOneTerm(t)) return String(t.c);
      let s;
      if (isZero(t.lam)) s = isNat(t.arg) && natVal(t.arg) === 1 ? 'ω' : 'ω<sup>' + html(t.arg, depth + 1) + '</sup>';
      else if (isNat(t.lam) && natVal(t.lam) <= 3) s = NAMES[natVal(t.lam)] + '<sub>' + html(t.arg, depth + 1) + '</sub>';
      else s = 'φ(' + html(t.lam, depth + 1) + ', ' + html(t.arg, depth + 1) + ')';
      return t.c === 1 ? s : s + '·' + t.c;
    }).join(' + ');
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ── parser: w ω e_x ε_x ε₀ z_x ζ_x eta_x η_x phi(a,b) φ(a,b) + * ^ ( ) and numbers ──
  function parse(src) {
    const sub = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
    const s = String(src).replace(/[₀-₉]/g, (c) => '_' + sub[c]).replace(/_(?=_)/g, '').replace(/\s+/g, '').replace(/·/g, '*').replace(/×/g, '*');
    let p = 0;
    const peek = () => s[p];
    const expect = (c) => { if (s[p] !== c) throw new Error('expected "' + c + '" at ' + p + ' in ' + s); p++; };
    function sum() { let a = prod(); while (peek() === '+') { p++; a = add(a, prod()); } return a; }
    function prod() { let a = power(); while (peek() === '*') { p++; a = mul(a, power()); } return a; }
    function power() { const a = atom(); if (peek() === '^') { p++; return pow(a, power()); } return a; }
    function subscript() {
      if (peek() === '_') p++;
      if (peek() === '{') { p++; const a = sum(); expect('}'); return a; }
      if (peek() === '(') { p++; const a = sum(); expect(')'); return a; }
      const m = s.slice(p).match(/^\d+/);
      if (m) { p += m[0].length; return nat(+m[0]); }
      return atom();
    }
    function atom() {
      const rest = s.slice(p);
      let m;
      if ((m = rest.match(/^\d+/))) { p += m[0].length; return nat(+m[0]); }
      if (peek() === '(') { p++; const a = sum(); expect(')'); return a; }
      if (rest[0] === 'ω' || rest[0] === 'w') { p++; return W; }
      if ((m = rest.match(/^(phi|φ)\(/))) { p += m[0].length; const a = sum(); expect(','); const b = sum(); expect(')'); return phi(a, b); }
      if ((m = rest.match(/^(eta|η)/))) { p += m[0].length; return phi(nat(3), subscript()); }
      if ((m = rest.match(/^(e|ε)/))) { p += m[0].length; return phi(nat(1), subscript()); }
      if ((m = rest.match(/^(z|ζ)/))) { p += m[0].length; return phi(nat(2), subscript()); }
      throw new Error('cannot read "' + rest.slice(0, 12) + '"');
    }
    const r = sum();
    if (p !== s.length) throw new Error('unexpected "' + s.slice(p) + '"');
    return r;
  }

  // ───────────────────────── MetaNum array helpers ─────────────────────────
  // A positive MetaNum (layer 0) is { array: [r0, row, row, …] }:
  //   r0 = [a, c1, c2, …]  value = … (10{3})^c3 (10{2})^c2 (10^)^c1 (a)      levels 1 … COLS−1
  //   [c, k]               apply 10{k} c times                               finite levels ≥ COLS
  //   [c, 0, 1]            apply 10{ω} c times, where 10{ω}(y) = 10{y}10
  // Rows are sorted by level and compared from the top, so a value is read top-down like digits.
  const COLS = M.maxCols || 20;
  const num = (x) => (x instanceof M ? x : M(x));
  // what toJSON() returns, whatever serializeMode is (1 makes it a string)
  const fields = (v) => ({ sign: v.sign, layer: v.layer, array: v.array.map((r) => r.slice()) });
  const mk = (array) => M.fromObject({ sign: 1, layer: 0, array });
  const isBig = (v) => !v.lt(TWO53);
  // number if it fits a double exactly enough to count with, else the MetaNum
  const small = (x) => (x instanceof M ? (x.lt(TWO53) ? x.toNumber() : null) : x < TWO53 ? x : null);

  // What sits on top of v: { kind: 'plain' } | { kind: 'finite', level, count } | { kind: 'omega', count }
  // | { kind: 'beyond' } (a level above ω, or a layer: past this engine).
  function top(v) {
    if (v.layer > 0) return { kind: 'beyond' };
    const a = v.array; // (the callers copy it before they change it)
    for (let i = a.length - 1; i >= 1; i--) {
      const row = a[i];
      if (row.length === 2) { if (row[0] > 0) return { kind: 'finite', level: row[1], count: row[0], array: a }; continue; }
      if (row.length === 3 && row[1] === 0 && row[2] === 1) return { kind: 'omega', count: row[0], array: a };
      return { kind: 'beyond' };
    }
    const r0 = a[0];
    for (let i = r0.length - 1; i >= 1; i--) if (r0[i] > 0) return { kind: 'finite', level: i, count: r0[i], array: a };
    return { kind: 'plain', array: a };
  }
  // (10{k})^n (v) for a value v beyond 2^53: n more applications of level k.
  // If v already carries a higher level, they are absorbed (the result is v at this precision).
  function applyLevel(v, k, n) {
    const t = top(v);
    if (t.kind === 'beyond' || t.kind === 'omega') return v;
    if (t.kind === 'finite' && t.level > k) return v;
    const a = t.array.map((r) => r.slice());
    if (k < COLS) {
      const r0 = a[0];
      while (r0.length <= k) r0.push(0);
      r0[k] = Math.min(r0[k] + n, Number.MAX_SAFE_INTEGER);
    } else {
      const row = a.find((r, i) => i > 0 && r.length === 2 && r[1] === k);
      if (row) row[0] = Math.min(row[0] + n, Number.MAX_SAFE_INTEGER);
      else a.push([n, k]);
    }
    return mk(a);
  }
  // 10{ω}(v) = 10{v}10 for a value v beyond 2^53: one more ω-level row
  function applyOmega(v) {
    const t = top(v);
    if (t.kind === 'beyond') return v;
    const a = t.array.map((r) => r.slice());
    if (t.kind === 'omega') a[a.length - 1][0] += 1;
    else a.push([1, 0, 1]);
    return mk(a);
  }
  // v with one application of its top level k removed, i.e. the Y with 10{k}(Y) = v
  function peel(v, k) {
    const t = top(v);
    if (t.kind !== 'finite' || t.level !== k) return null;
    const a = t.array.map((r) => r.slice());
    if (k < COLS) { a[0][k] -= 1; while (a[0].length > 1 && !a[0][a[0].length - 1]) a[0].pop(); }
    else { const i = a.findIndex((r, x) => x > 0 && r.length === 2 && r[1] === k); a[i][0] -= 1; if (a[i][0] <= 0) a.splice(i, 1); }
    return mk(a);
  }

  // MetaNum keeps at most maxRows rows: when one more is added on top, the lowest is dropped. A value
  // read back from such an array is only known down to its lowest stored row. `floorOf` is that level
  // (0 when nothing was dropped), and `clip` cuts a reference value to the same depth before comparing.
  function floorOf(v) {
    const a = v.array;
    if (a.length < (M.maxRows || 20)) return 0;
    let lo = Infinity;
    for (let i = 1; i < a.length; i++) if (a[i].length === 2 && a[i][1] < lo) lo = a[i][1];
    return lo === Infinity || lo <= COLS ? 0 : lo;
  }
  function clip(x, floor) {
    if (!floor) return x;
    const a = x.array;
    if (a.length < 2 || !a.some((r, i) => i > 0 && r.length === 2 && r[1] < floor)) return x;
    return mk(a.filter((r, i) => i === 0 || r.length !== 2 || r[1] >= floor).map((r) => r.slice()));
  }

  // ───────────────────────── the evaluator for one base b ─────────────────────────
  function forBase(b, opts = {}) {
    if (!(Number.isInteger(b) && b >= 2)) throw new Error('base must be a whole number ≥ 2');
    const B = M(b);
    const EXACT_LEVELS = 2; // levels 0…2 use the literal recurrences
    let approx = false; //    set when a low-level iteration was extrapolated

    // ── b{k}h and its inverse, for every whole k < 2^53 ──
    // h is a number (any real ≥ 0) or a MetaNum.
    function arrow(k, h) {
      if (h instanceof M) { const s = small(h); if (s === null) return arrowBig(k, h); h = s; }
      if (k === 1) return B.pow(h);
      if (k === 2) return B.tetr(h);
      if (b === 2 && h === 2) return M(4); // 2{k}2 = 4 (MetaNum 2.2.1 recurses k deep here and overflows the stack)
      if (k <= COLS || h === Math.floor(h)) return B.arrow(k)(h);
      return arrowFractional(k, h);
    }
    function arrowBig(k, h) {
      if (k === 1) return B.pow(h);
      if (k === 2) return B.tetr(h);
      return applyLevel(h, k, 1);
    }
    // b{k}(n+f) = (b{k−1})^n (b^f) above the r0 slots, as a cascade of rows (MetaNum 2.2.1 loses the
    // fraction from 31 arrows up; this is the same rule it applies from 21 to 30)
    function arrowFractional(k, h) {
      if (h < 1) return B.pow(h);
      const rows = [];
      let lvl = k, z = h, budget = (M.maxRows || 20) - 2, res = null;
      while (lvl > COLS) {
        const n = Math.floor(z), f = Number((z - n).toPrecision(15));
        if (f === 0 || f === 1) { z = n + f; break; }
        if (n - 1 > 0) rows.push([n - 1, lvl - 1]);
        if (budget === 0) { res = M(10); break; }
        z = Math.pow(b, f); lvl -= 1; budget--;
      }
      if (res === null) res = B.arrow(lvl)(z);
      if (!rows.length) return res;
      const a = fields(res).array.map((r) => r.slice());
      for (let i = rows.length - 1; i >= 0; i--) a.push(rows[i]);
      return mk(a);
    }
    // the h with b{k}h = v: a number below 2^53, otherwise a MetaNum
    const vkey = (v) => v.sign + ',' + v.layer + ';' + v.array.join(';');
    const hMemo = new Map();
    function height(k, v) {
      if (k === 1) { const l = v.log(b); const s = small(l); return s === null ? l : s; }
      const key = k + '|' + vkey(v);
      if (hMemo.has(key)) return hMemo.get(key);
      let r;
      const t = top(v);
      if (t.kind === 'beyond' || t.kind === 'omega' || (t.kind === 'finite' && t.level > k)) r = v; // a higher level: H(v) = v
      else if (t.kind === 'finite' && t.level === k) r = peel(v, k);
      else if (v.lte(1)) r = v.toNumber() - 1;
      else if (b === 10 && M._hyperArgument && v.gte(10) && M._hyperArgument(v, k) !== null) r = M._hyperArgument(v, k);
      else {
        let hi = 1;
        while (hi < TWO53 && arrow(k, hi).lt(v)) hi *= 2;
        let lo = hi / 2 >= 1 ? hi / 2 : 0;
        for (let i = 0; i < 64; i++) { const mid = (lo + hi) / 2; if (mid === lo || mid === hi) break; if (arrow(k, mid).lt(v)) lo = mid; else hi = mid; }
        r = hi;
      }
      if (r instanceof M) { const s = small(r); if (s !== null) r = s; }
      if (hMemo.size > 5000) hMemo.clear();
      hMemo.set(key, r);
      return r;
    }
    const plus = (h, n) => { // h + n for number-or-MetaNum operands
      if (!(h instanceof M) && !(n instanceof M) && h + n < TWO53) return h + n;
      return num(h).add(num(n));
    };

    // ── levels ──
    const gMemo = new Map(), baseMemo = new Map(), dMemo = new Map();
    const key = (a) => text(a);
    function g(a) {
      let s = M(0);
      for (const t of a) s = s.add(gTerm(t).mul(t.c));
      return s;
    }
    // the level of λ: a whole number below 2^53, or { huge: MetaNum }
    function level(lam) {
      const L = g(lam);
      const n = small(L);
      return n === null ? { huge: L } : n;
    }
    // largest fixed point Z ≤ x of φ(lam,·): a term φ(μ,…) with μ > lam
    function fixedBelow(x, lam) {
      if (!x.length) return null;
      const t = x[0];
      if (cmp(t.lam, lam) > 0) return t;
      return fixedBelow(t.arg, lam);
    }
    function diff(x, Z) { // g(x) − g(Z) for Z ≤ x
      if (cmpTerm(x[0], Z) === 0) return gTerm(Z).mul(x[0].c - 1).add(g(x.slice(1)));
      return g(x).sub(gTerm(Z));
    }
    const gSeen = new WeakMap(); // the same by the term itself, without its text
    function gTerm(t) {
      if (isOneTerm(t)) return M(1);
      let r = gSeen.get(t);
      if (r === undefined) gSeen.set(t, (r = gFound(t)));
      return r;
    }
    function gFound(t) {
      const k = key(t.c === 1 ? [t] : asOrd(t));
      if (gMemo.has(k)) return gMemo.get(k);
      const L = level(t.lam);
      let r;
      if (typeof L !== 'number') {
        // fact 6: the level is beyond 2^53, so the term is the ω-level row on it — unless the argument
        // is itself larger (it then contains a fixed point above, which absorbs the row)
        const V = applyOmega(L.huge);
        const A = g(t.arg);
        r = A.gt(V) ? A : V;
      } else {
        const Z = fixedBelow(t.arg, t.lam);
        r = Z ? stepN(L, gTerm(Z), diff(t.arg, Z)) : stepN(L, base(L), g(t.arg));
      }
      if (gMemo.size > 5000) gMemo.clear();
      gMemo.set(k, r);
      return r;
    }
    function base(L) {
      if (L === 0) return M(1);
      if (baseMemo.has(L)) return baseMemo.get(L);
      let y;
      if (L === 1) y = B.tetr(b); // b + 1 powers from 0 up
      else if (L <= EXACT_LEVELS) {
        y = M(0);
        const b0 = base(L - 1);
        for (let i = 0; i <= b; i++) y = stepN(L - 1, b0, y);
      } else if (L <= 64) {
        y = applyLevel(base(L - 1), L, b); // fact 5
      } else {
        // far up only the top rows are kept; this is what the loop above converges to
        const a = [fields(base(COLS - 1)).array[0].slice()];
        const keep = (M.maxRows || 20) - 1;
        for (let i = keep - 1; i >= 0; i--) a.push([b, L - i]); // (counted in i: at 2^53 a level plus 1 is the same level)
        y = mk(a);
      }
      baseMemo.set(L, y);
      return y;
    }
    // one literal step S_L (levels 1…EXACT_LEVELS)
    const sMemo = new Map();
    function step1(L, E) {
      if (L === 0) return E.mul(b);
      // from 10^10^10^10^… on, each round is one more power of 10 and nothing else
      if (L === 1 && b === 10 && E.layer === 0 && (E.array.length > 1 || E.array[0].length > 2 || E.array[0][1] >= 5)) {
        const t = top(E);
        return t.kind === 'finite' && t.level > 1 && E.array[0][1] === 0 && E.array[0][0] < TWO53 ? stepOf(L, E) : applyPowers(E, b - 1);
      }
      return stepOf(L, E);
    }
    function applyPowers(E, n) { // 10^10^…^E
      const t = top(E);
      if (t.kind !== 'finite' || t.level > 1) return E;
      return applyLevel(E, 1, n);
    }
    function stepOf(L, E) {
      const key = L + '|' + vkey(E);
      let r = sMemo.get(key);
      if (!r) { r = stepFull(L, E); if (sMemo.size > 3000) sMemo.clear(); sMemo.set(key, r); }
      return r;
    }
    function stepFull(L, E) {
      // y_0 = E+1, y_{k+1} = S_{L−1}^{N_k}(E) with N_k = y_k − E. The differences are tracked directly
      // (N_0 = 1, and for L−1 = 0: N_{k+1} = E·(b^{N_k} − 1)) because E+1 and b·E are often
      // indistinguishable from E at MetaNum's precision.
      let N = M(1), y = E;
      for (let k = 0; k < b; k++) {
        y = stepN(L - 1, E, N);
        N = L - 1 === 0 ? E.mul(B.pow(N).sub(1)) : y.sub(E);
        if (N.lte(0)) N = y;
      }
      return y;
    }
    // growth of the level-(L+1) height per S_L step, measured (levels 1…EXACT_LEVELS; it is b−1 above)
    function dStep(L) {
      if (L > EXACT_LEVELS) return b - 1;
      if (dMemo.has(L)) return dMemo.get(L);
      let e = base(L), h0 = height(L + 1, e), d = NaN;
      for (let i = 0; i < 3; i++) {
        const e2 = step1(L, e), h1 = height(L + 1, e2);
        if (typeof h0 === 'number' && typeof h1 === 'number' && h1 > h0) d = h1 - h0;
        e = e2; h0 = h1;
      }
      if (!(d > 0)) d = b - 1;
      dMemo.set(L, d);
      return d;
    }
    // S_L^N(E)
    const EXACT_STEPS = 32;
    function stepN(L, E, N) {
      N = num(N);
      if (N.lte(0)) return E;
      if (L === 0) return E.mul(B.pow(N));
      const n = small(N);
      if (L <= EXACT_LEVELS) {
        if (n !== null && n <= EXACT_STEPS) { let e = E; for (let i = 0; i < n; i++) e = step1(L, e); return e; }
        approx = true;
        const h = height(L + 1, E);
        return arrow(L + 1, plus(h, N.mul(dStep(L))));
      }
      // fact 5. E beyond 2^53 with nothing above level L: count (b−1)·N more applications of b{L}
      const t = top(E);
      const more = n !== null && n * (b - 1) < TWO53 ? n * (b - 1) : null;
      if (more !== null && isBig(E) && (t.kind === 'plain' || (t.kind === 'finite' && t.level <= L))) return applyLevel(E, L, more);
      // otherwise through the height: b{L+1}(H(E) + (b−1)·N); a huge N or a higher level in E takes over
      return arrow(L + 1, plus(height(L + 1, E), more !== null ? more : N.mul(b - 1)));
    }
    // largest N ≥ 0 with S_L^N(E) ≤ v  (null if E > v)
    function maxN(L, E, v, cl) {
      cl = cl || ((x) => x); // cuts reference values to the depth v is stored to
      if (cl(E).gt(v)) return null;
      if (L === 0) {
        let n = v.div(E).log(b).floor();
        if (n.lt(0)) n = M(0);
        if (n.lt(TWO53)) {
          let k = n.toNumber();
          for (let i = 0; i < 3 && k > 0 && E.mul(B.pow(k)).gt(v); i++) k--;
          for (let i = 0; i < 3; i++) { const a1 = E.mul(B.pow(k + 1)); if (a1.lte(v) && !a1.eq(E.mul(B.pow(k)))) k++; else break; }
          return M(k);
        }
        return n;
      }
      if (L <= EXACT_LEVELS) {
        // step exactly first: near huge values one step only changes low-order parts of the array
        let e = E, i = 0;
        for (; i < EXACT_STEPS; i++) {
          const e2 = step1(L, e);
          if (e2.gt(v)) return M(i);
          if (e2.eq(e)) break;
          e = e2;
        }
        approx = true;
        const hv = height(L + 1, v), hE = height(L + 1, E);
        let n;
        if (typeof hE === 'number') n = num(hv).sub(hE).div(dStep(L)).floor();
        else if (num(hv).gt(num(hE))) n = num(hv).div(dStep(L)).floor();
        else n = M(i);
        return n.lt(i) ? M(i) : n;
      }
      const hv = height(L + 1, v), hE = height(L + 1, E);
      if (typeof hv === 'number' && typeof hE === 'number') {
        let n = Math.max(0, Math.floor((hv - hE) / (b - 1) + 1e-9));
        for (let i = 0; i < 4 && n > 0 && cl(stepN(L, E, n)).gt(v); i++) n--;
        for (let i = 0; i < 4 && cl(stepN(L, E, n + 1)).lte(v) && !stepN(L, E, n + 1).eq(stepN(L, E, n)); i++) n++;
        return M(n);
      }
      if (typeof hE === 'number') return num(hv).div(b - 1).floor(); // v is a whole level above E
      return num(hv).gt(cl(num(hE))) ? num(hv).div(b - 1).floor() : M(0);
    }

    // ── inverse: the largest α of this notation with g_α(b) ≤ v ──
    function maxOrdInt(n) { // exact hereditary base b, n < 2^53
      n = Math.floor(n);
      if (n < b) return nat(n);
      let k = Math.floor(Math.log(n) / Math.log(b));
      while (Math.pow(b, k) > n) k--;
      while (Math.pow(b, k + 1) <= n) k++;
      const pk = Math.pow(b, k);
      const c = Math.floor(n / pk);
      return add(mulNat(omegaPow(maxOrdInt(k)), c), maxOrdInt(n - c * pk));
    }
    const MAX_DEPTH = 200; // 10^^h takes a level of brackets for each power up to the next ε
    let budget = 0, deadline = 0, lastTrunc = false, cuts = 0;
    let floor = 0; // lowest level the value being read is stored to (see floorOf)
    const ordMemo = new Map();
    let limitValue = null;
    // g(Γ₀) = g(Γ₀[b]): the first value this notation cannot name
    function limit() {
      if (limitValue) return limitValue;
      let x = ZERO;
      for (let i = 0; i <= b; i++) x = phi(x, ZERO);
      return (limitValue = g(x));
    }
    function maxOrd(v, opt = {}) {
      v = num(v).floor();
      const depth = opt.depth || 0, trace = opt.trace || null;
      const maxTerms = opt.maxTerms || (depth === 0 ? 6 : depth === 1 ? 3 : depth === 2 ? 2 : 1);
      if (v.lt(1)) return { ord: ZERO, trunc: false };
      if (v.lt(TWO53) && v.lt(base(1))) return { ord: maxOrdInt(v.toNumber()), trunc: false };
      if (depth > MAX_DEPTH || budget <= 0) { cuts++; return { ord: ZERO, trunc: true }; }
      const mkey = vkey(v) + '|' + maxTerms; // (a result that was cut short is not kept)
      if (!trace && ordMemo.has(mkey)) return ordMemo.get(mkey);
      const cuts0 = cuts;
      const res = maxOrdBody(v, depth, maxTerms, trace);
      if (ordMemo.size > 5000) ordMemo.clear();
      if (!trace && cuts === cuts0) ordMemo.set(mkey, res);
      return res;
    }
    function maxOrdBody(v, depth, maxTerms, trace) {
      let out = ZERO, rem = v, trunc = false;
      for (let termNo = 0; termNo < maxTerms && rem.gte(1); termNo++) {
        if (rem.lt(TWO53) && rem.lt(base(1))) { out = add(out, maxOrdInt(rem.toNumber())); rem = M(0); break; }
        lastTrunc = false;
        const t = bestTerm(rem, depth, trace);
        if (lastTrunc) { out = add(out, asOrd(t)); trunc = true; rem = M(0); if (trace && depth === 0) trace.push({ term: text(asOrd(t)), html: html(asOrd(t)), coef: 1, g: gTerm(t), remainder: null }); break; }
        const G = gTerm(t);
        let c = rem.div(G).floor();
        if (c.lt(1)) c = M(1);
        const cn = c.lt(TWO53) ? c.toNumber() : 1;
        const used = G.mul(cn);
        const r2 = rem.sub(used);
        out = add(out, mulNat(asOrd(t), cn));
        if (trace && depth === 0) trace.push({ term: text(asOrd(t)), html: html(asOrd(t)), coef: cn, g: G, remainder: r2.gt(0) ? r2 : M(0) });
        // anything smaller than the float resolution of v cannot be read back
        if (r2.lte(0) || (v.gt(TWO53) && r2.div(v).lt(1e-14))) { trunc = v.gt(TWO53) && !r2.eq(0); rem = M(0); break; }
        rem = r2;
      }
      if (rem.gte(1)) trunc = true;
      return { ord: out, trunc };
    }
    // the largest single term φ(λ, η) with g ≤ v
    function bestTerm(v, depth, trace) {
      budget--;
      if (Date.now() > deadline) budget = 0;
      const t = top(v);
      if (t.kind === 'beyond' || !(v.lt(base(1)) || v.lt(limit()))) throw new Error('value is at or above g(Γ₀) at base ' + b + ': past the binary Veblen notation');
      if (t.kind === 'omega') {
        // v = 10{ω}(X): the level is X itself, so the first argument is the ordinal of X
        const a = t.array.map((r) => r.slice());
        if (t.count > 1) a[a.length - 1][0] -= 1; else a.pop();
        const sub = maxOrd(mk(a), { depth: depth + 1 });
        lastTrunc = true; // nothing below the leading term is stored at this size
        return phiTerm(sub.ord, ZERO);
      }
      // the top level present in v bounds the first argument
      // The stored depth only concerns values that reach it: a count or a height read on the way down
      // is a different, smaller number with all of its own rows.
      const fl = floor && t.kind === 'finite' && t.level >= floor ? floor : 0;
      const cl = (x) => clip(x, fl);
      let Lmax = t.kind === 'finite' ? t.level + 1 : 1;
      while (Lmax > 0 && cl(base(Lmax)).gt(v)) Lmax--;
      let Z = null;
      // rows further down are not stored (but the leading level is always read)
      const lowest = Math.min(Lmax, Math.max(0, fl, Lmax - (M.maxRows || 20) - 2));
      for (let L = Lmax; L >= lowest; L--) {
        if (Z && Date.now() > deadline) { lastTrunc = true; budget = 0; cuts++; return Z; }
        const lam = maxOrdInt(L);
        const N = Z ? maxN(L, gTerm(Z), v, cl) : maxN(L, base(L), v, cl);
        let sub = { ord: ZERO, trunc: false };
        if (N && N.gt(0)) sub = maxOrd(N, { depth: depth + 1 });
        const arg = Z ? add(asOrd(Z), sub.ord) : sub.ord;
        Z = phiTerm(lam, arg);
        if (sub.trunc) { lastTrunc = true; return Z; }
      }
      lastTrunc = lowest > 0;
      return Z;
    }
    // the descent from α: limit → α[b], successor → predecessor; first `steps` nodes
    function walk(a, steps = 12) {
      const out = [];
      let x = a;
      for (let i = 0; i < steps && x.length; i++) {
        out.push({ ord: text(x), kind: isSucc(x) ? 'successor: −1' : 'limit: take [' + b + ']' });
        x = isSucc(x) ? pred(x) : fs(x, b);
      }
      if (!x.length) out.push({ ord: '0', kind: 'done' });
      return out;
    }
    function explain(a) {
      const lines = [];
      for (const t of a) {
        if (isOneTerm(t)) { lines.push(t.c + ' contributes ' + t.c); continue; }
        const L = level(t.lam), name = text(asOrd(t));
        const times = t.c > 1 ? ', times ' + t.c : '';
        if (typeof L !== 'number') { lines.push(name + ': the level g(' + text(t.lam) + ') is beyond 2^53, so the value is the ω-level row on it, 10{ω}(level)' + times); continue; }
        const Z = fixedBelow(t.arg, t.lam);
        const how = L > EXACT_LEVELS ? ' (each step = ' + (b - 1) + ' more applications of ' + b + '{' + L + '})' : '';
        if (Z) lines.push(name + ': level L = g(' + text(t.lam) + ') = ' + L + '; largest fixed point below the argument Z = ' + text(asOrd(Z)) + '; N = g(' + text(t.arg) + ') − g(Z); value = S_' + L + '^N(g(Z))' + how + times);
        else lines.push(name + ': level L = ' + L + '; no fixed point below ' + text(t.arg) + '; N = g(' + text(t.arg) + '); value = S_' + L + '^N(base(' + L + '))' + how + times);
      }
      return lines;
    }
    return {
      b,
      g: (a) => { approx = false; const r = g(a); return { value: r, approx }; },
      gTerm, base, stepN, maxN, arrow, height, level, limit,
      maxOrd: (v, opt) => {
        approx = false; budget = (opt && opt.budget) || 300; deadline = Date.now() + ((opt && opt.ms) || 1200);
        floor = floorOf(num(v));
        const r = maxOrd(v, opt); r.approx = approx; r.budgetHit = budget <= 0; return r;
      },
      maxOrdInt, walk, explain,
    };
  }

  return { ZERO, nat, W, phi, omegaPow, add, mul, pow, cmp, fs, isSucc, pred, text, html, parse, forBase, top, fields, applyLevel, applyOmega };
});
