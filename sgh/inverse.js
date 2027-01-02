// sgh/inverse.js — read any MetaNum value as an ordinal: the largest α with g_α(b) ≤ value, up to
// MetaNum's ceiling. See docs/sgh.md.
//
//   const inv = makeSGHInverse(MetaNum).forBase(10);
//   inv.read(MetaNum(10).tetr(10))          → { text: 'ε_0', kind: 'exact', … }
//   inv.read(MetaNum.GRAHAMS_NUMBER)        → { text: 'φ(φ(φ(Γ_5 + 1, 0), 0), 0)', kind: 'counts', … }
//   inv.read(MetaNum(10).epsilonate(3))     → { text: 'φ(1@(ω,0,0))', psi: 'ψ(Ω^Ω^(Ω^2·ω))', kind: 'level', … }
//
// Three regions, and what "accurate" means in each (`kind`):
//   exact   below Γ₀            sgh/engine.js: every stored digit is read (two-argument Veblen).
//   counts  Γ₀ to level ω^ω     sgh/veblen.js: the top row's level and count are read exactly and the
//                               rows below it as far as they are visible (several-argument Veblen).
//   level   above level ω^ω     MetaNum stores a marker here, not a number with digits. The reader
//                               names the level the marker stands for, as a Veblen function with
//                               positions (`text`, the @ notation) and in ψ notation (`psi`, which every reading has). Past 8 more
//                               ω^ both are ψ((Ω^)^311 (…)): Ω^ 311 times in front of what follows.
// Positions are written in base b like every other number: at base 10 the 10th position is ω, so a
// row with ten level digits reads φ(…@ω, …) and the small Veblen ordinal φ(1@ω) is such a row.
// `trunc` means lower terms exist but are not stored in the number.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.makeSGHInverse = factory;
})(typeof self !== 'undefined' ? self : this, function makeSGHInverse(M, veblenFactory) {
  'use strict';
  const makeVeblen = veblenFactory || (typeof module === 'object' && module.exports ? require('./veblen.js') : makeSGHVeblen);
  const V = typeof makeVeblen.forBase === 'function' ? makeVeblen : makeVeblen(M);
  const TWO53 = 9007199254740992;
  const num = (x) => (x instanceof M ? x : M(x));

  // ───────────── level names above ω^ω ─────────────
  // A layered value is 10{Λ}(X): one operator of level Λ ≥ ω^ω applied to the number X in the first row.
  // Λ is kept as a tree: a list of terms { e, c } for ω^e·c, highest first; e is such a list again and
  // [] is 0. A coefficient is a number, or the text of a countable ordinal.
  // Operators and ordinals correspond by writing Ω for ω in the level: 10{Λ}(X) is ψ(Ω^Λ'), where Λ' is
  // Λ[ξ] (Λ's fundamental sequence at ξ, the ordinal of X) with Ω for ω. And ψ(Ω^(Ω^p·a + …)) is the
  // Veblen function φ(a@(1+p), …): that is the @ notation, with a position past the countable ones
  // written as a list, (1,0) for Ω and (1@ω) for Ω^ω.
  const NAT = (n) => (n > 0 ? [{ e: [], c: n }] : []);
  const digitsTree = (lv) => { const out = []; for (let i = lv.length - 1; i >= 0; i--) if (lv[i]) out.push({ e: NAT(i), c: lv[i] }); return out; };
  const isNatTree = (t) => t.length === 0 || (t.length === 1 && t[0].e.length === 0 && typeof t[0].c === 'number');
  const natOf = (t) => (t.length ? t[0].c : 0);
  const wrapped = (s) => { // is s one parenthesised group already?
    if (s[0] !== '(') return false;
    for (let i = 0, d = 0; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && --d === 0) return i === s.length - 1; }
    return false;
  };
  const paren = (s) => (/^[^ +·^,@]+$/.test(s) || wrapped(s) ? s : '(' + s + ')');
  // nf writes a whole number (the reader passes "in base b": 10 is ω at base 10)
  function treeText(t, O, nf = String) {
    if (!t.length) return '0';
    return t.map((x) => {
      const c = typeof x.c === 'number' ? (x.c === 1 ? '' : paren(nf(x.c))) : paren(x.c);
      if (!x.e.length) return typeof x.c === 'number' ? nf(x.c) : x.c;
      const base = isNatTree(x.e) && natOf(x.e) === 1 ? O : O + '^' + paren(treeText(x.e, O, nf));
      return c ? base + '·' + c : base;
    }).join(' + ');
  }
  // Λ[ξ]: the fundamental sequence goes into the lowest term (null when Λ is not a limit)
  function slotTree(t, xi) {
    if (!t.length) return null;
    const last = t[t.length - 1], head = t.slice(0, -1);
    if (!last.e.length) return null;
    if (typeof last.c === 'number' && last.c > 1) head.push({ e: last.e, c: last.c - 1 });
    const e = last.e, low = e[e.length - 1];
    if (!low.e.length && typeof low.c === 'number') { // ω^(γ+1)[ξ] = ω^γ·ξ
      const g = e.slice(0, -1);
      if (low.c > 1) g.push({ e: [], c: low.c - 1 });
      head.push({ e: g, c: xi });
    } else head.push({ e: slotTree(e, xi), c: 1 }); // ω^λ[ξ] = ω^(λ[ξ])
    return head;
  }
  const coefText = (c, nf) => (typeof c === 'number' ? paren(nf(c)) : paren(c));
  // a position past the countable ones: a list (c_k, …, c_0) for Ω^k·c_k + … + c_0, or (c@position, …)
  function listPos(e, nf) {
    if (e.every((x) => isNatTree(x.e)) && natOf(e[0].e) <= 8) {
      const n = natOf(e[0].e), cells = [];
      for (let i = 0; i <= n; i++) cells.push('0');
      for (const x of e) cells[n - natOf(x.e)] = coefText(x.c, nf);
      return '(' + cells.join(',') + ')';
    }
    return '(' + e.map((x) => coefText(x.c, nf) + '@' + (isNatTree(x.e) ? paren(nf(natOf(x.e))) : innerPos(x.e, nf))).join(', ') + ')';
  }
  const isCountable = (e) => e.length === 1 && e[0].e.length === 0; // a single coefficient: a countable ordinal
  const innerPos = (e, nf) => (isCountable(e) ? coefText(e[0].c, nf) : listPos(e, nf));
  // ψ(Ω^tree) as a Veblen function: the term Ω^p·a is a at position 1+p
  function veblenText(tree, nf = String) {
    return 'φ(' + tree.map((x) => {
      let pos;
      if (!x.e.length) pos = '1';
      else if (isCountable(x.e)) pos = typeof x.e[0].c === 'number' ? paren(nf(x.e[0].c + 1)) : paren(x.e[0].c);
      else pos = listPos(x.e, nf);
      return coefText(x.c, nf) + '@' + pos;
    }).join(', ') + ')';
  }

  function forBase(b) {
    const e = V.forBase(b), eng = e.eng;
    const limit = () => eng.limit();
    let floor = null, budget = 0;

    // the ordinal of a count or an argument: a number, or a MetaNum of any size
    function readOrd(x, depth) {
      if (!(x instanceof M)) return { ord: eng.maxOrdInt(Math.max(0, Math.floor(x))), trunc: false };
      const s = V.small(x);
      if (s !== null && x.lt(eng.base(1))) return { ord: eng.maxOrdInt(Math.floor(s)), trunc: false };
      if (x.lt(eng.base(1)) || x.lt(limit())) { const r = eng.maxOrd(x, { ms: 400, budget: 200 }); return { ord: r.ord, trunc: r.trunc }; }
      return high(x, depth + 1);
    }
    const digitOrd = (d) => eng.maxOrdInt(d);
    // φ(level arguments by digit index; η). Digit index i is position i+1, and a position from b up is
    // written as an ordinal (position b is ω), the way every other number is.
    function termFrom(ords, eta) {
      const args = [], tf = [];
      ords.forEach((a, i) => {
        if (!a || !a.length) return;
        if (i + 1 < b) args[i] = a; else tf.push({ p: eng.maxOrdInt(i + 1), a });
      });
      for (let i = 0; i < args.length; i++) if (!args[i]) args[i] = V.ZERO;
      return V.phiTerm(args, eta, tf);
    }
    const termOf = (lv, eta) => termFrom(lv.map(digitOrd), eta);

    // Γ₀ and above, below level ω^ω: read the top row
    function high(v, depth) {
      const t = V.top(v);
      if (t.kind === 'layer') return null; // handled by readLayer
      budget--;
      const lv = t.lv, cl = (x) => V.clip(x, floor && V.cmpLv(lv, floor) >= 0 ? floor : null);
      if (depth > 12 || budget <= 0) return { ord: [termOf(lv, V.ZERO)], trunc: true };
      const B = e.base(lv);
      if (cl(B).lte(v)) {
        // v is at or past φ(lv; 0): count successor steps of η, then the applications left over
        const u = e.unit(lv);
        const cB = V.top(B).count;
        let N = Math.max(0, Math.floor((t.count - cB) / u));
        while (N > 0 && cl(e.stepN(lv, B, N)).gt(v)) N--;
        while (cl(e.stepN(lv, B, N + 1)).lte(v) && N < TWO53) N++;
        let Z = termOf(lv, readOrd(N, depth).ord);
        let left = t.count - V.top(e.stepN(lv, B, N)).count;
        for (; left > 0 && left < b; left--) {
          const zOrd = V.asOrd(Z);
          let next;
          if (e.isLimit(lv)) next = slotTerm(lv, V.add(zOrd, V.nat(1)));      // one more application: the digit form on Z+1
          else next = termOf(e.lower(lv), V.mulNat(zOrd, 2));                  // one more application: η = Z·2 one level down
          if (cl(e.gTerm(next)).gt(v)) break;
          Z = next;
        }
        const exact = e.gTerm(Z).cmp(v) === 0;
        return { ord: [Z], trunc: !exact };
      }
      // below φ(lv; 0): v = 10{lv}(X) with the argument X carrying the information
      const X = V.peel(v, lv);
      const inner = readOrd(X, depth).ord;
      let term;
      if (e.isLimit(lv)) {
        term = slotTerm(lv, inner);
        if (V.cmp(V.asOrd(term), inner) <= 0) term = slotTerm(lv, V.add(inner, V.nat(1))); // inner was a fixed point of the slot
      } else {
        const down = e.lower(lv);
        term = termOf(down, inner);
        if (e.fixedBelow(inner, term) || V.cmp(V.asOrd(term), inner) <= 0) term = termOf(down, V.mulNat(inner, 2));
      }
      let ord = [term];
      // never above v: if rounding pushed the reading over, fall back to the argument itself
      if (cl(e.gTerm(term)).gt(v)) ord = inner;
      return { ord, trunc: e.g(ord).value.cmp(v) !== 0 };
    }
    // φ(level with its lowest non-zero digit lowered by one and the ordinal ξ one position down; 0)
    function slotTerm(lv, xi) {
      const o = lv.slice();
      let j = 0;
      while (!o[j]) j++;
      o[j] -= 1;
      const args = o.map(digitOrd);
      args[j - 1] = xi;
      return termFrom(args, V.ZERO);
    }

    // above level ω^ω: name the level the marker stands for.
    // The rows are the level: Λ = Σ ω^(row level)·count, under `layer − 1` more ω^. The first row is the
    // number the operator is applied to, as MetaNum prints it (`!Aa` then a number). With no rows, the
    // first row is the level's own digits and the operand is 10.
    // Returns { tree, wraps, arg }: Λ is the tree under `wraps` more ω^ (kept as a count, a layer can be 9e15).
    function layerTree(v) {
      const j = V.fields(v), a = j.array;
      const whole = wholeLevel(v, j.layer);
      if (whole) return { tree: [{ e: whole, c: 1 }], wraps: j.layer - 1, arg: M(10) };
      let tree = [], arg = M(10);
      if (a.length > 1) {
        for (let i = a.length - 1; i >= 1; i--) tree.push({ e: digitsTree(V.rowLevel(a[i])), c: a[i][0] });
        arg = M.fromObject({ sign: 1, layer: 0, array: [a[0].slice()] });
      } else {
        const r0 = a[0];
        for (let i = r0.length - 1; i >= 1; i--) if (r0[i]) tree.push({ e: NAT(i), c: r0[i] });
        if (r0[0] >= 1) tree.push({ e: [], c: Math.floor(r0[0]) });
      }
      return { tree, wraps: j.layer - 1, arg };
    }
    // MetaNum stores 10{ω^β}10 with β expanded: 10{ω^ω}10 is the array of 10{10}10, one layer up, whose rows
    // read ω^9·8 + ω^8·8 + …. If the array is that of a whole level β from ω up, return β itself.
    // The top row of 10{β}10 is the level below β in base 10, so β is that number plus 1.
    function wholeLevel(v, layer) {
      if (typeof M._atLevel !== 'function') return null;
      const lv = V.top(M.fromObject({ sign: 1, layer: 0, array: V.fields(v).array })).lv;
      if (!lv.length || lv.length > 15 || lv.some((d) => !(d >= 0 && d <= 9))) return null;
      const n = lv.reduceRight((sum, d) => sum * 10 + d, 0) + 1;
      if (n < 10 || M._atLevel(n, layer).cmp(v) !== 0) return null;
      return digitsTree(String(n).split('').reverse().map(Number));
    }
    // ω^ taken off the outside of a tree and counted, so that ω^ω^(ω·3) is 2 and ω·3
    function unwrap(tree, wraps) {
      while (tree.length === 1 && tree[0].c === 1 && tree[0].e.length) { tree = tree[0].e; wraps++; }
      return { tree, wraps };
    }
    // Up to this many ω^ are written out, more are counted: (Ω^)^311 (…) is 311 times Ω^ in front
    const WRITTEN = 8;
    function wrapTree(tree, n) { for (; n > 0; n--) tree = [{ e: tree, c: 1 }]; return tree; }
    function towerText(tree, wraps, O, nf) {
      if (wraps <= WRITTEN) return treeText(wrapTree(tree, wraps), O, nf);
      const u = unwrap(tree, wraps);
      return '(' + O + '^)^' + u.wraps + ' ' + paren(treeText(u.tree, O, nf));
    }
    function readLayer(v) {
      const L = layerTree(v);
      // ξ: the ordinal of the operand
      let xi = V.text(eng.maxOrdInt(b));
      if (L.arg.gt(b)) { const r = readOrd(L.arg, 0); xi = V.text(r.ord) + (r.trunc ? ' + …' : ''); }
      else xi = V.text(eng.maxOrdInt(Math.floor(L.arg.toNumber()))); // an operand below 1 reads 0
      const level = towerText(L.tree, L.wraps, 'ω');
      // the operand goes into the lowest term, however many ω^ are in front; one of them may be needed for it
      let tree = L.tree, wraps = L.wraps, slotted = slotTree(tree, xi);
      if (!slotted && wraps > 0) slotted = slotTree(wrapTree(tree, 1), xi), wraps--;
      tree = slotted || tree;
      const nf = (n) => V.text(eng.maxOrdInt(n)); // numbers in base b, like the rest of the reader
      const tall = wraps > WRITTEN;
      const psi = tall ? 'ψ(' + towerText(tree, wraps + 1, 'Ω', nf) + ')' : 'ψ(Ω^' + paren(treeText(wrapTree(tree, wraps), 'Ω', nf)) + ')';
      const text = tall ? psi : veblenText(wrapTree(tree, wraps), nf);
      return { ord: null, text, psi, html: text.replace(/</g, '&lt;'), trunc: true, kind: 'level', level,
        tree: unwrap(tree, wraps), // Λ[ξ] as { tree, wraps }, a coefficient being a number or the text of an ordinal
        note: 'above level ω^ω MetaNum stores a marker: this names the level ' + level + ' it stands for (' + psi + ')' };
    }

    function read(v, opts = {}) {
      v = num(v);
      if (v.isNaN()) throw new Error('not a number');
      if (!v.isFinite()) return { ord: null, text: '∞', html: '∞', trunc: true, kind: 'level', note: 'past MetaNum\'s ceiling' };
      if (v.lt(TWO53)) v = v.floor();
      budget = opts.budget || 200;
      let r, kind;
      if (V.top(v).kind === 'layer') return finish(readLayer(v), v);
      if (v.lt(eng.base(1)) || v.lt(limit())) { const m = eng.maxOrd(v, opts); r = { ord: m.ord, trunc: m.trunc, approx: m.approx }; kind = 'exact'; }
      else { floor = V.floorOf(v); r = high(v, 0); kind = 'counts'; }
      r.kind = kind;
      // (made when asked for: the formatter takes one of them, and a deep ordinal has 20,000 characters)
      lazy(r, 'text', () => V.text(r.ord) + (r.trunc ? ' + …' : ''));
      lazy(r, 'html', () => V.html(r.ord) + (r.trunc ? ' <span class="dim">+ …</span>' : ''));
      return finish(r, v);
    }
    function lazy(r, name, make) {
      let made = null;
      Object.defineProperty(r, name, { enumerable: true, configurable: true, get: () => (made === null ? (made = make()) : made), set: (v) => { made = v; } });
    }
    function finish(r, v) {
      r.fgh = fgh(v);
      // the same ordinal with ψ, made when it is asked for (a long one takes a millisecond or two)
      if (r.ord) {
        let made = null;
        Object.defineProperty(r, 'psi', { enumerable: true, configurable: true, get: () => made || (made = (V.cmp(r.ord, V.nat(1)) === 0 ? 'ψ(0)' : V.psiText(r.ord, true)) + (r.trunc ? ' + …' : '')) });
      }
      return r;
    }

    // ───────────── one ψ with a fraction ─────────────
    // About where v stands, in few characters, for base 10. Ordinals have no fractions: this fills the gaps between
    // them as MetaNum does. Null below 1, and in other bases.
    //   up to 10↑↑10:  10^a is ψ(a), and an `a` past 10^10 is written the same way: 316 is ψ(2.5), 10^316 is ψ(ψ(2.5))
    //   from there on: 10{1+k}10 is ψ(Ω^k), with k read in base 10 and Ω for 10: ψ(Ω^1.5), ψ(Ω^(Ω·3 + 4.5))
    //   and 10{ω^…^(1+k)}10 has as many Ω^ more
    // how: { places: 3, terms: 3 }, the decimals of the fraction and how many terms a level has at most.
    function near(v, how) {
      v = num(v);
      const most = how && how.terms || 3, decimals = how && how.places !== undefined ? how.places : null, first = decimals === null ? 3 : decimals;
      if (b !== 10 || typeof M._atLevel !== 'function' || !v.isFinite() || v.lt(1)) return null;
      const t = V.top(v);
      if (t.kind !== 'layer' && v.lt(eng.base(1))) {
        let a = v.log10(), n = 1;
        while (a.gte(1e10)) { a = a.log10(); n++; }
        a = a.toNumber();
        if (a >= 10) { a = Math.log10(a); n++; }
        return 'ψ('.repeat(n) + digits(a, first) + ')'.repeat(n);
      }
      const layer = t.kind === 'layer' ? V.fields(v).layer : 0;
      if (layer) {
        const whole = readLayer(v).psi;
        if (whole.length < 60 && !/ \+ /.test(whole)) return whole;
      }
      // 1+k is the level; from ω on, so with any ω^ in front, that is k itself
      const k = levelNumber(layer ? M.fromObject({ sign: 1, layer: 0, array: V.fields(v).array }) : v) - (layer ? 0 : 1);
      if (!(k >= 0 && k < 1e15)) return null;
      const whole = Math.floor(k + 1e-6), size = String(whole), tree = [];
      for (let i = 0; i < size.length - 1; i++) if (size[i] !== '0') tree.push({ e: NAT(size.length - 1 - i), c: Number(size[i]) });
      const places = Math.max(0, decimals === null ? 4 - size.length : Math.min(decimals, 6 - size.length)), last = digits(Math.max(0, k - whole) + Number(size[size.length - 1]), places);
      if (Number(last) > 0 || !tree.length) tree.push({ e: [], c: last });
      if (tree.length > most) tree.splice(most, tree.length, { e: [], c: '…' });
      return 'ψ(' + (layer < WRITTEN ? 'Ω^' + paren(towerText(tree, layer, 'Ω')) : towerText(tree, layer + 1, 'Ω')).replace(/^Ω\^1$/, 'Ω') + ')';
    }
    // ψ(A) past the large Veblen ordinal, for the first term Ω^E·c of A (parse() hands it over as { big, rest, more }): the
    // level 1 + E with Ω read as 10. MetaNum stores no more than the level there, so this is a marker, and not above the value.
    function psiLevel(A) {
      if (b !== 10 || typeof M._atLevel !== 'function') throw new Error('ψ past the large Veblen ordinal is read at base 10 only');
      // A countable part is below Ω, so with Ω as 10 it counts for 10 at most, whatever its own value is: φ(4, 0) as well
      const count = (a) => (a.length ? V.cmp(a, V.nat(10)) < 0 ? num(e.g(a).value) : M(10) : M(0));
      const at = (E) => E.big.reduce((sum, t) => sum.add(M(10).pow(at(t.e)).mul(count(t.c))), count(E.rest));
      let level = at(A.big[0].e), layer = A.more || 0;
      for (; layer > 0 && level.lt(10); layer--) level = M(10).pow(level); // (A.more: that many 10^ in front of the level)
      if (!layer) level = level.add(1);
      for (; level.gte(1e10); layer++) level = level.log10();
      level = level.toNumber();
      return M._atLevel(Math.abs(level - Math.round(level)) < 1e-9 * level ? Math.round(level) : level, layer);
    }
    function digits(x, places) { // cut, not rounded: 9.9999 is not yet 10
      const s = Math.pow(10, places), n = Math.floor(x * s + 1e-3);
      return n % s === 0 ? String(n / s) : (n / s).toFixed(places);
    }
    // the l of v = 10{l}10, with ω read as 10
    function levelNumber(v) {
      const lv = V.top(v).lv, at = (l) => M._atLevel(l, 0);
      let low = Math.max(1, lv.reduceRight((sum, d) => sum * 10 + d, 0)), step = 1;
      if (low >= 1e4 && lv.every((d) => d < 10)) return low + 1; // the digits past the third are not shown
      while (low > 1 && at(low).gt(v)) low = Math.max(1, low - step), step *= 2;
      let high = low + 1;
      for (step = 1; high < 1e10 && at(high).lte(v); step *= 2) { low = high; high = Math.min(1e10, high + step); }
      while (high - low > low * 2e-6) { const middle = (low + high) / 2; if (at(middle).lte(v)) low = middle; else high = middle; }
      return at(high).lte(v) ? high : Math.abs(high - Math.round(high)) < 4e-6 * high && at(Math.round(high)).lte(v) ? Math.round(high) : low;
    }

    // ───────────── fast-growing hierarchy, roughly ─────────────
    // k arrows is about f_{k+1}; a level β ≥ ω is about f_β; the argument is the count on top.
    function fgh(v) {
      v = num(v);
      if (!v.isFinite()) return '—';
      const t = V.top(v);
      const n = (x) => (x >= 1e6 ? x.toExponential(2).replace('+', '') : String(Math.round(x * 100) / 100));
      const lg2 = 3.321928094887362; // log2(10); f_2(n) = n·2^n is about 2^n
      if (t.kind === 'plain') return v.lt(1024) ? '—' : 'f_2(' + n(v.log10().toNumber() * lg2) + ')';
      if (t.kind === 'layer') { const L = layerTree(v); return 'f_{' + towerText(L.tree, L.wraps, 'ω') + '}(' + (L.arg.lt(1e6) ? n(L.arg.toNumber()) : L.arg.toString().length <= 14 ? L.arg.toString() : 'X') + ')'; }
      if (t.lv.length === 1) {
        const k = t.lv[0]; // operator level k: the value is about 10{k+1}(count + 2)
        if (k === 1 && t.count <= 2) { // 10^a or 10^10^a: one or two rounds of f_2
          const a0 = t.array[0][0] * lg2;
          return t.count === 1 ? 'f_2(' + n(a0) + ')' : 'f_2(f_2(' + n(a0) + '))';
        }
        return 'f_' + (k + 2) + '(' + n(t.count + 2) + ')';
      }
      return 'f_{' + V.lvText(V.succLv(t.lv)) + '}(' + n(t.count + 2) + ')';
    }

    return { b, read, near, psiLevel, fgh, limit, veblen: e };
  }

  return { forBase, veblen: V };
});
