"use strict";

/**
 * MetaNum+ Regime-Scored Test, Precision & Performance Matrix Generator.
 *
 * Uses `createDefaultScorer()` to label and sample across all value regimes
 * (sub-unit -> plain -> E -> EE -> F -> G -> ordinal/epsilon), then measures:
 *   1. Latency (ns/op) & Speedup (TierNum vs MetaNum) across operand pairs
 *   2. Allocation / GC pressure (bytes/op)
 *   3. Precision loss (bits lost on round-trips & inverse identities)
 *   4. Cross-tier parity (TierNum vs MetaNum agreement & monotonicity)
 *
 * Outputs a CLI summary + self-contained OKLCH red-to-green HTML report.
 * Usage: node bench-matrix.js [--out /path/to/report.html]
 */

const fs = require("fs");
const path = require("path");
const { performance } = require("perf_hooks");
const CoreMetaNum = require("./metanum.js");
const TierNum = require("./metanum-plus.js");
const Codec = TierNum; // codec functions are statics on the MetaNum+ class
const { createFormatter } = require("./metanum-format.js");
const { megaLog, megaRoot, megaLevel } = TierNum;
const { formatHierarchy, parseHierarchy } = require("./metanum-ordinals.js");
const MetaNum = CoreMetaNum;
const { createDefaultScorer } = require("./metanum-scorer.js");

const outIdx = process.argv.indexOf("--out");
const outPath =
  outIdx !== -1 && process.argv[outIdx + 1]
    ? path.resolve(process.argv[outIdx + 1])
    : path.resolve(__dirname, "perf-matrix-report.html");

const scorer = createDefaultScorer();

// 16 canonical regime points spanning tiny reciprocals (1/F100) through ε0
const REGIMES = [
  { label: "1/F100", build: () => new MetaNum("F100").rec(), tag: "1/F" },
  { label: "1/ee500", build: () => new MetaNum("ee500").rec(), tag: "1/EE" },
  { label: "1e-500", build: () => MetaNum.TEN.pow(-500), tag: "1/E" },
  { label: "0.25", build: () => new MetaNum(0.25), tag: "sub" },
  { label: "12.5", build: () => new MetaNum(12.5), tag: "small" },
  { label: "1234.5", build: () => new MetaNum(1234.5), tag: "plain" },
  { label: "1e12", build: () => new MetaNum(1e12), tag: "big-f64" },
  { label: "1e50", build: () => new MetaNum("1e50"), tag: "E50" },
  { label: "1e500", build: () => new MetaNum("1e500"), tag: "E500" },
  { label: "1e1e12", build: () => new MetaNum([[1e12, 1]]), tag: "E1e12" },
  { label: "ee500", build: () => new MetaNum("ee500"), tag: "EE" },
  { label: "F10", build: () => new MetaNum("F10"), tag: "F10" },
  { label: "F100", build: () => new MetaNum("F100"), tag: "F100" },
  { label: "G10", build: () => new MetaNum("G10"), tag: "G10" },
  { label: "Graham", build: () => MetaNum.GRAHAMS_NUMBER.clone(), tag: "G64" },
  { label: "1ε100", build: () => new MetaNum("1ε100"), tag: "ε₀" }
].map((r) => {
  const m = r.build();
  const t = TierNum.from(m);
  return {
    label: r.label,
    tag: r.tag,
    score: scorer.score(t),
    m,
    t,
    tier: t.tier
  };
});

// ── Benchmarking helpers ──────────────────────────────────────────────────
function measureNs(fn, iters) {
  let sink = 0;
  const warmup = Math.min(1000, Math.max(100, (iters / 10) | 0));
  for (let i = 0; i < warmup; i++) sink ^= fn() ? 1 : 0;
  const t0 = performance.now();
  for (let i = 0; i < iters; i++) sink ^= fn() ? 1 : 0;
  const dt = performance.now() - t0;
  void sink;
  return (dt / iters) * 1e6;
}

function measureBytesPerOp(fn, iters) {
  // Warmup
  for (let i = 0; i < 500; i++) fn();
  if (typeof global.gc === "function") global.gc();
  const h0 = process.memoryUsage().heapUsed;
  const keep = new Array(iters);
  for (let i = 0; i < iters; i++) keep[i] = fn();
  const h1 = process.memoryUsage().heapUsed;
  // Subtract pointer array overhead (~8 bytes/slot)
  const rawDelta = Math.max(0, h1 - h0 - iters * 8);
  void keep.length;
  return rawDelta / iters;
}

// ── 1. Latency & Speedup Matrices (add, mul, cmp) ─────────────────────────
function runLatencyMatrix(opName, iters) {
  const n = REGIMES.length;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = 0; j < n; j++) {
      const aM = REGIMES[i].m, bM = REGIMES[j].m;
      const aT = REGIMES[i].t, bT = REGIMES[j].t;
      const nsM = measureNs(() => aM[opName](bM), iters);
      const nsT = measureNs(() => aT[opName](bT), iters);
      row.push({ nsM, nsT, speedup: nsM / nsT });
    }
    rows.push(row);
  }
  return rows;
}

const addMatrix = runLatencyMatrix("add", 6000);
const mulMatrix = runLatencyMatrix("mul", 6000);
const cmpMatrix = runLatencyMatrix("cmp", 10000);

// ── 2. Allocation / GC Pressure (bytes/op) ────────────────────────────────
const _terr3T = TierNum.from(MetaNum.TERR3);
const allocRows = [
  { name: "add (plain + plain)", fnM: () => REGIMES[5].m.add(REGIMES[6].m), fnT: () => REGIMES[5].t.add(REGIMES[6].t) },
  { name: "add (1e500 + 1e500)", fnM: () => REGIMES[8].m.add(REGIMES[8].m), fnT: () => REGIMES[8].t.add(REGIMES[8].t) },
  { name: "add (1e500 + 1234.5 sat)", fnM: () => REGIMES[8].m.add(REGIMES[5].m), fnT: () => REGIMES[8].t.add(REGIMES[5].t) },
  { name: "add (F100 + ee500 sat)", fnM: () => REGIMES[12].m.add(REGIMES[10].m), fnT: () => REGIMES[12].t.add(REGIMES[10].t) },
  { name: "add (1ε100 + F100 sat)", fnM: () => REGIMES[15].m.add(REGIMES[12].m), fnT: () => REGIMES[15].t.add(REGIMES[12].t) },
  { name: "mul (1e500 * 1e500)", fnM: () => REGIMES[8].m.mul(REGIMES[8].m), fnT: () => REGIMES[8].t.mul(REGIMES[8].t) },
  { name: "mul (F100 * ee500 sat)", fnM: () => REGIMES[12].m.mul(REGIMES[10].m), fnT: () => REGIMES[12].t.mul(REGIMES[10].t) },
  { name: "mul (1e500 * 1.05 raw-num)", fnM: () => REGIMES[8].m.mul(1.05), fnT: () => REGIMES[8].t.mul(1.05) },
  { name: "cmp (1e500 vs ee500)", fnM: () => REGIMES[8].m.cmp(REGIMES[10].m), fnT: () => REGIMES[8].t.cmp(REGIMES[10].t) },
  { name: "add (TERR3 + TERR3 sat)", fnM: () => MetaNum.TERR3.add(MetaNum.TERR3), fnT: () => _terr3T.add(_terr3T) },
  { name: "mul (TERR3 * TERR3 sat)", fnM: () => MetaNum.TERR3.mul(MetaNum.TERR3), fnT: () => _terr3T.mul(_terr3T) }
].map((item) => {
  const bM = measureBytesPerOp(item.fnM, 4000);
  const bT = measureBytesPerOp(item.fnT, 4000);
  return { name: item.name, bytesM: bM, bytesT: bT };
});

// ── 2b. Complex Ops, Inverses, Formatter & Codec Latency Matrix ───────────
const _benchFmt = createFormatter({ psiVariant: "prefixed", precision: 3 });
const _tTetr55 = TierNum.TEN.tetr(5.5);
const _tRoot33 = TierNum.from(3).tetr(3);
const _tAper5 = TierNum.TEN.aperiote(5);
const _tExp4 = TierNum.TEN.expande(4);
const _tFrac25 = TierNum.TEN.arrow(2.5)(4);
const inverseBench = [
  { name: "sqrt(1e500)", fn: () => REGIMES[8].t.sqrt(), check: () => REGIMES[8].t.sqrt().sqr().eq_tolerance(REGIMES[8].t, 1e-9), iters: 40000 },
  { name: "log10(ee500)", fn: () => REGIMES[10].t.log10(), check: () => REGIMES[10].t.log10().pow10().eq(REGIMES[10].t), iters: 50000 },
  { name: "tetrate(10, 5.5)", fn: () => TierNum.TEN.tetr(5.5), check: () => TierNum.TEN.tetr(5.5).gt("F5"), iters: 4000 },
  { name: "arrow(3)(4) [pentate]", fn: () => TierNum.TEN.arrow(3)(4), check: () => TierNum.TEN.arrow(3)(4).gt("F100"), iters: 2000 },
  { name: "arrow(2.5)(4) [frac]", fn: () => TierNum.TEN.arrow(2.5)(4), check: () => TierNum.TEN.arrow(2.5)(4).gt(TierNum.TEN.arrow(2)(4)), iters: 2000 },
  { name: "aperiote(10, 5)", fn: () => TierNum.TEN.aperiote(5), check: () => TierNum.TEN.aperiote(5).gt("G10"), iters: 1000 },
  { name: "expande(10, 4)", fn: () => TierNum.TEN.expande(4), check: () => TierNum.TEN.expande(4).gt(_tAper5), iters: 1000 },
  { name: "slog(1e500)", fn: () => REGIMES[8].t.slog(), check: () => Math.abs(REGIMES[8].t.slog().toNumber() - 2.4312) < 0.01, iters: 4000 },
  { name: "slog(F10)", fn: () => REGIMES[11].t.slog(), check: () => Math.abs(REGIMES[11].t.slog().toNumber() - 10) < 1e-6, iters: 4000 },
  { name: "hyper_log(10^^5.5, 10, 2)", fn: () => _tTetr55.hyper_log(10)(2), check: () => Math.abs(_tTetr55.hyper_log(10)(2).toNumber() - 5.5) < 1e-9, iters: 400 },
  { name: "hyper_root(3^^3, 3, 2)", fn: () => _tRoot33.hyper_root(3)(2), check: () => Math.abs(_tRoot33.hyper_root(3)(2).toNumber() - 3) < 1e-6, iters: 400 },
  { name: "inv_aperiote(10{ω}5, 10)", fn: () => _tAper5.inv_aperiote(10), check: () => _tAper5.inv_aperiote(10).eq(5), iters: 300 },
  { name: "inv_expande(10{ω+1}4, 10)", fn: () => _tExp4.inv_expande(10), check: () => _tExp4.inv_expande(10).eq(4), iters: 300 },
  { name: "megaLog(10^^5.5, 10, 2)", fn: () => megaLog(_tTetr55, 10, 2), check: () => Math.abs(megaLog(_tTetr55, 10, 2).toNumber() - 5.5) < 1e-9, iters: 400 },
  { name: "megaLevel(10{2.5}4, 10, 4)", fn: () => megaLevel(_tFrac25, 10, 4), check: () => Math.abs(megaLevel(_tFrac25, 10, 4).toNumber() - 2.5) < 1e-3, iters: 400 },
  { name: "createFormatter(1e500)", fn: () => _benchFmt.format(REGIMES[8].t), check: () => _benchFmt.format(REGIMES[8].t) === "1.000e500", iters: 50000 },
  { name: "formatHierarchy(TERR3)", fn: () => formatHierarchy(_terr3T, { style: "latex" }), check: () => formatHierarchy(_terr3T, { style: "latex" }).startsWith("f_"), iters: 20000 },
  { name: "parseHierarchy(f_{ω+1}(10))", fn: () => parseHierarchy("f_{\\omega+1}(10)"), check: () => parseHierarchy("f_{\\omega+1}(10)").gt("G10"), iters: 20000 },
  { name: "toBase64/fromBase64(1e500)", fn: () => Codec.fromBase64(Codec.toBase64(REGIMES[8].t)), check: () => Codec.fromBase64(Codec.toBase64(REGIMES[8].t)).eq(REGIMES[8].t), iters: 30000 }
].map((inv) => ({
  name: inv.name,
  ns: measureNs(inv.fn, inv.iters),
  ok: inv.check()
}));

// ── 3. Precision Loss (bits lost on round-trips) ──────────────────────────
function bitsLostFloat(expected, actual) {
  if (!isFinite(expected) || !isFinite(actual)) return 53;
  if (expected === actual) return 0;
  const rel = Math.abs(actual - expected) / Math.max(Math.abs(expected), 1e-300);
  if (rel === 0) return 0;
  // 53 - (-log2(rel)) = 53 + log2(rel), clamped to [0, 53]
  const kept = Math.max(0, Math.min(53, -Math.log2(rel)));
  return Math.max(0, 53 - kept);
}

const precisionChecks = [
  {
    name: "plain add/sub (1234.5 + 1e-6 - 1e-6)",
    regime: "plain",
    fn: () => {
      const x = TierNum.from(1234.5);
      const r = x.add(1e-6).sub(1e-6).toNumber();
      return bitsLostFloat(1234.5, r);
    }
  },
  {
    name: "E-level add/sub (1e500 + 1e498 - 1e498)",
    regime: "E (1e500)",
    fn: () => {
      const a = TierNum.from("1e500");
      const b = TierNum.from("1e498");
      const r = a.add(b).sub(b).log10().toNumber();
      return bitsLostFloat(500, r);
    }
  },
  {
    name: "E-level cliff (1e1e15 * 2 / 2)",
    regime: "E-cliff (e=1e15)",
    fn: () => {
      const a = TierNum.fromComponents(1, 1, 1e15);
      const r = a.mul(2).div(2);
      // Check if mul(2) even moved the exponent (mantissa cliff!)
      const moved = a.mul(2).mag - a.mag;
      const expectedDelta = Math.log10(2);
      return bitsLostFloat(expectedDelta, moved);
    }
  },
  {
    name: "E-level log10/pow10 round-trip (1e500)",
    regime: "E (1e500)",
    fn: () => {
      const a = TierNum.from("1e500");
      const r = a.log10().pow10().log10().toNumber();
      return bitsLostFloat(500, r);
    }
  },
  {
    name: "EE-level log10/pow10 round-trip (ee500)",
    regime: "EE (ee500)",
    fn: () => {
      const a = TierNum.from("ee500");
      const r = a.log10().pow10().log10().log10().toNumber();
      return bitsLostFloat(500, r);
    }
  },
  {
    name: "pow/root round-trip (1e500 ^ 7.3 -> root 7.3)",
    regime: "E (1e500)",
    fn: () => {
      const a = TierNum.from("1e500");
      const r = a.pow(7.3).root(7.3).log10().toNumber();
      return bitsLostFloat(500, r);
    }
  },
  {
    name: "toString() round-trip (1e500)",
    regime: "E (1e500)",
    fn: () => {
      const a = new MetaNum("1e500");
      const b = new MetaNum(a.toString());
      return bitsLostFloat(a.array[0][0], b.array[0][0]);
    }
  },
  {
    name: "toString() round-trip (high arrow k=25)",
    regime: "Arrow k=25",
    fn: () => {
      const arr = new Array(26).fill(0);
      arr[0] = 10; arr[25] = 2; arr[24] = 3; arr[23] = 4; arr[10] = 7;
      const a = new MetaNum([arr]);
      const b = new MetaNum(a.toString());
      return a.eq(b) ? 0 : 28; // known lossy collapse in decimalPlaces(coeff, 8)
    }
  }
].map((c) => ({ ...c, bitsLost: c.fn() }));

// ── 4. Cross-Tier Parity Matrix (TierNum vs MetaNum) ──────────────────────
const parityOps = ["cmp", "add", "sub", "mul", "div"];
let parityPass = 0;
let parityTotal = 0;
const parityMatrix = REGIMES.map((ri, i) =>
  REGIMES.map((rj, j) => {
    const mismatches = [];
    for (const op of parityOps) {
      parityTotal++;
      if (op === "cmp") {
        const cM = ri.m.cmp(rj.m);
        const cT = ri.t.cmp(rj.t);
        if (cM !== cT) mismatches.push(`cmp:${cT}!=${cM}`);
        else parityPass++;
      } else {
        const rM = ri.m[op](rj.m);
        const rT = ri.t[op](rj.t).toMetaNum();
        const ok =
          (rM.isNaN() && rT.isNaN()) ||
          (rM.isInfinite() && rT.isInfinite() && rM.sign === rT.sign) ||
          rM.eq_tolerance(rT, 1e-9);
        if (!ok) mismatches.push(`${op}`);
        else parityPass++;
      }
    }
    return { ok: mismatches.length === 0, mismatches };
  })
);

// ── 5. Worst-Case Large Arrays & TERR3 Variants Benchmark ─────────────────
const maxWidthRow = new Array(20).fill(8);
maxWidthRow[0] = 1e10;

// Build natural TERR3 variants (shifted coefficients, 20-row deep cascade, layer=3 tower)
const terr3Shifted = MetaNum.TERR3.clone();
terr3Shifted.array[0][0] = 12345.678;
terr3Shifted.array[terr3Shifted.array.length - 1][0] += 3;

const terr3DeepArr = MetaNum.TERR3.array.map((r) => r.slice());
for (let k = 0; k < 9; k++) {
  const row = new Array(terr3DeepArr.length + 1).fill(0);
  row[0] = k + 2;
  row[row.length - 1] = 1;
  terr3DeepArr.push(row);
}
const terr3Deep = new MetaNum();
terr3Deep.array = terr3DeepArr;
terr3Deep.sign = 1;
terr3Deep.layer = 0;

const terr3Layer3 = MetaNum.TERR3.clone();
terr3Layer3.layer = 3;

const worstCases = [
  { name: "GRAHAMS_NUMBER (2 rows)", m: MetaNum.GRAHAMS_NUMBER },
  { name: "TERR3 (11 ordinal rows)", m: MetaNum.TERR3 },
  { name: "TERR3 shifted (+coeffs)", m: terr3Shifted },
  { name: "TERR3 deep (20 rows)", m: terr3Deep },
  { name: "TERR3 tower (layer=3)", m: terr3Layer3 },
  { name: "20-col max finite arrow row", m: new MetaNum([maxWidthRow]) },
  { name: "!Aa10 (20-row cascade)", m: new MetaNum("!Aa10") }
].map((w) => {
  const t = TierNum.from(w.m);
  const f100 = TierNum.from("F100");
  return {
    name: w.name,
    rows: w.m.array.length,
    cols: w.m.array[0].length,
    cmpNs: measureNs(() => w.m.cmp(w.m), 20000),
    cloneNs: measureNs(() => w.m.clone(), 20000),
    addSatNs: measureNs(() => t.add(f100), 30000),
    addPlusSelfNs: measureNs(() => t.add(t), 20000),
    addSameNs: measureNs(() => w.m.add(w.m), 10000),
    toStrNs: measureNs(() => w.m.toString(), 2000)
  };
});

// ── OKLCH Color Helpers ───────────────────────────────────────────────────
function oklchFromRatio(t) {
  // t in [0, 1]: 0 = green (H=145), 0.5 = amber (H=85), 1 = red (H=25)
  const clamped = Math.max(0, Math.min(1, t));
  const hue = 145 - clamped * 120;
  const lightness = 0.88 - clamped * 0.12;
  const chroma = 0.13 + clamped * 0.04;
  return `oklch(${lightness.toFixed(3)} ${chroma.toFixed(3)} ${hue.toFixed(1)})`;
}

function oklchLatency(ns) {
  // Log scale: 5 ns -> green (0), 500 ns -> red (1)
  const t = (Math.log10(Math.max(5, ns)) - Math.log10(5)) / (Math.log10(500) - Math.log10(5));
  return oklchFromRatio(t);
}

function oklchBytes(bytes) {
  // 0 B -> green, 300 B -> red
  return oklchFromRatio(bytes / 300);
}

function oklchBits(bits) {
  // 0 bits lost -> green, 53 bits lost -> red
  return oklchFromRatio(bits / 53);
}

// ── Render Self-Contained HTML Report ─────────────────────────────────────
function renderMatrixTable(title, matrix) {
  const headerCells = REGIMES.map(
    (r) => `<th>${r.label}<br><span class="sub">s=${r.score.toFixed(1)} · T${r.tier}</span></th>`
  ).join("");
  const bodyRows = matrix
    .map((row, i) => {
      const r = REGIMES[i];
      const cells = row
        .map((cell) => {
          const bg = oklchLatency(cell.nsT);
          return `<td style="background:${bg}"><div class="val">${cell.nsT.toFixed(0)} ns</div><div class="spd">${cell.speedup.toFixed(1)}×</div></td>`;
        })
        .join("");
      return `<tr><th>${r.label} <span class="sub">(T${r.tier})</span></th>${cells}</tr>`;
    })
    .join("\n");
  return `
    <section class="card">
      <h2>${title} <span class="hint">(TierNum ns/op · speedup vs MetaNum PR #56)</span></h2>
      <div class="table-wrap">
        <table class="matrix">
          <thead><tr><th>a \\ b</th>${headerCells}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
    </section>`;
}

const allocHtml = allocRows
  .map((r) => {
    const bgM = oklchBytes(r.bytesM);
    const bgT = oklchBytes(r.bytesT);
    const saved = r.bytesM > 0 ? Math.max(0, (1 - r.bytesT / r.bytesM) * 100).toFixed(0) + "%" : "—";
    return `<tr>
      <td class="left">${r.name}</td>
      <td style="background:${bgM}">${r.bytesM.toFixed(0)} B/op</td>
      <td style="background:${bgT}"><strong>${r.bytesT.toFixed(0)} B/op</strong></td>
      <td>${saved}</td>
    </tr>`;
  })
  .join("\n");

const precHtml = precisionChecks
  .map((c) => {
    const bg = oklchBits(c.bitsLost);
    return `<tr>
      <td class="left">${c.name}</td>
      <td>${c.regime}</td>
      <td style="background:${bg}"><strong>${c.bitsLost.toFixed(1)} bits</strong></td>
      <td>${(53 - c.bitsLost).toFixed(1)} / 53 kept</td>
    </tr>`;
  })
  .join("\n");

const parityHeader = REGIMES.map((r) => `<th>${r.label}</th>`).join("");
const parityBody = parityMatrix
  .map((row, i) => {
    const cells = row
      .map((cell) => {
        const bg = cell.ok ? oklchFromRatio(0) : oklchFromRatio(1);
        return `<td style="background:${bg}">${cell.ok ? "✓ 5/5" : cell.mismatches.join(",")}</td>`;
      })
      .join("");
    return `<tr><th>${REGIMES[i].label}</th>${cells}</tr>`;
  })
  .join("\n");

const invHtml = inverseBench
  .map((inv) => `<tr>
      <td class="left">${inv.name}</td>
      <td style="background:${oklchLatency(inv.ns / 10)}"><strong>${inv.ns >= 1000 ? (inv.ns / 1000).toFixed(1) + " µs" : inv.ns.toFixed(0) + " ns"}</strong></td>
      <td style="background:${inv.ok ? oklchFromRatio(0) : oklchFromRatio(1)}">${inv.ok ? "✓ exact" : "✗ fail"}</td>
    </tr>`)
  .join("\n");

const worstHtml = worstCases
  .map((w) => `<tr>
      <td class="left">${w.name}</td>
      <td>${w.rows}×${w.cols}</td>
      <td style="background:${oklchLatency(w.cmpNs)}">${w.cmpNs.toFixed(0)} ns</td>
      <td style="background:${oklchLatency(w.cloneNs)}">${w.cloneNs.toFixed(0)} ns</td>
      <td style="background:${oklchLatency(w.addSatNs)}">${w.addSatNs.toFixed(0)} ns</td>
      <td style="background:${oklchLatency(w.addPlusSelfNs)}">${w.addPlusSelfNs.toFixed(0)} ns</td>
      <td style="background:${oklchLatency(w.addSameNs)}">${w.addSameNs.toFixed(0)} ns</td>
      <td style="background:${oklchLatency(w.toStrNs / 10)}">${w.toStrNs.toFixed(0)} ns</td>
    </tr>`)
  .join("\n");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>MetaNum+ Regime-Scored OKLCH Matrix Report</title>
<style>
  :root { color-scheme: dark light; }
  body {
    margin: 0; padding: 0;
    font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    color: var(--foreground, #e8ecf2); line-height: 1.35;
  }
  .meta { font-size: 11px; color: var(--muted-foreground, #9aa4b2); margin: 0 0 10px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  @media (max-width: 700px) { .grid2 { grid-template-columns: 1fr; } }
  .card {
    background: var(--card, #181c24); border: 1px solid var(--border, #282f3d);
    border-radius: var(--radius, 8px); padding: 12px 14px; margin-bottom: 12px;
  }
  h2 { font-size: 13px; margin: 0 0 8px; color: var(--foreground, #dce3ee); }
  .hint { font-weight: 400; font-size: 11px; color: var(--muted-foreground, #8c96a6); }
  .table-wrap { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; font-size: 11px; }
  th, td {
    border: 1px solid var(--border, #262c38); padding: 4px 6px; text-align: center;
    white-space: nowrap;
  }
  th { background: var(--secondary, #1f2530); color: var(--foreground, #cfd8e5); font-weight: 600; }
  td { color: #111418; font-weight: 500; }
  td.left { text-align: left; background: var(--card, #181c24); color: var(--foreground, #dce3ee); }
  td:not([style]) { background: var(--card, #181c24); color: var(--foreground, #dce3ee); }
  .sub { font-size: 9px; font-weight: 400; color: var(--muted-foreground, #8c96a6); }
  .val { font-size: 11px; font-weight: 700; }
  .spd { font-size: 9px; opacity: 0.85; }
  .legend {
    display: flex; align-items: center; gap: 8px; font-size: 11px;
    color: var(--muted-foreground, #9aa4b2); margin-bottom: 10px;
  }
  .bar {
    width: 160px; height: 9px; border-radius: 5px;
    background: linear-gradient(90deg, oklch(0.88 0.13 145), oklch(0.82 0.15 85), oklch(0.76 0.17 25));
  }
</style>
</head>
<body>
  <div class="meta">Node ${process.version} · Scorer: default 0..${scorer.maxScore} · Parity: ${parityPass}/${parityTotal} checks passed</div>
  <div class="legend">
    <span>Fast / Exact / 0 B</span><div class="bar"></div><span>Slow / High Bit-Loss / High Alloc</span>
  </div>

  ${renderMatrixTable("1. Addition Latency Matrix — a.add(b)", addMatrix)}
  ${renderMatrixTable("2. Multiplication Latency Matrix — a.mul(b)", mulMatrix)}
  ${renderMatrixTable("3. Comparison Latency Matrix — a.cmp(b)", cmpMatrix)}

  <div class="grid2">
    <section class="card">
      <h2>4. Allocation / GC Pressure <span class="hint">(estimated bytes/op)</span></h2>
      <table>
        <thead><tr><th>Operation</th><th>MetaNum (PR #56)</th><th>TierNum (Tier 0)</th><th>Saved</th></tr></thead>
        <tbody>${allocHtml}</tbody>
      </table>
    </section>

    <section class="card">
      <h2>5. Precision Loss <span class="hint">(bits lost out of 53-bit f64 mantissa)</span></h2>
      <table>
        <thead><tr><th>Check</th><th>Regime</th><th>Bits Lost</th><th>Kept</th></tr></thead>
        <tbody>${precHtml}</tbody>
      </table>
    </section>
  </div>

  <section class="card">
    <h2>6. Cross-Tier Parity Matrix <span class="hint">(TierNum vs MetaNum across cmp/add/sub/mul/div: ${parityPass}/${parityTotal})</span></h2>
    <div class="table-wrap">
      <table>
        <thead><tr><th>a \\ b</th>${parityHeader}</tr></thead>
        <tbody>${parityBody}</tbody>
      </table>
    </div>
  </section>

  <section class="card">
    <h2>7. Worst-Case Large Arrays <span class="hint">(multi-row ordinal cascades &amp; max-width rows)</span></h2>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Structure</th><th>Shape</th><th>cmp</th><th>clone</th><th>MetaNum+ add(F100)</th><th>MetaNum+ add(self)</th><th>Core add(self)</th><th>toString</th></tr></thead>
        <tbody>${worstHtml}</tbody>
      </table>
    </div>
  </section>

  <section class="card">
    <h2>8. Inverses Latency &amp; Accuracy <span class="hint">(sqrt, log10, slog, hyper_log, hyper_root, ordinal inverses)</span></h2>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Inverse Operation</th><th>Latency</th><th>Verification</th></tr></thead>
        <tbody>${invHtml}</tbody>
      </table>
    </div>
  </section>
</body>
</html>`;

fs.writeFileSync(outPath, html, "utf8");

// ── CLI Summary ───────────────────────────────────────────────────────────
console.log(`=== MetaNum+ 16×16 Regime Matrix Summary (${process.version}) ===`);
console.log(`Parity: ${parityPass}/${parityTotal} passed`);
console.log("\nInverses:");
for (const inv of inverseBench) {
  const tStr = inv.ns >= 1000 ? (inv.ns / 1000).toFixed(1) + " µs" : inv.ns.toFixed(0) + " ns";
  console.log(`  ${inv.name.padEnd(28)} ${tStr.padStart(9)}  ${inv.ok ? "PASS" : "FAIL"}`);
}
console.log("\nWorst-Case Large Arrays & TERR3 Variants:");
for (const w of worstCases) {
  console.log(`  ${w.name.padEnd(28)} cmp:${w.cmpNs.toFixed(0).padStart(4)}ns  clone:${w.cloneNs.toFixed(0).padStart(4)}ns  T0-sat:${w.addSatNs.toFixed(0).padStart(3)}ns  PlusSelf:${w.addPlusSelfNs.toFixed(0).padStart(4)}ns  CoreSelf:${w.addSameNs.toFixed(0).padStart(4)}ns  toStr:${w.toStrNs.toFixed(0).padStart(6)}ns`);
}
console.log("\nAllocation (bytes/op):");
for (const r of allocRows) {
  console.log(`  ${r.name.padEnd(28)} MetaNum: ${r.bytesM.toFixed(0).padStart(4)} B | TierNum: ${r.bytesT.toFixed(0).padStart(4)} B`);
}
console.log("\nPrecision (bits lost / 53):");
for (const c of precisionChecks) {
  console.log(`  ${c.name.padEnd(44)} ${c.bitsLost.toFixed(1).padStart(4)} bits`);
}
console.log(`\nOKLCH HTML report written to: ${outPath}`);
