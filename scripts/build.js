"use strict";

const fs = require("fs");
const path = require("path");
const esbuild = require("esbuild");

const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
fs.mkdirSync(distDir, { recursive: true });

const banner = [
  "/*!",
  " * MetaNum+ (Unified 2-Tier MetaNum Engine)",
  " * Based on MetaNum (https://github.com/dlsdl/metanum) by dlsdl,",
  " * with substantial contributions from Pixel5222, MarchBeta2087, and zwork.",
  " * License: MIT | Minimum JS target: ES2015 (ES6)",
  " */"
].join("\n");

// 1. Build classic browser/UMD script bundle (unminified + minified)
//    Exposes global `MetaNum` in browsers, and `module.exports = MetaNum` in CJS.
const umdFooter =
  "if(typeof module!=='undefined'&&module.exports){module.exports=MetaNum;}" +
  "if(typeof globalThis!=='undefined'){globalThis.MetaNum=MetaNum;}" +
  "else if(typeof window!=='undefined'){window.MetaNum=MetaNum;}";

async function buildAll() {
  const common = {
    entryPoints: [path.join(rootDir, "index.js")],
    bundle: true,
    keepNames: true,
    platform: "neutral",
    target: ["es2015"],
    mainFields: ["main", "module"],
    banner: { js: banner }
  };

  // Classic <script> / UMD unminified
  await esbuild.build({
    ...common,
    format: "iife",
    globalName: "MetaNum",
    footer: { js: umdFooter },
    outfile: path.join(distDir, "metanum-plus.js")
  });

  // Classic <script> / UMD minified
  await esbuild.build({
    ...common,
    format: "iife",
    globalName: "MetaNum",
    minify: true,
    footer: { js: umdFooter },
    outfile: path.join(distDir, "metanum-plus.min.js")
  });

  // ES Module (<script type="module"> / import MetaNum from './dist/metanum-plus.mjs')
  const esmEntry = path.join(distDir, "_esm-entry.tmp.js");
  fs.writeFileSync(
    esmEntry,
    [
      'const MetaNum = require("../index.js");',
      "export default MetaNum;",
      "export {",
      "  MetaNum,",
      "};",
      "export const Core = MetaNum.Core;",
      "export const createScorer = MetaNum.createScorer;",
      "export const createDefaultScorer = MetaNum.createDefaultScorer;",
      "export const createFormatter = MetaNum.createFormatter;",
      "export const parseNotation = MetaNum.parseNotation;",
      "export const toCanonicalString = MetaNum.toCanonicalString;",
      "export const fromCanonicalString = MetaNum.fromCanonicalString;",
      "export const toBinary = MetaNum.toBinary;",
      "export const fromBinary = MetaNum.fromBinary;",
      "export const toBase64 = MetaNum.toBase64;",
      "export const fromBase64 = MetaNum.fromBase64;",
      "export const formatHierarchy = MetaNum.formatHierarchy;",
      "export const parseHierarchy = MetaNum.parseHierarchy;",
      "export const maximize = MetaNum.maximize;",
      "export const hereditaryOrdinal = MetaNum.hereditaryOrdinal;",
      "export const toRank = MetaNum.toRank;",
      "export const megaLog = MetaNum.megaLog;",
      "export const megaRoot = MetaNum.megaRoot;",
      "export const megaLevel = MetaNum.megaLevel;"
    ].join("\n")
  );

  try {
    await esbuild.build({
      ...common,
      entryPoints: [esmEntry],
      format: "esm",
      outfile: path.join(distDir, "metanum-plus.mjs")
    });

    await esbuild.build({
      ...common,
      entryPoints: [esmEntry],
      format: "esm",
      minify: true,
      outfile: path.join(distDir, "metanum-plus.min.mjs")
    });
  } finally {
    fs.unlinkSync(esmEntry);
  }

  // break_eternity.js compatibility layer: a separate <script> loaded after
  // metanum-plus.min.js (sets window.Decimal). Not bundled: it uses the MetaNum global.
  await esbuild.build({
    entryPoints: [path.join(rootDir, "metanum-compat.js")],
    bundle: false,
    minify: true,
    target: ["es2015"],
    banner: { js: "/*! MetaNum+ break_eternity.js compatibility | MIT (critical-section tables from break_eternity.js, MIT) */" },
    outfile: path.join(distDir, "metanum-compat.min.js")
  });

  for (const f of ["metanum-plus.js", "metanum-plus.min.js", "metanum-plus.mjs", "metanum-plus.min.mjs", "metanum-compat.min.js"]) {
    const stat = fs.statSync(path.join(distDir, f));
    console.log(`Built dist/${f} (${(stat.size / 1024).toFixed(1)} KB)`);
  }
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
