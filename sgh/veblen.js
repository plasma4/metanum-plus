// sgh/veblen.js — the slow-growing hierarchy past Γ₀: Veblen functions of several arguments.
// See docs/sgh.md. Builds on sgh/engine.js (which stays the exact engine below Γ₀).
//
// Ordinals: Cantor normal form plus φ(a_k, …, a_1, a_0, η) with any number of arguments, each an
// ordinal of the notation. φ(a, η) is the two-argument function of sgh/engine.js, φ(1, 0, η) = Γ_η,
// φ(1, 0, 0, 0) is the Ackermann ordinal. With ordinal positions (rule 5) it runs past the small Veblen
// ordinal φ(1@ω) and ends below the large one.
//
// The idea, in one line: a term is still "a level and a count", but the level is now a list of numbers.
//
//   φ(a_k, …, a_1, a_0, η)   ↔   the count of the operator 10{β},   β = ω^k·g(a_k) + … + ω·g(a_1) + g(a_0)
//
// and MetaNum stores exactly that: a row [count, a0, a1, …, ak] is "apply 10{a0 + a1·ω + …} count times".
// The rules (they follow from the standard fundamental sequences; docs/sgh.md has the derivations):
//  1. A successor level β = γ+1 (a0 ≥ 1): one step of η is b−1 more applications of 10{β};
//     base(β) = g(φ(β; 0)) is b applications of 10{β} on base(γ).
//  2. A limit level β (a0 = 0, lowest non-zero digit at position j): one step of η is b more applications
//     of 10{β}; base(β) is b applications on base(β with that digit lowered by one), except at β = ω^j,
//     where the iteration starts from 0 and the first two rounds are small.
//  3. A digit beyond 2^53 (an argument that is itself a large ordinal) cannot be stored as a level. The
//     level rounds up to the next limit level and the digit becomes its argument:
//         g(φ(1, λ, 0)) = 10{ω·2}(g(λ)),   g(φ(λ, 0, 0)) = 10{ω²}(g(λ)),   g(φ(λ, 0)) = 10{ω}(g(λ)).
//  4. A count beyond 2^53 moves up one level: (10{β})^N (E) = 10{β+1}(N).
//  5. A position may be an ordinal too: φ(1@ω) is "1 at position ω" (positions count from the right,
//     position 0 is η, so φ(1@2) = φ(1, 0, 0) = Γ₀). φ(1@ω) is the small Veblen ordinal; the limit of
//     φ(1@φ(1@…)) is the large Veblen ordinal, where this notation ends. At base b a position P is the
//     digit ω^(g(P)−1) of the level, because φ(1@ω)[b] = φ(1@b). MetaNum stores levels below ω^19
//     exactly; above that the evaluator returns MetaNum's marker for the level and says so.
// Everything is "exact at the precision a MetaNum stores", as in sgh/engine.js.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.makeSGHVeblen = factory;
})(typeof self !== 'undefined' ? self : this, function makeSGHVeblen(M, engineFactory) {
  'use strict';
  const makeEngine = engineFactory || (typeof module === 'object' && module.exports ? require('./engine.js') : makeSGHEngine);
  const E = makeEngine(M);
  const TWO53 = 9007199254740992;

  // ───────────────────────── ordinal notation ─────────────────────────
  // An ordinal is an array of terms in decreasing order. A term is { lam, hi, arg, c }:
  //   φ(hi[n-1], …, hi[0], lam, arg) · c        (hi is absent or empty for the two-argument function)
  // so a term without `hi` is exactly a term of sgh/engine.js. lam = [] and no hi means ω^arg.
  const ZERO = Object.freeze([]);
  const nat = (n) => (n <= 0 ? ZERO : [{ lam: ZERO, arg: ZERO, c: n }]);
  const isZero = (a) => a.length === 0;
  // A term may also carry `tf`: level arguments at transfinite positions, [{ p, a }] with p ≥ ω, highest first.
  const hasHi = (t) => !!(t.hi && t.hi.length);
  const hasTf = (t) => !!(t.tf && t.tf.length);
  const isOneTerm = (t) => isZero(t.lam) && !hasHi(t) && !hasTf(t) && isZero(t.arg);
  const asOrd = (t) => [Object.assign({}, t, { c: 1 })];
  const isNat = (a) => a.length === 0 || (a.length === 1 && isOneTerm(a[0]));
  const natVal = (a) => (a.length ? a[0].c : 0);
  const width = (t) => 1 + (t.hi ? t.hi.length : 0);
  const at = (t, i) => (i === 0 ? t.lam : (t.hi && t.hi[i - 1]) || ZERO); // level argument at position i
  const levelArgs = (t) => { const out = []; for (let i = 0; i < width(t); i++) out.push(at(t, i)); return out; };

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
  // A position is a key: a number i (the finite index: digit ω^i, written φ(…@(i+1))) or an ordinal p ≥ ω.
  const keyCmp = (x, y) => {
    const nx = typeof x === 'number', ny = typeof y === 'number';
    if (nx && ny) return x < y ? -1 : x > y ? 1 : 0;
    if (nx) return -1;
    if (ny) return 1;
    return cmp(x, y);
  };
  // the non-zero level arguments of t, highest position first: [key, argument]
  function slots(t) {
    const out = [];
    if (t.tf) for (const s of t.tf) out.push([s.p, s.a]);
    for (let i = width(t) - 1; i >= 0; i--) { const a = at(t, i); if (!isZero(a)) out.push([i, a]); }
    return out;
  }
  // the highest position where the levels of s and t differ: { key, c } with c the sign of s − t there
  function firstDiff(s, t) {
    const S = slots(s), T = slots(t);
    let i = 0, j = 0;
    while (i < S.length || j < T.length) {
      const k = i >= S.length ? -1 : j >= T.length ? 1 : keyCmp(S[i][0], T[j][0]);
      if (k > 0) return { key: S[i][0], c: 1 };
      if (k < 0) return { key: T[j][0], c: -1 };
      const c = cmp(S[i][1], T[j][1]);
      if (c) return { key: S[i][0], c };
      i++; j++;
    }
    return null;
  }
  // Veblen comparison. Find the highest position where the level arguments differ. If s is smaller
  // there, s < t exactly when every argument of s below that position is below t (and the mirror image).
  function cmpTerm(s, t) {
    if (s === t) return 0;
    const d = firstDiff(s, t);
    if (!d) return cmp(s.arg, t.arg);
    return d.c < 0 ? belowAll(s, d.key, t) : -belowAll(t, d.key, s);
  }
  // −1 if every argument of s below position `key` is < t; 0 if s equals t (one of them IS t and the rest
  // are zero, so s is that fixed point); 1 otherwise.
  function belowAll(s, key, t) {
    const T = asOrd(t);
    const lower = slots(s).filter((x) => keyCmp(x[0], key) < 0).map((x) => x[1]); // from the highest down
    lower.push(s.arg);
    for (let k = 0; k < lower.length; k++) {
      const c = cmp(lower[k], T);
      if (c > 0) return 1;
      if (c === 0) { for (let m = k + 1; m < lower.length; m++) if (!isZero(lower[m])) return 1; return 0; }
    }
    return -1;
  }
  // position where the level of u first exceeds the level of v (reading from the top), or null
  function levelAbove(u, v) {
    const d = firstDiff(u, v);
    return d && d.c > 0 ? d.key : null;
  }
  // is the single term z a fixed point of η ↦ φ(level of t; η)?
  function isFixedOf(z, t) {
    const K = levelAbove(z, t);
    if (K === null) return false;
    const Z = asOrd(z);
    for (const [k, a] of slots(t)) if (keyCmp(k, K) < 0 && cmp(a, Z) >= 0) return false;
    return true;
  }
  // the term φ(args…, arg), normalised: fixed points collapse (φ(0, ε₀) = ε₀, φ(Γ₀, 0) = Γ₀, φ(SVO@3) = SVO).
  // args[i] is the argument at finite index i (position i+1); tf lists arguments at ordinal positions.
  function phiTerm(args, arg, tf) {
    args = args.slice();
    const high = [];
    for (const s of tf || []) {
      if (isZero(s.a)) continue;
      if (isNat(s.p)) { // a finite position written with @
        const q = natVal(s.p);
        if (q < 1) throw new Error('position 0 is the last argument');
        if (args[q - 1] && !isZero(args[q - 1])) throw new Error('position ' + q + ' is given twice');
        args[q - 1] = s.a;
      } else high.push({ p: s.p, a: s.a });
    }
    for (let i = 0; i < args.length; i++) if (!args[i]) args[i] = ZERO;
    high.sort((x, y) => cmp(y.p, x.p));
    for (let i = 1; i < high.length; i++) if (cmp(high[i - 1].p, high[i].p) === 0) throw new Error('position ' + text(high[i].p) + ' is given twice');
    let n = args.length;
    while (n > 1 && isZero(args[n - 1])) n--;
    const t = { lam: args[0] || ZERO, hi: n > 1 ? args.slice(1, n) : undefined, arg: arg || ZERO, c: 1 };
    if (high.length) t.tf = high;
    if (t.arg.length === 1 && t.arg[0].c === 1 && isFixedOf(t.arg[0], t)) return t.arg[0];
    if (isZero(t.arg)) {
      const S = slots(t);
      if (S.length) {
        // the lowest non-zero argument: if it is itself a term whose level beats t's above its position, t = that term
        const [j, a] = S[S.length - 1];
        if (a.length === 1 && a[0].c === 1 && !isOneTerm(a[0])) {
          const z = a[0], K = levelAbove(z, t);
          if (K !== null && keyCmp(K, j) > 0) {
            let ok = true;
            for (const [m, x] of S) if (keyCmp(m, j) > 0 && keyCmp(m, K) < 0 && cmp(x, asOrd(z)) >= 0) ok = false;
            if (ok) return z;
          }
        }
      }
    }
    return t;
  }
  const phi = (...xs) => [phiTerm(xs.slice(0, -1).reverse(), xs[xs.length - 1])]; // phi(a_k, …, a_0, η)
  const omegaPow = (e) => [phiTerm([ZERO], e)];
  const W = omegaPow(nat(1));

  function add(a, b) {
    if (!b.length) return a;
    if (!a.length) return b;
    const t0 = b[0], out = [];
    for (const t of a) {
      const c = cmpTerm(t, t0);
      if (c > 0) out.push(t);
      else if (c === 0) { out.push(Object.assign({}, t0, { c: t.c + t0.c })); return out.concat(b.slice(1)); }
      else break;
    }
    return out.concat(b);
  }
  const isOmegaPower = (t) => isZero(t.lam) && !hasHi(t) && !hasTf(t);
  const lexp = (t) => (isOmegaPower(t) ? t.arg : asOrd(t)); // t = ω^lexp(t)
  function mulNat(a, n) {
    if (n <= 0 || !a.length) return ZERO;
    return [Object.assign({}, a[0], { c: a[0].c * n }), ...a.slice(1)];
  }
  function mul(a, b) {
    if (!a.length || !b.length) return ZERO;
    let out = ZERO;
    for (const s of b) {
      if (isOneTerm(s)) out = add(out, mulNat(a, s.c));
      else out = add(out, mulNat(omegaPow(add(lexp(a[0]), lexp(s))), s.c));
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
        if (isNat(a)) x = isNat(e) ? omegaPow(nat(natVal(e) - 1)) : omegaPow(e);
        else x = mul(lexp(a[0]), omegaPow(e));
        f = omegaPow(x);
        if (s.c > 1) f = omegaPow(mul(lexp(f[0]), nat(s.c)));
      }
      out = mul(out, f);
    }
    return out;
  }
  const isSucc = (a) => a.length > 0 && isOneTerm(a[a.length - 1]);
  // does the ordinal use only the two-argument function (so sgh/engine.js can take it as it is)?
  function isBinary(a) {
    for (const t of a) { if (hasHi(t) || hasTf(t)) return false; if (!isBinary(t.lam) || !isBinary(t.arg)) return false; }
    return true;
  }

  // ── text ──
  const NAMES = ['', 'ε', 'ζ', 'η'];
  const isGamma = (t) => !hasTf(t) && hasHi(t) && t.hi.length === 1 && isNat(t.hi[0]) && natVal(t.hi[0]) === 1 && isZero(t.lam);
  function text(a) {
    if (!a.length) return '0';
    return a.map((t) => {
      if (isOneTerm(t)) return String(t.c);
      let s;
      if (isGamma(t)) s = 'Γ_' + index(wrap(t.arg));
      else if (atForm(t)) s = 'φ(' + atParts(t, wrap).join(', ') + ')';
      else if (hasHi(t)) s = 'φ(' + levelArgs(t).reverse().map(text).join(', ') + ', ' + text(t.arg) + ')';
      else if (isZero(t.lam)) s = isNat(t.arg) && natVal(t.arg) === 1 ? 'ω' : 'ω^' + wrap(t.arg);
      else if (isNat(t.lam) && natVal(t.lam) <= 3) s = NAMES[natVal(t.lam)] + '_' + index(wrap(t.arg));
      else s = 'φ(' + text(t.lam) + ', ' + text(t.arg) + ')';
      return t.c === 1 ? s : s + '·' + t.c;
    }).join(' + ');
  }
  // the @ form: used when a position is an ordinal, or for a long list that is mostly zeros
  const atForm = (t) => hasTf(t) || (width(t) >= 7 && slots(t).length <= 2);
  function atParts(t, w) {
    const parts = slots(t).map(([k, a]) => w(a) + '@' + (typeof k === 'number' ? String(k + 1) : w(k)));
    if (!isZero(t.arg)) parts.push(w(t.arg) + '@0');
    return parts;
  }
  const index = (s) => (/\^/.test(s) && !/^(?:\(|φ\(.*\)$)/.test(s) ? '(' + s + ')' : s); // ε_(ω^2), since ε_ω^2 reads as (ε_ω)^2
  function wrap(a) {
    if (!a.length) return '0';
    const s = text(a);
    return a.length === 1 && (a[0].c === 1 || isOneTerm(a[0])) && !/[ ,]/.test(s) ? s : '(' + s + ')';
  }

  // ── the same ordinals with Buchholz's ψ (ψ_0), an ordinal collapsing function ──
  // ψ(0) = 1, ψ(1) = ω and ψ(α) = ω^α up to ε₀ = ψ(Ω); then ζ₀ = ψ(Ω^2), Γ₀ = ψ(Ω^Ω), and the small Veblen ordinal is
  // ψ(Ω^Ω^ω). A term φ(…, a_1, a_0, η) of level Λ = … + Ω·a_1 + a_0 is
  //   ψ(Ω^Λ·(1+η))       where it has no fixed point below it,
  //   ψ(A + Ω^Λ·δ)       where Z = ψ(A) is the largest one, and η = Z + δ  (ε_(ζ₀+1) = ψ(Ω^2 + Ω), ω^(ε₀·2) = ψ(Ω + ψ(Ω)))
  // The argument of ψ is kept as { big: [{ level: slots, c }, …] for Ω^level·c, highest first; rest: countable }.
  function largestFixed(t) { // the largest term inside t whose level is above that of t
    let best = null;
    const look = (a) => a.forEach((u) => {
      if (isOneTerm(u)) return;
      if (levelAbove(u, t) !== null && (best === null || cmpTerm(u, best) > 0)) best = u;
      look(u.arg);
      for (const s of slots(u)) look(s[1]);
    });
    look(t.arg);
    for (const s of slots(t)) look(s[1]);
    return best;
  }
  function psiArgument(t) {
    const level = slots(t), Z = largestFixed(t);
    let big = [], count = t.arg;
    if (Z !== null) {
      big = psiArgument(Z).big;
      const first = count[0], start = cmpTerm(phiTerm(levelArgs(t), ZERO, t.tf), Z); // φ(…, 0) against Z
      if (start > 0) count = add(nat(1), count);                                       // Z is in the level, φ(Γ₀+1, η)
      else if (start < 0 && first && cmpTerm(first, Z) === 0) count = first.c > 1 ? [Object.assign({}, first, { c: first.c - 1 }), ...count.slice(1)] : count.slice(1);
    } else if (level.length) count = add(nat(1), count);
    if (!level.length) return { big, rest: count };
    return { big: count.length ? big.concat([{ level, c: count }]) : big, rest: ZERO };
  }
  // and back: { big: [{ e: such an argument, c }, …], rest }, with Ω^e·c, as parse() reads it. Throws past the large Veblen
  // ordinal, with that argument in `error.psi`.
  function fromPsi(A) {
    let Z = null;
    for (const b of A.big) {
      if (b.e.big.some((x) => x.e.big.length)) throw Object.assign(new Error('ψ of this argument is past the large Veblen ordinal'), { psi: A });
      const tf = b.e.big.map((x) => ({ p: x.e.rest.length && !isNat(x.e.rest) ? x.e.rest : add(x.e.rest, nat(1)), a: x.c }));
      if (b.e.rest.length) tf.push({ p: nat(1), a: b.e.rest });
      const start = Z === null ? 1 : cmpTerm(phiTerm([], ZERO, tf), Z);
      Z = phiTerm([], start > 0 ? (isNat(b.c) ? nat(natVal(b.c) - 1) : b.c) : start < 0 ? add(asOrd(Z), b.c) : b.c, tf);
    }
    return Z !== null && !A.rest.length ? Z : phiTerm([ZERO], Z === null ? A.rest : add(asOrd(Z), A.rest));
  }
  const bigOf = (rest) => ({ big: [], rest });
  function cmpBig(A, B) {
    for (let i = 0; i < Math.max(A.big.length, B.big.length); i++) {
      if (!A.big[i] || !B.big[i]) return A.big[i] ? 1 : -1;
      const c = cmpBig(A.big[i].e, B.big[i].e) || cmp(A.big[i].c, B.big[i].c);
      if (c) return c;
    }
    return cmp(A.rest, B.rest);
  }
  function addBig(A, B) {
    if (!B.big.length) return { big: A.big, rest: add(A.rest, B.rest) };
    const e = B.big[0].e, same = A.big.find((x) => cmpBig(x.e, e) === 0), over = A.big.filter((x) => cmpBig(x.e, e) > 0);
    return { big: over.concat([{ e, c: same ? add(same.c, B.big[0].c) : B.big[0].c }], B.big.slice(1)), rest: B.rest };
  }

  // Plain ASCII, which parse() reads as well: ψ(Ω^2·3 + ε_0) is psi(W^2*3 + e_0)
  const PLAIN = { 'φ': 'phi', 'ψ': 'psi', 'ω': 'w', 'Ω': 'W', 'ε': 'e', 'ζ': 'z', 'η': 'eta', 'Γ': 'G', '·': '*', '…': '...', '∞': 'Infinity', '₀': '_0' };
  const plain = (s) => String(s).replace(/[φψωΩεζηΓ·…∞₀]/g, (c) => PLAIN[c]);

  function cmpLevel(s, t) {
    for (let i = 0; i < Math.max(s.length, t.length); i++) {
      if (!s[i] || !t[i]) return s[i] ? 1 : -1;
      const c = keyCmp(s[i][0], t[i][0]) || cmp(s[i][1], t[i][1]);
      if (c) return c;
    }
    return 0;
  }
  function cmpPsi(A, B) { // ψ(A) < ψ(B) exactly when A < B
    for (let i = 0; i < Math.max(A.big.length, B.big.length); i++) {
      if (!A.big[i] || !B.big[i]) return A.big[i] ? 1 : -1;
      const c = cmpLevel(A.big[i].level, B.big[i].level) || cmp(A.big[i].c, B.big[i].c);
      if (c) return c;
    }
    return cmp(A.rest, B.rest);
  }
  const plainOmega = (a) => a.every((t) => !slots(t).length && plainOmega(t.arg)); // below ε₀
  // Below ε₀ an ordinal inside a ψ is written with ω. outer: ω^a is ψ(a) as well. Texts are cut at about `room` characters.
  function psiText(a, outer, room = 1500) {
    if (!a.length) return '0';
    if (room <= 0) return '…';
    if (!outer && plainOmega(a)) return text(a);
    return a.map((t) => {
      if (isOneTerm(t)) return String(t.c);
      const s = !outer && plainOmega([t]) ? text(asOrd(t)) : 'ψ(' + psiArgumentText(psiArgument(t), room - 3) + ')';
      return t.c === 1 ? s : s + '·' + t.c;
    }).join(' + ');
  }
  const psiWrap = (s) => (/^(?:[^ +·^,@()]+|ψ\([^()]*\))$/.test(s) ? s : '(' + s + ')');
  function psiArgumentText(A, room) {
    const parts = [], left = () => room - parts.reduce((n, s) => n + s.length, 0);
    for (const b of A.big) {
      const level = b.level.map(([k, d]) => {
        const digit = psiText(d, false, left()), key = typeof k === 'number' ? String(k) : psiText(k, false, left());
        if (key === '0') return digit;
        const base = key === '1' ? 'Ω' : 'Ω^' + psiWrap(key);
        return digit === '1' ? base : base + '·' + psiWrap(digit);
      }).join(' + ');
      const c = psiText(b.c, false, left()), base = level === '1' ? 'Ω' : 'Ω^' + psiWrap(level);
      parts.push(c === '1' ? base : base + '·' + psiWrap(c));
    }
    if (A.rest.length || !parts.length) parts.push(psiText(A.rest, false, left()));
    return parts.join(' + ');
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function html(a, depth = 0) {
    if (depth > 2) { const s = text(a); return '<span class="flat">' + esc(s.length > 60 ? s.slice(0, 58) + '…' : s) + '</span>'; }
    if (!a.length) return '0';
    return a.map((t) => {
      if (isOneTerm(t)) return String(t.c);
      let s;
      if (isGamma(t)) s = 'Γ<sub>' + html(t.arg, depth + 1) + '</sub>';
      else if (atForm(t)) s = 'φ(' + atParts(t, (x) => (/[ ,]/.test(text(x)) ? '(' + html(x, depth + 1) + ')' : html(x, depth + 1))).join(', ') + ')';
      else if (hasHi(t)) s = 'φ(' + levelArgs(t).reverse().map((x) => html(x, depth + 1)).join(', ') + ', ' + html(t.arg, depth + 1) + ')';
      else if (isZero(t.lam)) s = isNat(t.arg) && natVal(t.arg) === 1 ? 'ω' : 'ω<sup>' + html(t.arg, depth + 1) + '</sup>';
      else if (isNat(t.lam) && natVal(t.lam) <= 3) s = NAMES[natVal(t.lam)] + '<sub>' + html(t.arg, depth + 1) + '</sub>';
      else s = 'φ(' + html(t.lam, depth + 1) + ', ' + html(t.arg, depth + 1) + ')';
      return t.c === 1 ? s : s + '·' + t.c;
    }).join(' + ');
  }

  // ── parser: w ω · e_x ε_x · z_x ζ_x · eta_x η_x · G_x Γ_x · phi(a, …, b) φ(a, …, b) · phi(a@p, …) · SVO · + * ^ ( ) · numbers ──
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
    function position() {
      if (peek() === '(') { // a position written as a list, (1,0), is the large Veblen ordinal or more
        let d = 0;
        for (let q = p; q < s.length; q++) {
          if (s[q] === '(') d++;
          else if (s[q] === ')') { if (--d === 0) break; }
          else if (d === 1 && (s[q] === ',' || s[q] === '@')) throw new Error('a position such as (1,0) is the large Veblen ordinal or more; this notation stops below it (sgh/inverse.js names those levels)');
        }
      }
      return sum();
    }
    // inside ψ( ): the same with Ω, W or Omega
    function bigSum() { let a = bigProduct(); while (peek() === '+') { p++; a = addBig(a, bigProduct()); } return a; }
    function bigProduct() {
      let a = bigPower();
      while (peek() === '*') {
        p++;
        const b = bigPower();
        if (!a.big.length && !b.big.length) { a = bigOf(mul(a.rest, b.rest)); continue; }
        if (b.big.length || a.big.length !== 1 || a.rest.length) throw new Error('inside ψ, write a product as Ω^a·c with c below Ω');
        a = b.rest.length ? { big: [{ e: a.big[0].e, c: mul(a.big[0].c, b.rest) }], rest: ZERO } : bigOf(ZERO);
      }
      return a;
    }
    function bigPower() {
      const m = s.slice(p).match(/^\((?:Ω|W|Omega)\^\)\^(\d+)/); // (Ω^)^311 (…) is Ω^ 311 times in front of (…)
      if (m) {
        p += m[0].length;
        let a = bigAtom(), n = Number(m[1]);
        if (n > 64) throw Object.assign(new Error('ψ of this argument is past the large Veblen ordinal'), { psi: { big: [{ e: a, c: nat(1) }], rest: ZERO, more: n - 1 } });
        for (; n > 0; n--) a = { big: [{ e: a, c: nat(1) }], rest: ZERO };
        return a;
      }
      const a = bigAtom();
      if (peek() !== '^') return a;
      p++;
      const e = bigPower();
      if (!a.big.length && !e.big.length) return bigOf(pow(a.rest, e.rest));
      if (a.big.length !== 1 || a.rest.length || cmp(a.big[0].c, nat(1)) !== 0 || cmpBig(a.big[0].e, bigOf(nat(1))) !== 0) throw new Error('inside ψ only Ω itself takes a power: Ω^a');
      return e.big.length || e.rest.length ? { big: [{ e, c: nat(1) }], rest: ZERO } : bigOf(nat(1));
    }
    function bigAtom() {
      const m = s.slice(p).match(/^(Ω|W|Omega)/);
      if (m) { p += m[0].length; return { big: [{ e: bigOf(nat(1)), c: nat(1) }], rest: ZERO }; }
      if (peek() === '(') { p++; const a = bigSum(); expect(')'); return a; }
      return bigOf(atom());
    }
    function atom() {
      const rest = s.slice(p);
      let m;
      if ((m = rest.match(/^\d+/))) { p += m[0].length; return nat(+m[0]); }
      if (peek() === '(') { p++; const a = sum(); expect(')'); return a; }
      if (rest[0] === 'ω' || rest[0] === 'w') { p++; return W; }
      if ((m = rest.match(/^(psi|ψ)(_?0)?\(/))) { p += m[0].length; const A = bigSum(); expect(')'); return [fromPsi(A)]; }
      if ((m = rest.match(/^(phi|φ)\(/))) {
        p += m[0].length;
        const items = [];
        for (;;) {
          const a = sum();
          let pos = null;
          if (peek() === '@') { p++; pos = position(); }
          items.push([a, pos]);
          if (peek() !== ',') break;
          p++;
        }
        expect(')');
        if (items.some((x) => x[1] !== null)) {
          // the @ form: a@p puts a at position p (counted from the right, position 0 is the last argument)
          const args = [], tf = [];
          let arg = ZERO;
          items.forEach(([a, pos], i) => {
            if (pos === null) {
              if (i !== items.length - 1) throw new Error('in the @ form every argument needs a position (a bare last argument is position 0)');
              arg = a;
            } else if (isNat(pos) && natVal(pos) === 0) arg = a;
            else tf.push({ p: pos, a });
          });
          return [phiTerm(args, arg, tf)];
        }
        const xs = items.map((x) => x[0]);
        if (xs.length < 2) throw new Error('phi needs at least two arguments');
        return phi(...xs);
      }
      if (rest.startsWith('SVO')) { p += 3; return [phiTerm([], ZERO, [{ p: W, a: nat(1) }])]; }
      if ((m = rest.match(/^(eta|η)/))) { p += m[0].length; return phi(nat(3), subscript()); }
      if ((m = rest.match(/^(G|Γ)/))) { p += m[0].length; return phi(nat(1), ZERO, subscript()); }
      if ((m = rest.match(/^(e|ε)/))) { p += m[0].length; return phi(nat(1), subscript()); }
      if ((m = rest.match(/^(z|ζ)/))) { p += m[0].length; return phi(nat(2), subscript()); }
      throw new Error('cannot read "' + rest.slice(0, 12) + '"');
    }
    const r = sum();
    if (p !== s.length) throw new Error('unexpected "' + s.slice(p) + '"');
    return r;
  }

  // ───────────────────────── levels and MetaNum rows ─────────────────────────
  // A level is its digits, lowest first, without trailing zeros: [5] = 5 arrows' operator, [0, 1] = ω,
  // [3, 1] = ω+3, [0, 0, 2] = ω²·2. A MetaNum row [count, a0, a1, …] carries the same digits; a level
  // below maxCols lives in the first row instead, and a single-digit level above it is the row [count, k].
  const COLS = M.maxCols || 20, ROWS = M.maxRows || 20;
  const num = (x) => (x instanceof M ? x : M(x));
  const mk = (array) => M.fromObject({ sign: 1, layer: 0, array });
  const small = (x) => (x instanceof M ? (x.lt(TWO53) ? x.toNumber() : null) : x < TWO53 ? x : null);
  const trim = (lv) => { let n = lv.length; while (n > 0 && !lv[n - 1]) n--; return n === lv.length ? lv : lv.slice(0, n); };
  function cmpLv(a, b) {
    if (a.length !== b.length) return a.length < b.length ? -1 : 1;
    for (let i = a.length - 1; i >= 0; i--) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
    return 0;
  }
  const succLv = (lv) => { const o = lv.slice(); o[0] = (o[0] || 0) + 1; return o; };
  const lvText = (lv) => {
    if (!lv.length) return '0';
    const parts = [];
    for (let i = lv.length - 1; i >= 0; i--) if (lv[i]) parts.push(i === 0 ? String(lv[i]) : (i === 1 ? 'ω' : 'ω^' + i) + (lv[i] > 1 ? '·' + lv[i] : ''));
    return parts.join('+');
  };
  const rowLevel = (row) => (row.length === 2 ? [row[1]] : trim(row.slice(1)));
  const levelRow = (lv, count) => (lv.length <= 1 ? [count, lv[0] || 0] : [count].concat(lv));
  // What sits on top of v: { kind: 'plain' } | { kind: 'level', lv, count } | { kind: 'layer', layer, lv, count }
  function top(v) {
    const j = E.fields(v), a = j.array;
    const last = a.length > 1 ? a[a.length - 1] : null;
    if (j.layer > 0) return { kind: 'layer', layer: j.layer, lv: last ? rowLevel(last) : [], count: last ? last[0] : 0, array: a };
    if (last) return { kind: 'level', lv: rowLevel(last), count: last[0], array: a };
    const r0 = a[0];
    for (let i = r0.length - 1; i >= 1; i--) if (r0[i] > 0) return { kind: 'level', lv: [i], count: r0[i], array: a };
    return { kind: 'plain', lv: [], count: 0, array: a };
  }
  // (10{lv})^n (v) for v beyond 2^53: n more applications of that level; absorbed by anything higher
  function applyLevel(v, lv, n) {
    const t = top(v);
    if (t.kind === 'layer') return v;
    if (cmpLv(t.lv, lv) > 0) return v;
    const a = t.array.map((r) => r.slice());
    if (lv.length === 1 && lv[0] < COLS) {
      const r0 = a[0], k = lv[0];
      while (r0.length <= k) r0.push(0);
      r0[k] = Math.min(r0[k] + n, Number.MAX_SAFE_INTEGER);
    } else {
      const row = a.find((r, i) => i > 0 && cmpLv(rowLevel(r), lv) === 0);
      if (row) row[0] = Math.min(row[0] + n, Number.MAX_SAFE_INTEGER);
      else a.push(levelRow(lv, n));
    }
    return mk(a);
  }
  // v with n applications of its top level removed (null if v does not have that level on top)
  function peel(v, lv, n = 1) {
    const t = top(v);
    if (t.kind !== 'level' || cmpLv(t.lv, lv) !== 0) return null;
    const a = t.array.map((r) => r.slice());
    if (a.length === 1) { a[0][lv[0]] -= n; while (a[0].length > 1 && !a[0][a[0].length - 1]) a[0].pop(); }
    else { a[a.length - 1][0] -= n; if (a[a.length - 1][0] <= 0) a.pop(); }
    return mk(a);
  }
  // MetaNum keeps at most maxRows rows; see sgh/engine.js. `floorOf` is the lowest level that is stored.
  function floorOf(v) {
    const a = E.fields(v).array;
    if (a.length < ROWS) return null;
    let lo = null;
    for (let i = 1; i < a.length; i++) { const lv = rowLevel(a[i]); if (!lo || cmpLv(lv, lo) < 0) lo = lv; }
    return lo;
  }
  function clip(x, floor) {
    if (!floor) return x;
    const j = E.fields(x);
    if (j.layer > 0 || j.array.length < 2) return x;
    const keep = j.array.filter((r, i) => i === 0 || cmpLv(rowLevel(r), floor) >= 0);
    return keep.length === j.array.length ? x : mk(keep.map((r) => r.slice()));
  }

  const MARKER_NOTE = 'above level ω^18 MetaNum has no exact form: this is its marker for the level, a lower bound for the value';
  // ───────────────────────── the evaluator for one base b ─────────────────────────
  function forBase(b) {
    const eng = E.forBase(b);
    const gMemo = new Map(), baseMemo = new Map();
    const max = (x, y) => (x.gte(y) ? x : y);
    // MetaNum stores a level exactly while its digits fit one row: digit index ≤ maxCols − 2 (ω^18).
    const MAXIDX = COLS - 2;
    let usedMarker = false; // set when a value had to be replaced by MetaNum's marker for its level
    const layered = (array) => M.fromObject({ sign: 1, layer: 1, array });
    // 10{ω^e·d}(10), the marker MetaNum's own iterate() returns for a level too long for a row
    const levelMarker = (e, d) => layered([[10], [Math.max(1, Math.min(d, Number.MAX_SAFE_INTEGER)), e]]);
    // 10{ω^ω}(X) for a position X too large to be a digit index: MetaNum writes X into the first row.
    // Only a first row fits there, so higher rows of X are dropped, and an X that is already such a
    // marker stays as it is (MetaNum has no form for 10{ω^ω} applied twice).
    function iterMarker(X) {
      const j = E.fields(X);
      return j.layer === 0 ? layered([j.array[0].slice(), [1, 0, 1]]) : X;
    }

    // the next level down in the chain that base() and the reader walk: β−1, or β with its lowest
    // non-zero digit lowered by one (null when that leaves nothing, i.e. β = ω^j)
    function lower(lv) {
      const o = lv.slice();
      let j = 0;
      while (!o[j]) j++;
      o[j] -= 1;
      return trim(o);
    }
    const isLimit = (lv) => lv.length > 1 && !lv[0];
    const unit = (lv) => (isLimit(lv) ? b : b - 1); // applications of 10{lv} per successor step of η

    // base(β) = g(φ(β; 0))
    function base(lv) {
      if (lv.length <= 1) return eng.base(lv[0] || 0);
      const key = lv.join(',');
      if (baseMemo.has(key)) return baseMemo.get(key);
      const chain = [];
      let cur = lv, bottom = null;
      while (bottom === null) {
        if (cur.length <= 1) { bottom = eng.base(cur[0] || 0); break; }
        if (chain.length >= ROWS + 4) { bottom = eng.base(COLS - 1); break; } // rows this far down are not stored
        const down = lower(cur);
        if (isLimit(cur) && down.length === 0) {
          // β = ω^j: x_0 = 0, x_{k+1} = base(β with digit x_k one position down), b+1 rounds.
          // Round 1 gives base(0) = 1; after that each round is a level with a small digit, until the
          // value is too large to be a digit and the round becomes one application of 10{β}.
          const j = cur.length - 1;
          let x = 1, val = null;
          for (let round = 0; round < b; round++) {
            if (val === null) {
              const digit = []; digit[j - 1] = x; for (let i = 0; i < j - 1; i++) digit[i] = 0;
              const bv = base(trim(digit)), s = small(bv);
              if (s === null) val = bv; else x = s;
            } else val = applyLevel(val, cur, 1);
          }
          bottom = val === null ? M(x) : val;
          break;
        }
        chain.push(cur);
        cur = down;
      }
      let v = bottom;
      for (let i = chain.length - 1; i >= 0; i--) v = applyLevel(v, chain[i], b);
      baseMemo.set(key, v);
      return v;
    }
    // S_β^N(E): N successor steps of η from the value E
    function stepN(lv, Eval, N) {
      if (lv.length <= 1) return eng.stepN(lv[0] || 0, Eval, N);
      N = num(N);
      if (N.lte(0)) return Eval;
      const n = small(N), t = top(Eval);
      const above = t.kind === 'layer' || cmpLv(t.lv, lv) > 0; // E already carries a higher level
      if (n !== null && n * unit(lv) < TWO53) return above ? Eval : applyLevel(Eval, lv, n * unit(lv));
      return max(applyLevel(N, succLv(lv), 1), Eval); // rule 4
    }

    // ── g ──
    function g(a) {
      let s = M(0);
      for (const t of a) s = s.add(gTerm(t).mul(t.c));
      return s;
    }
    // largest fixed point Z ≤ x of η ↦ φ(level of t; η): it is the leading term of x, or lies inside one of its arguments
    function fixedBelow(x, t) {
      if (!x.length) return null;
      const u = x[0];
      if (isFixedOf(u, t)) return u;
      let best = null;
      for (const a of [u.arg].concat(levelArgs(u))) {
        const z = fixedBelow(a, t);
        if (z && (!best || cmpTerm(z, best) > 0)) best = z;
      }
      return best;
    }
    function gTerm(t) {
      if (isOneTerm(t)) return M(1);
      const key = text(asOrd(t));
      if (gMemo.has(key)) { const hit = gMemo.get(key); if (hit.mk) usedMarker = true; return hit.r; }
      let r;
      let mk = false;
      if (isBinary(asOrd(t))) r = eng.gTerm(t);
      else {
        // the digits of the level: g of each level argument, at index g(position) − 1
        const args = levelArgs(t), digits = [], others = [t.arg].concat(args);
        for (let i = 0; i < args.length; i++) { const d = g(args[i]), s = small(d); digits[i] = s === null ? d : s; }
        let marker = null;
        for (const sl of t.tf || []) { // highest position first
          const gp = g(sl.p), q = small(gp), d = g(sl.a), sd = small(d);
          others.push(sl.p, sl.a);
          if (q === null) { marker = iterMarker(gp); break; }            // rule 3 for a position: 10{ω^ω}(g(P))
          if (q - 1 > MAXIDX) { marker = levelMarker(q - 1, sd === null ? 1 : sd); break; }
          const cur = digits[q - 1];
          digits[q - 1] = !cur ? (sd === null ? d : sd) : typeof cur === 'number' && sd !== null ? cur + sd : num(cur).add(d);
        }
        for (let i = 0; i < digits.length; i++) if (digits[i] === undefined) digits[i] = 0;
        if (!marker && digits.length - 1 > MAXIDX) marker = levelMarker(digits.length - 1, typeof digits[digits.length - 1] === 'number' ? digits[digits.length - 1] : 1);
        let hugeAt = -1;
        for (let i = 0; i < digits.length; i++) if (digits[i] instanceof M) hugeAt = i;
        if (!marker && hugeAt >= 0) {
          // rule 3: round the level up past the highest huge digit, and apply it to that digit
          const up = [];
          for (let i = 0; i <= hugeAt; i++) up.push(0);
          for (let i = hugeAt + 1; i < digits.length; i++) up.push(digits[i]);
          up[hugeAt + 1] = (up[hugeAt + 1] || 0) + 1;
          if (up.length - 1 > MAXIDX) marker = levelMarker(up.length - 1, 1);
          else if (top(digits[hugeAt]).kind === 'layer') marker = digits[hugeAt]; // the digit is already a marker: it absorbs the level
          else r = applyLevel(digits[hugeAt], trim(up), 1);
        }
        if (marker) { r = marker; mk = true; }
        if (marker || hugeAt >= 0) { for (const a of others) r = max(r, g(a)); } // an argument that is larger absorbs the term
        else {
          const lv = trim(digits);
          const Z = fixedBelow(t.arg, t);
          if (!Z) r = stepN(lv, base(lv), g(t.arg));
          else {
            // steps of η past the fixed point Z. When η = Z·c + rest, count them from the ordinal
            // Z·(c−1) + rest: subtracting two huge values would lose a small rest.
            const u = t.arg[0];
            const N = cmpTerm(u, Z) === 0 ? g((u.c > 1 ? [Object.assign({}, u, { c: u.c - 1 })] : []).concat(t.arg.slice(1))) : g(t.arg).sub(gTerm(Z));
            r = stepN(lv, gTerm(Z), N);
          }
        }
      }
      if (mk || top(r).kind === 'layer') { usedMarker = true; mk = true; }
      gMemo.set(key, { r, mk });
      return r;
    }
    // g(α): { value } when MetaNum stores it, { value, marker: true, note } when only the level's marker fits
    function gOut(a) {
      usedMarker = false;
      const value = g(a);
      return usedMarker ? { value, marker: true, note: MARKER_NOTE } : { value };
    }
    return { b, eng, g: gOut, gTerm, base, stepN, lower, isLimit, unit, fixedBelow, maxIndex: MAXIDX };
  }

  return { psiText, psiArgument, cmpPsi, fromPsi, plain,
    ZERO, nat, W, phi, phiTerm, omegaPow, add, mul, mulNat, pow, cmp, cmpTerm, isSucc, isBinary, asOrd, isOneTerm, isFixedOf, levelArgs,
    text, html, parse, forBase, engine: E, slots, keyCmp,
    top, fields: E.fields, applyLevel, peel, floorOf, clip, cmpLv, succLv, lvText, rowLevel, trim, small,
  };
});
