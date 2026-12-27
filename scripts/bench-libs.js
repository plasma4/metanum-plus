"use strict";
// Speed comparison behind the README's "Speed" section: MetaNum+, core MetaNum,
// break_eternity.js and OmegaNum on the same operations. Each library runs in its own
// process (V8 shares type feedback between closures from one source location, so
// running them side by side skews the later ones); each figure is the median of 9 runs.
//
//   npm install                            # both libraries are pinned devDependencies
//   node scripts/bench-libs.js
const path = require("path");
const fs = require("fs");
const { execFileSync } = require("child_process");
const root = path.join(__dirname, "..");

function load(lib) {
  if (lib === "plus") return require(path.join(root, "metanum-plus.js"));
  if (lib === "core") return require(path.join(root, "metanum.js"));
  if (lib === "omega_num.js") return require("omega_num.js");
  // break_eternity.js 2.x ships a CommonJS build under "type": "module", which
  // require() cannot load on current Node; evaluate the file as CommonJS instead.
  const file = path.join(path.dirname(require.resolve("break_eternity.js")), "break_eternity.cjs.js");
  const mod = { exports: {} };
  new Function("module", "exports", "require", fs.readFileSync(file, "utf8"))(mod, mod.exports, require);
  return mod.exports.default || mod.exports;
}

function runOne(lib) {
  const C = load(lib);
  const mk = (v) => new C(v);
  const tet = (h) => lib === "break_eternity.js" ? C.tetrate(10, h) : lib === "omega_num.js" ? C.tetr(10, h) : new C(10).tetrate(h);
  function bench(fn, n) {
    const runs = [];
    for (let r = 0; r < 9; r++) {
      const t0 = process.hrtime.bigint();
      let sink;
      for (let i = 0; i < n; i++) sink = fn();
      runs.push(Number(process.hrtime.bigint() - t0) / n);
      if (sink === undefined) throw new Error("no result");
    }
    return runs.sort((a, b) => a - b)[4];
  }
  const a = mk(1234.5), b = mk(6789.1);
  const e1 = mk("1e500"), e2 = mk("1e498"), e3 = mk("1e100");
  const f1 = tet(100), f2 = tet(95);
  return {
    "game tick": bench(() => { let x = e1.mul(1.05).add(e2); if (x.gt(e1)) x = x.sub(e3); return x.div(2); }, 300000),
    "1234.5 + 6789.1": bench(() => a.add(b), 1000000),
    "1e500 * 1e498": bench(() => e1.mul(e2), 1000000),
    "1e500 ^ 1.5": bench(() => e1.pow(1.5), 300000),
    "10^^100 + 10^^95": bench(() => f1.add(f2), 300000),
    "cmp(10^^100, 10^^95)": bench(() => f1.cmp(f2), 1000000),
  };
}

if (process.argv[2] === "--one") {
  process.stdout.write(JSON.stringify(runOne(process.argv[3])));
} else {
  const libs = ["plus", "core", "break_eternity.js", "omega_num.js"];
  const results = {};
  for (const lib of libs) {
    try {
      results[lib] = JSON.parse(execFileSync(process.execPath, [__filename, "--one", lib], { encoding: "utf8" }));
    } catch (e) {
      console.log(lib + ": skipped (" + (lib.endsWith(".js") ? "run npm install" : e.message.split("\n")[0]) + ")");
    }
  }
  const names = Object.keys(results);
  console.log("Node " + process.version + ", ns per operation (median of 9 runs)\n");
  console.log("".padEnd(24) + names.map((n) => n.padStart(20)).join(""));
  for (const op of Object.keys(results[names[0]])) {
    console.log(op.padEnd(24) + names.map((n) => results[n][op].toFixed(1).padStart(20)).join(""));
  }
}
