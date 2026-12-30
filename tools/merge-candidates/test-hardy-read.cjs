// node tools/merge-candidates/test-hardy-read.cjs — hardy-read.tmp.js
'use strict';
const MetaNum = require('../../index.js');
const HR = require('./hardy-read.tmp.js')(MetaNum);
let pass = 0, fail = 0;
function check(label, ok, detail) { if (ok) pass++; else { fail++; console.log('FAIL | ' + label + (detail ? ' | ' + detail : '')); } }
const H = (o, b, maxTerms = 64) => HR.text(HR.hereditary(o, b, maxTerms));

// hereditary base b, exact region: agrees with MetaNum.hereditaryOrdinal (after the superscript style)
const sup = (s) => s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (d) => '^' + [...d].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''));
for (const [n, b] of [[0, 10], [7, 10], [10, 10], [345, 10], [1e10 + 5, 10], [123456789, 10], [27, 3], [100, 3], [2 ** 40 + 3, 2], [9e15, 10]]) {
  const ours = H(n, b), lib = n === 0 ? '0' : sup(MetaNum.hereditaryOrdinal(n, b));
  check('hereditary(' + n + ', ' + b + ') = hereditaryOrdinal', ours === lib.replace(/\(([^()+·]+)\)/g, '$1') || ours === lib, ours + ' vs ' + lib);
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
  const v = MetaNum.hardy(y), r = HR.hardyRead(v);
  check('hardyRead(hardy(' + y + ')) is exact', r && r.exact && r.at.eq(v), r && r.text);
  check('hardyRead(hardy(' + y + ')) = hereditary(' + y + '), 6 terms', r && r.text === H(y, 10, 6), r && r.text + ' vs ' + H(y, 10, 6));
}
check('hardy(1234) reads ω^3+ω^2·2+ω·3+4', HR.hardyRead(MetaNum.hardy(1234)).text === 'ω^3+ω^2·2+ω·3+4');
check('chain for hardy(1234)', HR.hardyRead(MetaNum.hardy(1234)).chainText === 'f_{3}∘f_{2}^2∘f_{1}^3(10 + 4)', HR.hardyRead(MetaNum.hardy(1234)).chainText);
check('below 10 there is no reading', HR.hardyRead(new MetaNum(9)) === null);
// 10{ω}275: f_ω(n) with n = f_1^4(17) = 272, where hardy() itself is cut at arrow level 19
check('10{ω}275 reads ω^ω+ω·4+7', HR.hardyRead(new MetaNum(10).aperiote(275)).text.startsWith('ω^ω+ω·4+7'), HR.hardyRead(new MetaNum(10).aperiote(275)).text);
check('hardy() is left as it was', MetaNum.hardy(1e10 + 47).lt(new MetaNum(10).arrow(21)(10)));
// order: a larger value never reads a smaller y
{
  const vals = ['1e20', '1e100', 'ee100', new MetaNum(10).tetr(5), new MetaNum(10).tetr(20), new MetaNum(10).arrow(3)(5), new MetaNum(10).aperiote(10),
    new MetaNum(10).expande(10), new MetaNum(10).iterate(3)].map((v) => new MetaNum(v));
  let prev = null, ok = true, at = '';
  for (const v of vals) { const r = HR.hardyRead(v); if (!r) { ok = false; at = String(v); break; } if (prev && r.y.lt(prev)) { ok = false; at = String(v); } prev = r.y; }
  check('y is non-decreasing along a ladder', ok, at);
}

console.log('GATE | PASS=' + pass + ' FAIL=' + fail + ' => exit code ' + (fail ? 1 : 0));
process.exitCode = fail ? 1 : 0;
