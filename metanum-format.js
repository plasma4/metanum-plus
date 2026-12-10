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

  var Codec =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-codec.js")
      : globalScope.MetaNumCodec;

  // Letter-notation engine (format-metanum.js). Node and bundles get it through
  // require; with plain <script> tags its `format` / `FORMAT_OPTIONS` are globals.
  var Letter = null;
  if (typeof module !== "undefined" && module.exports) {
    try { Letter = require("./format-metanum.js"); } catch (e) { Letter = null; }
  }
  function letterEngine() {
    if (Letter) return Letter;
    /* global format, FORMAT_OPTIONS */
    if (typeof format === "function" && typeof FORMAT_OPTIONS !== "undefined") {
      Letter = { format: format, FORMAT_OPTIONS: FORMAT_OPTIONS };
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

  function trimFixed(num, prec) {
    return num.toFixed(prec);
  }

  function createFormatter(userConfig) {
    var cfg = userConfig || {};
    var precision = cfg.precision !== undefined ? cfg.precision : 3;
    var suffixes = Array.isArray(cfg.suffixes) ? cfg.suffixes.slice() : DEFAULT_SUFFIXES.slice();
    var suffixCutoff = cfg.suffixCutoff !== undefined ? cfg.suffixCutoff : 1000;
    var sciCutoffExp = cfg.sciCutoffExp !== undefined ? cfg.sciCutoffExp : suffixes.length * 3;
    var eChainCutoff = cfg.eChainCutoff !== undefined ? cfg.eChainCutoff : 4; // E, EE, EEE -> F4
    var psiVariant = cfg.psiVariant || "prefixed"; // 'prefixed' | 'lazy' | 'rle'
    var notation = cfg.notation || "auto";         // 'auto' | 'suffix' | 'scientific' | 'psi' | 'hypere' | 'beaf' | 'arrow' | 'letter' | 'full'
    var fullPrecision = cfg.fullPrecision === true || notation === "full";

    // Options for the letter engine: `precision` sets its digit counts, and
    // `cfg.letter` overrides any FORMAT_OPTIONS key (useCommas, sciThreshold, …).
    // They are applied around each call and restored, so formatters with
    // different settings do not disturb each other or the global defaults.
    var letterOpts = {};
    if (cfg.precision !== undefined) {
      letterOpts.decimalPlaces = precision;
      letterOpts.sciSignificantDigits = precision;
      letterOpts.singleLetterDigits = precision;
      letterOpts.multiLetterDigits = precision;
    }
    if (cfg.letter && typeof cfg.letter === "object") {
      for (var lk in cfg.letter) if (Object.prototype.hasOwnProperty.call(cfg.letter, lk)) letterOpts[lk] = cfg.letter[lk];
    }
    function letterFormat(core) {
      var eng = letterEngine();
      if (!eng) return core.toString();
      var opts = eng.FORMAT_OPTIONS, saved = {}, k;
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
      if (notation === "beaf") return "{" + (Number.isInteger(val) ? String(val) : trimFixed(val, precision)) + "}";
      if (val < suffixCutoff) {
        if (Number.isInteger(val)) return String(val);
        return trimFixed(val, precision);
      }
      var exp = Math.floor(Math.log10(val));
      if ((notation === "auto" || notation === "suffix") && exp < sciCutoffExp) {
        var idx = Math.floor(exp / 3);
        if (idx >= 1 && idx < suffixes.length) {
          var scaled = val / Math.pow(10, idx * 3);
          return trimFixed(scaled, precision) + suffixes[idx];
        }
      }
      var mant = val / Math.pow(10, exp);
      if (notation === "hypere") return "E" + trimFixed(Math.log10(val), precision);
      if (notation === "beaf") return "{" + (Number.isInteger(val) ? String(val) : trimFixed(val, precision)) + "}";
      return trimFixed(mant, precision) + "e" + exp;
    }

    function formatELevel(eVal) {
      if (notation === "beaf") {
        if (eVal < 0) return "{10, " + trimFixed(-eVal, precision) + "}⁻¹";
        return "{10, " + trimFixed(eVal, precision) + "}";
      }
      if (eVal < 0) {
        // Sub-unit 10^(-|eVal|)
        var pe = -eVal;
        if (pe < 1e6) {
          var fl = Math.floor(pe);
          var frac = fl - pe; // in (-1, 0]
          var mant = Math.pow(10, frac + 1);
          var expOut = fl + 1;
          if (mant >= 10) { mant /= 10; expOut--; }
          return trimFixed(mant, precision) + "e-" + expOut;
        }
        return "1 / 1e" + trimFixed(pe, precision);
      }
      if ((notation === "auto" || notation === "suffix") && eVal < sciCutoffExp) {
        var idx = Math.floor(eVal / 3);
        if (idx >= 1 && idx < suffixes.length) {
          var scaled = Math.pow(10, eVal - idx * 3);
          return trimFixed(scaled, precision) + suffixes[idx];
        }
      }
      if (notation === "hypere") return "E" + trimFixed(eVal, precision);
      if (notation === "beaf") {
        if (eVal < 0) return "{10, " + trimFixed(-eVal, precision) + "}⁻¹";
        return "{10, " + trimFixed(eVal, precision) + "}";
      }
      if (notation === "arrow") return "10{1}" + trimFixed(eVal, precision);
      if (eVal < 1e9) {
        var eFloor = Math.floor(eVal);
        var m = Math.pow(10, eVal - eFloor);
        if (m >= 9.999999999) { m = 1; eFloor++; }
        return trimFixed(m, precision) + "e" + eFloor;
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
        if (eLayer <= 3) return "E" + trimFixed(mag, precision) + "#" + eLayer;
        return "E10#" + trimFixed(towerH, precision);
      }
      if (notation === "beaf") {
        return "{10, " + trimFixed(towerH, precision) + ", 2}";
      }
      if (notation === "arrow") {
        return "10{2}" + trimFixed(towerH, precision);
      }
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
      // 'prefixed': mantissa * F(intHeight) where mantissa = 10^frac
      var hInt = Math.floor(height);
      var hFrac = height - hInt;
      var lead = Math.pow(10, hFrac);
      return trimFixed(lead, precision) + "F" + hInt;
    }

    // Top of a finite-arrow value above tetration: { level, height } with the
    // value roughly 10{level}height. Row 0 holds the counts for levels 1..19
    // by index; further rows are [count, index] pairs. Returns null for
    // ordinal rows and layers, which arrow / BEAF / Hyper-E cannot spell.
    function finiteTop(core) {
      if (core.layer > 0) return null;
      var top, idx;
      if (core.array.length > 1) {
        top = core.array[core.array.length - 1];
        for (var ri = 1; ri < core.array.length; ri++) if (core.array[ri].length !== 2) return null;
        idx = top[1];
        return { level: idx + 1, height: top[0] + 2 };
      }
      var r0 = core.array[0];
      idx = r0.length - 1;
      while (idx > 0 && !r0[idx]) idx--;
      if (idx < 1) return null;
      return { level: idx + 1, height: r0[idx] + 2 };
    }

    // `core` is positive (sign 1) and beyond the Tier-0 range.
    function formatTier1(core) {
      if (notation === "arrow" || notation === "beaf" || notation === "hypere") {
        var ft = finiteTop(core);
        if (ft) {
          if (notation === "arrow") return "10{" + ft.level + "}" + ft.height;
          if (notation === "beaf") return "{10, " + ft.height + ", " + ft.level + "}";
          // Extended Hyper-E: E10##h = 10{3}h, E10###h = 10{4}h, …
          if (ft.level <= 8) return "E10" + "#".repeat(ft.level - 1) + ft.height;
          return "10{" + ft.level + "}" + ft.height;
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

      var negPrefix = m.isNegative() ? "-" : "";
      if (m.tier === 0) {
        if (m.eLayer === 0) return negPrefix + formatPlain(m.mag);
        if (m.eLayer === 1) return negPrefix + formatELevel(m.mag);
        return negPrefix + formatTowerTier0(m.eLayer, m.mag);
      }
      var c = m.inner;
      if (c.sign === 2 || c.sign === -2) {
        var posClone = c.clone();
        posClone.sign = 1;
        return (c.sign === -2 ? "-1 / (" : "1 / (") + formatTier1(posClone) + ")";
      }
      if (c.sign === -1) {
        var absClone = c.clone();
        absClone.sign = 1;
        return "-" + formatTier1(absClone);
      }
      return formatTier1(c);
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

      // 1b. Reciprocal spellings this formatter writes: "1 / (X)", "-1 / (X)", "1 / 1e500.000"
      var recM = /^(-?)1 \/ \(?(.*?)\)?$/.exec(s);
      if (recM && recM[2]) {
        var recInner = parse(recM[2], parseOpts).rec();
        return recM[1] ? recInner.neg() : recInner;
      }

      // 1c. Suffix form in auto mode ("1.235M", "2.50Qa"): digits then letters,
      // nothing after. Letter notation always ends in a digit, so the two do
      // not collide; the core parser reads these as 0.
      if (mode === "auto") {
        var autoSuffix = /^(-?\d+(?:\.\d+)?)([A-Za-z]+)$/.exec(s);
        if (autoSuffix && suffixMap[autoSuffix[2].toLowerCase()] !== undefined) {
          return MetaNum.fromMantissaExponent(Number(autoSuffix[1]), suffixMap[autoSuffix[2].toLowerCase()]);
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
        return new MetaNum(s);
      }

      // 3. Hyper-E mode (e.g. "E100#2", "E10##5", "E10###4", "E10#10#10")
      if (mode === "hypere" || (mode === "auto" && /^E[\d.]+#+/.test(s))) {
        var hm = /^E(\d+(?:\.\d+)?)(#+)(\d+(?:\.\d+)?)$/.exec(s);
        if (hm) {
          var hBase = Number(hm[1]);
          var hHashes = hm[2].length;
          var hVal = Number(hm[3]);
          if (hHashes === 1) {
            if (hBase === 10) return MetaNum.TEN.tetrate(hVal);
            return MetaNum.fromComponents(1, Math.round(hVal), hBase);
          }
          // E10##h = 10{3}h, E10###h = 10{4}h, ...
          return MetaNum.from(hBase).arrow(hHashes + 1)(hVal);
        }
        return MetaNum.fromHyperE(s);
      }

      // 4. BEAF mode (e.g. "{10, 500}", "{10, 5, 3}", "{10, 4, 1, 2}", "{10, 500}⁻¹")
      if (mode === "beaf" || (mode === "auto" && /^-?\{[\d.,\s]+\}(?:⁻¹)?$/.test(s))) {
        var bNeg = s[0] === "-";
        var bBody = bNeg ? s.slice(1) : s;
        var bRec = bBody.slice(-2) === "⁻¹";
        if (bRec) bBody = bBody.slice(0, -2);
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
        if (lm && (lm[2] !== undefined || lm[4].indexOf(".") !== -1) && lm[3] !== "E") {
          var lvlL = ARROW_LETTERS.indexOf(lm[3]) + 1;
          var argL = Number(lm[4]) + (lm[2] !== undefined ? Math.log10(Number(lm[2])) : 0);
          var outL = lvlL === 2 ? MetaNum.TEN.tetrate(argL) : MetaNum.TEN.arrow(lvlL)(argL);
          return lm[1] === "-" ? outL.neg() : outL;
        }
      }

      // Fallback to core MetaNum parser
      return new MetaNum(s);
    }

    return {
      format: format,
      parse: parse,
      config: cfg
    };
  }

  var api = {
    createFormatter: createFormatter,
    format: MetaNum.format,
    parseNotation: MetaNum.parseNotation,
    DEFAULT_SUFFIXES: DEFAULT_SUFFIXES
  };

  MetaNum.createFormatter = createFormatter;

  // Formatters by config object, so x.format(sameOptions) does not recompile.
  var formatterCache = typeof WeakMap === "function" ? new WeakMap() : null;
  var defaultFormatter = null;
  function formatterFor(config) {
    if (config === undefined || config === null) {
      return defaultFormatter || (defaultFormatter = createFormatter());
    }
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

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumFormat = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
