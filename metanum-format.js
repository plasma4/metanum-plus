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

  // Letter-notation engine (format-metanum.js). Node and bundles get it through
  // require; with plain <script> tags its `format` / `FORMAT_OPTIONS` are globals.
  var Letter = null;
  if (typeof module !== "undefined" && module.exports) {
    try { Letter = require("./format-metanum.js"); } catch (e) { Letter = null; }
  }
  function letterEngine() {
    if (Letter) return Letter;
    /* global format, FORMAT_OPTIONS, roundDecimals */
    if (typeof format === "function" && typeof FORMAT_OPTIONS !== "undefined") {
      Letter = { format: format, FORMAT_OPTIONS: FORMAT_OPTIONS, roundDecimals: roundDecimals };
    }
    return Letter;
  }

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

  function createFormatter(userConfig) {
    var cfg = userConfig || {};
    var precision = cfg.precision !== undefined ? cfg.precision : 3;
    var smallCutoff = precision >= 1 ? Math.pow(10, -precision) : 1e-3;
    var suffixes = Array.isArray(cfg.suffixes) ? cfg.suffixes.slice() : DEFAULT_SUFFIXES.slice();
    var suffixCutoff = cfg.suffixCutoff !== undefined ? cfg.suffixCutoff : 1000;
    var sciCutoffExp = cfg.sciCutoffExp !== undefined ? cfg.sciCutoffExp : suffixes.length * 3;
    var eChainCutoff = cfg.eChainCutoff !== undefined ? cfg.eChainCutoff : 4; // E, EE, EEE -> F4
    var psiVariant = cfg.psiVariant || "prefixed"; // 'prefixed' | 'lazy' | 'rle'
    var notation = cfg.notation || "auto";         // 'auto' | 'suffix' | 'scientific' | 'psi' | 'hypere' | 'beaf' | 'arrow' | 'letter' | 'full'
    var fullPrecision = cfg.fullPrecision === true || notation === "full";
    var rounding = choice(cfg, "rounding", ["floor", "round", "ceil"], "round");
    var significantDigits = cfg.significantDigits > 0 ? cfg.significantDigits : 0;
    var layers = choice(cfg, "layers", ["symbols", "epsilon"], "symbols");
    var gradual = cfg.gradualDecimals !== false;
    // The direction for the number being written: format() turns it around after a minus sign and in reciprocals.
    var direction = rounding;
    function turned(write) {
      var before = direction;
      direction = before === "floor" ? "ceil" : before === "ceil" ? "floor" : before;
      try { return write(); } finally { direction = before; }
    }

    // num >= 0 as text. A number from the fraction of an exponent `from` carries that one's error.
    function trimFixed(num, prec, from) {
      if (direction === "round" && !significantDigits) return num.toFixed(prec);
      var eng = letterEngine();
      return eng ? eng.roundDecimals(num, prec, direction, significantDigits, from ? Math.min(3e-6, 3e-11 + 1e-12 * from) : 3e-14) : num.toFixed(prec);
    }
    // mantissa and exponent as text, with the carry that rounding can cause:
    // 9.9996 and 5 at 3 digits are "1.000" and 6, not "10.000" and 5.
    function roundMantissa(mant, exp, prec) {
      var text = trimFixed(mant, mantissaPlaces(prec, exp), Math.abs(exp));
      return (mant >= 9.4 || direction === "ceil") && Number(text) >= 10 ? { mant: trimFixed(1, mantissaPlaces(prec, exp + 1)), exp: exp + 1 } : { mant: text, exp: exp };
    }
    // One decimal fewer per digit of the exponent past the fourth: 1.568e9999, 1.57e10000, 1.6e100000, 2e1000000.
    function mantissaPlaces(prec, exp) {
      if (!gradual) return prec;
      exp = Math.abs(exp);
      for (var bound = 1e4; prec > 0 && exp >= bound; bound *= 10) prec--;
      return prec;
    }

    // Options for the letter engine: `precision` sets its digit counts, and
    // `cfg.letter` overrides any FORMAT_OPTIONS key (useCommas, sciThreshold, …).
    // They are applied around each call and restored, so formatters with
    // different settings do not disturb each other or the global defaults.
    var letterOpts = { epsilonDecimalPlaces: precision, layerStyle: layers, significantDigits: significantDigits };
    if (cfg.precision !== undefined) {
      letterOpts.decimalPlaces = precision;
      letterOpts.sciDecimalPlaces = precision;
      letterOpts.singleLetterDigits = precision;
      letterOpts.multiLetterDigits = precision;
    }
    if (!gradual) letterOpts.sciDecimalThreshold = 0;
    if (cfg.letter && typeof cfg.letter === "object") {
      for (var lk in cfg.letter) if (Object.prototype.hasOwnProperty.call(cfg.letter, lk)) letterOpts[lk] = cfg.letter[lk];
    }
    function letterFormat(core) {
      var eng = letterEngine();
      if (!eng) return core.toString();
      var opts = eng.FORMAT_OPTIONS, saved = {}, k;
      letterOpts.rounding = direction;
      for (k in letterOpts) { saved[k] = opts[k]; opts[k] = letterOpts[k]; }
      try {
        return eng.format(core, precision);
      } finally {
        for (k in saved) opts[k] = saved[k];
      }
    }

    // Precompute suffix lookup map for paired parse()
    var suffixMap = Object.create(null);
    for (var si = 1; si < suffixes.length; si++) {
      if (suffixes[si]) suffixMap[suffixes[si].toLowerCase()] = si * 3;
    }

    function formatPlain(val) {
      if (val === 0) return notation === "beaf" ? "{0}" : "0";
      // Too small for `precision` decimals: this printed 0.000 down to 1e-308, while
      // smaller values (held by their exponent) printed correctly.
      if (val < smallCutoff) return formatELevel(Math.log10(val));
      if (notation === "beaf") return "{" + (Number.isInteger(val) ? String(val) : trimFixed(val, precision)) + "}";
      if (val < suffixCutoff) {
        if (Number.isInteger(val)) return String(val);
        var fixed = trimFixed(val, precision);
        if (val < suffixCutoff - 1 && direction !== "ceil" || Number(fixed) < suffixCutoff) return fixed;
        val = suffixCutoff; // 999.9999 rounds up to the first suffix
      }
      var exp = Math.floor(Math.log10(val));
      var suffixed = formatSuffix(exp, val);
      if (suffixed !== null) return suffixed;
      if (notation === "hypere") return "E" + trimFixed(Math.log10(val), precision);
      var r = roundMantissa(val / Math.pow(10, exp), exp, precision);
      return r.mant + "e" + r.exp;
    }

    // "1.235M" for the plain value val with exponent exp, or for 10^exp when val is null;
    // null where no suffix applies. A mantissa that rounds to 1000 takes the next suffix.
    function formatSuffix(exp, val) {
      if ((notation !== "auto" && notation !== "suffix") || !(exp < sciCutoffExp)) return null;
      var idx = Math.floor(exp / 3);
      if (idx < 1 || idx >= suffixes.length) return null;
      var scaled = val === null ? Math.pow(10, exp - idx * 3) : val / Math.pow(10, idx * 3);
      var text = trimFixed(scaled, precision, val === null ? exp : 0);
      if (scaled < 999 && direction !== "ceil" || Number(text) < 1000) return text + suffixes[idx];
      if (idx + 1 < suffixes.length && (idx + 1) * 3 < sciCutoffExp) return trimFixed(1, precision) + suffixes[idx + 1];
      return trimFixed(1, precision) + "e" + (idx + 1) * 3;
    }

    function formatELevel(eVal) {
      if (notation === "beaf") {
        if (eVal < 0) return "{10, " + turned(function () { return trimFixed(-eVal, precision); }) + "}⁻¹";
        return "{10, " + trimFixed(eVal, precision) + "}";
      }
      if (eVal < 0) {
        // Sub-unit 10^(-|eVal|)
        var pe = -eVal;
        if (pe < 1e9) {
          var fl = Math.floor(pe);
          var frac = fl - pe; // in (-1, 0]
          var mant = Math.pow(10, frac + 1);
          var expOut = fl + 1;
          var rs = roundMantissa(mant, -expOut, precision);
          return rs.mant + "e" + rs.exp;
        }
        return "1 / " + turned(function () { return formatELevel(pe); });
      }
      var suffixed = formatSuffix(eVal, null);
      if (suffixed !== null) return suffixed;
      if (notation === "hypere") return "E" + trimFixed(eVal, precision);
      if (notation === "arrow") return "10{1}" + trimFixed(eVal, precision);
      if (eVal < 1e9) {
        var eFloor = Math.floor(eVal);
        var r = roundMantissa(Math.pow(10, eVal - eFloor), eFloor, precision);
        return r.mant + "e" + r.exp;
      }
      return "e" + formatPlain(eVal);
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
        if (eLayer <= 3) return "E" + trimFixed(mag, precision) + "#" + eLayer;
        return "E1#" + trimFixed(towerH, precision);
      }
      if (notation === "beaf") {
        return "{10, " + trimFixed(towerH, precision) + ", 2}";
      }
      if (notation === "arrow") {
        return "10{2}" + trimFixed(towerH, precision);
      }
      // From 10^9 on an exponent is written by its own exponent, as after one "e"
      while (mag >= 1e9) { mag = Math.log10(mag); eLayer++; }
      if (eLayer < eChainCutoff) {
        // e.g. eLayer=2 -> "ee500", eLayer=3 -> "eee500"
        var prefix = psiVariant === "rle" ? formatRepeat("e", eLayer) : "e".repeat(eLayer);
        return prefix + trimFixed(mag, precision);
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
        return "F" + trimFixed(height, precision);
      }
      if (psiVariant === "rle") {
        return formatRepeat("e", eLayer) + trimFixed(mag, precision);
      }
      if (height >= 1e9) return "F" + formatPlain(height);
      // 'prefixed': mantissa * F(intHeight) where mantissa = 10^frac
      var hInt = Math.floor(height);
      var hFrac = height - hInt;
      var rf = roundMantissa(Math.pow(10, hFrac), hInt, precision);
      return rf.mant + "F" + rf.exp;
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
    function heightText(h) {
      return Number.isInteger(h) ? String(h) : trimFixed(h, precision);
    }

    // `core` is positive (sign 1) and beyond the Tier-0 range.
    function formatTier1(core) {
      if (notation === "arrow" || notation === "beaf" || notation === "hypere") {
        var ft = finiteTop(core);
        if (ft) {
          var ht = heightText(ft.height);
          if (notation === "arrow") return "10{" + ft.level + "}" + ht;
          if (notation === "beaf") return "{10, " + ht + ", " + ft.level + "}";
          // Hyper-E: 10{L}h = E1#1#…#h with L-1 hyperions (10^^^h = E1#1#h).
          // Past 8 levels the run of ones is longer than the arrow form.
          if (ft.level <= 8) return "E1" + "#1".repeat(ft.level - 2) + "#" + ht;
          return "10{" + ft.level + "}" + ht;
        }
        // Ordinal levels and layers have no spelling here: use letter notation
        // rather than a made-up array.
        return letterFormat(core);
      }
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
        return tokens.join("") + trimFixed(r0[0], precision);
      }
      var text = letterFormat(core);
      if (psiVariant === "lazy" && notation !== "letter") {
        // "3.162G7" -> "G7.500": fold the mantissa into the argument
        var bm = /^(\d+(?:\.\d+)?)([E-Z])(\d+)$/.exec(text.replace(/,/g, ""));
        if (bm && Number(bm[1]) >= 1 && Number(bm[1]) < 10) {
          return bm[2] + trimFixed(Number(bm[3]) + Math.log10(Number(bm[1])), precision);
        }
      }
      return text;
    }

    function format(x) {
      var m = MetaNum.fromValue_noAlloc(x);
      if (fullPrecision) return Codec.toCanonicalString(m);
      if (m.isNaN()) return "NaN";
      if (notation === "letter") return letterFormat(m.toCore());
      if (m.isZero()) return "0";
      if (m.isInfinite()) return m.isNegative() ? "-Infinity" : "Infinity";

      if (m.isNegative() && rounding === "round") return "-" + formatPositive(m.neg());
      if (m.isNegative()) return turned(function () { return "-" + formatPositive(m.neg()); });
      return formatPositive(m);
    }
    function formatPositive(m) {
      if (m.tier === 0) {
        if (m.eLayer === 0) return formatPlain(m.mag);
        if (m.eLayer === 1) return formatELevel(m.mag);
        return formatTowerTier0(m.eLayer, m.mag);
      }
      var c = m.inner;
      if (c.sign !== 2) return formatTier1(c);
      var whole = c.clone();
      whole.sign = 1;
      return "1 / (" + turned(function () { return formatTier1(whole); }) + ")";
    }

    // The core parser returns 0 for text it cannot read. 0 is only an answer for a zero.
    function orNaN(value, text) {
      if (!value.isZero() || /^[-+]?(?:0[\d,]*(?:\.0*)?|\.0+)(?:e[-+]?\d+)?$/i.test(text) && !/^[^e]*[1-9]/i.test(text)) return value;
      if (/^[[{]/.test(text)) {
        try { JSON.parse(text); return value; } catch (e) { return MetaNum.NaN; }
      }
      return MetaNum.NaN;
    }

    // ── Disambiguated Parser ──────────────────────────────────────────────
    function parse(str, parseOpts) {
      if (typeof str !== "string") return MetaNum.from(str);
      var s = str.trim();
      var mode = (parseOpts && parseOpts.mode) || "auto";

      if (s === "NaN") return MetaNum.NaN;
      if (s === "Infinity") return MetaNum.POSITIVE_INFINITY;
      if (s === "-Infinity") return MetaNum.NEGATIVE_INFINITY;
      if (s === "0") return MetaNum.ZERO;

      // 1. Lossless canonical strings
      if (mode === "canonical" || s.indexOf("M0:") === 0 || s.indexOf("M1:") === 0) {
        return Codec.fromCanonicalString(s);
      }

      // 1b. Reciprocal spellings, in any notation: "1 / (X)" and "1 / 1e500.000"
      // as this formatter writes them, and "1/X", "X⁻¹", "X^-1" as typed.
      if (Parse) {
        var recP = Parse.splitReciprocal(s);
        if (recP.reciprocal && recP.body) {
          var recInner = parse(recP.body, parseOpts).rec();
          return recP.negative ? recInner.neg() : recInner;
        }
      } else {
        var recM = /^(-?)1 \/ \(?(.*?)\)?$/.exec(s);
        if (recM && recM[2]) {
          var recOld = parse(recM[2], parseOpts).rec();
          return recM[1] ? recOld.neg() : recOld;
        }
      }

      // 1c. Suffix form in auto mode ("1.235M", "2.50Qa"): digits then letters,
      // nothing after. Letter notation always ends in a digit, so the two do
      // not collide; the core parser reads these as 0.
      if (mode === "auto") {
        var autoSuffix = /^(-?\d+(?:\.\d+)?)([A-Za-z]+)$/.exec(s);
        if (autoSuffix && suffixMap[autoSuffix[2].toLowerCase()] !== undefined) {
          return MetaNum.fromMantissaExponent(Number(autoSuffix[1]), suffixMap[autoSuffix[2].toLowerCase()]);
        }
        // "e1.000B" is 10^(1.000B), "F1.000B" is 10^^(1.000B)
        var countSuffix = /^(-?)(e+|F)(\d+(?:\.\d+)?)([A-Za-z]+)$/.exec(s);
        if (countSuffix && suffixMap[countSuffix[4].toLowerCase()] !== undefined) {
          var inside = MetaNum.fromMantissaExponent(Number(countSuffix[3]), suffixMap[countSuffix[4].toLowerCase()]);
          if (countSuffix[2] === "F") inside = MetaNum.TEN.tetrate(inside);
          else for (var es = countSuffix[2].length; es > 0; es--) inside = MetaNum.TEN.pow(inside);
          return countSuffix[1] ? inside.neg() : inside;
        }
      }

      // 2. Custom suffix mode (e.g. "1.500Qa", "25.4M")
      if (mode === "suffix") {
        var sm = /^(-?\d+(?:\.\d+)?)([A-Za-z]+)$/.exec(s);
        if (sm) {
          var exp3 = suffixMap[sm[2].toLowerCase()];
          if (exp3 !== undefined) {
            return MetaNum.fromMantissaExponent(Number(sm[1]), exp3);
          }
        }
        return orNaN(new MetaNum(s), s);
      }

      // 3. Hyper-E mode (e.g. "E100#2", "E1#7.123", "E1#1#5", "E1#(E100)").
      // The core reads every form: E a#b is E applied b times to a, a run of
      // ones selects the arrow level, and a real last argument is a height.
      if (mode === "hypere" || (mode === "auto" && /^-?E+[\d.]+#/.test(s))) {
        return MetaNum.fromHyperE(s);
      }

      // 4. BEAF mode (e.g. "{10, 500}", "{10, 5, 3}", "{10, 4, 1, 2}", "{10, 500}⁻¹")
      if (mode === "beaf" || (mode === "auto" && /^-?\{[\d.,\s{}]+\}(?:⁻¹)?$/.test(s))) {
        var bNeg = s[0] === "-";
        var bBody = bNeg ? s.slice(1) : s;
        var bRec = bBody.slice(-2) === "⁻¹";
        if (bRec) bBody = bBody.slice(0, -2);
        // nested arrays ("{10,{10,100},2}") are read by the core
        if (bBody.indexOf("{", 1) !== -1) return MetaNum.fromBeaf(s);
        var inner = bBody.slice(1, -1).split(",").map(function (p) { return Number(p.trim()); });
        var bOut;
        if (inner.length === 1) {
          bOut = MetaNum.from(inner[0]);
        } else if (inner.length === 2) {
          bOut = MetaNum.from(inner[0]).pow(inner[1]);
        } else if (inner.length === 3) {
          bOut = MetaNum.from(inner[0]).arrow(inner[2])(inner[1]);
        } else if (inner.length === 4 && inner[2] === 1 && inner[3] === 2) {
          // {a, b, 1, 2} = a{ω+1}b (expande)
          bOut = MetaNum.from(inner[0]).expande(inner[1]);
        } else {
          bOut = MetaNum.fromBeaf(s);
        }
        if (bRec) bOut = bOut.rec();
        return bNeg ? bOut.neg() : bOut;
      }

      // 5. Extended arrow mode (e.g. "10{3}5")
      if (mode === "arrow" || (mode === "auto" && /^\d+(?:\.\d+)?\{\d+\}\d+(?:\.\d+)?$/.test(s))) {
        var am = /^(\d+(?:\.\d+)?)\{(\d+)\}(\d+(?:\.\d+)?)$/.exec(s);
        if (am) return MetaNum.from(Number(am[1])).arrow(Number(am[2]))(Number(am[3]));
      }

      // 6. RLE PsiCubed (e.g. "G{4}FFe{5}3" or "GGGFFee3")
      if (mode === "psi" || (mode === "auto" && /[EFGHIJKLMNOPQRSTUVWXYZe]\{\d+\}/.test(s))) {
        var neg = s[0] === "-";
        var body = neg ? s.slice(1) : s;
        // Expand X{n} tokens to array slots
        var rleRe = /([EFGHIJKLMNOPQRSTUVWXYZe])(?:\{(\d+)\})?/g;
        var lastIdx = 0;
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
          while (slots.length <= lvl) slots.push(0);
          slots[lvl] += cnt;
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

    return {
      format: format,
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

  // x.format() keeps the base MetaNum call — x.format(precision, small) prints
  // letter notation — and also takes an options object or a formatter:
  //   x.format({ notation: "suffix", precision: 2 })
  var legacyFormat = MetaNum.prototype.format;
  MetaNum.prototype.format = function (arg, small) {
    if (arg !== null && typeof arg === "object") return formatterFor(arg).format(this);
    return legacyFormat.call(this, arg, small);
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
