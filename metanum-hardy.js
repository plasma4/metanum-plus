// metanum-hardy.js — a number as a reading of the Hardy or the fast-growing hierarchy at 10.
//
//   MetaNum.readHardy(MetaNum('ee100')).text   // the ordinal β with H_β(10) ≈ x
//   MetaNum.format(x, { notation: 'hh' })      // H_{ω^3+ω·5+2.219}(10)
//   MetaNum.format(x, { notation: 'fgh' })     // f_{3}∘f_{1}^5(12.219)
//   MetaNum.format(x, { notation: 'prss' })    // (0,1,1,1,0,1,0,1,0,1,0,1,0,1)[12.219], the same β as a primitive sequence
//   MetaNum.format('1ε10', { notation: 'fgh' }) // f_{ω↑↑10.000}(10), and in "hh" H_{ω↑↑11.000}(10)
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
      return { k: 'tower', h: h ? (h.lt(1e15) ? roundNice(h.lt(1e6) ? h.toNumber() : Math.floor(h.toNumber()), 6) : h.toString()) : '?' };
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
  const whole = (c, unit) => Math.floor(c + Math.max(1e-9 * unit, 1e-4)); // 6.9999999 is a 7 with rounding errors
  function constantText(c, places) {
    const unit = Math.pow(10, places);
    let cut = whole(c * unit, unit) / unit;
    if (c < 10 && cut >= 10) cut = (10 * unit - 1) / unit;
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
    if (o.k === 'tower') return towerOf(Number(o.h));
    return o.terms.reduce((sum, t) => sum.add(t.e === null ? t.c : new M(10).pow(valueOf(t.e)).mul(t.c === null ? 1 : t.c)), new M(o.frac || 0));
  }

  // f written c times: f^4, or f∘f∘f∘f below `from` (Infinity: always)
  const repeated = (f, c, from, join) => (c === null || c === 1 ? f : c >= from ? f + '^' + c : Array(c).fill(f).join(join));

  // ── Primitive sequences (PrSS) ────────────────────────────────────────
  // One row of a Bashicu matrix. Every 0 begins a term, and the entries behind it are the exponent, one higher:
  // () = 0, (0) = 1, (0,1) = ω, (0,1,0) = ω+1, (0,1,1) = ω², (0,1,2) = ω^ω. With all of them one gets to ε₀, like β.
  // (S)[n] is H_β(n). So the constant can go to the argument, where it may have a fraction: (0,1,0,0)[10] = (0,1)[12].

  // The entries of the CNF tree o at `depth`, onto `out`. False: there are more than `length`.
  function entries(o, depth, out, length) {
    const terms = o.k === 'sum' ? o.terms : o.k === 'n' ? [{ e: null, c: Math.floor(o.v + 1e-9) }] : [];
    if (o.k === 'tower') { // ω↑↑h is depth, depth + 1, … depth + h - 1
      for (let i = 0, h = Math.floor(Number(o.h)); i < h; i++) { if (out.length >= length) return false; out.push(depth + i); }
      return true;
    }
    for (const t of terms) {
      for (let i = 0; i < (t.c === null ? 1 : t.c); i++) {
        if (out.length >= length) return false;
        out.push(depth);
        if (t.e !== null && !entries(t.e, depth + 1, out, length)) return false;
      }
    }
    return !o.trunc;
  }
  // ω↑↑h as (0,1,2,…,h-1). The last entry has the fraction of h.
  function towerEntries(h, options) {
    return '(0,1,2,…,' + (options.height ? options.height(options.fraction ? h - 1 : Math.floor(h - 1 + 1e-9)) : heightText(h - 1)).replace(/,/g, '') + ')[10]';
  }
  function writeSequence(reading, options) {
    const tower = options.tower === undefined ? TOWER : options.tower;
    if (reading.height >= tower + 1 - 1e-9 || reading.beta.k === 'tower') return towerEntries(reading.height, options);
    const s = split(reading.beta), out = [], zeros = options.form === 'ordinal';
    const c = options.fraction && !zeros ? s.constant : (s.constant < 10 ? Math.min(9, Math.floor(s.constant + 1e-7)) : Math.floor(s.constant + 1e-7));
    const terms = zeros && c > 0 && !s.trunc ? s.terms.concat({ e: null, c }) : s.terms;
    const all = entries({ k: 'sum', terms, trunc: s.trunc }, 0, out, options.length === undefined ? 40 : options.length);
    if (!all) return '(' + out.join(',') + (options.more === '' ? '' : ',' + (options.more || '…')) + ')[10]';
    return '(' + out.join(',') + ')[' + (zeros ? '10' : constantText(10 + c, options.fraction ? options.places : 0)) + ']';
  }
  // A height in a tower, as height() writes it: 5.917, 1.000e9, 1.000E9, and e9.000 without a mantissa. NaN for what is none
  function readHeight(t) {
    t = t.replace(/,/g, '');
    const m = /^(\d+(?:\.\d+)?)?(?:[eE]\+?(\d+(?:\.\d+)?))?$/.exec(t);
    return m && t ? Number(m[1] === undefined ? 1 : m[1]) * Math.pow(10, Number(m[2] || 0)) : NaN;
  }
  // The level of a sequence as { y, terms } (see compose), with 10 for ω: (0,1,2) is 10^10. Null for what is none.
  function sequence(s) {
    let m = /^0(?:,1)?(?:,2)?,…,([\d.eE]+)$/.exec(s);
    if (m) { const h = readHeight(m[1]); return h <= 1e16 ? { y: towerOf(h + 1), terms: null } : null; }
    const list = s.replace(/(,|^)…$/, '');
    if (list === '') return { y: new M(0), terms: [] };
    if (!/^\d{1,4}(?:,\d{1,4})*$/.test(list)) return null;
    const row = list.split(',').map(Number);
    if (row[0] !== 0 || row.length > 5000 || row.some((e, i) => i > 0 && e > row[i - 1] + 1)) return null;
    // Only standard sequences, whose terms never rise. (0,0,1)[10] is 21 by its own rule, between H_ω(10) and H_{ω+1}(10).
    const value = (from, to, depth) => {
      const terms = [];
      for (let i = from; i < to;) {
        let end = i + 1;
        while (end < to && row[end] > depth) end++;
        const e = end > i + 1 ? value(i + 1, end, depth + 1) : new M(0);
        if (e === null || terms.length && terms[terms.length - 1].lt(e)) return null;
        terms.push(e);
        i = end;
      }
      if (depth === 0) tops = terms;
      return terms.reduceRight((sum, e) => sum.add(new M(10).pow(e)), new M(0));
    };
    let tops = [];
    const y = value(0, row.length, 0), joined = [];
    if (y === null) return null;
    for (const e of tops) if (joined.length && joined[joined.length - 1].e.eq(e)) joined[joined.length - 1].c++; else joined.push({ e, c: 1 });
    return { y, terms: joined };
  }

  // x >= 10 as text. options: { hierarchy: 'hh' | 'fgh' | 'prss', form: 'ordinal' | 'functions' | 'one', fraction, places,
  // number(value) for a large argument, terms, tower, more, powers, length, height(h) }. Null below 10 = H_0(10).
  // f_α is H_{ω^α}. So where α is ω↑↑4 or more it is written ω↑↑h with a real h, and H has ω↑↑(h+1), at the same numbers.
  function write(x, options) {
    const reading = readHardy(x, options.terms);
    if (reading === null) return null;
    if (options.hierarchy === 'prss') return writeSequence(reading, options);
    const hh = options.hierarchy === 'hh', more = options.more === undefined ? '…' : options.more;
    const from = options.powers === undefined ? 2 : options.powers, tower = options.tower === undefined ? TOWER : options.tower;
    if (reading.height >= tower + 1 - 1e-9 || reading.beta.k === 'tower') {
      const h = reading.height - (hh ? 0 : 1), text = 'ω↑↑' + (options.height ? options.height(options.fraction ? h : Math.floor(h + 1e-9)) : heightText(h));
      return hh ? 'H_{' + text + '}(10)' : 'f_{' + text + '}(10)';
    }
    const s = split(reading.beta);
    // Behind an ordinal that is cut off, "ω^(ω^ω·5+…)", another one with the same text says nothing more
    const same = s.terms.findIndex((t, i) => i > 0 && text(t.e) === text(s.terms[i - 1].e));
    if (same > 0) { s.terms = s.terms.slice(0, same); s.constant = 0; s.trunc = true; }
    const cut = (t) => (more === '…' ? t : withMore(t, more));
    const c = options.fraction ? s.constant : (s.constant < 10 ? Math.min(9, Math.floor(s.constant + 1e-7)) : Math.floor(s.constant + 1e-7));
    const places = options.fraction ? options.places : 0;
    if (hh && options.form === 'ordinal') {
      const parts = s.terms.map(termText);
      if (c > 0 || !parts.length) parts.push(constantText(c, places));
      if (s.trunc) parts.push('…');
      return 'H_{' + cut(parts.join('+')) + '}(10)';
    }
    let terms = s.terms, inner = constantText(10 + c, places);
    if (options.form === 'one' && terms.length > 1) { // the largest function, and what it is applied to as a number
      const rest = terms.slice(1).reduce((sum, t) => sum.add(valueOf({ k: 'sum', terms: [t] })), new M(c));
      inner = options.number(M.hardy(rest));
      terms = terms.slice(0, 1);
    } else if (s.trunc) inner = more || '10';
    if (!terms.length) return inner;
    if (hh) return terms.map((t) => 'H_{' + cut(termText(t)) + '}(').join('') + inner + ')'.repeat(terms.length);
    return terms.map((t) => repeated('f_{' + cut(text(t.e)) + '}', t.c, from, '∘')).join('∘') + '(' + inner + ')';
  }
  // "ω^(ω^ω+…)+…" with other text for what is left out, or without a mark
  const withMore = (t, more) => (more ? t.replace(/…/g, more) : t.replace(/\+…/g, '').replace(/\((ω(?:\^ω)*|\d+)\)/g, '$1').replace(/…/g, '0'));
  // The height of a tower as text: 5.917, and fewer decimals where the double has no more
  function heightText(h) {
    const places = Math.min(3, Math.max(0, 14 - Math.ceil(Math.log10(h + 1))));
    const cut = Math.floor(h * Math.pow(10, places) + 1e-4) / Math.pow(10, places);
    return Number.isInteger(cut) ? String(cut) : cut.toFixed(places);
  }

  // The number in text of write(); null for other text. `number` reads the innermost argument.
  function read(s, number) {
    const at = index(s, number);
    return at === null ? null : valueAt(at);
  }
  // What index() finds: { y }, which is H_{ord(y)}(10), or { v }, a number that is not written as one
  function valueAt(at) {
    const v = at.v || (at.y.isNaN() ? null : M.hardy(at.y));
    return v === null || v.isNaN() ? null : v;
  }
  // H_α of what `at` is, with α = { y, terms: [{ e, c }] } as Σ ω^e·c. H_α(H_β(10)) is H_{α+β}(10) where the digits of α and β
  // stand behind each other, as in all that write() writes. f_1(f_2(12)) is not f_2 of something: there f_1 is applied to the number.
  function compose(level, at) {
    if (at.v && !at.v.isFinite()) return at;
    const terms = level.terms, yOf = (x) => x.y || readHardy(x.v).y;
    if (!terms) return { y: level.y.add(yOf(at)) };
    if (terms.some((t) => t.c === Infinity)) return { v: M.POSITIVE_INFINITY }; // a count past the doubles
    // the terms from the last one on, until the rest of them and what is there stand behind each other
    for (let i = terms.length - 1; i >= 0; i--) {
      const { e, c } = terms[i], y = at.v && at.v.gte(1e10) && e.lt(10) ? null : at.y || (e.gte(10) ? yOf(at) : null), front = terms.slice(0, i + 1);
      const sum = () => front.reduceRight((s, t) => s.add(new M(10).pow(t.e).mul(t.c)), yOf(at));
      if (y && front.every((t, k) => t.c < 10 && (k === 0 || t.e.lt(front[k - 1].e))) && y.lt(new M(10).pow(e).mul(10 - c))) return { y: sum() };
      if (!e.lt(1e10) || !Number.isInteger(e.toNumber())) { // one number for the level: so for what is there, too
        const found = indexOf(e, c, yOf(at));
        at = { y: found === null ? yOf(at).add(new M(10).pow(e).mul(c)) : found }; // (null: no carry here, but a term before it may have one)
        continue;
      }
      const v = valueAt(at), applied = v === null ? null : applyTerm(e, c, v);
      if (applied === null) return { y: sum() };
      if (applied.isNaN()) return null;
      at = { v: applied };
    }
    return at;
  }
  // H_{ω^e·c}(v), or null for an e without a rule here
  function applyTerm(e, c, v) {
    if (e.eq(0)) return v.add(c);
    if (e.lt(10) && Number.isInteger(e.toNumber())) {
      const coeffs = Array(e.toNumber() + 1).fill(0);
      coeffs[e.toNumber()] = c;
      return M.fromCore(M.Core._hardyH(coeffs, v.toCore()));
    }
    // from ω on f_α(v) is 10{α}v for a large v (f_k is 10{k-1}, and f_ω(n) is f_n(n)). A small one goes through the ordinals once.
    const level = String(e.toNumber()).split('').reverse().map(Number);
    if (v.lt(1e10)) {
      v = M.min(M.hardy(new M(10).pow(e).add(readHardy(v).y)), M.fromCore(M.Core._hyperopFromOrdinal(M.Core.TEN, new M.Core(1e10), level)));
      if (--c < 1) return v;
    }
    const above = (x) => { const a = x.array, top = a[a.length - 1]; return x.layer === 0 && top.length === level.length + 1 && level.every((d, i) => d === top[i + 1]) ? top : null; };
    for (; c >= 1; c--) {
      let x = v.toCore();
      if (above(x)) { // the same function again: a count
        x = x.clone();
        above(x)[0] += c;
        return M.fromCore(x.normalize());
      }
      x = M.fromCore(M.Core._hyperopFromOrdinal(M.Core.TEN, x, level));
      if (x.eq(v)) break; // a higher level takes this one in, however often
      v = x;
    }
    return v;
  }
  // The same where the value is one number for the level: H_{ω^e·k}(10) for k below 10, and f_e ten times is f_{e+1}(10), which is
  // followed by f_{e+1}(11). Null for a sum that is written as it stands, and where the digits say nothing of the count.
  function indexOf(e, c, y) {
    const unit = new M(10).pow(e), next = new M(10).pow(e.add(1));
    if (y.gte(next)) return y;
    const before = Math.floor(y.div(unit).toNumber() * (1 + 1e-5)), count = before + c;
    if (!(count >= 10)) return null;
    return (next.add(count - 10).max(y.add(unit.mul(9 - before))));
  }
  function index(s, number) {
    const row = /^((?:\([\d.,eE…]*\))+)\[(.*)\]$/.exec(s);
    if (row) { // (0,1,2)[10], and as a matrix of one row (0)(1)(2)[10]
      const list = row[1].replace(/\)\(/g, ',').slice(1, -1), level = sequence(list);
      let inner = number(row[2]);
      if (level === null || !inner.gte(10)) return null;
      // More terms behind it, so at least one ω: (0,1,…)[10] comes after (0,1)[19.9], and is (0,1)[20] or more
      if (/(?:^|,)…$/.test(list) && inner.eq(10)) {
        // one 0 at the cut may begin any term, and more of them are ones (hierarchyForm: "ordinal")
        const end = level.terms && level.terms[level.terms.length - 1], ones = end && end.e.eq(0) ? level.terms.pop().c : 0;
        inner = new M(ones > 1 ? 10 + ones : 20);
      }
      return compose(level, { y: inner.isFinite() ? readHardy(inner).y : null, v: inner });
    }
    const m = /^([Hf])_\{/.exec(s);
    if (!m) {
      if (s === '…') return { y: new M(0) };
      const inner = number(s);
      if (inner.isNaN() || inner.lt(10)) return null;
      return { y: inner.isFinite() ? readHardy(inner).y : null, v: inner };
    }
    let depth = 1, i = 3;
    for (; i < s.length && depth > 0; i++) depth += s[i] === '{' ? 1 : s[i] === '}' ? -1 : 0;
    if (depth > 0) return null;
    const level = ordinal(s.slice(3, i - 1)), rest = /^(?:\^(\d+))?(∘|\()(.*)$/.exec(s.slice(i));
    if (level === null || !rest || m[1] === 'H' && (rest[1] || rest[2] === '∘')) return null;
    if (rest[2] === '(' && rest[3].slice(-1) !== ')') return null;
    const below = index(rest[2] === '∘' ? rest[3] : rest[3].slice(0, -1), number);
    if (below === null) return null;
    if (m[1] === 'H') return compose(level, below);
    const times = Number(rest[1] || 1); // f_α^c is H_{ω^α·c}
    return compose({ y: new M(10).pow(level.y).mul(times), terms: times > 0 ? [{ e: level.y, c: times }] : [] }, below);
  }
  // "ω^(ω·2+1)·3+ω^ω^2+5.5+…" as { y, terms }, with y the sum for ω = 10; null for other text
  function ordinal(s) {
    let sum = new M(0), depth = 0, from = 0, terms = [];
    for (let i = 0; i <= s.length; i++) {
      if (s[i] === '(') depth++; else if (s[i] === ')') depth--;
      if (i < s.length && (s[i] !== '+' || depth > 0)) continue;
      const part = s.slice(from, i); from = i + 1;
      if (part === '…') continue;
      let m, value;
      if (/^\d+(?:\.\d+)?$/.test(part)) { value = new M(Number(part)); if (terms && Number(part) > 0) terms.push({ e: new M(0), c: Number(part) }); }
      else if ((m = /^ω↑↑([\d.,eE+]+)$/.exec(part))) {
        const h = readHeight(m[1]);
        if (!(h >= 0 && h <= 1e16)) return null;
        value = towerOf(h);
        terms = null;
      } else {
        m = /^ω(?:\^(\(.*\)|[^·()]*(?:\(.*\))?))?(?:·(\d+))?$/.exec(part);
        if (!m || m[1] === '') return null;
        const e = m[1] === undefined ? { y: new M(1) } : ordinal(m[1][0] === '(' ? m[1].slice(1, -1) : m[1]);
        if (e === null) return null;
        value = new M(10).pow(e.y).mul(Number(m[2] || 1));
        if (terms && m[2] !== '0') terms.push({ e: e.y, c: Number(m[2] || 1) });
      }
      sum = sum.add(value);
    }
    return depth === 0 ? { y: sum, terms } : null;
  }

  // The ordinal β with H_β(10) ≈ x, read through MetaNum.hardy. null below 10 = H_0(10).
  // { t, y, beta, text, exact, at }: y = 10↑↑t is the argument with hardy(y) ≈ x, beta its hereditary base-10
  // reading, exact whether hardy(y) equals x, at = hardy(y). beta and text take 1 to 5 ms, and the last ones are kept;
  // the others are found when asked for, in 5 to 25 ms.
  // `count`: how many terms at most, 6. From β = ω↑↑5 on `text` is one tower with a real height, which `height` always is:
  // 10↑↑height = y.
  let last = null, lastX = null, lastCount = 0;
  function readHardy(x, count) {
    x = num(x);
    if (!(count >= 1)) count = 6;
    if (x.isNaN() || !x.isFinite() || x.lt(10)) return null;
    if (last === null || count !== lastCount || !x.eq(lastX)) { TERMS = Math.min(16, Math.floor(count)); last = find(x); lastX = x; lastCount = count; }
    return last;
  }
  function find(x) {
    if (x.lt(20)) { // H_c(10) = 10 + c
      const y = new M(x.toNumber() - 10), beta = N(y.toNumber());
      return { t: NaN, y, beta, height: 0, text: constantText(beta.v, 6), exact: true, at: x };
    }
    const beta = terms(x);
    if (beta === null) {
      const found = search(x);
      if (found === null) return null;
      found.height = found.y.slog().toNumber();
      return withText(found, null);
    }
    let full = null;
    const later = (key) => ({ enumerable: true, get: () => (full = full || search(x))[key] });
    return Object.defineProperties(withText({ height: beta.height || 0 }, beta), { t: later('t'), y: later('y'), exact: later('exact'), at: later('at') });
  }
  function withText(found, beta) {
    found.beta = beta || hereditary(found.y, 10, TERMS);
    if (found.height >= TOWER + 1 - 1e-9) { found.text = 'ω↑↑' + heightText(found.height); return found; }
    const parts = split(found.beta), whole = parts.terms.map(termText);
    if (parts.constant > 0 || !whole.length) whole.push(constantText(parts.constant, 6));
    if (parts.trunc) whole.push('…');
    found.text = whole.join('+');
    return found;
  }

  // The first terms of β, from the largest down: each digit of y is tried with zeros behind it, so the digits that
  // are not shown cost nothing. null where this does not apply, and search() does it.
  let TERMS = 6;
  const TOWER = 4, core = M.Core || M, TEN = new core(10);
  function terms(x) {
    let v = x.toCore ? x.toCore() : x;
    if (v.layer > 1e15) return null;
    // hardy(10^10^…^w) is hardy(10^w) with a layer more for each 10^
    const layers = v.layer;
    if (layers > 0) { v = v.clone(); v.layer = 0; }
    const H = (digits, zeros) => core._hardyDigits(digits, Infinity, zeros);
    const below = (h) => !h.gt(v);
    // y = 10^E · 1.…
    const starts = (e) => below(e < 1e6 ? H('1', e) : core._hardyLeading(e, 1, TEN.clone()));
    // The digits of E are the level of v's last row (or near it), so begin there
    const row = v.array[v.array.length - 1];
    const guess = v.array.length > 1 ? row.slice(1).reduceRight((sum, digit) => sum * 10 + digit, 0) : row.length;
    let lo = layers > 0 ? 10 : 1, hi = 1e10;
    if (!starts(lo)) return null;
    for (let step = 1, e = Math.min(Math.max(lo + 1, guess), hi - 1); e > lo && e < hi; step *= 4) {
      if (starts(e)) { lo = e; e = lo + step; } else { hi = e; e = hi - step; }
    }
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (starts(mid)) lo = mid; else hi = mid; }
    const E = lo;
    if (E >= 1e10 - 1) return null;
    if (E >= 1e6) { // only the exponent counts here, with its fraction
      const f = fraction((f) => core._hardyLeading(E + f, 1, TEN.clone()), v, 1e-10);
      return tall(f < 0.999 ? E + f : E, layers + 1); // near 1: above all of E, below E + 1
    }
    const small = E < 16; // y is below 2^53, or the exponent of the level above it is, whose digits show the fraction of this one
    const all = small && layers > 0 && layers < 5, limit = all ? 16 : TERMS;
    const trust = small ? E + 1 : Math.max(1, Math.floor(-Math.log10(E * 5.3e-16))); // as in hereditary()
    let digits = '', count = 0, i = 0, done = false;
    for (; i < trust && count < limit && !done; i++) {
      let d = 0, top = 9;
      if (i === 0) d = 1; else if (!below(H(digits + '1', E - i))) top = 0; else d = 1;
      while (d < top) { const mid = (d + top + 1) >> 1; if (below(H(digits + mid, E - i))) d = mid; else top = mid - 1; }
      digits += d;
      if (d > 0) { count++; done = H(digits, E - i).eq(v); }
    }
    let rest = E + 1 - i, f = 0; // rest: how many digits were not looked at
    if (small && !done) {
      if (rest > 0 && !below(H(digits + '0'.repeat(rest - 1) + '1', 0))) { digits += '0'.repeat(rest); rest = 0; } // all zeros
      if (rest === 0 && E < 12) f = fraction((f) => { const s = digits + f.toFixed(16).slice(1); return core._hardyDigits(s, Number(s), 0); }, v, Math.max(1e-9, 1e-15 * Math.pow(10, E))); // 6 decimals are shown
    }
    if (layers > 0) {
      if (small) return tall(Number(digits + '0'.repeat(rest)) + f, layers);
      return tall(E + Math.log10(Number(digits[0] + '.' + digits.slice(1) + (done ? '' : '5'))), layers + 1);
    }
    const list = [];
    for (let k = 0; k < digits.length; k++) if (digits[k] !== '0') list.push({ e: E === k ? null : hereditaryInt(E - k, 10, TERMS), c: Number(digits[k]) });
    const beta = { k: 'sum', terms: list, trunc: small ? !done && rest > 0 : E >= trust };
    if (!beta.trunc && f > 1e-9) beta.frac = f;
    return beta;
  }
  // β for y = 10^10^…^w, with the height of the tower that y is
  function tall(w, layers) {
    const beta = hereditary(tower(w, layers), 10, TERMS);
    beta.height = layers + slog(w);
    return beta;
  }
  const slog = (w) => (w <= 1 ? 0 : w <= 10 ? Math.log10(w) : 1 + slog(Math.log10(w)));
  function towerOf(h) { // 10↑↑h for a real h
    if (h <= 2) return new M(10).tetr(h);
    const n = Math.floor(h), f = h - n;
    return tower(Math.pow(10, Math.pow(10, f)), n - 1);
  }
  const tower = (w, height) => { const y = new core(10); y.array = [w < 1e10 ? [w, height] : [Math.log10(w), height + 1]]; return M.fromCore ? M.fromCore(y) : y; }; // 10^10^…^w
  // The f in [0, 1) with h(f) = v, as short as possible. Within one level only the first entry of h(f) changes, and
  // smoothly, so its distance to v's leads to f in a few steps (Chandrupatla's method); elsewhere by halves.
  function fraction(h, v, error) {
    const shape = JSON.stringify([v.layer, v.array[0].slice(1), v.array.slice(1)]), first = v.array[0][0];
    const distance = (x) => {
      if (JSON.stringify([x.layer, x.array[0].slice(1), x.array.slice(1)]) === shape) return x.array[0][0] - first;
      return x.lt(v) ? -Infinity : Infinity;
    };
    const top = 1 - 1e-6, d0 = distance(h(0));
    if (d0 >= 0) return 0;
    const d1 = distance(h(top));
    if (d1 < 0) return Math.abs(distance(h(1))) <= 1e-12 * Math.abs(first) ? 1 - 1e-9 : top; // the next one, but for rounding
    let a = top, fa = d1, b = 0, fb = d0, t = 0.5;
    for (let i = 0; i < 80; i++) {
      const x = a + t * (b - a), fx = distance(h(x));
      let c, fc;
      if ((fx < 0) === (fa < 0)) { c = a; fc = fa; } else { c = b; fc = fb; b = a; fb = fa; }
      a = x; fa = fx;
      const edge = error / 2 / Math.abs(b - a);
      if (!(edge < 0.5)) break;
      const xi = (a - b) / (c - b), phi = (fa - fb) / (fc - fb);
      t = phi * phi < xi && (1 - phi) * (1 - phi) < 1 - xi ? fa / (fb - fa) * fc / (fb - fc) + (c - a) / (b - a) * fa / (fc - fa) * fb / (fc - fb) : 0.5;
      t = Math.min(1 - edge, Math.max(edge, t)) || 0.5;
    }
    const lo = fa < 0 ? a : b, hi = fa < 0 ? b : a;
    for (let d = 1; d <= 15; d++) { const c = Number(hi.toFixed(d)); if (c > lo && c <= hi && h(c).eq(v)) return c; }
    return hi;
  }

  // The exact argument y: hardy(10↑↑t) is compared with x for every bit of t
  function search(x) {
    const H = (t) => M.hardy(new M(10).tetr(t));
    let lo = 0, hi = 4;
    while (H(hi).lt(x)) { lo = hi; if (hi >= MSI) return null; hi = Math.min(hi * 8, MSI); }
    for (let i = 0; i < 64; i++) { const mid = (lo + hi) / 2; if (mid === lo || mid === hi) break; if (H(mid).lt(x)) lo = mid; else hi = mid; }
    let y = new M(10).tetr(hi);
    // The bisection lands on y = 10↑↑t, which rarely has a short decimal form. Prefer the shortest
    // rounded y that reproduces x exactly (hardy is constant on stretches of y).
    let exact = M.hardy(y).eq(x);
    if (y.lt(1e300) && !(exact && Number.isInteger(y.toNumber()))) {
      const ys = [y.toNumber(), new M(10).tetr(lo).toNumber()], slack = 1e-12 * ys[0];
      search: for (let d = 1; d <= 16; d++) for (const yy of ys) {
        const c = Number(yy.toPrecision(d));
        // hardy(ys[1]) < x <= hardy(ys[0]), and hardy does not go down: no need to try the ones outside
        if (c < 10 || c < ys[1] - slack || !exact && c > ys[0] + slack) continue;
        if (M.hardy(c).eq(x)) { y = new M(c); exact = true; break search; }
      }
    }
    return { t: hi, y, exact, at: M.hardy(y) };
  }

  return { hereditary, hereditaryInt, text, readHardy, write, read };
});
