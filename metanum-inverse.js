/**
 * MetaNum+ Unified R-Space Rank & Mega-Inverse Engine (`metanum-inverse.js`).
 *
 * Maps any finite `MetaNum` into a continuous, strictly monotone Float64
 * coordinate `toRank(x)` across all regimes (sub-unit -> plain -> E -> EE ->
 * F -> G -> finite arrows -> ordinal rows -> layer >= 1), then uses a single
 * bracketed secant/bisection solver in R-space for:
 *   - `megaLog(target, base, level)`   : solves base{level}y = target for y
 *   - `megaRoot(target, height, level)`: solves x{level}height = target for x
 *   - `megaLevel(target, base, height)`: solves base{L}height = target for L
 */
(function (globalScope) {
  "use strict";

  var MetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-plus.js")
      : globalScope.MetaNum;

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
   * Order-preserving continuous coordinate R(x) in (-Infinity, +Infinity).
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
    while (cHi < 0 && expand < 40) {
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
      if (cMid < 0) {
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
    var tol = (opts && opts.tol) || 1e-12;
    var maxIter = (opts && opts.maxIter) || 64;
    return solveIncreasing(op, t, 0, 10, maxIter, tol);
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

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalScope.MetaNumInverse = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
