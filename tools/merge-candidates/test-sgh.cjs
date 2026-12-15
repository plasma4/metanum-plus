// node tools/merge-candidates/test-sgh.cjs [path/to/metanum.js] — tests for sgh-engine.tmp.js against sgh-literal.tmp.js
const path = require('path');
const fs = require('fs');
// Default: MetaNum.Core (metanum.js) as loaded by the package entry point. The engine works on the plain
// array representation; sgh.tmp.js is the MetaNum+ front end (tested in test-sgh-plus.cjs).
const M = process.argv[2] ? require(path.resolve(process.argv[2])) : require('../../index.js').Core; global.MetaNum = M;
const S = require('./sgh-engine.tmp.js')(M);
let pass = 0, fail = 0;
const J = (x) => { const s = JSON.stringify(x.array) + (x.layer ? ' L' + x.layer : ''); return s.length > 100 ? s.slice(0, 97) + '…' : s; };
function check(label, ok, detail) { if (ok) pass++; else { fail++; console.log('FAIL | ' + label + (detail ? ' | ' + detail : '')); } }
const sameCounts = (a, b) => JSON.stringify(a.array.slice(1)) === JSON.stringify(b.array.slice(1)) && JSON.stringify(a.array[0].slice(1)) === JSON.stringify(b.array[0].slice(1));

// ── A. the closed forms (levels ≥ 3) against the literal recurrences of the first engine ──
const oldPath = path.join(__dirname, './sgh-literal.tmp.js');
if (fs.existsSync(oldPath)) {
  const OLD = require(oldPath)(M);
  const SAMPLE = ['w^w', 'e_0', 'e_0*2+w', 'e_1', 'e_5', 'e_w', 'e_{e_0}', 'e_{e_0+1}', 'z_0', 'z_0+e_0', 'e_{z_0+1}', 'e_{z_0+5}', 'z_1', 'z_3', 'z_w', 'z_{e_0}', 'eta_0', 'eta_1',
    'z_{eta_0+1}', 'e_{eta_0+2}', 'phi(4,0)', 'phi(4,1)', 'phi(4,7)', 'phi(4,w)', 'phi(5,0)', 'phi(5,3)', 'phi(3,phi(5,0)+1)', 'phi(3,phi(5,0)+4)', 'phi(7,0)', 'phi(7,2)', 'phi(w,0)', 'phi(w,1)',
    'phi(12,0)', 'phi(12,5)', 'phi(18,0)', 'phi(18,3)'];
  for (const b of [10, 3, 2]) {
    const en = S.forBase(b), eo = OLD.forBase(b);
    for (let L = 1; L <= 12; L++) check('A base ' + b + ' base(' + L + ') matches the literal recurrence', sameCounts(en.base(L), eo.base(L)), J(en.base(L)) + ' vs ' + J(eo.base(L)));
    for (const s of SAMPLE) {
      const a = en.g(S.parse(s)).value, o = eo.g(OLD.parse(s)).value;
      // identical arrays at bases 10 and 2; at base 3 the bottom mantissa differs in its last digit
      check('A base ' + b + ' g(' + s + ') matches the literal recurrence', b === 3 ? sameCounts(a, o) : a.cmp(o) === 0, J(a) + ' vs ' + J(o));
    }
  }
} else console.log('(skipping A: ' + oldPath + ' not found)');

// ── B. base 10: an increasing ladder of ordinals across every seam ──
// (levels 2/3, the r0 slots at 19/20, the row budget at 38…41 and 64/65, 2^53, the ω rows)
const LADDER = ['w^w', 'e_0', 'e_1', 'e_{e_0}', 'z_0', 'z_1', 'z_5', 'z_{z_0}', 'eta_0', 'eta_3', 'phi(4,0)', 'phi(4,2)', 'phi(17,0)', 'phi(18,0)', 'phi(18,1)', 'phi(18,phi(18,0))', 'phi(19,0)', 'phi(19,1)', 'phi(19,5)',
  'phi(20,0)', 'phi(20,1)', 'phi(20,w)', 'phi(21,0)', 'phi(21,3)', 'phi(22,0)', 'phi(37,0)', 'phi(38,0)', 'phi(38,2)', 'phi(39,0)', 'phi(39,1)', 'phi(40,0)', 'phi(41,0)', 'phi(41,7)', 'phi(63,0)', 'phi(64,0)', 'phi(64,1)', 'phi(65,0)', 'phi(65,1)', 'phi(66,0)',
  'phi(99,0)', 'phi(w^2,0)', 'phi(w^2,1)', 'phi(w^2,phi(w^2,0))', 'phi(w^2+1,0)', 'phi(w^3,0)', 'phi(w^w,0)', 'phi(w^w,5)', 'phi(w^w+1,0)', 'phi(w^(w+5),0)', 'phi(w^(w+5)*9,0)', 'phi(w^(w+5)*9+w^(w+4)*9,0)',
  'phi(w^(w+5)*9+w^(w+4)*9+w^(w+3)*9,5)', 'phi(w^(w+6),0)', 'phi(w^(w*2),0)', 'phi(w^(w^2),0)', 'phi(w^(w^w),0)', 'phi(e_0,0)', 'phi(e_0,1)', 'phi(e_0+1,0)', 'phi(e_1,0)', 'phi(z_0,0)', 'phi(z_0,phi(z_0,0)+1)',
  'phi(phi(4,0),0)', 'phi(phi(20,0),0)', 'phi(phi(w^w,0),0)', 'phi(phi(e_0,0),0)', 'phi(phi(e_0,0),5)', 'phi(phi(e_0,0)+1,0)', 'phi(phi(phi(e_0,0),0),0)', 'phi(phi(phi(phi(e_0,0),0),0),0)'];
{
  const e = S.forBase(10);
  let prev = null, prevS = '';
  for (const s of LADDER) {
    const a = S.parse(s), v = e.g(a).value;
    if (prev) check('B g(' + prevS + ') ≤ g(' + s + ')', v.cmp(prev) >= 0, J(prev) + ' > ' + J(v));
    check('B g(' + s + ') is below g(Γ₀)', v.lt(e.limit()));
    const r = e.maxOrd(v, { ms: 4000, budget: 2000 });
    const back = e.g(r.ord).value;
    // The reading is written in base 10 (level 20 comes back as ω·2), so compare values, not spellings.
    check('B reading g(' + s + ') gives an ordinal with the same value', back.cmp(v) === 0, S.text(r.ord).slice(0, 80) + ' → ' + J(back) + ' vs ' + J(v));
    if (!/\d\d|\*9\+w\^\(w\+4\)/.test(s) && !r.trunc) check('B reading g(' + s + ') gives the ordinal back', S.cmp(r.ord, a) === 0, S.text(r.ord).slice(0, 80));
    prev = v; prevS = s;
  }
  check('B g(Γ₀) is refused', (() => { try { e.maxOrd(e.limit()); return false; } catch (x) { return /Γ/.test(x.message); } })());
  check('B a value past ω+1 is refused', (() => { try { e.maxOrd(M(10).expande(20)); return false; } catch (x) { return /Γ/.test(x.message); } })());
  const t0 = Date.now(); e.g(S.parse('phi(w^(w+5)*9,3)')); e.maxOrd(e.g(S.parse('phi(w^(w+5)*9,3)')).value);
  check('B level 9·10^15 costs milliseconds, not one step per level', Date.now() - t0 < 500, (Date.now() - t0) + 'ms');
}

// ── C. every base: read an increasing ladder of VALUES; the ordinals must not decrease ──
// (g is only increasing along ordinals written in base b, which is what the reading produces)
for (const b of [2, 3, 10]) {
  const e = S.forBase(b), X = M(b), vals = [];
  for (const n of [1, 2, b, b * b + 1, 1000, 123456789, 1e15]) vals.push(['' + n, M(n)]);
  for (const h of [2, 2.5, 3, 4, 5.5, 10, 100, 1e6, 1e15, 1e20]) vals.push([b + '^^' + h, X.tetr(h)]);
  for (const k of [3, 4, 5, 10, 19, 20, 21, 25, 30, 31, 39, 40, 41, 100, 1e4, 1e10, 9e15]) for (const h of [2, 3, 3.5, 7, 10, 50]) vals.push([b + '{' + k + '}' + h, e.arrow(k, h)]);
  vals.push([b + '{' + b + '^^5}' + (b + 1), X.arrow(X.tetr(5))(b + 1)]);
  vals.sort((p, q) => p[1].cmp(q[1]));
  let prev = null, prevL = '';
  for (const [label, v0] of vals) {
    const v = v0.lt(9007199254740992) ? v0.floor() : v0; // g only takes whole values
    if (!v.lt(e.limit())) continue;
    let r;
    try { r = e.maxOrd(v, { ms: 4000, budget: 2000 }); } catch (x) { check('C base ' + b + ' reads ' + label, false, x.message); continue; }
    const back = e.g(r.ord).value;
    check('C base ' + b + ' reading of ' + label + ' is not above it', back.lte(v), S.text(r.ord).slice(0, 60) + ' → ' + J(back) + ' > ' + J(v));
    if (!r.trunc) check('C base ' + b + ' complete reading of ' + label + ' is exact', back.cmp(v) === 0, S.text(r.ord).slice(0, 60) + ' → ' + J(back) + ' vs ' + J(v));
    if (prev) check('C base ' + b + ' ordinals keep the order ' + prevL + ' ≤ ' + label, S.cmp(prev, r.ord) <= 0, S.text(prev).slice(0, 50) + ' > ' + S.text(r.ord).slice(0, 50));
    // Reading the value of a reading: never above it, and exact when nothing was cut. (The spelling
    // may differ: far up, several ordinals share one stored value and the reader returns the simplest.)
    const again = e.maxOrd(back, { ms: 4000, budget: 2000 });
    const back2 = e.g(again.ord).value;
    check('C base ' + b + ' re-reading ' + label + ' is not above it', back2.lte(back), J(back2) + ' > ' + J(back));
    if (!again.trunc) check('C base ' + b + ' complete re-reading of ' + label + ' is exact', back2.cmp(back) === 0, S.text(again.ord).slice(0, 50) + ' → ' + J(back2) + ' vs ' + J(back));
    prev = r.ord; prevL = label;
  }
}
console.log('GATE | PASS=' + pass + ' FAIL=' + fail + ' => exit code ' + (fail ? 1 : 0));
process.exitCode = fail ? 1 : 0;
