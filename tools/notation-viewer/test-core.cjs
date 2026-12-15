// node tools/notation-viewer/test-core.cjs — smoke tests for src/core.js against the current library
const M = require('../../index.js');
const Letter = require('../../format-metanum.js');
const Notation = require('../../metanum-notation.js');
const SGH = require('../merge-candidates/sgh.tmp.js')(M);
const HR = require('../merge-candidates/hardy-read.tmp.js')(M);
const LP = require('../merge-candidates/letter-string-parse.tmp.js')(M);
const core = require('./src/core.js')(M, Letter, { SGH, HR, LP, Notation });
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('FAIL', msg); } };
const show = (l, x) => console.log(l.padEnd(32), x);
// hereditary / SGH exact region
const sgh = (v, b) => core.ordText(core.sghRead(v, b).ord);
ok(sgh(200, 100) === 'ω·2', 'ω·2 = 200 at b=100: ' + sgh(200, 100));
ok(sgh(1e10, 10) === 'ω^ω', '1e10 → ω^ω: ' + sgh(1e10, 10));
ok(sgh(1e10 + 5, 10) === 'ω^ω+5', '1e10+5 → ω^ω+5: ' + sgh(1e10 + 5, 10));
ok(sgh(27, 3) === 'ω^ω', '27 at b=3 → ω^ω: ' + sgh(27, 3));
ok(sgh(new M(3).tetr(3), 3).startsWith('ε'), '3↑↑3 → ε₀: ' + sgh(new M(3).tetr(3), 3));
{
  const F = core.F, P = (x) => core.parse(x, {});
  // the library itself now gets these right (the old viewer carried corrected versions)
  ok(F.format(P('F10').fact()) === F.format(P('10^^11')), 'fact(F10) = F11: ' + F.format(P('F10').fact()));
  ok(F.format(P('10^^1e54').log10()) === F.format(P('10^^1e54')), 'log10 keeps 10↑↑1e54');
  ok(P('1e100').fact().gt(P('1e101')), 'fact(1e100) > 1e101');
  ok(new M(10.01).slog(10).gt(0.99), 'slog(10.01) ≈ 1: ' + new M(10.01).slog(10));
  ok(F.format(P('F4.202F5')) === 'F4.202F5', 'letter parse F4.202F5: ' + F.format(P('F4.202F5')));
  ok(F.format(P('AaaAcAbAaE^6 222')) !== '0', 'letter parse AaaAcAbAaE^6 222');
  let threw = false; try { P('junk'); } catch (e) { threw = true; } ok(threw, 'junk is refused');
  ok(core.gameDisplay(P('10^^1e20')) === '10↑↑1.0000e20', 'game display 10↑↑1e20: ' + core.gameDisplay(P('10^^1e20')));
  ok(core.gameDisplay(P('12345')) === '12,345' && core.gameDisplay(P('12.345e9')) === '12.34 B' && core.gameDisplay(P('123.456e12')) === '123.45 T', 'game display commas and suffix precision');
  ok(core.gameDisplay(P('10^^5.5'), { style: 'letter' }) === 'F5.5000' && core.gameDisplay(P('10^^5.5'), { style: 'mantissa' }) === '3.1622F5', 'game display F styles: ' + core.gameDisplay(P('10^^5.5'), { style: 'mantissa' }));
  ok(core.gameDisplay(P('10{ω+1}10')) === '{10, 10.000, 1, 2}', 'game display ordinal level as BEAF: ' + core.gameDisplay(P('10{ω+1}10')));
  const e10 = core.sghEngine(10), SG = core.SGH;
  ok(e10.g(SG.parse('z_0')).value.eq(P('10^^^12')), 'engine ζ₀ = 10↑↑↑12 at b=10');
  ok(e10.g(SG.parse('e_1')).value.eq(P('10^^19')), 'engine ε₁ = 10↑↑19 at b=10');
  ok(e10.g(SG.parse('z_0')).value instanceof M, 'engine returns MetaNum+ values');
  // library rows in the notations panel
  const rows = core.notations(P('10^^5.5'));
  ok(rows.some((r) => r.name === 'MetaNum+ format()' && r.value === '3.162F5'), 'notations: MetaNum+ format()');
  ok(rows.some((r) => r.name === 'notation builder: PsiCubed2 letters' && /^F5\.5/.test(r.value)), 'notations: notation builder PsiCubed2: ' + JSON.stringify(rows.find((r) => /PsiCubed2/.test(r.name))));
  ok(rows.some((r) => r.name === 'formatHierarchy' && /f_/.test(r.value)), 'notations: formatHierarchy');
  ok(core.psiCubed(new M(10).arrow(100)(10)).best.startsWith('K2.046997'), 'PsiCubed canonical 10{100}10 = K2.047: ' + core.psiCubed(new M(10).arrow(100)(10)).best);
  ok(core.parse('AaAa1.000N10').gt(core.parse('1.000N10')), 'letter parse of a prefix stack');
}
ok(/^ε(₀|_0)/.test(sgh(new M(10).tetr(10), 10)), '10↑↑10 → ε₀: ' + sgh(new M(10).tetr(10), 10));
for (const [l, v, b] of [['1e100 b10', '1e100', 10], ['7e2000013 b10', '7e2000013', 10], ['ee100 b10', 'ee100', 10], ['10^^5', new M(10).tetr(5), 10],
  ['10^^20', new M(10).tetr(20), 10], ['10^^110', new M(10).tetr(110), 10], ['10^^^3', new M(10).arrow(3)(3), 10], ['10^^^11', new M(10).arrow(3)(11), 10],
  ['10^^^30', new M(10).arrow(3)(30), 10], ['10{5}11', new M(10).arrow(5)(11), 10], ['10{ω}10', new M(10).aperiote(10), 10], ['10{ω+1}10', new M(10).expande(10), 10],
  ['eps(10,10)', M.epsilonate(10, 10), 10], ['eps(10,1e14)', M.epsilonate(10, 1e14), 10], ['3^^9 b3', new M(3).tetr(9), 3], ['3^^^4 b3', new M(3).arrow(3)(4), 3]]) {
  const t0 = Date.now(); const r = core.sghRead(new M(v), b); show('SGH ' + l, core.ordText(r.ord) + '   [' + r.note + '] ' + (Date.now() - t0) + 'ms');
}
// Hardy reading
for (const v of ['1e100', 'ee100', new M(10).tetr(20), new M(10).aperiote(10), new M(10).expande(10), new M(10).iterate(10), M.epsilonate(10, 100)]) {
  const t0 = Date.now(); const h = core.hardyRead(new M(v));
  show('HH ' + core.fmt(new M(v)), h ? core.ordText(h.beta) + '  | chain ' + h.chain.length + ' steps ' + (Date.now() - t0) + 'ms' : 'null');
}
// PsiCubed
for (const [l, v] of [['googol', '1e100'], ['googolplex', 'ee100'], ['F5', new M(10).tetr(5)], ['G10', new M(10).arrow(3)(10)], ['J10', new M(10).arrow(10)(10)], ['10{100}10', new M(10).arrow(100)(10)],
  ['K3', core.PC.K(3)], ['10{ω+1}10', new M(10).expande(10)], ['L3', core.safe(() => core.PC.L(3))], ['M5', core.PC.M(5)], ['N3', core.PC.N(3)], ['10{ω^ω}10', new M(10).iterate(10)]]) {
  if (!v) { show('PC ' + l, 'eval failed'); continue; }
  const t0 = Date.now(); const p = core.psiCubed(new M(v));
  show('PC ' + l, (p.best || '—') + '  forms: ' + p.forms.map((f) => f.letter + (f.huge ? '(' + core.fmt(f.x) + ')' : core.roundNice(f.x, 5))).join(' ') + ' ' + (p.note || '') + ' ' + (Date.now() - t0) + 'ms');
}
// round trips J/K/M/N
for (const [L, x] of [['J', 5.5], ['J', 15.2], ['K', 2.5], ['K', 4], ['M', 3.3], ['N', 2.6]]) {
  const v = core.PC[L](x); const back = core.PCinv[L](v);
  ok(back !== null && Math.abs(back - x) < (L === 'M' ? 0.02 : 1e-6) * x + 1e-6, 'PC roundtrip ' + L + x + ' → ' + back);
}
// dominant / notations
for (const v of ['1e100', new M(10).tetr(7), new M(10).arrow(4)(7.5), new M(10).expande(12), M.BEAF(10, 30, 3, 3), new M(10).iterate(4)]) {
  const n = core.notations(new M(v));
  show('NOT ' + core.fmt(new M(v)), n.filter((r) => /Knuth|BEAF|Ordinal|Expanta|PsiCubed|Hyper/.test(r.name)).map((r) => r.name + ': ' + r.value).join(' | '));
}
// parser
for (const [src, mode] of [['10^^5', null], ['3^^^3', null], ['10{5}10', null], ['10{ω+1}10', null], ['10{w^2+w*3+4}10', null], ['{10,10,1,2}', null], ['2→3→4', null], ['hardy(1e11)', null], ['E100#2', null], ['Aa100', null], ['!Aa3', null], ['J10', 'psicubed'], ['3.162K2', 'psicubed'], ['rebase(1e10+5,10,3)', null], ['eps(100)', null], ['f(1e10)', null], ['2^53+1', null], ['(1e100)^(1e100)', null]]) {
  try { const v = core.parse(src, { letterMode: mode }); show('PARSE ' + src, core.fmt(v)); } catch (e) { fails++; show('PARSE ' + src, 'ERR ' + e.message); }
}
// reducers & decode
const g = M.GRAHAMS_NUMBER;
show('decode Graham', core.decode(g).formula);
show('reducers Graham', core.reducers(g).map((r) => r.name + '=' + r.value).join(' ; ').slice(0, 600));
// landmarks
const t0 = Date.now(); for (const L of core.LANDMARKS) { const v = L.make(); core.fmt(v); core.sghRead(v, 10); } show('landmark sweep', (Date.now() - t0) + 'ms');
console.log(fails ? fails + ' FAILURES' : 'all checks passed');
process.exitCode = fails ? 1 : 0;
