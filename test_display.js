"use strict";
// format() from score 0 to 110 (metanum-scorer.js), read back by the README's letter rules alone: the text of a
// larger value never stands for a smaller one, and names stay short. This is what caught the invented mantissas
// above Aa ("2.511Ab7" before "2.223Ab7") and the levels that all printed "!1.000I10".
//   node test_display.js [from] [to] [step]     lists every text with --list
const num = (x) => Number(x.replace(/,/g, ""));
const { read, less } = require("./scripts/letter-reader.js");
const M = require("./index.js"), bands = M.createBandScorer();

const from = +process.argv[2] || 0, to = +process.argv[3] || bands.maxScore, step = +process.argv[4] || 0.02;
let count = 0, down = 0, unread = 0, long = 0, back = 0, last = null;
const fail = (what) => { if (down + unread + long + back <= 12) console.log("FAIL | " + what); };
for (const style of ["symbols", "epsilon"]) {
  const formatter = M.createFormatter({ notation: "letter", layers: style });
  last = null;
  for (let i = 0; from + i * step <= to + 1e-9; i++) {
    const score = +(from + i * step).toFixed(4), text = formatter.format(bands.fromScore(score)), at = read(text);
    if (process.argv.includes("--list")) console.log(score + "  " + text);
    count++;
    if (text.replace(/[\d.,]/g, "").length > 17) { long++; fail("long name at " + score + ": " + text); }
    if (at === null) { unread++; fail("cannot read " + text + " at " + score); continue; }
    if (style === "epsilon" && /[^\w.,ε]/.test(text)) { unread++; fail("symbol in " + text + " at " + score); }
    // MetaNum reads its own text: the same letters again, and the number to 1%
    if (i % 3 === 0) {
      const again = formatter.format(M(text)), NUM = /\d[\d,]*\.\d+/, a = NUM.exec(text), b = NUM.exec(again);
      const same = again === text || a && b && text.replace(NUM, "") === again.replace(NUM, "") && Math.abs(num(a[0]) / num(b[0]) - 1) < 0.01;
      if (!same && (less(read(again), at, 0.02) || less(at, read(again), 0.02))) { back++; fail("reads back as something else at " + score + ": " + text + " -> " + again); }
    }
    if (last && less(at, last.at)) { down++; fail("goes down at " + score + ": " + last.text + " -> " + text); }
    last = { at: at, text: text };
  }
}
console.log("DISPLAY | texts=" + count + " down=" + down + " unread=" + unread + " long=" + long + " back=" + back);
process.exit(down + unread + long + back > 0 ? 1 : 0);
