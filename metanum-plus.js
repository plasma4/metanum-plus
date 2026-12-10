/**
 * MetaNum+ — Fork extension layer on top of core metanum.js.
 *
 * Design principle:
 *   Keep metanum.js upstream-clean so bug fixes and core perf wins can be
 *   cherry-picked directly onto dlsdl/metanum PR branches. Fork-only API
 *   extensions (BreakEternity/OmegaNum parity, future formatter compiler,
 *   scoring system, and Tier-0 experiments) live here and in dedicated modules.
 */
(function (globalScope) {
  "use strict";

  var MetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum.js")
      : globalScope.MetaNum;

  if (!MetaNum) {
    throw new Error("[MetaNum+] Core MetaNum must be loaded before metanum-plus.js");
  }

  var P = MetaNum.prototype;
  var LOG2_10 = Math.LOG2E * Math.LN10; // log2(10) ≈ 3.321928094887362
  var MAX_SAFE_INTEGER = 9007199254740991;
  var MAX_E = Math.log10(MAX_SAFE_INTEGER);

  function toMeta(x) {
    return x instanceof MetaNum ? x : new MetaNum(x);
  }

  function defineMethod(name, fn, staticFn) {
    P[name] = fn;
    MetaNum[name] =
      staticFn ||
      function (x) {
        var args = new Array(arguments.length - 1);
        for (var i = 1; i < arguments.length; i++) args[i - 1] = arguments[i];
        return fn.apply(toMeta(x), args);
      };
  }

  function defineAlias(alias, target) {
    P[alias] = P[target];
    MetaNum[alias] = MetaNum[target];
  }

  // ── 1. Naming aliases (BreakEternity / OmegaNum / ExpantaNum parity) ──
  defineAlias("isPos", "isPositive");
  defineAlias("isNeg", "isNegative");
  defineAlias("isInt", "isInteger");
  defineAlias("isNan", "isNaN");
  defineAlias("recip", "reciprocate");
  defineAlias("fmod", "mod");

  // ── 2. Predicates & sign ──────────────────────────────────────────────
  defineMethod(
    "isZero",
    function () {
      return (
        this.layer === 0 &&
        this.array.length === 1 &&
        this.array[0].length === 1 &&
        this.array[0][0] === 0
      );
    },
    function (x) {
      return toMeta(x).isZero();
    }
  );

  defineMethod(
    "sgn",
    function () {
      if (this.isNaN()) return NaN;
      if (this.isZero()) return 0;
      return this.sign === 1 || this.sign === 2 ? 1 : -1;
    },
    function (x) {
      return toMeta(x).sgn();
    }
  );

  // ── 3. Core convenience math & logs ───────────────────────────────────
  defineMethod(
    "log2",
    function () {
      if (this.isNaN() || this.sign === -1 || this.sign === -2) return MetaNum.NaN.clone();
      if (this.isZero()) return MetaNum.NEGATIVE_INFINITY.clone();
      if (this.isInfinite()) return this.clone();
      // Fast path for plain finite numbers (including sub-unit sign=2)
      if (this.layer === 0 && this.array.length === 1) {
        var r0 = this.array[0];
        if (r0.length === 1 && isFinite(r0[0])) {
          var val = this.sign === 2 ? 1 / r0[0] : r0[0];
          var lv = Math.log2(val);
          if (isFinite(lv)) return new MetaNum(lv);
        } else if (r0.length === 2 && r0[1] === 1 && isFinite(r0[0])) {
          // 10^e (or 10^-e for sign=2): log2(10^e) = e * log2(10)
          var eVal = this.sign === 2 ? -r0[0] : r0[0];
          var prod = eVal * LOG2_10;
          if (isFinite(prod)) return new MetaNum(prod);
        }
      }
      return this.log10().mul(LOG2_10);
    },
    function (x) {
      return toMeta(x).log2();
    }
  );

  defineMethod(
    "pLog10",
    function () {
      if (this.isNaN()) return MetaNum.NaN.clone();
      if (this.lte(MetaNum.ZERO)) return MetaNum.ZERO.clone();
      return this.log10();
    },
    function (x) {
      return toMeta(x).pLog10();
    }
  );

  defineMethod(
    "absLog10",
    function () {
      if (this.isNaN()) return MetaNum.NaN.clone();
      if (this.isZero()) return MetaNum.NEGATIVE_INFINITY.clone();
      return this.abs().log10();
    },
    function (x) {
      return toMeta(x).absLog10();
    }
  );

  defineMethod(
    "pow10",
    function () {
      return MetaNum.TEN.pow(this);
    },
    function (x) {
      return MetaNum.TEN.pow(toMeta(x));
    }
  );

  defineMethod(
    "pow_base",
    function (base) {
      return toMeta(base).pow(this);
    },
    function (x, base) {
      return toMeta(base).pow(toMeta(x));
    }
  );

  defineMethod(
    "sqr",
    function () {
      return this.mul(this);
    },
    function (x) {
      var m = toMeta(x);
      return m.mul(m);
    }
  );
  defineAlias("square", "sqr");

  defineMethod(
    "trunc",
    function () {
      if (this.isNaN() || this.isInfinite()) return this.clone();
      if (this.sign === 2 || this.sign === -2) return MetaNum.ZERO.clone();
      if (this.layer > 0 || this.array.length > 1 || this.array[0].length > 1) return this.clone();
      var v = this.sign === -1 ? -this.array[0][0] : this.array[0][0];
      return new MetaNum(Math.trunc(v));
    },
    function (x) {
      return toMeta(x).trunc();
    }
  );

  // ── 4. Clamping & magnitude comparison ────────────────────────────────
  defineMethod("clamp", function (minVal, maxVal) {
    return this.max(minVal).min(maxVal);
  });

  defineMethod("clampMin", function (minVal) {
    return this.max(minVal);
  });

  defineMethod("clampMax", function (maxVal) {
    return this.min(maxVal);
  });

  defineMethod("cmpabs", function (other) {
    return this.abs().cmp(toMeta(other).abs());
  });

  defineMethod("minabs", function (other) {
    var o = toMeta(other);
    return this.cmpabs(o) <= 0 ? this.clone() : o.clone();
  });

  defineMethod("maxabs", function (other) {
    var o = toMeta(other);
    return this.cmpabs(o) >= 0 ? this.clone() : o.clone();
  });

  // ── 5. BreakEternity-compatible static constructors ───────────────────
  MetaNum.fromValue = function (x) {
    return new MetaNum(x);
  };

  MetaNum.fromValue_noAlloc = function (x) {
    return x instanceof MetaNum ? x : new MetaNum(x);
  };

  MetaNum.fromMantissaExponent = function (mantissa, exponent) {
    if (isNaN(mantissa) || isNaN(exponent)) return MetaNum.NaN.clone();
    if (mantissa === 0) return MetaNum.ZERO.clone();
    if (!isFinite(mantissa) || !isFinite(exponent)) {
      if (exponent === -Infinity) return MetaNum.ZERO.clone();
      return mantissa < 0 ? MetaNum.NEGATIVE_INFINITY.clone() : MetaNum.POSITIVE_INFINITY.clone();
    }
    var neg = mantissa < 0;
    var am = neg ? -mantissa : mantissa;
    var exp10 = exponent + Math.log10(am);
    if (!isFinite(exp10)) return neg ? MetaNum.NEGATIVE_INFINITY.clone() : MetaNum.POSITIVE_INFINITY.clone();
    var res;
    if (exp10 >= 0 && exp10 < MAX_E) {
      res = new MetaNum(Math.pow(10, exp10));
    } else if (exp10 >= MAX_E) {
      res = new MetaNum([[exp10, 1]], 1, 0);
    } else {
      // exp10 < 0: sub-unit
      res = MetaNum.TEN.pow(exp10);
    }
    return neg ? res.neg() : res;
  };

  MetaNum.fromComponents = function (sign, layer, mag) {
    if (isNaN(sign) || isNaN(layer) || isNaN(mag)) return MetaNum.NaN.clone();
    if (sign === 0) return MetaNum.ZERO.clone();
    var neg = sign < 0;
    if (!isFinite(mag)) {
      if (mag === -Infinity) return MetaNum.ZERO.clone();
      return neg ? MetaNum.NEGATIVE_INFINITY.clone() : MetaNum.POSITIVE_INFINITY.clone();
    }
    var l = Math.floor(layer);
    var res;
    if (l <= 0) {
      res = new MetaNum(Math.abs(mag));
    } else if (l === 1) {
      res = MetaNum.TEN.pow(mag);
    } else {
      // BreakEternity layer >= 2: 10^(10^(...^mag)) with l nested 10^
      if (mag < 0) {
        // 10^(negative) at layer >= 2: peel one layer
        res = MetaNum.TEN.pow(MetaNum.fromComponents(1, l - 1, mag));
      } else {
        res = new MetaNum([[mag, l]], 1, 0);
      }
    }
    return neg ? res.neg() : res;
  };

  MetaNum.PLUS_VERSION = "0.1.0";

  if (typeof module !== "undefined" && module.exports) {
    module.exports = MetaNum;
  } else {
    globalScope.MetaNumPlus = MetaNum;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
