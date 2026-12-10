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
    var notation = cfg.notation || "auto";         // 'auto' | 'suffix' | 'scientific' | 'psi' | 'hypere' | 'beaf' | 'arrow' | 'full'
    var fullPrecision = cfg.fullPrecision === true || notation === "full";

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

    function formatTier1(core) {
      if (core.layer > 0) {
        if (notation === "arrow") {
          return "10{ε0:" + core.layer + "}" + trimFixed(core.array[0][0], precision);
        }
        return core.toString();
      }
      if (core.array.length > 1) {
        var top = core.array[core.array.length - 1];
        var deg = top.length - 2;
        if (notation === "arrow") {
          var ordLabel = deg <= 1 ? "ω" : "ω^" + deg;
          return "10{" + ordLabel + "}" + (top[0] || 1);
        }
        if (notation === "beaf") {
          return deg <= 1 ? "{10, " + ((top[0] || 1) + 1) + ", 1, 2}" : "{10, " + ((top[0] || 1) + 1) + ", " + deg + ", 2}";
        }
        return core.toString();
      }
      // Single row with finite arrows r0.length >= 3
      var r0 = core.array[0];
      var highest = r0.length - 1;
      while (highest > 0 && !r0[highest]) highest--;

      if (notation === "arrow") {
        return "10{" + (highest + 1) + "}" + (r0[highest] + 2);
      }
      if (notation === "beaf") {
        return "{10, " + (r0[highest] + 2) + ", " + (highest + 1) + "}";
      }
      if (notation === "hypere") {
        // Extended Hyper-E: E10##h for 10^^^h (highest=2), E10###h for 10^^^^h (highest=3), etc.
        if (highest <= 6) {
          return "E10" + "#".repeat(highest) + (r0[highest] + 2);
        }
        var hParts = [trimFixed(r0[0], precision)];
        for (var hi = 1; hi <= highest; hi++) hParts.push(String((r0[hi] || 0) + 1));
        return "E" + hParts.join("#");
      }
      if (psiVariant === "rle") {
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
      if (psiVariant === "lazy") {
        var letSym = letterForLevel(highest);
        var fracCarry = highest >= 2 ? (r0[highest - 1] || 0) / 10 : 0;
        return letSym + trimFixed((r0[highest] || 0) + 1 + fracCarry, precision);
      }
      // 'prefixed'
      var pSym = letterForLevel(highest);
      var baseCnt = (r0[highest] || 0) + 1;
      var fracP = highest >= 2 ? (r0[highest - 1] || 0) / 10 : 0;
      var leadP = Math.pow(10, fracP);
      return trimFixed(leadP, precision) + pSym + baseCnt;
    }

    function format(x) {
      var m = MetaNum.fromValue_noAlloc(x);
      if (fullPrecision) return Codec.toCanonicalString(m);
      if (m.isNaN()) return "NaN";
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
      return negPrefix + formatTier1(c);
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

      // 7. Lazy PsiCubed (e.g. "F100.5", "K23.1234")
      if (mode === "psi") {
        var lm = /^(-?)([EFGHIJKLMNOPQRSTUVWXYZ])(\d+(?:\.\d+)?)$/.exec(s);
        if (lm) {
          var lNeg = lm[1] === "-";
          var lvlL = ARROW_LETTERS.indexOf(lm[2]) + 1;
          var valL = Number(lm[3]);
          var outL = MetaNum.TEN.arrow(lvlL)(valL);
          return lNeg ? outL.neg() : outL;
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
    DEFAULT_SUFFIXES: DEFAULT_SUFFIXES
  };

  MetaNum.createFormatter = createFormatter;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumFormat = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
