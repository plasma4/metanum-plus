/**
 * MetaNum+ (Unified 2-Tier `MetaNum` Engine)
 *
 * Based on MetaNum (https://github.com/dlsdl/metanum) by dlsdl, with
 * substantial contributions from Pixel5222, MarchBeta2087, and zwork.
 *
 * Architecture:
 *   - Main class/type remains `MetaNum` (branding is "MetaNum+" in docs only).
 *   - Tier 0 (tier === 0, inner undefined): flat monomorphic break_eternity-style
 *     f64 representation up to F(9e15) with zero array allocations, zero-alloc
 *     raw-number fast paths, and O(1) saturation.
 *   - Tier 1 (tier === 1, inner: CoreMetaNum): delegates seamlessly to the
 *     upstream-clean core `metanum.js` engine for values > F(9e15), finite
 *     arrows k >= 3, ordinal rows, layer >= 1, and all 470+ core hyperops,
 *     automatically demoting results back to Tier 0 whenever they fit.
 *   - Includes BreakEternity / OmegaNum API parity (predicates, logs, clamping,
 *     fast constructors, trig & hyperbolic functions).
 */
(function (globalScope) {
  "use strict";

  var CoreMetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum.js")
      : globalScope.MetaNum;

  if (!CoreMetaNum) {
    throw new Error("[MetaNum+] Core metanum.js must be loaded before metanum-plus.js");
  }

  /**
   * Lenient readers (`MetaNum.Parse`, formerly metanum-parse.js).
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
  var Parse = (function (Core) {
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
    // is on its right.  A small "e" is the letter E ("eHGFee3e14").  A mantissa m in
    // front of a letter whose argument is a plain number h is "the letter below, h
    // times, on m": 5F3 = EEE5.  For 1 <= m < 10 that is F(h + log10 m), the form
    // format() prints and the only one for a fractional h; 25F3 is EEE25, not F(4.4).
    // In front of a larger argument a mantissa changes nothing that can be
    // represented and is dropped.  A mantissa with its own exponent is refused:
    // "3e14F3" could be EEE(3e14) or 3e(14F3).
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
      if (/\d[A-Z][a-z]+\d/.test(s)) return null; // "2.712Fe3" is the letter Fe as format() prints it, not F(e3)
      var re = /\s*(?:([eE-Z])(?:\^(\d+))?|(\d+(?:\.\d+)?(?:e[+-]?\d+)?))/y;
      var tokens = [], pos = 0, m;
      while (pos < s.length) {
        re.lastIndex = pos;
        m = re.exec(s);
        if (!m) return null;
        pos = re.lastIndex;
        if (m[1]) tokens.push({ level: LETTERS.indexOf(m[1].toUpperCase()) + 1, count: m[2] ? Number(m[2]) : 1 });
        else tokens.push({ number: Number(m[3]), text: m[3] });
      }
      var n = tokens.length;
      if (n < 2 || tokens[n - 1].number === undefined || !/[E-Z]/.test(s)) return null;
      var plain = tokens[n - 1].number;      // the value while it is still a plain number
      var hyperE = String(plain);
      if (!isFinite(plain)) { // "HGF1e1041": past a double, so already one E
        var big = /^([\d.]+)e\+?(\d+)$/.exec(tokens[n - 1].text);
        if (!big || !(Number(big[1]) > 0) || !isFinite(Number(big[2]))) return null;
        hyperE = "E(" + (Number(big[2]) + Math.log10(Number(big[1]))) + ")";
        plain = null;
      }
      var sawLetter = false;
      for (var i = n - 2; i >= 0; i--) {
        var t = tokens[i];
        if (t.number !== undefined) return null;          // two numbers in a row
        if (!(t.count >= 1) || t.count !== Math.floor(t.count)) return null;
        var mantissa = null;
        if (i > 0 && tokens[i - 1].number !== undefined) {
          mantissa = tokens[i - 1].number;
          i--;
          if (/e/.test(tokens[i].text)) return null;
        }
        var arg;
        if (plain !== null && mantissa !== null && t.level > 1 && !(mantissa >= 1 && mantissa < 10)) {
          if (!(mantissa > 0) || plain !== Math.floor(plain)) return null;
          var below = "";
          for (var q = 1; q < t.level - 1; q++) below += "1#";
          sawLetter = true;
          if (plain > 0) {
            hyperE = "E" + below + "(" + mantissa + ")#" + plain;
            plain = null;
          } else {
            hyperE = String(mantissa);
            plain = mantissa;
          }
          if (t.count === 1) continue;
          t.count--; // "X^c" with a mantissa: the last X carries it, the others follow
          mantissa = null;
        }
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

    // The core sorts letters by level ("FG10" is read as GF10) and adds log10 of any
    // mantissa to the height. True for text where that is not what is written.
    function needsWrittenOrder(text) {
      var s = text.replace(/\^\d+/g, "").replace(/[\s,]/g, "");
      if (!/^-?[\d.eE-Z+]+$/.test(s) || !/[F-Z]/.test(s)) return false;
      if (/[E-Z]e+(?![\de])/.test(s)) return false; // the names Ee to Ze, as in "FeFeEEE10000000000"
      var letters = s.replace(/\de[+-]?\d/g, "").replace(/[^eE-Z]/g, "").toUpperCase();
      for (var i = 1; i < letters.length; i++) if (letters[i] > letters[i - 1]) return true;
      var m = /(\d+(?:\.\d+)?)[F-Z]/.exec(s);
      return m !== null && !(Number(m[1]) >= 1 && Number(m[1]) < 10);
    }

    var api = {
      needsWrittenOrder: needsWrittenOrder,
      splitReciprocal: splitReciprocal,
      readHyperE: readHyperE,
      readBeaf: readBeaf,
      readLetters: readLetters
    };

    return api;
  })(CoreMetaNum);

  var MAX_SAFE_INTEGER = 9007199254740991;
  var MAX_E = Math.log10(MAX_SAFE_INTEGER); // ~15.954589770191003
  var LOG10_E = Math.LOG10E;
  var LOG2_10 = Math.LOG2E * Math.LN10;
  var LN10 = Math.LN10;
  var LN2 = Math.LN2;

  var PLAIN_DECIMAL = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
  // Tier-0 spellings above the plain range: "E500", "E-400.5" (10^-400.5), "EE20.09", "E^6 21.32"
  var NUM_TOKEN = "\\d+(?:\\.\\d+)?(?:e[-+]?\\d+)?";
  var TIER0_E_REPEAT = new RegExp("^(-?)(E{1,3})(-?" + NUM_TOKEN + ")$");
  var TIER0_E_COUNT = new RegExp("^(-?)E\\^(\\d+) (" + NUM_TOKEN + ")$");
  // break_eternity's spellings, which incremental games write by hand and save:
  // "e1000", "ee1e6", "-e5", "(e^7)1234", "eee-371" and "(e^7)-5" (reciprocals),
  // "1.5e1000", "1e-500", plus "Infinity"
  // and "NaN". Each names x = 10^…^mag (k E's), so it is a Tier-0 value read
  // without the core parser (which tried JSON.parse first and paid ~1.5 µs for the
  // thrown error). Anything else, or anything that would not come out in normal
  // form, returns null and goes the long way.
  var GAME_E_REPEAT = /^(-?)(e+)(-?\d+(?:\.\d*)?(?:e[-+]?\d+)?)$/;
  var GAME_E_COUNT = /^(-?)\(e\^(\d+(?:\.\d+)?(?:e\+?\d+)?)\)(-?\d+(?:\.\d*)?(?:e[-+]?\d+)?)$/;
  var GAME_SCI = /^(-?)(\d+(?:\.\d*)?|\.\d+)[eE]([-+]?\d+)$/;
  function readGameNumber(t) {
    var c = t.charCodeAt(0);
    if (c === 73 && t === "Infinity") return T_POS_INF; // "I"
    if (c === 78 && t === "NaN") return T_NAN; // "N"
    var neg = c === 45; // "-"
    var c1 = neg ? t.charCodeAt(1) : c;
    if (c1 === 73 && t === "-Infinity") return T_NEG_INF;
    var m, mag;
    if (c1 === 101) { // "e": k E's then a plain decimal
      m = GAME_E_REPEAT.exec(t);
      if (m === null) return null;
      mag = Number(m[3]);
      if (!isFinite(mag) || m[2].length > 64) return null;
      // "e-5" is 10^-5. With more E's a minus sign on the top exponent makes the
      // reciprocal: "eee-371" = 1/eee371 (break_eternity's negative mag).
      if (mag < 0 && m[2].length > 1) {
        var top = normalizeFlat(1, m[2].length, -mag).rec();
        return neg ? top.neg() : top;
      }
      return normalizeFlat(neg ? -1 : 1, m[2].length, mag);
    }
    if (c1 === 40) { // "(e^k)x"
      m = GAME_E_COUNT.exec(t);
      if (m === null) return null;
      var k = Number(m[2]);
      mag = Number(m[3]);
      if (!isFinite(mag) || !(k >= 1 && isFinite(k) && k === Math.floor(k))) return null; // k may pass 2^53: "(e^1e+21)5"
      if (mag < 0 && k > 1) { // "(e^7)-5" = 1/(e^7)5, as with the repeated E's
        var recip = normalizeFlat(1, k, -mag).rec();
        return neg ? recip.neg() : recip;
      }
      return normalizeFlat(neg ? -1 : 1, k, mag);
    }
    // Scientific notation beyond a double: "1.5e1000" is 10^(1000 + log10(1.5)).
    // In range it is the double, which the plain-decimal path already reads.
    if ((c1 >= 48 && c1 <= 57) || c1 === 46) {
      m = GAME_SCI.exec(t);
      if (m === null) return null;
      var e = Number(m[3]);
      if (e > -300 && e < 300) return null;
      // Near the ends of the double range the text can still be a double; going through
      // log10 there lost up to 13 digits (9.4e-306 came back 1e-14 off).
      if (e > -340 && e < 310) {
        var inRange = Math.abs(Number(t));
        if (inRange >= 1e-308 && inRange < Infinity) return null;
      }
      var mant = Number(m[2]);
      if (!(mant > 0) || !isFinite(mant) || !isFinite(e) || Math.abs(e) > MAX_SAFE_INTEGER) return null;
      return normalizeFlat(neg ? -1 : 1, 1, e + Math.log10(mant));
    }
    return null;
  }

  function tryParseJSON(text) {
    try { return JSON.parse(text); } catch (e) { return null; }
  }

  function makeFlat(sign, eLayer, mag) {
    return new MetaNum(0, sign, eLayer, mag, null, _INTERNAL);
  }

  // A Tier-1 value lives in `inner`. sign, eLayer and mag are there for code that reads
  // the fields (break_eternity's layout): a plain tower 10^…^m keeps its real layer, and
  // its reciprocal has a negative mag; anything taller has eLayer Infinity.
  function makeTier1(core) {
    var sign = core.sign < 0 ? -1 : 1, eLayer = Infinity, mag = 0;
    if (core.layer === 0 && core.array.length === 1 && core.array[0].length === 2) {
      eLayer = core.array[0][1];
      mag = core.sign === 2 || core.sign === -2 ? -core.array[0][0] : core.array[0][0];
    }
    return new MetaNum(1, sign, eLayer, mag, core, _INTERNAL);
  }

  var _INTERNAL = {};
  var _theta0Cache = new Map();

  // K05 guard support: epsilonate(x, y) for y in (1, 2) is a marker strictly between x and
  // epsilonate(x, 2). Highest first: one ordinal row at level ω³, ω², ω or 1 with a base in
  // (10, 110); then 10{k}b for the highest arrow level k with 10{k}110 still below
  // epsilonate(x, 2); then (when epsilonate(x, 2) is a plain double, x up to about 2.1)
  // x·(ε₂/x)^t. The choice depends only on x, so each marker family is increasing in y.
  // Computing epsilonate(x, 2) takes up to about 12 ms for x in (1, 4) (x near 2.2), so the
  // fit is cached per x.
  var EPS_MARKER_LEVELS = [[1, 0, 0, 0, 1], [1, 0, 0, 1], [1, 0, 1], [1, 1]];
  var EPS_MARKER_MAX_ARROW = 30;
  var _epsilonFitCache = new Map();

  function _epsilonMarkerFit(x) {
    var key = x.toNumber();
    var fit = _epsilonFitCache.get(key);
    if (fit !== undefined) return fit;
    var hiCore;
    try {
      hiCore = toCore(x).epsilonate(new CoreMetaNum(2));
    } catch (e) {
      hiCore = null; // the core overflows the stack for x = 2 + 1 ulp (K02-like)
    }
    if (hiCore === null || hiCore.isNaN()) {
      // No bound to fit under: keep the ω³ marker this guard has always returned.
      fit = { level: EPS_MARKER_LEVELS[0], arrow: 0, hi: null };
      if (_epsilonFitCache.size >= 32) _epsilonFitCache.clear();
      _epsilonFitCache.set(key, fit);
      return fit;
    }
    fit = { level: null, arrow: 0, hi: fromCore(hiCore) };
    var i;
    // A marker's base stays below 110, so the 110 marker bounds the whole family.
    for (i = 0; i < EPS_MARKER_LEVELS.length && fit.level === null; i++) {
      if (new CoreMetaNum([[110], EPS_MARKER_LEVELS[i].slice()], 1, 0).lt(hiCore)) {
        fit.level = EPS_MARKER_LEVELS[i];
      }
    }
    for (i = EPS_MARKER_MAX_ARROW; i >= 1 && fit.level === null && fit.arrow === 0; i--) {
      if (CoreMetaNum.TEN.arrow(i)(110).lt(hiCore)) fit.arrow = i;
    }
    if (_epsilonFitCache.size >= 32) _epsilonFitCache.clear();
    _epsilonFitCache.set(key, fit);
    return fit;
  }

  // hyper_log(10)(k) fallback (roadmap finding 10). The core inverse bisects on a double
  // height and reports "stagnated" (NaN) for values that carry more structure than a double,
  // such as GGFF10 or GE100. For a value made of finite arrow levels the height follows
  // from x = 10{L}H (CoreMetaNum._arrowCoordinate) by the library's own rules:
  //   above L: 10{j+1}h = 10{j}(10{j+1}(h - 1)) and 10{j}t = 10^t for t <= 1, so
  //            h_{j+1} = 1 + heightOfNumber(j + 1, h_j) (the core's arrowHeightOfNumber);
  //   below L: 10{j}h_j = 10{j+1}h_{j+1} gives h_j = 10{j+1}(h_{j+1} - 1).
  // Returns null where it does not apply, and the core result stands.
  var ARROW_LOG_MAX_DESCENT = 200;

  function _heightOfNumber(level, y) {
    if (y < 10) return Math.log10(y);
    var t = Math.log10(y);
    for (var l = 2; l <= level; l++) {
      var next = 1 + _heightOfNumber(l, t);
      if (next === t) break;
      t = next;
    }
    return t;
  }

  function _arrowLogFallback(x, base, arrows) {
    if (!(x instanceof MetaNum) || x.sign !== 1) return null;
    var b = coerce(base), k = coerce(arrows);
    if (!b.eq(10) || k.tier !== 0 || k.eLayer !== 0 || k.sign !== 1) return null;
    var level = k.mag;
    if (!Number.isInteger(level) || level < 1) return null;
    var coord = CoreMetaNum._arrowCoordinate(toCore(x));
    if (!coord || !(coord.height >= 1) || !isFinite(coord.height)) return null;
    var L = coord.level, h;
    if (level === L) return MetaNum.from(coord.height);
    if (level > L) {
      h = coord.height;
      for (var j = L; j < level; j++) {
        var nh = 1 + _heightOfNumber(j + 1, h);
        if (nh === h) break;
        h = nh;
      }
      return MetaNum.from(h);
    }
    if (L - level > ARROW_LOG_MAX_DESCENT) return null;
    h = T_TEN.arrow(L)(coord.height - 1);
    for (var i = L - 1; i > level; i--) h = T_TEN.arrow(i)(h.sub(1));
    return h;
  }

  // |x| below 1e-308 is held by its exponent. The largest such doubles have
  // log10 = -308 exactly after rounding; they are 1e-308, the smallest plain value.
  function tinyFlat(sgn, mag) {
    var l = Math.log10(mag);
    return l >= -308 ? makeFlat(sgn, 0, 1e-308) : makeFlat(sgn, 1, l);
  }

  function normalizeFlat(sign, eLayer, mag) {
    if (isNaN(sign) || isNaN(mag) || isNaN(eLayer)) return T_NAN;
    if (sign === 0 || (eLayer === 0 && mag === 0)) return T_ZERO;
    var sgn = sign < 0 ? -1 : 1;
    if (!isFinite(mag) || !isFinite(eLayer)) {
      if (mag === -Infinity) return T_ZERO;
      return sgn < 0 ? T_NEG_INF : T_POS_INF;
    }
    if (eLayer === 0) {
      if (mag < 0) {
        mag = -mag;
        sgn = -sgn;
      }
      if (mag === 0) return T_ZERO;
      if (mag > MAX_SAFE_INTEGER) return makeFlat(sgn, 1, Math.log10(mag));
      if (mag < 1e-308) return tinyFlat(sgn, mag);
      return makeFlat(sgn, 0, mag);
    }
    while (eLayer > 1 && mag < MAX_E) {
      mag = Math.pow(10, mag);
      eLayer--;
    }
    if (eLayer === 1) {
      // Strictly below MAX_E: log10(2^53 − 1) and log10(2^53) are the same
      // double, so mag === MAX_E is a value above MAX_SAFE_INTEGER and must
      // stay E-form. Turning it into the plain 10^MAX_E = 9007199254740982
      // put 2^53 below 2^53 − 1.
      if (mag >= -308 && mag < MAX_E) {
        var v = Math.pow(10, mag);
        if (v === 0) return T_ZERO;
        if (isFinite(v) && v >= 1e-308 && v <= MAX_SAFE_INTEGER) {
          return makeFlat(sgn, 0, v);
        }
      }
      if (mag > MAX_SAFE_INTEGER) {
        return makeFlat(sgn, 2, Math.log10(mag));
      }
      if (mag < -MAX_SAFE_INTEGER) {
        return makeTier1(new CoreMetaNum([[Math.log10(-mag), 2]], sgn < 0 ? -2 : 2, 0));
      }
      return makeFlat(sgn, 1, mag);
    }
    while (mag > MAX_SAFE_INTEGER) {
      mag = Math.log10(mag);
      eLayer++;
    }
    if (eLayer > MAX_SAFE_INTEGER) {
      return makeTier1(new CoreMetaNum([[mag, eLayer]], sgn, 0));
    }
    return makeFlat(sgn, eLayer, mag);
  }

  // Set by metanum-compat.js through MetaNum.setForeignObjectReader(fn).
  var foreignObjectReader = null;

  function fromCore(m) {
    if (m instanceof MetaNum) return m;
    if (!(m instanceof CoreMetaNum)) {
      // An object that is not a MetaNum value (no "array"): a reader installed by
      // metanum-compat.js may take it ({ sign, layer, mag } from break_eternity).
      if (foreignObjectReader !== null && m !== null && typeof m === "object" && !Array.isArray(m) && !("array" in m)) {
        var foreign = foreignObjectReader(m);
        if (foreign instanceof MetaNum) return foreign;
      }
      m = new CoreMetaNum(m);
    }
    if (m.isNaN()) return T_NAN;
    if (m.isInfinite()) {
      return m.sign === -1 || m.sign === -2 ? T_NEG_INF : T_POS_INF;
    }
    if (m.layer === 0 && m.array.length === 1) {
      var r0 = m.array[0];
      if (r0.length === 1) {
        var v0 = r0[0];
        if (v0 === 0) return T_ZERO;
        if (m.sign === 1 || m.sign === -1) {
          return normalizeFlat(m.sign, 0, v0);
        }
        var sgn = m.sign === -2 ? -1 : 1;
        if (v0 <= 1e308) {
          var inv = 1 / v0;
          if (inv >= 1e-308) return makeFlat(sgn, 0, inv);
        }
        return normalizeFlat(sgn, 1, -Math.log10(v0));
      }
      if (r0.length === 2) {
        var eVal = r0[0];
        var eLvl = r0[1];
        if (m.sign === 1 || m.sign === -1) {
          if (eLvl <= MAX_SAFE_INTEGER) {
            return normalizeFlat(m.sign, eLvl, eVal);
          }
        } else if (eLvl === 1 && eVal <= MAX_SAFE_INTEGER) {
          return normalizeFlat(m.sign === -2 ? -1 : 1, 1, -eVal);
        }
      }
    }
    return makeTier1(m);
  }

  function toCore(t) {
    if (t.tier === 1) return t.inner;
    if (isNaN(t.sign)) return CoreMetaNum.NaN.clone();
    if (t.sign === 0) return CoreMetaNum.ZERO.clone();
    if (!isFinite(t.mag)) {
      return t.sign < 0 ? CoreMetaNum.NEGATIVE_INFINITY.clone() : CoreMetaNum.POSITIVE_INFINITY.clone();
    }
    if (t.eLayer === 0) {
      return new CoreMetaNum(t.sign < 0 ? -t.mag : t.mag);
    }
    if (t.eLayer === 1) {
      if (t.mag < 0) {
        return new CoreMetaNum([[-t.mag, 1]], t.sign < 0 ? -2 : 2, 0);
      }
      return new CoreMetaNum([[t.mag, 1]], t.sign, 0);
    }
    return new CoreMetaNum([[t.mag, t.eLayer]], t.sign, 0);
  }

  // An argument for a core method. Text is read here, because the core reads fewer
  // spellings (it takes "(e^7)1234" as 0). A plain value below 1 goes as a number: some
  // core methods read a MetaNum object below 1 as its stored reciprocal
  // (expande(MetaNum(0.5)) was expande(2)). Options and other objects pass through.
  function toCoreArg(a) {
    if (typeof a === "string") a = MetaNum.fromString(a);
    if (!(a instanceof MetaNum)) return a;
    if (a.tier === 0 && a.eLayer === 0 && a.mag < 1 && a.sign !== 0) return a.sign * a.mag;
    return toCore(a);
  }

  function coerce(x) {
    if (x instanceof MetaNum) return x;
    if (typeof x === "number") {
      if (x === 0) return T_ZERO;
      if (isFinite(x)) {
        var ax = x < 0 ? -x : x;
        var sgn = x < 0 ? -1 : 1;
        if (ax >= 1e-308 && ax <= MAX_SAFE_INTEGER) {
          return makeFlat(sgn, 0, ax);
        }
        return ax < 1 ? tinyFlat(sgn, ax) : makeFlat(sgn, 1, Math.log10(ax));
      }
      if (isNaN(x)) return T_NAN;
      return x < 0 ? T_NEG_INF : T_POS_INF;
    }
    // Text reads as in new MetaNum(text): x.gte("e1000") parses with the fast paths
    // below instead of building a core value first.
    if (typeof x === "string") return MetaNum.fromString(x);
    return fromCore(x);
  }

  // Is a finite, nonzero Tier-0 value in the normal form that fromString() gives back
  // for its toString() text? (toString() used to check by parsing the text, which
  // was most of its cost.)
  function isNormalFlat(t) {
    var L = t.eLayer, m = t.mag;
    if (L === 0) return m >= 1e-308 && m <= MAX_SAFE_INTEGER;
    if (m < 0 && L !== 1) return false;
    var f = normalizeFlat(t.sign, L, m);
    return f.tier === 0 && f.sign === t.sign && f.eLayer === L && f.mag === m;
  }

  function cmpPosFlat(a, b) {
    var aSub = a.eLayer === 1 && a.mag < 0;
    var bSub = b.eLayer === 1 && b.mag < 0;
    if (aSub !== bSub) return aSub ? -1 : 1;
    if (a.eLayer !== b.eLayer) return a.eLayer > b.eLayer ? 1 : -1;
    if (a.mag !== b.mag) return a.mag > b.mag ? 1 : -1;
    return 0;
  }

  function isHugeTier1(t) {
    if (t.tier !== 1) return false;
    var m = t.inner;
    return m.sign === 1 && isFinite(m.layer) && (m.layer > 0 || m.array.length > 1 || m.array[0].length >= 3);
  }

  function isTinySubTier1(t) {
    if (t.tier !== 1) return false;
    return t.inner.sign === 2 || t.inner.sign === -2;
  }

  function isSubUnit(t) {
    if (t.tier === 0) {
      if (t.sign === 0 || isNaN(t.sign) || !isFinite(t.mag)) return false;
      if (t.eLayer === 0) return t.mag < 1;
      return t.eLayer === 1 && t.mag < 0;
    }
    return t.inner.sign === 2 || t.inner.sign === -2;
  }

  // Nonzero and below 1e-308 in size, so not a plain double.
  function isTiny(t) {
    return isSubUnit(t) && !(t.tier === 0 && t.eLayer === 0);
  }

  class MetaNum {
    constructor(input, input2, input3, input4, input5, tag) {
      if (tag === _INTERNAL) {
        this.tier = input;
        this.sign = input2;
        this.eLayer = input3;
        this.mag = input4;
        this.inner = input5;
        return;
      }
      if (input === undefined || input === null) {
        this.tier = 0;
        this.sign = 0;
        this.eLayer = 0;
        this.mag = 0;
        this.inner = undefined; // not null: games walk the fields of a number and look into every "object"
        return;
      }
      if (typeof input === "number" && input2 === undefined) {
        this.tier = 0;
        if (input === 0) {
          this.sign = 0; this.eLayer = 0; this.mag = 0;
        } else if (isFinite(input)) {
          var ax = input < 0 ? -input : input;
          this.sign = input < 0 ? -1 : 1;
          if (ax >= 1e-308 && ax <= MAX_SAFE_INTEGER) {
            this.eLayer = 0; this.mag = ax;
          } else {
            this.eLayer = 1; this.mag = Math.log10(ax);
            if (this.mag === -308) { this.eLayer = 0; this.mag = 1e-308; } // see tinyFlat
          }
        } else if (isNaN(input)) {
          this.sign = NaN; this.eLayer = 0; this.mag = NaN;
        } else {
          this.sign = input < 0 ? -1 : 1; this.eLayer = Infinity; this.mag = Infinity;
        }
        this.inner = undefined; // last, so that every value has its fields in the same order
        return;
      }
      var res =
        input instanceof MetaNum
          ? input
          : typeof input === "string" && input2 === undefined
            ? MetaNum.fromString(input) // same exact reading as fromString (plain decimals, Tier-0 E forms)
            : fromCore(input2 !== undefined ? new CoreMetaNum(input, input2, input3) : input);
      this.tier = res.tier;
      this.sign = res.sign;
      this.eLayer = res.eLayer;
      this.mag = res.mag;
      this.inner = res.inner ? res.inner.clone() : undefined;
    }

    static from(x) { return coerce(x); }
    static fromValue(x) { return new MetaNum(x); }
    static fromValue_noAlloc(x) { return x instanceof MetaNum ? x : coerce(x); }
    static fromCore(m) { return fromCore(m); }
    static fromMetaNum(m) { return fromCore(m); }
    static fromNumber(n) { return coerce(n); }
    static fromString(s) {
      if (typeof s === "string") {
        var t = s.trim();
        var fast = readGameNumber(t);
        if (fast !== null) return fast;
        // A plain decimal is read as the double it names. The core stores a
        // value below 1 as its reciprocal, and 1/(1/x) is not always x, so the
        // detour through it changed about 7% of sub-unit doubles by one ulp.
        if (PLAIN_DECIMAL.test(t)) {
          var n = Number(t);
          // Finite and not an underflow: "1e-500" is 0 as a double but not as a MetaNum
          if (isFinite(n) && (n !== 0 || !/[1-9]/.test(t.replace(/[eE].*$/, "")))) return coerce(n);
        }
        // Tier-0 spellings written by toString(): "E<mag>", "EE<mag>", "E^n <mag>"
        var er = TIER0_E_REPEAT.exec(t), ec = er ? null : TIER0_E_COUNT.exec(t);
        if (er || ec) {
          var layers = er ? er[2].length : Number(ec[2]);
          var magE = Number(er ? er[3] : ec[3]);
          if (isFinite(magE) && layers >= 1 && (magE >= 0 || layers === 1)) {
            var flat = normalizeFlat((er || ec)[1] === "-" ? -1 : 1, layers, magE);
            // Only when the text is already in normal form; otherwise let the
            // core decide what it means.
            if (flat.tier === 0 && flat.eLayer === layers && flat.mag === magE) return flat;
          }
        }
      }
      if (typeof s === "string" && Parse.needsWrittenOrder(t)) {
        var written = Parse.readLetters(t);
        if (written !== null) return fromCore(written);
      }
      // "e-5.973e505" is "E-5.973E505"
      if (typeof s === "string" && t.charCodeAt(0) !== 123) s = t.replace(/^(-?)(e+)(?=-\d[\d.,]*[eE]\d)/, function (all, minus, es) { return minus + es.toUpperCase(); });
      var read = fromCore(CoreMetaNum.fromString(s));
      // What format() writes past the letters: "10{{6}}4.472", "{10, 2.5, 5, 6}", "10{ω^2·6.309}10", "1/10{{2}}3", "Ab8(4.2B)"
      if (read.isNaN() && typeof s === "string" && Parse.levelText && /^-?(?:1\/|[eE]-)?(?:10\{+[\dωwA-Z]|\{10,|[\d.]+eps\d|(?:[A-Z][a-z]+|ε|eps)\d[\d,]*\(|[^\dA-Za-z\s().,^\/{}+|-]\()/.test(t)) return Parse.levelText(t);
      return read;
    }
    static fromJSON(j) {
      var o = typeof j === "string" ? tryParseJSON(j) : j;
      if (typeof o === "string") return MetaNum.fromString(o);
      // Sub-unit plain doubles as toJSON() writes them: { sign: ±1, array: [[v]] } with 0 < v < 1
      if (o && typeof o === "object" && !Array.isArray(o) && Array.isArray(o.array) && o.array.length === 1 &&
          Array.isArray(o.array[0]) && o.array[0].length === 1 && !o.layer &&
          typeof o.array[0][0] === "number" && o.array[0][0] > 0 && o.array[0][0] < 1 &&
          (o.sign === 1 || o.sign === -1)) {
        return coerce(o.sign * o.array[0][0]);
      }
      return fromCore(CoreMetaNum.fromJSON(j));
    }
    static fromObject(o) { return fromCore(CoreMetaNum.fromObject(o)); }
    static fromArray(a, s, l) { return fromCore(CoreMetaNum.fromArray(a, s, l)); }
    static fromBigInt(b) { return fromCore(CoreMetaNum.fromBigInt(b)); }
    // Lenient readers (Parse, above): "1/…", "…⁻¹" and "…^-1" for a
    // reciprocal, and NaN rather than 0 for text that is not the notation.
    static fromBeaf(s) { return fromCore(Parse ? Parse.readBeaf(s) : CoreMetaNum.fromBeaf(s)); }
    static fromHyperE(s) { return fromCore(Parse ? Parse.readHyperE(s) : CoreMetaNum.fromHyperE(s)); }

    // A negative mag from layer 2 up is break_eternity's reciprocal: (1, 3, -20) is 1/eee20.
    static fromComponents(sign, layer, mag) {
      if (layer >= 2 && mag < 0 && isFinite(mag) && sign !== 0) return normalizeFlat(sign, layer, -mag).rec();
      return normalizeFlat(sign, layer, mag);
    }

    static fromMantissaExponent(m, e) {
      if (isNaN(m) || isNaN(e)) return T_NAN;
      if (m === 0) return T_ZERO;
      if (e >= -300 && e <= 300 && isFinite(m)) {
        var direct = m * Math.pow(10, e);
        if (isFinite(direct) && direct !== 0) return coerce(direct);
      }
      var sgn = m < 0 ? -1 : 1;
      var am = sgn < 0 ? -m : m;
      return normalizeFlat(sgn, 1, e + Math.log10(am));
    }

    toCore() { return toCore(this); }
    toMetaNum() { return toCore(this); }

    clone() {
      if (this.tier === 0) return makeFlat(this.sign, this.eLayer, this.mag);
      return makeTier1(this.inner.clone());
    }

    // ── Predicates ────────────────────────────────────────────────────────
    isNaN() { return this.tier === 0 ? isNaN(this.sign) : this.inner.isNaN(); }
    isNan() { return this.isNaN(); }
    isZero() {
      if (this.tier === 0) return this.sign === 0;
      var c = this.inner;
      return c.layer === 0 && c.array.length === 1 && c.array[0].length === 1 && c.array[0][0] === 0;
    }
    isFinite() { return this.tier === 0 ? isFinite(this.mag) && !isNaN(this.sign) : this.inner.isFinite(); }
    isInfinite() { return this.tier === 0 ? this.mag === Infinity : this.inner.isInfinite(); }
    isPositive() { return this.tier === 0 ? this.sign === 1 : this.inner.isPositive(); }
    isPos() { return this.isPositive(); }
    ispos() { return this.isPositive(); }
    isNegative() { return this.tier === 0 ? this.sign === -1 : this.inner.isNegative(); }
    isNeg() { return this.isNegative(); }
    isneg() { return this.isNegative(); }

    sgn() {
      if (this.tier === 0) return this.sign;
      if (this.inner.isNaN()) return NaN;
      if (this.inner.eq(CoreMetaNum.ZERO)) return 0;
      return this.inner.sign === 1 || this.inner.sign === 2 ? 1 : -1;
    }

    isInteger() {
      if (this.tier === 1) return this.inner.isInteger();
      if (isNaN(this.sign) || !isFinite(this.mag)) return false;
      if (this.sign === 0) return true;
      if (this.eLayer === 0) return Number.isInteger(this.mag);
      if (this.eLayer === 1 && this.mag < 0) return false;
      return true;
    }
    isInt() { return this.isInteger(); }
    isint() { return this.isInteger(); }

    // ── Sign / Unary ──────────────────────────────────────────────────────
    abs() {
      if (this.tier === 0) {
        return this.sign === -1 ? makeFlat(1, this.eLayer, this.mag) : this;
      }
      return fromCore(this.inner.abs());
    }
    absoluteValue() { return this.abs(); }

    neg() {
      if (this.tier === 0) {
        if (this.sign === 0 || isNaN(this.sign)) return this;
        return makeFlat(-this.sign, this.eLayer, this.mag);
      }
      return fromCore(this.inner.neg());
    }
    negate() { return this.neg(); }

    rec() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || this.sign === 0) return T_NAN;
        if (!isFinite(this.mag)) return T_ZERO;
        if (this.eLayer === 0) {
          var inv = 1 / this.mag;
          if (isFinite(inv) && inv >= 1e-308 && inv <= MAX_SAFE_INTEGER) {
            return makeFlat(this.sign, 0, inv);
          }
          return normalizeFlat(this.sign, 1, -Math.log10(this.mag));
        }
        if (this.eLayer === 1) {
          return normalizeFlat(this.sign, 1, -this.mag);
        }
        return makeTier1(new CoreMetaNum([[this.mag, this.eLayer]], this.sign < 0 ? -2 : 2, 0));
      }
      return fromCore(this.inner.rec());
    }
    recip() { return this.rec(); }
    reciprocate() { return this.rec(); }

    // ── Comparison (with zero-alloc raw-number fast path) ─────────────────
    cmp(other) {
      if (typeof other === "number") {
        if (this.tier === 0) {
          if (isNaN(this.sign) || isNaN(other)) return NaN;
          if (other === 0) return this.sign;
          var oSgn = other < 0 ? -1 : 1;
          if (this.sign !== oSgn) return this.sign > oSgn ? 1 : -1;
          var oAbs = other < 0 ? -other : other;
          if (!isFinite(oAbs)) {
            if (!isFinite(this.mag)) return 0;
            return this.sign === 1 ? -1 : 1;
          }
          if (!isFinite(this.mag)) return this.sign === 1 ? 1 : -1;
          if (this.eLayer === 0) {
            if (this.mag === oAbs) return 0;
            var c0 = this.mag > oAbs ? 1 : -1;
            return this.sign === 1 ? c0 : -c0;
          }
          if (this.eLayer === 1) {
            var c1;
            if (oAbs >= 1e-308 && oAbs <= MAX_SAFE_INTEGER) {
              // A plain double. An E-form value lies outside the plain range on
              // one side or the other; comparing log10 instead made 2^53 equal
              // to 2^53 − 1 (same log10 as a double) while cmp(MetaNum) said >.
              c1 = this.mag < 0 ? -1 : 1;
            } else {
              var oE = Math.log10(oAbs);
              if (this.mag === oE) return 0;
              c1 = this.mag > oE ? 1 : -1;
            }
            return this.sign === 1 ? c1 : -c1;
          }
          return this.sign === 1 ? 1 : -1;
        }
        if (isHugeTier1(this) && isFinite(other)) return 1;
      }
      var o = coerce(other);
      if (this === o) return this.isNaN() ? NaN : 0;
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return NaN;
        if (this.sign !== o.sign) return this.sign > o.sign ? 1 : -1;
        if (this.sign === 0) return 0;
        var c = cmpPosFlat(this, o);
        return c === 0 ? 0 : this.sign === 1 ? c : -c;
      }
      if (this.tier === 0 && isHugeTier1(o) && this.isFinite()) return -1;
      if (o.tier === 0 && isHugeTier1(this) && o.isFinite()) return 1;
      return toCore(this).cmp(toCore(o));
    }
    compareTo(other) { return this.cmp(other); }
    eq(other) { return this.cmp(other) === 0; }
    equal(other) { return this.cmp(other) === 0; }
    equalsTo(other) { return this.cmp(other) === 0; }
    neq(other) { return this.cmp(other) !== 0; }
    notEqual(other) { return this.cmp(other) !== 0; }
    gt(other) { return this.cmp(other) === 1; }
    greaterThan(other) { return this.cmp(other) === 1; }
    gte(other) { var c = this.cmp(other); return c === 1 || c === 0; }
    greaterThanOrEqualTo(other) { return this.gte(other); }
    lt(other) { return this.cmp(other) === -1; }
    lessThan(other) { return this.cmp(other) === -1; }
    lte(other) { var c = this.cmp(other); return c === -1 || c === 0; }
    lessThanOrEqualTo(other) { return this.lte(other); }
    min(other) { var o = coerce(other); var c = this.cmp(o); return isNaN(c) ? T_NAN : c <= 0 ? this : o; }
    minimum(other) { return this.min(other); }
    max(other) { var o = coerce(other); var c = this.cmp(o); return isNaN(c) ? T_NAN : c >= 0 ? this : o; }
    maximum(other) { return this.max(other); }
    clamp(lo, hi) { return this.max(lo).min(hi); }
    clampMin(lo) { return this.max(lo); }
    clampMax(hi) { return this.min(hi); }
    cmpabs(other) { return this.abs().cmp(coerce(other).abs()); }
    minabs(other) { var o = coerce(other); var c = this.cmpabs(o); return isNaN(c) ? T_NAN : c <= 0 ? this : o; }
    maxabs(other) { var o = coerce(other); var c = this.cmpabs(o); return isNaN(c) ? T_NAN : c >= 0 ? this : o; }

    // ── Arithmetic (Tier-0 flat + zero-alloc raw-number + O(1) saturation) ──
    add(other) {
      // Zero-alloc raw-number fast path for plain & saturated Tier 0
      if (typeof other === "number") {
        if (other === 0) return this.isNaN() ? T_NAN : this;
        if (this.tier === 0 && isFinite(other) && isFinite(this.mag) && !isNaN(this.sign)) {
          if (this.sign === 0) return coerce(other);
          if (this.eLayer === 0) {
            var sum0 = (this.sign === 1 ? this.mag : -this.mag) + other;
            return coerce(sum0);
          }
          if (this.eLayer >= 2) return this;
          // eLayer === 1: if other is absorbed, return this with 0 allocations
          var oAbs = other < 0 ? -other : other;
          var oE = Math.log10(oAbs);
          if (this.mag - oE > MAX_E) return this;
        }
        if (isHugeTier1(this) && isFinite(other)) return this;
      }
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return T_NAN;
        if (this.sign === 0) return o;
        if (o.sign === 0) return this;
        if (this.sign !== o.sign) {
          return this.sign === 1 ? this.sub(o.neg()) : o.sub(this.neg());
        }
        var sgn = this.sign;
        if (!isFinite(this.mag)) return this;
        if (!isFinite(o.mag)) return o;
        if (this.eLayer === 0 && o.eLayer === 0) {
          var s = this.mag + o.mag;
          if (s <= MAX_SAFE_INTEGER) return makeFlat(sgn, 0, s);
          return makeFlat(sgn, 1, Math.log10(s));
        }
        if (this.eLayer >= 2 || o.eLayer >= 2) {
          return cmpPosFlat(this, o) >= 0 ? this : o;
        }
        var eA = this.eLayer === 1 ? this.mag : Math.log10(this.mag);
        var eB = o.eLayer === 1 ? o.mag : Math.log10(o.mag);
        var aBig = eA >= eB;
        var hi = aBig ? eA : eB;
        var lo = aBig ? eB : eA;
        var diff = hi - lo;
        if (diff > MAX_E || hi > MAX_SAFE_INTEGER) return aBig ? this : o;
        return normalizeFlat(sgn, 1, hi + Math.log10(1 + Math.pow(10, -diff)));
      }
      if (this.tier === 0 && isHugeTier1(o) && this.isFinite()) return o;
      if (o.tier === 0 && isHugeTier1(this) && o.isFinite()) return this;
      if (this.tier === 1 && o.tier === 1 && isHugeTier1(this) && isHugeTier1(o)) {
        if (this === o) return this;
        return this.inner.cmp(o.inner) >= 0 ? this : o;
      }
      return fromCore(toCore(this).add(toCore(o)));
    }
    plus(other) { return this.add(other); }

    sub(other) {
      if (typeof other === "number") {
        if (other === 0) return this.isNaN() ? T_NAN : this;
        if (this.tier === 0 && isFinite(other) && isFinite(this.mag) && !isNaN(this.sign)) {
          if (this.sign === 0) return coerce(-other);
          if (this.eLayer === 0) {
            return coerce((this.sign === 1 ? this.mag : -this.mag) - other);
          }
          if (this.eLayer >= 2) return this;
          var oAbs = other < 0 ? -other : other;
          if (this.mag - Math.log10(oAbs) > MAX_E) return this;
        }
        if (isHugeTier1(this) && isFinite(other)) return this;
      }
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return T_NAN;
        if (o.sign === 0) return this;
        if (this.sign === 0) return o.neg();
        if (this.sign !== o.sign) return this.add(o.neg());
        if (!isFinite(this.mag) && !isFinite(o.mag)) return T_NAN;
        if (!isFinite(this.mag)) return this;
        if (!isFinite(o.mag)) return o.neg();
        var c = cmpPosFlat(this, o);
        if (c === 0) return T_ZERO;
        var aBig = c > 0;
        var resSign = aBig ? this.sign : -this.sign;
        var hiObj = aBig ? this : o;
        var loObj = aBig ? o : this;
        if (hiObj.eLayer === 0 && loObj.eLayer === 0) {
          return normalizeFlat(resSign, 0, hiObj.mag - loObj.mag);
        }
        if (hiObj.eLayer >= 2) {
          return resSign === hiObj.sign ? hiObj : makeFlat(resSign, hiObj.eLayer, hiObj.mag);
        }
        var hi = hiObj.eLayer === 1 ? hiObj.mag : Math.log10(hiObj.mag);
        var lo = loObj.eLayer === 1 ? loObj.mag : Math.log10(loObj.mag);
        var diff = hi - lo;
        if (diff > MAX_E || hi > MAX_SAFE_INTEGER) {
          return resSign === hiObj.sign ? hiObj : makeFlat(resSign, hiObj.eLayer, hiObj.mag);
        }
        return normalizeFlat(resSign, 1, hi + Math.log10(-Math.expm1(-diff * LN10)));
      }
      if (this.tier === 0 && isHugeTier1(o) && this.isFinite()) return o.neg();
      if (o.tier === 0 && isHugeTier1(this) && o.isFinite()) return this;
      if (this.tier === 1 && o.tier === 1 && isHugeTier1(this) && isHugeTier1(o)) {
        if (this === o) return T_ZERO;
        var c1 = this.inner.cmp(o.inner);
        if (c1 === 0) return T_ZERO;
        return c1 > 0 ? this : o.neg();
      }
      return fromCore(toCore(this).sub(toCore(o)));
    }
    minus(other) { return this.sub(other); }

    mul(other) {
      // Zero-alloc raw-number fast path
      if (typeof other === "number") {
        if (other === 1) return this.isNaN() ? T_NAN : this;
        if (other === -1) return this.neg();
        if (other === 0) return this.isNaN() || this.isInfinite() ? T_NAN : T_ZERO;
        if (this.tier === 0 && isFinite(other) && isFinite(this.mag) && !isNaN(this.sign)) {
          if (this.sign === 0) return T_ZERO;
          var oSgn = other < 0 ? -1 : 1;
          var oAbs = other < 0 ? -other : other;
          var rSgn = this.sign * oSgn;
          if (this.eLayer === 0) {
            var p0 = this.mag * oAbs;
            if (p0 >= 1e-308 && p0 <= MAX_SAFE_INTEGER) return makeFlat(rSgn, 0, p0);
            return normalizeFlat(rSgn, 1, Math.log10(this.mag) + Math.log10(oAbs));
          }
          if (this.eLayer === 1) {
            return normalizeFlat(rSgn, 1, this.mag + Math.log10(oAbs));
          }
          if (this.eLayer >= 3) {
            return rSgn === this.sign ? this : makeFlat(rSgn, this.eLayer, this.mag);
          }
        }
        if (isHugeTier1(this) && isFinite(other)) {
          return other < 0 ? this.neg() : this;
        }
      }
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return T_NAN;
        if ((this.sign === 0 && !isFinite(o.mag)) || (!isFinite(this.mag) && o.sign === 0)) return T_NAN;
        if (this.sign === 0 || o.sign === 0) return T_ZERO;
        var resSign = this.sign * o.sign;
        if (!isFinite(this.mag) || !isFinite(o.mag)) return resSign < 0 ? T_NEG_INF : T_POS_INF;
        if (this.eLayer === 0 && o.eLayer === 0) {
          var p = this.mag * o.mag;
          if (p >= 1e-308 && p <= MAX_SAFE_INTEGER) return makeFlat(resSign, 0, p);
          return normalizeFlat(resSign, 1, Math.log10(this.mag) + Math.log10(o.mag));
        }
        if (this.eLayer <= 1 && o.eLayer <= 1) {
          var eA = this.eLayer === 1 ? this.mag : Math.log10(this.mag);
          var eB = o.eLayer === 1 ? o.mag : Math.log10(o.mag);
          return normalizeFlat(resSign, 1, eA + eB);
        }
        if (this.eLayer >= 3 || o.eLayer >= 3) {
          var dom = cmpPosFlat(this, o) >= 0 ? this : o;
          return dom.sign === resSign ? dom : makeFlat(resSign, dom.eLayer, dom.mag);
        }
        var logSum = this.abs().log10().add(o.abs().log10());
        var res = logSum.pow10();
        return resSign < 0 ? res.neg() : res;
      }
      // Exact huge * (1/huge) handling: a * (1/b) = a / b (fixes F100 * (1/F100) == 1!)
      var aSub = isSubUnit(this);
      var bSub = isSubUnit(o);
      if (aSub !== bSub) {
        return aSub ? o.div(this.rec()) : this.div(o.rec());
      }
      if (!aSub && !bSub) {
        if (this.tier === 0 && isHugeTier1(o) && this.isFinite() && this.sign !== 0) {
          return this.sign < 0 ? o.neg() : o;
        }
        if (o.tier === 0 && isHugeTier1(this) && o.isFinite() && o.sign !== 0) {
          return o.sign < 0 ? this.neg() : this;
        }
        if (this.tier === 1 && o.tier === 1 && isHugeTier1(this) && isHugeTier1(o)) {
          if (this === o) return this;
          return this.inner.cmp(o.inner) >= 0 ? this : o;
        }
      }
      return fromCore(toCore(this).mul(toCore(o)));
    }
    times(other) { return this.mul(other); }

    div(other) {
      if (typeof other === "number") {
        if (other === 1) return this.isNaN() ? T_NAN : this;
        if (other === -1) return this.neg();
        if (other === 0) return this.isZero() || this.isNaN() ? T_NAN : (this.isNegative() ? T_NEG_INF : T_POS_INF);
        if (this.tier === 0 && isFinite(other) && isFinite(this.mag) && !isNaN(this.sign)) {
          if (this.sign === 0) return T_ZERO;
          var oSgn = other < 0 ? -1 : 1;
          var oAbs = other < 0 ? -other : other;
          var rSgn = this.sign * oSgn;
          if (this.eLayer === 0) {
            var q0 = this.mag / oAbs;
            if (q0 >= 1e-308 && q0 <= MAX_SAFE_INTEGER) return makeFlat(rSgn, 0, q0);
            return normalizeFlat(rSgn, 1, Math.log10(this.mag) - Math.log10(oAbs));
          }
          if (this.eLayer === 1) {
            return normalizeFlat(rSgn, 1, this.mag - Math.log10(oAbs));
          }
        }
      }
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return T_NAN;
        if (o.sign === 0) {
          if (this.sign === 0) return T_NAN;
          return this.sign < 0 ? T_NEG_INF : T_POS_INF;
        }
        if (!isFinite(this.mag) && !isFinite(o.mag)) return T_NAN;
        if (this.sign === 0 || !isFinite(o.mag)) return T_ZERO;
        var resSign = this.sign * o.sign;
        if (!isFinite(this.mag)) return resSign < 0 ? T_NEG_INF : T_POS_INF;
        if (this.eLayer === 0 && o.eLayer === 0) {
          var q = this.mag / o.mag;
          if (q >= 1e-308 && q <= MAX_SAFE_INTEGER) return makeFlat(resSign, 0, q);
          return normalizeFlat(resSign, 1, Math.log10(this.mag) - Math.log10(o.mag));
        }
        if (this.eLayer <= 1 && o.eLayer <= 1) {
          var eA = this.eLayer === 1 ? this.mag : Math.log10(this.mag);
          var eB = o.eLayer === 1 ? o.mag : Math.log10(o.mag);
          return normalizeFlat(resSign, 1, eA - eB);
        }
        if (this.abs().eq(o.abs())) return resSign < 0 ? T_NEG_ONE : T_ONE;
        var logDiff = this.abs().log10().sub(o.abs().log10());
        var res = logDiff.pow10();
        return resSign < 0 ? res.neg() : res;
      }
      return fromCore(toCore(this).div(toCore(o)));
    }
    divide(other) { return this.div(other); }

    // ── Logs & Powers ─────────────────────────────────────────────────────
    log10() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || this.sign < 0) return T_NAN;
        if (this.sign === 0) return T_NEG_INF;
        if (!isFinite(this.mag)) return T_POS_INF;
        if (this.eLayer === 0) return coerce(Math.log10(this.mag));
        if (this.eLayer === 1) return coerce(this.mag);
        return normalizeFlat(1, this.eLayer - 1, this.mag);
      }
      return fromCore(this.inner.log10());
    }
    generalLogarithm() { return this.log10(); }

    pLog10() {
      if (this.isNaN()) return T_NAN;
      if (this.lte(0)) return T_ZERO;
      return this.log10();
    }

    absLog10() {
      if (this.isNaN()) return T_NAN;
      if (this.isZero()) return T_NEG_INF;
      return this.abs().log10();
    }

    ln() { return this.log10().mul(LN10); }
    naturalLogarithm() { return this.ln(); }

    log2() {
      if (this.tier === 0 && this.sign === 1 && this.eLayer === 0 && isFinite(this.mag)) {
        return coerce(Math.log2(this.mag));
      }
      return this.log10().mul(LOG2_10);
    }

    // No real logarithm for base 0, base 1 or a missing base: NaN, as in the core.
    logBase(base) {
      if (base === undefined) return T_NAN;
      var bObj = coerce(base);
      var lb = bObj.log10();
      if (lb.sign === 0 || (lb.sign === -1 && lb.mag === Infinity)) return T_NAN;
      var res = this.log10().div(lb);
      if (this.tier === 0 && this.eLayer === 0 && this.sign === 1 &&
          bObj.tier === 0 && bObj.eLayer === 0 && bObj.sign === 1 &&
          res.tier === 0 && res.eLayer === 0 && isFinite(res.mag)) {
        var rv = res.sign * res.mag, w = Math.round(rv);
        if (Math.abs(rv - w) <= 1e-12 * Math.max(1, Math.abs(w)) && Math.pow(bObj.mag, w) === this.mag) {
          return coerce(w);
        }
      }
      return res;
    }
    log(base) { return this.logBase(base); }
    logarithm(base) { return this.logBase(base); }

    pow10() {
      if (this.tier === 0) {
        if (isNaN(this.sign)) return T_NAN;
        if (this.sign === 0) return T_ONE;
        if (!isFinite(this.mag)) return this.sign < 0 ? T_ZERO : T_POS_INF;
        if (this.eLayer === 0) {
          return normalizeFlat(1, 1, this.sign < 0 ? -this.mag : this.mag);
        }
        if (this.sign < 0) {
          if (this.eLayer === 1 && this.mag <= MAX_E) {
            return normalizeFlat(1, 1, -Math.pow(10, this.mag));
          }
          return makeTier1(new CoreMetaNum([[this.mag, this.eLayer + 1]], 2, 0));
        }
        return normalizeFlat(1, this.eLayer + 1, this.mag);
      }
      return fromCore(CoreMetaNum.TEN.pow(this.inner));
    }

    exp() {
      if (this.tier === 0 && this.eLayer === 0) {
        // x·log10(e) rounds before the power, about 3 ulp on average
        var ev = Math.exp(this.sign * this.mag);
        if (ev >= 1e-308 && ev <= MAX_SAFE_INTEGER) return makeFlat(1, 0, ev);
      }
      return this.mul(LOG10_E).pow10();
    }
    exponential() { return this.exp(); }

    pow(other) {
      if (typeof other === "number") {
        if (other === 0) return this.isNaN() ? T_NAN : T_ONE;
        if (other === 1) return this.isNaN() ? T_NAN : this;
        if (other === -1) return this.isZero() ? T_POS_INF : this.rec(); // 0^-1 = Infinity, as with an object exponent
        if (other === 2) return this.mul(this);
        if (this.tier === 0 && this.sign === 1 && isFinite(other) && isFinite(this.mag)) {
          if (this.eLayer === 0) {
            var pv = Math.pow(this.mag, other);
            if (isFinite(pv) && pv >= 1e-308 && pv <= MAX_SAFE_INTEGER) return makeFlat(1, 0, pv);
          } else if (this.eLayer === 1) {
            var pe = this.mag * other;
            if (isFinite(pe)) return normalizeFlat(1, 1, pe); // otherwise the exponent itself needs an E
          }
        }
      }
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return T_NAN;
        if (o.sign === 0) return T_ONE;
        if (this.sign === 0) return o.sign > 0 ? T_ZERO : T_POS_INF;
        if (this.sign === 1 && this.eLayer === 0 && this.mag === 1) return T_ONE;
        if (o.sign === 1 && o.eLayer === 0 && o.mag === 1) return this;
        if (this.sign < 0) {
          if (!o.isInteger()) return T_NAN;
          var absP = this.abs().pow(o);
          var isOdd = o.eLayer === 0 && Math.abs(o.mag % 2) === 1;
          return isOdd ? absP.neg() : absP;
        }
        if (this.eLayer === 0 && o.eLayer === 0) {
          var v = Math.pow(this.mag, o.sign < 0 ? -o.mag : o.mag);
          if (isFinite(v) && v >= 1e-308 && v <= MAX_SAFE_INTEGER) return makeFlat(1, 0, v);
        }
        if (this.eLayer === 0 && this.mag === 10) return o.pow10();
        return this.log10().mul(o).pow10();
      }
      return fromCore(toCore(this).pow(toCore(o)));
    }
    toPower(other) { return this.pow(other); }
    pow_base(base) { return coerce(base).pow(this); }
    sqr() { return this.mul(this); }
    square() { return this.mul(this); }
    // x.cube() is x^3 (break_eternity). With an argument it is the core's short name for
    // cuboiter, x{ω^ω·2}y.
    cube(y) { return y === undefined ? this.pow(3) : this.cuboiter(y); }
    sqrt() { return this.pow(0.5); }
    squareRoot() { return this.sqrt(); }
    cbrt() {
      if (this.sign < 0) return this.abs().cbrt().neg();
      var root = this.pow(1 / 3), whole = Math.round(root.toNumber());
      return whole > 0 && whole < 208065 && this.eq(whole * whole * whole) ? new MetaNum(whole) : root;
    }
    cubeRoot() { return this.cbrt(); }
    root(other) {
      var o = coerce(other);
      // A negative radicand follows the core: an odd integer degree gives the
      // negative real root (root(-8, 3) = -2), anything else NaN. pow(1/n)
      // alone sees a non-integer exponent and returned NaN for both.
      if (this.isNegative() || o.isZero()) return fromCore(toCore(this).root(toCore(o)));
      var res = this.pow(o.rec());
      if (this.tier === 0 && this.eLayer === 0 && o.tier === 0 && o.eLayer === 0 && o.sign === 1 &&
          o.mag === Math.floor(o.mag) && o.mag >= 2 && res.tier === 0 && res.eLayer === 0 && res.sign === 1) {
        var w = Math.round(res.mag);
        if (w > 0 && Math.abs(res.mag - w) <= 1e-12 * w && Math.pow(w, o.mag) === this.mag) return makeFlat(1, 0, w);
      }
      return res;
    }

    // ── Rounding & Modulo ─────────────────────────────────────────────────
    floor() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.floor(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return this.sign < 0 ? T_NEG_ONE : T_ZERO;
        return this;
      }
      return fromCore(this.inner.floor());
    }

    ceil() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.ceil(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return this.sign < 0 ? T_ZERO : T_ONE;
        return this;
      }
      return fromCore(this.inner.ceil());
    }
    ceiling() { return this.ceil(); }

    round() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.round(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return T_ZERO;
        return this;
      }
      return fromCore(this.inner.round());
    }

    trunc() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.trunc(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return T_ZERO;
        return this;
      }
      return this.inner.sign < 0 ? this.ceil() : this.floor(); // the core has no trunc
    }

    mod(other) {
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0 && this.eLayer === 0 && o.eLayer === 0) {
        var a = this.toNumber(), b = o.toNumber();
        if (b === 0) return isNaN(a) ? T_NAN : T_ZERO; // x mod 0 = 0, as in the core
        return coerce(a % b);
      }
      return fromCore(toCore(this).mod(toCore(o)));
    }
    fmod(other) { return this.mod(other); }
    modular(other) { return this.mod(other); }

    // ── BreakEternity Trig & Hyperbolic Parity ────────────────────────────
    // Below 1e-308 (E-form or a reciprocal tower) x is its own sine, tangent, ... and
    // the cosines are 1. Values past the double range are the other non-plain case.
    sin() {
      if (this.isNaN() || this.isInfinite()) return T_NAN;
      if (isTiny(this)) return this;
      if (this.tier === 0 && this.eLayer === 0) return coerce(Math.sin(this.toNumber()));
      return T_ZERO;
    }
    cos() {
      if (this.isNaN() || this.isInfinite()) return T_NAN;
      if (isTiny(this)) return T_ONE;
      if (this.tier === 0 && this.eLayer === 0) return coerce(Math.cos(this.toNumber()));
      return T_ZERO;
    }
    tan() {
      if (this.isNaN() || this.isInfinite()) return T_NAN;
      if (isTiny(this)) return this;
      if (this.tier === 0 && this.eLayer === 0) return coerce(Math.tan(this.toNumber()));
      return T_ZERO;
    }
    asin() { return isTiny(this) ? this : coerce(Math.asin(this.toNumber())); }
    acos() { return coerce(Math.acos(this.toNumber())); }
    atan() {
      if (this.isNaN()) return T_NAN;
      if (isTiny(this)) return this;
      if (this.tier === 0 && this.eLayer === 0) return coerce(Math.atan(this.toNumber()));
      return coerce(this.sgn() * (Math.PI / 2));
    }
    sinh() {
      if (this.isNaN()) return T_NAN;
      if (isTiny(this)) return this;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 700) return coerce(Math.sinh(this.toNumber()));
      // Asymptotic: sinh(x) ≈ sgn(x) * 0.5 * e^|x|
      var res = this.abs().exp().mul(0.5);
      return this.isNegative() ? res.neg() : res;
    }
    cosh() {
      if (this.isNaN()) return T_NAN;
      if (isTiny(this)) return T_ONE;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 700) return coerce(Math.cosh(this.toNumber()));
      return this.abs().exp().mul(0.5);
    }
    tanh() {
      if (this.isNaN()) return T_NAN;
      if (isTiny(this)) return this;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 20) return coerce(Math.tanh(this.toNumber()));
      return coerce(this.sgn());
    }
    asinh() {
      if (this.isNaN()) return T_NAN;
      if (isTiny(this)) return this;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 1e150) return coerce(Math.asinh(this.toNumber()));
      var res = this.abs().ln().add(LN2);
      return this.isNegative() ? res.neg() : res;
    }
    acosh() {
      if (this.isNaN() || this.lt(1)) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 1e150) return coerce(Math.acosh(this.toNumber()));
      return this.ln().add(LN2);
    }
    atanh() { return isTiny(this) ? this : coerce(Math.atanh(this.toNumber())); }

    // ── Conversions ───────────────────────────────────────────────────────
    toNumber() {
      if (this.tier === 0) {
        if (isNaN(this.sign)) return NaN;
        if (this.sign === 0) return 0;
        if (!isFinite(this.mag)) return this.sign < 0 ? -Infinity : Infinity;
        if (this.eLayer === 0) return this.sign < 0 ? -this.mag : this.mag;
        if (this.eLayer === 1) {
          if (this.mag > 308.25471555991675) return this.sign < 0 ? -Infinity : Infinity;
          if (this.mag < -324) return 0;
          var n = Math.pow(10, this.mag); // Infinity at 308.25471555991675, which is what Number.MAX_VALUE is stored as
          return this.sign * (n === Infinity ? Number.MAX_VALUE : n);
        }
        return this.sign < 0 ? -Infinity : Infinity;
      }
      return this.inner.toNumber();
    }

    valueOf() { return this.toNumber(); }

    // Exact text: MetaNum.fromString(x.toString()) is x, to the last bit. It
    // never rounds; use format() / createFormatter() for display.
    toString() {
      if (this.tier === 0) {
        if (isNaN(this.sign)) return "NaN";
        if (this.sign === 0) return "0";
        if (!isFinite(this.mag)) return this.sign < 0 ? "-Infinity" : "Infinity";
        var neg = this.sign < 0 ? "-" : "";
        var text;
        if (this.eLayer === 0) text = neg + String(this.mag);
        else if (this.eLayer <= 3) text = neg + "EEE".slice(0, this.eLayer) + String(this.mag);
        else text = neg + "E^" + this.eLayer + " " + String(this.mag);
        if (isNormalFlat(this)) return text;
        // Not in normal form (built by hand): the canonical codec spelling
        return "M0:" + this.sign + ":" + this.eLayer + ":" + this.mag;
      }
      return this.inner.toExactString();
    }
    // The base MetaNum spelling, rounded to 6-8 significant digits.
    toRoundedString() { return toCore(this).toString(); }

    toJSON() {
      // A plain double below 1 is written as itself. The core form holds its
      // reciprocal, which does not always invert back to the same double.
      if (this.tier === 0 && this.eLayer === 0 && this.sign !== 0 && !isNaN(this.sign) &&
          this.mag < 1 && CoreMetaNum.serializeMode === 0) {
        return { sign: this.sign, array: [[this.mag]], layer: 0 };
      }
      if (CoreMetaNum.serializeMode !== 0) return this.toString();
      return toCore(this).toJSON();
    }

    // ── Guarded hyperop overrides (resolving K04 and K05 in MetaNum+) ──
    arrow(arrows) {
      var self = this;
      var lev = coerce(arrows);
      if (self.eq(1) && lev.gte(1)) {
        return function (y) {
          var oy = coerce(y);
          if (oy.isNaN() || oy.isNegative()) return T_NAN;
          return T_ONE;
        };
      }
      // Fast-path fractional arrow(L)(y) with theta0 memoization + megaLog acceleration
      if (
        typeof arrows === "number" &&
        isFinite(arrows) &&
        arrows >= 1 &&
        arrows < 20 &&
        !Number.isInteger(arrows) &&
        self.tier === 0 &&
        self.sign === 1 &&
        self.eLayer === 0 &&
        self.mag > 1 &&
        typeof MetaNum.megaLog === "function"
      ) {
        var nLev = Math.floor(arrows);
        var frac = arrows - nLev;
        var lev1 = nLev + 1;
        return function (y) {
          var oy = coerce(y);
          if (oy.isNaN() || oy.isNegative()) return T_NAN;
          if (oy.isZero()) return T_ONE;
          if (oy.eq(1)) return self;
          if (oy.tier === 0 && oy.sign === 1 && oy.eLayer === 0 && oy.mag > 1) {
            var cacheKey = self.mag + "|" + nLev + "|" + oy.mag;
            var theta0 = _theta0Cache.get(cacheKey);
            if (theta0 === undefined) {
              var target = self.arrow(nLev)(oy);
              if (target.eq(self)) {
                theta0 = 1;
              } else {
                var solved = MetaNum.megaLog(target, self, lev1);
                theta0 = solved.isNaN() ? NaN : solved.toNumber();
              }
              if (isFinite(theta0) && theta0 > 0) {
                if (_theta0Cache.size >= 64) _theta0Cache.clear();
                _theta0Cache.set(cacheKey, theta0);
              }
            }
            if (isFinite(theta0) && theta0 > 0) {
              var theta = theta0 * Math.pow(oy.mag / theta0, frac);
              return self.arrow(lev1)(theta);
            }
          }
          return fromCore(toCore(self).arrow(toCore(lev))(toCore(oy)));
        };
      }
      var fn = toCore(self).arrow(toCore(lev));
      return function (y) {
        return fromCore(fn(toCoreArg(coerce(y))));
      };
    }

    aperiote(y) {
      var oy = coerce(y);
      if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
      return fromCore(toCore(this).aperiote(toCoreArg(oy)));
    }

    expande(y) {
      var oy = coerce(y);
      if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
      return fromCore(toCore(this).expande(toCoreArg(oy)));
    }

    megote(y) {
      var oy = coerce(y);
      if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
      return fromCore(toCore(this).megote(toCoreArg(oy)));
    }

    epsilonate(y) {
      var oy = coerce(y);
      if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
      // K05 guard: upstream epsilonate(x, y) for y in (1, 2) collides with y+1
      if (oy.gt(1) && oy.lt(2)) {
        if (this.isNaN() || this.lte(0)) return T_NAN;
        if (!this.isFinite()) return T_POS_INF;
        // Distinct monotone marker between epsilonate(x, 1) = x and epsilonate(x, 2):
        // one row at level ω³ with a base in (10, 110). epsilonate(x, 2) only clears
        // that row from x = 3.01 up, so for x in (1, 4) _epsilonMarkerFit picks a lower one.
        var t = oy.toNumber() - 1;
        var level = EPS_MARKER_LEVELS[0];
        if (this.gt(1) && this.lt(4)) {
          var fit = _epsilonMarkerFit(this);
          if (fit.arrow > 0) return T_TEN.arrow(fit.arrow)(10 + t * 100);
          if (fit.level === null) return this.mul(fit.hi.div(this).pow(t));
          level = fit.level;
        }
        return this.max(fromCore(new CoreMetaNum([[10 + t * 100], level.slice()], 1, 0)));
      }
      return fromCore(toCore(this).epsilonate(toCoreArg(oy)));
    }

    // Same as the core hyper_log, except that a NaN from base 10 at a whole arrow level is
    // retried through the arrow coordinate (_arrowLogFallback). Diagnostics objects pass through.
    hyper_log(base) {
      var self = this;
      var inner = toCore(self).hyper_log(toCoreArg(base));
      return function (arrows, options) {
        var res = wrapResult(inner(toCoreArg(arrows), options));
        if (res instanceof MetaNum && res.isNaN()) {
          var alt = _arrowLogFallback(self, base, arrows);
          if (alt !== null) return alt;
        }
        return res;
      };
    }
  }

  // ── Curried hyperop methods (arrow, hyper_log, hyper_root) ──────────────
  function wrapResult(val) {
    if (val instanceof CoreMetaNum) return fromCore(val);
    if (typeof val === "function") {
      return function () {
        var coreArgs = new Array(arguments.length);
        for (var i = 0; i < arguments.length; i++) coreArgs[i] = toCoreArg(arguments[i]);
        return wrapResult(val.apply(this, coreArgs));
      };
    }
    return val;
  }

  // Methods and statics whose arguments are text, digits or options, not numbers.
  var TAKES_TEXT = /^(?:to(?:Exact)?String|toStringWithDecimalPlaces|toJSON|toHyperE|toBeaf|toExponential|toFixed|toPrecision|format|from[A-Z]\w*|config|set|clone|getCantorLevel|_\w*)$/;

  // Auto-forward all remaining ~420 prototype methods from CoreMetaNum
  var forwardedMethods = Object.create(null);
  var coreProtoKeys = Object.keys(CoreMetaNum.prototype);
  for (var ki = 0; ki < coreProtoKeys.length; ki++) {
    var key = coreProtoKeys[ki];
    if (key === "constructor" || key in MetaNum.prototype) continue;
    forwardedMethods[key] = true;
    (function (methodName) {
      var raw = TAKES_TEXT.test(methodName);
      MetaNum.prototype[methodName] = function () {
        var coreSelf = toCore(this);
        var coreArgs = new Array(arguments.length);
        for (var j = 0; j < arguments.length; j++) {
          var a = arguments[j];
          coreArgs[j] = !raw ? toCoreArg(a) : a instanceof MetaNum ? toCore(a) : a;
        }
        return wrapResult(coreSelf[methodName].apply(coreSelf, coreArgs));
      };
    })(key);
  }

  // ── Constants ───────────────────────────────────────────────────────────
  var T_ZERO = new MetaNum(0, 0, 0, 0, null, _INTERNAL);
  var T_ONE = new MetaNum(0, 1, 0, 1, null, _INTERNAL);
  var T_NEG_ONE = new MetaNum(0, -1, 0, 1, null, _INTERNAL);
  var T_TWO = new MetaNum(0, 1, 0, 2, null, _INTERNAL);
  var T_TEN = new MetaNum(0, 1, 0, 10, null, _INTERNAL);
  var T_NAN = new MetaNum(0, NaN, 0, NaN, null, _INTERNAL);
  var T_POS_INF = new MetaNum(0, 1, Infinity, Infinity, null, _INTERNAL);
  var T_NEG_INF = new MetaNum(0, -1, Infinity, Infinity, null, _INTERNAL);

  MetaNum.ZERO = T_ZERO;
  MetaNum.ONE = T_ONE;
  MetaNum.NEGATIVE_ONE = T_NEG_ONE;
  MetaNum.TWO = T_TWO;
  MetaNum.TEN = T_TEN;
  MetaNum.NaN = T_NAN;
  MetaNum.POSITIVE_INFINITY = T_POS_INF;
  MetaNum.NEGATIVE_INFINITY = T_NEG_INF;
  MetaNum.infinity = T_POS_INF;

  // Forward static constants and static methods from CoreMetaNum
  var coreStaticKeys = Object.keys(CoreMetaNum);
  var forwardedStatics = Object.create(null); // statics that are plain forwards to the core
  for (var si = 0; si < coreStaticKeys.length; si++) {
    var sk = coreStaticKeys[si];
    if (sk in MetaNum) continue;
    var sv = CoreMetaNum[sk];
    if (sv instanceof CoreMetaNum) {
      MetaNum[sk] = fromCore(sv);
    } else if (typeof sv === "function") {
      forwardedStatics[sk] = true;
      (function (staticName) {
        var raw = TAKES_TEXT.test(staticName);
        MetaNum[staticName] = function () {
          var coreArgs = new Array(arguments.length);
          for (var j = 0; j < arguments.length; j++) {
            var a = arguments[j];
            coreArgs[j] = !raw ? toCoreArg(a) : a instanceof MetaNum ? toCore(a) : a;
          }
          return wrapResult(CoreMetaNum[staticName].apply(CoreMetaNum, coreArgs));
        };
      })(sk);
    } else {
      // maxRows, maxCols, serializeMode, debug: the core reads its own copy, so setting
      // MetaNum.maxRows has to reach it.
      (function (name) {
        Object.defineProperty(MetaNum, name, {
          get: function () { return CoreMetaNum[name]; },
          set: function (v) { CoreMetaNum[name] = v; },
          enumerable: true, configurable: true
        });
      })(sk);
    }
  }
  MetaNum.config = MetaNum.set = function (options) {
    CoreMetaNum.config(options);
    return MetaNum.prototype.constructor;
  };

  MetaNum.hyper_log = function (x, base, arrows, options) {
    var res = wrapResult(CoreMetaNum.hyper_log(toCoreArg(x), toCoreArg(base), toCoreArg(arrows), options));
    if (res instanceof MetaNum && res.isNaN()) {
      var alt = _arrowLogFallback(coerce(x), base, arrows);
      if (alt !== null) return alt;
    }
    return res;
  };

  // Fast static wrappers for Tier-0 parity methods
  var fastStatics = [
    "isPos", "isNeg", "isInt", "isNan", "isZero", "sgn", "recip", "fmod",
    "log2", "pLog10", "absLog10", "pow10", "pow_base", "sqr", "square", "trunc",
    "clamp", "clampMin", "clampMax", "cmpabs", "minabs", "maxabs",
    "sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh"
  ];
  for (var fi = 0; fi < fastStatics.length; fi++) {
    (function (fnName) {
      MetaNum[fnName] = function (x) {
        var args = new Array(arguments.length - 1);
        for (var j = 1; j < arguments.length; j++) args[j - 1] = arguments[j];
        return coerce(x)[fnName].apply(coerce(x), args);
      };
    })(fastStatics[fi]);
  }

  // ── Tier-0 fast paths: iterated logs and exponentials, slog, layeradd ───
  // Incremental games call these every tick (softcaps, "overflow" scalings). The
  // forwarded core methods convert to arrays and, for iterated exponentials, go
  // through slog and back; on Tier 0 the answer is a layer shift.

  // A plain double for a count or height argument; NaN when it is not one.
  function plainNumber(v) {
    if (typeof v === "number") return v;
    var t = v instanceof MetaNum ? v : coerce(v);
    if (t.tier !== 0 || t.eLayer !== 0) return NaN;
    return t.sign === 0 ? 0 : t.sign * t.mag;
  }

  function isBaseTen(b) {
    if (b === undefined || b === 10) return true;
    if (typeof b === "number") return false;
    var t = b instanceof MetaNum ? b : coerce(b);
    return t.tier === 0 && t.sign === 1 && t.eLayer === 0 && t.mag === 10;
  }

  // `times` logarithms base `base`. Whole counts are taken one log at a time (a
  // Tier-0 value drops all its E layers at once), the fractional rest by the
  // library's height rule, base^^(slog(x) - rest).
  var ITERATED_LOG_LOOP_MAX = 100;
  function iteratedLog(x, base, times) {
    var n = plainNumber(times);
    if (x.isNaN() || isNaN(n) && coerce(times).isNaN()) return T_NAN;
    // a count past the doubles
    if (isNaN(n)) return fromCore(toCore(x).iteratedlog(isBaseTen(base) ? 10 : toCoreArg(coerce(base)), toCoreArg(coerce(times))));
    if (n < 0) return (isBaseTen(base) ? T_TEN : coerce(base)).tetrate(-n, x); // fewer than no logs: powers
    if (n === 0) return x;
    var ten = isBaseTen(base);
    if (!ten) {
      var bObj = coerce(base);
      if (bObj.isNaN() || bObj.lte(0) || bObj.eq(1)) return T_NAN;
    }
    var whole = Math.floor(n), rest = n - whole;
    var cur = x;
    if (ten && cur.tier === 0 && cur.sign === 1 && isFinite(cur.mag) && whole >= 1) {
      // x = 10^…^mag (eLayer times): each of the first eLayer logs removes one E.
      var drop = Math.min(whole, cur.eLayer);
      if (drop > 0) {
        cur = normalizeFlat(1, cur.eLayer - drop, cur.mag);
        whole -= drop;
      }
    }
    if (whole > ITERATED_LOG_LOOP_MAX) {
      // Tier 1 (base 10) or another base: the core removes the E's together and stops
      // at a base's fixed point.
      cur = fromCore(toCore(cur).iteratedlog(ten ? 10 : toCoreArg(coerce(base)), whole));
      whole = 0;
    }
    var bLog = ten || whole === 0 ? null : coerce(base).log10();
    while (whole > 0 && !cur.isNaN()) {
      cur = ten ? cur.log10() : cur.log10().div(bLog);
      whole--;
    }
    if (rest > 0 && !cur.isNaN()) cur = towerAt(ten ? T_TEN : coerce(base), heightOf(cur, ten ? T_TEN : coerce(base)).sub(rest));
    return cur;
  }

  // slog(x), and below 0 where one more power gives the height: base^x is in (0, 1), at slog + 1
  function heightOf(x, base) { return x.lt(0) && base.gt(1) ? base.pow(x).sub(2) : x.slog(base); }

  // base^^h for a height that may be below 0: from 0 up the core's rule, below it
  // the logs of base^^(h + 1) and base^^(h + 2), so the result stays defined down to
  // h = -2 (the core's tetrate is NaN for heights in (-1, 0) and below -1).
  // layeradd and iterated logs of values below 1 land there.
  function towerAt(base, h) {
    var hn = plainNumber(h);
    if (hn >= 0 || isNaN(hn)) return base.tetrate(h);
    if (hn >= -1) return base.tetrate(hn + 1).logBase(base);
    if (hn >= -2) return base.tetrate(hn + 2).logBase(base).logBase(base);
    return T_NAN;
  }

  // x.iteratedlog(times) is MetaNum's form (base 10); x.iteratedlog(base, times)
  // is break_eternity's and OmegaNum's. The second argument used to be ignored.
  MetaNum.prototype.iteratedlog = function (a, b) {
    if (arguments.length >= 2) return iteratedLog(this, a, b === undefined ? 1 : b);
    return iteratedLog(this, 10, a === undefined ? 1 : a);
  };
  MetaNum.iteratedlog = function (x, a, b) {
    if (arguments.length >= 3) return iteratedLog(coerce(x), a, b === undefined ? 1 : b);
    return iteratedLog(coerce(x), 10, a === undefined ? 1 : a);
  };

  // 10^…^payload, `height` times, for a whole height and a payload of at least 0 on
  // Tier 0. This is what the core computes as 10^^(height + slog(payload)), without
  // the round trip through slog (iteratedexp(10, 1, 499.7) was E499.6999999999985).
  function tetrateTenFast(height, payload) {
    var h = plainNumber(height);
    if (!(h >= 0 && h === Math.floor(h))) return null;
    var p = payload === undefined ? T_ONE : (payload instanceof MetaNum ? payload : coerce(payload));
    if (p.tier !== 0 || isNaN(p.sign) || p.sign < 0 || !isFinite(p.mag)) return null;
    if (h === 0) return p;
    if (p.sign === 0) {
      if (h - 1 > MAX_SAFE_INTEGER) return null;
      return normalizeFlat(1, h - 1, 1);
    }
    if (p.eLayer + h > MAX_SAFE_INTEGER) return null;
    return normalizeFlat(1, p.eLayer + h, p.mag);
  }

  var coreTetrate = MetaNum.prototype.tetrate;
  MetaNum.prototype.tetrate = MetaNum.prototype.tetr = function (other, payload) {
    if (this.tier === 0 && this.sign === 1 && this.eLayer === 0 && this.mag === 10) {
      var fast = tetrateTenFast(other, payload);
      if (fast !== null) return fast;
    }
    return coreTetrate.apply(this, arguments);
  };
  MetaNum.prototype.iteratedexp = function (other, payload) {
    return this.tetrate(other, payload);
  };
  MetaNum.tetrate = MetaNum.tetr = function (x, y, payload) {
    return coerce(x).tetrate(y, payload);
  };
  MetaNum.iteratedexp = function (x, y, payload) {
    return coerce(x).tetrate(y, payload);
  };

  // Super-logarithm base 10 of a Tier-0 value of at least 1, with the core's
  // linear rule: count logs until the value is at most 1, then add (value - 1).
  // Same steps as the core, without building arrays.
  var coreSlog = MetaNum.prototype.slog;
  MetaNum.prototype.slog = function (base) {
    if (this.tier === 0 && this.sign === 1 && isFinite(this.mag) && isBaseTen(base) &&
        (this.eLayer > 0 ? this.mag >= 0 : this.mag >= 1)) { // a negative mag is a value below 1
      var r = this.eLayer;
      var v = this.mag;
      if (r === 0) {
        if (v === 1) return T_ZERO;
        if (v === 10) return T_ONE;
        if (v <= 1e10) {
          // The core's closed form for plain values up to 10^10 (log(v) / log(10)).
          var sl = 0;
          while (v > 1 && sl < 10) { v = Math.log(v) / LN10; sl++; }
          var res0 = sl + v - 1;
          if (isFinite(res0) && res0 >= 0) return coerce(res0);
          return coreSlog.apply(this, arguments);
        }
      }
      // Each E layer is one log; the rest goes as in the core's loop.
      for (var i = 0; i < 100 && v > 1; i++) { v = Math.log10(v); r++; }
      if (v <= 1) return coerce(r + v - 1);
    }
    return coreSlog.apply(this, arguments);
  };
  MetaNum.slog = function (x, base) { return coerce(x).slog(base); };

  // layeradd(n, base) = base^^(slog(x) + n). The core returns 0 for a negative n;
  // a negative n is n iterated logs.
  var coreLayeradd = MetaNum.prototype.layeradd;
  MetaNum.prototype.layeradd = function (other, base) {
    if (other === undefined || other === null) other = 1;
    var n = plainNumber(other);
    if (n < 0 && !this.isNaN()) return iteratedLog(this, base === undefined || base === null ? 10 : base, -n);
    if (n >= 0 && n === Math.floor(n) && isBaseTen(base === null ? undefined : base) && this.tier === 0 && this.sign >= 0) {
      var fast = tetrateTenFast(n, this);
      if (fast !== null) return fast;
    }
    if (n > 0 && this.lt(0)) {
      var up = base === undefined || base === null ? T_TEN : coerce(base);
      if (up.gt(1)) return towerAt(up, heightOf(this, up).add(n));
    }
    return coreLayeradd.apply(this, arguments);
  };
  MetaNum.prototype.layeradd10 = function (other) { return this.layeradd(other, 10); };
  MetaNum.layeradd = function (x, y, base) { return coerce(x).layeradd(y, base); };
  MetaNum.layeradd10 = function (x, y) { return coerce(x).layeradd(y, 10); };

  // ── Purchase series (MetaNum's semantics, Tier-0 arithmetic) ─────────────
  // Same formulas as the core; the core versions build arrays for every step, and
  // affordGeometricSeries is called per upgrade per tick in games.
  var coreAffordGeometric = MetaNum.affordGeometricSeries;
  MetaNum.sumGeometricSeries = function (numItems, start, ratio, numItemsStart) {
    var n = coerce(numItems).sub(numItemsStart === undefined ? T_ZERO : coerce(numItemsStart));
    start = coerce(start);
    ratio = coerce(ratio);
    if (n.lte(T_ZERO)) return T_ZERO;
    if (ratio.eq(T_ONE)) return start.mul(n);
    return start.mul(T_ONE.sub(ratio.pow(n))).div(T_ONE.sub(ratio));
  };
  MetaNum.affordGeometricSeries = function (resourcesAvailable, priceStart, priceRatio, currentOwned) {
    var res = coerce(resourcesAvailable), p0 = coerce(priceStart), r = coerce(priceRatio), own = coerce(currentOwned);
    if (res.tier === 0 && p0.tier === 0 && r.tier === 0 && own.tier === 0 &&
        res.isFinite() && p0.isFinite() && r.isFinite() && own.isFinite() &&
        res.sign >= 0 && p0.sign > 0 && r.sign > 0 && !r.eq(T_ONE) && own.sign >= 0 && own.isInteger()) {
      var first = p0.mul(r.pow(own));
      if (res.lt(first)) return T_ZERO;
      // first·(r^n − 1)/(r − 1) <= res  ⇔  n <= log_r(res·(r − 1)/first + 1)
      var est = res.mul(r.sub(T_ONE)).div(first).add(T_ONE).log10().div(r.log10());
      var e = est.toNumber();
      if (e >= 0 && e < MAX_SAFE_INTEGER) {
        // The estimate is off by rounding only, a few units at most even when the
        // logs are near 1e16 and their last bits are whole numbers. Bracket it and
        // bisect on the exact cost; counts here are exact doubles.
        var affordable = function (n) { return MetaNum.sumGeometricSeries(n, first, r).lte(res); };
        var lo = Math.floor(e), hi = lo + 1;
        // Usual case: the estimate is right, and two costs settle it.
        if ((lo === 0 || affordable(lo)) && !affordable(hi)) return coerce(lo);
        var step = Math.max(2, Math.ceil(e * 4e-15));
        var tries = 0;
        while (lo > 0 && !affordable(lo) && tries++ < 60) { hi = lo; lo = Math.max(0, lo - step); step *= 2; }
        while (affordable(hi) && tries++ < 120) { lo = hi; hi = Math.min(MAX_SAFE_INTEGER, hi + step); step *= 2; }
        if (tries < 120 && affordable(lo) && !affordable(hi)) {
          while (hi - lo > 1) {
            var mid = lo + Math.floor((hi - lo) / 2);
            if (affordable(mid)) lo = mid; else hi = mid;
          }
          return coerce(lo);
        }
      }
    }
    return coreAffordGeometric.apply(MetaNum, arguments);
  };

  // ── Static two-operand forms ─────────────────────────────────────────────
  // The core's statics are `new MetaNum(x).name(...)`, which here went through the
  // core class (arrays) even when the instance method has a Tier-0 path:
  // MetaNum.pow(10, x) cost about 100 ns, x.pow10() about 10. Route every static
  // whose core body is exactly that forwarding call to the instance method.
  (function () {
    // "function (x, y) { return new MetaNum(x).name(y); }", or with
    // "(x instanceof MetaNum ? x : new MetaNum(x))" as the receiver.
    var forwardRe = /^function\s*\(([\w\s,]*)\)\s*\{\s*return (?:new MetaNum\((\w+)\)|\((\w+) instanceof MetaNum \? \w+ : new MetaNum\(\w+\)\))\.(\w+)\(([\w\s,]*)\);?\s*\}$/;
    // The ordinal levels call the engine directly: megote, mego and h101 are one function
    // "function (x, y) { return Q._hyperopFromOrdinal(x, y, [1,0,1]); }". The method they
    // stand for is the longest of its names.
    var ordinalRe = /^function\s*\(x, y\)\s*\{\s*return Q\._hyperopFromOrdinal\(x, y, \[[\d,\s]*\]\);?\s*\}$/;
    var keys = Object.keys(forwardedStatics);
    for (var i = 0; i < keys.length; i++) {
      var name = keys[i];
      var body = Function.prototype.toString.call(CoreMetaNum[name]);
      var m = forwardRe.exec(body);
      if (!m && ordinalRe.test(body)) {
        var full = keys.filter(function (k) { return CoreMetaNum[k] === CoreMetaNum[name]; })
          .sort(function (p, q) { return q.length - p.length; })[0];
        m = [body, "x, y", "x", undefined, full, "y"];
      }
      if (!m || !(m[4] in MetaNum.prototype)) continue;
      // The body also says which method a short name stands for: mego → megote. The
      // instance alias takes that method too, so it gets this class's version of it
      // (x.mego(3) overflowed the stack where x.megote(3) does not).
      if (name !== m[4] && forwardedMethods[name]) MetaNum.prototype[name] = MetaNum.prototype[m[4]];
      var params = m[1].split(",").map(function (s) { return s.trim(); }).filter(Boolean);
      var args = m[5].split(",").map(function (s) { return s.trim(); }).filter(Boolean);
      // The first parameter is the receiver and the rest are passed on in order.
      if (params.length === 0 || (m[2] || m[3]) !== params[0] || args.join(",") !== params.slice(1).join(",")) continue;
      (function (name, methodName, arity) {
        var method = MetaNum.prototype[name in MetaNum.prototype ? name : methodName];
        MetaNum[name] = arity === 1
          ? function (x) { return method.call(coerce(x)); }
          : arity === 2
            ? function (x, y) { return method.call(coerce(x), y); }
            : function (x) {
                var rest = new Array(arguments.length - 1);
                for (var j = 1; j < arguments.length; j++) rest[j - 1] = arguments[j];
                return method.apply(coerce(x), rest);
              };
      })(name, m[4], params.length);
    }
  })();

  // fn(object) returns a MetaNum for an object without "array", or anything else to
  // let the core reject it. null removes the reader.
  MetaNum.setForeignObjectReader = function (fn) { foreignObjectReader = typeof fn === "function" ? fn : null; };

  MetaNum.Core = CoreMetaNum;
  MetaNum.Parse = Parse;

  /**
   * Lossless serialization (formerly metanum-codec.js).
   *
   * Provides 100% bit-exact, non-lossy round-trip encodings for `MetaNum`:
   *   1. Canonical string (`toCanonicalString` / `fromCanonicalString`)
   *   2. Compact binary (`toBinary` / `fromBinary`)
   *   3. URL-safe Base64 (`toBase64` / `fromBase64`)
   */
  (function () {
    // ── 1. Lossless Canonical String ────────────────────────────────────────
    // Format:
    //   Specials : "NaN", "Infinity", "-Infinity", "0"
    //   Tier 0   : "M0:<sign>:<eLayer>:<mag>" (full IEEE-754 shortest round-trip)
    //   Tier 1   : "M1:<sign>:<layer>:<r0c0,r0c1,...>;<r1c0,...>;..."
    function toCanonicalString(x) {
      var m = MetaNum.fromValue_noAlloc(x);
      if (m.isNaN()) return "NaN";
      if (m.isZero()) return "0";
      if (m.isInfinite()) return m.isNegative() ? "-Infinity" : "Infinity";
      if (m.tier === 0) {
        if (m.eLayer === 0) {
          return String(m.sign < 0 ? -m.mag : m.mag);
        }
        return "M0:" + m.sign + ":" + m.eLayer + ":" + m.mag;
      }
      var c = m.inner;
      var rows = new Array(c.array.length);
      for (var i = 0; i < c.array.length; i++) {
        rows[i] = c.array[i].join(",");
      }
      return "M1:" + c.sign + ":" + c.layer + ":" + rows.join(";");
    }

    function fromCanonicalString(str) {
      if (typeof str !== "string") return MetaNum.from(str);
      var s = str.trim();
      if (s === "NaN") return MetaNum.NaN;
      if (s === "0") return MetaNum.ZERO;
      if (s === "Infinity") return MetaNum.POSITIVE_INFINITY;
      if (s === "-Infinity") return MetaNum.NEGATIVE_INFINITY;
      if (s.indexOf("M0:") === 0) {
        var p0 = s.split(":");
        return MetaNum.fromComponents(Number(p0[1]), Number(p0[2]), Number(p0[3]));
      }
      if (s.indexOf("M1:") === 0) {
        var p1 = s.split(":");
        var sign = Number(p1[1]);
        var layer = Number(p1[2]);
        var rowStrs = p1.slice(3).join(":").split(";");
        var arr = new Array(rowStrs.length);
        for (var i = 0; i < rowStrs.length; i++) {
          var cols = rowStrs[i].split(",");
          var row = new Array(cols.length);
          for (var j = 0; j < cols.length; j++) row[j] = Number(cols[j]);
          arr[i] = row;
        }
        var core = new CoreMetaNum();
        core.array = arr;
        core.sign = sign;
        core.layer = layer;
        return MetaNum.fromCore(core);
      }
      // A Tier-0 plain value is written as its decimal: read it as that double.
      // (Going through the core parser stores the reciprocal of a sub-unit
      // number and changed about 7% of them by one ulp.)
      var plain = Number(s);
      if (s !== "" && isFinite(plain) && (plain !== 0 || !/[1-9]/.test(s.replace(/[eE].*$/, "")))) return MetaNum.from(plain);
      return new MetaNum(s);
    }

    // ── 2. Compact Bit-Exact Binary Codec ───────────────────────────────────
    // Sign codes (3 bits): 0=zero, 1=+1, 2=-1, 3=+2, 4=-2, 5=NaN, 6=+Inf, 7=-Inf
    function encodeSignCode(sign, isNan, isInf, isNeg) {
      if (isNan) return 5;
      if (isInf) return isNeg ? 7 : 6;
      if (sign === 0) return 0;
      if (sign === 1) return 1;
      if (sign === -1) return 2;
      if (sign === 2) return 3;
      if (sign === -2) return 4;
      return 1;
    }

    function decodeSignCode(code) {
      if (code === 0) return 0;
      if (code === 1) return 1;
      if (code === 2) return -1;
      if (code === 3) return 2;
      if (code === 4) return -2;
      return NaN;
    }

    function writeVarint(out, n) {
      var v = Math.floor(n);
      while (v >= 0x80) {
        out.push((v & 0x7f) | 0x80);
        v = Math.floor(v / 128);
      }
      out.push(v & 0x7f);
    }

    function readVarint(bytes, state) {
      var result = 0;
      var mul = 1;
      while (state.pos < bytes.length) {
        var b = bytes[state.pos++];
        result += (b & 0x7f) * mul;
        if ((b & 0x80) === 0) return result;
        mul *= 128;
      }
      throw new Error("[MetaNum+ Codec] Truncated varint");
    }

    var f64Buf = new ArrayBuffer(8);
    var f64View = new DataView(f64Buf);
    var f64Bytes = new Uint8Array(f64Buf);

    function writeF64(out, val) {
      f64View.setFloat64(0, val, true);
      for (var i = 0; i < 8; i++) out.push(f64Bytes[i]);
    }

    function readF64(bytes, state) {
      if (state.pos + 8 > bytes.length) throw new Error("[MetaNum+ Codec] Truncated number");
      for (var i = 0; i < 8; i++) f64Bytes[i] = bytes[state.pos++];
      return f64View.getFloat64(0, true);
    }

    function toBinary(x) {
      var m = MetaNum.fromValue_noAlloc(x);
      var isNan = m.isNaN();
      var isInf = m.isInfinite();
      var isNeg = m.isNegative();
      var code = encodeSignCode(m.sign, isNan, isInf, isNeg);

      if (isNan || isInf || m.isZero()) {
        return new Uint8Array([code << 1]);
      }
      var out = [];
      if (m.tier === 0) {
        out.push(code << 1); // bit 0 = 0 (Tier 0)
        writeVarint(out, m.eLayer);
        writeF64(out, m.mag);
        return new Uint8Array(out);
      }
      var c = m.inner;
      var cCode = encodeSignCode(c.sign, false, false, false);
      out.push((cCode << 1) | 1); // bit 0 = 1 (Tier 1)
      writeVarint(out, c.layer);
      writeVarint(out, c.array.length);
      for (var i = 0; i < c.array.length; i++) {
        var row = c.array[i];
        writeVarint(out, row.length);
        for (var j = 0; j < row.length; j++) writeF64(out, row[j]);
      }
      return new Uint8Array(out);
    }

    function fromBinary(bytes) {
      var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      if (u8.length === 0) throw new Error("[MetaNum+ Codec] No data");
      var header = u8[0];
      var tier = header & 1;
      var code = header >>> 1;
      if (code === 0) return MetaNum.ZERO;
      if (code === 5) return MetaNum.NaN;
      if (code === 6) return MetaNum.POSITIVE_INFINITY;
      if (code === 7) return MetaNum.NEGATIVE_INFINITY;
      var sign = decodeSignCode(code);
      var state = { pos: 1 };
      if (tier === 0) {
        var eLayer = readVarint(u8, state);
        var mag = readF64(u8, state);
        return MetaNum.fromComponents(sign, eLayer, mag);
      }
      var layer = readVarint(u8, state);
      var numRows = readVarint(u8, state);
      var arr = new Array(numRows);
      for (var i = 0; i < numRows; i++) {
        var rowLen = readVarint(u8, state);
        var row = new Array(rowLen);
        for (var j = 0; j < rowLen; j++) row[j] = readF64(u8, state);
        arr[i] = row;
      }
      var coreBin = new CoreMetaNum();
      coreBin.array = arr;
      coreBin.sign = sign;
      coreBin.layer = layer;
      return MetaNum.fromCore(coreBin);
    }

    // ── 3. URL-Safe Base64 (No Padding) ─────────────────────────────────────
    var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    var B64_REV = new Int16Array(128).fill(-1);
    for (var bi = 0; bi < B64.length; bi++) B64_REV[B64.charCodeAt(bi)] = bi;

    function toBase64(x) {
      var u8 = toBinary(x);
      var out = "";
      var i = 0;
      for (; i + 2 < u8.length; i += 3) {
        var n = (u8[i] << 16) | (u8[i + 1] << 8) | u8[i + 2];
        out += B64[(n >>> 18) & 63] + B64[(n >>> 12) & 63] + B64[(n >>> 6) & 63] + B64[n & 63];
      }
      if (i < u8.length) {
        var a = u8[i];
        var b = i + 1 < u8.length ? u8[i + 1] : 0;
        var n2 = (a << 16) | (b << 8);
        out += B64[(n2 >>> 18) & 63] + B64[(n2 >>> 12) & 63];
        if (i + 1 < u8.length) out += B64[(n2 >>> 6) & 63];
      }
      return out;
    }

    function fromBase64(str) {
      var s = str.replace(/=+$/, "");
      if (/[^\w-]/.test(s) || s.length % 4 === 1) throw new Error("[MetaNum+ Codec] Not Base64 text");
      var len = s.length;
      var outLen = Math.floor((len * 3) / 4);
      var u8 = new Uint8Array(outLen);
      var p = 0;
      for (var i = 0; i < len; i += 4) {
        var c0 = B64_REV[s.charCodeAt(i)];
        var c1 = B64_REV[s.charCodeAt(i + 1)];
        var c2 = i + 2 < len ? B64_REV[s.charCodeAt(i + 2)] : 0;
        var c3 = i + 3 < len ? B64_REV[s.charCodeAt(i + 3)] : 0;
        var n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
        u8[p++] = (n >>> 16) & 255;
        if (p < outLen) u8[p++] = (n >>> 8) & 255;
        if (p < outLen) u8[p++] = n & 255;
      }
      return fromBinary(u8);
    }

    var codec = {
      toCanonicalString: toCanonicalString,
      fromCanonicalString: fromCanonicalString,
      toBinary: toBinary,
      fromBinary: fromBinary,
      toBase64: toBase64,
      fromBase64: fromBase64
    };

    MetaNum.prototype.toCanonicalString = function () { return toCanonicalString(this); };
    MetaNum.prototype.toBinary = function () { return toBinary(this); };
    MetaNum.prototype.toBase64 = function () { return toBase64(this); };
    MetaNum.toCanonicalString = toCanonicalString;
    MetaNum.fromCanonicalString = fromCanonicalString;
    MetaNum.toBinary = toBinary;
    MetaNum.fromBinary = fromBinary;
    MetaNum.toBase64 = toBase64;
    MetaNum.fromBase64 = fromBase64;

  })();

  /**
   * R-space rank and mega-inverses (formerly metanum-inverse.js).
   *
   * Maps any finite `MetaNum` to a Float64 coordinate `toRank(x)` that grows with x
   * across all regimes (sub-unit -> plain -> E -> EE -> F -> G -> finite arrows ->
   * ordinal rows -> layer >= 1). From G up it is an estimate that can order close
   * neighbours wrongly; compare with cmp(), not with ranks. A single
   * bracketed secant/bisection solver uses it to choose steps for:
   *   - `megaLog(target, base, level)`   : solves base{level}y = target for y
   *   - `megaRoot(target, height, level)`: solves x{level}height = target for x
   *   - `megaLevel(target, base, height)`: solves base{L}height = target for L
   */
  (function () {
    function slogSmooth(eLayer, mag) {
      var k = eLayer;
      var v = mag;
      if (v <= 0) return -Infinity;
      while (v >= 10) {
        v = Math.log10(v);
        k++;
      }
      while (k > 0 && v < 1) {
        v = Math.pow(10, v);
        k--;
      }
      var raw = k + Math.log10(v);
      if (raw <= 1000) return raw;
      return 1000 + Math.log10(raw / 1000) * 100;
    }

    function rankPositiveGte1(m) {
      if (m.tier === 0) {
        if (!isFinite(m.mag)) return Infinity;
        return slogSmooth(m.eLayer, m.mag);
      }
      var c = m.inner;
      if (c.layer > 0) {
        var topL = c.array.length > 1 ? c.array[c.array.length - 1] : c.array[0];
        var tieL = Math.log10(Math.max(1, (topL[0] || 0) + 1)) * 0.01;
        return 100000 + Math.log10(c.layer + 1) * 10000 + c.array.length * 10 + tieL;
      }
      if (c.array.length > 1) {
        var top = c.array[c.array.length - 1];
        var deg = top.length;
        var lead = top[deg - 1] || 0;
        var cnt = top[0] || 0;
        return 20000 + deg * 1000 + Math.log10(lead + 2) * 50 + Math.log10(cnt + 2) * 2 + c.array.length * 0.01;
      }
      // Single row with finite arrows r0.length >= 3
      var r0 = c.array[0];
      var highest = r0.length - 1;
      while (highest > 0 && !r0[highest]) highest--;
      if (highest <= 1) {
        return slogSmooth(r0[1] || 0, r0[0]);
      }
      var main = Math.log10((r0[highest] || 0) + 2) * 5;
      var sub = highest >= 2 ? Math.log10((r0[highest - 1] || 0) + 2) * 0.1 : 0;
      var baseTie = Math.log10(Math.max(1, r0[0]) + 1) * 1e-4;
      return 3000 + highest * 100 + main + sub + baseTie;
    }

    /**
     * Coordinate R(x) in (-Infinity, +Infinity), increasing up to the estimate above.
     */
    function toRank(x) {
      var m = MetaNum.fromValue_noAlloc(x);
      if (m.isNaN()) return NaN;
      if (m.isZero()) return 0;
      if (m.isInfinite()) return m.isNegative() ? -Infinity : Infinity;
      var neg = m.isNegative();
      var am = neg ? m.abs() : m;
      var r;
      if (am.lt(1)) {
        // Sub-unit in (0, 1): map smoothly to (0, 1)
        r = 1 / (1 + rankPositiveGte1(am.rec()));
      } else {
        r = 1 + rankPositiveGte1(am);
      }
      return neg ? -r : r;
    }

    // Generic bracketed secant + bisection solver in R-space for increasing f(u) = target
    function solveIncreasing(evalFn, target, loInit, hiInit, maxIter, tol) {
      var rTarget = toRank(target);
      var lo = loInit;
      var hi = hiInit;

      var fLo = evalFn(lo);
      var cLo = fLo.cmp(target);
      if (cLo === 0) return MetaNum.from(lo);
      if (cLo > 0) return MetaNum.NaN;

      var fHi = evalFn(hi);
      var cHi = fHi.cmp(target);
      var expand = 0;
      while (cHi < 0 && expand < 60) {
        lo = hi;
        fLo = fHi;
        hi = hi * 2 + 1;
        fHi = evalFn(hi);
        cHi = fHi.cmp(target);
        expand++;
      }
      if (cHi === 0) return MetaNum.from(hi);
      if (cHi < 0) return MetaNum.NaN;

      var rLo = toRank(fLo);
      var rHi = toRank(fHi);

      for (var i = 0; i < maxIter; i++) {
        if (hi - lo <= tol * Math.max(1, Math.abs(lo), Math.abs(hi))) break;
        var mid;
        // Secant step in R-space when well-conditioned, otherwise bisection
        if (isFinite(rLo) && isFinite(rHi) && rHi > rLo && (i % 3 !== 2)) {
          var frac = (rTarget - rLo) / (rHi - rLo);
          if (frac > 0.05 && frac < 0.95) {
            mid = lo + frac * (hi - lo);
          } else {
            mid = 0.5 * (lo + hi);
          }
        } else {
          mid = 0.5 * (lo + hi);
        }
        if (mid <= lo || mid >= hi) mid = 0.5 * (lo + hi);
        if (mid === lo || mid === hi) break;

        var fMid = evalFn(mid);
        var cMid = fMid.cmp(target);
        if (cMid === 0) return MetaNum.from(mid);
        if (cMid < 0 || fMid.isNaN()) { // NaN: below the operation's domain
          lo = mid;
          rLo = toRank(fMid);
        } else {
          hi = mid;
          rHi = toRank(fMid);
        }
      }
      return MetaNum.from(0.5 * (lo + hi));
    }

    function makeForwardOp(base, level) {
      if (typeof level === "string") {
        var l = level.trim().toLowerCase();
        if (l === "ω" || l === "w" || l === "aperiote") {
          return function (y) { return base.aperiote(y); };
        }
        if (l === "ω+1" || l === "w+1" || l === "expande") {
          return function (y) { return base.expande(y); };
        }
        if (l === "ε0" || l === "ε₀" || l === "e_0" || l === "epsilonate") {
          return function (y) { return base.epsilonate(y); };
        }
      }
      var levNum = MetaNum.from(level);
      return function (y) { return base.arrow(levNum)(y); };
    }

    /**
     * Solve base{level}y = target for y (continuous real height).
     */
    function megaLog(target, base, level, opts) {
      var t = MetaNum.fromValue_noAlloc(target);
      var b = MetaNum.fromValue_noAlloc(base);
      if (t.isNaN() || b.isNaN()) return MetaNum.NaN;
      if (typeof level === "number") {
        if (level === 0) return t.div(b);
        if (level === 1) return t.logBase(b);
      }
      var op = makeForwardOp(b, level);
      // The named ordinal levels start at height 1 (b{α}1 = b); below it they are undefined.
      var lowest = typeof level === "string" && isNaN(Number(level)) ? 1 : 0;
      var tol = (opts && opts.tol) || 1e-12;
      var maxIter = (opts && opts.maxIter) || 64;
      return solveIncreasing(op, t, lowest, 10, maxIter, tol);
    }

    /**
     * Solve x{level}height = target for x (continuous real base).
     */
    function megaRoot(target, height, level, opts) {
      var t = MetaNum.fromValue_noAlloc(target);
      var h = MetaNum.fromValue_noAlloc(height);
      if (t.isNaN() || h.isNaN()) return MetaNum.NaN;
      if (typeof level === "number") {
        if (level === 0) return t.div(h);
        if (level === 1) return t.root(h);
      }
      var tol = (opts && opts.tol) || 1e-12;
      var maxIter = (opts && opts.maxIter) || 64;
      return solveIncreasing(
        function (x) { return makeForwardOp(MetaNum.from(x), level)(h); },
        t,
        1.000001,
        10,
        maxIter,
        tol
      );
    }

    /**
     * Solve base{L}height = target for the hyperoperation level L >= 1.
     *
     * Fast path: bracket the integer level n such that base{n}height <= target < base{n+1}height,
     * then solve theta0 = megaLog(base{n}height, base, n+1) and thetaF = megaLog(target, base, n+1)
     * to recover f = ln(thetaF / theta0) / ln(height / theta0) in closed form (~1000x faster than
     * calling core fractional arrow inside a 60-step bisection loop).
     */
    function megaLevel(target, base, height, opts) {
      var t = MetaNum.fromValue_noAlloc(target);
      var b = MetaNum.fromValue_noAlloc(base);
      var h = MetaNum.fromValue_noAlloc(height);
      if (t.isNaN() || b.isNaN() || h.isNaN()) return MetaNum.NaN;

      var hNum = h.toNumber();
      if (isFinite(hNum) && hNum > 1 && b.gt(1)) {
        var n = 1;
        var vLow = b.arrow(1)(h);
        var cLow = vLow.cmp(t);
        if (cLow === 0) return MetaNum.ONE;
        if (cLow < 0) {
          var vHigh = b.arrow(2)(h);
          var cHigh = vHigh.cmp(t);
          while (cHigh < 0 && n < 20) {
            n++;
            vLow = vHigh;
            vHigh = b.arrow(n + 1)(h);
            cHigh = vHigh.cmp(t);
          }
          if (cHigh === 0) return MetaNum.from(n + 1);
          if (cHigh > 0) {
            var t0 = megaLog(vLow, b, n + 1, opts).toNumber();
            var tf = megaLog(t, b, n + 1, opts).toNumber();
            if (isFinite(t0) && isFinite(tf) && t0 > 0 && tf > 0 && hNum > t0) {
              var frac = Math.log(tf / t0) / Math.log(hNum / t0);
              if (isFinite(frac) && frac >= -1e-6 && frac <= 1 + 1e-6) {
                return MetaNum.from(n + Math.max(0, Math.min(1, frac)));
              }
            }
          }
        }
      }

      var tol = (opts && opts.tol) || 1e-10;
      var maxIter = (opts && opts.maxIter) || 60;
      return solveIncreasing(
        function (L) { return b.arrow(L)(h); },
        t,
        1,
        10,
        maxIter,
        tol
      );
    }

    var api = {
      toRank: toRank,
      megaLog: megaLog,
      megaRoot: megaRoot,
      megaLevel: megaLevel
    };

    MetaNum.toRank = toRank;
    MetaNum.megaLog = megaLog;
    MetaNum.megaRoot = megaRoot;
    MetaNum.megaLevel = megaLevel;
    MetaNum.prototype.toRank = function () { return toRank(this); };

  })();

  // Methods added by assignment are enumerable, so `for (k in x)` on a number would visit all of them. Games walk
  // their save that way (Incremental Mass Rewritten looks for NaN every tick, and spent half its time here).
  function hideMethods(proto) {
    Object.keys(proto).forEach(function (key) { Object.defineProperty(proto, key, { enumerable: false }); });
  }

  MetaNum.PLUS_VERSION = "0.2.0";

  // Callable without `new`, like core MetaNum: MetaNum(10) and new MetaNum(10) are the same.
  // A class constructor throws when called, so the export is a plain function that builds
  // the class. It shares the class's prototype (instanceof, x.constructor) and statics.
  // Code in this file keeps using the class directly, so internal construction pays nothing.
  // Statics that other modules attach later (MetaNum.format, ...) land on the export only.
  // Do not put the export on the class's prototype chain to make them visible here;
  // it holds ~600 statics (a dictionary-mode object), and every instanceof MetaNum in this
  // file then leaves V8's fast path (measured: plain add and mul twice as slow).
  var MetaNumClass = MetaNum;
  hideMethods(MetaNumClass.prototype);
  var MetaNumExport = function MetaNum(input, input2, input3, input4, input5) {
    return new MetaNumClass(input, input2, input3, input4, input5);
  };
  MetaNumExport.prototype = MetaNumClass.prototype;
  Object.defineProperty(MetaNumClass.prototype, "constructor", {
    value: MetaNumExport, writable: true, configurable: true
  });
  Object.getOwnPropertyNames(MetaNumClass).forEach(function (key) {
    if (key === "length" || key === "name" || key === "prototype") return;
    Object.defineProperty(MetaNumExport, key, Object.getOwnPropertyDescriptor(MetaNumClass, key));
  });
  MetaNumExport["default"] = MetaNumExport.MetaNum = MetaNumExport;
  MetaNumExport.TierNum = MetaNumExport; // backwards-compat alias

  if (typeof module !== "undefined" && module.exports) {
    module.exports = MetaNumExport;
  } else {
    globalScope.MetaNum = MetaNumExport;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
