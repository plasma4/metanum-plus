// metanum-hardy.js — a number as a reading of the Hardy or the fast-growing hierarchy at 10.
//
//   MetaNum.readHardy(MetaNum('ee100')).text   // the ordinal β with H_β(10) ≈ x
//   MetaNum.format(x, { notation: 'hh' })      // H_{ω^3+ω·5+2.219}(10)
//   MetaNum.format(x, { notation: 'fgh' })     // f_{3}∘f_{1}^5(12.219)
//
// MetaNum.hardy(y) is H_{ord(y)}(10), where ord(y) reads y's decimal digits hereditarily
// (1234 → ω³+ω²·2+ω·3+4). readHardy inverts it: it bisects y = 10↑↑t until hardy(y) ≈ x, then reads y as
// that ordinal. A constant only adds to the 10 before anything is applied, H_{α+c}(10) = H_α(10 + c), and that
// has a meaning for c = 2.219 too: this is where the fraction comes from, and why it belongs to the constant.
// By H_{α+β}(n) = H_α(H_β(n)) and H_{ω^α}(n) = f_α(n) the same reading is a chain of functions.
//
// CNF tree: { k: 'n', v } (a natural number, may carry a fraction), { k: 'sum', terms: [{ e, c }], frac,
// trunc } = Σ ω^e·c (e = null is the constant term, c = null an unknown coefficient), or
// { k: 'tower', h } = ω↑↑h for the collapsed top of a very tall value.
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var MetaNum = node ? require('./metanum-plus.js') : root.MetaNum;
  var api = factory(MetaNum);
  MetaNum.readHardy = api.readHardy;
  MetaNum._hierarchy = api;
  if (node) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function (MetaNum) {
  'use strict';
  const M = MetaNum;
  const MSI = Number.MAX_SAFE_INTEGER;
  const TWO53 = 9007199254740992;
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
    if (o.trunc) parts.push('…');
    return parts.join('+') || '0';
  }

  // The constant of β with its fraction, as text: 2.219 (cut, not rounded: 9.9996 is not yet the next ω)
  function constantText(c, places) {
    const unit = Math.pow(10, places), cut = Math.floor(c * unit * (1 + 1e-12) + 1e-9) / unit;
    return Number.isInteger(cut) ? String(cut) : cut.toFixed(places);
  }
  // β as { terms: [{ e, c }] from ω up, constant, trunc }
  function split(beta) {
    if (beta.k === 'n') return { terms: [], constant: beta.v, trunc: false };
    if (beta.k !== 'sum') return { terms: [{ e: null, tower: beta }], constant: 0, trunc: false };
    let constant = 0;
    const terms = beta.terms.filter((t) => { if (t.e === null) constant = t.c; return t.e !== null; });
    // behind digits that are left out a fraction says nothing
    return { terms, constant: constant + (beta.trunc ? 0 : beta.frac || 0), trunc: beta.trunc };
  }
  const power = (e) => (e.k === 'n' && e.v === 1 ? 'ω' : simple(e) ? 'ω^' + text(e) : 'ω^(' + text(e) + ')');
  const termText = (t) => (t.tower ? text(t.tower) : power(t.e) + (t.c === null || t.c === 1 ? '' : '·' + t.c));
  // β with ω for 10 again, as a number
  function valueOf(o) {
    if (o.k === 'n') return num(o.v);
    if (o.k === 'tower') return new M(10).tetr(num(o.h));
    return o.terms.reduce((sum, t) => sum.add(t.e === null ? t.c : new M(10).pow(valueOf(t.e)).mul(t.c === null ? 1 : t.c)), new M(o.frac || 0));
  }

  // x >= 10 as text. options: { hierarchy: 'hh' | 'fgh', form: 'ordinal' | 'functions' | 'one', fraction, places,
  // number(value) for a large argument }. Null below 10 = H_0(10).
  function write(x, options) {
    const reading = readHardy(x);
    if (reading === null) return null;
    const hh = options.hierarchy === 'hh', s = split(reading.beta);
    const c = options.fraction ? s.constant : Math.floor(s.constant + 1e-9);
    const places = options.fraction ? options.places : 0;
    if (hh && options.form === 'ordinal') {
      const parts = s.terms.map(termText);
      if (c > 0 || !parts.length) parts.push(constantText(c, places));
      if (s.trunc) parts.push('…');
      return 'H_{' + parts.join('+') + '}(10)';
    }
    let terms = s.terms, inner = constantText(10 + c, places);
    if (options.form === 'one' && terms.length > 1) { // the largest function, and what it is applied to as a number
      const rest = terms.slice(1).reduce((sum, t) => sum.add(valueOf({ k: 'sum', terms: [t] })), new M(c));
      inner = options.number(M.hardy(rest));
      terms = terms.slice(0, 1);
    } else if (s.trunc) inner = '…';
    if (!terms.length) return inner;
    if (hh) return terms.map((t) => 'H_{' + termText(t) + '}(').join('') + inner + ')'.repeat(terms.length);
    return terms.map((t) => 'f_{' + (t.tower ? 'log ' + text(t.tower) : text(t.e)) + '}' + (t.c === null || t.c === 1 ? '' : '^' + t.c)).join('∘') + '(' + inner + ')';
  }

  // The number in text of write(); null for other text. `number` reads the innermost argument.
  function read(s, number) {
    const y = index(s, number);
    return y === null || y.isNaN() ? null : M.hardy(y);
  }
  function index(s, number) { // the y of H_{ord(y)}(10)
    const m = /^([Hf])_\{/.exec(s);
    if (!m) {
      if (s === '…') return new M(0);
      const inner = number(s);
      if (inner.isNaN() || inner.lt(10)) return null;
      return readHardy(inner).y;
    }
    let depth = 1, i = 3;
    for (; i < s.length && depth > 0; i++) depth += s[i] === '{' ? 1 : s[i] === '}' ? -1 : 0;
    if (depth > 0) return null;
    const level = ordinal(s.slice(3, i - 1)), rest = /^(?:\^(\d+))?(∘|\()(.*)$/.exec(s.slice(i));
    if (level === null || !rest || m[1] === 'H' && (rest[1] || rest[2] === '∘')) return null;
    if (rest[2] === '(' && rest[3].slice(-1) !== ')') return null;
    const below = index(rest[2] === '∘' ? rest[3] : rest[3].slice(0, -1), number);
    if (below === null) return null;
    return (m[1] === 'H' ? level : new M(10).pow(level).mul(Number(rest[1] || 1))).add(below);
  }
  // "ω^(ω·2+1)·3+ω^ω^2+5.5+…" with ω as 10; null for other text
  function ordinal(s) {
    let sum = new M(0), depth = 0, from = 0;
    for (let i = 0; i <= s.length; i++) {
      if (s[i] === '(') depth++; else if (s[i] === ')') depth--;
      if (i < s.length && (s[i] !== '+' || depth > 0)) continue;
      const part = s.slice(from, i); from = i + 1;
      if (part === '…') continue;
      let m, value;
      if (/^\d+(?:\.\d+)?$/.test(part)) value = new M(Number(part));
      else if ((m = /^ω↑↑([\d.e+]+|\S*\d)$/.exec(part))) value = new M(10).tetr(m[1]);
      else {
        m = /^ω(?:\^(\(.*\)|[^·()]*(?:\(.*\))?))?(?:·(\d+))?$/.exec(part);
        if (!m || m[1] === '') return null;
        const e = m[1] === undefined ? new M(1) : ordinal(m[1][0] === '(' ? m[1].slice(1, -1) : m[1]);
        if (e === null) return null;
        value = new M(10).pow(e).mul(Number(m[2] || 1));
      }
      sum = sum.add(value);
    }
    return depth === 0 ? sum : null;
  }

  // The ordinal β with H_β(10) ≈ x, read through MetaNum.hardy. null below 10 = H_0(10).
  // { t, y, beta, text, exact, at }: y = 10↑↑t is the argument with hardy(y) ≈ x, beta its hereditary base-10
  // reading, exact whether hardy(y) equals x, at = hardy(y). Takes 1 to 20 ms, so the last one is kept.
  let last = null, lastX = null;
  function readHardy(x) {
    x = num(x);
    if (x.isNaN() || !x.isFinite() || x.lt(10)) return null;
    if (last === null || !x.eq(lastX)) { last = find(x); lastX = x; }
    return last;
  }
  function find(x) {
    if (x.lt(20)) { // H_c(10) = 10 + c
      const y = new M(x.toNumber() - 10), beta = N(y.toNumber());
      return { t: NaN, y, beta, text: constantText(beta.v, 6), exact: true, at: x };
    }
    const H = (t) => M.hardy(new M(10).tetr(t));
    let lo = 0, hi = 4;
    while (H(hi).lt(x)) { lo = hi; if (hi >= MSI) return null; hi = Math.min(hi * 8, MSI); }
    for (let i = 0; i < 64; i++) { const mid = (lo + hi) / 2; if (mid === lo || mid === hi) break; if (H(mid).lt(x)) lo = mid; else hi = mid; }
    let y = new M(10).tetr(hi);
    // The bisection lands on y = 10↑↑t, which rarely has a short decimal form. Prefer the shortest
    // rounded y that reproduces x exactly (hardy is constant on stretches of y).
    let exact = M.hardy(y).eq(x);
    if (y.lt(1e300) && !(exact && Number.isInteger(y.toNumber()))) {
      const ys = [y.toNumber(), new M(10).tetr(lo).toNumber()];
      search: for (let d = 1; d <= 16; d++) for (const yy of ys) {
        const c = Number(yy.toPrecision(d));
        if (c >= 10 && M.hardy(c).eq(x)) { y = new M(c); exact = true; break search; }
      }
    }
    const beta = hereditary(y, 10, 6);
    const parts = split(beta), whole = parts.terms.map(termText);
    if (parts.constant > 0 || !whole.length) whole.push(constantText(parts.constant, 6));
    if (parts.trunc) whole.push('…');
    return { t: hi, y, beta, text: whole.join('+'), exact, at: M.hardy(y) };
  }

  return { hereditary, hereditaryInt, text, readHardy, write, read };
});
