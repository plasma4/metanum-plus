// node test_hardy.js — metanum-hardy.js: readHardy(), and the notations "hh", "fgh", "prss" and "sgh"
'use strict';
const MetaNum = require('./index.js');
const HR = require('./metanum-hardy.js');
let pass = 0, fail = 0;
function check(label, ok, detail) { if (ok) pass++; else { fail++; console.log('FAIL | ' + label + (detail ? ' | ' + detail : '')); } }
const H = (o, b, maxTerms = 64) => HR.text(HR.hereditary(o, b, maxTerms));

// hereditary base b, exact region: agrees with MetaNum.hereditaryOrdinal (after the superscript style)
const sup = (s) => s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (d) => '^' + [...d].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''));
for (const [n, b] of [[0, 10], [7, 10], [10, 10], [345, 10], [1e10 + 5, 10], [123456789, 10], [27, 3], [100, 3], [2 ** 40 + 3, 2], [9e15, 10]]) {
  const ours = H(n, b), lib = n === 0 ? '0' : sup(MetaNum.hereditaryOrdinal(n, b));
  check('hereditary(' + n + ', ' + b + ') = hereditaryOrdinal', ours === lib.replace(/\(([^()+×]+)\)/g, '$1') || ours === lib, ours + ' vs ' + lib);
}
check('1e10 + 5 → ω^ω+5', H(1e10 + 5, 10) === 'ω^ω+5', H(1e10 + 5, 10));
check('27 at b=3 → ω^ω', H(27, 3) === 'ω^ω');
check('3↑↑3 at b=3 → ω^ω^ω', H(new MetaNum(3).tetr(3), 3) === 'ω^ω^ω', H(new MetaNum(3).tetr(3), 3));
// past 2^53: leading digits only, marked with +…
{
  const o = HR.hereditary(new MetaNum('7e2000013'), 10);
  check('7e2000013: leading term ω^(ω^6·2+ω+3)·7, truncated', o.trunc === true && HR.text(o).startsWith('ω^(ω^6·2+ω+3)·7'), HR.text(o));
  // MetaNum.hereditaryOrdinal works on a double and prints digits past its precision; this reading stops
  // at the digits log10 can resolve (about 16 − log10(exponent) of them)
  check('7e2000013: only resolvable digits', o.terms.length <= 10, String(o.terms.length));
}
check('a tall tower collapses to ω↑↑h', /ω↑↑/.test(H(new MetaNum(10).tetr(9), 10)), H(new MetaNum(10).tetr(9), 10));

// hardyRead inverts MetaNum.hardy: exact on values hardy() produced
for (const y of [10, 99, 1234, 99999, 1e10, 1e11, 123456789012]) {
  const v = MetaNum.hardy(y), r = HR.readHardy(v);
  check('readHardy(hardy(' + y + ')) is exact', r && r.exact && r.at.eq(v), r && r.text);
  check('readHardy(hardy(' + y + ')) = hereditary(' + y + '), 6 terms', r && r.text === H(y, 10, 6), r && r.text + ' vs ' + H(y, 10, 6));
}
check('hardy(1234) reads ω^3+ω^2·2+ω·3+4', HR.readHardy(MetaNum.hardy(1234)).text === 'ω^3+ω^2·2+ω·3+4');
check('chain for hardy(1234)', MetaNum.format(MetaNum.hardy(1234), { notation: 'fgh' }) === 'f_{3}∘f_{2}^2∘f_{1}^3(14)');
check('below 10 there is no reading', HR.readHardy(new MetaNum(9)) === null);
// 10{ω}275: f_ω(n) with n = f_1^4(17) = 272
check('10{ω}275 reads ω^ω+ω·4+7', HR.readHardy(new MetaNum(10).aperiote(275)).text.startsWith('ω^ω+ω·4+7'), HR.readHardy(new MetaNum(10).aperiote(275)).text);
// order: a larger value never reads a smaller y
{
  const vals = ['1e20', '1e100', 'ee100', new MetaNum(10).tetr(5), new MetaNum(10).tetr(20), new MetaNum(10).arrow(3)(5), new MetaNum(10).aperiote(10),
    new MetaNum(10).expande(10), new MetaNum(10).iterate(3)].map((v) => new MetaNum(v));
  let prev = null, ok = true, at = '';
  for (const v of vals) { const r = HR.readHardy(v); if (!r) { ok = false; at = String(v); break; } if (prev && r.y.lt(prev)) { ok = false; at = String(v); } prev = r.y; }
  check('y is non-decreasing along a ladder', ok, at);
}

// The formatter: each form of the same reading. The constant is one number, 5 + 0.0212, and part of the argument in a chain
const show = (v, options) => MetaNum.format(MetaNum.parseNotation(String(v)), options);
const HH = { notation: 'hh' }, FGH = { notation: 'fgh' };
for (const [v, options, want] of [
  ['F5', HH, 'H_{ω^2×4+ω+5.021}(10)'], ['F5', { ...HH, hierarchyFraction: false }, 'H_{ω^2×4+ω+5}(10)'],
  ['F5', { ...HH, hierarchyForm: 'functions' }, 'H_{ω^2×4}(H_{ω}(15.021))'], ['F5', { ...HH, hierarchyForm: 'one' }, 'H_{ω^2×4}(30.042)'],
  ['F5', FGH, 'f_{2}^4∘f_{1}(15.021)'], ['F5', { ...FGH, hierarchyFraction: false }, 'f_{2}^4∘f_{1}(15)'], ['F5', { ...FGH, hierarchyForm: 'one' }, 'f_{2}^4(30.042)'],
  ['F5', { ...HH, precision: 1 }, 'H_{ω^2×4+ω+5}(10)'], [20, HH, 'H_{ω}(10)'], [20, FGH, 'f_{1}(10)'],
  [10, HH, 'H_{0}(10)'], [10, FGH, '10'], [10.5, HH, 'H_{0.500}(10)'], [12.219, FGH, '12.219'], [5.5, HH, '5.500'], [19.99999, HH, 'H_{9.999}(10)'],
  ['-F5', FGH, '-f_{2}^4∘f_{1}(15.021)'], ['1/F500', FGH, '1/' + show('F500', FGH)], ['1e-20', HH, '1.000e-20'], [Infinity, HH, 'Infinity'], ['F5', { ...HH, reciprocal: 'power' }, 'H_{ω^2×4+ω+5.021}(10)'],
]) check(v + ' ' + JSON.stringify(options), show(v, options) === want, show(v, options) + ' not ' + want);
check('no fraction behind digits that are left out', !/\.\d+\+…|…\+/.test(show('Ab9', HH)), show('Ab9', HH));
const bands = MetaNum.createBandScorer();
for (const options of [HH, FGH, { ...HH, hierarchyForm: 'functions' }, { ...HH, hierarchyForm: 'one' }, { ...FGH, hierarchyForm: 'one' }, { ...HH, hierarchyFraction: false }]) {
  const f = MetaNum.createFormatter(options);
  let last = 0;
  for (let score = 0.5; score < bands.maxScore; score += 3.07) {
    const v = bands.fromScore(score), text = f.format(v), back = bands.score(f.parse(text));
    // (hardy() has a flat piece around 10{ω}10, at score 40: f_{ω}(11.999) up to f_{ω}(12), which is 10{11}12)
    check(JSON.stringify(options) + ' at ' + score.toFixed(2) + ' reads back', Math.abs(back - score) < (options.hierarchyFraction === false || Math.abs(score - 40) < 0.7 ? 0.7 : 0.05), text + ' -> ' + back);
    check('and does not go down', back >= last - 1e-3, text); last = back;
  }
}
for (const [text, want] of [['H_{ω+2}(10)', 24], ['f_1(12)', NaN], ['f_{1}(12)', 24], ['H_{ω}(12)', 24], ['f_{1}(f_{1}(12))', 48], ['f_{1}^2(12)', 48], ['f_{1}∘f_{1}(12)', 48], ['-H_{3}(10)', -13], ['1/H_{ω}(10)', 0.05],
  ['H_{ω}(5)', NaN], ['H_{}(10)', NaN], ['H_{x}(10)', NaN], ['H_{ω^}(10)', NaN], ['f_{1}', NaN], ['f_{1}(', NaN], ['H_{ω', NaN], ['f_{ω×}(10)', NaN]]) {
  const got = MetaNum.parseNotation(text).toNumber();
  check('reads ' + text, Number.isNaN(want) ? Number.isNaN(got) : Math.abs(got - want) < 1e-9, String(got));
}

// One reading for all: f_α is H_{ω^α}, so FGH and HH name the same ordinal, and both stand for the same number
{
  const fgh = MetaNum.createFormatter(FGH), hh = MetaNum.createFormatter(HH);
  let last = 0, towers = 0;
  for (let score = 90.02; score <= 110; score += 0.0713) {
    const x = bands.fromScore(score), f = fgh.format(x), h = hh.format(x), m = /^f_\{ω↑↑([\d,.e]+)\}\(10\)$/.exec(f), n = /^H_\{ω↑↑([\d,.e]+)\}\(10\)$/.exec(h);
    check('both or neither are towers at ' + score, !m === !n, f + ' ' + h);
    check('FGH and HH agree at ' + score.toFixed(3), Math.abs(bands.score(fgh.parse(f)) - bands.score(hh.parse(h))) < 0.02, f + ' ' + h);
    if (!m) continue;
    const a = Number(m[1].replace(/,/g, '')), b = Number(n[1].replace(/,/g, ''));
    towers++;
    check('H has one ω more', a >= 1e9 || Math.abs(b - a - 1) < 1.1e-3 * Math.max(1, a / 1e4), f + ' ' + h);
    check('the height does not go down', a >= last && a >= 4, f); last = a;
  }
  check('towers were seen', towers > 200, String(towers));
}
for (const [v, options, want] of [
  ['1ε10', FGH, 'f_{ω↑↑10}(10)'], ['1ε10', HH, 'H_{ω↑↑11}(10)'], ['2ε12345', { ...FGH, ordinals: { decimals: 0 } }, 'f_{ω↑↑12,345}(10)'], ['1ε10', { ...FGH, ordinals: { tower: 11 } }, /^f_\{ω\^\(/],
  ['F5', { ...FGH, ordinals: { powers: false } }, 'f_{2}∘f_{2}∘f_{2}∘f_{2}∘f_{1}(15.021)'], ['F5', { ...FGH, ordinals: { powers: 5 } }, 'f_{2}∘f_{2}∘f_{2}∘f_{2}∘f_{1}(15.021)'], ['F5', { ...HH, ordinals: { decimals: 1 } }, 'H_{ω^2×4+ω+5}(10)'],
  ['K4.5', { ...HH, ordinals: { terms: 2 } }, /\+…\}/], ['K4.5', { ...HH, ordinals: { terms: 2, more: false } }, /^[^…]*$/], ['K4.5', { ...FGH, ordinals: { terms: 2, more: false } }, /\(10\)$/], ['K4.5', { ...HH, ordinals: { terms: 2, more: 'etc' } }, /\+etc\}/],
]) { const got = show(v, options); check(v + ' ' + JSON.stringify(options), want.test ? want.test(got) : got === want, got + ' not ' + want); }
check('the same ordinal is not named twice', !/(f_\{[^}]*…\})(?:\^\d+)?∘\1/.test(MetaNum.format(bands.fromScore(91.6), FGH) + MetaNum.format(bands.fromScore(90.49), FGH)));
for (const bad of [{ notation: 'fgh', ordinals: { depth: 3 } }, { notation: 'hh', ordinals: { terms: 0 } }, { notation: 'hh', ordinals: { more: '3' } }, { notation: 'sgh', hierarchyForm: 'functions' }]) {
  let threw = false; try { MetaNum.createFormatter(bad); } catch (e) { threw = true; } check(JSON.stringify(bad) + ' is an error', threw);
}

// "prss"
{
  const PRSS = { notation: 'prss' }, ZEROS = { notation: 'prss', hierarchyForm: 'ordinal' }, read = (t) => MetaNum.parseNotation(t);
  // By the definition, without any ordinal: a last 0 is taken off and n grows by 1; otherwise the part from the last
  // smaller entry on is written n times, without the last entry
  const run = (row, n) => {
    row = row.slice();
    while (row.length) {
      const last = row.pop();
      if (last === 0) { n++; continue; }
      let root = row.length - 1;
      while (row[root] >= last) root--;
      const part = row.slice(root);
      for (let i = 1; i < n; i++) row.push(...part);
    }
    return n;
  };
  for (const [row, n] of [[[], 10], [[0], 10], [[0, 0, 0], 11], [[0, 1], 10], [[0, 1, 0, 0], 10], [[0, 1, 0, 1], 10], [[0, 1, 0, 1, 0, 1, 0], 12], [[0, 1, 1], 10], [[0, 1, 1, 0, 1], 10]]) {
    const text = '(' + row + ')[' + n + ']', want = run(row, n);
    check(text + ' is ' + want, read(text).eq(want), read(text).toString());
  }
  for (const [v, options, want] of [
    ['F5', PRSS, '(0,1,1,0,1,1,0,1,1,0,1,1,0,1)[15.021]'], ['F5', { ...PRSS, hierarchyFraction: false }, '(0,1,1,0,1,1,0,1,1,0,1,1,0,1)[15]'], ['F5', ZEROS, '(0,1,1,0,1,1,0,1,1,0,1,1,0,1,0,0,0,0,0)[10]'],
    ['F5', { ...PRSS, ordinals: { length: 6 } }, '(0,1,1,0,1,1,…)[10]'], ['F5', { ...PRSS, ascii: true, ordinals: { length: 6 } }, '(0,1,1,0,1,1,...)[10]'], ['F5', { ...PRSS, ordinals: { length: 6, more: false } }, '(0,1,1,0,1,1)[10]'],
    ['1ε10', PRSS, '(0,1,2,…,10)[10]'], ['2ε12345', { ...PRSS, ordinals: { decimals: 0 } }, '(0,1,2,…,12345)[10]'], [5, PRSS, '5'], ['1/F5', PRSS, /^1\/\(0,1,1.*\)\[15\.021\]$/], ['-F5', PRSS, /^-\(0,1,1/],
  ]) { const got = show(v, options); check(v + ' ' + JSON.stringify(options), want.test ? want.test(got) : got === want, got + ' not ' + want); }
  for (const t of ['(0,2)[10]', '(1)[10]', '(0,1)', '(0,1', '(0,1)[9]', '(0,,1)[10]', '(0,1)[x]', '(0,0,1)[10]', '(0,1,1,2)[10]']) check(t + ' is no number', read(t).isNaN(), read(t).toString());
  for (const [a, b] of [['(0)(1)(2)[10]', '(0,1,2)[10]'], ['(0,1,2,…,6)[10]', 'H_{ω↑↑7}(10)'], ['(0,1,2)[10]', 'H_{ω^ω}(10)'], ['(0,1,2,1)[12.5]', 'H_{ω^(ω+1)+2.5}(10)'], ['(0,1)[(0,1)[10]]', '40']]) check(a + ' = ' + b, read(a).eq(read(b)));
  // the same ordinal as "hh", and never down
  const all = MetaNum.createFormatter({ ...PRSS, ordinals: { length: 3000 } }), f = MetaNum.createFormatter(PRSS), g = MetaNum.createFormatter({ ...PRSS, ascii: true }), hh = MetaNum.createFormatter(HH);
  for (let score = 1.05, last = -1; score < 110; score += 0.37) {
    const x = bands.fromScore(score), text = f.format(x), at = bands.score(f.parse(text));
    check(text + ' at ' + score.toFixed(2) + ' not below the one before', at >= last - 1e-6, at + ' < ' + last);
    check('ascii at ' + score.toFixed(2), f.parse(g.format(x)).eq(f.parse(text)), g.format(x));
    check('as "hh" at ' + score.toFixed(2), Math.abs(bands.score(all.parse(all.format(x))) - bands.score(hh.parse(hh.format(x)))) < 1e-6, hh.format(x));
    last = at;
  }
  for (const bad of [{ hierarchyForm: 'one' }, { ordinals: { powers: 3 } }, { ordinals: { length: 0 } }]) { let threw = false; try { MetaNum.createFormatter({ ...PRSS, ...bad }); } catch (e) { threw = true; } check(JSON.stringify(bad) + ' is an error', threw); }
}

// "sgh"
const SGH = { notation: 'sgh' }, ONE = { notation: 'sgh', hierarchyForm: 'one' }, PSI = { notation: 'sgh', hierarchyForm: 'psi' };
for (const [v, options, want] of [
  ['F10', SGH, 'g_{ε_0}(10)'], ['F10', PSI, 'g_{ψ(Ω)}(10)'], ['1e6', SGH, 'g_{ω^6}(10)'], ['10{{1}}10.5', { ...SGH, ordinals: { more: false } }, 'g_{Γ_0}(10)'], [0.5, SGH, '0.500'], ['-F10', SGH, '-g_{ε_0}(10)'], ['1/F100', { ...ONE, reciprocal: 'power' }, /⁻¹$/],
  ['1e3', ONE, 'g_{ψ(3)}(10)'], ['F6.5', ONE, 'g_{ψ^6(3.162)}(10)'], ['F6.5', { ...ONE, ordinals: { powers: false, decimals: 1 } }, 'g_{ψ(ψ(ψ(ψ(ψ(ψ(3.1))))))}(10)'], ['F6.5', { ...ONE, precision: 5 }, 'g_{ψ^6(3.16227)}(10)'],
  ['316228', { ...SGH, ordinals: { terms: 2 } }, 'g_{ω^5×3 + ω^4 + …}(10)'], ['316228', { ...SGH, ordinals: { terms: 2, more: false } }, 'g_{ω^5×3 + ω^4}(10)'], ['F10', { ...PSI, ascii: true }, 'g_{psi(W)}(10)'],
]) { const got = show(v, options); check(v + ' ' + JSON.stringify(options), want.test ? want.test(got) : got === want, got + ' not ' + want); }
for (const options of [SGH, PSI, ONE, { ...ONE, ascii: true }, { ...ONE, ordinals: { powers: false } }]) {
  const f = MetaNum.createFormatter(options);
  for (let score = 0.5; score < 110; score += 1.37) {
    if (options === SGH && score > 90) break; // φ(1@(1,0)) and up can be written, not read
    const text = f.format(bands.fromScore(score)), back = bands.score(f.parse(text));
    check(JSON.stringify(options) + ' at ' + score.toFixed(2) + ' reads back', Math.abs(back - score) < (score > 40 && score < 61 ? 0.9 : options.hierarchyForm === 'one' && score > 20 && score < 30 ? 0.3 : 0.05), text.slice(0, 200) + ' -> ' + back);
  }
}

// Review of 2027-01-02
{
  const read = (t) => MetaNum.parseNotation(t), again = (options, x) => { const f = MetaNum.createFormatter(options); return f.parse(f.format(x)); };
  // a function of a number that is no continuation of the ordinal: f_1(f_2(12)) was f_2 of something, 402653184
  for (const [t, want] of [['f_{1}(f_{2}(12))', 98304], ['(0,1)[(0,1,1)[12]]', 98304], ['(0)[50]', 51], ['H_{1}(50)', 51], ['H_{5}(18)', 23], ['f_{2}(f_{1}(12))', 402653184],
    ['f_{1}^9(f_{1}^5(12))', 196608], ['f_{1}^14(12)', 196608], ['H_{ω·12}(10)', 40960], ['H_{ω}(H_{ω^2}(12))', 98304]]) check(t, read(t).eq(want), read(t).toString());
  check('f_{1}(f_{3}(12)) is twice f_{3}(12)', read('f_{1}(f_{3}(12))').gte(read('f_{3}(12)')) && read('f_{1}(f_{ω}(12))').gte(read('f_{ω}(12)')), '');
  // a sequence that was cut comes after the whole ones before it
  for (const options of [{ ordinals: { length: 2 } }, { ordinals: { length: 6 } }, {}, { hierarchyForm: 'ordinal' }]) {
    const f = MetaNum.createFormatter({ notation: 'prss', ...options });
    let last = MetaNum(0), fell = '';
    for (let n = 1; n < 1300; n += 3) { const t = f.format(MetaNum.hardy(n)), back = f.parse(t); if (!back.gte(last.mul(1 - 1e-9))) fell = fell || n + ' ' + t; last = back; }
    check('prss ' + JSON.stringify(options) + ' never reads lower', fell === '', fell);
  }
  check('(0,1,…)[10] is at least (0,1)[20]', again({ notation: 'prss', ordinals: { length: 2 } }, MetaNum(40)).eq(40));
  for (const notation of ['hh', 'fgh', 'prss']) check(notation + ' without a mantissa reads back', !again({ notation, mantissa: false }, '1ε1000000000').isNaN());
  // SGH: the depth limit lost what was inside, and the result depended on what had been read before
  let last = 0, fell = '';
  for (const h of [30.5, 43, 44, 44.5, 35.5, 44.5, 60.5, 120.5]) { const back = again({ notation: 'sgh' }, MetaNum.TEN.tetr(h)).slog().toNumber(); if (Math.abs(back - h) > 0.01 * h) fell = fell || h + ' -> ' + back; }
  check('sgh reads 10^^h back', fell === '', fell);
  const far = MetaNum.sgh.g('phi(9007199254740991,0)').value; // memory ran out: 2^53 + 1 is 2^53
  check('sgh at level 2^53 - 1', MetaNum.sgh.g(MetaNum.sgh.read(far).ord).value.eq(far));
  check('sgh with a large base', MetaNum.sgh.read(10, 10000).text === '10' && MetaNum.sgh.read(10000, 10000).text === 'ω');
  const texts = () => [10, 'F5', '10{{2}}5', '10{ω^3}10', '2ε5'].map((v) => MetaNum.format(v, { notation: 'sgh' })).join();
  const usual = texts(), mode = MetaNum.serializeMode;
  let strings = '';
  MetaNum.serializeMode = 1;
  try { strings = texts(); } catch (e) { strings = e.message; } finally { MetaNum.serializeMode = mode; }
  check('sgh with serializeMode 1', strings === usual, strings);
}

// Review of 2027-01-02, second round: f_{ω+1} is 10{ω+1} and not 10{ω}, and ten of them are no f_{ω+2}
{
  const read = (t) => MetaNum.parseNotation(t), same = (a, b) => check(a + ' is ' + b, Math.abs(read(a).cmp(read(b))) === 0, read(a).format() + ' and ' + read(b).format());
  same('f_{ω+1}(f_{ω+1}^10(10))', 'f_{ω+1}^11(10)');
  same('f_{ω+1}^2(f_{ω+2}(10))', 'f_{ω+1}(f_{ω+1}(f_{ω+2}(10)))');
  check('f_{ω+1}(f_{ω+2}(10))', read('f_{ω+1}(f_{ω+2}(10))').gt(read('f_{ω+2}(10)')));
  check('f_{ω+1}^500(10) below f_{ω+2}(500)', read('f_{ω+1}^500(10)').lt(read('10{{2}}503')) && read('f_{ω+1}^500(10)').gt(read('10{{2}}499')), read('f_{ω+1}^500(10)').format());
  for (const t of ['H_{ω↑↑,}(10)', 'g_{ψ^0(1)}(10)']) check(t + ' is no number', read(t).isNaN());
  check('sgh.read with a trace at a large base', MetaNum.sgh.forBase(1e6).read(500, { trace: [] }).text === '500');
  // formatHierarchy(), from ω^2 on
  for (const hierarchy of ['fgh', 'hh']) for (const style of ['unicode', 'ascii', 'latex']) for (const t of ['10{ω^2+1}10', '10{ω^3}10', '10{ω^3+1}10', '10{ω^ω}10', '1ε4', '1ε99']) {
    const v = MetaNum(t), text = MetaNum.formatHierarchy(v, { hierarchy, style });
    const back = MetaNum.parseHierarchy(text), at = MetaNum.createBandScorer();
    check(text + ' reads back', Math.abs(at.score(back) - at.score(v)) < 0.05, back.format() + ' for ' + v.format()); // (the same number may be stored in two forms)
  }
}

// Third round: the sum is outside the tower, and a level is applied until a higher one has taken it in
{
  const P = MetaNum.parseHierarchy, text = (t) => P(t).format(), began = Date.now();
  check('f_{ω^ω+1}(10) is below f_{ω^(ω+1)}(10)', P('f_{ω^ω+1}(10)').gt(P('f_{ω^ω}(10)')) && P('f_{ω^ω+1}(10)').lt(P('f_{ω^ω·2}(10)')) && P('f_{ω^ω·2}(10)').lt(P('f_{ω^(ω+1)}(10)')), text('f_{ω^ω+1}(10)'));
  check('f_{ω^(ω)·2}(10)', P('f_{ω^(ω)·2}(10)').eq(P('f_{ω^ω·2}(10)')), text('f_{ω^(ω)·2}(10)'));
  for (const t of ['H_{ω^ω+1}(10)', 'H_{ω^(ω)+ω}(10)', 'H_{ω^ω·2}(10)']) check(t, P(t).gt(P('H_{ω^ω}(10)')) && P(t).lt(P('H_{ω^(ω+1)}(10)')), text(t));
  check('f_{ω+1}^(10^12)(f_{ω+3}(10)) ends', MetaNum.parseNotation('f_{ω+1}^1000000000000(f_{ω+3}(10))').lt(MetaNum.parseNotation('f_{ω+3}(11)')));
  check('sgh at a base of 2^53 - 1', MetaNum.sgh.forBase(9007199254740991).read(0).text === '0');
  check('both end at once', Date.now() - began < 5000, Date.now() - began + ' ms');
}

// The other half of it
{
  const P = MetaNum.parseNotation, H = MetaNum.parseHierarchy, G = MetaNum.formatHierarchy, B = MetaNum.createBandScorer();
  const near = (a, b) => check(a + ' is ' + b, Math.abs(B.score(P(a)) - B.score(P(b))) < 1e-4, P(a).format() + ' and ' + P(b).format());
  for (const e of ['2', '5', 'ω', 'ω+1', 'ω^ω', 'ω^ω+1', 'ω^(ω·2)']) for (const x of ['10', '9999999999', '1e10', '10^^^5', '10{{1}}10', '1ε2']) {
    near('f_{' + e + '}^10(' + x + ')', 'f_{' + e + '}(f_{' + e + '}^9(' + x + '))');
    near('f_{' + e + '}^51(' + x + ')', 'f_{' + e + '}(f_{' + e + '}^50(' + x + '))');
    check('f_{' + e + '}^n(' + x + ') rises with n', [1, 9, 10, 50, 51, 1000].every((n, i, all) => i === 0 || P('f_{' + e + '}^' + n + '(' + x + ')').gte(P('f_{' + e + '}^' + all[i - 1] + '(' + x + ')'))));
  }
  check('f_{ω}^10(x) rises with x', P('f_{ω}^10(10000000000)').gte(P('f_{ω}^10(9999999999)')));
  for (const e of ['ω^ω', 'ω^(ω+1)', 'ω^(ω^ω)']) {
    check('f_{' + e + '}(n) rises with n', [3, 9, 10, 11, 1000].every((n, i, all) => i === 0 || H('f_{' + e + '}(' + n + ')').gte(H('f_{' + e + '}(' + all[i - 1] + ')'))));
    check('H_{' + e + '+1}(n)', [3, 9, 10, 20].every((n) => H('H_{' + e + '+1}(' + n + ')').eq(H('H_{' + e + '}(' + (n + 1) + ')'))));
  }
  check('f_{ω^(ω+1)}(11)', H('f_{ω^(ω+1)}(11)').gt(H('f_{ω^ω}(11)')));
  check('H of small ordinals', H('H_{ω+1}(10)').eq(22) && H('H_{ω·3}(5)').eq(40) && H('H_{2}(10)').eq(12) && H('H_{ω^2+ω}(10)').eq(H('H_{ω^2}(20)')));
  for (const t of ['H_{\\omega^{\\omega}+1}(10)', 'H_{ω^ω + 1}(10)', 'H_{w^w+1}(10)']) check(t, H(t).eq(H('H_{ω^ω+1}(10)')));
  check('H with a LaTeX product', H('H_{\\omega^{\\omega}\\cdot 2}(10)').eq(H('H_{ω^ω·2}(10)')));
  const few = MetaNum.TEN.expande(3);
  check('formatHierarchy of 10{ω+1}3', G(few) === 'f_{ω+1}(3)' && H(G(few)).eq(few), G(few));
  check('formatHierarchy of f_{ω^(ω+1)}(10)', G(H('f_{ω^(ω+1)}(10)')) === 'f_{ω^(ω+1)}(10)', G(H('f_{ω^(ω+1)}(10)')));
  check('10^1000 as a Hardy function', G('1e1000', { hierarchy: 'hh' }) === 'H_{ω²}(1000)' && H('H_{ω²}(1000)').eq('1e1000'), G('1e1000', { hierarchy: 'hh' }));
  for (const hierarchy of ['fgh', 'hh']) for (let s = 52; s < 109; s += 0.43) {
    const text = G(B.fromScore(s), { hierarchy }), back = B.score(H(text));
    check(text + ' stands near ' + s.toFixed(2), Math.abs(back - s) < 1.2, String(back));
  }
  const trace = [];
  check('sgh.read with a trace has a psi', MetaNum.sgh.read('F10', undefined, { trace }).psi === MetaNum.sgh.read('F10').psi && trace.length > 0);
}

// Fourth round
{
  const P = MetaNum.parseNotation, H = MetaNum.parseHierarchy, rises = (name, values) => check(name + ' rises', values.every((v, i) => !v.isNaN() && (i === 0 || v.gte(values[i - 1]))), values.map((v) => v.format()).join(' '));
  check('a high power is no list of its zeros', H('H_{ω^1000000000·4}(10)').gt(H('H_{ω^1000000000}(10)'))); // ran out of memory
  for (const e of [3, 9, 15, 21, 40]) rises('H_{ω^' + e + '·n}(10)', [1, 3, 4, 50, 53, 54, 1000].map((n) => H('H_{ω^' + e + '·' + n + '}(10)')));
  check('54 times is once more than 53', H('H_{ω^21·54}(10)').eq(MetaNum.TEN.arrow(20)(H('H_{ω^21·53}(10)'))));
  for (const e of ['ω', 'ω+1', 'ω+2', 'ω·2', 'ω·2+3', 'ω^2', 'ω^2+1', 'ω^2·3+ω', 'ω^ω', 'ω^(ω+1)']) rises('f_{' + e + '}(x)', [2, 2.1, 2.9, 3, 3.01, 3.5, 4, 9, 9.5, 10].map((x) => H('f_{' + e + '}(' + x + ')')));
  rises('H_{ω^(ω+1)+ω^2}(n)', [13, 14, 15, 16].map((n) => H('H_{ω^(ω+1)+ω^2}(' + n + ')')));
  check('H_{ω^(ω+1)+ω^2}(15)', H('H_{ω^(ω+1)+ω^2}(15)').eq(H('H_{ω^(ω+1)}(1e15)')));
  check('f_{ω^ω}(2) is f_{ω^2}(2)', H('f_{ω^ω}(2)').eq(H('f_{ω^2}(2)')) && H('f_{ω^ω}(2)').eq(P('10{ω^2}2')));
  check('ω^0 and ω^1', ['H_{ω}(10)', 'H_{ω¹}(10)', 'H_{ω¹+1}(10)', 'H_{ω⁰}(10)'].map((t) => H(t).toNumber()).join() === '20,20,22,11');
  check('ε₀ with its argument', [10, 11, 19, 20].every((n) => MetaNum.formatHierarchy(H('f_{ε₀}(' + n + ')')) === 'f_{ε₀}(' + n + ')'));
  for (const e of ['ω^(ω+5)', 'ω^ω', 'ω^(ω+1)', 'ω^(ω·2)']) check('f_{' + e + '}^9 after one is ten', P('f_{' + e + '}^9(f_{' + e + '}(10))').eq(P('f_{' + e + '}^10(10)')) && P('f_{' + e + '}^10(10)').gte(P('f_{' + e + '}^9(10)')));
  for (const k of [2, 3, 5, 9]) {
    rises('f_{' + k + '}^51(x)', ['9999999999', '1e10', '1e11', '1e15', '1e20', '1e1000'].map((x) => P('f_{' + k + '}^51(' + x + ')')));
    check('f_{' + k + '}^51(1e10)', P('f_{' + k + '}^51(1e10)').eq(P('f_{' + k + '}(f_{' + k + '}^50(1e10))')));
  }
  check('f_{2}^51(1e20)', Math.abs(P('f_{2}^51(1e20)').iteratedlog(10, 51).div(1e20).toNumber() - Math.log10(2)) < 1e-6);
}

check('f_{1}(Infinity)', MetaNum.parseNotation('f_{1}(Infinity)').eq(Infinity) && MetaNum.parseNotation('(0)[Infinity]').eq(Infinity)); // threw
check('f_{2}(1e1000000000000) is 2^x·x', Math.abs(MetaNum.parseNotation('f_{2}(1e1000000000000)').log10().div('1e1000000000000').toNumber() - Math.log10(2)) < 1e-3);

console.log('GATE | PASS=' + pass + ' FAIL=' + fail + ' => exit code ' + (fail ? 1 : 0));
process.exitCode = fail ? 1 : 0;
