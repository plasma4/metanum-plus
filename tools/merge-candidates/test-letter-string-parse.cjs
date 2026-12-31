// node tools/merge-candidates/test-letter-string-parse.cjs — letter-string-parse.tmp.js on format() output
'use strict';
const MetaNum = require('../../index.js');
const Letter = require('../../format-metanum.js');
Letter.FORMAT_OPTIONS.layerStyle = 'symbols'; // this reader is for base MetaNum's names and symbols
const { parseLetterString: read } = require('./letter-string-parse.tmp.js')(MetaNum);
let pass = 0, fail = 0;
function check(label, ok, detail) { if (ok) pass++; else { fail++; console.log('FAIL | ' + label + (detail ? ' | ' + detail : '')); } }
const fmt = (v) => Letter.format(v.toCore());
const T = (x) => new MetaNum(10).tetr(x), A = (k, x) => new MetaNum(10).arrow(k)(x), X = (m, y) => new MetaNum(10)[m](y);

// format(read(format(x))) is format(x): the reader undoes the display
const ladder = [new MetaNum(12345), new MetaNum('1.5e40'), new MetaNum('ee100'), T(5.5), T(T(5.62)), A(3, 4.5), A(5, 7), A(7, 3.3), A(22, 5), A(25, 3),
  X('aperiote', 10), X('aperiote', 3.5), X('expande', 4), new MetaNum(10).expande(X('expande', 4)), X('aperioexpande', 5), X('aperionate', 10),
  X('iterate', 3), X('iterate', 10), MetaNum.epsilonate(10, 3), MetaNum.epsilonate(10, 98)];
for (const v of ladder) {
  const s = fmt(v), r = read(s);
  check('round trip ' + s, r instanceof MetaNum && fmt(r) === s, r ? fmt(r) : String(r));
}
// Known limit: a mantissa on an ordinal-level core (3.101Ab64) is read as "height + 1", which is not
// format's rule there. The letters (the level structure) still come back; the mantissa may not.
const skeleton = (s) => s.replace(/[\d.,]+/g, '#');
for (const v of [MetaNum.GRAHAMS_NUMBER, MetaNum.hardy(123456789012)]) {
  const s = fmt(v), r = read(s);
  check('same level structure ' + s, r instanceof MetaNum && skeleton(fmt(r)) === skeleton(s), r ? fmt(r) : String(r));
}
// the forms MetaNum.parseNotation returns 0 for
// (format() has its own text for two of them: four Ae ending in 9 are Af at 4 + log10 9, and 10{ω^3·…}10 under 96 ω^ is ε97 at log10 1000)
for (const [s, want = s] of [['AaAa1.000N10'], ['Bcc1.000Bcc9'], ['2.000Aaaa10ε96', '3.000ε97'], ['AeAeAe1.000Ae9', '9.000Af4']]) {
  const r = read(s);
  check('reads ' + s, r instanceof MetaNum && r.gt(1e10) && fmt(r) === want, r ? fmt(r) : String(r));
}
// meaning of the pieces
check('F4.202F5 = F applied to 4.202F5', read('F4.202F5').eq(new MetaNum(10).tetr(read('4.202F5'))));
check('3.162F5 = 10↑↑(5 + log10 3.162)', Math.abs(read('3.162F5').slog(10).toNumber() - (5 + Math.log10(3.162))) < 1e-9);
{ let v = new MetaNum(222); for (let i = 0; i < 6; i++) v = new MetaNum(10).pow(v); check('E^6 222 = six 10^ on 222', read('E^6 222').eq(v), fmt(read('E^6 222'))); }
check('AaaAcAbAaE^6 222 reads', read('AaaAcAbAaE^6 222') instanceof MetaNum && read('AaaAcAbAaE^6 222').gt(read('AaE^6 222')));
check('ε suffix sets the layer', read('2.000Aaaa10ε96').toJSON().layer === 96);
check('thousands separators', read('1,234,567').eq(1234567));
// refusals
for (const s of ['junk', '', 'hello world']) check('refuses ' + JSON.stringify(s), read(s) === null, String(read(s)));
let threw = false;
try { read('F^5000 2'); } catch (e) { threw = /repeated/.test(e.message); }
check('a repeat count over 1000 throws', threw);

console.log('GATE | PASS=' + pass + ' FAIL=' + fail + ' => exit code ' + (fail ? 1 : 0));
process.exitCode = fail ? 1 : 0;
