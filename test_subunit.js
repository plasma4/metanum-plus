"use strict";
// Sub-unit arithmetic truths, run against both the core (metanum.js) and MetaNum+ (index.js).
//
// T = 1/H for a chain of huge values H, each far above the previous one
// (F5, F100, G5, 10{30}5, 10{ω+1}3, an ε₀-level value), and p a plain number.
// At these sizes the answers are known without computing anything:
//   p + T = p      p · T = T      p / T = H      T / p = T      T · T' = the smaller
//   p^T = 1        T^p = T        exp(T) = 1     sqrt(T) = T    T mod p = T    …
// 1,455 facts per build. Base MetaNum 2.2.1 gets 574 of them wrong.
//
//   node test_subunit.js            summary per build
//   node test_subunit.js --verbose  also list every failure
const VERBOSE = process.argv.indexOf("--verbose") !== -1;
const C = require("./metanum.js");

function adapter(kind) {
  const lib = kind === "core" ? C : require("./index.js");
  const L = { kind, K: lib, isNum: v => v instanceof lib };
  L.toCore = kind === "core" ? (v => v) : (v => v.toCore());
  L.mk = e => kind === "core" ? lib.fromJSON(JSON.parse(JSON.stringify(e.json))) : lib.fromCore(C.fromJSON(JSON.parse(JSON.stringify(e.json))));
  L.n = x => kind === "core" ? lib(x) : lib.from(x);
  L.canon = v => {
    if (L.isNum(v)) { const c = L.toCore(v); if (c.isNaN()) return "NaN"; if (c.isInfinite()) return (c.sign < 0 ? "-" : "") + "Infinity"; return JSON.stringify({ s: c.sign, a: c.array, l: c.layer }); }
    return typeof v + ":" + String(v);
  };
  return L;
}

function run(kind) {
const L = adapter(kind);
const J = m => JSON.parse(JSON.stringify({ sign: m.sign, array: m.array, layer: m.layer }));
const chain = [["F5", C("F5")], ["F100", C("F100")], ["G5", C("G5")], ["10{30}5", C(10).arrow(30)(5)], ["expande(3)", C(10).expande(3)], ["eps(5)", C(10).epsilonate(5)]].map(([n, m]) => ({ n, j: J(m) }));
const mk = (j, sign) => L.mk({ json: { sign, array: j.array, layer: j.layer } });
const H = (h, neg) => mk(h.j, neg ? -1 : 1), T = (h, neg) => mk(h.j, neg ? -2 : 2), n = x => L.n(x);
const fails = []; let checks = 0;
const show = v => { try { return L.isNum(v) ? L.canon(v).slice(0, 80) : String(v); } catch (e) { return "?"; } };
function is(id, got, want) { checks++; let g, w; try { g = got(); w = typeof want === "function" ? want() : want; } catch (e) { fails.push([id, "THROW " + String(e.message).slice(0, 60)]); return; }
  let ok; if (typeof w === "number" || typeof w === "boolean") ok = g === w; else { ok = L.canon(g) === L.canon(w); if (!ok) { try { ok = g.eq(w) === true && w.eq(g) === true; } catch (e) { ok = false; } } }
  if (!ok) fails.push([id, "got " + show(g) + " want " + show(w)]); }
const ps = [2, 0.5, 1e20, 1e-20, 7.25];
for (const h of chain) {
  const t = () => T(h), hh = () => H(h), nt = () => T(h, true), nh = () => H(h, true), N = h.n;
  is(`rec(1/${N})`, () => t().rec(), hh); is(`rec(${N})`, () => hh().rec(), t); is(`rec(-1/${N})`, () => nt().rec(), nh); is(`neg(1/${N})`, () => t().neg(), nt); is(`abs(-1/${N})`, () => nt().abs(), t);
  is(`exp(1/${N})`, () => t().exp(), () => n(1)); is(`sqrt(1/${N})`, () => t().sqrt(), t); is(`cbrt(1/${N})`, () => t().cbrt(), t);
  is(`floor(1/${N})`, () => t().floor(), () => n(0)); is(`ceil(1/${N})`, () => t().ceil(), () => n(1)); is(`round(1/${N})`, () => t().round(), () => n(0));
  is(`floor(-1/${N})`, () => nt().floor(), () => n(-1)); is(`ceil(-1/${N})`, () => nt().ceil(), () => n(0)); is(`isint(1/${N})`, () => t().isint(), false);
  is(`cmp(1/${N},0)`, () => t().cmp(n(0)), 1); is(`cmp(-1/${N},0)`, () => nt().cmp(n(0)), -1); is(`cmp(1/${N},1e-300)`, () => t().cmp(n(1e-300)), -1); is(`cmp(1/${N},1/${N})`, () => t().cmp(t()), 0); is(`cmp(-1/${N},-1e-300)`, () => nt().cmp(n(-1e-300)), 1);
  is(`log10(1/${N})<-1e300`, () => t().log10().cmp(n(-1e300)), -1); is(`toNumber(1/${N})`, () => t().toNumber(), 0);
  is(`1/${N} + 1/${N}`, () => t().add(t()), t); is(`1/${N} - 1/${N}`, () => t().sub(t()), () => n(0)); is(`1/${N} * 1/${N}`, () => t().mul(t()), t); is(`1/${N} / 1/${N}`, () => t().div(t()), () => n(1));
  is(`${N} * 1/${N}`, () => hh().mul(t()), () => n(1)); is(`${N} + 1/${N}`, () => hh().add(t()), hh); is(`${N} - 1/${N}`, () => hh().sub(t()), hh); is(`1/${N} - ${N}`, () => t().sub(hh()), nh); is(`${N} / 1/${N}`, () => hh().div(t()), hh); is(`1/${N} / ${N}`, () => t().div(hh()), t);
  is(`(1/${N})^(1/${N})`, () => t().pow(t()), () => n(1)); is(`${N}^(1/${N})`, () => hh().pow(t()), () => n(1)); is(`(1/${N})^-1`, () => t().pow(n(-1)), hh); is(`${N}^-1`, () => hh().pow(n(-1)), t);
  is(`1/${N} mod ${N}`, () => t().mod(hh()), t); is(`${N} mod 1/${N}`, () => hh().mod(t()).abs().cmp(t()) < 0, true);
  is(`1/${N} * 0`, () => t().mul(n(0)), () => n(0)); is(`0 * 1/${N}`, () => n(0).mul(t()), () => n(0)); is(`0 / 1/${N}`, () => n(0).div(t()), () => n(0)); is(`0 / ${N}`, () => n(0).div(hh()), () => n(0)); is(`0 + 1/${N}`, () => n(0).add(t()), t); is(`1/${N} ^ 0`, () => t().pow(n(0)), () => n(1)); is(`0 ^ 1/${N}`, () => n(0).pow(t()), () => n(0));
  for (const p of ps) {
    const P = () => n(p), NP = () => n(-p);
    is(`${p} + 1/${N}`, () => P().add(t()), P); is(`1/${N} + ${p}`, () => t().add(P()), P); is(`${p} - 1/${N}`, () => P().sub(t()), P); is(`1/${N} - ${p}`, () => t().sub(P()), NP); is(`${p} + -1/${N}`, () => P().add(nt()), P);
    is(`${p} * 1/${N}`, () => P().mul(t()), t); is(`1/${N} * ${p}`, () => t().mul(P()), t); is(`-${p} * 1/${N}`, () => NP().mul(t()), nt); is(`-${p} * -1/${N}`, () => NP().mul(nt()), t);
    is(`1/${N} / ${p}`, () => t().div(P()), t); is(`${p} / 1/${N}`, () => P().div(t()), hh); is(`-${p} / 1/${N}`, () => NP().div(t()), nh); is(`${p} / ${N}`, () => P().div(hh()), t); is(`${N} / ${p}`, () => hh().div(P()), hh); is(`${N} * ${p}`, () => hh().mul(P()), hh);
    is(`${p} ^ 1/${N}`, () => P().pow(t()), () => n(1)); is(`${p} ^ -1/${N}`, () => P().pow(nt()), () => n(1));
    if (p !== 1e-20) { is(`(1/${N}) ^ ${p}`, () => t().pow(P()), t); is(`(1/${N}) ^ -${p}`, () => t().pow(NP()), hh); is(`${N} ^ -${p}`, () => hh().pow(NP()), t); is(`${N} ^ ${p}`, () => hh().pow(P()), hh); }
    is(`1/${N} mod ${p}`, () => t().mod(P()), t); is(`${p} mod 1/${N}`, () => P().mod(t()).abs().cmp(t()) < 0, true);
    is(`cmp(1/${N},${p})`, () => t().cmp(P()), -1); is(`cmp(${p},1/${N})`, () => P().cmp(t()), 1); is(`max(1/${N},${p})`, () => t().max(P()), P); is(`min(1/${N},${p})`, () => t().min(P()), t);
    is(`logBase(${N}, ${p}) huge`, () => hh().logBase(P()).abs().cmp(n(1e300)) > 0, true);
  }
}
for (let i = 0; i < chain.length; i++) for (let k = i + 1; k < chain.length; k++) {
  const a = chain[i], b = chain[k]; const A = a.n, B = b.n; // Ha << Hb, Ta >> Tb
  is(`1/${A} + 1/${B}`, () => T(a).add(T(b)), () => T(a)); is(`1/${B} + 1/${A}`, () => T(b).add(T(a)), () => T(a)); is(`1/${A} - 1/${B}`, () => T(a).sub(T(b)), () => T(a)); is(`1/${B} - 1/${A}`, () => T(b).sub(T(a)), () => T(a, true));
  is(`-1/${A} + 1/${B}`, () => T(a, true).add(T(b)), () => T(a, true)); is(`1/${B} + -1/${A}`, () => T(b).add(T(a, true)), () => T(a, true));
  is(`1/${A} * 1/${B}`, () => T(a).mul(T(b)), () => T(b)); is(`1/${B} * 1/${A}`, () => T(b).mul(T(a)), () => T(b)); is(`1/${A} / 1/${B}`, () => T(a).div(T(b)), () => H(b)); is(`1/${B} / 1/${A}`, () => T(b).div(T(a)), () => T(b));
  is(`${A} * 1/${B}`, () => H(a).mul(T(b)), () => T(b)); is(`1/${B} * ${A}`, () => T(b).mul(H(a)), () => T(b)); is(`${B} * 1/${A}`, () => H(b).mul(T(a)), () => H(b)); is(`${A} / ${B}`, () => H(a).div(H(b)), () => T(b)); is(`${B} / ${A}`, () => H(b).div(H(a)), () => H(b));
  is(`${A} + 1/${B}`, () => H(a).add(T(b)), () => H(a)); is(`1/${A} - ${B}`, () => T(a).sub(H(b)), () => H(b, true)); is(`${A} / 1/${B}`, () => H(a).div(T(b)), () => H(b)); is(`1/${A} / ${B}`, () => T(a).div(H(b)), () => T(b));
  is(`cmp(1/${A},1/${B})`, () => T(a).cmp(T(b)), 1); is(`cmp(-1/${A},-1/${B})`, () => T(a, true).cmp(T(b, true)), -1); is(`max(1/${A},1/${B})`, () => T(a).max(T(b)), () => T(a));
  is(`(1/${A})^(1/${B})`, () => T(a).pow(T(b)), () => n(1)); is(`${A}^(1/${B})`, () => H(a).pow(T(b)), () => n(1)); is(`${B}^(1/${A})`, () => H(b).pow(T(a)), () => H(b));
}
  return { checks, fails };
}

let failed = 0;
for (const kind of ["core", "plus"]) {
  const r = run(kind);
  console.log("Sub-unit truths (" + kind + "): " + (r.checks - r.fails.length) + " passed, " + r.fails.length + " failed");
  if (r.fails.length) { failed += r.fails.length; (VERBOSE ? r.fails : r.fails.slice(0, 10)).forEach(f => console.log("  FAIL | " + f[0] + " | " + f[1])); }
}
if (failed) process.exit(1);
