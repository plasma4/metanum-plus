// hardy-read.tmp.js — Hardy-hierarchy reading at a fixed argument, and hereditary base-b readings of
// MetaNum values past 2^53 (merge candidate; see README.md here).
//
//   const MetaNum = require('../../index.js');
//   const HR = require('./hardy-read.tmp.js')(MetaNum);
//   HR.hardyRead(MetaNum('ee100')).text      // the ordinal β with H_β(10) ≈ x
//   HR.hereditary(MetaNum('7e2000013'), 10)  // CNF tree for hereditary base 10 (leading digits only)
//   HR.text(HR.hereditary(1e10 + 5, 10))     // 'ω^ω+5'
//
// MetaNum.hardy(y) is H_{ord(y)}(10), where ord(y) reads y's decimal digits hereditarily
// (1234 → ω³+ω²·2+ω·3+4). hardyRead inverts it: it bisects y = 10↑↑t until hardy(y) ≈ x, then reads y as
// that ordinal. It also returns the FGH chain H_{ω^α₁·c₁ + … + c} = f_α₁^c₁ ∘ … ∘ (n + c).
//
// CNF tree: { k: 'n', v } (a natural number, may carry a fraction), { k: 'sum', terms: [{ e, c }], frac,
// trunc } = Σ ω^e·c (e = null is the constant term, c = null an unknown coefficient), or
// { k: 'tower', h } = ω↑↑h for the collapsed top of a very tall value.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.makeHardyRead = factory;
})(typeof self !== 'undefined' ? self : this, function makeHardyRead(MetaNum) {
  'use strict';
  const M = MetaNum;
  const MSI = Number.MAX_SAFE_INTEGER;
  const TWO53 = 2 ** 53;
  const num = (x) => (x instanceof M ? x : new M(x));
  const N = (v) => ({ k: 'n', v });
  const roundNice = (x, d = 4) => (Number.isInteger(x) ? String(x) : String(+x.toPrecision(d)));

  function hereditaryInt(n, b, maxTerms) {
    if (n < b) return N(n);
    const digits = [];
    let k = 0, m = n;
    while (m > 0) { const d = m % b; if (d) digits.push([k, d]); m = Math.floor(m / b); k++; }
    digits.reverse();
    const terms = [];
    let trunc = false;
    for (const [e, d] of digits) {
      if (terms.length >= maxTerms) { trunc = true; break; }
      terms.push({ e: e === 0 ? null : hereditaryInt(e, b, maxTerms), c: d });
    }
    return { k: 'sum', terms, trunc };
  }
  // Hereditary base b of v (meaningful below b↑↑b, where it is also the largest-ordinal SGH reading).
  // Exact below 2^53. Above, only the digits double precision supports: the error of log_b v is about
  // log_b v · 2^-52, which fixes how many leading base-b digits can be trusted. `trunc` marks the cut.
  function hereditary(v, b, maxTerms = 8, depth = 0) {
    v = num(v);
    if (v.lt(TWO53)) {
      const n = v.toNumber();
      const i = Math.floor(n);
      const r = hereditaryInt(i, b, maxTerms);
      const f = n - i;
      if (f > 1e-9 && n < 1e12) { if (r.k === 'n') return N(n); r.frac = f; }
      return r;
    }
    if (depth >= 5) {
      // collapse the rest of a tall tower: b↑↑h ↔ ω↑↑h
      let h = null;
      try { h = v.slog(b); } catch (e) { h = null; }
      return { k: 'tower', h: h ? (h.lt(1e15) ? roundNice(h.toNumber(), 6) : h.toString()) : '?' };
    }
    const L = v.log10().div(Math.log10(b)); // log_b v
    if (L.lt(TWO53)) {
      const Ln = L.toNumber();
      const E = Math.floor(Ln);
      let m = Math.pow(b, Ln - E); // mantissa in [1, b)
      const relErr = Math.max(Ln, 1) * 2.3e-16 * Math.log(b);
      const trust = Math.max(1, Math.floor(-Math.log(relErr) / Math.log(b)));
      const terms = [];
      for (let i = 0; i < trust && terms.length < maxTerms && E - i >= 0; i++) {
        let d = Math.floor(m + 1e-9);
        if (d >= b) d = b - 1;
        m = (m - d) * b;
        if (d > 0) terms.push({ e: E - i === 0 ? null : hereditary(E - i, b, maxTerms, depth + 1), c: d });
      }
      return { k: 'sum', terms, trunc: E >= trust };
    }
    // the exponent itself is past 2^53: the coefficient is invisible, only the exponent survives
    return { k: 'sum', terms: [{ e: hereditary(L, b, maxTerms, depth + 1), c: null }], trunc: true };
  }

  // plain-text rendering of a CNF tree: ω^ω+5, ω^(ω+1)·3, ω^ω^ω+…
  function simple(o) {
    if (!o || o.k === 'n') return true;
    if (o.k === 'sum') return o.terms.length === 1 && !o.frac && !o.trunc && (o.terms[0].c === null || o.terms[0].c === 1) && o.terms[0].e !== null;
    return true;
  }
  function text(o) {
    if (!o) return '?';
    if (o.k === 'n') return roundNice(o.v, 6);
    if (o.k === 'tower') return 'ω↑↑' + o.h;
    if (o.k !== 'sum') return '?';
    const parts = o.terms.map((t) => {
      if (t.e === null) return String(t.c);
      const base = t.e.k === 'n' && t.e.v === 1 ? 'ω' : simple(t.e) ? 'ω^' + text(t.e) : 'ω^(' + text(t.e) + ')';
      if (t.c === null) return base;
      return t.c === 1 ? base : base + '·' + t.c;
    });
    let s = parts.join('+') || '0';
    if (o.frac) s += '+' + roundNice(o.frac, 3);
    if (o.trunc) s += '+…';
    return s;
  }

  // H_{ω^α₁·c₁ + ω^α₂·c₂ + … + c}(n) = f_α₁^c₁(f_α₂^c₂(…(n + c)))
  function fghChain(beta) {
    if (beta.k === 'n') return [{ f: null, c: beta.v }];
    if (beta.k !== 'sum') return [];
    return beta.terms.map((t) => ({ f: t.e, c: t.c }));
  }
  function chainText(chain, trunc) {
    let s = '', tail = '10';
    for (const step of chain) {
      if (step.f === null) { tail = '10 + ' + roundNice(step.c, 4); continue; }
      s += 'f_{' + text(step.f) + '}' + (step.c === null ? '^?' : step.c === 1 ? '' : '^' + step.c) + '∘';
    }
    if (!s) return 'H(10) = ' + tail;
    return s.replace(/∘$/, '') + '(' + tail + ')' + (trunc ? ' ∘ …' : '');
  }

  // The ordinal β with H_β(10) ≈ x, read through MetaNum.hardy. null below 10 = H_0(10).
  // { t, y, beta, text, exact, chain, chainText, at }: y = 10↑↑t is the argument with hardy(y) ≈ x,
  // beta its hereditary base-10 reading, exact whether hardy(y) equals x, at = hardy(y).
  // MetaNum.hardy cuts H_{ω^n}(n) for n > 21 at arrow level 19 (hardy(1e10+47) is 10{20}273, not 10{271}273), which
  // leaves a gap up to 10{ω}(1e16) that no ordinal reaches. For ω^ω·d + rest this takes the exact 10{n-1}(n+1).
  const Core = M.Core || M;
  function hardy(y) {
    if (y.gte(1e10) && y.lt(1e11)) {
      const v = y.toNumber(), d = Math.floor(v / 1e10), n = M.hardy(new M(v - d * 1e10));
      if (n.gte(22) && n.lt(TWO53)) return M.fromCore(Core._applyOrdinalRows(Core.TEN.arrow(Math.floor(n.toNumber()) - 1)(n.toCore().add(1)), [0, 1], d - 1).normalize());
    }
    return M.hardy(y);
  }
  function hardyRead(x) {
    x = num(x);
    if (x.isNaN() || !x.isFinite() || x.lt(10)) return null;
    const H = (t) => hardy(new M(10).tetr(t));
    let lo = 0, hi = 4;
    while (H(hi).lt(x)) { lo = hi; if (hi >= MSI) return null; hi = Math.min(hi * 8, MSI); }
    for (let i = 0; i < 64; i++) { const mid = (lo + hi) / 2; if (mid === lo || mid === hi) break; if (H(mid).lt(x)) lo = mid; else hi = mid; }
    let y = new M(10).tetr(hi);
    // The bisection lands on y = 10↑↑t, which rarely has a short decimal form. Prefer the shortest
    // rounded y that reproduces x exactly (hardy is constant on stretches of y).
    let exact = hardy(y).eq(x);
    if (y.lt(1e300) && !(exact && Number.isInteger(y.toNumber()))) {
      const ys = [y.toNumber(), new M(10).tetr(lo).toNumber()];
      search: for (let d = 1; d <= 16; d++) for (const yy of ys) {
        const c = Number(yy.toPrecision(d));
        if (c >= 10 && hardy(num(c)).eq(x)) { y = new M(c); exact = true; break search; }
      }
    }
    const beta = hereditary(y, 10, 6);
    const chain = fghChain(beta);
    return { t: hi, y, beta, text: text(beta), exact, chain, chainText: chainText(chain, beta.trunc), at: hardy(y) };
  }

  return { hereditary, hereditaryInt, text, fghChain, chainText, hardyRead };
});
