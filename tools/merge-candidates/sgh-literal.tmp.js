// sgh-literal.tmp.js — the first SGH engine: the literal recurrences, level by level, up to 19 arrows.
// Kept as an independent reference: test-sgh.cjs checks the closed forms of sgh-engine.tmp.js against it.
//
//   g_0(b) = 0,   g_{α+1}(b) = g_α(b) + 1,   g_λ(b) = g_{λ[b]}(b)
//
// Ordinals are written with Cantor normal form plus the binary Veblen function φ(λ, η)
// (φ(0,η) = ω^η, φ(1,η) = ε_η, φ(2,η) = ζ_η, φ(3,η) = η_η, …). The first argument λ may be any
// ordinal of this notation whose g_λ(b) is a manageable integer (the "arithmetic level" L = g_λ(b)).
//
// Fundamental sequences (standard Veblen, with your convention for the zero case: "nest n+1 times"):
//   ω^(η+1)[n] = ω^η·n                       ω^η[n] = ω^(η[n])            (η limit)
//   φ(λ+1, 0)[n]   = φ(λ, φ(λ, … φ(λ, 0)))   n+1 applications              → ε₀[n] = ω↑↑n
//   φ(λ+1, η+1)[n] = φ(λ, … φ(λ, φ(λ+1,η)+1)) n applications
//   φ(λ, η)[n]     = φ(λ, η[n])                                            (η limit)
//   φ(λ, 0)[n]     = φ(λ[n], 0),   φ(λ, η+1)[n] = φ(λ[n], φ(λ,η)+1)        (λ limit)
//   (α + t)[n] = α + t[n]  for the last term t
//
// The whole engine rests on four facts that follow directly from the definition:
//  1. g is additive over Cantor-normal-form sums:  g(α + β) = g(α) + g(β).
//  2. Walking down from φ(λ, η): limit steps of η keep the value; each successor step η → η+1 applies
//     one "step map" S_L (L = g(λ)), and the walk stops at the largest fixed point Z ≤ η of φ(λ,·)
//     (an ordinal φ(μ, …) with μ > λ, where φ(λ, Z) = Z), or at φ(λ, 0) if there is none. So
//         g(φ(λ, η)) = S_L^N (start),   start = g(Z) or base(L),   N = g(η) − g(Z)  (or g(η)).
//  3. S_0(E) = b·E,  and for L ≥ 1:  S_L(E) = y_b  with  y_0 = E + 1,  y_{k+1} = S_{L−1}^{(y_k − E)}(E).
//  4. base(0) = 1,  and for L ≥ 1:  base(L) = y_{b+1}  with  y_0 = 0,  y_{k+1} = S_{L−1}^{y_k}(base(L−1)).
// Everything is exact; the only approximation is numeric: when S_L must be iterated a huge number of
// times, the engine uses the fact that each S_L step adds an (asymptotically) constant amount d_L to the
// level-(L+1) hyper-logarithm, so S_L^N(E) ≈ b{L+1}(H_{L+1}(E) + N·d_L). Results that used this are
// flagged `approx`.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.makeSGH = factory;
})(typeof self !== 'undefined' ? self : this, function makeSGH(M) {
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
  function text(a) {
    if (!a.length) return '0';
    return a.map((t) => {
      if (isOneTerm(t)) return String(t.c);
      let s;
      if (isZero(t.lam)) {
        if (isNat(t.arg) && natVal(t.arg) === 1) s = 'ω';
        else s = 'ω^' + wrap(t.arg);
      } else if (isNat(t.lam) && natVal(t.lam) <= 3) s = NAMES[natVal(t.lam)] + '_' + index(wrap(t.arg));
      else s = 'φ(' + text(t.lam) + ', ' + text(t.arg) + ')';
      return t.c === 1 ? s : s + '·' + t.c;
    }).join(' + ');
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

  // ───────────────────────── the evaluator for one base b ─────────────────────────
  function forBase(b, opts = {}) {
    const LCAP = opts.maxLevel || 18; // metanum's arrows are only reliable up to 19 (L + 1 ≤ 19) // largest arithmetic level (≈ arrow count) we evaluate
    const B = new M(b);
    const num = (x) => (x instanceof M ? x : new M(x));
    const small = (x) => x.lt(TWO53) ? x.toNumber() : null;
    let approx = false; // set when an extrapolated iteration was used

    // hyper-logarithm at level k (inverse of h ↦ b{k}h) and its forward map
    function arrowB(k, h) { return k === 1 ? B.pow(h) : B.arrow(k)(h); }
    // H_k = inverse of h ↦ b{k}h, found by bisection on metanum's own forward map so that the pair is
    // consistent (metanum's hyper_log(b)(k) returns NaN for most bases/values). Past height 2^53 the base no
    // longer matters and the argument of the outermost operator is read structurally.
    // cache keys must be exact: metanum's toString keeps 7 decimals, so distinct values would collide
    const vkey = (v) => JSON.stringify(v.toJSON());
    const hlMemo = new Map();
    function hyperLog(k, v) {
      if (k === 1) return v.log(b);
      const mk = k + '|' + vkey(v);
      if (hlMemo.has(mk)) return hlMemo.get(mk);
      let r;
      if (v.lte(1)) r = v.sub(1);
      else {
        let hi = 1;
        while (arrowB(k, hi).lt(v) && hi < TWO53) hi *= 2;
        if (hi >= TWO53) r = bigLog(k, v);
        else {
          let lo = hi / 2 >= 1 ? hi / 2 : 0;
          for (let i = 0; i < 64; i++) { const mid = (lo + hi) / 2; if (mid === lo || mid === hi) break; if (arrowB(k, mid).lt(v)) lo = mid; else hi = mid; }
          r = new M(hi);
        }
      }
      hlMemo.set(mk, r);
      return r;
    }
    // H_k(v) past height 2^53. If the outermost operator is level k, undo one application of it;
    // if it is higher, use the identity b{k+1}h = b{k}(b{k+1}(h−1))  ⇒  H_k(v) = b{k+1}(H_{k+1}(v) − 1).
    function bigLog(k, v) {
      const j = v.toJSON();
      if (j.layer > 0 || j.array.length > 1) return v; // above every finite level: H_k(v) ≈ v
      const r0 = j.array[0];
      let top = r0.length - 1;
      while (top > 0 && !r0[top]) top--;
      if (top <= k) return structuralArg(k, v);
      if (k + 1 > 19) return v;
      const h1 = hyperLog(k + 1, v);
      if (h1.isNaN()) return v;
      return arrowB(k + 1, h1.sub(1));
    }
    // read the argument of the outermost 10{k} directly (for huge heights the base does not matter)
    function structuralArg(k, v) {
      const j = v.toJSON();
      if (j.layer > 0 || j.array.length > 1) return v; // above every finite level: H_k(v) ≈ v
      const r0 = j.array[0];
      let top = r0.length - 1;
      while (top > 0 && !r0[top]) top--;
      if (top > k) return v;
      if (top < k) return new M(NaN);
      const a = r0.slice();
      a[top] = a[top] - 1;
      return M.fromObject({ sign: 1, array: [a], layer: 0 });
    }

    const gMemo = new Map(), baseMemo = new Map(), dMemo = new Map();
    const key = (a) => text(a);

    function g(a) {
      let s = new M(0);
      for (const t of a) s = s.add(gTerm(t).mul(t.c));
      return s;
    }
    function level(lam) {
      const L = g(lam);
      const n = small(L);
      if (n === null || n > LCAP) throw new Error('first Veblen argument ' + text(lam) + ' has g = ' + L.toString() + ' (engine limit ' + LCAP + ')');
      return n;
    }
    // largest fixed point Z ≤ x of φ(lam,·): a term φ(μ,…) with μ > lam
    function fixedBelow(x, lam) {
      if (!x.length) return null;
      const t = x[0];
      if (cmp(t.lam, lam) > 0) return t;
      return fixedBelow(t.arg, lam); // φ(μ',η) with μ' ≤ lam contains exactly the fixed points ≤ η
    }
    // g(x) − g(Z) for Z ≤ x
    function diff(x, Z) {
      if (cmpTerm(x[0], Z) === 0) return gTerm(Z).mul(x[0].c - 1).add(g(x.slice(1)));
      return g(x).sub(gTerm(Z));
    }
    function gTerm(t) {
      if (isOneTerm(t)) return new M(1);
      const k = key(asOrd(t));
      if (gMemo.has(k)) return gMemo.get(k);
      const L = level(t.lam);
      const Z = fixedBelow(t.arg, t.lam);
      const r = Z ? succIter(L, gTerm(Z), diff(t.arg, Z)) : succIter(L, base(L), g(t.arg));
      gMemo.set(k, r);
      return r;
    }
    function base(L) {
      if (L === 0) return new M(1);
      if (baseMemo.has(L)) return baseMemo.get(L);
      let y = new M(0);
      const b0 = base(L - 1);
      for (let i = 0; i <= b; i++) y = succIter(L - 1, b0, y);
      baseMemo.set(L, y);
      return y;
    }
    // one step S_L
    function succ1(L, E) {
      if (L === 0) return E.mul(b);
      // y_0 = E+1, y_{k+1} = S_{L−1}^{N_k}(E) with N_k = y_k − E. The differences are tracked directly
      // (N_0 = 1, and for L−1 = 0: N_{k+1} = E·(b^{N_k} − 1)) because E+1 and 10·E are often
      // indistinguishable from E at metanum's precision.
      let N = new M(1), y = E;
      for (let k = 0; k < b; k++) {
        y = succIter(L - 1, E, N);
        N = L - 1 === 0 ? E.mul(B.pow(N).sub(1)) : y.sub(E);
        if (N.lte(0)) N = y;
      }
      return y;
    }
    // asymptotic increment of H_{L+1} per S_L step
    function dStep(L) {
      if (dMemo.has(L)) return dMemo.get(L);
      let e = base(L);
      let h0 = hyperLog(L + 1, e), d = NaN;
      for (let i = 0; i < 3; i++) {
        const e2 = succ1(L, e);
        const h1 = hyperLog(L + 1, e2);
        const dd = h1.sub(h0);
        if (h1.lt(TWO53) && dd.gt(0)) d = dd.toNumber();
        e = e2; h0 = h1;
      }
      if (!(d > 0)) d = b - 1;
      dMemo.set(L, d);
      return d;
    }
    // S_L^N(E)
    const EXACT_STEPS = 32;
    function succIter(L, E, N) {
      N = num(N);
      if (N.lte(0)) return E;
      if (L === 0) return E.mul(B.pow(N));
      const n = small(N);
      if (n !== null && n <= EXACT_STEPS) { // few steps: apply S_L exactly (keeps small differences visible)
        let e = E;
        for (let i = 0; i < n; i++) e = succ1(L, e);
        return e;
      }
      approx = true;
      const h = hyperLog(L + 1, E);
      if (h.isNaN()) return E;
      return arrowB(L + 1, h.add(N.mul(dStep(L))));
    }
    // largest N ≥ 0 with S_L^N(E) ≤ v  (null if E > v)
    function maxN(L, E, v) {
      if (E.gt(v)) return null;
      if (L === 0) {
        let n = v.div(E).log(b).floor();
        if (n.lt(0)) n = new M(0);
        if (n.lt(TWO53)) { // tidy against rounding, but only while the products are distinguishable
          let k = n.toNumber();
          for (let i = 0; i < 3 && k > 0 && E.mul(B.pow(k)).gt(v); i++) k--;
          for (let i = 0; i < 3; i++) { const a1 = E.mul(B.pow(k + 1)); if (a1.lte(v) && !a1.eq(E.mul(B.pow(k)))) k++; else break; }
          return new M(k);
        }
        return n;
      }
      // step exactly first: near huge values one S_L step only changes low-order parts of the array,
      // which hyper-log differences cannot see
      let e = E, i = 0;
      for (; i < EXACT_STEPS; i++) {
        const e2 = succ1(L, e);
        if (e2.gt(v)) return new M(i);
        if (e2.eq(e)) break; // no visible change any more: fall through to the hyper-log estimate
        e = e2;
      }
      approx = true;
      const hv = hyperLog(L + 1, v), hE = hyperLog(L + 1, E);
      let n;
      if (hE.lt(TWO53)) n = hv.sub(hE).div(dStep(L)).floor(); // E's height is known exactly
      else if (farAbove(L + 2, v, E)) n = hv.div(dStep(L)).floor(); // v is a whole level above E: N ≈ H(v)/d
      else n = new M(i); // the difference is below metanum's resolution: report what was visible
      return n.lt(i) ? new M(i) : n;
    }

    // is v at least one application of b{k} above E, for the first level k where the heights are readable?
    function farAbove(k, v, E) {
      for (; k <= 19; k++) {
        const hv = hyperLog(k, v), hE = hyperLog(k, E);
        if (hE.lt(TWO53)) return hv.gte(TWO53) || hv.sub(hE).gte(1);
      }
      return false;
    }

    // ── max-ordinal inverse: the largest α (in this notation) with g_α(b) ≤ v ──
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
    // greedy descent; `trace` collects the steps; terms below the float resolution are cut ("+ …")
    // work budget for one top-level inverse (deep nestings carry little information anyway)
    let budget = 0, deadline = 0, lastTrunc = false, cuts = 0; // cuts: readings stopped by the depth/work caps
    const ordMemo = new Map();
    function maxOrd(v, opt = {}) {
      v = num(v).floor();
      const depth = opt.depth || 0, trace = opt.trace || null;
      const maxTerms = opt.maxTerms || (depth === 0 ? 6 : depth === 1 ? 3 : depth === 2 ? 2 : 1); // deep nestings (ε_ε_ε_…) keep only their leading term
      if (v.lt(1)) return { ord: ZERO, trunc: false };
      if (v.lt(TWO53) && v.lt(base(1))) return { ord: maxOrdInt(v.toNumber()), trunc: false };
      if (depth > 40 || budget <= 0) { cuts++; return { ord: ZERO, trunc: true }; }
      const mk = vkey(v) + '|' + maxTerms;
      if (!trace && ordMemo.has(mk)) return ordMemo.get(mk);
      const cuts0 = cuts;
      const res = maxOrdBody(v, depth, maxTerms, trace);
      // cache only complete readings: one cut by the depth or work cap depends on where it was asked from
      if (!trace && cuts === cuts0) ordMemo.set(mk, res);
      return res;
    }
    function maxOrdBody(v, depth, maxTerms, trace) {
      let out = ZERO, rem = v, trunc = false;
      for (let termNo = 0; termNo < maxTerms && rem.gte(1); termNo++) {
        if (rem.lt(TWO53) && rem.lt(base(1))) { out = add(out, maxOrdInt(rem.toNumber())); rem = new M(0); break; }
        lastTrunc = false;
        const t = bestTerm(rem, depth, trace);
        if (lastTrunc) { out = add(out, asOrd(t)); trunc = true; rem = new M(0); if (trace && depth === 0) trace.push({ term: text(asOrd(t)), html: html(asOrd(t)), coef: 1, g: gTerm(t), remainder: null }); break; }
        const G = gTerm(t);
        let c = rem.div(G).floor();
        if (c.lt(1)) c = new M(1);
        const cn = c.lt(TWO53) ? c.toNumber() : 1;
        const used = G.mul(cn);
        const r2 = rem.sub(used);
        out = add(out, mulNat(asOrd(t), cn));
        if (trace && depth === 0) trace.push({ term: text(asOrd(t)), html: html(asOrd(t)), coef: cn, g: G, remainder: r2.gt(0) ? r2 : new M(0) });
        // anything smaller than the float resolution of v cannot be read back
        if (r2.lte(0) || (v.gt(TWO53) && r2.div(v).lt(1e-14))) { trunc = v.gt(TWO53) && !r2.eq(0); rem = new M(0); break; }
        rem = r2;
      }
      if (rem.gte(1)) trunc = true;
      return { ord: out, trunc };
    }
    // the largest single term φ(λ, η) with g ≤ v
    function bestTerm(v, depth, trace) {
      budget--;
      if (Date.now() > deadline) budget = 0; // wall-clock cap: at 10+ arrows each level's maxN is costly
      let Lmax = 0;
      while (Lmax + 1 <= LCAP && base(Lmax + 1).lte(v)) Lmax++;
      if (Lmax === LCAP && base(LCAP).lte(v)) throw new Error('value is past the engine limit (level ' + LCAP + ', i.e. ' + (LCAP + 1) + ' arrows)');
      let Z = null;
      for (let L = Lmax; L >= 0; L--) {
        if (Z && Date.now() > deadline) { lastTrunc = true; budget = 0; cuts++; return Z; }
        const lam = maxOrdInt(L);
        const N = Z ? maxN(L, gTerm(Z), v) : maxN(L, base(L), v);
        let sub = { ord: ZERO, trunc: false };
        if (N && N.gt(0)) sub = maxOrd(N, { depth: depth + 1 });
        const arg = Z ? add(asOrd(Z), sub.ord) : sub.ord;
        Z = phiTerm(lam, arg);
        // the argument was cut short: the lower levels would only describe the error, so stop here
        if (sub.trunc) { lastTrunc = true; return Z; }
      }
      lastTrunc = false; // nested readings above may have left the flag set; this term is complete
      return Z;
    }
    // the descent (walk) from α: limit → α[b], successor → predecessor; first `steps` nodes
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
    // how g(φ(λ,η)) is obtained, for display
    function explain(a) {
      if (!a.length) return [];
      const lines = [];
      for (const t of a) {
        if (isOneTerm(t)) { lines.push(t.c + ' contributes ' + t.c); continue; }
        const L = level(t.lam), Z = fixedBelow(t.arg, t.lam);
        const name = text(asOrd(t));
        if (Z) lines.push(name + ': level L = g(' + text(t.lam) + ') = ' + L + '; largest fixed point below the argument Z = ' + text(asOrd(Z)) + '; N = g(' + text(t.arg) + ') − g(Z); value = S_' + L + '^N(g(Z))' + (t.c > 1 ? ', times ' + t.c : ''));
        else lines.push(name + ': level L = ' + L + '; no fixed point below ' + text(t.arg) + '; N = g(' + text(t.arg) + '); value = S_' + L + '^N(base(' + L + '))' + (t.c > 1 ? ', times ' + t.c : ''));
      }
      return lines;
    }
    return {
      b, g: (a) => { approx = false; const r = g(a); return { value: r, approx }; },
      gTerm, base: (L) => base(L), succ1, succIter, dStep, maxN,
      maxOrd: (v, opt) => { approx = false; budget = (opt && opt.budget) || 300; deadline = Date.now() + ((opt && opt.ms) || 1200); const r = maxOrd(v, opt); r.approx = approx; r.budgetHit = budget <= 0; return r; },
      maxOrdInt, walk, explain, LCAP,
    };
  }

  return { ZERO, nat, W, phi, omegaPow, add, mul, pow, cmp, fs, isSucc, pred, text, html, parse, forBase };
});
