"use strict";

/**
 * Score-ladder performance & sanity sweep across MetaNum+ function subsets.
 *
 * Uses `createBandScorer()` to sample across the full 0..110 value ladder
 * (sub-unit -> plain -> E -> EE -> F -> G -> Aa -> ω -> ω² -> ω^ω -> ε),
 * measuring median/max latency (µs/op) and checking for throws / unexpected NaN.
 *
 * Usage:
 *   node scripts/sweep-perf.js                        # run all subsets
 *   node scripts/sweep-perf.js --only=arith,format    # run only changed subsets
 *   node scripts/sweep-perf.js --list                 # list available subsets
 *   node scripts/sweep-perf.js --budget-ms=100        # warn on single-call outliers
 */

const { performance } = require("perf_hooks");
const M = require("../index.js");

const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith("--only="));
const budgetArg = args.find((a) => a.startsWith("--budget-ms="));
const budgetMs = budgetArg ? Number(budgetArg.split("=")[1]) : 50;

const scorer = M.createBandScorer();
const SCORES = [0.5, 2, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 109.5];
const LADDER = [
  { label: "1e-200", v: M.TEN.pow(-200) },
  { label: "0.25", v: M(0.25) },
  ...SCORES.map((s) => ({ label: "s" + s, v: scorer.fromScore(s) }))
];
const MID = LADDER.filter((_, i) => i >= 2 && i <= 14); // plain..G for inverses/towers

const fmtAuto = M.createFormatter();
const fmtLetter = M.createFormatter({ notation: "letter" });
const fmtBeaf = M.createFormatter({ notation: "beaf" });
const fmtOmega = M.createFormatter({ layers: "omega" });
const fmtHH = M.createFormatter({ notation: "hh" });
const fmtFGH = M.createFormatter({ notation: "fgh" });

const SUBSETS = {
  arith: [
    ["add", (v) => v.add(v)],
    ["sub", (v) => v.sub(M(1))],
    ["mul", (v) => v.mul(v)],
    ["div", (v) => v.div(M(3))],
    ["cmp", (v) => v.cmp(M(1e100))],
    ["pow(2.5)", (v) => v.pow(2.5)],
    ["mod(17)", (v) => v.mod(17)]
  ],
  elem: [
    ["log10", (v) => v.log10()],
    ["ln", (v) => v.ln()],
    ["exp", (v) => v.exp()],
    ["sqrt", (v) => v.sqrt()],
    ["cbrt", (v) => v.cbrt()],
    ["root(3)", (v) => v.root(3)],
    ["rec", (v) => v.rec()],
    ["floor", (v) => v.floor()]
  ],
  towers: [
    ["tetr(3.5)", (v) => v.tetr(3.5)],
    ["slog(10)", (v) => v.slog(10)],
    ["pentate(3)", (v) => v.pentate(3)],
    ["arrow(4)(3)", (v) => v.arrow(4)(3)],
    ["layeradd(1.5)", (v) => v.layeradd(1.5)]
  ],
  ordinal: [
    ["aperiote(4)", (v) => v.aperiote(4)],
    ["expande(3)", (v) => v.expande(3)],
    ["iterate(3)", (v) => v.iterate(3)],
    ["epsilonate(5)", (v) => v.epsilonate(5)]
  ],
  format: [
    ["format(auto)", (v) => fmtAuto.format(v)],
    ["format(letter)", (v) => fmtLetter.format(v)],
    ["format(beaf)", (v) => fmtBeaf.format(v)],
    ["format(omega)", (v) => fmtOmega.format(v)],
    ["x.format()", (v) => v.format()]
  ],
  parse: [
    ["parse(auto)", (v) => fmtAuto.parse(fmtAuto.format(v))],
    ["parse(beaf)", (v) => fmtBeaf.parse(fmtBeaf.format(v))],
    ["parse(omega)", (v) => fmtOmega.parse(fmtOmega.format(v))],
    ["fromString(toString)", (v) => M.fromString(v.toString())]
  ],
  hardy: [
    ["readHardy", (v) => M.readHardy(v)],
    ["format(hh)", (v) => fmtHH.format(v)],
    ["format(fgh)", (v) => fmtFGH.format(v)],
    ["parse(hh)", (v) => fmtHH.parse(fmtHH.format(v))]
  ],
  codec: [
    ["canonical", (v) => M.fromCanonicalString(M.toCanonicalString(v))],
    ["binary", (v) => M.fromBinary(M.toBinary(v))],
    ["base64", (v) => M.fromBase64(M.toBase64(v))],
    ["json", (v) => M.fromJSON(JSON.stringify(v))]
  ],
  inverse: [
    ["megaLog(10,2)", (v) => M.megaLog(v, 10, 2)],
    ["megaLog(10,3)", (v) => M.megaLog(v, 10, 3)],
    ["toRank", (v) => v.toRank()]
  ],
  scorer: [
    ["score", (v) => scorer.score(v)],
    ["fromScore(score)", (v) => scorer.fromScore(scorer.score(v))]
  ]
};

if (args.includes("--list")) {
  console.log("Available subsets:", Object.keys(SUBSETS).join(", "));
  process.exit(0);
}

const wanted = onlyArg
  ? onlyArg.split("=")[1].split(",").map((s) => s.trim()).filter(Boolean)
  : Object.keys(SUBSETS);

for (const name of wanted) {
  if (!SUBSETS[name]) {
    console.error("Unknown subset:", name, "| available:", Object.keys(SUBSETS).join(", "));
    process.exit(2);
  }
}

let failures = 0;
let slowCount = 0;

for (const subset of wanted) {
  const ops = SUBSETS[subset];
  const sample = subset === "towers" || subset === "ordinal" || subset === "inverse" ? MID : LADDER;
  console.log(`\n=== ${subset} (${sample.length} ladder points) ===`);
  for (const [opName, fn] of ops) {
    const times = [];
    let maxMs = 0, maxAt = "", errMsg = null;
    for (const pt of sample) {
      const t0 = performance.now();
      try {
        const res = fn(pt.v);
        const dt = performance.now() - t0;
        times.push(dt);
        if (dt > maxMs) { maxMs = dt; maxAt = pt.label; }
        if (res && typeof res.isNaN === "function" && res.isNaN() && subset !== "inverse" && opName !== "slog(10)") {
          errMsg = `NaN at ${pt.label}`;
        }
      } catch (e) {
        errMsg = `THREW at ${pt.label}: ${e.message}`;
        break;
      }
    }
    times.sort((a, b) => a - b);
    const medUs = times.length ? (times[Math.floor(times.length / 2)] * 1000).toFixed(1) : "—";
    const maxUs = (maxMs * 1000).toFixed(1);
    const slow = maxMs > budgetMs;
    if (slow) slowCount++;
    if (errMsg) failures++;
    const tag = errMsg ? `FAIL (${errMsg})` : slow ? `SLOW (>${budgetMs}ms at ${maxAt})` : "ok";
    console.log(`  ${opName.padEnd(20)} med=${medUs.padStart(8)} µs  max=${maxUs.padStart(9)} µs (${maxAt.padEnd(6)})  ${tag}`);
  }
}

console.log(`\nSWEEP | subsets=${wanted.length} failures=${failures} slow=${slowCount} (budget=${budgetMs}ms)`);
process.exit(failures ? 1 : 0);
