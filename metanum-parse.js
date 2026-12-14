/**
 * MetaNum+ lenient readers (`metanum-parse.js`).
 *
 * The core converters (`metanum.js`: fromHyperE, fromBeaf, fromString) read what
 * the core writes. These readers sit in front of them and accept the spellings
 * people type, without changing the core:
 *
 *   readHyperE(text)   "1/E1#100", "1/(E1#100)", "E1#100⁻¹", "E1#100^-1";
 *                      NaN, not 0, for text that is not Hyper-E.
 *   readBeaf(text)     the same reciprocal spellings around "{10,100,2}".
 *   readLetters(text)  letter text in the order it is written: "FG10" is
 *                      F(G10) = 10^^(10^^^10), "EF100" is 10^(10^^100), and
 *                      "F1.000F10", "N3.300G5" (a mantissa before a letter,
 *                      as format() prints) are read. null when the text is not
 *                      of that form, so the caller can try something else.
 *   splitReciprocal(text)  { negative, reciprocal, body } for any notation.
 *
 * Every reader returns a core MetaNum. Letters are the core's: E = 10^x,
 * F = 10^^x, G = 10^^^x, … Z = 10{22}x, and a non-integer argument uses the
 * library's fractional-height rule,
 *   10\{L\}h = (10\{L-1\})^{\lfloor h \rfloor}\,(10^{h - \lfloor h \rfloor})
 * (LaTeX; KaTeX renders it as written).
 */
(function (globalScope) {
  "use strict";

  // Must be the core class: loaded before metanum-plus.js replaces the global.
  var Core =
    typeof module !== "undefined" && module.exports
      ? require("./metanum.js")
      : globalScope.MetaNum;

  if (!Core) {
    throw new Error("[MetaNum+] Core metanum.js must be loaded before metanum-parse.js");
  }

  var SUP_MINUS_ONE = "⁻¹";
  var LETTERS = "EFGHIJKLMNOPQRSTUVWXYZ"; // index 0 is level 1
  var PLAIN_DECIMAL = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
  var ZERO_LITERAL = /^[-+]?(?:0+\.?0*|\.0+)(?:[eE][-+]?\d+)?$/;

  function nan() { return Core.NaN.clone(); }

  // Is `s` one parenthesised group, "( … )", with the first "(" closed by the last ")"?
  function wrappedInParens(s) {
    if (s.charAt(0) !== "(" || s.charAt(s.length - 1) !== ")") return false;
    var depth = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth === 0 && i < s.length - 1) return false;
        if (depth < 0) return false;
      }
    }
    return depth === 0;
  }

  // Strips a sign and one reciprocal marker:
  //   "-1/(E1#100)"  →  { negative: true,  reciprocal: true,  body: "E1#100" }
  //   "{10,5}⁻¹"     →  { negative: false, reciprocal: true,  body: "{10,5}" }
  //   "E1#100^-1"    →  the same with body "E1#100"
  // A prefix and a suffix together ("1/E5⁻¹") cancel.
  function splitReciprocal(text) {
    var s = String(text).trim();
    var negative = false, reciprocal = false;
    if (s.charAt(0) === "-") { negative = true; s = s.slice(1).trim(); }
    else if (s.charAt(0) === "+") s = s.slice(1).trim();
    var m = /^1\s*\/\s*(?=\S)/.exec(s);
    if (m) {
      reciprocal = !reciprocal;
      s = s.slice(m[0].length).trim();
      if (wrappedInParens(s)) s = s.slice(1, -1).trim();
    }
    if (s.slice(-2) === SUP_MINUS_ONE) { reciprocal = !reciprocal; s = s.slice(0, -2).trim(); }
    else if (/\^\s*-\s*1$/.test(s)) { reciprocal = !reciprocal; s = s.replace(/\s*\^\s*-\s*1$/, "").trim(); }
    if (wrappedInParens(s)) s = s.slice(1, -1).trim();
    return { negative: negative, reciprocal: reciprocal, body: s };
  }

  function finish(value, parts) {
    if (value.isNaN()) return value;
    if (parts.reciprocal) value = value.rec();
    return parts.negative ? value.neg() : value;
  }

  // Hyper-E text, with the reciprocal spellings above.  Text the core does not
  // recognise comes back from it as 0; here that is NaN unless the text says 0.
  function readHyperE(text) {
    if (typeof text !== "string") return nan();
    var parts = splitReciprocal(text);
    var body = parts.body;
    if (body === "") return nan();
    var value;
    try {
      if (body === "NaN" || body === "Infinity" || PLAIN_DECIMAL.test(body) ||
          (body.charAt(0) === "E" && /^[E\d.#()\s+\-e]+$/.test(body))) {
        value = Core.fromHyperE(body);
        if (value.eq(Core.ZERO) && !ZERO_LITERAL.test(body)) return nan();
      } else {
        // Not Hyper-E.  toHyperE() keeps the MetaNum spelling for values
        // Hyper-E cannot write (ordinal rows, layers), so letter text is
        // accepted, and so is any text the core prints back unchanged.  The
        // core's string parser returns some value for almost any input, so
        // its answer alone is not evidence.
        value = readLetters(body);
        if (value === null) {
          value = Core.fromString(body);
          if (value.isNaN() || value.toString().replace(/\s+/g, "") !== body.replace(/\s+/g, "")) return nan();
        }
      }
    } catch (e) { return nan(); }
    return finish(value, parts);
  }

  // BEAF text ("{10,100,2}", nested arrays, "{0}"), with the reciprocal spellings.
  function readBeaf(text) {
    if (typeof text !== "string") return nan();
    var parts = splitReciprocal(text);
    var value;
    try { value = Core.fromBeaf(parts.body); } catch (e) { return nan(); }
    return finish(value, parts);
  }

  // Letter text, evaluated in the order written.  The grammar is
  //   text := [-] term* number        term := [mantissa] LETTER [^count]
  // read from the right: each term applies its operation `count` times to what
  // is on its right.  A mantissa m in front of a letter whose argument is a
  // plain number h adds log10(m) to that height, so "3.3G5" = G(5 + log10 3.3)
  // (the form format() prints); in front of a larger argument it changes
  // nothing that can be represented and is dropped.
  //
  // The value is built as Hyper-E text, since (10{L})^c (x) is exactly
  //   E x#c (L = 1)        E1#x#c (L = 2)        E1#1#x#c (L = 3)   …
  // and the core applies a count of any size at once.
  //
  // Returns null when the text is not of this form (multi-letter tokens such as
  // "Aa", array notation, a plain number, …).
  function readLetters(text) {
    if (typeof text !== "string") return null;
    var s = text.trim().replace(/(\d),(?=\d)/g, "$1");
    var negative = false;
    if (s.charAt(0) === "-") { negative = true; s = s.slice(1).trim(); }
    if (s === "" || PLAIN_DECIMAL.test(s)) return null;
    var re = /\s*(?:([E-Z])(?:\^(\d+))?|(\d+(?:\.\d+)?(?:e[+-]?\d+)?))/y;
    var tokens = [], pos = 0, m;
    while (pos < s.length) {
      re.lastIndex = pos;
      m = re.exec(s);
      if (!m) return null;
      pos = re.lastIndex;
      if (m[1]) tokens.push({ level: LETTERS.indexOf(m[1]) + 1, count: m[2] ? Number(m[2]) : 1 });
      else tokens.push({ number: Number(m[3]), text: m[3] });
    }
    var n = tokens.length;
    if (n < 2 || tokens[n - 1].number === undefined) return null;
    var plain = tokens[n - 1].number;      // the value while it is still a plain number
    var hyperE = String(plain);
    if (!isFinite(plain)) return null;
    var sawLetter = false;
    for (var i = n - 2; i >= 0; i--) {
      var t = tokens[i];
      if (t.number !== undefined) return null;          // two numbers in a row
      if (!(t.count >= 1) || t.count !== Math.floor(t.count)) return null;
      var mantissa = null;
      if (i > 0 && tokens[i - 1].number !== undefined) { mantissa = tokens[i - 1].number; i--; }
      var arg;
      if (plain !== null) {
        var h = plain;
        if (mantissa !== null) {
          if (!(mantissa > 0)) return null;
          h += Math.log10(mantissa);
        }
        arg = String(h);
        if (h < 0 || arg.indexOf("e") !== -1) arg = "(" + arg + ")";
      } else {
        arg = "(" + hyperE + ")";
      }
      if (t.level === 1) hyperE = "E" + arg + (t.count === 1 ? "" : "#" + t.count);
      else {
        var ones = "";
        for (var k = 1; k < t.level; k++) ones += "1#";
        hyperE = "E" + ones + arg + "#" + t.count;
      }
      plain = null;
      sawLetter = true;
    }
    if (!sawLetter) return null;
    var value;
    try { value = Core.fromHyperE(hyperE); } catch (e) { return null; }
    if (value.isNaN()) return null;
    return negative ? value.neg() : value;
  }

  var api = {
    splitReciprocal: splitReciprocal,
    readHyperE: readHyperE,
    readBeaf: readBeaf,
    readLetters: readLetters
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumParse = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
