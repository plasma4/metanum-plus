// node tools/merge-candidates/test-sgh-high.cjs [path/to/metanum.js] — tests for sgh-veblen.tmp.js and sgh-inverse.tmp.js
const path = require('path');
// Default: MetaNum.Core (metanum.js) as loaded by the package entry point. The engine works on the plain
// array representation; sgh.tmp.js is the MetaNum+ front end (tested in test-sgh-plus.cjs).
const M = process.argv[2] ? require(path.resolve(process.argv[2])) : require('../../index.js').Core; global.MetaNum = M;
const I = require('./sgh-inverse.tmp.js')(M), V = I.veblen;
let pass = 0, fail = 0;
const J = (x) => { const s = JSON.stringify(x.array) + (x.layer ? ' L' + x.layer : ''); return s.length > 90 ? s.slice(0, 87) + '…' : s; };
function check(label, ok, detail) { if (ok) pass++; else { fail++; console.log('FAIL | ' + label + (detail ? ' | ' + detail : '')); } }
const P = V.parse, T = (a) => V.text(a);

// ── A. notation: fixed points collapse, order, print and parse ──
check('A φ(0, ε₀) = ε₀', V.cmp(P('w^e_0'), P('e_0')) === 0 && T(P('w^e_0')) === 'ε_0');
check('A φ(Γ₀, 0) = Γ₀', T(P('phi(G_0, 0)')) === 'Γ_0', T(P('phi(G_0, 0)')));
check('A Γ at a fixed point of Γ collapses', T(P('G_{phi(1,1,0)}')) === 'φ(1, 1, 0)', T(P('G_{phi(1,1,0)}')));
check('A φ(1, 0, φ(2,0,0)) = φ(2,0,0)', T(P('phi(1,0,phi(2,0,0))')) === 'φ(2, 0, 0)');
check('A φ(Γ₀, 1) is a term of its own', T(P('phi(G_0, 1)')) === 'φ(Γ_0, 1)');
check('A leading zeros drop: φ(0, 2, x) = ζ_x', T(P('phi(0,2,w)')) === 'ζ_ω');
const ORDER = ['w', 'e_0', 'phi(w,0)', 'phi(e_0,0)', 'G_0', 'G_0+1', 'e_{G_0+1}', 'phi(G_0,1)', 'phi(G_0+1,0)', 'G_1', 'G_w', 'G_{G_0}', 'phi(1,1,0)', 'phi(phi(1,1,0)+1,0)', 'G_{phi(1,1,0)+1}', 'phi(1,1,1)',
  'phi(1,2,0)', 'phi(1,w,0)', 'phi(1,G_0,0)', 'phi(1,phi(1,G_0,0),0)', 'phi(2,0,0)', 'phi(2,0,1)', 'phi(2,1,0)', 'phi(3,0,0)', 'phi(w,0,0)', 'phi(G_0,0,0)', 'phi(1,0,0,0)', 'phi(1,0,0,1)', 'phi(1,0,1,0)',
  'phi(1,0,G_0,0)', 'phi(1,1,0,0)', 'phi(2,0,0,0)', 'phi(1,0,0,0,0)'];
for (let i = 1; i < ORDER.length; i++) check('A ' + ORDER[i - 1] + ' < ' + ORDER[i], V.cmp(P(ORDER[i - 1]), P(ORDER[i])) < 0 && V.cmp(P(ORDER[i]), P(ORDER[i - 1])) > 0);
for (const s of ORDER) check('A print then parse ' + s, V.cmp(P(T(P(s))), P(s)) === 0, T(P(s)));

// ── B. base 10: an increasing ladder across Γ₀, every kind of level, and huge digits ──
const LADDER = ['e_0', 'phi(w,0)', 'phi(e_0,0)', 'phi(phi(e_0,0),0)', 'G_0', 'phi(G_0+1,0)', 'G_1', 'G_2', 'G_w', 'G_{w^2+3}', 'G_{e_0}', 'G_{G_0}', 'phi(1,1,0)', 'phi(1,1,1)', 'phi(1,1,w)', 'phi(1,2,0)', 'phi(1,9,0)',
  'phi(1,w,0)', 'phi(1,w,1)', 'phi(1,w+1,0)', 'phi(1,w^2,0)', 'phi(1,w^w,0)', 'phi(1,e_0,0)', 'phi(1,G_0,0)', 'phi(2,0,0)', 'phi(2,0,1)', 'phi(2,1,0)', 'phi(2,w,3)', 'phi(3,0,0)', 'phi(9,9,0)', 'phi(w,0,0)', 'phi(w,0,1)', 'phi(w,1,0)',
  'phi(w+1,0,0)', 'phi(w^2,0,0)', 'phi(w^w,0,0)', 'phi(e_0,0,0)', 'phi(G_0,0,0)', 'phi(1,0,0,0)', 'phi(1,0,0,1)', 'phi(1,0,1,0)', 'phi(1,0,w,0)', 'phi(1,0,e_0,0)', 'phi(1,1,0,0)', 'phi(1,w,0,0)', 'phi(2,0,0,0)', 'phi(w,0,0,0)',
  'phi(e_0,0,0,0)', 'phi(1,0,0,0,0)', 'phi(1,0,0,0,0,0)', 'phi(3,0,2,0,1,5)', 'phi(1@9)',
  // positions from ω up: the small Veblen ordinal φ(1@ω) and the levels MetaNum still stores exactly (below ω^19)
  'phi(1@w)', 'phi(1@w,1)', 'phi(1@w,w)', 'phi(1@w,e_0)', 'phi(1@w,1@1)', 'phi(1@w,3@2,5)', 'phi(1@w,9@9)', 'phi(2@w)', 'phi(9@w,9@9)', 'phi(w@w)', 'phi(e_0@w)', 'phi(1@w+1)', 'phi(1@w+1,1@w)', 'phi(1@w+2)', 'phi(3@w+2,1@w,4@3,e_0)', 'phi(1@w+9)'];
{
  const inv = I.forBase(10), e = inv.veblen;
  check('B g(Γ₀) is the limit of the two-argument engine', e.g(P('G_0')).value.cmp(e.eng.limit()) === 0);
  let prev = null, prevS = '';
  for (const s of LADDER) {
    const a = P(s), v = e.g(a).value;
    if (prev) check('B g(' + prevS + ') ≤ g(' + s + ')', v.cmp(prev) >= 0, J(prev) + ' > ' + J(v));
    const r = inv.read(v), back = e.g(r.ord).value;
    check('B reading g(' + s + ') gives the same value', back.cmp(v) === 0, r.text.slice(0, 70) + ' → ' + J(back) + ' vs ' + J(v));
    check('B reading g(' + s + ') gives the ordinal back', V.cmp(r.ord, a) === 0 || /\d\d|w\^w,|\^2,/.test(s), r.text.slice(0, 70));
    prev = v; prevS = s;
  }
  // where the values sit against MetaNum's own operators
  const X = M(10), g = (s) => e.g(P(s)).value;
  check('B 10{ω+1}10 < g(Γ₀) < 10{ω+1}11', X.expande(10).lt(g('G_0')) && g('G_0').lt(X.expande(11)));
  check('B 10{ω²+1}10 < g(φ(1,0,0,0)) < 10{ω²+1}11', X.megote(10).lt(g('phi(1,0,0,0)')) && g('phi(1,0,0,0)').lt(X.megote(11)));
  check('B 10{ω³+1}10 < g(φ(1,0,0,0,0)) < 10{ω³+1}11', X.powiainate(10).lt(g('phi(1,0,0,0,0)')) && g('phi(1,0,0,0,0)').lt(X.powiainate(11)));
  check('B g(φ(1,ε₀,0)) = 10{ω·2}(10↑↑10)', g('phi(1,e_0,0)').cmp(X.aperioexpande(X.tetr(10))) === 0, J(g('phi(1,e_0,0)')) + ' vs ' + J(X.aperioexpande(X.tetr(10))));
  check('B g(φ(ε₀,0,0)) = 10{ω²}(10↑↑10)', g('phi(e_0,0,0)').cmp(X.aperionate(X.tetr(10))) === 0);
  check('B Graham reads as a few steps past Γ₅', /^φ\(φ\(.*Γ_5 \+ 1/.test(inv.read(M.GRAHAMS_NUMBER).text), inv.read(M.GRAHAMS_NUMBER).text);
}

// ── C. every base: MetaNum's own values in increasing order ──
const OPS = ['aperiote', 'expande', 'multiexpande', 'powerexpande', 'aperioexpande', 'explode', 'multiexplode', 'aperioexplode', 'detonate', 'aperiodetonate', 'aperionate', 'megote', 'multimegote', 'aperimegote',
  'megoexpande', 'aperimegoexpande', 'megoaperionate', 'gigote', 'aperigigote', 'gigoaperionate', 'aperiatote', 'powiainate', 'expandainate', 'megodainate', 'powiairate', 'aperioguate', 'iterate'];
for (const b of [10, 3, 2]) {
  const inv = I.forBase(b), e = inv.veblen, X = M(b), vals = [];
  for (const op of OPS) for (const y of [2, 3, 5, 10, 11, 64, 1e6, 1e20]) { try { const v = X[op](y); if (v.isFinite() && !v.isNaN()) vals.push([b + ' ' + op + ' ' + y, v]); } catch (x) { /* MetaNum throws for some small bases */ } }
  vals.sort((p, q) => p[1].cmp(q[1]));
  let prev = null, prevL = '';
  for (const [label, v] of vals) {
    let r; try { r = inv.read(v, { ms: 300, budget: 150 }); } catch (x) { check('C reads ' + label, false, x.message); continue; }
    if (!r.ord) { check('C ' + label + ' is named', r.kind === 'level' && /ψ/.test(r.psi) && /^φ\(|^ψ/.test(r.text), r.text); continue; }
    const back = e.g(r.ord).value;
    check('C reading of ' + label + ' is not above it', back.lte(v), r.text.slice(0, 60) + ' → ' + J(back) + ' > ' + J(v));
    if (!r.trunc) check('C complete reading of ' + label + ' is exact', back.cmp(v) === 0, r.text.slice(0, 60));
    if (prev) check('C ordinals keep the order ' + prevL + ' ≤ ' + label, V.cmp(prev, r.ord) <= 0, T(prev).slice(0, 50) + ' > ' + r.text.slice(0, 50));
    prev = r.ord; prevL = label;
  }
}

// ── D. above level ω^ω: markers are named, never mis-ordered against the region below ──
{
  const inv = I.forBase(10), X = M(10);
  for (const [n, v, want] of [['iterate(1e20)', X.iterate(1e20), /Ω\^ω|Ω\^\(ω/], ['aperixxate(5)', X.aperixxate(5), /Ω\^4·ω/], ['epsilonate(3)', X.epsilonate(3), /Ω\^2·ω/], ['epsilonate(10)', X.epsilonate(10), /^ψ\((Ω\^\(){9}Ω\^9·ω\)+$/], ['epsilonate(9e15)', X.epsilonate(9e15), /^ψ\(\(Ω\^\)\^8999999999999999 \(Ω\^\(ω\^\(ω \+ 5\)·8 \+ .* \+ 9\)·ω\)\)$/]]) {
    const r = inv.read(v);
    check('D ' + n + ' is named by its level', r.kind === 'level' && want.test(r.psi), r.psi);
  }
  check('D Infinity is reported, not read', inv.read(X.epsilonate(1e16)).text === '∞');
  check('D fgh of 10↑↑↑5', inv.fgh(X.arrow(3)(5)) === 'f_4(5)', inv.fgh(X.arrow(3)(5)));
  check('D fgh of Graham', inv.fgh(M.GRAHAMS_NUMBER) === 'f_{ω+1}(65)', inv.fgh(M.GRAHAMS_NUMBER));
}
// ── E. positions written with @: notation, fundamental sequences, brackets, level names ──
{
  // notation
  const AT = ['phi(1@8)', 'phi(1@9)', 'SVO', 'SVO+1', 'e_{SVO+1}', 'phi(1@w,1)', 'phi(1@w,w)', 'phi(1@w,SVO+1)', 'phi(1@w,1@1)', 'phi(1@w,1@2)', 'phi(1@w,5@9)', 'phi(2@w)', 'phi(w@w)', 'phi(SVO@w)', 'phi(1@w+1)',
    'phi(1@w+1,1@w)', 'phi(1@w+2)', 'phi(1@w*2)', 'phi(1@w^2)', 'phi(1@e_0)', 'phi(1@G_0)', 'phi(1@SVO)', 'phi(1@SVO,1)', 'phi(2@SVO)', 'phi(1@SVO+1)', 'phi(1@phi(1@SVO))'];
  for (let i = 1; i < AT.length; i++) check('E ' + AT[i - 1] + ' < ' + AT[i], V.cmp(P(AT[i - 1]), P(AT[i])) < 0 && V.cmp(P(AT[i]), P(AT[i - 1])) > 0);
  for (const s of AT) check('E print then parse ' + s, V.cmp(P(T(P(s))), P(s)) === 0, T(P(s)));
  check('E φ(1@2) is Γ₀', T(P('phi(1@2)')) === 'Γ_0' && V.cmp(P('phi(1@3)'), P('phi(1,0,0,0)')) === 0);
  check('E SVO is a fixed point of every finite position', T(P('phi(SVO@3)')) === 'φ(1@ω)' && T(P('phi(SVO,0)')) === 'φ(1@ω)' && T(P('w^SVO')) === 'φ(1@ω)');
  check('E φ(1@(ω+1)) is a fixed point of x ↦ φ(x@ω)', T(P('phi(phi(1@w+1)@w)')) === 'φ(1@(ω + 1))', T(P('phi(phi(1@w+1)@w)')));
  check('E a long list prints with @', T(P('phi(1,0,0,0,0,0,0,0,0,0,0)')) === 'φ(1@10)' && T(P('phi(1,0,0,0,0)')) === 'φ(1, 0, 0, 0, 0)');
  let threw = ''; try { P('phi(1@(1,0))'); } catch (x) { threw = x.message; }
  check('E a list position is refused with a reason', /large Veblen/.test(threw), threw);

  for (const b of [10, 3, 2]) {
    const e = I.forBase(b).veblen, g = (s) => e.g(P(s)).value;
    const same = (x, y) => check('E base ' + b + ': g(' + x + ') = g(' + y + ')', g(x).cmp(g(y)) === 0, J(g(x)) + ' vs ' + J(g(y)));
    // each line is λ and λ[b] for the standard fundamental sequence of λ
    same('phi(1@w)', 'phi(1@' + b + ')');                       // φ(1@ω)[n] = φ(1@n)
    same('phi(1@w,w)', 'phi(1@w,' + b + ')');                   // a limit last argument
    same('phi(1@w,1)', 'phi(1@' + b + ',SVO+1)');               // the next common fixed point after SVO
    same('phi(1@w,2)', 'phi(1@' + b + ',phi(1@w,1)+1)');
    same('phi(2@w)', 'phi(1@w,1@' + b + ')');                   // φ(2@ω)[n] = φ(1@ω, 1@n)
    same('phi(1@w+1)', 'phi(1@' + (b + 1) + ')');               // position ω+1 is index b
    same('phi(w@w)', 'phi(' + b + '@w)');                       // a limit argument at a limit position
    let x = V.ZERO; for (let k = 0; k <= b; k++) x = [V.phiTerm([], V.ZERO, [{ p: V.W, a: x }])];
    check('E base ' + b + ': φ(1@(ω+1)) is x ↦ φ(x@ω) nested b+1 times', e.g(x).value.cmp(g('phi(1@w+1)')) === 0, J(e.g(x).value) + ' vs ' + J(g('phi(1@w+1)')));
  }
  {
    const inv = I.forBase(10), e = inv.veblen, X = M(10), g = (s) => e.g(P(s));
    for (let k = 0; k <= 9; k++) {
      const s = k ? 'phi(1@w+' + k + ')' : 'phi(1@w)', v = g(s);
      check('E 10{ω^ω}' + (9 + k) + ' < g(' + s + ') < 10{ω^ω}' + (10 + k), !v.marker && X.iterate(9 + k).lt(v.value) && (k === 9 || v.value.lt(X.iterate(10 + k))), J(v.value));
    }
    // past ω^18 only the level's marker exists
    for (const [s, want] of [['phi(1@w*2)', '[[10],[1,19]] L1'], ['phi(1@w^2)', '[[10],[1,99]] L1'], ['phi(1@e_0)', '[[10000000000,8],[1,0,1]] L1'], ['phi(1@SVO)', '[[10000000000,8],[1,0,1]] L1']]) {
      const v = g(s);
      check('E g(' + s + ') is the marker ' + want, v.marker === true && J(v.value) === want, J(v.value));
      check('E the marker of ' + s + ' is above every exact value', v.value.gt(g('phi(1@w+9)').value));
    }
    check('E markers keep the order', g('phi(1@w*2)').value.lt(g('phi(1@w^2)').value) && g('phi(1@w^2)').value.lt(g('phi(1@e_0)').value));
    const lvoAbove = M.fromObject({ sign: 1, layer: 1, array: [[10], [2, 0, 1]] }); // 10{ω^ω·2}10
    check('E every φ(1@φ(1@…)) stays below 10{ω^ω·2}10', g('phi(1@phi(1@SVO))').value.lt(lvoAbove));
    // level names: these four rows are in the archive's table of ψ against @
    const name = (a, l) => inv.read(M.fromObject({ sign: 1, layer: l, array: a }));
    for (const [a, l, at, psi] of [[[[10], [1, 0, 1]], 1, 'φ(1@ω)', 'ψ(Ω^(Ω^ω))'], [[[10], [1, 0, 2]], 1, 'φ(1@(1,ω))', 'ψ(Ω^(Ω^(Ω + ω)))'], [[[10], [1, 0, 0, 1]], 1, 'φ(1@(ω,0))', 'ψ(Ω^(Ω^(Ω·ω)))'], [[[10], [1, 0, 1]], 2, 'φ(1@(1@ω))', 'ψ(Ω^(Ω^(Ω^ω)))'],
      [[[10], [2, 0, 1]], 1, 'φ(1@(1,0), 1@ω)', 'ψ(Ω^(Ω^Ω + Ω^ω))'], [[[10], [1, 1, 1]], 1, 'φ(ω@(1,0))', 'ψ(Ω^(Ω^Ω·ω))'], [[[10], [1, 25]], 1, 'φ(ω@(ω·2 + 5))', 'ψ(Ω^(Ω^(ω·2 + 4)·ω))']]) {
      const r = name(a, l);
      check('E ' + JSON.stringify(a) + ' L' + l + ' is ' + at, r.text === at && r.psi === psi, r.text + ' | ' + r.psi);
    }
    check('E epsilonate(4) nests the positions', inv.read(X.epsilonate(4)).text === 'φ(1@(1@(ω,0,0,0)))', inv.read(X.epsilonate(4)).text);
    check('E the marker of φ(1@ε₀) reads back as φ(1@ε₀)', inv.read(g('phi(1@e_0)').value).text === 'φ(1@ε_0)', inv.read(g('phi(1@e_0)').value).text);
  }
}
// ── F. layers: every stored digit is read at any height, and a larger number never gets a smaller reading ──
if (typeof M._atLevel === 'function') {
  const inv = I.forBase(10), at = (n, l) => inv.read(M._atLevel(n, l));
  // 10{ω↑↑h}10, whole levels, and the ψ row of the archive's table: ψ(Ω^Ω^ω) = φ(1@ω)
  for (const [n, l, at_, psi] of [[10, 1, 'φ(1@ω)', 'ψ(Ω^(Ω^ω))'], [10, 5, 'φ(1@(1@(1@(1@(1@ω)))))', 'ψ(Ω^(Ω^(Ω^(Ω^(Ω^(Ω^ω))))))'], [12, 2, 'φ(1@(ω@(1,1)))', 'ψ(Ω^(Ω^(Ω^(Ω + 1)·ω)))'],
    [325, 1, 'φ(ω@(3,2,4))', 'ψ(Ω^(Ω^(Ω^2·3 + Ω·2 + 4)·ω))'], [10, 311, 'ψ((Ω^)^312 ω)', 'ψ((Ω^)^312 ω)']]) {
    const r = at(n, l);
    check('F level ' + n + ' under ' + l + ' ω^', r.text === at_ && r.psi === psi, r.text + ' | ' + r.psi);
  }
  // order: countable ordinals (numbers in base 10) are below every term with Ω
  const ord = (c) => (typeof c === 'number' ? inv.veblen.eng.maxOrdInt(c) : P(c.replace(' + …', '')));
  const countable = (t) => !t.length || (t.length === 1 && !t[0].e.length);
  const cmpTree = (a, b) => {
    if (countable(a) && countable(b)) return V.cmp(a.length ? ord(a[0].c) : V.ZERO, b.length ? ord(b[0].c) : V.ZERO);
    for (let i = 0; i < Math.min(a.length, b.length); i++) { const c = cmpTree(a[i].e, b[i].e) || V.cmp(ord(a[i].c), ord(b[i].c)); if (c) return c; }
    return a.length - b.length;
  };
  const cmpRead = (x, y) => {
    const low = Math.min(x.wraps, y.wraps), full = (t) => { let r = t.tree; for (let i = Math.min(t.wraps - low, 40); i > 0; i--) r = [{ e: r, c: 1 }]; return r; };
    return cmpTree(full(x), full(y));
  };
  let prev = null, prevV = null, bad = '', same = 0, count = 0;
  const step = (n, l) => {
    const v = M._atLevel(n, l), r = inv.read(v);
    if (r.kind !== 'level') return;
    if (prev) { const c = cmpRead(prev, r.tree); if (c > 0 && prevV.lt(v)) bad = bad || n + ' under ' + l + ': ' + r.psi.slice(0, 200); if (c === 0 && prevV.lt(v)) same++; }
    prev = r.tree; prevV = v; count++;
  };
  // the same stretch the score page walks from 90 up: the level's log10 in small steps, then one more ω^
  for (const l of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 311, 9e6]) { prev = null; for (let u = 1; u < 10; u += 0.0397) step(Math.pow(10, u), l); step(10, l + 1); step(10.01, l + 1); }
  check('F ' + count + ' readings never go down', !bad, bad);
  check('F and no two numbers share one', same === 0, same + ' shared');
}
console.log('GATE | PASS=' + pass + ' FAIL=' + fail + ' => exit code ' + (fail ? 1 : 0));
process.exitCode = fail ? 1 : 0;
