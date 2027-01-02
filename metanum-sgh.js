// metanum-sgh.js: a number as an ordinal of the slow-growing hierarchy, and back. See docs/sgh.md.
//
//   MetaNum.format(x, { notation: 'sgh' })                         // g_{ε_0}(10) for F10
//   MetaNum.format(x, { notation: 'sgh', hierarchyForm: 'psi' })   // g_{ψ(Ω)}(10), with Buchholz's ψ
//   MetaNum.format(x, { notation: 'sgh', hierarchyForm: 'one' })   // g_{ψ(Ω^1.052)}(10), one ψ with a fraction
//   MetaNum.sgh.g('z_0', 10).value           // the value 10↑↑↑12
//   MetaNum.sgh.read('F10', 10).text         // 'ε_0'
//   const b3 = MetaNum.sgh.forBase(3);       // one evaluator per base, cached
//
// The engine (sgh/engine.js, sgh/veblen.js, sgh/inverse.js) works on the plain array representation, so it runs on
// MetaNum.Core (metanum.js). This file converts at the boundary: arguments may be MetaNum+ values, numbers or strings;
// every value it returns is a MetaNum+ value. Nothing is set up before the first use.
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const MetaNum = node ? require('./metanum-plus.js') : root.MetaNum;
  let made = null;
  const get = () => made || (made = factory(MetaNum, node ? require('./sgh/inverse.js') : root.makeSGHInverse));
  Object.defineProperty(MetaNum, 'sgh', { configurable: true, enumerable: false, get });
  MetaNum._slowGrowing = { write: (x, options) => get().write(x, options), read: (s) => get().readText(s) };
  if (node) Object.defineProperty(module, 'exports', { configurable: true, enumerable: true, get });
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function (MetaNum, makeInverse) {
  'use strict';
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
        const trace = opts && opts.trace, from = trace ? trace.length : 0, r = inv.read(toCore(x), opts);
        if (trace) for (const t of trace.slice(from)) { if (t.g) t.g = fromCore(t.g); if (t.remainder) t.remainder = fromCore(t.remainder); }
        return r;
      },
      // about where x stands as one ψ with a fraction: 'ψ(2.500)' for 316, 'ψ(Ω^(Ω + 4.50))'. Null below 1 and in bases other than 10
      near: (x, how) => inv.near(toCore(x), how),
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

  // ── For the formatter ─────────────────────────────────────────────────────
  // The text with at most `terms` terms in every sum, at most `depth` brackets inside each other, and `powers` or more
  // equal functions around each other as one with an exponent: ψ(ψ(ψ(ψ(2.5)))) is ψ^4(2.5). `more` stands for the rest.
  function shorten(text, { terms = Infinity, depth = Infinity, powers = 4, more = '…' }) {
    // the bracket that closes the one at i, so that each is stepped over at once: a deep text was read again at every level
    const close = [], open = [];
    for (let i = 0; i < text.length; i++) { if (text[i] === '(') open.push(i); else if (text[i] === ')' && open.length) close[open.pop()] = i; }
    const parts = (from, to, sep) => { // the pieces [from, to) between the separators outside of brackets
      const out = [];
      for (let i = from; i < to; i++) {
        if (text[i] === '(' && close[i] < to) i = close[i];
        else if (text.startsWith(sep, i)) { out.push([from, i]); from = i + sep.length; }
      }
      out.push([from, to]);
      return out;
    };
    const dots = more || '…'; // (without a mark there is still one inside brackets, where nothing else would be left)
    const sum = (from, to, level) => {
      while (from < to && text[from] === ' ') from++;
      while (to > from && text[to - 1] === ' ') to--;
      const list = parts(from, to, ' + '), last = list[list.length - 1], rest = last[1] - last[0] === 1 && text[last[0]] === '…';
      if (rest) list.pop();
      const kept = list.slice(0, terms).map((t) => term(t[0], t[1], level));
      if (more && (rest || list.length > terms)) kept.push(more);
      return kept.join(' + ') || dots;
    };
    const term = (from, to, level) => { // ψ(…)·3, ω^(…), φ(…, …), 4@(1,0)
      let out = '';
      for (let i = from; i < to; i++) {
        if (text[i] !== '(' || !(close[i] < to)) continue;
        const end = close[i];
        out += text.slice(from, i + 1) + (level >= depth && /[(+,]/.test(text.slice(i + 1, end)) ? dots
          : parts(i + 1, end, ',').map((x) => (text[x[0]] === ' ' ? ' ' : '') + sum(x[0], x[1], level + 1)).join(','));
        from = i = end;
      }
      return out + text.slice(from, to);
    };
    let out = terms === Infinity && depth === Infinity && more === '…' ? text : sum(0, text.length, 0);
    if (powers < Infinity) out = out.replace(/(?:ψ\(){2,}/g, (run, at) => {
      // so many of them close together again
      let n = run.length / 2, d = 0, i = at, ends = 0;
      for (; i < out.length; i++) { if (out[i] === '(') d++; else if (out[i] === ')') { d--; if (d < n) { ends = 1; while (out[i + ends] === ')' && ends < n) ends++; break; } } }
      if (ends < n || n < powers) return run;
      return 'ψ^' + n + '(' + '\u0001'.repeat(n - 1);
    }).replace(/\u0001+/g, (run) => '\u0002' + run.length + ';');
    // the brackets that went into the exponent are taken off at the end of the innermost argument
    for (let m; (m = /\u0002(\d+);/.exec(out));) {
      let d = 1, i = m.index + m[0].length;
      for (; i < out.length; i++) { if (out[i] === '(') d++; else if (out[i] === ')' && --d === 0) break; }
      out = out.slice(0, m.index) + out.slice(m.index + m[0].length, i) + out.slice(i + Number(m[1]));
    }
    return out;
  }
  let lastRead = null;
  // options: { form: 'ordinal' | 'psi' | 'one', places, terms, depth, powers, more }. Null below 1 = g_1(10).
  function write(x, options) {
    if (x.lt(1) || !x.isFinite()) return null;
    let text;
    if (options.form === 'one') text = forBase(10).near(x, { places: options.places, terms: options.terms });
    else {
      // the last one is kept: a page that shows an ordinal and its ψ asks twice for the same number
      const key = JSON.stringify(toCore(x));
      if (lastRead === null || lastRead.key !== key) lastRead = { key, found: forBase(10).read(x) };
      const found = lastRead.found;
      text = options.form === 'psi' ? found.psi : found.text;
    }
    return text === null ? null : 'g_{' + shorten(text, Object.assign({}, options, options.form === 'one' ? { terms: undefined } : null)) + '}(10)';
  }
  // The value of a text of write(), null for other text
  function readText(s) {
    const m = /^g_\{(.*)\}\(10\)$/.exec(s);
    if (!m) return null;
    let t = m[1].replace(/\s+/g, '');
    for (let p; (p = /ψ\^(\d+)\(/.exec(t));) { // ψ^4(…)
      if (!(Number(p[1]) >= 1 && Number(p[1]) <= 1e4)) return null;
      let d = 1, i = p.index + p[0].length;
      for (; i < t.length && d > 0; i++) d += t[i] === '(' ? 1 : t[i] === ')' ? -1 : 0;
      t = t.slice(0, p.index) + 'ψ('.repeat(Number(p[1])) + t.slice(p.index + p[0].length, i) + ')'.repeat(Number(p[1]) - 1) + t.slice(i);
    }
    if (/\d\.\d/.test(t)) return readOne(t);
    if (/^ψ\(\(Ω\^\)/.test(t)) { const v = readOne(t); if (v !== null) return v; }
    t = t.replace(/\+…/g, '').replace(/φ\(…\)/g, '0').replace(/…/g, '0'); // (φ has two arguments or more, so φ(0) is nothing)
    try { return forBase(10).g(t).value; } catch (e) { return null; }
  }
  // One ψ with a fraction: ψ(ψ(2.5)) is 10^10^2.5, and ψ(Ω^k) is 10{1+k}10 with Ω read as 10
  function readOne(t) {
    let n = 0;
    t = t.replace(/\+…/g, '');
    while (t.startsWith('ψ(') && t.endsWith(')')) { t = t.slice(2, -1); n++; }
    if (/^\d+(?:\.\d+)?$/.test(t)) {
      let v = new MetaNum(Number(t));
      if (n > 1000) return null;
      for (; n > 0; n--) v = new MetaNum(10).pow(v);
      return v;
    }
    if (n !== 1) return null;
    let more = 0;
    const tall = /^\(Ω\^\)\^(\d+)(\(.*\)|Ω.*|[\d.]+)$/.exec(t);
    if (tall) { more = Number(tall[1]); t = tall[2]; }
    const strip = (s) => { while (s[0] === '(' && s[s.length - 1] === ')') { let d = 0, i = 0; for (; i < s.length; i++) { d += s[i] === '(' ? 1 : s[i] === ')' ? -1 : 0; if (d === 0) break; } if (i < s.length - 1) break; s = s.slice(1, -1); } return s; };
    // a sum of Ω^e·c as { k, layer }: k with `layer` more 10^ in front
    const value = (s) => {
      let d = 0, from = 0, top = null;
      s = strip(s);
      for (let i = 0; i <= s.length; i++) {
        if (s[i] === '(') d++; else if (s[i] === ')') d--;
        if (i < s.length && (s[i] !== '+' || d > 0)) continue;
        const m = /^(?:(\d+(?:\.\d+)?)|(?:Ω|ω)(?:\^(\(.*\)|[^·]+))?(?:·(\d+(?:\.\d+)?))?)$/.exec(s.slice(from, i));
        from = i + 1;
        if (!m) return null;
        let v;
        if (m[1] !== undefined) v = { k: Number(m[1]), layer: 0 };
        else {
          const e = m[2] === undefined ? { k: 1, layer: 0 } : value(m[2]);
          if (e === null) return null;
          v = e.layer > 0 || e.k >= 10 ? { k: e.k, layer: e.layer + 1 } : { k: Math.pow(10, e.k) * Number(m[3] || 1), layer: 0 };
        }
        if (top === null) top = v; else if (top.layer === 0 && v.layer === 0) top.k += v.k;
      }
      return top;
    };
    let v = value(t);
    if (v === null) return null;
    // t is Ω^k: take that one power off again
    v.layer += more;
    if (v.layer > 0) v.layer--; else v.k = Math.log10(v.k);
    if (v.layer === 0) return fromCore(Core._atLevel(v.k + 1, 0));
    while (v.k < 10 && v.layer > 0) { v.k = Math.pow(10, v.k); v.layer--; }
    return fromCore(Core._atLevel(v.layer === 0 ? v.k + 1 : v.k, v.layer));
  }

  return {
    write, readText, shorten,
    forBase,
    g: (a, b) => forBase(b === undefined ? 10 : b).g(a),
    read: (x, b, opts) => forBase(b === undefined ? 10 : b).read(x, opts),
    near: (x, how) => forBase(10).near(x, how),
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
