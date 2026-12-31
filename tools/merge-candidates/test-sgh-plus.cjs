// node tools/merge-candidates/test-sgh-plus.cjs — metanum-sgh.js (the MetaNum+ front end) on MetaNum+ values
'use strict';
const MetaNum = require('../../index.js');
const SGH = require('../../metanum-sgh.js');
let pass = 0, fail = 0;
function check(label, ok, detail) { if (ok) pass++; else { fail++; console.log('FAIL | ' + label + (detail ? ' | ' + detail : '')); } }
const T = (x) => new MetaNum(10).tetr(x);
const A = (k, x) => new MetaNum(10).arrow(k)(x);

// forward: values come back as MetaNum+ and match the closed forms in docs/sgh.md
for (const [o, b, want] of [['w', 10, new MetaNum(10)], ['w^w', 10, new MetaNum(1e10)], ['w^w', 3, new MetaNum(27)], ['e_0', 10, T(10)], ['e_1', 10, T(19)],
  ['e_w', 10, T(100)], ['z_0', 10, A(3, 12)], ['e_0', 3, new MetaNum(3).tetr(3)]]) {
  const r = SGH.g(o, b);
  check('g(' + o + ', ' + b + ') is MetaNum+', r.value instanceof MetaNum && typeof r.value.toCore === 'function');
  check('g(' + o + ', ' + b + ') = ' + want, r.value.eq(want), r.value.toString());
}
// several-argument landmarks are bracketed by MetaNum's operators
const G0 = SGH.g('G_0').value;
check('expande(10) ≤ g(Γ₀) < expande(11)', G0.gte(new MetaNum(10).expande(10)) && G0.lt(new MetaNum(10).expande(11)), G0.toString());
const ack = SGH.g('phi(1,0,0,0)').value;
check('megote(10) ≤ g(Ackermann) < megote(11)', ack.gte(new MetaNum(10).megote(10)) && ack.lt(new MetaNum(10).megote(11)), ack.toString());
const mk = SGH.g('phi(1@w*2)');
check('φ(1@ω·2) is a marker (lower bound)', mk.marker === true && mk.value instanceof MetaNum);

// inverse: reads MetaNum+ inputs (tier 0 and tier 1), and g(read(x)) ≤ x
check('read(10↑↑10) = ε_0', SGH.read(T(10)).text === 'ε_0', SGH.read(T(10)).text);
check('read(1e10 + 5) = ω^ω + 5', SGH.read(new MetaNum(1e10).add(5)).text === 'ω^ω + 5', SGH.read(new MetaNum(1e10).add(5)).text);
check('read(5) = 5', SGH.read(5).text === '5');
check('read(10↑↑↑12) = ζ_0', SGH.read(A(3, 12)).text === 'ζ_0', SGH.read(A(3, 12)).text);
check('read(expande(10.5)) is in the counts region', SGH.read(new MetaNum(10).expande(10.5)).kind === 'counts');
check('read(epsilonate(3)) names a layer level', SGH.read(MetaNum.epsilonate(10, 3)).kind === 'level');
for (const b of [10, 3, 2]) {
  for (const x of [new MetaNum(12345), new MetaNum('1e100'), T(7.5), T(1e6), A(3, 5.5), A(7, 9), new MetaNum(10).aperiote(12), new MetaNum(10).expande(4)]) {
    const r = SGH.read(x, b);
    if (!r.ord) continue;
    const back = SGH.g(r.ord, b).value;
    check('b=' + b + ' g(read(' + x + ')) ≤ x', back.lte(x), r.text + ' → ' + back);
  }
}
// trace (greedy steps below Γ₀) carries MetaNum+ values
const tr = [];
SGH.read(T(10).add(5), 10, { trace: tr });
check('trace filled with MetaNum+ values', tr.length >= 1 && tr.every((t) => t.g instanceof MetaNum), JSON.stringify(tr.map((t) => t.term)));

// ψ: known values, both ways, in Unicode and in ASCII
const V = SGH.engines.veblen, same = (a, c) => SGH.cmp(SGH.parse(a), SGH.parse(c)) === 0;
for (const [o, psi] of [['1', 'ψ(0)'], ['w', 'ψ(1)'], ['w^w', 'ψ(ω)'], ['e_0', 'ψ(Ω)'], ['e_0*w', 'ψ(Ω + 1)'], ['e_0^2', 'ψ(Ω + ψ(Ω))'], ['e_1', 'ψ(Ω·2)'], ['e_w', 'ψ(Ω·ω)'],
  ['e_(e_0)', 'ψ(Ω·ψ(Ω))'], ['z_0', 'ψ(Ω^2)'], ['e_(z_0+1)', 'ψ(Ω^2 + Ω)'], ['e_(z_0*2)', 'ψ(Ω^2 + Ω·ψ(Ω^2))'], ['z_1', 'ψ(Ω^2·2)'], ['phi(w,0)', 'ψ(Ω^ω)'], ['phi(e_0,0)', 'ψ(Ω^ψ(Ω))'],
  ['G_0', 'ψ(Ω^Ω)'], ['phi(G_0,1)', 'ψ(Ω^Ω + Ω^ψ(Ω^Ω))'], ['phi(G_0+1,G_0)', 'ψ(Ω^Ω + Ω^(ψ(Ω^Ω) + 1)·ψ(Ω^Ω))'], ['e_(G_0+1)', 'ψ(Ω^Ω + Ω)'], ['G_1', 'ψ(Ω^Ω·2)'], ['phi(1,1,0)', 'ψ(Ω^(Ω + 1))'],
  ['phi(2,0,0)', 'ψ(Ω^(Ω·2))'], ['phi(1,0,0,0)', 'ψ(Ω^(Ω^2))'], ['SVO', 'ψ(Ω^(Ω^ω))']]) {
  if (o !== '1') check('ψ of ' + o, SGH.psi(o) === psi, SGH.psi(o));
  check(psi + ' reads as ' + o, same(psi, o) && same(SGH.plain(psi), o));
  check(SGH.plain(psi) + ' is ASCII', /^[ -~]+$/.test(SGH.plain(psi)));
}
check('terms that are absorbed', same('psi(W+W^2)', 'z_0') && same('psi(W*psi(W^2))', 'z_0') && same('psi(W^psi(W^W))', 'G_0'));
for (const bad of ['psi(W^2', 'psi(W^W*W)', 'psi((W+1)^2)', 'psi()', 'W', 'psi(W^(W^))']) {
  let threw = false; try { SGH.g(bad); } catch (e) { threw = true; }
  check(bad + ' is refused', threw);
}
{ // random ordinals: ψ text and back, and ψ(A) < ψ(B) exactly when A < B
  let seed = 7; const R = (k) => (seed = (seed * 1103515245 + 12345) % 2147483648) % k;
  const make = (d) => {
    if (d <= 0) return ['1', '2', 'w'][R(3)];
    const x = () => make(d - 1 - R(2));
    return [() => 'w^(' + x() + ')', () => 'phi(' + x() + ',' + x() + ')', () => 'phi(' + x() + ',' + x() + ',' + x() + ')', () => x() + '+' + x(), () => 'G_(' + x() + ')',
      () => 'phi(' + x() + '@w,' + x() + '@1,' + x() + ')', () => 'e_(' + x() + ')'][R(7)]();
  };
  const list = Array.from({ length: 1500 }, () => SGH.parse(make(4)));
  let back = '', order = '';
  list.forEach((a, i) => {
    const psi = V.psiText(a, true, 1e9), q = list[(i * 7 + 3) % list.length];
    if (SGH.cmp(SGH.parse(psi), a) || SGH.cmp(SGH.parse(SGH.plain(V.text(a))), a)) back = back || V.text(a) + ' → ' + psi;
    if (Math.sign(V.cmpTerm(a[0], q[0])) !== Math.sign(V.cmpPsi(V.psiArgument(a[0]), V.psiArgument(q[0])))) order = order || V.text(a) + ' | ' + V.text(q);
  });
  check('ψ and back, 1500 ordinals', !back, back); check('ψ keeps the order', !order, order);
}
// past the large Veblen ordinal: markers that rise with the ordinal and are named back
{
  let last = SGH.g('SVO').value;
  for (const s of ['psi(W^W^W)', 'psi(W^W^(W+4)*3)', 'psi(W^W^W^w)', 'psi(W^W^W^W^w)', 'psi((W^)^312 w)', 'psi((W^)^312 (W*3+2)) + 4', 'psi((W^)^9999 w)']) {
    const r = SGH.g(s);
    check(s + ' is a marker', r.marker === true && r.value.isFinite()); check(s + ' rises', r.value.gt(last)); last = r.value;
  }
  check('ψ(Ω^Ω^Ω^ω) is 10{ω^ω^ω}10', SGH.g('psi(W^W^W^w)').value.eq(MetaNum('1ε3')) && SGH.read(MetaNum('1ε3')).psi === 'ψ(Ω^(Ω^(Ω^ω)))');
}
// near(): one ψ, never down, short
{
  const scale = MetaNum.createBandScorer(), size = (text) => { // ψ(…) as [ψ's, Ω^'s, the rest with Ω and ω as 10]
    let s = text.replace(/ \+ …|…/g, ''), psis = 0, powers = 0, m;
    while ((m = /^ψ\((.*)\)$/.exec(s))) { s = m[1]; psis++; }
    if (!/Ω/.test(s)) return [0, psis, Number(s)];
    if ((m = /^\(Ω\^\)\^(\d+) (.*)$/.exec(s))) { powers = Number(m[1]); s = m[2]; }
    while ((m = /^Ω\^\((.*)\)$/.exec(s)) || (m = /^Ω\^([^ ·()]+)$/.exec(s))) { s = m[1]; powers++; if (!/^Ω\^/.test(s) || /[ ·]/.test(s.replace(/\(.*\)/, ''))) break; }
    if (powers === 0) { powers = 1; s = s === 'Ω' ? '1' : s; }
    let n = s.replace(/^\((.*)\)$/, '$1').split(' + ').filter(Boolean).reduce((sum, part) => sum + (/[Ωω]/.test(part) ? Math.pow(10, Number((/\^(\d+)/.exec(part) || [0, 1])[1])) * Number((/·(\d+)/.exec(part) || [0, 1])[1]) : Number(part)), 0);
    while (powers > 1 && n < 10) { n = Math.pow(10, n); powers--; }
    return [powers, 0, n];
  };
  let last = [0, 0, 0], down = '', longest = '';
  for (let i = 0; i <= 2200; i++) {
    const text = SGH.near(scale.fromScore(i / 20)), now = size(text), k = now.findIndex((x, j) => x !== last[j]);
    if (now.some(Number.isNaN) || (k >= 0 && now[k] < last[k])) down = down || i / 20 + ': ' + text;
    if (text.length > longest.length) longest = text;
    last = now;
  }
  check('near() never goes down', !down, down); check('near() is short', longest.length <= 64, longest);
  for (const [x, want] of [[1, 'ψ(0)'], [10, 'ψ(1)'], [1e10, 'ψ(ψ(1))'], [T(10), 'ψ(Ω)'], [A(3, 10), 'ψ(Ω^2)'], [MetaNum.parseNotation('10{{1}}10'), 'ψ(Ω^Ω)'], [MetaNum('1ε2'), 'ψ(Ω^(Ω^ω))']])
    check('near ' + want, SGH.near(x) === want, SGH.near(x));
  check('near() below 1 and of no number', SGH.near(0.5) === null && SGH.near(MetaNum.NaN) === null && SGH.near(MetaNum.POSITIVE_INFINITY) === null);
}

console.log('GATE | PASS=' + pass + ' FAIL=' + fail + ' => exit code ' + (fail ? 1 : 0));
process.exitCode = fail ? 1 : 0;
