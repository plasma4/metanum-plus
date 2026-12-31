/**
 * MetaNum+ Piecewise Number Scoring System (`createScorer`).
 *
 * Maps arbitrary MetaNum / TierNum values across vastly different regimes
 * (e.g. 0..1e10 -> 0..10, 1e10..F10 -> 10..20, F10..G10 -> 20..25) into a
 * continuous, strictly monotone Float64 score, with optional inverse
 * `fromScore(s)` for uniform regime sampling and game-balance curves.
 *
 * createBandScorer() is the ready-made scale: every value from 1 to the largest layer, on 0 to 110.
 * createScorer(segments) builds one from your own ranges. See docs/scorer.md.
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
    var acc = opts.baseOffset !== undefined ? opts.baseOffset : 0;
    if (typeof acc !== "number" || !isFinite(acc)) {
      throw new Error("[MetaNum+ Scorer] baseOffset must be a finite number");
    }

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
      return hi >= 0 ? compiled[hi].scoreEnd : compiled[0].scoreStart;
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

  // ── Band scorer (docs/scorer.md) ───────────────────────────────────────────
  // Ten points per band, 0 to 110, and 110 is the largest value MetaNum can hold. 100 is a tower of 10 w's,
  // more than a game needs. From w up each band counts one thing to 10: w+n, w*n, w^n, w^^n. With w read as 10,
  // w+10 is w*2 and w*10 is w^2, so each ends where the next begins.
  // Every score is a value: fromScore(23.7) works for any fraction. Each band has a
  // coordinate that would be called steady progress there:
  //    0..10   1       .. 1e10        digits:              log10 x
  //   10..20   1e10    .. 10^^10      tower height:        slog x
  //   20..30   F10     .. 10^^1e10    digits of height:    log10(slog x)
  //   30..40           .. 10{10}10    arrow level:         L(x)
  //   40..50   N10     .. 10{1e10}10  digits of level:     log10 L(x)
  //   50..60           .. 10{w+1}10   nesting of 10{w}y:   n + score(y), x = Aa^n(y)
  //   60..70           .. 10{w+10}10  ordinal level:       n of w+n
  //   70..80           .. 10{w*10}10  ordinal level:       n of w*n
  //   80..90           .. 10{w^10}10  ordinal level:       n of w^n
  //   90..100          .. 10{w^^10}10 height of the ordinal tower w^w^...
  //   100..110         .. the limit   digits of that height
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
  var ordinalPosition = typeof module !== "undefined" && module.exports
    ? require("./format-metanum.js").ordinalPosition : globalScope.ordinalPosition;

  // 10{a}10 for a level given as a number, with 10 read as w: 234.5 is w^2*2 + w*3 + 4.5
  function atLevel(index, layer) { return MetaNum.Core._atLevel(index, layer || 0); }
  // The height of the tower of w's: a layer is one more 10^ on the index, so it is layer + slog(index)
  function towerOf(x) {
    var at = ordinalPosition(x.toCore());
    return at === null ? NaN : at.layer + plainSlog(Math.max(at.index, 10));
  }
  function fromTower(h) {
    var layers = Math.max(0, Math.floor(h) - 1);
    return atLevel(Math.pow(10, Math.pow(10, h - 1 - layers)), Math.min(layers, TOP));
  }
  function indexDigits(x) {
    var at = ordinalPosition(x.toCore());
    return at === null ? NaN : Math.log10(at.index);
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
    // score() searches this band: the values have no closed form to invert.
    { label: "nesting of 10{w}y", from: 1, to: null,
      inverse: function (c, bands) {
        // y runs over scores 10 to 50. Only the last 3% of a step go to 40 to 50 (y = 10{L}10 with
        // L from 10 to 1e10): one letter up, those are all the same argument.
        var n = Math.floor(c), g = c - n;
        var y = bands.fromScore(g < 0.97 ? 10 + 30 * g / 0.97 : 40 + 10 * (g - 0.97) / 0.03).toCore();
        while (n-- > 0) y = aa(y);
        return y;
      } },
    { label: "ordinal level up to w2", from: 11, to: 20, near: true, inverse: function (c) { return atLevel(c); },
      func: function (x) { var at = ordinalPosition(x.toCore()); return at === null ? NaN : at.index; } },
    { label: "ordinal level up to w^2", from: 2, to: 10, near: true, inverse: function (c) { return atLevel(10 * c); },
      func: function (x) { var at = ordinalPosition(x.toCore()); return at === null ? NaN : at.index / 10; } },
    { label: "ordinal level up to w^w", from: 2, to: 10, near: true, func: indexDigits, inverse: function (c) { return atLevel(Math.pow(10, c)); } },
    { label: "height of the ordinal tower", from: 2, to: 10, near: true, func: towerOf, inverse: fromTower },
    { label: "digits of that height", from: 1, to: Math.log10(TOP), func: function (x) { return Math.log10(towerOf(x)); },
      inverse: function (c) { return fromTower(Math.min(Math.pow(10, c), TOP + 1)); } }
  ];
  // Growth of band i's coordinate per unit of band i-1's, just above their join
  var JOIN = [null,
    1 / (10 * Math.LN10 * Math.LN10),
    1 / (10 * Math.LN10),
    1 / (10 * Math.LN10) / (2 * Math.LN10) / ((2 + Math.log10(2)) * LN5),
    1 / (10 * Math.LN10)];

  /**
   * createBandScorer({ curve: false })
   * score(x): number from 0 to 110. fromScore(s): MetaNum. Straight bands by default:
   * the rate is constant in each band's coordinate. curve: true bends the first five
   * bands so that the rates agree on both sides of a join (see docs/scorer.md).
   */
  function createBandScorer(options) {
    var curve = !!(options && options.curve);
    var bands = BANDS.map(function (b) {
      return { label: b.label, max: b.max === undefined || b.max === null ? null : toTier(b.max), from: b.from, to: b.to,
        func: b.func || null, near: !!b.near, inverse: b.inverse, start: 1, end: 1 };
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
    function closer(b, u, t) {
      if (!(u >= 0 && u < 1)) return u;
      var lo = Math.max(0, u - 0.005), hi = Math.min(1, u + 0.005);
      if (valueAt(b, lo).gt(t) || valueAt(b, hi).lte(t)) return u;
      while (hi - lo > 1e-7) { var mid = (lo + hi) / 2; if (valueAt(b, mid).lte(t)) lo = mid; else hi = mid; }
      return lo;
    }
    bands[4].max = valueAt(bands[4], 1);
    // band 5 ends where band 6 starts, at 10{w+1}10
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
        // the level read off a stored value can be 0.03 off: look around it for the one that gives the value
        if (b.near) u = closer(b, u, t);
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
    createBandScorer: createBandScorer
  };

  MetaNum.createScorer = createScorer;
  MetaNum.createBandScorer = createBandScorer;
  TierNum.createScorer = createScorer;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumScorer = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
