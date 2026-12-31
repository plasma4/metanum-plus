// sgh.tmp.js — MetaNum+ front end for the SGH engine (merge candidate; see README.md and SGH.md here).
//
//   const MetaNum = require('../../index.js');
//   const SGH = require('./sgh.tmp.js')(MetaNum);
//   SGH.g('z_0', 10).value                  // MetaNum+ value 10↑↑↑12
//   SGH.read(MetaNum(10).tetr(10), 10).text // 'ε_0'
//   const b3 = SGH.forBase(3);              // one evaluator per base, cached
//
// The engine files (sgh-engine/veblen/inverse.tmp.js) work on the plain array representation, so they
// run on MetaNum.Core (metanum.js). This file converts at the boundary: arguments may be MetaNum+
// values, numbers or strings; every value it returns is a MetaNum+ value.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.makeSGH = factory;
})(typeof self !== 'undefined' ? self : this, function makeSGH(MetaNum) {
  'use strict';
  const req = typeof require === 'function';
  const makeInverse = req ? require('./sgh-inverse.tmp.js') : root_('makeSGHInverse');
  function root_(name) { return (typeof globalThis !== 'undefined' ? globalThis : self)[name]; }

  const Core = MetaNum.Core || MetaNum;
  const I = makeInverse(Core);
  const V = I.veblen, E = V.engine;

  const toCore = (x) => {
    if (x instanceof Core) return x;
    if (x && typeof x.toCore === 'function') return x.toCore();
    if (x instanceof MetaNum) return new Core(x.toString());
    const m = new MetaNum(x);
    return typeof m.toCore === 'function' ? m.toCore() : new Core(m);
  };
  const fromCore = (c) => (typeof MetaNum.fromCore === 'function' ? MetaNum.fromCore(c) : c);
  const ord = (a) => (typeof a === 'string' ? V.parse(a) : a);

  const cache = new Map();
  function forBase(b) {
    b = Math.floor(b);
    if (!(b >= 2)) throw new Error('SGH: base must be an integer ≥ 2');
    if (cache.has(b)) return cache.get(b);
    const inv = I.forBase(b), ve = inv.veblen, eng = ve.eng;
    const api = {
      b,
      // g_α(b). Two-argument terms (below Γ₀) go to the exact engine, which also reports `approx`
      // (a level-1/2 count past 32 steps was extrapolated); others go to the several-argument one,
      // which may return { marker: true, note } when only MetaNum's marker for the level fits.
      g(a) {
        try { a = ord(a); } catch (error) {
          if (!error.psi) throw error;
          return { value: fromCore(inv.psiLevel(error.psi)), marker: true, approx: true, note: 'past the large Veblen ordinal MetaNum stores the level only: this is the marker of the level of the first term, and a lower bound' };
        }
        const r = V.isBinary(a) ? eng.g(a) : Object.assign({ approx: false }, ve.g(a));
        return Object.assign({}, r, { value: fromCore(r.value) });
      },
      // the largest ordinal α with g_α(b) ≤ x, up to MetaNum's ceiling. `opts.trace` (an array) is
      // filled with the greedy steps below Γ₀. Result: { ord, text, psi, kind, fgh, trunc, note? }: `psi` is the ordinal with Buchholz's ψ.
      read(x, opts) {
        const c = toCore(x);
        if (opts && opts.trace && c.isFinite() && c.lt(eng.limit()) && V.top(c).kind !== 'layer') {
          const r = eng.maxOrd(c, opts);
          r.kind = 'exact';
          r.text = V.text(r.ord) + (r.trunc ? ' + …' : '');
          r.fgh = inv.fgh(c);
          for (const t of opts.trace) { if (t.g) t.g = fromCore(t.g); if (t.remainder) t.remainder = fromCore(t.remainder); }
          return r;
        }
        return inv.read(c, opts);
      },
      // about where x stands as one ψ with a fraction: 'ψ(2.500)' for 316, 'ψ(Ω^(Ω + 4.50))'. Null below 1 and in bases other than 10
      near: (x) => inv.near(toCore(x)),
      // a rough fast-growing-hierarchy level for x ("f_{ω+1}(11)")
      fgh: (x) => inv.fgh(toCore(x)),
      explain: (a) => (V.isBinary(ord(a)) ? eng.explain(ord(a)) : []),
      walk: (a, n) => (V.isBinary(ord(a)) ? eng.walk(ord(a), n) : []),
      base: (L) => fromCore(eng.base(L)),
      levelBase: (lv) => fromCore(ve.base(lv)),
      levelUnit: (lv) => ve.unit(lv),
      maxOrdInt: (n) => eng.maxOrdInt(n),
      limit: () => fromCore(eng.limit()),
      raw: { eng, veblen: ve, inv },
    };
    cache.set(b, api);
    return api;
  }

  return {
    forBase,
    g: (a, b) => forBase(b === undefined ? 10 : b).g(a),
    read: (x, b, opts) => forBase(b === undefined ? 10 : b).read(x, opts),
    near: (x) => forBase(10).near(x),
    parse: V.parse,
    plain: V.plain, // 'ψ(Ω^2·3)' as 'psi(W^2*3)', which parse() reads too
    psi: (a) => V.psiText(ord(a), true),
    text: V.text,
    html: V.html,
    cmp: V.cmp,
    isBinary: V.isBinary,
    isSucc: V.isSucc,
    lvText: V.lvText,
    // fundamental sequences, two-argument terms only
    fs(a, n) { a = ord(a); if (!V.isBinary(a)) throw new Error('fundamental sequences are shown for two-argument terms only'); return E.fs(a, n); },
    toCore, fromCore,
    engines: { engine: E, veblen: V, inverse: I },
  };
});
