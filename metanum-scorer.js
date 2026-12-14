/**
 * MetaNum+ Piecewise Number Scoring System (`createScorer`).
 *
 * Maps arbitrary MetaNum / TierNum values across vastly different regimes
 * (e.g. 0..1e10 -> 0..10, 1e10..F10 -> 10..20, F10..G10 -> 20..25) into a
 * continuous, strictly monotone Float64 score, with optional inverse
 * `fromScore(s)` for uniform regime sampling and game-balance curves.
 *
 * KNOWN ISSUES (2026-12-14, rewrite planned; details, target curve and acceptance
 * checks in docs/scorer.md; measure with `npm run fuzz:scorer`):
 * createScorer itself is sound. createDefaultScorer's curve is not, from F100 up:
 *   - G segment: func reads the integer array[0][2], so 10^^^h is a staircase
 *     (386 of 400 steps flat) and G10 .. ~J10 all score 35;
 *   - ordinal segment: piecewise constants; Aa100 (38.75) outscores 1ε1 (37.25)
 *     although Aa100 < 1ε1 (a monotonicity break);
 *   - invFunc of both rounds or returns fixed points, so score(fromScore(s)) is up
 *     to 6.9 points off;
 *   - segments are scaled independently, so the score's growth rate kinks at joins.
 */
(function (globalScope) {
  "use strict";

  var TierNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-tier0.js")
      : globalScope.MetaNumTier0;

  var MetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-plus.js")
      : globalScope.MetaNumPlus || globalScope.MetaNum;

  function toTier(x) {
    return x instanceof TierNum ? x : TierNum.from(x);
  }

  /**
   * createScorer(segments, options)
   *
   * Each segment:
   *   {
   *     label?: string,
   *     min: MetaNum | TierNum | number | string,
   *     max: MetaNum | TierNum | number | string,
   *     weight?: number,       // score width of this segment (default: 10)
   *     func: (x: TierNum) => number,     // local monotone coordinate
   *     invFunc?: (u: number) => TierNum  // inverse of normalized u in [0, 1] (or raw func value if rawInverse: true)
   *   }
   */
  function createScorer(segments, options) {
    if (!Array.isArray(segments) || segments.length === 0) {
      throw new Error("[MetaNum+ Scorer] segments must be a non-empty array");
    }
    var opts = options || {};
    var checkMonotonicity = opts.checkMonotonicity !== false;
    var checkContiguity = opts.checkContiguity !== false;

    var compiled = new Array(segments.length);
    var acc = opts.baseOffset || 0;

    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      if (!seg || typeof seg.func !== "function") {
        throw new Error("[MetaNum+ Scorer] segment " + i + " missing func(x)");
      }
      var minVal = toTier(seg.min);
      var maxVal = toTier(seg.max);
      if (!(minVal.lt(maxVal))) {
        throw new Error("[MetaNum+ Scorer] segment " + i + " requires min < max");
      }
      if (i > 0 && checkContiguity) {
        var prevMax = compiled[i - 1].max;
        if (!prevMax.eq(minVal)) {
          throw new Error(
            "[MetaNum+ Scorer] segment " + i + " min (" + minVal.toString() +
            ") does not match previous max (" + prevMax.toString() + ")"
          );
        }
      }
      var weight = seg.weight !== undefined ? seg.weight : 10;
      if (!(typeof weight === "number" && isFinite(weight) && weight > 0)) {
        throw new Error("[MetaNum+ Scorer] segment " + i + " weight must be > 0");
      }

      var fMin = seg.func(minVal);
      var fMax = seg.func(maxVal);
      if (!isFinite(fMin) || !isFinite(fMax) || fMax <= fMin) {
        throw new Error(
          "[MetaNum+ Scorer] segment " + i + " (" + (seg.label || i) +
          ") func must be finite and strictly increasing: f(min)=" + fMin + ", f(max)=" + fMax
        );
      }

      var fSpan = fMax - fMin;

      // Optional build-time monotonicity check using invFunc if provided
      if (checkMonotonicity && typeof seg.invFunc === "function") {
        var prevF = fMin;
        for (var k = 1; k < 4; k++) {
          var u = k / 4;
          var sample = toTier(seg.invFunc(u));
          var fs = seg.func(sample);
          if (!(fs >= prevF - 1e-9 && fs <= fMax + 1e-9)) {
            throw new Error(
              "[MetaNum+ Scorer] segment " + i + " (" + (seg.label || i) +
              ") failed monotonicity check at u=" + u + ": f=" + fs + " vs prev=" + prevF
            );
          }
          prevF = fs;
        }
      }

      compiled[i] = {
        index: i,
        label: seg.label || "seg" + i,
        min: minVal,
        max: maxVal,
        weight: weight,
        scoreStart: acc,
        scoreEnd: acc + weight,
        fMin: fMin,
        fMax: fMax,
        fSpan: fSpan,
        func: seg.func,
        invFunc: seg.invFunc || null
      };
      acc += weight;
    }

    var totalScore = acc;
    var firstMin = compiled[0].min;
    var lastMax = compiled[compiled.length - 1].max;

    function score(x) {
      var t = toTier(x);
      if (t.isNaN()) return NaN;
      if (t.lte(firstMin)) return compiled[0].scoreStart;
      if (t.gte(lastMax)) return totalScore;

      // Binary search segments by min/max
      var lo = 0;
      var hi = compiled.length - 1;
      while (lo <= hi) {
        var mid = (lo + hi) >>> 1;
        var s = compiled[mid];
        if (t.lt(s.min)) {
          hi = mid - 1;
        } else if (t.gt(s.max)) {
          lo = mid + 1;
        } else {
          var raw = s.func(t);
          var u = (raw - s.fMin) / s.fSpan;
          if (u < 0) u = 0;
          else if (u > 1) u = 1;
          return s.scoreStart + u * s.weight;
        }
      }
      return totalScore;
    }

    function fromScore(sVal) {
      if (isNaN(sVal)) return TierNum.NaN;
      if (sVal <= compiled[0].scoreStart) return firstMin;
      if (sVal >= totalScore) return lastMax;
      var lo = 0;
      var hi = compiled.length - 1;
      while (lo <= hi) {
        var mid = (lo + hi) >>> 1;
        var seg = compiled[mid];
        if (sVal < seg.scoreStart) {
          hi = mid - 1;
        } else if (sVal > seg.scoreEnd) {
          lo = mid + 1;
        } else {
          if (!seg.invFunc) {
            throw new Error("[MetaNum+ Scorer] segment '" + seg.label + "' has no invFunc");
          }
          var u = (sVal - seg.scoreStart) / seg.weight;
          if (u <= 0) return seg.min;
          if (u >= 1) return seg.max;
          return toTier(seg.invFunc(u));
        }
      }
      return lastMax;
    }

    function sampleGrid(count) {
      var n = Math.max(2, count | 0);
      var out = new Array(n);
      var start = compiled[0].scoreStart;
      var span = totalScore - start;
      for (var i = 0; i < n; i++) {
        var s = start + (span * i) / (n - 1);
        out[i] = { score: s, value: fromScore(s) };
      }
      return out;
    }

    return {
      segments: compiled,
      minScore: compiled[0].scoreStart,
      maxScore: totalScore,
      score: score,
      fromScore: fromScore,
      sampleGrid: sampleGrid
    };
  }

  /**
   * Default multi-regime scorer spanning 0 -> 1e10 -> 1e1000 -> F100 -> G10 -> 1ε100.
   * The last two segments are known to be broken (see the header and docs/scorer.md);
   * the first three are monotone with exact inverses.
   */
  function createDefaultScorer() {
    var LOG_10 = Math.LN10;
    function slogNum(t) {
      return t.toMetaNum().slog().toNumber();
    }
    return createScorer([
      {
        label: "plain [0, 1e10]",
        min: 0,
        max: 1e10,
        weight: 10,
        func: function (x) {
          return Math.log10(x.toNumber() + 1);
        },
        invFunc: function (u) {
          return TierNum.from(Math.pow(10, u * Math.log10(1e10 + 1)) - 1);
        }
      },
      {
        label: "E-level [1e10, 1e1000]",
        min: 1e10,
        max: "1e1000",
        weight: 10,
        func: function (x) {
          return Math.log10(x.log10().toNumber());
        },
        invFunc: function (u) {
          var exp = Math.pow(10, 1 + u * 2); // 10^1 .. 10^3
          return TierNum.fromComponents(1, 1, exp);
        }
      },
      {
        label: "EE/F-level [1e1000, F100]",
        min: "1e1000",
        max: "F100",
        weight: 10,
        func: function (x) {
          return Math.log10(slogNum(x) + 1);
        },
        invFunc: function (u) {
          // slog(1e1000) ≈ 2.477, slog(F100) = 100
          var sMin = Math.log10(slogNum(TierNum.from("1e1000")) + 1);
          var sMax = Math.log10(101);
          var h = Math.pow(10, sMin + u * (sMax - sMin)) - 1;
          return TierNum.from(10).tetrate(h);
        }
      },
      {
        label: "G-level [F100, G10]",
        min: "F100",
        max: "G10",
        weight: 5,
        func: function (x) {
          var m = x.toMetaNum();
          if (m.array[0].length <= 2) return 2; // F-level anchor
          return 2 + (m.array[0][2] || 0);
        },
        invFunc: function (u) {
          if (u <= 0) return TierNum.from("F100");
          var h = 2 + u * 8;
          return TierNum.from(10).arrow(3)(Math.round(h));
        }
      },
      {
        label: "ordinal [G10, 1ε100]",
        min: "G10",
        max: "1ε100",
        weight: 5,
        func: function (x) {
          var m = x.toMetaNum();
          if (m.layer > 0) return 10 + Math.log10(m.layer + 1);
          if (m.array.length > 1) return 5 + Math.min(4.9, m.array.length * 0.2);
          return 0;
        },
        invFunc: function (u) {
          if (u < 0.35) return TierNum.from(MetaNum.GRAHAMS_NUMBER);
          if (u < 0.7) return TierNum.from("Aa100");
          var lyr = Math.max(1, Math.round(Math.pow(10, (u - 0.7) / 0.3 * 2)));
          return TierNum.from("1ε" + lyr);
        }
      }
    ], { checkMonotonicity: false });
  }

  var api = {
    createScorer: createScorer,
    createDefaultScorer: createDefaultScorer
  };

  MetaNum.createScorer = createScorer;
  MetaNum.createDefaultScorer = createDefaultScorer;
  TierNum.createScorer = createScorer;
  TierNum.createDefaultScorer = createDefaultScorer;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumScorer = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
