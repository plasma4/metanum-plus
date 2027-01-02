/**
 * MetaNum+ Compiled Formatter & Disambiguated Parser (`metanum-format.js`).
 *
 * `createFormatter(config)` compiles thresholds, suffix tables, and notation
 * choices once into a closure that reads Tier-0 flat `(sign, eLayer, mag)`
 * directly with zero temporary MetaNum allocations.
 *
 * PsiCubed variants:
 *   - 'prefixed' : 3.000K23, 1.000F100
 *   - 'lazy'     : K23.1234, F100.0000, J10 (no leading mantissa)
 *   - 'rle'      : G{n}F{n}e{n} ONLY when n >= 4; keeps G, GG, GGG for n = 1..3
 *
 * Above tetration (pentation and up, ordinal rows, layers) the value is spelled by
 * the letter-notation engine in `format-metanum.js`, which knows every level.
 * `notation: 'letter'` uses that engine for all values, and is what
 * `x.format()` prints.
 */
(function (globalScope) {
  "use strict";

  var MetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-plus.js")
      : globalScope.MetaNum;

  // Lossless codec and lenient readers live in metanum-plus.js.
  var Codec = MetaNum;
  var Parse = MetaNum.Parse;

  var Words = typeof module !== "undefined" && module.exports ? require("./metanum-words.js") : globalScope.MetaNumWords;

  // PsiCubed2's letters, for the notation "psicubed"
  var Psi = typeof module !== "undefined" && module.exports ? require("./metanum-psicubed.js") : globalScope.MetaNumPsiCubed;

  // Letter-notation engine (format-metanum.js). Node and bundles get it through
  // require; with plain <script> tags its `format` / `FORMAT_OPTIONS` are globals.
  var Letter = null;
  if (typeof module !== "undefined" && module.exports) {
    try { Letter = require("./format-metanum.js"); } catch (e) { Letter = null; }
  }
  function letterEngine() {
    if (Letter) return Letter;
    /* global format, FORMAT_OPTIONS, ordinalPosition, leadingLevel, roundDecimals, symbolName */
    if (typeof format === "function" && typeof FORMAT_OPTIONS !== "undefined") {
      Letter = { format: format, FORMAT_OPTIONS: FORMAT_OPTIONS, ordinalPosition: ordinalPosition, leadingLevel: leadingLevel, roundDecimals: roundDecimals, symbolName: symbolName };
    }
    return Letter;
  }

  // ascii: true. "10{w^2*6.309}10", "2.858eps8", "f_{3} o f_{1}^5(12.219)" and "1.000F100^-1", which parse() reads in every formatter
  var ASCII = { "φ": "phi", "ψ": "psi", "Ω": "W", "ζ": "z", "η": "eta", "Γ": "G", "ω": "w", "·": "*", "×": "*", "ε": "eps", "⁻¹": "^-1", "∘": " o ", "…": "...", "↑": "^" };
  function toAscii(text) {
    if (text.indexOf("g_{") >= 0) return text.replace(/⁻¹|…|[φψΩζηΓω·×ε]/g, function (sign) { return sign === "ε" ? "e" : ASCII[sign]; });
    return text.replace(/⁻¹|[ω·×ε∘…↑]/g, function (sign) { return ASCII[sign]; });
  }
  function fromAscii(text) {
    if (/^-?(?:1\/)?g_\{/.test(text)) {
      var LETTERS = { phi: "φ", psi: "ψ", W: "Ω", z: "ζ", eta: "η", G: "Γ", w: "ω", "*": "·", "...": "…", e: "ε" };
      return text.replace(/phi|psi|eta|\.\.\.|[Wzwe*G]/g, function (sign) { return LETTERS[sign]; });
    }
    if (/^-?(?:1\/)?\(0,[\d.,eE]*\)/.test(text)) return text.replace(/,\.\.\.(?=[,)])/, ",…");
    if (text.indexOf("eps") >= 0) text = text.replace(/eps(?=[\d.eE])/, "ε");
    if (/^-?(?:1\/)?(?:\d[\d,]*(?:\.\d+)?)?w\d/.test(text)) return text.replace(/w/, "ω");
    if (!/^-?(?:1\/)?(?:[Hf]_\{|10\{)/.test(text)) return text;
    return text.replace(/[A-Z][a-z]+|w/g, function (sign) { return sign === "w" ? "ω" : sign; }).replace(/\*/g, "·") // (not the w of the name Aw)
     .replace(/ o /g, "∘").replace(/\.\.\./g, "…").replace(/\^\^/g, "↑↑");
  }

  // The engine's E-… for 1/10^… : 1/10{{2}}2.778 and not E-10{{2}}2.778, which is the same number at that size
  function overLevel(text) { return text.replace(/^(-?)E-(?=10\{|\{)/, "$11/"); }

  var DEFAULT_SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
  var ARROW_LETTERS = "EFGHIJKLMNOPQRSTUVWXYZ"; // index 0 -> E (level 1), 1 -> F (level 2), ..., 21 -> Z (level 22)

  function letterForLevel(level) {
    if (level >= 1 && level <= 22) return ARROW_LETTERS[level - 1];
    return "{" + level + "}";
  }

  function formatRepeat(sym, count) {
    if (count <= 0) return "";
    if (count <= 3) return sym.repeat(count); // n = 1, 2, 3 -> G, GG, GGG
    return sym + "{" + count + "}";           // n >= 4 -> G{n}
  }

  // One of the listed names, or an error: a misspelled option used to do nothing.
  function choice(cfg, key, names, fallback) {
    if (cfg[key] === undefined) return fallback;
    if (names.indexOf(cfg[key]) < 0) throw new Error("[MetaNumFormat] " + key + " must be one of " + names.join(", ") + ", not " + cfg[key]);
    return cfg[key];
  }

  // How many decimals a mantissa keeps in front of a long exponent: null for all of them, or a function of the
  // exponent's number of digits and the usual decimals. true is { after: 4, step: 1, min: 0 }.
  function gradualRule(option) {
    if (option === false) return null;
    if (typeof option === "function") return function (digits, decimals, kind) { return option(digits, decimals, kind || "scientific"); };
    var o = option && typeof option === "object" ? option : {};
    checkKeys("gradualDecimals", o, ["after", "step", "min", "plain", "epsilon", "letters"]);
    var after = o.after === undefined ? 4 : o.after, step = o.step === undefined ? 1 : o.step, min = o.min === undefined ? 0 : o.min;
    if (!(after >= 0 && step > 0 && min >= 0)) throw new Error("[MetaNumFormat] gradualDecimals needs after >= 0, step > 0 and min >= 0");
    return function (digits, decimals, kind) {
      if (kind === "plain") digits++; // 1,234.57 already, so that 999.999 and 12,345.7 have six digits too
      return digits <= after ? decimals : Math.max(Math.min(min, decimals), decimals - Math.ceil((digits - after) / step));
    };
  }

  // The kinds of number with an exponent or a count: e, the single letters F to Z, Aa and later names, ε
  var REGIONS = ["scientific", "letters", "names", "epsilon"];
  function regionOf(letter) {
    return letter === "e" || letter === "E" ? "scientific" : letter === "ε" ? "epsilon" : letter === "ω" ? "names" : letter.length === 1 ? "letters" : "names";
  }
  function checkKeys(name, object, keys) {
    for (var k in object) if (keys.indexOf(k) < 0) throw new Error("[MetaNumFormat] " + name + " has " + keys.join(", ") + ", not " + k);
  }
  // mantissa: true, false, one kind ("scientific": only there), { letters: false, ... }, or a function of the
  // letter ("e", "F", "Aa", "ε"). Null where every number has one.
  function mantissaRule(option) {
    if (option === undefined || option === true) return null;
    if (option === false) return function () { return false; };
    if (typeof option === "function") return function (letter) { return option(letter === "E" ? "e" : letter) !== false; };
    if (typeof option === "string") {
      if (REGIONS.indexOf(option) < 0) throw new Error("[MetaNumFormat] mantissa must be true, false, a function, an object or one of " + REGIONS.join(", ") + ", not " + option);
      return function (letter) { return regionOf(letter) === option; };
    }
    if (typeof option !== "object" || option === null || Array.isArray(option)) {
      throw new Error("[MetaNumFormat] mantissa must be true, false, a function, an object or one of " + REGIONS.join(", ") + ", not " + option);
    }
    checkKeys("mantissa", option, REGIONS);
    return function (letter) { return option[regionOf(letter)] !== false; };
  }

  // The exponent letter in text of the letter engine, which writes E for everything: "1.500e50", "F3e6,529", "ee1.319e9".
  // Behind a letter it stays E ("FE1.472e2,463"), since "Fe" is the name after "Fd".
  // The E in front of Hyper-E ("E1#5") stays too: `keepFront`.
  function exponentStyle(text, letter, keepFront) {
    if (letter === "E") return text.indexOf("e") < 0 ? text : text.replace(/(^-?|[\d\/ (}])(e+)(?=-?\d|\{)/g, function (all, before, es) { return before + es.toUpperCase(); });
    if (text.indexOf("E") < 0) return text;
    text = text.replace(/(\d)E(?=-?\d)/g, "$1e");
    return keepFront ? text : text.replace(/^(-?)(E+)(?=-?\d[\d.,]*(?:e\d[\d,]*)?$)/, function (all, minus, es) { return minus + es.toLowerCase(); });
  }

  // cfg.reciprocal as a function of text. `around` is what a custom one puts before and after X, for parse().
  function inverseRule(option) {
    if (option === undefined || option === "slash") return function (text) { return "1/" + text; };
    if (option === "power") return function (text) { return text + "⁻¹"; };
    if (typeof option !== "function") throw new Error("reciprocal must be \"slash\", \"power\" or a function of the text, like (x) => \"1 / \" + x");
    var rule = function (text) { return String(option(text)); }, parts = rule("1.500F6").split("1.500F6");
    if (parts.length !== 2 || !(parts[0] + parts[1]).trim()) throw new Error("reciprocal: the function must return the text it is given with something around it, like (x) => \"1 / \" + x");
    rule.around = parts;
    return rule;
  }

  // notation "metanum": the letters as base MetaNum writes them, with every level, its symbols and its decimals. Each option can still be set.
  function baseMetaNum(cfg) {
    var given = {}, places = cfg.precision === undefined ? 3 : cfg.precision;
    for (var key in cfg) if (cfg[key] !== undefined) given[key] = cfg[key];
    cfg = given;
    var out = Object.assign({ layers: "symbols", nesting: cfg.oneLevel === undefined ? Infinity : undefined, gradualDecimals: false, exponentLetter: "E" }, cfg, { notation: "letter" });
    out.decimals = Object.assign({ epsilon: cfg.precision === undefined ? 6 : places, scientific: function (length) { return length > 3 ? 0 : places; }, plain: function (length) { return length > 3 ? 0 : places; } }, cfg.decimals);
    return out;
  }

  function createFormatter(userConfig) {
    var cfg = userConfig || {};
    if (cfg.notation === "metanum") cfg = baseMetaNum(cfg);
    var precision = cfg.precision !== undefined ? cfg.precision : 3;
    if (typeof precision !== "number" || !isFinite(precision) || precision < 0 || precision > 100) {
      throw new Error("[MetaNumFormat] precision must be a number in [0, 100], not " + precision);
    }
    var smallCutoff;
    // "standard" and "hyper" (one or two characters each, as in hyper-number) go up to a centillion, 10^303
    if (typeof cfg.suffixes === "string") choice(cfg, "suffixes", ["standard", "hyper"]);
    var ownNames = Array.isArray(cfg.suffixes);
    var suffixes = (ownNames ? cfg.suffixes : cfg.suffixes === "standard" ? Words.STANDARD : cfg.suffixes === "hyper" ? Words.HYPER : DEFAULT_SUFFIXES).map(function (name) {
      return name === undefined || name === null || !String(name).trim() ? "" : String(name);
    });
    // 1,234 and 999,999 in full, then 1.2346M. A list of your own starts at its first name.
    var suffixCutoff = cfg.suffixCutoff !== undefined ? cfg.suffixCutoff : ownNames ? 1000 : 1e6;
    // notation "words": 1.2346 million, up to 999.99 millinillion; from there on e, and further on the letters
    var words = cfg.notation === "words";
    var sciCutoffExp = cfg.sciCutoffExp !== undefined ? cfg.sciCutoffExp : words ? 3006 : suffixes.length * 3;
    // The name of 1000^i, or ""
    function nameOf(i) { return !words ? suffixes[i] || "" : i < 1 || i > 3e15 ? "" : i === 1 ? " thousand" : " " + Words.illion(i - 1); }
    var eChainCutoff = cfg.eChainCutoff !== undefined ? cfg.eChainCutoff : 4; // so many e's at most: eee9.999e9, and then 1.000F5
    var psiVariant = choice(cfg, "psiVariant", ["prefixed", "lazy", "rle"], "prefixed");
    var notation = choice(cfg, "notation", ["auto", "suffix", "words", "scientific", "psi", "psicubed", "hypere", "beaf", "arrow", "letter", "metanum", "full", "hh", "fgh", "prss", "sgh"], "auto");
    var fullPrecision = cfg.fullPrecision === true || notation === "full";
    var rounding = choice(cfg, "rounding", ["floor", "round", "ceil"], "round");
    var significantDigits = cfg.significantDigits > 0 ? cfg.significantDigits : 0;
    var layers = choice(cfg, "layers", ["braces", "omega", "names", "symbols", "epsilon", "ordinal"], notation === "psicubed" ? "omega" : "braces");
    var beafStyle = choice(cfg, "beafStyle", ["array", "braces"], "array");
    // How many levels of a number are written. 1: one letter, brace or array with one number behind it, 10{ω·3+1}2.992 and
    // 4.107G2. 2: also the level below where the first one is applied once: H1.000F9 and 10{{5}}10{{3}}4.4. With 1 that is
    // 1.291I2, and the text would go from H7.033e15 to 1.121I2, at the largest count that is stored and not at a round number.
    // Infinity: every level that is in the number, GGFF3.763e1,189. BEAF, arrows and ordinals have 1 or all, and "omega" has 1.
    // oneLevel: true and false are 1 and Infinity.
    var nesting = cfg.oneLevel === true ? 1 : cfg.oneLevel === false ? Infinity : cfg.nesting !== undefined ? cfg.nesting : layers === "symbols" || layers === "epsilon" || layers === "names" ? Infinity : notation === "psicubed" ? 2 : layers === "omega" ? 1 : 2;
    if (nesting !== 1 && nesting !== 2 && nesting !== Infinity) throw new Error("[MetaNumFormat] nesting must be 1, 2 or Infinity, not " + nesting);
    var oneLevel = nesting <= 2, twoLevels = nesting === 2;
    // nested: true. Ab8(4.227B) and ε2(10{{3}}4.345): the count outside and the rest in full inside, in place of 1.000Ab9 and 1.096ε2.
    // The rest has one level, or two where it is an Ab itself: ε2(Ab2(3.808I7)).
    if (cfg.nested !== undefined && typeof cfg.nested !== "boolean") throw new Error("[MetaNumFormat] nested must be true or false, not " + JSON.stringify(cfg.nested));
    var nested = cfg.nested === true, insides = {};
    // "e" or "E" in front of an exponent: 1.500e50
    var exponentLetter = choice(cfg, "exponentLetter", ["e", "E"], "e");
    // The sign between ω and its coefficient: 10{ω^9×8.695}10. parse() reads ×, · and * in every formatter, and your own in this one
    var times = cfg.times === undefined ? "×" : cfg.times;
    if (typeof times !== "string" || !/^[^\w.,+\-^(){}\[\]ωΩ…@/]+$|^ ?x ?$/.test(times) || !times.trim()) throw new Error("[MetaNumFormat] times must be a sign like \"×\", \"·\" or \"*\", not " + JSON.stringify(times));
    // How "one divided by X" is written: "1/X", "X⁻¹", or by a function of the text of X
    var inverse = inverseRule(cfg.reciprocal), inverseAround = inverse.around;
    // Notations "hh", "fgh", "prss" (metanum-hardy.js) and "sgh" (metanum-sgh.js): how much is written as functions, whether
    // constants have a fraction, and in `ordinals` how long an ordinal gets
    var hierarchy = null, hierarchyNumber = null;
    if (notation === "hh" || notation === "fgh" || notation === "prss" || notation === "sgh") {
      var sgh = notation === "sgh", prss = notation === "prss";
      var form = choice(cfg, "hierarchyForm", sgh ? ["ordinal", "psi", "one"] : prss ? ["functions", "ordinal"] : ["ordinal", "functions", "one"], notation === "fgh" || prss ? "functions" : "ordinal");
      var fraction = cfg.hierarchyFraction !== false, detail = cfg.ordinals === undefined ? {} : cfg.ordinals;
      if (detail === null || typeof detail !== "object") throw new Error("[MetaNumFormat] ordinals must be an object, like { terms: 4 }");
      checkKeys("ordinals", detail, sgh ? ["terms", "depth", "powers", "decimals", "more"] : prss ? ["terms", "length", "decimals", "more", "tower"] : ["terms", "powers", "decimals", "more", "tower"]);
      ["terms", "depth", "powers", "length", "tower"].forEach(function (key) {
        if (detail[key] !== undefined && typeof detail[key] !== "boolean" && !(detail[key] >= 1)) throw new Error("[MetaNumFormat] ordinals." + key + " must be a number from 1 up, not " + detail[key]);
      });
      if (detail.decimals !== undefined && !(detail.decimals >= 0 && detail.decimals <= 15)) throw new Error("[MetaNumFormat] ordinals.decimals must be a number from 0 to 15, not " + detail.decimals);
      if (detail.more !== undefined && typeof detail.more !== "boolean" && !/^\D+$/.test(detail.more)) throw new Error("[MetaNumFormat] ordinals.more must be true, false or a text without digits, like \"...\"");
      var repeats = detail.powers === false ? Infinity : detail.powers === true || detail.powers === undefined ? sgh ? 4 : 2 : Math.max(2, detail.powers);
      var plainPlaces = cfg.decimals && typeof cfg.decimals.plain === "number" ? cfg.decimals.plain : precision;
      hierarchy = {
        hierarchy: notation, form: form, fraction: fraction,
        places: !fraction ? 0 : detail.decimals !== undefined ? detail.decimals : sgh && cfg.precision === undefined && plainPlaces === precision ? undefined : plainPlaces,
        terms: detail.terms, depth: detail.depth, length: detail.length, tower: detail.tower === false ? Infinity : detail.tower === true ? undefined : detail.tower,
        more: detail.more === undefined || detail.more === true ? "…" : detail.more || "", powers: repeats,
        number: function (value) { return hierarchyNumber.format(value); },
        height: function (h) { // of ω↑↑h: cut, with fewer decimals where it is long
          if (h >= 1e9) return countText(h);
          var places = fraction ? hierarchy.places : 0, size = String(Math.floor(h)).length;
          if (gradual) places = gradual(size, places, "epsilon");
          var unit = Math.pow(10, places), cut = Math.floor(h * unit + Math.max(1e-4, h * unit * 1e-14)) / unit;
          return grouped(Number.isInteger(cut) ? String(cut) : cut.toFixed(places));
        }
      };
      if (!(sgh ? MetaNum._slowGrowing : MetaNum._hierarchy)) throw new Error("notation: \"" + notation + "\" needs metanum-" + (sgh ? "sgh" : "hardy") + ".js");
      // an argument as a plain number up to a million, then with e and the letters
      hierarchyNumber = createFormatter(Object.assign({}, cfg, { notation: "scientific", suffixCutoff: 1e6, transform: undefined, ordinals: undefined, hierarchyForm: undefined },
        fraction ? null : { decimals: Object.assign({}, cfg.decimals, { plain: 0 }), rounding: "floor" }));
    }
    var useCommas = cfg.useCommas !== false;
    // Decimals by kind of number; `precision` is the one for all of them.
    var kinds = cfg.decimals || {};
    // A list or a function gives them by length: [4, 3, 2] is 1.2345M, 12.345M, 123.45M. The length is the number of digits
    // before the point for "plain" and "suffix", and of the exponent or count for the others. The last entry goes on.
    var byLength = {}, listed = false;
    function kind(name, fallback) {
      var value = kinds[name] !== undefined ? kinds[name] : fallback, list = Array.isArray(value);
      if (list ? !value.length || !value.every(isPlaces) : typeof value !== "function" && !isPlaces(value)) {
        throw new Error("[MetaNumFormat] decimals." + name + " must be a number from 0 to 100, a list of them or a function of the number of digits");
      }
      if (!list && typeof value !== "function") return value;
      listed = true;
      byLength[name] = list ? function (digits) { return value[Math.min(digits, value.length) - 1]; }
        : function (digits) { var n = value(digits); if (!isPlaces(n)) throw new Error("[MetaNumFormat] decimals." + name + "(" + digits + ") must be a number from 0 to 100, not " + n); return n; };
      if (list) return Math.max.apply(null, value);
      for (var most = 0, d = 1; d <= (name === "suffix" ? 3 : 9); d++) most = Math.max(most, byLength[name](d));
      return most;
    }
    function isPlaces(n) { return typeof n === "number" && n >= 0 && n <= 100; }
    function own(name) { return kinds[name] !== undefined ? kinds[name] : precision; }
    var plainDecimals = kind("plain", precision), suffixDecimals = kind("suffix", cfg.precision === undefined ? [4, 3, 2] : precision), sciDecimals = kind("scientific", precision);
    var letterDecimals = kind("letters", precision), nameDecimals = kind("names", own("letters")), epsilonDecimals = kind("epsilon", own("letters"));
    checkKeys("decimals", kinds, ["plain", "suffix"].concat(REGIONS));
    var gradual = gradualRule(cfg.gradualDecimals);
    if (byLength.plain || byLength.scientific || byLength.letters || byLength.names || byLength.epsilon) {
      var usual = gradual || function (digits, decimals) { return decimals; };
      gradual = function (digits, decimals, name) { return (byLength[name || "scientific"] || function () { return usual(digits, decimals, name); })(digits); };
    }
    var gradualPlain = byLength.plain ? gradual : gradual && !(cfg.gradualDecimals && cfg.gradualDecimals.plain === false) ? gradual : null;
    var gradualEpsilon = byLength.epsilon ? gradual : gradual && !(cfg.gradualDecimals && cfg.gradualDecimals.epsilon === false) ? gradual : null;
    // The same rule for the letters: 3.162F9,999 and then 3.16F10,000
    var gradualLetters = byLength.letters || byLength.names ? gradual : gradual && !(cfg.gradualDecimals && cfg.gradualDecimals.letters === false) ? gradual : null;
    // Which kinds of number keep a mantissa: "3.162F5" with one, "F5.500" without
    var withMantissa = mantissaRule(cfg.mantissa);
    smallCutoff = plainDecimals >= 1 ? Math.pow(10, -plainDecimals) : 1e-3;
    // The direction for the number being written: format() turns it around after a minus sign and in reciprocals.
    var direction = rounding;
    function turned(write) {
      var before = direction;
      direction = before === "floor" ? "ceil" : before === "ceil" ? "floor" : before;
      try { return write(); } finally { direction = before; }
    }

    // num >= 0 as text. A number from the fraction of an exponent `from` carries that one's error: of a double where the
    // exponent is the stored number itself, `stored`, and more where it comes out of a tower.
    function trimFixed(num, prec, from, stored) {
      if (direction === "round" && !significantDigits) return num.toFixed(prec);
      var eng = letterEngine();
      return eng ? eng.roundDecimals(num, prec, direction, significantDigits, from ? Math.min(3e-6, 3e-11 + (stored ? 2e-15 : 1e-12) * from) : 3e-14) : num.toFixed(prec);
    }
    // mantissa and exponent as text, with the carry that rounding can cause:
    // 9.9996 and 5 at 3 digits are "1.000" and 6, not "10.000" and 5.
    function roundMantissa(mant, exp, prec) {
      var text = trimFixed(mant, mantissaPlaces(prec, exp), Math.abs(exp), true);
      return (mant >= 9.4 || direction === "ceil") && Number(text) >= 10 ? { mant: trimFixed(1, mantissaPlaces(prec, exp + 1)), exp: exp + 1 } : { mant: text, exp: exp };
    }
    // By default one decimal fewer per digit of the exponent past the fourth: 1.568e9,999, 1.57e10,000, 1.6e100,000.
    function mantissaPlaces(prec, exp) {
      return gradual ? gradual(String(Math.abs(exp)).length, prec) : prec;
    }
    // The argument x of a letter, an arrow or a tower: 1,234.568, 12,345.68, 1,234,568
    function argument(x, decimals, kind) {
      var rule = kind === "scientific" ? gradual : gradualLetters;
      if (!rule || !(x >= 1000)) return trimFixed(x, decimals);
      var text = trimFixed(x, rule(String(Math.floor(x)).length, decimals, kind || "letters")), shown = Number(text);
      return Math.floor(shown) > Math.floor(x) ? trimFixed(shown, rule(String(Math.floor(shown)).length, decimals, kind || "letters")) : text;
    }
    // "12345.678" as "12,345.678". (Not in BEAF arrays, where a comma ends the entry.)
    function grouped(text) {
      text = String(text);
      if (!useCommas || text.length < 4 || text.indexOf("e") >= 0) return text; // (1e10 is a count already)
      var from = text.charCodeAt(0) === 45 ? 1 : 0, end = text.indexOf(".");
      for (var at = (end < 0 ? text.length : end) - 3; at > from; at -= 3) text = text.slice(0, at) + "," + text.slice(at);
      return text;
    }

    // Options for the letter engine: `precision` sets its digit counts, and
    // `cfg.letter` overrides any FORMAT_OPTIONS key (useCommas, sciThreshold, …).
    // They are applied around each call and restored, so formatters with
    // different settings do not disturb each other or the global defaults.
    var letterOpts = { epsilonDecimalPlaces: epsilonDecimals, layerStyle: layers === "ordinal" ? "epsilon" : layers === "braces" ? braceLevel : layers, significantDigits: significantDigits };
    if (cfg.precision !== undefined || cfg.decimals) {
      letterOpts.decimalPlaces = plainDecimals;
      letterOpts.sciDecimalPlaces = sciDecimals;
      letterOpts.singleLetterDigits = letterDecimals;
      letterOpts.multiLetterDigits = nameDecimals;
    }
    if (cfg.useCommas !== undefined) letterOpts.useCommas = useCommas;
    if (cfg.gradualDecimals !== undefined || listed && gradual) {
      letterOpts.gradualDecimals = gradual || function (digits, decimals) { return decimals; };
      letterOpts.gradualPlain = gradualPlain !== null;
      letterOpts.gradualEpsilon = gradualEpsilon !== null;
      letterOpts.gradualLetters = gradualLetters !== null;
    }
    if (cfg.letter && typeof cfg.letter === "object") {
      for (var lk in cfg.letter) if (Object.prototype.hasOwnProperty.call(cfg.letter, lk)) letterOpts[lk] = cfg.letter[lk];
    }
    function letterFormat(core) {
      var one = oneLevel ? oneLetter(core) : towerText(core);
      if (one !== null) return one;
      var text = engineText(core);
      if (!withMantissa) return text;
      // Rewrite the αΓβ at the end from its argument x = β + log α, read off 12 decimals
      var TAIL = /(\d[\d.,]*)([A-Z][a-z]*|[εω])(-?)(\d[\d,]*)$/, tail = TAIL.exec(text);
      if (tail === null || withMantissa(tail[2])) return text;
      var before = letterOpts, way = direction, exact;
      letterOpts = Object.assign({}, letterOpts, EXACT_DIGITS);
      direction = "round";
      try { exact = engineText(core); } finally { letterOpts = before; direction = way; }
      var at = TAIL.exec(exact);
      if (at === null) return text;
      var alpha = Number(at[1]), log = /[a-z]a$|^[A-Z]a$/.test(at[2]) ? Math.log(alpha / 2) / Math.log(5) : Math.log10(alpha);
      var write = function () { return exact.slice(0, at.index) + tailText(at[2], nearWhole(at[3] ? Number(at[4]) - log : Number(at[4]) + log), at[3]); };
      // a larger argument is a smaller value after a minus sign, and in "E-…"
      return (core.sign < 0) !== (core.sign === 2 || core.sign === -2) ? turned(write) : write();
    }
    // oneLevel: true. The value as Γ(x) with one letter Γ, or null where it has one already or stands past the names
    function oneLetter(core) {
      if (core.sign !== 1 || core.layer > 0) return null;
      var tower = towerText(core);
      if (tower !== null) return tower;
      var pair = twoLevels ? twoLetters(core) : null;
      if (pair !== null) return pair;
      var eng = letterEngine(), top = finiteTop(core), at = top ? null : eng && eng.leadingLevel ? eng.leadingLevel(core) : null;
      if (top && top.level > 2 && top.level <= 10 && (top.height < 1e9 || top.level === 10) && !(top.level === 10 && top.height > 10 && nesting === 2)) return top.height < 1e9 ? tailText(letterForLevel(top.level), top.height, "") : "N" + countBehind(top.height);
      var height = top && top.level >= 10 ? finiteLevel(core) : 0; // 10{11.5}10 is Aa at 11.5
      if (height > 10 && height < 1e9) return tailText("Aa", nearWhole(height), "");
      if (layers !== "symbols" && layers !== "epsilon" && layers !== "names") return null; // the other styles have one Ab there already
      if (at === null || at.level.length !== 2 || at.level[1] !== 1 || at.level[0] !== 1 || at.x > 10) return null;
      return tailText("Ab", nearWhole(at.x), "");
    }
    // From F(eChainCutoff + 1) on a tower is written by its height: ee1.000e10 is F4 and eee1.000e10 is 1.000F5. (By how it is
    // stored it changed at 10^10^10^10^9.007e15, in the middle of nothing.)
    function towerText(core) {
      if (core.sign !== 1 || core.layer > 0 || core.array.length > 1) return null;
      var row = core.array[0];
      if (!(row[1] > 0) || row.length > 2 && row.slice(2).some(Boolean)) return null;
      var top = finiteTop(core);
      return top && top.level === 2 && top.height >= eChainCutoff + 1 - 1e-12 && top.height < 1e9 ? tailText("F", nearWhole(top.height), "") : null;
    }
    // nesting: 2. From Γ(10) to Γ(Γ(10)), which are 2 and 3 for the next letter: Γ and the text of what it is applied to.
    // Null elsewhere, and where the usual text has Γ already, 1.000H4,674. Null too where it would be an array in an array:
    // from 10{ω·4+1}10 up {10, 2.274, 3, 5} is easier to read than {10, {10, 7.610, 1, 5}, 2, 5}.
    // `inner`: for the part behind the first level, which has one level too, except where that would leave out its argument:
    // 10{{{1}}}10 for 10{{{1}}}1.000F5, right after 10{{{1}}}1,227.
    function twoLetters(core, inner) {
      var rows = core.array, top = rows[rows.length - 1], at, below, rest;
      if (rows.length === 1) {
        if (inner) return null;
        var k = top.length - 1;
        while (k > 0 && !top[k]) k--;
        if (k < 2 || k > 9 || top[k] !== 1) return null; // (from N10 on it is Aa: 2.077Aa10)
        at = finiteTop(core);
        if (!at || at.level !== k + 1 || at.height > 3 - 1e-9) return null;
        return letterForLevel(k) + innerText([top.slice(0, k)]);
      }
      var eng = letterEngine();
      if (top.length !== 3 || !eng || !eng.leadingLevel) return null;
      at = eng.leadingLevel(core);
      below = top.slice(1);
      var bracing = layers === "braces" && at !== null && !isSquare(at, core); // (top.length is 3: below 10{ω^2+1}10)
      // (but 10{{50}}1e20 is 10{{50}}10 or 10{{51}}2.000 in at.x, less than 10{{50}}50: that has its argument below)
      var unseen = at !== null && top[0] === 1 && (at.level[0] === below[0] + 1 ? at.x < 2.001 : at.x === 10) && !(rows.length === 2 && rows[0].length === 1 && rows[0][0] < 1e9);
      if (bracing && at.level[0] > 10 && !unseen) return braced(at.level, heightText(nearWhole(at.x), nameDecimals)); // 10{{12,345}}10
      // (a small argument is not seen in at.x: then it is the level itself with 10)
      if (at === null || top[0] !== 1 || (at.level[0] === below[0] + 1 ? at.x > 3 - 1e-9 : at.x !== 10)) return null;
      rest = rows.slice(0, -1);
      var plain = rest.length === 1 && rest[0].length === 1 ? rest[0][0] : Infinity;
      if (plain <= 10 || inner && at.x !== 10 && at.x > 2.001) return null;
      if (below.join() === "0,1") return plain < 1e9 ? null : "Aa" + innerText(rest);
      if (!bracing) return null;
      var y = below[0] > 0 || plain >= 1e9 ? innerText(rest) : "", isArray = below[1] > (below[0] > 0 ? 3 : 4);
      if (isArray && y.indexOf("{") >= 0) {
        // {10, 2.274, 3, 5} without it, but {10, 2.000, 2, 5} would be less than {10, 1.000Ab5, 1, 5}
        y = unseen ? nameText(rest) : "{";
        if (y === "{") return null;
      }
      if (below[0] > 0) return braced(below, y);
      // 10{ω·3}y is 10{ω·2+y}10
      if (plain < 1e9) {
        var whole = Math.floor(plain + 1e-9), f = plain - whole;
        return f < 1e-9 ? braced([whole, below[1] - 1], "10") : braced([whole + 1, below[1] - 1], heightText(2 * Math.pow(5, f), nameDecimals));
      }
      return isArray ? "{10, 10, " + inArray(y) + ", " + below[1] + "}" : "10" + "{".repeat(below[1]) + y + "}".repeat(below[1]) + "10";
    }
    // 10{ω·9+10}10 is 10{ω^2}10, but 10{ω·9+10}1e20, with a 10 in at.x as well, is not
    function isSquare(at, core) { return at.level.join() === "10,9" && at.x === 10 && core.array[core.array.length - 1].join() !== "1,10,9"; }
    function braced(level, text) {
      if (exponentLetter === "e") text = text.replace(/^E+(?=\d)/, function (es) { return es.toLowerCase(); });
      var style = beafStyle;
      beafStyle = "braces";
      try { return level[1] < 4 ? beafText(level, text) : beafText(level, inArray(text)); } finally { beafStyle = style; }
    }
    function inArray(text) { return text.replace(/(\d),(?=\d)/g, "$1"); } // a comma ends the entry there
    // The same as one name, 1.000Ab10 for 10{{1}}10 and 1.000Bb4 for 10{{{1}}}4. An array past the names, {10, 5, 26, 2} for 10{{26}}5
    // (each is asked for more than once on the way down a long value)
    var memo = new Map();
    function remember(kind, rows, write) {
      // (letterOpts: the exact texts are written with others)
      var key = [kind, direction, letterOpts.singleLetterDigits, letterOpts.multiLetterLimit, letterDecimals, nameDecimals, beafStyle, oneLevel, insideArray, exponentLetter, JSON.stringify(rows)].join();
      if (!memo.has(key)) {
        if (memo.size > 200) memo.clear();
        var text = write(rows);
        memo.set(key, text);
        return text;
      }
      return memo.get(key);
    }
    function nameText(rows) { return remember("name", rows, writeName); }
    function innerText(rows) { return remember("inner", rows, writeInner); }
    function writeName(rows) {
      var core = new MetaNum.Core(0);
      core.sign = 1; core.layer = 0; core.array = rows;
      core.normalize();
      var eng = letterEngine(), at = eng && eng.leadingLevel ? eng.leadingLevel(core) : null;
      if (at === null || at.level.length !== 2) return "{";
      var top = core.array[core.array.length - 1], below = top.slice(1), rest = core.array.slice(0, -1);
      // Just past a level, where at.x is 2.000: what the level below is applied to
      if (top[0] === 1 && (at.level[0] === below[0] + 1 ? Number(argument(at.x, nameDecimals)) <= 2 : at.x === 10) && !(rest.length === 1 && rest[0].length === 1 && rest[0][0] < 1e9)) {
        var y = innerText(rest);
        if (y.indexOf("{") >= 0) y = nameText(rest);
        if (y !== "{") return "{10, " + (below[0] ? inArray(y) + ", " + below[0] + ", " + (below[1] + 1) : "10, " + inArray(y) + ", " + below[1]) + "}";
      }
      if (at.level[0] > 25 || at.level[1] > 26) return "{10, " + inArray(heightText(nearWhole(at.x), nameDecimals)) + ", " + (at.level[0] ? at.level[0] + ", " + (at.level[1] + 1) : "10, " + at.level[1]) + "}";
      return tailText(String.fromCharCode(64 + at.level[1], 97 + at.level[0]), nearWhole(at.x), "");
    }
    // One level, and F instead of ee
    function writeInner(rows) {
      var core = new MetaNum.Core(0);
      core.sign = 1; core.layer = 0; core.array = rows;
      core.normalize();
      var whole = twoLetters(core, true);
      if (whole !== null) return whole;
      twoLevels = false;
      try {
        var top = rows.length === 1 && rows[0].length > 1 && core.gte("EE10") ? finiteTop(core) : null;
        return top && top.level === 2 && top.height < 1e9 ? tailText("F", top.height, "") : letterFormat(core);
      } finally { twoLevels = nesting === 2; }
    }
    var EXACT_DIGITS = { sciDecimalPlaces: 12, singleLetterDigits: 12, multiLetterDigits: 12, epsilonDecimalPlaces: 12, useCommas: false, significantDigits: 0,
      gradualDecimals: function (digits, decimals) { return decimals; } };
    // Γ(x) as "F5.500" or as "3.162F5"
    function tailText(letter, x, minus) {
      var region = regionOf(letter), rule = region === "scientific" ? gradual : region === "epsilon" ? gradualEpsilon : gradualLetters;
      var decimals = region === "scientific" ? sciDecimals : region === "letters" ? letterDecimals : region === "names" ? nameDecimals : epsilonDecimals;
      if (letter === "ω" && x < 2) decimals = Math.max(x < 1.1 ? 4 : 2, decimals + 1); // below ω^2, as in the engine
      if (/^[G-N]$/.test(letter) && x > 2 && x < 3) decimals = Math.max(1, decimals); // 1.1H2 comes after 1G7,000 and is more than 1H2
      if (letter === "Ab" && x < 3) decimals = Math.max(x < 2.1 ? 3 : 2, decimals); // Aa1e15 is Ab2.0102
      var places = function (n) { return rule ? rule(String(Math.floor(n)).length, decimals, region) : decimals; };
      if (withMantissa && !withMantissa(letter)) {
        // x carries an error of about 3e-11, more for a large count or a name: that much is not a reason to round
        var near = Math.round(x * 1000) / 1000, error = region === "names" || region === "epsilon" ? 3e-6 : Math.min(3e-6, 3e-11 + 1e-12 * x);
        if (Math.abs(x - near) < error) x = near;
        var text = trimFixed(x, places(x));
        if (String(Math.floor(Number(text))).length > String(Math.floor(x)).length) text = trimFixed(Number(text), places(Number(text)));
        if (Number(text) >= 1e9 && region !== "scientific") return letter + minus + countBehind(Number(text));
        return letter + minus + grouped(text);
      }
      var whole = Math.floor(x), limit = letter.length > 1 && letter.slice(-1) === "a", f = x - whole;
      var alpha = trimFixed(limit ? 2 * Math.pow(5, f) : Math.pow(10, f), places(whole), whole);
      // Just past 10{ω}10^9, 1Ab2 would be 10{ω}10
      if (letter === "Ab" && whole < 10 && Number(alpha) === 1) for (var d = places(whole) + 1; d <= 4 && Number(alpha) === 1; d++) if (Math.pow(10, f) - 1 >= 0.5 * Math.pow(10, -d)) alpha = trimFixed(Math.pow(10, f), d);
      if (Number(alpha) >= 10) {
        whole++;
        if (whole >= 1e9) return letter + countBehind(whole);
        alpha = trimFixed(limit ? 2 : 1, places(whole));
      }
      return alpha + letter + grouped(whole);
    }
    // A count from 10^9 on, in every notation: F1.500e9, G1.500e9, 10{3}1.500e9
    function countText(h) { return tailText("e", Math.log10(h), ""); }
    // Behind a letter, without a mantissa: "FE9.280", since "Fe" is the name after "Fd"
    // The number inside 10{ω}…: no suffix there either
    function countInside(inner) {
      var h = inner.toNumber();
      return h >= 1000 && h < 1e300 ? countOf(h, letterDecimals) : formatPositive(inner);
    }
    function countBehind(h) { return countText(h).replace(/^e/, "E"); }
    function countOf(h, decimals, kind) { return h >= 1e9 ? countText(h) : grouped(argument(h, decimals, kind)); }
    // 10^x for x >= 1000 or so, and below 1: "e12,345.20", "e-12.500"
    function exponentText(x) {
      return x < 0 ? turned(function () { return tailText("e", -x, "-"); }) : tailText("e", x, "");
    }

    function engineText(core) {
      var eng = letterEngine();
      if (!eng) return core.toString();
      var opts = eng.FORMAT_OPTIONS, saved = {}, k;
      letterOpts.rounding = direction;
      for (k in letterOpts) { saved[k] = opts[k]; opts[k] = letterOpts[k]; }
      try {
        return eng.format(core, sciDecimals);
      } finally {
        for (k in saved) opts[k] = saved[k];
      }
    }

    // The exponent of each suffix for parse(): as written, and in lower case where only one suffix has that
    // spelling ("m" and "M" can both be suffixes, and then only the exact one counts).
    var suffixMap = Object.create(null), looseMap = Object.create(null);
    var checking = false; // while the suffixes themselves are looked at, "10 million" is only a number if they say so
    function readSuffixes() {
      checking = true;
      var names = suffixes.map(function (suffix) { return suffix.trim(); });
      function refuse(name, why) { throw new Error("suffixes: " + JSON.stringify(name) + " " + why); }
      if (ownNames) names.forEach(function (name, i) {
        if (i === 0 || !name) return;
        if (names.indexOf(name, 1) !== i) refuse(name, "is there twice, so 1.5" + name + " would be two numbers");
        // "e5" would turn 1.5 thousand into the text of 150,000 ("1.5e5"), and "Ab3" or "0" are no better
        if (/^\d/.test(name) || !parse("10" + suffixes[i]).isNaN()) refuse(name, "after a number is the text of another number");
      });
      names.forEach(function (name, i) {
        if (i === 0 || !name) return;
        var low = name.toLowerCase();
        suffixMap[name] = i * 3;
        looseMap[low] = looseMap[low] === undefined ? i * 3 : null;
      });
      checking = false;
    }
    // "1.235M", "2.5 million", "3千" by this formatter's suffixes; null for other text
    function readSuffixed(text) {
      var m = /^(-?\d+(?:\.\d+)?)(\D.*)$/.exec(text);
      if (!m) return null;
      var name = m[2].trim(), exp = suffixMap[name];
      if (exp === undefined) exp = looseMap[name.toLowerCase()];
      if ((exp === undefined || exp === null) && !checking) {
        // The names everybody knows. Short ones only without a list of your own, where "m" may be a thousand
        exp = Words.longExponent(name);
        if (exp === null && !ownNames) exp = Words.shortExponent(name);
      }
      return exp === undefined || exp === null ? null : MetaNum.fromMantissaExponent(Number(m[1]), exp);
    }

    function formatPlain(val) {
      if (val === 0) return notation === "beaf" ? "{0}" : "0";
      // Too small for `precision` decimals: this printed 0.000 down to 1e-308, while
      // smaller values (held by their exponent) printed correctly.
      if (val < smallCutoff) return formatELevel(Math.log10(val));
      if (notation === "beaf") return "{" + (Number.isInteger(val) ? String(val) : trimFixed(val, plainDecimals)) + "}";
      if (val < suffixCutoff) {
        if (Number.isInteger(val)) return grouped(val);
        // 999.999, 1,234.57, 12,345.7, 123,457
        var fixed = trimFixed(val, gradualPlain && (val >= 1000 || byLength.plain) ? gradualPlain(String(Math.floor(val)).length, plainDecimals, "plain") : plainDecimals);
        if (gradualPlain && (val >= 999 || byLength.plain) && String(Math.floor(Number(fixed))).length > String(Math.floor(val)).length && Number(fixed) >= (byLength.plain ? 1 : 1000) && Math.floor(Number(fixed)) > Math.floor(val)) fixed = trimFixed(Number(fixed), gradualPlain(String(Math.floor(Number(fixed))).length, plainDecimals, "plain"));
        if (val < suffixCutoff - 1 && direction !== "ceil" || Number(fixed) < suffixCutoff) return grouped(fixed);
        val = suffixCutoff; // 999.9999 rounds up to the first suffix
      }
      var exp = Math.floor(Math.log10(val));
      var suffixed = formatSuffix(exp, val);
      if (suffixed !== null) return suffixed;
      if (notation === "hypere") return "E" + trimFixed(Math.log10(val), sciDecimals);
      if (withMantissa && !withMantissa("e")) return exponentText(Math.log10(val));
      var r = roundMantissa(val / Math.pow(10, exp), exp, sciDecimals);
      return r.mant + "e" + grouped(r.exp);
    }

    // 1.2345, 12.345 and 123.45, or by decimals.suffix. 9.99996 is 10.000 and not 10.0000
    function suffixMantissa(x, from) {
      var rule = byLength.suffix, size = String(Math.floor(x)).length;
      var text = trimFixed(x, rule ? rule(size) : suffixDecimals, from), after = String(Math.floor(Number(text))).length;
      return rule && after > size && after <= 3 ? trimFixed(Number(text), rule(after)) : text;
    }
    // "1.235M" for the plain value val with exponent exp, or for 10^exp when val is null;
    // null where no suffix applies. A mantissa that rounds to 1000 takes the next suffix.
    function formatSuffix(exp, val) {
      if ((notation !== "auto" && notation !== "suffix" && !words) || !(exp < sciCutoffExp)) return null;
      var idx = Math.floor(exp / 3);
      if (idx < 1 || !nameOf(idx)) return null; // "" is a power of 1000 without a name
      var scaled = val === null ? Math.pow(10, exp - idx * 3) : val / Math.pow(10, idx * 3);
      var text = suffixMantissa(scaled, val === null ? exp : 0);
      if (scaled < 999 && direction !== "ceil" || Number(text) < 1000) return text + nameOf(idx);
      if (nameOf(idx + 1) && (idx + 1) * 3 < sciCutoffExp) return suffixMantissa(1, 0) + nameOf(idx + 1);
      return withMantissa && !withMantissa("e") ? exponentText((idx + 1) * 3) : trimFixed(1, mantissaPlaces(sciDecimals, (idx + 1) * 3)) + "e" + grouped((idx + 1) * 3);
    }

    function formatELevel(eVal) {
      if (notation === "beaf") {
        var entry = function (x) { return x >= 1e9 ? countText(x) : argument(x, sciDecimals, "scientific"); };
        if (eVal < 0) return inverse("{10, " + turned(function () { return entry(-eVal); }) + "}");
        return "{10, " + entry(eVal) + "}";
      }
      if (withMantissa && Math.abs(eVal) < 1e9 && (eVal < 0 || notation !== "hypere" && notation !== "arrow") && !withMantissa("e")) {
        var named = eVal < 0 ? null : formatSuffix(eVal, null);
        return named !== null ? named : exponentText(eVal);
      }
      if (eVal < 0) {
        // Sub-unit 10^(-|eVal|)
        var pe = -eVal;
        if (pe < 1e9) {
          var fl = Math.floor(pe);
          var frac = fl - pe; // in (-1, 0]
          var mant = Math.pow(10, frac + 1);
          var expOut = fl + 1;
          var rs = roundMantissa(mant, -expOut, sciDecimals);
          return rs.mant + "e" + grouped(rs.exp);
        }
        return inverse(turned(function () { return formatELevel(pe); }));
      }
      var suffixed = formatSuffix(eVal, null);
      if (suffixed !== null) return suffixed;
      if (notation === "hypere") return "E" + countOf(eVal, sciDecimals, "scientific");
      if (notation === "arrow") return "10{1}" + countOf(eVal, sciDecimals, "scientific");
      if (eVal < 1e9) {
        var eFloor = Math.floor(eVal);
        var r = roundMantissa(Math.pow(10, eVal - eFloor), eFloor, sciDecimals);
        if (r.exp >= 1e9) return "e" + countText(r.exp);
        return r.mant + "e" + grouped(r.exp);
      }
      return "e" + countText(eVal);
    }

    function formatTowerTier0(eLayer, mag) {
      // Value = 10^(10^(...^mag)) with eLayer nested 10^
      var magSlog0 = 0;
      if (mag > 1) {
        var c0 = mag;
        while (c0 >= 10) { c0 = Math.log10(c0); magSlog0++; }
        magSlog0 += Math.log10(c0);
      }
      var towerH = eLayer + magSlog0;
      if (notation === "hypere") {
        // E a#b is E applied b times to a, so E1#h = 10^^h (E10#h is 10^^(h+1)).
        if (eLayer <= 3) return "E" + countOf(mag, letterDecimals) + "#" + eLayer;
        return "E1#" + countOf(towerH, letterDecimals);
      }
      if (notation === "beaf") {
        return beafText([2], heightText(towerH));
      }
      if (notation === "arrow") {
        return "10{2}" + countOf(towerH, letterDecimals);
      }
      // From 10^9 on an exponent is written by its own exponent, as after one "e"
      while (mag >= 1e9 && !(eLayer === eChainCutoff - 1 && mag < 1e10)) { mag = Math.log10(mag); eLayer++; }
      if (eLayer < eChainCutoff) {
        // e.g. eLayer=2 -> "ee500", eLayer=3 -> "eee500"
        var prefix = psiVariant === "rle" ? formatRepeat("e", eLayer) : "e".repeat(eLayer);
        return prefix + (mag >= 1e9 && /[A-Z]$/.test(prefix) ? countBehind(mag) : countOf(mag, letterDecimals));
      }
      // Tetration / F-level: height = eLayer + slog10(mag)
      var magSlog = 0;
      if (mag > 1) {
        var cur = mag;
        while (cur >= 10) { cur = Math.log10(cur); magSlog++; }
        magSlog += Math.log10(cur);
      }
      var height = eLayer + magSlog;
      if (psiVariant === "lazy") {
        return "F" + (height >= 1e9 ? countBehind(height) : countOf(height, letterDecimals));
      }
      if (psiVariant === "rle") {
        return formatRepeat("e", eLayer) + grouped(argument(mag, letterDecimals));
      }
      if (height >= 1e9) return "F" + countBehind(height);
      // 'prefixed': mantissa * F(intHeight) where mantissa = 10^frac, or F(height) with mantissa: false
      return tailText("F", height, "");
    }

    // Top of a finite-arrow value above tetration: { level, height } with the
    // value equal to 10{level}height, height real. The core computes it from
    // every level of the row (MetaNum._arrowCoordinate), so 10^^(10^100) is
    // 10{3}2.362 and not 10{3}3. null for ordinal rows and layers, which
    // arrow / BEAF / Hyper-E cannot spell.
    function finiteTop(core) {
      var CoreMetaNum = core.constructor;
      if (typeof CoreMetaNum._arrowCoordinate !== "function") return null;
      return CoreMetaNum._arrowCoordinate(core);
    }
    function heightText(h, decimals) {
      if (h >= 1e9) return countText(h);
      return Number.isInteger(h) ? String(h) : argument(h, decimals === undefined ? letterDecimals : decimals);
    }
    // The argument x of 10{front}…10{level}x: 10{{2}}4 is exactly that, and what is only close to it is 10{{2}}4.000
    function levelArgument(core, front, level, x) {
      if (!Number.isInteger(x) || x >= 1000) {
        var shown = heightText(x, nameDecimals), whole = Math.floor(x);
        // just past 10{ω}10{ω}1.000e10, where 10{ω+1}3.000 would be less than that
        if (nesting === Infinity && x < 1000 && x - whole > 1e-9) for (var d = nameDecimals + 1; d <= 9 && Number(shown) === whole; d++) shown = trimFixed(x, d);
        return shown;
      }
      var steps = front.concat([level]), y = x, z = 0;
      if (level[0] === 0) { // 10{ω·2}4 stands for 10{ω+4}10
        steps[front.length] = level = level.slice();
        while (level[z] === 0) z++;
        level[z]--;
        level[z - 1] = x;
        y = 10;
      }
      var value = steps.reduceRight(function (v, step) { return applyLevel(step, v); }, MetaNum.from(y));
      return sameRows(value.toCore().array, core.array) ? String(x) : argument(x, nameDecimals);
    }
    // A long list of rows is cut at the bottom, so the lowest row does not count there
    function sameRows(a, b) {
      var n = Math.min(a.length, b.length), cut = n > 10 && a[0].join() === "10" && b[0].join() === "10";
      if (!cut && a.length !== b.length) return false;
      for (var i = 1; i <= (cut ? n - 2 : n); i++) if (a[a.length - i].join() !== b[b.length - i].join()) return false;
      return true;
    }

    // ── Levels from ω up ──────────────────────────────────────────────────
    // The letter text of a value as levels: { front: [level…], level, x } for 10{front}…10{level}x with a plain
    // number x, or { front, inner } with a value below 10{ω}10 behind the levels. A level is its coefficients, ω·2+3
    // is [3, 2]. Null where the letters have a symbol in front or more than `limit` of them.
    function levelsOf(core, limit) {
      var eng = letterEngine();
      if (!eng || core.layer > 0) return null;
      var before = letterOpts, text;
      letterOpts = { multiLetterLimit: limit, multiLetterRepeatThreshold: 2, multiLetterDigits: 12, singleLetterDigits: 12, sciDecimalPlaces: 12, gradualDecimals: gradualRule({ after: 99 }),
        significantDigits: 0, layerStyle: "symbols", useCommas: false, sciThreshold: 9 };
      try { text = engineText(core); } finally { letterOpts = before; }
      var front = [], m;
      while ((m = /^[A-Z][a-z]+/.exec(text))) { front.push(coefficients(m[0])); text = text.slice(m[0].length); }
      // One level for all of it: 10{ω·3}10{ω·2+9}6.191 is 10{ω·3+1}2.992. (Not 10{ω}631, which is 10{631}10.)
      // And the whole levels from 10{ω^2}10 up, which the letters write with a symbol.
      if (/^[^\dA-Z]/.test(text) || oneLevel && front.length && !(front.length === 1 && front[0].join() === "0,1" && /^[\d.]+$/.test(text))) {
        var one = eng.leadingLevel ? eng.leadingLevel(core) : null;
        if (one && (oneLevel || one.x === 10)) return { front: [], level: one.level, x: nearWhole(one.x) };
      }
      m = /^([\d.]+)([A-Z][a-z]+)(\d+)$/.exec(text);
      if (m) {
        var level = coefficients(m[2]), x = Number(m[3]) + (level[0] === 0 ? Math.log(Number(m[1]) / 2) / Math.log(5) : Math.log10(Number(m[1])));
        return collapsed({ front: front, level: level, x: nearWhole(x) });
      }
      if (front.length === 0 || !/^[A-Z\d.]+$/.test(text)) return null;
      var inner = /^[\d.]+(?:E\d+)?$/.test(text) ? new MetaNum(text) : MetaNum.fromCore(Parse.readLetters(text) || new MetaNum.Core(text));
      var position = inner.gte(10000000000) ? finiteLevel(inner.toCore()) : 0; // 10{3.16}10 is 10{ω}3.16
      if (front[front.length - 1].join() === "0,1" && position >= 1 && position <= 10) return collapsed({ front: front, level: [0, 1], x: nearWhole(position) });
      return { front: front, inner: inner };
    }
    // The real level x of a value 10{x}10 below 10{ω}10, or 0
    function finiteLevel(core) {
      var top = finiteTop(core);
      if (!top) return 0;
      var level = top.level, h = top.height;
      if (h > 10) { // 10{3}h is 10{4}(1 + its height one level up)
        for (var z = 0; h > 10; z++) h = Math.log10(h);
        z += Math.log10(h);
        for (var i = 3; i <= level + 1 && i < 60; i++) z = 1 + Math.log10(z);
        h = 1 + z;
        level++;
      }
      return level - 1 + Math.log(h / 2) / Math.log(5);
    }
    // 10{ω}10{ω}4.2 is 10{ω+1}2.623, while the argument is up to 10
    function collapsed(at) {
      while (at.front.length && at.x >= 1 && at.x <= 10 && at.front[at.front.length - 1].join() === at.level.join()) {
        for (var n = 0; at.front.length && at.front[at.front.length - 1].join() === at.level.join(); n++) at.front.pop();
        at.x = nearWhole(n + 1 + Math.log10(at.x));
        at.level[0]++;
      }
      return at;
    }
    function nearWhole(x) { return Math.abs(x - Math.round(x)) < Math.min(1e-6, 1e-9 * Math.max(1, x)) ? Math.round(x) : x; }
    function coefficients(name) {
      var out = [name.charCodeAt(0) - 64];
      for (var i = 1; i < name.length; i++) out.unshift(name.charCodeAt(i) - 97);
      return out;
    }

    // One level, just past the next one: 10{ω+9}10^10 is already 10{ω+10}2.00005, and "10{ω+10}2.000" is 10{ω+9}10, less than the text
    // before it. More decimals where up to 4 show it, else what 10{ω+9} is applied to: 10{ω+9}1.812F3. Null elsewhere.
    function justPast(core, arrays) {
      var rows = core.array, top = rows[rows.length - 1], eng = letterEngine();
      if (!oneLevel && !(arrays && nesting === Infinity) || core.layer > 0 || top.length !== 3 || top[0] !== 1 || !eng || !eng.leadingLevel) return null;
      var rest = rows.slice(0, -1), at = eng.leadingLevel(core), below = top.slice(1);
      if (at === null || rest.length === 1 && rest[0].length === 1 && rest[0][0] < 1e9) return null;
      var up = at.level[0] === below[0] + 1 && at.level[1] === below[1], f = up ? at.x - 2 : at.x === 10 ? 0 : 1;
      if (f >= 1 || f < 0 || f > 0 && Number(argument(2 + f, nameDecimals)) > 2) return null;
      var write = function (level, b, nested) {
        if (!arrays) return "10{ω" + (level[1] > 1 ? times + level[1] : "") + (level[0] ? "+" + level[0] : "") + "}" + b;
        if (beafStyle === "braces" && level[1] < 4) return level[0] ? beafText(level, b) : "10" + "{".repeat(level[1]) + b + "}".repeat(level[1]) + "10";
        return b.indexOf("{") >= 0 && !nested || b === "{" ? null : level[0] ? "{10, " + inArray(b) + ", " + level[0] + ", " + (level[1] + 1) + "}" : "{10, 10, " + inArray(b) + ", " + level[1] + "}";
      };
      for (var d = nameDecimals + 1; d <= 4; d++) {
        var more = trimFixed(2 + f, d);
        if (Number(more) > 2) return write([below[0] + 1, below[1]], more);
      }
      var two = write(below, innerText(rest));
      for (; two === null && d <= 9; d++) if (Number(trimFixed(2 + f, d)) > 2) return write([below[0] + 1, below[1]], trimFixed(2 + f, d)); // no array in an array
      return two === null ? write(below, nameText(rest), true) : two;
    }

    // layers: "ordinal". ω·a+b with its argument up to ω², "10{ω·2+3}4.500"; from there one number rises through
    // 10{ω^2·1.000}10, 10{ω^(ω·3.250)}10 and 10{ω^ω^(ω^2·1.500)}10, digits read with ω as 10, to 2.000ε4.
    function ordinalFormat(core) {
      var eng = letterEngine(), at = eng ? eng.ordinalPosition(core) : null;
      if (at === null || at.layer === 0 && at.index < 100) {
        var levels = levelsOf(core, 2);
        if (levels === null) return letterFormat(core);
        var past = levels.front.length ? null : justPast(core, false);
        if (past !== null) return past;
        var name = function (c) { return "10{" + (c.length === 1 ? c[0] : "ω" + (c[1] > 1 ? times + c[1] : "") + (c[0] ? "+" + c[0] : "")) + "}"; };
        return levels.front.map(name).join("") + (levels.level ? name(levels.level) + grouped(levelArgument(core, levels.front, levels.level, levels.x)) : countInside(levels.inner));
      }
      var alpha = Math.max(1, at.index), towers = at.layer;
      while (alpha >= 10) { alpha = Math.log10(alpha); towers++; }
      if (towers > 3) return letterFormat(core);
      var power = Math.floor(alpha + 1e-12), c = trimFixed(Math.pow(10, Math.max(0, alpha - power)), nameDecimals, 1);
      if (Number(c) >= 10) { c = trimFixed(1, nameDecimals); power++; }
      if (power === 10) { power = 1; towers++; }
      if (towers > 3) return tailText("ε", towers, "");
      return "10{" + ["", "ω^(", "ω^ω^("][towers - 1] + (power === 1 ? "ω" : "ω^" + power) + times + c + (towers > 1 ? ")" : "") + "}10";
    }

    // layers: "braces". From 10{ω+1}10 to 10{ω^2}10, "10{{6}}4.472" and "{10, 2.587, 5, 6}"; from there "10{ω^2·6.309}10".
    // The letter engine calls it for the levels it has no one name for.
    function braceLevel(core, digits, letterDigits) {
      if (letterDigits !== undefined) {
        if (!oneLevel) return towerText(core);
        var both = [letterDecimals, nameDecimals];
        letterDecimals = letterDigits;
        nameDecimals = digits;
        try { return oneLetter(core); } finally { letterDecimals = both[0]; nameDecimals = both[1]; }
      }
      var before = nameDecimals, style = beafStyle, one = oneLevel, eng = letterEngine();
      nameDecimals = digits;
      oneLevel = nesting <= 2;
      beafStyle = "braces";
      var at = eng.leadingLevel(core);
      try { return at !== null && at.level.length === 2 && !isSquare(at, core) && beafFormat(core) || ordinalFormat(core); } finally { nameDecimals = before; beafStyle = style; oneLevel = one; }
    }

    // {10, b, c, d, e…} is 10{c + ω(d-1) + ω²(e-1) + …}b, and with d-1 = 1, 2… it is also written 10{{c}}b, 10{{{c}}}b.
    var insideArray = false;
    function beafText(level, b) {
      if (beafStyle === "braces" && !insideArray && level.length <= 2 && (level[1] || 0) < 4) {
        var depth = (level[1] || 0) + 1;
        // a long count as in the names: 10{{1}}1.500e11
        var plain = /^[\d.]+$/.test(b), count = plain && depth > 1 && Number(b) >= 1e9 ? exponentText(Math.log10(Number(b))) : plain ? grouped(b) : b;
        return "10" + "{".repeat(depth) + (depth > 1 && level[0] >= 1e9 ? exponentText(Math.log10(level[0])) : grouped(level[0])) + "}".repeat(depth) + count;
      }
      return "{10, " + inArray(b) + ", " + level.map(function (c, i) { return i ? c + 1 : c; }).join(", ") + "}";
    }
    function beafFormat(core) {
      var levels = levelsOf(core, 10);
      if (levels === null) return null;
      var past = levels.front.length ? null : justPast(core, true);
      if (past !== null) return past;
      // Past 10{{{{v}}}}10 a level has no form with braces: {10, 10, v, 5}, and then the rest is in arrays too
      insideArray = levels.front.some(function (c) { return c.length > 2 || c[1] > (c[0] === 0 ? 4 : 3); });
      try { return beafLevels(levels, core); } finally { insideArray = false; }
    }
    function beafLevels(levels, core) {
      var text, i, z, level;
      if (levels.inner) {
        text = formatPositive(levels.inner);
        if (beafStyle === "braces" && !insideArray && levels.inner.gte(1e9) && levels.inner.lt(1e36)) text = exponentText(levels.inner.log10().toNumber()); // 5.000e9 and not 5.000B
      } else {
        level = levels.level.slice();
        var x = levels.x;
        if (level[0] === 0) { // 10{ω·2}4.5 is 10{ω+4.5}10, and 10{α+f}10 is 10{α+1}(2·5^f)
          for (z = 1; level[z] === 0;) z++;
          level[z]--;
          for (i = z - 1; i >= 0; i--) {
            level[i] = Math.floor(x + 1e-9);
            x = Math.max(0, x - level[i]) * (i ? 10 : 1);
          }
          while (level.length > 1 && !level[level.length - 1]) level.pop();
          if (x < 1e-9 && level[0] > 0) x = 10;
          else { level[0]++; x = 2 * Math.pow(5, x); }
        }
        text = levelArgument(core, levels.front, level, nearWhole(x));
        // Just past 10{{3}}10 is 10{{4}}2.000, the same number: after 10{{3}}1.000Ab9, 10{{3}}10.000 would look like less.
        if (nearWhole(x) === 10 && text !== "10" && level.length === 2 && level[0] > 0 && (level[0] < 10 || level[0] === 10 && level[1] < 9)) {
          level = level[0] < 10 ? [level[0] + 1, level[1]] : [1, level[1] + 1];
          text = argument(2, nameDecimals);
        }
        text = beafText(level, text);
      }
      for (var f = levels.front.length - 1; f >= 0; f--) {
        level = levels.front[f];
        if (level[0] > 0) { text = beafText(level, text); continue; }
        // 10{ω·a}v is {10, 10, v, a}, 10{ω²}v is 10{ω·v}10 = {10, 10, 10, v}
        for (z = 1; level[z] === 0;) z++;
        if (beafStyle === "braces" && !insideArray && level.length === 2) { // 10{ω·2}v is 10{{v}}10
          text = "10" + "{".repeat(level[1]) + text + "}".repeat(level[1]) + "10";
          continue;
        }
        var entries = ["10", "10"];
        for (i = 1; i < z; i++) entries.push("10");
        entries.push(inArray(text));
        for (i = z; i < level.length; i++) entries.push(i === z ? level[i] : level[i] + 1);
        while (entries[entries.length - 1] === 1) entries.pop();
        text = "{" + entries.join(", ") + "}";
      }
      return text;
    }

    // `core` is positive (sign 1) and beyond the Tier-0 range.
    function formatTier1(core) {
      return exponentStyle(nestedText(core) || writeTier1(core), "e", notation === "hypere");
    }
    // Aa applied n times to y as "Abn(y)", and εn(X), which is the step from H_β(10) = X to f_β(10), n - 1 times over. "" elsewhere
    function nestedText(core) {
      if (!nested || core.sign !== 1) return "";
      var rows = core.array, rest = core.clone();
      if (core.layer > 0) {
        if (core.layer >= 1e9 || !/ε/.test(notation === "psicubed" ? psiText(core) : writeTier1(core))) return "";
        rest.layer = 0;
        return "ε" + grouped(core.layer + 1) + "(" + insideText(rest, true) + ")";
      }
      var last = rows[rows.length - 1];
      if (rows.length < 2 || last.length !== 3 || last[1] !== 0 || last[2] !== 1 || notation === "psicubed" || !/^(?:\d[\d.,]*)?Ab\d[\d.,]*$/.test(writeTier1(core))) return "";
      var n = last[0];
      rest.array.pop();
      rest.normalize();
      var level = finiteLevel(rest);
      if (level > 10) { n++; rest = new MetaNum.Core(nearWhole(level)); }
      return n < 2 || n >= 1e9 ? "" : "Ab" + grouped(n) + "(" + insideText(rest, false) + ")";
    }
    function insideText(core, again) {
      var key = direction + again;
      if (!insides[key]) insides[key] = createFormatter(Object.assign({}, cfg, { nested: again, nesting: 1, oneLevel: undefined, rounding: direction, transform: undefined, ascii: false }));
      return insides[key].format(MetaNum.fromCore(core));
    }
    function writeTier1(core) {
      if (notation === "arrow" || notation === "beaf" || notation === "hypere") {
        var ft = finiteTop(core);
        if (ft) {
          var ht = heightText(ft.height);
          // just past 2 it follows the largest count of the level below: 10{2}9.0e15, then 10{3}2.3
          for (var d = letterDecimals + 1; d <= 12 && ft.height > 2 && ft.height < 3 && Number(ht) === 2; d++) ht = trimFixed(ft.height, d);
          if (notation === "beaf") return beafText([ft.level], ht);
          ht = grouped(ht);
          if (notation === "arrow") return "10{" + (ft.level >= 1e9 ? countText(ft.level) : grouped(ft.level)) + "}" + ht;
          // Hyper-E: 10{L}h = E1#1#…#h with L-1 hyperions (10^^^h = E1#1#h).
          // Past 8 levels the run of ones is longer than the arrow form.
          if (ft.level <= 8) return "E1" + "#1".repeat(ft.level - 2) + "#" + ht;
          return "10{" + (ft.level >= 1e9 ? countText(ft.level) : grouped(ft.level)) + "}" + ht;
        }
        // Past linear arrays (ω^ω), and in Hyper-E and arrows past ω, there is no spelling: use the
        // other notation rather than a made-up one.
        var array = notation === "beaf" ? beafFormat(core) : null;
        if (array !== null) return array;
        return layers === "ordinal" ? ordinalFormat(core) : letterFormat(core);
      }
      if (layers === "ordinal" && notation !== "letter" && (core.layer > 0 || core.array.length > 1)) return ordinalFormat(core);
      if (psiVariant === "rle" && notation !== "letter" && core.layer === 0 && core.array.length === 1) {
        var r0 = core.array[0];
        var highest = r0.length - 1;
        while (highest > 0 && !r0[highest]) highest--;
        var tokens = [];
        for (var ri = highest; ri >= 1; ri--) {
          var cnt = r0[ri] || 0;
          if (cnt > 0) {
            var sym = ri === 1 ? "e" : letterForLevel(ri);
            tokens.push(formatRepeat(sym, cnt));
          }
        }
        var arg = grouped(argument(r0[0], letterDecimals));
        // "Fee2.500" is the name Fee at 2.5, so an e right behind a letter is written E, as in the other styles
        return tokens.join("").replace(/([A-Z])(e+)$/, function (all, letter, es) { return arg.indexOf(".") < 0 ? all : letter + es.toUpperCase(); }) + arg;
      }
      var text = letterFormat(core);
      if (psiVariant === "lazy" && notation !== "letter") {
        // "3.162G7" -> "G7.500": fold the mantissa into the argument
        var bm = /^(\d+(?:\.\d+)?)([E-Z])(\d+)$/.exec(text.replace(/,/g, ""));
        if (bm && Number(bm[1]) >= 1 && Number(bm[1]) < 10) {
          return bm[2] + grouped(argument(Number(bm[3]) + Math.log10(Number(bm[1])), letterDecimals));
        }
      }
      return text;
    }

    function format(x) {
      var m = MetaNum.fromValue_noAlloc(x);
      if (fullPrecision) return Codec.toCanonicalString(m);
      if (m.isNaN()) return "NaN";
      if (notation === "letter") {
        if (nested && !m.isZero() && !m.isInfinite()) {
          var below0 = m.isNegative(), size = below0 ? m.neg() : m, below1 = size.lt(1), big = (below1 ? size.rec() : size).toCore();
          var write = function () { return nestedText(big); }, inBrackets = below0 !== below1 ? turned(write) : write();
          // (10^-X and 1/X are the same number this far up)
          if (inBrackets) return (below0 ? "-" : "") + (!below1 ? inBrackets : letterOpts.smallNotationUseE === false ? inverse(inBrackets) : "E-" + inBrackets);
        }
        // the letter engine has its own ⁻¹ (smallNotationUseE: false) and E-10{...}
        var rawLetter = exponentStyle(letterFormat(m.toCore()), "e");
        var levelRec = /^(-?)E-(10\{.+|\{.+)$/.exec(rawLetter);
        if (levelRec) return levelRec[1] + inverse(levelRec[2]);
        var letterText = overLevel(rawLetter), over = /^(-?)(.+)⁻¹$/.exec(letterText);
        return over ? over[1] + inverse(over[2]) : letterText;
      }
      if (m.isZero()) return notation === "beaf" ? "{0}" : "0";
      if (m.isInfinite()) return m.isNegative() ? "-Infinity" : "Infinity";

      if (m.isNegative()) {
        var negBody = rounding === "round" ? formatPositive(m.neg()) : turned(function () { return formatPositive(m.neg()); });
        return /^\{?0(?:\.0+)?\}?$/.test(negBody) ? negBody : "-" + negBody;
      }
      return formatPositive(m);
    }
    // notation "psicubed". PsiCubed2's letters from F5 on: E F G H, then J = 10{x}10, K and L = J and K repeated, M = 10{ω+x}10,
    // N and P with their digits as levels: N2.1 is 10{ω·2+1}10 and P3.5 has ω^3. The letter is the last one before the count
    // passes 10^9, not PsiCubed2's universal form, which changes at 10: K346.880 there is L2.0 and something. A count past 10 behind a level
    // without a letter of its own has his array, (1,3)|346.880 for 10{{3}}346.880.
    // nesting: 2 writes the part from Γ(10^9) to Γ(Γ(10)) as the last letter and a number, F1.153e10 and K2.082G7, as in the
    // other styles. nesting: 1 has the next letter there, 1.151G2 and 1.021L2.
    function psiText(core, inner) {
      if (core.sign !== 1) return null;
      var s = core.layer > 0 ? null : Psi.state(core, true);
      if (s === null) { // from 10{ω^2}10: P, whose digits are the entries of the array, 1.2358P4 is (1,2,3,5,8)|10
        var text = letterFormat(core);
        return /^[\d.,]*ω[\d.,eE]+$/.test(text) ? text.replace("ω", "P") : text.indexOf("ε") < 0 ? null : text; // (not the ω of 10{ω^2×7.200}10)
      }
      if (s.a === 0 && s.b === 1) return null;
      if (!inner && s.u < 3 - 1e-9 && (nesting > 1 || s.u < 2 + 2 * Math.pow(10, -nameDecimals))) {
        var behind = psiBehind(core);
        if (behind !== null) return behind;
      }
      if (nesting > 1 && !inner && s.b > 1 - (s.a ? 1 : 0) && s.b <= 1000 && s.u >= 2 && s.u < 3 - 1e-9) {
        // the count as it is stored, or what the level below is applied to: from about level 20 on s.u has lost it
        var stored = Psi.state(core, "raw"), rows = core.array, last = rows[rows.length - 1];
        var below = stored && stored.a === s.a && stored.b === s.b - 1 && stored.u >= 1e9 ? new MetaNum.Core(stored.u)
          : s.a === 0 && last.length === 2 && last[0] === 1 && last[1] === s.b - 1 ? MetaNum.Core.fromArray(rows.slice(0, -1), 1, 0)
          : Psi.value(s.a, s.b - 1, Math.pow(10, s.u - 2));
        if (below.gte(1e9 - 1)) { // (it is worked out from s.u, so 10^9 is a little less)
          var plain = below.lt(1e300) ? countBehind(below.toNumber()).replace(/^E/, "e") : psiText(below, true) || formatPositive(MetaNum.fromCore(below));
          var head = psiHead(s.a, s.b - 1); // "Fee31" would be the name Fe
          return head + (/[A-Z]$/.test(head) ? plain.replace(/^e+/, function (es) { return es.toUpperCase(); }) : plain);
        }
      }
      var single = s.b < 5 - 2 * s.a && s.a < 2 && s.b > 0 ? psiHead(s.a, s.b) : "";
      if (single) return s.a === 0 && s.b === 2 && s.u < eChainCutoff + 1 - 1e-12 ? null : psiTail(single, nearWhole(s.u));
      var level = s.b - 1 + Math.log(s.u / 2) / Math.log(5);
      if (s.a < 2 && s.b >= 1e9) return psiHead(s.a + 1, 0) + countBehind(s.b);
      var full = s.u <= 10 + 1e-9; // (1,4)|10 is M4
      if (full && s.a < 2) return level < 1e9 ? psiTail(s.a ? "M" : "J", nearWhole(level)) : (s.a ? "M" : "J") + countBehind(level);
      if (full && level < 10 && s.a < 10) return "N" + trimFixed(s.a + level / 10, Math.max(2, nameDecimals + 1));
      return psiHead(s.a, s.b) + heightText(nearWhole(s.u), nameDecimals);
    }
    // A level from ω up applied once to a number from 10^9 on, as it is stored: in (2,3)|2.000… that number is no longer seen.
    function psiBehind(core) {
      var rows = core.array, top = rows[rows.length - 1], head, number;
      if (top.length !== 3) return null;
      if (top[0] === 1) {
        var rest = MetaNum.Core.fromArray(rows.slice(0, -1), 1, 0);
        if (!rest.gte(1e9)) return null;
        head = psiHead(top[2], top[1]);
        number = rest.lt(1e300) ? countBehind(rest.toNumber()).replace(/^E/, "e") : psiText(rest, true) || formatPositive(MetaNum.fromCore(rest));
      } else {
        var counted = Psi.state(core, "raw");
        if (counted === null || !(counted.u >= 1e9)) return null;
        head = psiHead(counted.a, counted.b);
        number = countBehind(counted.u).replace(/^E/, "e");
      }
      return head + (/[A-Z]$/.test(head) ? number.replace(/^e+/, function (es) { return es.toUpperCase(); }) : number);
    }
    // The function of level ω·a + b: a letter, "7|" or "(1,3)|"
    function psiHead(a, b) {
      if (a === 0) return b < 5 ? "?EFGH".charAt(b) : b + "|";
      return a === 1 && b < 3 ? "JKL".charAt(b) : a === 2 && b === 0 ? "M" : "(" + a + "," + b + ")|";
    }
    // J7.500 or 4.472J7: 2·5^f in front of J and M, 10^f in front of the others
    function psiTail(letter, x) {
      if (letter !== "J" && letter !== "M") return tailText(letter, x, "");
      return tailText("Aa", x, "").replace("Aa", letter);
    }

    function formatPositive(m) {
      if (notation === "psicubed" && m.tier !== 0 || notation === "psicubed" && m.eLayer > 1) {
        var tiny = m.tier !== 0 && m.inner.sign === 2, letters = tiny ? turned(function () { return psiText(m.rec().toCore()); }) : psiText(m.toCore());
        if (letters !== null && !(nested && /ε/.test(letters))) return tiny ? inverse(letters) : letters;
      }
      if (hierarchy) {
        var small = m.tier !== 0 && m.inner.sign === 2, reading = (notation === "sgh" ? MetaNum._slowGrowing : MetaNum._hierarchy).write(small ? m.rec() : m, hierarchy);
        if (reading !== null) reading = reading.replace(/·/g, times);
        if (reading !== null) return small ? inverse(reading) : reading;
      }
      if (m.tier === 0) {
        if (m.eLayer === 0) return formatPlain(m.mag);
        if (m.eLayer === 1) return formatELevel(m.mag);
        return formatTowerTier0(m.eLayer, m.mag);
      }
      var c = m.inner;
      if (c.sign !== 2) return formatTier1(c);
      var whole = c.clone();
      whole.sign = 1;
      return inverse(turned(function () { return formatTier1(whole); }));
    }

    // Text in PsiCubed2's letters, or null where there is none: "4.472J7", "K64.492", "JJ3.1", "(1,3)|346", "7|4", "(1,2,3,5,8)|10".
    // Only in a formatter with notation "psicubed" or with { mode: "psicubed" }: base MetaNum's J, K, L, M, N are 10{6} to 10{10}.
    function readPsi(text, parseOpts) {
      var s = text.replace(/\s+/g, "").replace(/(\d),(?=\d{3}(?!\d))(?![^(]*\)\|)/g, "$1"), m, value;
      if (!/[J-NP]\(?[\d.A-Ze(]|\|/.test(s) || /[a-df-z]/.test(s)) return null;
      if (/^(?:1\/)?[^\dA-Za-z\s().,^/{}|ε-]/.test(s)) return null; // !1.000N10 has a symbol, and so MetaNum's own N
      var rest = function (inner) { value = readPsi(inner, parseOpts); return value === null ? parse(inner, parseOpts) : value; };
      if (s[0] === "-") return rest(s.slice(1)).neg();
      if (inverseAround) { // the text of a `reciprocal` function
        var head = inverseAround[0].replace(/\s+/g, ""), tail = inverseAround[1].replace(/\s+/g, "");
        if (s.length > head.length + tail.length && s.slice(0, head.length) === head && s.slice(s.length - tail.length) === tail) {
          var below = rest(s.slice(head.length, s.length - tail.length)).rec();
          if (!below.isNaN()) return below;
        }
      }
      var parts = Parse.splitReciprocal(s); // 1/X, 1/(X), X⁻¹ and X^-1
      if (parts.reciprocal) return rest(parts.body).rec();
      if ((m = /^(?:\(([\d,]+)\)|(\d+))\|(.+)$/.exec(s))) {
        if (m[1] !== undefined && !/^\d+(?:,\d+)*$/.test(m[1])) return MetaNum.NaN;
        var level = (m[1] || m[2]).split(",").map(Number).reverse(), y = rest(m[3]);
        while (level.length > 1 && !level[level.length - 1]) level.pop();
        if (y.isNaN() || level.length === 1 && !level[0]) return MetaNum.NaN;
        var real = y.tier === 0 && y.eLayer === 0 ? y.toNumber() : NaN;
        if (real >= 0 && level.length <= 2 && level[0] <= 1e15) return MetaNum.fromCore(Psi.value(level[1] || 0, level[0], real));
        return applyLevel(level, y);
      }
      if ((m = /^(\d+(?:\.\d+)?)?([E-HJ-NP])(\d+(?:\.\d+)?(?:e\d+)?)$/.exec(s)) && isFinite(Number(m[3]))) {
        var x = Number(m[3]), front = m[1] === undefined ? 0 : Number(m[1]), fives = m[2] === "J" || m[2] === "M";
        if (m[1] !== undefined) {
          if (!Number.isInteger(x) || !(front >= (fives ? 2 : m[2] === "N" ? 0 : 1) && front < 10)) return MetaNum.NaN;
          x += fives ? Math.log(front / 2) / Math.log(5) : m[2] === "N" ? front / 10 : Math.log10(front);
        }
        value = Psi.letterValue(m[2], x);
        return value === null ? MetaNum.NaN : MetaNum.fromCore(value);
      }
      if (!(m = /^([E-HJ-NP])(.+)$/.exec(s))) return MetaNum.NaN;
      var below = rest(m[2]);
      if (below.isNaN() || below.lt(0)) return MetaNum.NaN;
      if (below.tier === 0 && below.eLayer === 0) value = Psi.letterValue(m[1], below.toNumber());
      else value = Psi.applyLetter(m[1], below.toCore());
      return value === null ? MetaNum.NaN : MetaNum.fromCore(value);
    }

    // The core parser returns 0 for text it cannot read. 0 is only an answer for a zero.
    function orNaN(value, text) {
      if (!value.isZero() || /^[-+]?(?:0[\d,]*(?:\.0*)?|\.0+)(?:e[-+]?\d+)?$/i.test(text) && !/^[^e]*[1-9]/i.test(text)) return value;
      if (/^[[{]/.test(text)) {
        try { JSON.parse(text); return value; } catch (e) { return MetaNum.NaN; }
      }
      return MetaNum.NaN;
    }

    // "{10, 3.5, 1, 2}", and arrays inside arrays
    function readArray(text) {
      var parts = [], depth = 0, from = 1, body = text.trim();
      if (body[0] !== "{" || body[body.length - 1] !== "}") return MetaNum.NaN;
      for (var i = 1; i < body.length; i++) {
        var ch = body[i];
        if ((ch === "," && depth === 0) || i === body.length - 1) { parts.push(body.slice(from, i).trim()); from = i + 1; }
        else if (ch === "{") depth++;
        else if (ch === "}" && --depth < 0) return MetaNum.NaN;
      }
      if (depth !== 0) return MetaNum.NaN;
      var bad = false, values = parts.map(function (part) {
        if (part[0] === "{") return readArray(part);
        if (/^(?:[\d.]*[A-Za-zωε]|10\{)/.test(part) && !/^\d+(?:\.\d+)?e\d+$/.test(part)) return parse(part); // {10, 1.000F5, 1, 6}
        if (!/^\d+(?:\.\d+)?(?:e\d+)?$/.test(part)) bad = true;
        return MetaNum.from(part);
      });
      if (bad || values.some(function (v) { return v.isNaN(); })) return MetaNum.NaN;
      if (values.length === 1) return values[0];
      if (values.length === 4 && parts[0] === "10" && parts[1] === "10" && !/^\d+$/.test(parts[2]) && /^[1-9]\d*$/.test(parts[3])) return applyCount(values[2], Number(parts[3]));
      if (values.length === 2) return values[0].pow(values[1]);
      var rest = parts.slice(2), whole = rest.every(function (part) { return /^\d+$/.test(part); });
      if (values.length === 3 && rest[0][0] !== "{" && values[2].tier === 0 && values[2].eLayer === 0) return values[0].arrow(values[2].toNumber())(values[1]);
      // a real or huge b: 10{c + ω(d-1) + …}b by the rule of the letters, as format() writes it
      if (whole && parts[0] === "10" && !/^\d+$/.test(parts[1]) && rest.every(function (part) { return Number(part) > 0; })) {
        return applyLevel(rest.map(function (part, i) { return Number(part) - (i ? 1 : 0); }), values[1]);
      }
      return MetaNum.fromCore(MetaNum.Core.BEAF.apply(null, values.map(function (v) { return v.toCore(); })));
    }

    // 10{level}x. A real x follows the rule of the letters, Γ(n + f) = P^n(10^f) for the letter P before Γ.
    function applyLevel(level, x) {
      var Core = MetaNum.Core;
      level = level.slice();
      while (level.length > 1 && !level[level.length - 1]) level.pop();
      if (x.isNaN()) return x;
      // The core reads 2.478Aa11, 10{12}2.478, as the row [2.478, 11] on a 1. With a level on top that has to be written out.
      var short = x.tier !== 0 && x.inner.layer === 0 && x.inner.array.length === 2 ? x.inner.array : null;
      if (short && short[0].length === 1 && short[0][0] === 1 && short[1].length === 2 && short[1][0] % 1 && short[1][1] < 1e6) x = MetaNum.TEN.arrow(short[1][1] + 1)(short[1][0]);
      if (level.length === 1) return level[0] === 0 ? MetaNum.NaN : MetaNum.TEN.arrow(level[0])(x);
      var plain = x.tier === 0 && x.eLayer === 0 ? x.toNumber() : NaN;
      if (plain >= 1 && !Number.isInteger(plain) && plain < 1e9 && level.every(function (c, i) { return c <= (i === level.length - 1 ? 26 : 25); })) {
        var name = "", n = Math.floor(plain), f = plain - n;
        for (var i = level.length - 1; i >= 0; i--) name += String.fromCharCode((i === level.length - 1 ? 64 : 97) + level[i]);
        var read = new Core((level[0] === 0 ? 2 * Math.pow(5, f) : Math.pow(10, f)).toFixed(14) + name + n);
        if (!read.isNaN()) return MetaNum.fromCore(read);
      }
      return MetaNum.fromCore(Core._hyperopFromOrdinal(Core.TEN, x.toCore(), level));
    }
    // 10{ω·(d-1) + v}10, as 10{{v}}10 and {10, 10, v, 2} say it. 10{ω·d}v has v in place of the 10 as well, which only a v too
    // large to be a level takes in. (One from 10^9 on is rounded: e9.301 is no whole number.)
    function applyCount(v, d) {
      var n = v.tier === 0 && v.eLayer === 0 ? v.toNumber() : NaN;
      return n >= 1 && n <= Number.MAX_SAFE_INTEGER && (Number.isInteger(n) || n >= 1e9) ? applyLevel([Math.round(n), d - 1], MetaNum.TEN) : applyLevel([0, d], v);
    }
    // 10{{1e20}}y: the level takes in what it is applied to, unless that is the larger one
    function applyFar(v, d, y) {
      if (!y.gt(0)) return MetaNum.NaN; // as for the other levels
      if (y.lte(1)) return MetaNum.TEN.pow(y);
      return MetaNum.max(applyCount(v, d), y);
    }
    function readOrdinalLevel(text, rest, parseOpts) {
      var layer = 0, m;
      while ((m = /^ω\^(ω.*)$/.exec(text)) || (m = /^ω\^\((ω.*)\)$/.exec(text))) { layer++; text = m[1]; if (text[0] === "(") text = text.slice(1, -1); }
      if ((m = /^ω(?:\^(\d+))?·(\d+\.\d+)$/.exec(text)) || (layer > 0 && (m = /^ω(?:\^(\d+))?(?:·(\d+))?$/.exec(text))) || ((m = /^ω\^(\d+)(?:·(\d+))?$/.exec(text)) && Number(m[1]) > 17)) {
        // one number, its digits read with ω as 10
        return rest === "10" ? MetaNum.fromCore(MetaNum.Core._atLevel(Number(m[2] || 1) * Math.pow(10, Number(m[1] || 1)), layer)) : MetaNum.NaN;
      }
      var level = [];
      if (layer > 0) return MetaNum.NaN;
      var fits = text.split("+").every(function (term) {
        var t = /^(?:(\d+)|ω(?:\^(\d+))?(?:[·*](\d+))?)$/.exec(term);
        if (!t) return false;
        var slot = t[1] !== undefined ? 0 : Number(t[2] || 1);
        if (slot > 17 || level[slot]) return false;
        level[slot] = t[1] !== undefined ? Number(t[1]) : Number(t[3] || 1);
        return true;
      });
      for (var i = 0; i < level.length; i++) level[i] = level[i] || 0;
      return fits ? applyLevel(level, parse(rest, parseOpts)) : MetaNum.NaN;
    }

    // The terms of "2*2+3" and "-2+3", or null. Not the + of 1e+5, of an ordinal or inside brackets.
    function splitSum(s) {
      if (/[ωΩψφε_[]|^M[01]:/.test(s)) return null;
      for (var terms = [], from = 0, depth = 0, i = 0; i < s.length; i++) {
        if (/[({]/.test(s[i])) depth++; else if (/[)}]/.test(s[i])) depth--;
        else if (s[i] === "+" && depth === 0 && /[\dA-Za-z)}!%⁰¹²³⁴⁵⁶⁷⁸⁹]\s*$/.test(s.slice(from, i)) && !/(?:\d|^\s*-?[eE-Z]*)[eE-Z]$/.test(s.slice(from, i).replace(/\d[F-Z]$/, "")) && /^\s*(?:[\d(A-Z]|\.\d|e+[\d.]|googol)/.test(s.slice(i + 1))) { terms.push(s.slice(from, i)); from = i + 1; }
      }
      return terms.length ? terms.concat(s.slice(from)) : null;
    }
    // "2^3*4", "(2^3)*4", "10{2}5*3", "1.5 × 10^6", "1.5x10^6" as the two sides of the product, which comes after the powers.
    // A capital X is a letter, 1.000X10. Null where there is none: not for the sign inside brackets or an ordinal, nor for ExpantaNum's "(10^^)^3*5".
    function splitProduct(s) {
      if (/[ωΩψφε]|^\s*[+-]?\s*\(\s*10\s*(?:\^+|\{\s*\d+\s*\})\s*\)\s*\^\s*\d+\s*[*·×]/.test(s)) return null;
      for (var depth = 0, i = 0; i < s.length; i++) {
        if (/[({\[]/.test(s[i])) depth++; else if (/[)}\]]/.test(s[i])) depth--;
        else if (depth === 0 && /[×x*·]/.test(s[i]) && /[\d)}!%⁰¹²³⁴⁵⁶⁷⁸⁹]\s*$/.test(s.slice(0, i)) && /^\s*[+-]?\s*[\d(]/.test(s.slice(i + 1))) return [s.slice(0, i), s.slice(i + 1)];
      }
      return null;
    }

    // ── Disambiguated Parser ──────────────────────────────────────────────
    // What people type and no notation writes: "2 million", "G1B", "1.5 × 10^6", "10⁶", "10↑↑5", "(10^^)^3 5", "50%".
    // Null for other text. Asked only for text that is nothing else.
    function readHuman(s, parseOpts) {
      var m, value, i, inner = function (text) { return parse(text, parseOpts); };
      if (!s || s.length > 5000) return null;
      if (s[0] === "+" || s[0] === "-") {
        if (/^[+-]\s*[+-]/.test(s)) return null;
        value = inner(s.slice(1).trim());
        return s[0] === "-" ? value.neg() : value;
      }
      if (/^(?:inf|infinity|∞)$/i.test(s)) return MetaNum.POSITIVE_INFINITY;
      if (/^googol$/i.test(s)) return MetaNum.TEN.pow(100);
      if (/^googolplex$/i.test(s)) return MetaNum.TEN.pow(MetaNum.TEN.pow(100));
      if ((m = /^(.*[⁰¹²³⁴⁵⁶⁷⁸⁹])(\s*[A-Za-z]+)$/.exec(s))) { // 10⁶ million
        value = readSuffixed("1" + m[2]);
        return value === null ? null : inner(m[1]).mul(value);
      }
      if (/[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(s)) return inner(s.replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function (run) { return "^" + run.replace(/./g, function (c) { return c === "⁻" ? "-" : "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c); }); }));
      var parts = Words.readWords(s); // ("1e6 million" is 10^12)
      if (parts !== null) return parts.reduce(function (sum, part) { return sum.add(MetaNum.fromMantissaExponent(part[0], part[1])); }, MetaNum.ZERO);
      // 1_000_000, 1 000 000, 1'000'000
      if (/^\d{1,3}(?:[_ '’\u00a0\u202f]\d{3})+(?!\d)/.test(s)) return inner(s.replace(/(\d)[_ '’\u00a0\u202f](?=\d{3}(?!\d))/g, "$1"));
      // ExpantaNum's (10^^)^3 5 is 10^^10^^10^^5. Without the 5 it is 10^^10^^10
      if ((m = /^\(\s*10\s*(\^+|\{\s*\d+\s*\})\s*\)\s*\^\s*(\d+)\s*(.*)$/.exec(s))) {
        var level = m[1][0] === "^" ? m[1].length : Number(m[1].replace(/\D/g, "")), count = Number(m[2]);
        value = m[3] ? inner(m[3].replace(/^[*·×]\s*/, "")) : MetaNum.ONE;
        if (!(level >= 1 && count <= 9e15) || value.isNaN()) return MetaNum.NaN;
        // (by the rule of the letters 10{k+1}(n + f) is 10{k} n times on 10^f)
        if (value.gte(1) && value.lte(10)) return MetaNum.TEN.arrow(level + 1)(count + Math.log10(value.toNumber()));
        for (i = 0; i < count; i++) {
          var next = MetaNum.TEN.arrow(level)(value);
          if (next.eq(value)) break;
          value = next;
          if (i > 2000) return MetaNum.TEN.arrow(level + 1)(MetaNum.from(count - i - 1).add(heightAt(value, level + 1)));
        }
        return value;
      }
      if (s[0] === "(") {
        for (var depth = 0, at = 0; at < s.length; at++) if (s[at] === "(") depth++; else if (s[at] === ")" && --depth === 0) break;
        if (at === s.length - 1) return inner(s.slice(1, -1).trim());
        if ((m = /^\s*\^\s*([^\s^].*)$/.exec(s.slice(at + 1)))) return inner(s.slice(0, at + 1)).pow(inner(m[1])); // (2^3)^2
      }
      if ((m = /^(.*\^\s*)(\d+(?:\.\d+)?)\s*%$/.exec(s))) return inner(m[1] + String(Number(m[2]) / 100)); // the exponent is the percentage
      if ((m = /^(.*\d)\s*%$/.exec(s))) return inner(m[1]).div(100);
      if ((m = /^(\d+(?:\.\d+)?)\s*!$/.exec(s))) return MetaNum.from(m[1]).fact();
      if ((m = /^(\d+)\s*(?:->|→)\s*(\d+)(?:\s*(?:->|→)\s*(\d+))?$/.exec(s))) return MetaNum.from(m[1]).arrow(Number(m[3] || 1))(MetaNum.from(m[2]));
      if (/\^\^\d{1,3}(?: \d{3})+$/.test(s)) return inner(s.replace(/ (?=\d{3})/g, "")); // 10^^1 000
      // 10^^^5 with any number of arrows, 10^{3}5 and 10↑^3 5 (three arrows)
      if ((m = /^(\d+(?:\.\d+)?)\s*\^\s*(?:\{\s*(\d+)\s*\}|\^(\d+)\s)\s*([^\sa-z].*)$/.exec(s))) return MetaNum.from(m[1]).arrow(Number(m[2] || m[3]))(inner(m[4]));
      if ((m = /^(\d+(?:\.\d+)?)\s*(\^+)\s*([^\s^].*)$/.exec(s)) && !/^\d+(?:\.\d+)?$/.test(m[3])) {
        value = inner(m[3]);
        return value.isNaN() ? null : m[2].length === 1 ? MetaNum.from(m[1]).pow(value) : MetaNum.from(m[1]).arrow(m[2].length)(value);
      }
      // a named number behind something: G1B, 1e1K, 10^^1M, 10{{2}}1.5 million
      if ((m = /^(.*(?:[A-Za-zε^(]|\}))\s*(\d[\d,]*(?:\.\d+)?\s*[A-Za-z]+)$/.exec(s))) {
        value = readSuffixed(m[2].replace(/,/g, ""));
        if (value !== null && value.lt(9e15)) return inner(m[1] + String(value.toNumber()));
        var letter = /^([A-Z][a-z]*)$/.exec(m[1]);
        if (value !== null && letter) return letter[1] === "E" ? MetaNum.TEN.pow(value) : letter[1].length === 1 ? ARROW_LETTERS.indexOf(letter[1]) < 0 ? null : MetaNum.TEN.arrow(ARROW_LETTERS.indexOf(letter[1]) + 1)(value) : applyLevel(coefficients(letter[1]), value);
      }
      return null;
    }
    function heightAt(value, level) {
      var top = finiteTop(value.toCore());
      return top && top.level === level ? top.height : 1;
    }

    // "Ab8(4.227B)", "Ac3(Ab2(50))", "1/ε2(10{{3}}4.345)", with nested: true or without. Null for other text
    function readNested(text, parseOpts) {
      var m, depth = 0, i, Core = MetaNum.Core;
      if (!/(?:[a-z]|ε)\d[\d,]*\(.+\)|[^\dA-Za-z\s().,^/{}+|-]\(/.test(text)) return null;
      var parts = MetaNum.Parse.splitReciprocal(text), under = /^[eE]-/.test(parts.body), body = parts.body.replace(/^[eE]-/, "").replace(/^([^\dA-Za-z\s().,^/{}+|-])(?=\()/, function (all, symbol) { // !(Aa39) is ε2(Aa39)
        var symbols = letterEngine() && letterEngine().symbolName, n = 1;
        while (symbols && symbols(n) && symbols(n) !== symbol) n++;
        return symbols && symbols(n) ? "ε" + (n + 1) : all;
      });
      m = /^(?:(?:ε|eps)(\d[\d,]*)|([A-Z][a-z]+)(\d[\d,]*))\((.+)\)$/.exec(body);
      if (!m) return null;
      for (i = 0; i < m[4].length; i++) if (m[4][i] === "(") depth++; else if (m[4][i] === ")" && --depth < 0) return null;
      var count = Number((m[1] || m[3]).replace(/,/g, "")), y = parse(m[4], parseOpts), value;
      if (depth !== 0 || y.isNaN() || !(count >= 1 && count <= 9e15) || !y.gte(1)) return MetaNum.NaN;
      if (m[1]) { // the level of a number below 10{10}10 has no 10 in it
        value = y.toCore().clone();
        if (count > 1 && y.gte(MetaNum.TEN.arrow(10)(10))) { value.layer += count - 1; value.normalize(); }
        value = MetaNum.fromCore(value);
      } else {
        var level = coefficients(m[2]).slice();
        if (level[0] < 1) return MetaNum.NaN; // Ba is no other name's function again and again
        level[0]--;
        value = y;
        if (y.tier === 0 && y.eLayer === 0 && level.join() === "0,1") value = MetaNum.fromCore(new Core("Aa^" + count + " " + y.mag));
        else {
          var rows = y.toCore(), top = rows.array[rows.array.length - 1];
          if (rows.layer === 0 && rows.array.length === 1 && y.gte(1e15)) {
            rows = rows.clone(); rows.array.push([count].concat(level)); rows.normalize(); value = MetaNum.fromCore(rows);
          } else if (rows.layer === 0 && rows.array.length > 1 && top.length === 3 && top.slice(1).join() === level.join()) {
            rows = rows.clone(); rows.array[rows.array.length - 1] = [top[0] + count].concat(level); rows.normalize(); value = MetaNum.fromCore(rows);
          } else for (i = 0; i < count; i++) {
            var next = applyLevel(level, value);
            if (next.eq(value) || next.isNaN()) { value = next; break; }
            value = next;
            if (i === 60) { // the rest is added to the count of this level
              rows = value.toCore().clone(); top = rows.array[rows.array.length - 1];
              if (rows.layer === 0 && top.slice(1).join() === level.join()) { top[0] += count - 61; rows.normalize(); value = MetaNum.fromCore(rows); break; }
              level[0]++; value = applyLevel(level, MetaNum.from(count)); break;
            }
          }
        }
      }
      if (parts.reciprocal !== under) value = value.rec();
      return parts.negative ? value.neg() : value;
    }

    function parse(str, parseOpts) {
      if (typeof str !== "string") return MetaNum.from(str);
      str = str.replace(/^\s*\+\s*(?![\s+−–-])/, "").replace(/([eE^]\s*)[−–](?=\s*\d)/g, "$1-");
      var bracketed = checking ? null : readNested(str.trim().replace(/^[−–]/, "-"), parseOpts);
      if (bracketed !== null) return bracketed;
      if (parseOpts && parseOpts.mode === "psicubed" || notation === "psicubed" && !(parseOpts && parseOpts.mode)) {
        var psi = readPsi(str.trim().replace(/^[−–]/, "-"), parseOpts);
        if (psi !== null) return psi;
        if (parseOpts && parseOpts.mode) parseOpts = undefined;
      }
      var text = str.trim().replace(/^[−–]/, "-"), auto = !checking && !(parseOpts && parseOpts.mode && parseOpts.mode !== "auto");
      if (auto && text.indexOf("↑") >= 0 && !/[HfgωψΩ]/.test(text)) text = text.replace(/↑/g, "^");
      if (/[ωΩψφ{]|w[*×^+}]/.test(text)) {
        if (times !== "·" && times !== "×") text = times.trim() === "x" ? text.replace(/g_|psi|ψ/.test(text) ? /([\dωwΩW)}]) ?x ?(?=[\dωwΩWψφ(])/g : /([\dωw)}]) ?x ?(?=[\dωw(])/g, "$1·") : text.split(times).join("·"); // (not the x of 1.5Sx)
        text = text.replace(/ ?× ?/g, "·");
      }
      // 0x10 is 16, and 0x10x2 is 32 (but 2e0x3 is 6)
      // (more than a double holds goes through a BigInt; "0x10.5", "0x10K" and "0x10,000" are not numbers, nor a 0 times something)
      if (auto && /0x/i.test(text) && readSuffixed(text) === null) {
        text = text.replace(/(^|[^\w.])0[xX]([\da-fA-F]+)(?![\w.])|(^|[^\w.])0[xX]([\da-fA-F]+)(?=x\d)/g, function (all, before, digits, front, more, at) {
          if (/^[,_ '’\u00a0\u202f](?:\d{3}(?!\d)|0x)/i.test(text.slice(at + all.length)) && !/[[{(]/.test(text)) return all;
          return (before || front || "") + (digits || more).replace(/^.+$/, function (hex) { return hex.length > 13 ? BigInt("0x" + hex).toString() : parseInt(hex, 16); });
        });
        if (/(?:^|[^\w.])0x[\da-f]/i.test(text)) return MetaNum.NaN;
      }
      // 1.234,5: a comma that groups nothing is not skipped over
      if (auto && /^[-+]?\d[\d.,]*$/.test(text) && /,/.test(text) && !/^[-+]?\d{1,3}(?:,\d{3})*(?:\.\d+)?$/.test(text) && !/^[-+]?\d+(?:\.\d+)?$/.test(text.replace(/,(?=\d{3}(?!\d))/g, ""))) return MetaNum.NaN;
      var sum = auto && text.indexOf("+") > 0 && readSuffixed(text) === null ? splitSum(text) : null;
      if (sum !== null) return sum.reduce(function (total, term) { return total.add(parse(term, parseOpts)); }, MetaNum.ZERO);
      var product = auto && /[×x*·]/.test(text) && readSuffixed(text) === null ? splitProduct(text) : null;
      if (product !== null) return parse(product[0], parseOpts).mul(parse(product[1], parseOpts));
      var value = parseText(text, parseOpts);
      if (!auto || !value.isNaN() || text === "NaN" || !text) return value;
      var human = readHuman(text, parseOpts);
      return human === null ? value : human;
    }
    function parseText(str, parseOpts) {
      var s = fromAscii(str);
      var mode = (parseOpts && parseOpts.mode) || "auto";

      if (s === "NaN") return MetaNum.NaN;
      if (s === "Infinity") return MetaNum.POSITIVE_INFINITY;
      if (s === "-Infinity") return MetaNum.NEGATIVE_INFINITY;
      if (s === "0") return MetaNum.ZERO;

      // 0. "H_{ω^3+2.5}(10)", "f_{3}∘f_{1}^5(12.5)" (let step 1b strip any trailing reciprocal suffix first)
      if (MetaNum._hierarchy && /^-?(?:[Hf]_\{|\([\d.,eE…]*\).*\]$)/.test(s) && !(Parse && Parse.splitReciprocal(s).reciprocal)) {
        var named = MetaNum._hierarchy.read(s.replace(/^-/, ""), function (inner) { return parse(inner, parseOpts); });
        return named === null ? MetaNum.NaN : s[0] === "-" ? named.neg() : named;
      }
      if (MetaNum._slowGrowing && /^-?g_\{/.test(s) && !(Parse && Parse.splitReciprocal(s).reciprocal)) {
        var slow = MetaNum._slowGrowing.read(s.replace(/^-/, ""));
        return slow === null ? MetaNum.NaN : s[0] === "-" ? slow.neg() : slow;
      }

      // 1. Lossless canonical strings
      if (mode === "canonical" || s.indexOf("M0:") === 0 || s.indexOf("M1:") === 0) {
        return Codec.fromCanonicalString(s);
      }

      // Digit grouping, except where a comma separates (arrays)
      if (!/^-?(?:1\s*\/\s*\(?)?\{|\[/.test(s) && !/\{\d+(?:\.\d+)?,\s?[\d{]/.test(s.replace(/10\{+\d{1,3}(?:,\d{3})+\}+/g, ""))) s = s.replace(/(\d),(?=\d{3}(?!\d))/g, "$1");

      // An operator from 10^9 on: "10{4.572e9}3.211", and "10{e9.660}3.211" without a mantissa
      s = s.replace(/^(-?(?:1\/)?10\{)([\d.]*)[eE](\d+(?:\.\d+)?)\}/, function (all, front, m, e) {
        var level = (m ? Number(m) : 1) * Math.pow(10, Number(e));
        return level < 1e21 ? front + level.toFixed(0) + "}" : all;
      });

      // 1a. This formatter's suffixes ("1.235M", "2.50Qa"). No other notation can write the same text:
      // readSuffixes() refuses a suffix that would.
      if (mode === "auto" || mode === "suffix") {
        var suffixed = readSuffixed(s);
        if (suffixed) return suffixed;
        // "e1.000B" is 10^(1.000B), "F1.000B" is 10^^(1.000B)
        var count = mode === "auto" && /^(-?)([eE]+|F)(\d.*)$/.exec(s), inside = count ? readSuffixed(count[3]) : null;
        if (inside) {
          if (count[2] === "F") inside = MetaNum.TEN.tetrate(inside);
          else for (var es = count[2].length; es > 0; es--) inside = MetaNum.TEN.pow(inside);
          return count[1] ? inside.neg() : inside;
        }
      }

      // 1b. Reciprocal spellings, in any notation: the one of a `reciprocal` function, "1/X" and "1 / (X)", "X⁻¹", "X^-1"
      if (inverseAround) {
        var minus = s[0] === "-" ? 1 : 0, shown = s.slice(minus), head = inverseAround[0].trim(), tail = inverseAround[1].trim();
        if (shown.length > head.length + tail.length && shown.slice(0, head.length) === head && shown.slice(shown.length - tail.length) === tail) {
          var below = parse(shown.slice(head.length, shown.length - tail.length), parseOpts).rec();
          if (!below.isNaN()) return minus ? below.neg() : below;
        }
      }
      if (Parse) {
        var recP = Parse.splitReciprocal(s);
        // "1/X^-1" is X. But 2^3^-1 is 2^(3^-1)
        var inExponent = !/^-?[Hfg]_/.test(s) && /\^\s*-\s*1$/.test(s) && /[\d)}]\s*\^/.test(recP.body.replace(/\([^()]*\)|\{[^{}]*\}/g, "0"));
        if (!inExponent && recP.body && (recP.reciprocal || /^[-+]?\s*1\s*\//.test(s))) {
          var recInner = parse(recP.body, parseOpts);
          if (recP.reciprocal) recInner = recInner.rec();
          return recP.negative ? recInner.neg() : recInner;
        }
      } else {
        var recM = /^(-?)1 \/ \(?(.*?)\)?$/.exec(s);
        if (recM && recM[2]) {
          var recOld = parse(recM[2], parseOpts).rec();
          return recM[1] ? recOld.neg() : recOld;
        }
      }

      // "E-Ab4.319" is 10^-(Ab4.319): the letters below have the real argument
      var minusPower = /^(-?)[eE]-([^\d-].*\d\.\d+)$/.exec(s);
      if (minusPower && mode === "auto") {
        var power = MetaNum.TEN.pow(parse(minusPower[2], parseOpts)).rec();
        return minusPower[1] ? power.neg() : power;
      }

      // 2. Suffix mode: a suffix or plain text, no notation of its own
      if (mode === "suffix") return orNaN(new MetaNum(s), s);

      // 3. Hyper-E mode (e.g. "E100#2", "E1#7.123", "E1#1#5", "E1#(E100)").
      // The core reads every form: E a#b is E applied b times to a, a run of
      // ones selects the arrow level, and a real last argument is a height.
      // "Ee9.000" and "Ee9.000#2" without a mantissa. (Elsewhere Ee is a name.)
      if (notation === "hypere" || mode === "hypere") s = s.replace(/^(-?)E[eE](\d{1,2}(?:\.\d+)?)(?=#|$)/, function (all, sign, e) { return sign + "E" + Math.round(Math.pow(10, Number(e))); });
      if (mode === "hypere" || (mode === "auto" && /^-?E+[\d.]+(?:[eE]\d+)?#/.test(s))) {
        s = s.replace(/(\d+(?:\.\d+)?)[eE](\d{1,2})(?=#|$)/g, function (count) { return String(Number(count)); }) // E1#1.500e9
          .replace(/#[eE](\d{1,2}(?:\.\d+)?)$/, function (all, e) { return "#" + Math.round(Math.pow(10, Number(e))); }); // E1#e9.176
        return MetaNum.fromHyperE(s);
      }

      // 4. BEAF mode (e.g. "{10, 500}", "{10, 5, 3}", "{10, 4, 1, 2}", "{10, 500}⁻¹")
      if ((mode === "beaf" && /^-?\{/.test(s)) || (mode === "auto" && (/^-?\{[\d.,\s{}]+\}(?:⁻¹)?$/.test(s) || /^-?\{10,[^":]*\}(?:⁻¹)?$/.test(s)))) {
        var bNeg = s[0] === "-";
        var bBody = bNeg ? s.slice(1) : s;
        var bRec = bBody.slice(-2) === "⁻¹";
        if (bRec) bBody = bBody.slice(0, -2);
        var bOut = readArray(bBody);
        if (bRec) bOut = bOut.rec();
        return bNeg ? bOut.neg() : bOut;
      }

      // 4a. 10{{1.000F5}}10 is 10{ω+1.000F5}10, and 10{1.000F5}10 is 10{ω}1.000F5
      var deep = /^(-?)10(\{{1,4})(?!\d+\}|\{)(.+)10$/.exec(s), depth = 0;
      if (deep && deep[2].length === 1 && /^(?:[ωw]|[\d.]*\})/.test(deep[3])) deep = null; // 10{ω·2+3}10
      if (deep && deep[3].slice(-deep[2].length) === "}".repeat(deep[2].length)) {
        var content = deep[3].slice(0, -deep[2].length), balanced = true;
        for (var ci = 0; ci < content.length; ci++) if (content[ci] === "{") depth++; else if (content[ci] === "}" && --depth < 0) balanced = false;
        if (balanced && depth === 0) {
          var inside = applyCount(parse(content, parseOpts), deep[2].length);
          return deep[1] ? inside.neg() : inside;
        }
      }

      // 4b. Levels from ω up: "10{ω·2+3}4.5", "10{ω^2·3.25}10", "10{ω^(ω·2.5)}10", and BEAF's 10{{2}}4.5
      var up = /^(-?)10(\{+)([^{}]+)(\}+)(.+)$/.exec(s);
      if (up && up[2].length === up[4].length && (up[2].length > 1 || /[ωw]/.test(up[3]) || !/^[\d.]+$/.test(up[5]))) {
        var upCount = /^[eE]\d/.test(up[3]) ? Math.pow(10, Number(up[3].slice(1))) : /^\d/.test(up[3]) ? Number(up[3]) : NaN;
        var opValue = up[2].length > 1 ? (upCount > Number.MAX_SAFE_INTEGER ? applyFar(MetaNum.from(up[3]), up[2].length, parse(up[5], parseOpts)) : isFinite(upCount) && upCount >= 0 && (upCount >= 1e9 || upCount % 1 === 0) ? applyLevel([Math.round(upCount), up[2].length - 1], parse(up[5], parseOpts)) : MetaNum.NaN)
          : readOrdinalLevel(up[3].replace(/w/g, "ω").replace(/\s/g, ""), up[5], parseOpts);
        return up[1] ? opValue.neg() : opValue;
      }

      // 4c. A real argument at a name, or behind a name, a symbol or ε ("Ab6.306", "AaE9.010", "!HG7.636"): Γ(β + log α)
      // as αΓβ, which the core reads by the letters' rule
      var real = /^(-?[!@#$%&~<>?ε]?(?:[A-Z][a-z]*)*?)([A-Z][a-z]*)(\d+)(\.\d+)$/.exec(s);
      if (real && (real[2].length > 1 || /[^-A-Z]/.test(real[1]))) {
        s = real[1] + (/[a-z]a$|^[A-Z]a$/.test(real[2]) ? 2 * Math.pow(5, Number(real[4])) : Math.pow(10, Number(real[4]))).toFixed(14) + real[2] + real[3];
      }

      // 5. Extended arrow mode (e.g. "10{3}5")
      if (mode === "arrow" || mode === "beaf" || (mode === "auto" && /^\d+(?:\.\d+)?\{\d+\}\d+(?:\.\d+)?$/.test(s))) {
        var am = /^(\d+(?:\.\d+)?)\{(\d+)\}(\d+(?:\.\d+)?)$/.exec(s);
        if (am) return MetaNum.from(Number(am[1])).arrow(Number(am[2]))(Number(am[3]));
      }

      // 6. RLE PsiCubed (e.g. "G{4}FFe{5}3" or "GGGFFee3")
      if (mode === "psi" || (mode === "auto" && /[EFGHIJKLMNOPQRSTUVWXYZe]\{\d+\}/.test(s))) {
        var neg = s[0] === "-";
        var body = neg ? s.slice(1) : s;
        // Expand X{n} tokens to array slots
        var rleRe = /([EFGHIJKLMNOPQRSTUVWXYZe])(?:\{(\d+)\})?/g;
        var lastIdx = 0, lastLevel = 0, rises = false;
        var slots = [0];
        var match;
        var matchedAny = false;
        while ((match = rleRe.exec(body)) !== null) {
          if (match.index !== lastIdx) break;
          matchedAny = true;
          lastIdx = rleRe.lastIndex;
          var ch = match[1];
          var cnt = match[2] ? Number(match[2]) : 1;
          var lvl = ch === "e" ? 1 : ARROW_LETTERS.indexOf(ch) + 1;
          if (lastLevel && lvl > lastLevel) rises = true;
          lastLevel = lvl;
          while (slots.length <= lvl) slots.push(0);
          slots[lvl] += cnt;
        }
        if (rises && Parse) { // FG{4}10: in the order written, not by level
          var written = Parse.readLetters(body.replace(/\{(\d+)\}/g, "^$1 "));
          if (written !== null) return neg ? MetaNum.fromCore(written).neg() : MetaNum.fromCore(written);
        }
        var tail = Number(body.slice(lastIdx));
        if (matchedAny && isFinite(tail) && body.slice(lastIdx).length > 0) {
          slots[0] = tail;
          var res = MetaNum.fromArray([slots], neg ? -1 : 1, 0);
          return res;
        }
      }

      // 7. One letter with a real argument, with or without a mantissa:
      //    "F100.5" = 10^^100.5, "3.162F100" = F(100 + log10 3.162), "1.000G7" = 10{3}7.
      //    The letters are E (10^x), F (10^^x), G … Z (10{22}x), and a fractional
      //    argument uses the library's own fractional-height rule. The core
      //    parser reads a fractional letter argument as a fractional repeat
      //    count instead, which is a different (and unnormalised) value.
      if (mode === "psi" || mode === "auto") {
        var lm = /^(-?)(\d+(?:\.\d+)?)?([EFGHIJKLMNOPQRSTUVWXYZ])(\d+(?:\.\d+)?)$/.exec(s.replace(/(\d),(?=\d)/g, "$1"));
        if (lm && (lm[2] !== undefined || lm[4].indexOf(".") !== -1) && lm[3] !== "E" &&
            (lm[2] === undefined || (Number(lm[2]) >= 1 && Number(lm[2]) < 10))) { // else step 8
          var lvlL = ARROW_LETTERS.indexOf(lm[3]) + 1;
          var argL = Number(lm[4]) + (lm[2] !== undefined ? Math.log10(Number(lm[2])) : 0);
          var outL = lvlL === 2 ? MetaNum.TEN.tetrate(argL) : MetaNum.TEN.arrow(lvlL)(argL);
          return lm[1] === "-" ? outL.neg() : outL;
        }
      }

      // 8. Letter text in the order it is written: "FG10" = F(G10), "EF100" =
      //    10^(F100), and a mantissa in the middle, "F1.000F10", as the letter
      //    engine prints FF10.  The core parser sorts the letters by level
      //    ("FG10" becomes "GF10") and reads the mantissa form as 0.
      if (Parse && (mode === "psi" || mode === "auto")) {
        var lettersValue = Parse.readLetters(s);
        if (lettersValue) return MetaNum.fromCore(lettersValue);
      }

      // Fallback to core MetaNum parser
      return orNaN(new MetaNum(s), s);
    }

    readSuffixes();

    // `transform` has the last word: (text, x) => text, with x as a MetaNum. Nothing returned keeps the text.
    var transform = cfg.transform, plain = exponentLetter === "e" ? format : function (x) { return exponentStyle(format(x), "E"); };
    var write = cfg.ascii !== true ? plain : function (x) { return toAscii(plain(x)); };
    if (transform !== undefined && typeof transform !== "function") throw new Error("transform must be a function of the text and the number, like (text, x) => x.gte(\"F10\") ? \"huge\" : text");

    return {
      _levels: braceLevel, // for x.format()
      format: !transform ? write : function (x) {
        var value = MetaNum.from(x), text = write(value), changed = transform(text, value);
        return changed === undefined || changed === null ? text : String(changed);
      },
      parse: parse,
      config: cfg
    };
  }

  MetaNum.createFormatter = createFormatter;

  // Formatters by config object, so x.format(sameOptions) does not recompile.
  var formatterCache = typeof WeakMap === "function" ? new WeakMap() : null;
  var defaultFormatter = null;
  var precisionConfigs = {}; // MetaNum.format(x, 2) is { precision: 2 }
  function formatterFor(config) {
    if (config === undefined || config === null) {
      return defaultFormatter || (defaultFormatter = createFormatter());
    }
    if (typeof config === "number") config = precisionConfigs[config] || (precisionConfigs[config] = { precision: config });
    if (typeof config.format === "function" && typeof config.parse === "function") return config; // already a formatter
    var f = formatterCache && formatterCache.get(config);
    if (!f) {
      f = createFormatter(config);
      if (formatterCache) formatterCache.set(config, f);
    }
    return f;
  }

  // MetaNum.format(x, options): one entry point for display text.
  //   MetaNum.format(x)                          default formatter (suffixes, then scientific, then letters)
  //   MetaNum.format(x, { notation: "letter" })  the letter notation x.format() prints
  //   MetaNum.format(x, { precision: 2, suffixes: [...] })
  MetaNum.format = function (x, config) { return formatterFor(config).format(x); };
  // MetaNum.parseNotation(text, { mode }, options): read display text back.
  MetaNum.parseNotation = function (text, parseOpts, config) { return formatterFor(config).parse(text, parseOpts); };
  // For MetaNum("10{{2}}3"). parse() hands what it cannot read back to the constructor, which must not ask again.
  var readingLevel = false;
  Parse.levelText = function (text) {
    if (readingLevel) return MetaNum.NaN;
    readingLevel = true;
    try { return MetaNum.parseNotation(text); } finally { readingLevel = false; }
  };

  // x.format() keeps the base MetaNum call — x.format(precision, small) prints
  // letter notation, with the "e" of FORMAT_OPTIONS.exponentLetter — and also takes an options object or a formatter:
  //   x.format({ notation: "suffix", precision: 2 })
  var legacyFormat = MetaNum.prototype.format, engineOptions = letterEngine() && letterEngine().FORMAT_OPTIONS;
  if (engineOptions && engineOptions.exponentLetter === undefined) { // what x.format() does differently from base MetaNum
    engineOptions.exponentLetter = "e";
    engineOptions.gradualPlain = engineOptions.gradualEpsilon = engineOptions.gradualLetters = true;
    // 10{{6}}4.472 where base MetaNum has 2.966Ag4
    var levelWriters = {};
    engineOptions.layerStyle = function (value, digits, letterDigits) {
      var way = engineOptions.rounding === "floor" || engineOptions.rounding === "ceil" ? engineOptions.rounding : "round";
      var commas = engineOptions.useCommas !== false, gradual = engineOptions.gradualDecimals !== false;
      var key = way + "|" + engineOptions.significantDigits + "|" + commas + "|" + gradual;
      var writer = levelWriters[key] || (levelWriters[key] = createFormatter({ rounding: way, significantDigits: engineOptions.significantDigits, useCommas: commas, gradualDecimals: gradual }));
      return writer._levels(value, digits, letterDigits);
    };
    engineOptions.epsilonDecimalPlaces = 3; // (the sixth decimal is already noise: 1.499997ε12,345)
  }
  MetaNum.prototype.format = function (arg, small) {
    if (arg !== null && typeof arg === "object") return formatterFor(arg).format(this);
    return overLevel(exponentStyle(legacyFormat.call(this, arg, small), engineOptions ? engineOptions.exponentLetter : "e"));
  };

  var api = {
    createFormatter: createFormatter,
    format: MetaNum.format,
    parseNotation: MetaNum.parseNotation,
    DEFAULT_SUFFIXES: DEFAULT_SUFFIXES
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumFormat = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
