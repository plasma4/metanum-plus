// letter-string-parse.tmp.js — read the letter strings that format() prints, including the forms the
// library's own readers return 0 for (merge candidate; see README.md here).
//
//   const MetaNum = require('../../index.js');
//   const read = require('./letter-string-parse.tmp.js')(MetaNum).parseLetterString;
//   read('F4.202F5')          // F applied to 4.202F5 = 10↑↑(10↑↑5.6234)
//   read('AaAa1.000N10')      // two applications of 10{ω} on top of 1.000N10
//   read('2.000Aaaa10ε96')    // the ε (layer) suffix
//   read('AaaAcAbAaE^6 222')  // prefix letters with a repeat count
//   read('junk')              // null
//
// Grammar (format-metanum.js's output):
//   value   := symbols? (prefix)* core | value "ε" n | plain number
//   prefix  := LEVEL ("^" n)? " "?            applied right to left, n times
//   core    := mantissa LEVEL height          a·LEVEL·h
//   LEVEL   := E…Z (1…22 arrows) | A-Z a-z+   (Aa = ω, Ab = ω+1, Ba = ω·2, Aaa = ω²: the first letter is
//              the lowest digit plus one, each further letter one ω-power down, a = 0)
//   symbols := ! @ # $ % & ~ < > ?            each adds one layer
// On a finite level a mantissa is a log-fraction of the height (format writes 10↑↑5.5 as 3.162F5).
// On an ordinal level format prints 10{ω+1}4 as 1.841Ab4, so the height is taken as given, plus one.
//
// Two readers run: MetaNum.fromString and this one. When both succeed and disagree, the one whose
// value format() prints back as the input wins (fromString reads "4.202F5" as 4.202·(10↑↑5)).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.makeLetterStringParse = factory;
})(typeof self !== 'undefined' ? self : this, function makeLetterStringParse(MetaNum, letterFormat) {
  'use strict';
  const M = MetaNum;
  if (!letterFormat) {
    const Letter = typeof require === 'function' ? require('../../format-metanum.js') : (typeof globalThis !== 'undefined' ? globalThis : self);
    const toCore = (v) => (v && typeof v.toCore === 'function' ? v.toCore() : v);
    letterFormat = (v) => Letter.format(toCore(v));
  }
  const fmt = (v) => { try { return letterFormat(v); } catch (e) { return null; } };
  const LSYMS = '!@#$%&~<>?';

  function letterLevel(tok) {
    if (/^[E-Z]$/.test(tok)) return { finite: tok.charCodeAt(0) - 68 };
    const m = tok.match(/^([A-Z])([a-z]+)$/);
    if (!m) return null;
    const big = [m[1].charCodeAt(0) - 64, ...m[2].split('').map((c) => c.charCodeAt(0) - 97)];
    return { coef: big.reverse() }; // little-endian: coef[k] multiplies ω^k
  }
  function applyLevel(lvl, x) {
    if (lvl.finite) return lvl.finite === 1 ? new M(10).pow(x) : lvl.finite === 2 ? new M(10).tetr(x) : M.BEAF(10, x, lvl.finite);
    const c = lvl.coef;
    const ent = [c[0] || 0];
    for (let k = 1; k < c.length; k++) ent.push((c[k] || 0) + 1);
    return M.BEAF(10, x, ...ent); // BEAF(10, x, c₀, c₁+1, c₂+1, …) = 10{… + ω·c₁ + c₀}x
  }
  const good = (v, s) => v instanceof M && !v.isNaN() && v.isFinite() && !(v.eq(0) && !/^0+(\.0*)?$/.test(s));

  // MetaNum value, or null when neither reader understands the text. Throws on a repeat count > 1000.
  function parseLetterString(src) {
    const s = String(src).trim().replace(/(\d),(?=\d{3})/g, '$1');
    // fromString turns arbitrary words into numbers ("junk" is a 10↑¹⁸-sized value); refuse text with
    // lower-case letters and no level letter
    if (/[a-df-z]/.test(s) && !/[A-Z]/.test(s)) return null;
    let ours = null, theirs = null;
    try { ours = own(s); } catch (e) { if (/repeated/.test(e.message)) throw e; }
    try { const v = M.fromString(s); if (good(v, s)) theirs = v; } catch (e) { /* unreadable */ }
    if (!theirs) return ours;
    if (!ours) return theirs;
    const fo = fmt(ours), ft = fmt(theirs);
    if (fo === ft) return ours;
    const want = String(src).trim();
    if (fo === want) return ours;
    if (ft === want) return theirs;
    return ours;
  }
  function own(s) {
    if (!s) return null;
    let m = s.match(/^(.+)ε(\d+)$/);
    if (m) {
      const inner = parseLetterString(m[1]);
      if (!inner) return null;
      const j = inner.toJSON();
      if (j.layer) return null;
      return M.fromObject({ sign: j.sign, array: j.array, layer: +m[2] });
    }
    if (LSYMS.includes(s[0])) {
      const inner = parseLetterString(s.slice(1));
      if (!inner) return null;
      const j = inner.toJSON();
      return M.fromObject({ sign: j.sign, array: j.array, layer: (j.layer || 0) + LSYMS.indexOf(s[0]) + 1 });
    }
    m = s.match(/^(\d+(?:\.\d*)?)([A-Z][a-z]*)(\d+(?:\.\d*)?(?:e\d+)?)$/);
    if (m) {
      const lvl = letterLevel(m[2]);
      if (!lvl) return null;
      const a = +m[1], h = +m[3];
      if (lvl.finite === 1) return new M(10).pow(h).mul(a);
      return applyLevel(lvl, new M(lvl.finite ? h + Math.log10(a) : h + 1));
    }
    m = s.match(/^([A-Z][a-z]*)(?:\^(\d+))?\s*(.+)$/);
    if (!m) {
      if (/^[\d.]+(e[+-]?\d+)?$/i.test(s)) return new M(s);
      try { const v = M.fromString(s); if (good(v, s)) return v; } catch (e) { /* unreadable */ }
      return null;
    }
    const lvl = letterLevel(m[1]);
    if (!lvl) return null;
    const inner = parseLetterString(m[3]);
    if (!inner) return null;
    const times = m[2] ? +m[2] : 1;
    if (times > 1000) throw new Error('prefix repeated too often');
    let v = inner;
    for (let i = 0; i < times; i++) v = applyLevel(lvl, v);
    return v;
  }

  return { parseLetterString, letterLevel, applyLevel };
});
