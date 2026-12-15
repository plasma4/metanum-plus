// node tools/merge-candidates/test-sgh-plus.cjs — sgh.tmp.js (the MetaNum+ front end) on MetaNum+ values
'use strict';
const MetaNum = require('../../index.js');
const SGH = require('./sgh.tmp.js')(MetaNum);
let pass = 0, fail = 0;
function check(label, ok, detail) { if (ok) pass++; else { fail++; console.log('FAIL | ' + label + (detail ? ' | ' + detail : '')); } }
const T = (x) => new MetaNum(10).tetr(x);
const A = (k, x) => new MetaNum(10).arrow(k)(x);

// forward: values come back as MetaNum+ and match the closed forms in SGH.md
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

console.log('GATE | PASS=' + pass + ' FAIL=' + fail + ' => exit code ' + (fail ? 1 : 0));
process.exitCode = fail ? 1 : 0;
