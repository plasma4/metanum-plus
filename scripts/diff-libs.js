"use strict";
// Differential test: break_eternity.js vs OmegaNum on the operations games use, with
// MetaNum+ (no compat layer) and plain JS as tie-breakers. Values within
// break_eternity's range only (OmegaNum's results past tetration are skipped).
// Fractional-height operations use break_eternity's linear mode, OmegaNum's rule.
//
//   npm install                            # both libraries are pinned devDependencies
//   node scripts/diff-libs.js              # table
//   EX=1 node scripts/diff-libs.js         # with examples
//   N=2000 SEED=7 REL=1e-12 node scripts/diff-libs.js
//
// Columns: "conv" counts known convention differences (x/0, log 0); "BE right" / "Ω right"
// say which library matches the reference (plain JS when every input is a double, else
// MetaNum+); "neither" means both differ from it. Read the examples before filing anything.
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const m = { exports: {} };
const beFile = path.join(path.dirname(require.resolve("break_eternity.js")), "break_eternity.cjs.js");
new Function("module", "exports", "require", fs.readFileSync(beFile, "utf8"))(m, m.exports, require);
const B = m.exports.default || m.exports;
const O = require("omega_num.js");
const M = require(path.join(ROOT, "metanum-plus.js"));

let seed = +(process.env.SEED || 12345);
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = (a) => a[Math.floor(rnd() * a.length)];

// ── canonical form: {kind, sign, layer, mag} ──
const LOGMAX = Math.log10(9e15);
function canon(sign, layer, mag) {
  if (Number.isNaN(mag) || Number.isNaN(layer)) return { kind: "nan" };
  if (!Number.isFinite(mag) || !Number.isFinite(layer)) return { kind: "inf", sign };
  if (sign === 0 || mag === 0) return { kind: "num", sign: 0, layer: 0, mag: 0 };
  while (mag >= 9e15) { mag = Math.log10(mag); layer++; }
  while (layer > 0 && mag < LOGMAX) { mag = Math.pow(10, mag); layer--; }
  return { kind: "num", sign, layer, mag };
}
function fromB(x) {
  if (!(x instanceof B)) return { kind: "raw", v: x };
  if (Number.isNaN(x.mag) || Number.isNaN(x.layer)) return { kind: "nan" };
  if (!Number.isFinite(x.mag)) return { kind: "inf", sign: x.sign };
  if (x.layer >= 1 && x.mag < 0) { // below 1
    const v = x.toNumber();
    if (Math.abs(v) < 1e-300) return { kind: "tiny" };
    return canon(Math.sign(v), 0, Math.abs(v));
  }
  return canon(x.sign, x.layer, x.mag);
}
function fromO(x) {
  if (!(x instanceof O)) return { kind: "raw", v: x };
  const a = x.array;
  if (a.some((v) => Number.isNaN(v))) return { kind: "nan" };
  if (a.some((v) => v === Infinity)) return { kind: "inf", sign: x.sign };
  for (let i = 2; i < a.length; i++) if (a[i]) return { kind: "beyond" };
  if (a.length === 1 && a[0] !== 0 && Math.abs(a[0]) < 1e-300) return { kind: "tiny" };
  return canon(a[0] === 0 ? 0 : x.sign, a[1] || 0, a[0]);
}
function fromM(x) {
  if (!(x instanceof M)) return { kind: "raw", v: x };
  if (x.isNaN()) return { kind: "nan" };
  if (!x.isFinite()) return { kind: "inf", sign: x.sign > 0 ? 1 : -1 };
  if (x.tier !== 0) return { kind: "beyond" };
  if (x.eLayer === 1 && x.mag < 0) {
    const v = x.toNumber();
    if (Math.abs(v) < 1e-300) return { kind: "tiny" };
    return canon(Math.sign(v), 0, Math.abs(v));
  }
  return canon(x.sign, x.eLayer, x.mag);
}
function same(a, b, rel) {
  if (a.kind === "raw" || b.kind === "raw") return a.v === b.v || (typeof a.v === "number" && typeof b.v === "number" && Math.abs(a.v - b.v) <= rel * Math.max(1, Math.abs(a.v)));
  if (a.kind !== b.kind) return false;
  if (a.kind === "nan" || a.kind === "tiny" || a.kind === "beyond") return true;
  if (a.kind === "inf") return a.sign === b.sign;
  if (a.sign !== b.sign) return false;
  if (a.layer !== b.layer) {
    // rounding across the 9e15 boundary
    if (Math.abs(a.layer - b.layer) !== 1) return false;
    const lo = a.layer < b.layer ? a : b, hi = a.layer < b.layer ? b : a;
    return Math.abs(Math.log10(lo.mag) - hi.mag) <= rel * Math.max(1, hi.mag);
  }
  return Math.abs(a.mag - b.mag) <= rel * Math.max(1, Math.abs(a.mag));
}
function show(c) {
  if (c.kind === "raw") return String(c.v);
  if (c.kind !== "num") return c.kind + (c.kind === "inf" ? (c.sign < 0 ? "-" : "+") : "");
  return (c.sign < 0 ? "-" : "") + (c.layer ? "(10^)^" + c.layer + " " : "") + c.mag;
}

// ── inputs ──
function genStr() {
  const r = rnd();
  const sgn = rnd() < 0.15 ? "-" : "";
  if (r < 0.15) return sgn + pick(["0", "1", "2", "10", "0.5", "3", "100"]);
  if (r < 0.35) return sgn + String(Math.floor(rnd() * 1000));
  if (r < 0.5) return sgn + String(rnd() * 100);
  if (r < 0.6) return sgn + String(Math.pow(10, -rnd() * 300)); // below 1
  if (r < 0.75) return sgn + (1 + rnd() * 8).toFixed(3) + "e" + Math.floor(20 + rnd() * 300);
  if (r < 0.88) return sgn + (1 + rnd() * 8).toFixed(3) + "e" + Math.floor(300 + rnd() * 1e6);
  const k = 2 + Math.floor(rnd() * 6);
  return sgn + "e".repeat(k) + (2 + rnd() * 300).toFixed(4);
}
const read = {
  B: (s) => new B(s),
  O: (s) => { // OmegaNum reads "1e500" and "ee5"; feed e-towers in its own form
    const mt = /^(-?)(e+)(.*)$/.exec(s);
    if (mt) return O.fromArray([+mt[3], mt[2].length], mt[1] ? -1 : 1);
    return new O(s);
  },
  M: (s) => new M(s),
};

// ── operations: name, arity spec, call per library ──
const L = { B, O, M };
const small = () => pick([0, 1, 2, 3, 0.5, 1.5, 2.5, 10, -1, -0.5, 1 / 3, 100, 7.25]);
const height = () => pick([0, 1, 2, 3, 0.5, 1.5, 2.5, 3.7, 5.2, 10, 0.25, -0.5]);
const ops = [
  ["add", 2, (x, y) => x.add(y)],
  ["sub", 2, (x, y) => x.sub(y)],
  ["mul", 2, (x, y) => x.mul(y)],
  ["div", 2, (x, y) => x.div(y)],
  ["pow (number exp)", "xn", (x, n) => x.pow(n)],
  ["pow", 2, (x, y) => x.pow(y)],
  ["root", "xn", (x, n) => x.root(n)],
  ["cmp", 2, (x, y) => x.cmp(y)],
  ["max", 2, (x, y) => x.max(y)],
  ["mod", 2, (x, y, lib) => (lib === "B" ? x.mod(y) : x.mod(y))],
  ["logBase", 2, (x, y, lib) => (lib === "B" ? x.log(y) : x.logBase(y))],
  ["neg", 1, (x) => x.neg()],
  ["abs", 1, (x) => x.abs()],
  ["rec", 1, (x, _, lib) => (lib === "B" ? x.recip() : x.rec())],
  ["floor", 1, (x) => x.floor()],
  ["ceil", 1, (x) => x.ceil()],
  ["round", 1, (x) => x.round()],
  ["sqrt", 1, (x) => x.sqrt()],
  ["cbrt", 1, (x) => x.cbrt()],
  ["log10", 1, (x) => x.log10()],
  ["ln", 1, (x) => x.ln()],
  ["exp", 1, (x) => x.exp()],
  ["gamma", 1, (x) => x.gamma()],
  ["factorial", 1, (x, _, lib) => (lib === "B" ? x.factorial() : lib === "O" ? x.fact() : x.fact())],
  ["lambertw", 1, (x) => x.lambertw()],
  ["slog (linear)", 1, (x, _, lib) => (lib === "B" ? x.slog(10, 100, true) : x.slog(10))],
  ["tetr 10^^h (linear)", "h", (h, _, lib) => (lib === "B" ? B.tetrate(10, h, 1, true) : lib === "O" ? O.tetr(10, h) : M(10).tetrate(h))],
  ["tetr x^^h (linear)", "xh", (x, h, lib) => (lib === "B" ? x.tetrate(h, 1, true) : lib === "O" ? x.tetr(h) : x.tetrate(h))],
  ["layeradd10 (linear)", "xh", (x, h, lib) => (lib === "B" ? x.layeradd10(h, true) : x.layeradd10(h))],
  ["iteratedlog base 10 (linear)", "xh", (x, h, lib) => (lib === "B" ? x.iteratedlog(10, h, true) : lib === "O" ? x.iteratedlog(10, h) : x.iteratedlog(10, h))],
  ["ssqrt", 1, (x, _, lib) => (lib === "B" ? x.ssqrt() : x.ssqrt())],
  ["linear_sroot 3", 1, (x, _, lib) => (lib === "B" ? x.linear_sroot(3) : x.linear_sroot(3))],
];

function arg(lib, v) { return typeof v === "string" ? read[lib](v) : v; }
function run(op, a1, a2, lib) {
  try {
    const [, arity, fn] = op;
    if (arity === 1) return fn(arg(lib, a1), undefined, lib);
    if (arity === 2) return fn(arg(lib, a1), arg(lib, a2), lib);
    if (arity === "xn" || arity === "xh") return fn(arg(lib, a1), a2, lib);
    if (arity === "h") return fn(a1, undefined, lib);
  } catch (e) { return { threw: e.message.slice(0, 60) }; }
}
function conv(lib, r) {
  if (r && r.threw) return { kind: "threw", v: r.threw };
  if (typeof r === "number") return { kind: "raw", v: r };
  return lib === "B" ? fromB(r) : lib === "O" ? fromO(r) : fromM(r);
}

// Plain-JS answer when every input is a double (|v| < 1e300) and the op has a Math form.
const JS = {
  add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, div: (a, b) => a / b,
  "pow (number exp)": (a, n) => Math.pow(a, n), pow: (a, b) => Math.pow(a, b), mod: (a, b) => a % b,
  sqrt: (a) => Math.sqrt(a), cbrt: (a) => Math.cbrt(a), log10: (a) => Math.log10(a), ln: (a) => Math.log(a),
  exp: (a) => Math.exp(a), floor: Math.floor, ceil: Math.ceil, logBase: (a, b) => Math.log(a) / Math.log(b),
};
function jsRef(op, a1, a2) {
  const f = JS[op[0]]; if (!f) return null;
  const x = Number(a1), y = a2 === undefined ? undefined : Number(a2);
  if (!(Math.abs(x) < 1e300) || (y !== undefined && !(Math.abs(y) < 1e300))) return null;
  if (typeof a1 === "string" && /e{2,}/.test(a1)) return null;
  if (typeof a2 === "string" && /e{2,}/.test(a2)) return null;
  const v = f(x, y);
  if (Number.isNaN(v)) return { kind: "nan" };
  if (!Number.isFinite(v)) return null; // overflowed a double: no plain-JS answer
  if (v !== 0 && Math.abs(v) < 1e-300) return { kind: "tiny" };
  return canon(Math.sign(v), 0, Math.abs(v));
}
// Known convention differences, counted apart from bugs
function convention(op, a1, a2, cb, co) {
  if (op[0] === "div" && Number(a2) === 0) return "x/0: BE NaN, Ω ±Infinity";
  if ((op[0] === "log10" || op[0] === "ln") && Number(a1) === 0) return "log(0): BE NaN, Ω -Infinity";
  if (op[0] === "logBase" && (co.kind === "num" && co.mag === 0)) return "Ω underflows tiny results to 0";
  return null;
}

const N = +(process.env.N || 1500), REL = +(process.env.REL || 1e-9);
const report = {};
for (const op of ops) {
  const r = (report[op[0]] = { n: 0, agree: 0, onlyB: 0, onlyO: 0, neither: 0, conv: 0, convWhy: new Set(), ex: { onlyB: [], onlyO: [], neither: [] } });
  for (let i = 0; i < N; i++) {
    const arity = op[1];
    const a1 = arity === "h" ? height() : genStr();
    const a2 = arity === 2 ? genStr() : arity === "xn" ? small() : arity === "xh" ? height() : undefined;
    const cb = conv("B", run(op, a1, a2, "B")), co = conv("O", run(op, a1, a2, "O")), cm = conv("M", run(op, a1, a2, "M"));
    if (cb.kind === "beyond" || co.kind === "beyond" || cb.kind === "tiny" || co.kind === "tiny") continue;
    r.n++;
    const eq = (a, b) => (a.kind === "threw" || b.kind === "threw") ? a.kind === b.kind : same(a, b, REL);
    if (eq(cb, co)) { r.agree++; continue; }
    // tie-break with MetaNum+; for plain double inputs and outputs, MetaNum+ matched plain JS in earlier runs
    const why = convention(op, a1, a2, cb, co);
    if (why) { r.conv++; r.convWhy.add(why); continue; }
    const ref = jsRef(op, a1, a2) || cm;
    const bm = eq(cb, ref), om = eq(co, ref);
    const key = bm && !om ? "onlyB" : om && !bm ? "onlyO" : "neither";
    r[key]++;
    if (r.ex[key].length < 4) r.ex[key].push(`${op[0]}(${a1}${a2 !== undefined ? ", " + a2 : ""}): BE=${cb.kind === "threw" ? "threw " + cb.v : show(cb)} | Omega=${co.kind === "threw" ? "threw " + co.v : show(co)} | ref=${show(ref)}${jsRef(op, a1, a2) ? " (JS)" : " (MN+)"}`);
  }
}
console.log(`seed ${process.env.SEED || 12345}, ${N} cases per op, rel tol ${REL}`);
console.log("op".padEnd(30), "n".padStart(5), "agree".padStart(6), "conv".padStart(5), "BE right".padStart(9), "Ω right".padStart(8), "neither".padStart(8));
for (const [k, r] of Object.entries(report)) console.log(k.padEnd(30), String(r.n).padStart(5), String(r.agree).padStart(6), String(r.conv).padStart(5), String(r.onlyB).padStart(9), String(r.onlyO).padStart(8), String(r.neither).padStart(8), [...r.convWhy].join("; "));
if (process.env.EX) for (const [k, r] of Object.entries(report)) for (const t of ["onlyO", "onlyB", "neither"]) for (const e of r.ex[t]) console.log(`[${t === "onlyB" ? "BE right" : t === "onlyO" ? "Omega right" : "neither"}] ${e}`);
