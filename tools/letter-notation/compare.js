"use strict";
// MetaNum's letter display next to ExpantaNum's (format-expantanum.js), for values from
// 10^^3 to 10^^^^5. See README.md.   node tools/letter-notation/compare.js [count] [seed]
const fs = require("fs");
const path = require("path");
const M = require("../../index.js");
const ExpantaNum = require("./vendor/ExpantaNum.js");
// A browser script: it reads the global ExpantaNum and assigns undeclared variables.
const formatE = new Function("ExpantaNum",
  fs.readFileSync(path.join(__dirname, "vendor/format-expantanum.js"), "utf8") + "\nreturn format;")(ExpantaNum);

const LEVEL = { e: 1, E: 1, F: 2, G: 3, H: 4, I: 5 };
const up = (level, x, times) => { for (let i = 0; i < times; i++) x = M.TEN.arrow(level)(x); return x; };

// The standard reading, or null for text outside E to I.
function read(text) {
  const m = /^([eE-I]*)(\d+(?:\.\d+)?)(?:([eE-I])(\d+))?$/.exec(text.replace(/,/g, ""));
  if (!m) return null;
  let x = M(Number(m[2]));
  if (m[3]) {
    const level = LEVEL[m[3]], times = Number(m[4]);
    if (level === 1) x = x.mul(M.pow(10, times));
    else if (times > 1000) x = M.TEN.arrow(level)(times + Math.log10(Number(m[2])));
    else x = up(level - 1, x, times);
  }
  for (const c of [...m[1]].reverse()) x = up(LEVEL[c], x, 1);
  return x;
}
// Distance on the scale 10{5}h, enough to see a wrong letter and not a rounded digit
function height(x) {
  const c = M.Core._arrowCoordinate(x.toCore());
  let h = c.height;
  for (let l = c.level; l < 5; l++) h = 1 + Math.log10(h);
  return h;
}

const count = Number(process.argv[2] || 2000);
let seed = Number(process.argv[3] || 1);
const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const tally = { MetaNum: { right: 0, wrong: 0, unread: 0 }, ExpantaNum: { right: 0, wrong: 0, unread: 0 } };
const examples = [];
for (let i = 0; i < count; i++) {
  // the same chain of operations in both libraries, highest letter outermost
  const seedNumber = 1.5 + 8 * rnd(), ops = [];
  for (let l = 1; l <= 4; l++) for (let k = Math.floor(rnd() * 4); k > 0; k--) ops.push(l);
  if (ops.length < 3) continue;
  let a = M(seedNumber), b = new ExpantaNum(seedNumber);
  for (const l of ops) { a = M.TEN.arrow(l)(a); b = ExpantaNum.arrow(10, l, b); }
  const texts = { MetaNum: a.format(), ExpantaNum: formatE(b, 4) };
  const verdict = {};
  for (const lib in texts) {
    const v = read(texts[lib]);
    verdict[lib] = v === null ? "unread" : Math.abs(height(v) - height(a)) < 2e-3 ? "right" : "wrong";
    tally[lib][verdict[lib]]++;
  }
  if (examples.length < 12 && verdict.MetaNum === "wrong") {
    const chain = ops.slice().reverse().map((l) => "?EFGH"[l]).join("") + seedNumber.toFixed(3);
    examples.push([chain, texts.MetaNum, texts.ExpantaNum + " (" + verdict.ExpantaNum + ")"]);
  }
}
console.log("Texts that give the value back under the standard rule:");
console.table(tally);
console.log("Examples where MetaNum's text does not:");
console.table(examples.map(([value, metanum, expantanum]) => ({ value, metanum, expantanum })));
