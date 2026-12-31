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
    { label: "digits of that height", from: 1, to: Math.log10(TOP), near: true, func: function (x) { return Math.log10(towerOf(x)); },
      inverse: function (c) { return fromTower(Math.min(Math.pow(10, c), TOP + 1)); } }
  ];
  // ── Pace ───────────────────────────────────────────────────────────────────
  // How fast the coordinates move per point of score. Each band counts something coarser than the one before, so at a
  // constant rate the pace would jump by a factor of 9 to 70 at every ten. Instead a band starts at the pace the last one
  // ended with and speeds up exponentially over `ramp` points, which looks like steady acceleration.

  // u in [0, 1] -> [0, total], increasing: the rate goes from r0 to the middle rate over the first w0 and from there to
  // r1 over the last w1, exponentially. (r0, r1 in units of total per whole u.)
  function pace(total, r0, r1, w0, w1) {
    function part(w, r, m) { var g = Math.log(m / r); return w === 0 ? 0 : Math.abs(g) < 1e-9 ? w * m : w * (m - r) / g; }
    var lo = 0, hi = total / Math.max(1e-9, 1 - w0 - w1);
    for (var n = 0; n < 200; n++) { var m = (lo + hi) / 2; if (part(w0, r0, m) + part(w1, r1, m) + m * (1 - w0 - w1) < total) lo = m; else hi = m; }
    var mid = (lo + hi) / 2, first = part(w0, r0, mid), last = part(w1, r1, mid);
    function along(w, r, x) { var g = Math.log(mid / r); return Math.abs(g) < 1e-9 ? x * mid : r * w / g * Math.expm1(g * x / w); }
    function back(w, r, y) { var g = Math.log(mid / r); return Math.abs(g) < 1e-9 ? y / mid : w / g * Math.log1p(y * g / (r * w)); }
    return {
      rate: mid,
      at: function (u) { return u <= 0 ? 0 : u >= 1 ? total : u < w0 ? along(w0, r0, u) : u > 1 - w1 ? total - along(w1, r1, 1 - u) : first + (u - w0) * mid; },
      rateAt: function (u) { return u < w0 ? r0 * Math.pow(mid / r0, u / w0) : u > 1 - w1 ? r1 * Math.pow(mid / r1, (1 - u) / w1) : mid; },
      inverse: function (y) { return y <= 0 ? 0 : y >= total ? 1 : y < first ? back(w0, r0, y) : y > total - last ? 1 - back(w1, r1, total - y) : w0 + (y - first) / mid; }
    };
  }

  // Levels one after the other. 10{k+1}h runs from h = 2, which is 10{k}10, to 10. Up to h = 3 it is 10{k}y with y from
  // 10 to 10{k}10: every smaller number once more. By the level alone those would go by in 1/10,000 of a point, so y has
  // the first STEP_IN of a step, on this same scale, and h from 3 to 10 has the rest.
  var STEP_IN = 0.4, LOG3 = Math.log(10 / 3);
  function applyWhole(k, y) { // 10{k}y, the digits of k being the level with ω read as 10
    if (k < 10) return TierNum.from(10).arrow(k)(y);
    var plain = toTier(y).lt(1e9) ? toTier(y).toNumber() : 0, n = Math.floor(plain), f = plain - n, low = k % 10;
    // A fraction by the rule of the letters, 10{{1}}10.5 = 3.162Ab10: the operator itself is constant just past a whole y
    if (f > 0) return MetaNum.fromCore(new MetaNum.Core((low ? Math.pow(10, f) : 2 * Math.pow(5, f)).toFixed(14) + String.fromCharCode(64 + Math.floor(k / 10), 97 + low) + n));
    return MetaNum.fromCore(MetaNum.Core._hyperopFromOrdinal(MetaNum.Core.TEN, toTier(y).toCore(), [low, Math.floor(k / 10)]));
  }

  /**
   * createBandScorer({ ramp: 3 })
   * score(x): number from 0 to 110. fromScore(s): MetaNum. ramp: over how many points a band speeds up from the pace of
   * the band before to its own, 0 to 9. 0: a constant rate in each band, with a jump in pace at every ten.
   */
  function createBandScorer(options) {
    var ramp = options && options.ramp !== undefined ? options.ramp : 3;
    if (options && options.curve !== undefined) throw new Error("[MetaNum+ Scorer] curve was replaced by ramp: { ramp: 3 } is the default, { ramp: 0 } the straight bands");
    if (!(ramp >= 0 && ramp <= 9)) throw new Error("[MetaNum+ Scorer] ramp must be a number from 0 to 9, not " + ramp);
    var smooth = ramp > 0;
    var bands = BANDS.map(function (b) {
      return { label: b.label, max: b.max === undefined || b.max === null ? null : toTier(b.max), from: b.from, to: b.to,
        func: b.func || null, near: !!b.near, inverse: b.inverse, pace: null };
    });
    var self = { bands: bands, minScore: 0, maxScore: 10 * bands.length, ramp: ramp, score: score, fromScore: fromScore };

    // the start of a band, given the rate of its coordinate (per band) that goes on from the band before
    function begin(i, rate) {
      var b = bands[i], total = b.to - b.from;
      b.pace = smooth && rate < total ? pace(total, rate, 1, ramp / 10, 0) : pace(total, 1, 1, 0, 0);
    }
    function valueAt(b, u) { return toTier(b.inverse(b.from + b.pace.at(u), self)); }
    // the largest u in [lo, hi] that f does not call too high
    function search(f, lo, hi) {
      for (var n = 0; n < 60; n++) { var mid = (lo + hi) / 2; if (mid === lo || mid === hi) break; if (f(mid)) lo = mid; else hi = mid; }
      return lo;
    }
    // the same from an estimate: the interval grows until it holds the answer
    function searchFrom(f, guess, step) {
      var lo = Math.max(0, guess - step), hi = Math.min(1, guess + step);
      for (var by = step; lo > 0 && !f(lo); by *= 4) { hi = lo; lo = Math.max(0, lo - by); }
      for (by = step; hi < 1 && f(hi); by *= 4) { lo = hi; hi = Math.min(1, hi + by); }
      return search(f, lo, hi);
    }

    var steps = {}; // the pace of y in the step from level k, from score 1 (y = 10) to the score of 10{k}10
    function stepIn(k) {
      if (!steps[k]) {
        var end = 20, before = bands[1].pace.rate / 10;                           // 10{2}10 is F10
        if (k > 2) {
          var i = k < 10 ? 3 : k < 20 ? 6 : 7, b = bands[i], wide = i === 7 ? 10 : 1, u = b.pace.inverse(k / wide - b.from);
          end = 10 * (i + u);
          before = b.pace.rateAt(u) / 10 * wide;
        }
        var r0 = STEP_IN * LOG3 / Math.LN10 / (1 - STEP_IN);                      // as h of the step before, near 10
        var r1 = STEP_IN * 3 * LOG3 / (1 - STEP_IN) / (LOG3 / Math.LN10 / (1 - STEP_IN) * before); // as h of this one, from 3
        steps[k] = pace(end - 1, Math.min(r0, (end - 1) / 2), Math.min(Math.max(r1, r0), 2 * end), 0.35, 0.35);
      }
      return steps[k];
    }
    // The level position c = k + f as a value and the level coordinate L(x) as a position
    function fromPosition(c) {
      var k = Math.floor(c + 1e-13), f = Math.max(0, c - k);
      if (f < STEP_IN && k > 1) return applyWhole(k, f < 1e-13 ? 10 : fromScore(1 + stepIn(k).at(f / STEP_IN)));
      var h = 3 * Math.exp(LOG3 * (f - STEP_IN) / (1 - STEP_IN)), level = k + Math.log(h / 2) / LN5;
      return k < 10 ? fromLevel(level) : k % 10 < 9 ? applyWhole(k + 1, h) : atLevel(level);
    }
    function toPosition(level) {
      var k = Math.floor(level), h = 2 * Math.pow(5, level - k);
      return k + (h < 3 ? STEP_IN / 2 : STEP_IN + (1 - STEP_IN) * Math.log(h / 3) / LOG3);
    }
    var STACKED = 40; // up to 10{ω·4}10 a step shows its argument, 10{{{5}}}1.000F7; the arrays after that show h only

    // 0 to 20: digits, then the height of a tower, 1 / (10 ln² 10) for one more digit at 1e10. 20 to 30: digits of that
    begin(0, Infinity);
    begin(1, bands[0].pace.rate / (10 * Math.LN10 * Math.LN10));
    begin(2, bands[1].pace.rate / (10 * Math.LN10));
    // 30 to 40: at F1e10 = 10{2}y the digits of y go on
    if (smooth) {
      bands[3].inverse = fromPosition;
      bands[3].func = function (x) { return toPosition(levelOf(x)); };
      bands[3].near = true;
      bands[3].from = 2 + STEP_IN * stepIn(2).inverse(9);
      begin(3, STEP_IN * bands[2].pace.rate / stepIn(2).rateAt(stepIn(2).inverse(9)));
    } else begin(3, 1);
    // 40 to 50: digits of the level. (`climb`: the levels per step position where a step ends)
    var climb = LOG3 / LN5 / (1 - STEP_IN);
    begin(4, bands[3].pace.rate * climb / (10 * Math.LN10));
    bands[4].max = valueAt(bands[4], 1);

    // 50 to 60: x = Aa^n(y), y from score 10 to 50. y = 10{L}10 with L from 10 to 1e10 is all the same argument one letter
    // up, so that end goes by fast, and the beginning of the next step, which is the same movement, slows down again
    var nest = smooth ? pace(40, 220, 170, 0.15, 0.15) : null;
    if (smooth) bands[5].inverse = function (c) {
      var n = Math.floor(c), y = fromScore(10 + nest.at(c - n)).toCore();
      while (n-- > 0) y = aa(y);
      return y;
    };
    // band 5 ends where band 6 starts, at 10{w+1}10
    bands[5].max = toTier(atLevel(11));
    bands[5].from = 0; bands[5].to = 16; bands[5].pace = pace(16, 1, 1, 0, 0);
    var joined = 16 * search(function (u) { return u === 0 || 16 * u < 1 || valueAt(bands[5], u).lte(bands[5].max); }, 0, 1);
    bands[5].from = 1; bands[5].to = joined;
    begin(5, smooth ? bands[4].pace.rate / 220 : 1);
    // 60 to 80: one level after the other. At the end of band 5 its h counts how often Aa is applied; from 10{ω+1}10 on
    // y is that h
    if (smooth) {
      bands[6].inverse = fromPosition;
      bands[6].func = function (x) { var at = ordinalPosition(x.toCore()); return at === null ? NaN : toPosition(at.index); };
      begin(6, bands[5].pace.rate * nest.rateAt(joined % 1) / 10 * bands[3].pace.rate * climb / (100 * Math.LN10 * Math.LN10) / (LOG3 / Math.LN10 / (1 - STEP_IN)));
      bands[7].inverse = function (c) { return 10 * c < STACKED ? fromPosition(10 * c) : atLevel(10 * c); };
      bands[7].func = function (x) { var at = ordinalPosition(x.toCore()); return at === null ? NaN : (at.index < STACKED ? toPosition(at.index) : at.index) / 10; };
    } else begin(6, 1);
    begin(7, bands[6].pace.rate / 10);
    begin(8, bands[7].pace.rate / (10 * Math.LN10));                     // log10 of the level, at 100
    begin(9, bands[8].pace.rate / (10 * Math.LN10 * Math.LN10));         // the tower of ω, from 2
    begin(10, bands[9].pace.rate / (10 * Math.LN10));                    // its digits
    for (var j = 6; j < bands.length; j++) bands[j].max = valueAt(bands[j], 1);

    function score(x) {
      var t = toTier(x);
      if (t.isNaN()) return NaN;
      if (t.lte(1)) return 0;
      for (var i = 0; i < bands.length; i++) {
        var b = bands[i];
        if (t.gt(b.max)) continue;
        if (t.eq(b.max)) return 10 * (i + 1);
        var fits = function (v) { return valueAt(b, v).lte(t); };
        var u = b.func ? b.pace.inverse(b.func(t) - b.from) : search(fits, 0, 1);
        // the level read off a stored value can be 0.03 off, and does not say where in a step the value is
        if (b.near) u = searchFrom(fits, u >= 0 && u <= 1 ? u : 0.5, 0.002);
        return 10 * (i + (u >= 1 ? 1 : u > 0 ? u : 0));
      }
      return self.maxScore;
    }
    function fromScore(s) {
      if (!(s >= 0 && s <= self.maxScore)) return TierNum.NaN;
      var i = Math.min(Math.floor(s / 10), bands.length - 1), b = bands[i], u = s / 10 - i;
      return u >= 1 ? b.max : valueAt(b, u);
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
