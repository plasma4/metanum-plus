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

  var MetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-plus.js")
      : globalScope.MetaNumPlus || globalScope.MetaNum;
  var TierNum = MetaNum; // older name for the same class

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

  // ── Band scorer (proposal, docs/scorer.md) ─────────────────────────────────
  // Ten points per band, 0 to 100, and 100 is the largest value MetaNum can hold.
  // Every score is a value: fromScore(23.7) works for any fraction. Each band has a
  // coordinate that would be called steady progress there:
  //    0..10   1       .. 1e10        digits:              log10 x
  //   10..20   1e10    .. 10^^10      tower height:        slog x
  //   20..30   F10     .. 10^^1e10    digits of height:    log10(slog x)
  //   30..40           .. 10{10}10    arrow level:         L(x)
  //   40..50   N10     .. 10{1e10}10  digits of level:     log10 L(x)
  //   50..60           .. 10{w+1}10   nesting of 10{w}y:   n + score(y), x = Aa^n(y)
  //   60..70           .. 10{w^2}10   ordinal level:       log10 e,      x = hardy(10^e)
  //   70..80           .. 10{w^w}10   ordinal level:       log10 e
  //   80..90                          height of the ordinal tower w^w^...: slog n, x = hardy(n)
  //   90..100          .. the limit   digits of that height
  // hardy(n) reads the digits of n as an ordinal (10^k is w^k, and the exponents too),
  // so from 60 up one plain index covers every ordinal level. It never decreases.
  var LN5 = Math.log(5);

  // 10^^h = x for a plain x >= 1
  function plainSlog(x) {
    return x <= 10 ? Math.log10(x) : 1 + plainSlog(Math.log10(x));
  }
  // The arrow level of x as a real number: 10{k}10 = 10{k+1}2 is level k, and
  // 10{k+1}h with 2 <= h <= 10 is k + log5(h/2). It has no gaps between levels.
  function levelOf(x) {
    var c = MetaNum.Core._arrowCoordinate(x.toCore());
    if (!c) return NaN;
    var level = c.level, h = c.height;
    while (h < 2 && level > 1) { h = Math.pow(10, h - 1); level--; }
    if (h > 10) {                         // 10{l}h = 10{l+1}(1 + z) with 10{l+1}z = h
      var z = plainSlog(h);
      for (var i = 3; i <= level + 1 && i < 60; i++) z = 1 + Math.log10(z);
      h = 1 + z;
      level++;
    }
    return level - 1 + Math.log(h / 2) / LN5;
  }
  function fromLevel(L) {
    var k = Math.floor(L);
    return TierNum.from(10).arrow(k + 1)(2 * Math.pow(5, L - k));
  }

  function aa(y) { return MetaNum.Core(10).aperiote(y); }           // 10{w}y = 10{y}10
  // hardy(10^e). Digits after the first few no longer matter once e is large.
  function hardyPower(e) {
    if (e > 1e4) e = Math.round(e);
    return MetaNum.Core.hardy(MetaNum.Core(10).pow(e));
  }
  // hardy(10^^h): one more 10^ on the index is one more layer on the value
  function hardyTower(h) {
    var layers = Math.max(0, Math.floor(h) - 2);
    var x = hardyPower(Math.pow(10, Math.pow(10, h - Math.floor(h))));
    // hardy(10^10) itself is 10{9}11, just below the 10{10}10 = 10{w}10 that starts a layer
    var start = MetaNum.Core(10).arrow(10)(10);
    if (x.lt(start)) x = start;
    x.layer += layers;
    return x;
  }
  var TOP = 9007199254740991;               // the largest layer

  var BANDS = [
    { label: "digits", max: 1e10, from: 0, to: 10,
      func: function (x) { return x.log10().toNumber(); },
      inverse: function (c) { return TierNum.from(10).pow(c); } },
    { label: "tower height", max: "F10", from: 2, to: 10,
      func: function (x) { return x.slog().toNumber(); },
      inverse: function (c) { return TierNum.from(10).tetrate(c); } },
    { label: "digits of the height", max: "F10000000000", from: 1, to: 10,
      func: function (x) { return Math.log10(x.slog().toNumber()); },
      inverse: function (c) { return TierNum.from(10).tetrate(Math.pow(10, c)); } },
    { label: "arrow level", max: "N10", from: 2 + Math.log((2 + Math.log10(2)) / 2) / LN5, to: 10,
      func: levelOf, inverse: fromLevel },
    { label: "digits of the level", max: null, from: 1, to: 10,
      func: function (x) { return Math.log10(levelOf(x)); },
      inverse: function (c) { return fromLevel(Math.pow(10, c)); } },
    // From here on score() searches: these values have no closed form to invert.
    { label: "nesting of 10{w}y", from: 1, to: null,
      inverse: function (c, bands) {
        // y runs over scores 10 to 50. Only the last 3% of a step go to 40 to 50 (y = 10{L}10 with
        // L from 10 to 1e10): one letter up, those are all the same argument.
        var n = Math.floor(c), g = c - n;
        var y = bands.fromScore(g < 0.97 ? 10 + 30 * g / 0.97 : 40 + 10 * (g - 0.97) / 0.03).toCore();
        while (n-- > 0) y = aa(y);
        return y;
      } },
    { label: "ordinal level up to w^2", from: Math.log10(11), to: 2, inverse: function (c) { return hardyPower(Math.pow(10, c)); } },
    { label: "ordinal level up to w^w", from: 2, to: 10, inverse: function (c) { return hardyPower(Math.pow(10, c)); } },
    { label: "height of the ordinal tower", from: 3, to: 10, inverse: hardyTower },
    { label: "digits of that height", from: 1, to: Math.log10(TOP), inverse: function (c) { return hardyTower(Math.min(Math.pow(10, c), TOP)); } }
  ];
  // Growth of band i's coordinate per unit of band i-1's, just above their join
  var JOIN = [null,
    1 / (10 * Math.LN10 * Math.LN10),
    1 / (10 * Math.LN10),
    1 / (10 * Math.LN10) / (2 * Math.LN10) / ((2 + Math.log10(2)) * LN5),
    1 / (10 * Math.LN10)];

  /**
   * createBandScorer({ curve: false })
   * score(x): number from 0 to 100. fromScore(s): MetaNum. Straight bands by default:
   * the rate is constant in each band's coordinate. curve: true bends the first five
   * bands so that the rates agree on both sides of a join (see docs/scorer.md).
   */
  function createBandScorer(options) {
    var curve = !!(options && options.curve);
    var bands = BANDS.map(function (b) {
      return { label: b.label, max: b.max === undefined || b.max === null ? null : toTier(b.max), from: b.from, to: b.to,
        func: b.func || null, inverse: b.inverse, start: 1, end: 1 };
    });
    var self = { bands: bands, minScore: 0, maxScore: 10 * bands.length, score: score, fromScore: fromScore };
    // start and end: the rate at each end of a band relative to its average. A cubic
    // with both in [0, 3] never decreases, so the slower side of a join sets the rate.
    for (var i = 1; curve && i < JOIN.length; i++) {
      var ratio = JOIN[i] * (bands[i - 1].to - bands[i - 1].from) / (bands[i].to - bands[i].from);
      bands[i - 1].end = Math.min(1, 3 * ratio);
      bands[i].start = bands[i - 1].end / ratio;
    }
    function ease(b, u) { return u * (b.start + u * (3 - 2 * b.start - b.end + u * (b.start + b.end - 2))); }
    function valueAt(b, u) { return toTier(b.inverse(b.from + (b.to - b.from) * u, self)); }
    // the largest u in [0, 1] that f does not call too high
    function search(f) {
      var lo = 0, hi = 1;
      for (var n = 0; n < 54; n++) { var mid = (lo + hi) / 2; if (f(mid)) lo = mid; else hi = mid; }
      return lo;
    }
    bands[4].max = valueAt(bands[4], 1);
    // band 5 ends where band 6 starts, at hardy(1e11), just above 10{w+1}10
    bands[5].max = valueAt(bands[6], 0);
    bands[5].from = 0; bands[5].to = 16;
    var joined = 16 * search(function (u) { return u === 0 || 16 * u < 1 || valueAt(bands[5], u).lte(bands[5].max); });
    bands[5].from = 1; bands[5].to = joined;
    for (var j = 6; j < bands.length; j++) bands[j].max = valueAt(bands[j], 1);

    function score(x) {
      var t = toTier(x);
      if (t.isNaN()) return NaN;
      if (t.lte(1)) return 0;
      for (var i = 0; i < bands.length; i++) {
        var b = bands[i];
        if (t.gt(b.max)) continue;
        var u = b.func ? (b.func(t) - b.from) / (b.to - b.from)
          : t.gte(b.max) ? 1 : search(function (v) { return valueAt(b, v).lte(t); });
        return 10 * (i + ease(b, u >= 1 ? 1 : u > 0 ? u : 0));
      }
      return self.maxScore;
    }
    function fromScore(s) {
      if (!(s >= 0 && s <= self.maxScore)) return TierNum.NaN;
      var i = Math.min(Math.floor(s / 10), bands.length - 1), b = bands[i], want = s / 10 - i;
      if (want >= 1) return b.max;
      return valueAt(b, b.start === 1 && b.end === 1 ? want : search(function (u) { return ease(b, u) <= want; }));
    }
    return self;
  }

  var api = {
    createScorer: createScorer,
    createBandScorer: createBandScorer,
    createDefaultScorer: createDefaultScorer
  };

  MetaNum.createScorer = createScorer;
  MetaNum.createBandScorer = createBandScorer;
  MetaNum.createDefaultScorer = createDefaultScorer;
  TierNum.createScorer = createScorer;
  TierNum.createDefaultScorer = createDefaultScorer;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumScorer = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
