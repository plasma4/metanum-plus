/**
 * MetaNum+ 2-Tier Flat Engine (Tier 0 flat f64 + Tier 1 MetaNum 2D ordinal).
 *
 * Monomorphic hidden class (all 5 fields always initialized in identical order):
 *   tier   : 0 (flat break_eternity-style) | 1 (delegated MetaNum instance)
 *   sign   : Tier 0: 0 (zero), 1 (positive), -1 (negative), NaN (NaN)
 *            Tier 1: mirrors inner.sign
 *   eLayer : Tier 0: 0 (plain), 1 (10^mag), 2 (10^10^mag), ..., up to MAX_SAFE_INTEGER
 *            Tier 1: Infinity (sentinel)
 *   mag    : Tier 0: float64 magnitude (or exponent for eLayer >= 1; Infinity/NaN for specials)
 *            Tier 1: 0
 *   inner  : Tier 0: null
 *            Tier 1: MetaNum instance (from upstream-clean metanum.js)
 */
(function (globalScope) {
  "use strict";

  var MetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-plus.js")
      : globalScope.MetaNumPlus || globalScope.MetaNum;

  if (!MetaNum) {
    throw new Error("[MetaNum+ Tier0] metanum-plus.js (or metanum.js) must be loaded first");
  }

  var MAX_SAFE_INTEGER = 9007199254740991;
  var MAX_E = Math.log10(MAX_SAFE_INTEGER); // ~15.954589770191003
  var LOG10_E = Math.LOG10E;
  var LOG2_10 = Math.LOG2E * Math.LN10;
  var LN10 = Math.LN10;

  function makeFlat(sign, eLayer, mag) {
    return new TierNum(0, sign, eLayer, mag, null);
  }

  function makeTier1(meta) {
    return new TierNum(1, meta.sign, Infinity, 0, meta);
  }

  function normalizeFlat(sign, eLayer, mag) {
    if (isNaN(sign) || isNaN(mag) || isNaN(eLayer)) {
      return T_NAN;
    }
    if (sign === 0 || (eLayer === 0 && mag === 0)) {
      return T_ZERO;
    }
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
      if (mag > MAX_SAFE_INTEGER) {
        return makeFlat(sgn, 1, Math.log10(mag));
      }
      if (mag < 1e-308) {
        return makeFlat(sgn, 1, Math.log10(mag));
      }
      return makeFlat(sgn, 0, mag);
    }
    // eLayer >= 1
    while (eLayer > 1 && mag < MAX_E) {
      if (mag < 0) {
        // 10^(10^(...^neg)) collapses toward 1
        mag = Math.pow(10, mag);
        eLayer--;
      } else {
        mag = Math.pow(10, mag);
        eLayer--;
      }
    }
    if (eLayer === 1) {
      if (mag >= -308 && mag <= MAX_E) {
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
        // Tiny sub-unit beyond 10^(-9e15): promote to Tier 1 MetaNum reciprocal
        var recMeta = new MetaNum([[Math.log10(-mag), 2]], sgn < 0 ? -2 : 2, 0);
        return makeTier1(recMeta);
      }
      return makeFlat(sgn, 1, mag);
    }
    // eLayer >= 2
    while (mag > MAX_SAFE_INTEGER) {
      mag = Math.log10(mag);
      eLayer++;
    }
    if (eLayer > MAX_SAFE_INTEGER) {
      // Beyond F(9e15): promote to Tier 1 MetaNum
      var promoted = new MetaNum([[mag, eLayer]], sgn, 0);
      return makeTier1(promoted);
    }
    return makeFlat(sgn, eLayer, mag);
  }

  function fromMetaNum(m) {
    if (m instanceof TierNum) return m;
    if (!(m instanceof MetaNum)) m = new MetaNum(m);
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
        // Sub-unit sign = 2 / -2: value = ±1/v0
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
          // Sub-unit E-form: 1 / 10^eVal = 10^(-eVal)
          return normalizeFlat(m.sign === -2 ? -1 : 1, 1, -eVal);
        }
      }
    }
    return makeTier1(m);
  }

  function toMetaNum(t) {
    if (t.tier === 1) return t.inner;
    if (isNaN(t.sign)) return MetaNum.NaN.clone();
    if (t.sign === 0) return MetaNum.ZERO.clone();
    if (!isFinite(t.mag)) {
      return t.sign < 0 ? MetaNum.NEGATIVE_INFINITY.clone() : MetaNum.POSITIVE_INFINITY.clone();
    }
    if (t.eLayer === 0) {
      return new MetaNum(t.sign < 0 ? -t.mag : t.mag);
    }
    if (t.eLayer === 1) {
      if (t.mag < 0) {
        // 10^(-|mag|) → sub-unit reciprocal [[|mag|, 1]] with sign = 2 / -2
        return new MetaNum([[-t.mag, 1]], t.sign < 0 ? -2 : 2, 0);
      }
      return new MetaNum([[t.mag, 1]], t.sign, 0);
    }
    return new MetaNum([[t.mag, t.eLayer]], t.sign, 0);
  }

  function coerce(x) {
    if (x instanceof TierNum) return x;
    if (typeof x === "number") {
      if (x === 0) return T_ZERO;
      if (isFinite(x)) {
        var ax = x < 0 ? -x : x;
        var sgn = x < 0 ? -1 : 1;
        if (ax >= 1e-308 && ax <= MAX_SAFE_INTEGER) {
          return makeFlat(sgn, 0, ax);
        }
        return makeFlat(sgn, 1, Math.log10(ax));
      }
      if (isNaN(x)) return T_NAN;
      return x < 0 ? T_NEG_INF : T_POS_INF;
    }
    return fromMetaNum(x);
  }

  // Fast rank for Tier 0 positive values (monotone in value):
  //   eLayer === 1 && mag < 0  => sub-1e-308 (smaller than eLayer 0)
  //   eLayer === 0             => [1e-308, 9e15]
  //   eLayer === 1 && mag > 0  => (9e15, 10^9e15]
  //   eLayer >= 2              => (10^9e15, F(9e15)]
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
    return m.sign === 1 && (m.layer > 0 || m.array.length > 1 || m.array[0].length >= 3);
  }

  class TierNum {
    constructor(tier, sign, eLayer, mag, inner) {
      this.tier = tier;
      this.sign = sign;
      this.eLayer = eLayer;
      this.mag = mag;
      this.inner = inner;
    }

    static from(x) {
      return coerce(x);
    }

    static fromValue(x) {
      return coerce(x);
    }

    static fromValue_noAlloc(x) {
      return x instanceof TierNum ? x : coerce(x);
    }

    static fromMetaNum(m) {
      return fromMetaNum(m);
    }

    static fromComponents(sign, layer, mag) {
      return normalizeFlat(sign, layer, mag);
    }

    static fromMantissaExponent(m, e) {
      if (isNaN(m) || isNaN(e)) return T_NAN;
      if (m === 0) return T_ZERO;
      var sgn = m < 0 ? -1 : 1;
      var am = sgn < 0 ? -m : m;
      return normalizeFlat(sgn, 1, e + Math.log10(am));
    }

    toMetaNum() {
      return toMetaNum(this);
    }

    clone() {
      if (this.tier === 0) return makeFlat(this.sign, this.eLayer, this.mag);
      return makeTier1(this.inner.clone());
    }

    // ── Predicates ────────────────────────────────────────────────────────
    isNaN() {
      return this.tier === 0 ? isNaN(this.sign) : this.inner.isNaN();
    }
    isNan() { return this.isNaN(); }

    isZero() {
      return this.tier === 0 ? this.sign === 0 : this.inner.isZero();
    }

    isFinite() {
      return this.tier === 0 ? isFinite(this.mag) && !isNaN(this.sign) : this.inner.isFinite();
    }

    isInfinite() {
      return this.tier === 0 ? this.mag === Infinity : this.inner.isInfinite();
    }

    isPositive() {
      return this.tier === 0 ? this.sign === 1 : this.inner.isPositive();
    }
    isPos() { return this.isPositive(); }
    ispos() { return this.isPositive(); }

    isNegative() {
      return this.tier === 0 ? this.sign === -1 : this.inner.isNegative();
    }
    isNeg() { return this.isNegative(); }
    isneg() { return this.isNegative(); }

    sgn() {
      if (this.tier === 0) return this.sign;
      return this.inner.sgn();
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
        if (this.sign === -1) return makeFlat(1, this.eLayer, this.mag);
        return this;
      }
      return fromMetaNum(this.inner.abs());
    }

    neg() {
      if (this.tier === 0) {
        if (this.sign === 0 || isNaN(this.sign)) return this;
        return makeFlat(-this.sign, this.eLayer, this.mag);
      }
      return fromMetaNum(this.inner.neg());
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
        return fromMetaNum(toMetaNum(this).rec());
      }
      return fromMetaNum(this.inner.rec());
    }
    recip() { return this.rec(); }
    reciprocate() { return this.rec(); }

    // ── Comparison ────────────────────────────────────────────────────────
    cmp(other) {
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return NaN;
        if (this.sign !== o.sign) return this.sign > o.sign ? 1 : -1;
        if (this.sign === 0) return 0;
        var c = cmpPosFlat(this, o);
        return c === 0 ? 0 : this.sign === 1 ? c : -c;
      }
      // Fast cross-tier dominance: finite Tier 0 vs huge positive Tier 1
      if (this.tier === 0 && isHugeTier1(o) && this.isFinite()) return -1;
      if (o.tier === 0 && isHugeTier1(this) && o.isFinite()) return 1;
      return toMetaNum(this).cmp(toMetaNum(o));
    }
    compareTo(other) { return this.cmp(other); }
    eq(other) { return this.cmp(other) === 0; }
    neq(other) { return this.cmp(other) !== 0; }
    gt(other) { return this.cmp(other) === 1; }
    gte(other) { var c = this.cmp(other); return c === 1 || c === 0; }
    lt(other) { return this.cmp(other) === -1; }
    lte(other) { var c = this.cmp(other); return c === -1 || c === 0; }
    min(other) { var o = coerce(other); return this.cmp(o) <= 0 ? this : o; }
    max(other) { var o = coerce(other); return this.cmp(o) >= 0 ? this : o; }
    clamp(lo, hi) { return this.max(lo).min(hi); }
    clampMin(lo) { return this.max(lo); }
    clampMax(hi) { return this.min(hi); }
    cmpabs(other) { return this.abs().cmp(coerce(other).abs()); }
    minabs(other) { var o = coerce(other); return this.cmpabs(o) <= 0 ? this : o; }
    maxabs(other) { var o = coerce(other); return this.cmpabs(o) >= 0 ? this : o; }

    // ── Arithmetic (Tier-0 flat + O(1) saturation) ────────────────────────
    add(other) {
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
        // O(1) saturation at eLayer >= 2 (EE+ / F+)
        if (this.eLayer >= 2 || o.eLayer >= 2) {
          return cmpPosFlat(this, o) >= 0 ? this : o;
        }
        // Both eLayer <= 1
        var eA = this.eLayer === 1 ? this.mag : Math.log10(this.mag);
        var eB = o.eLayer === 1 ? o.mag : Math.log10(o.mag);
        var aBig = eA >= eB;
        var hi = aBig ? eA : eB;
        var lo = aBig ? eB : eA;
        var diff = hi - lo;
        if (diff > MAX_E || hi > MAX_SAFE_INTEGER) return aBig ? this : o;
        return normalizeFlat(sgn, 1, hi + Math.log10(1 + Math.pow(10, -diff)));
      }
      // Cross-tier O(1) saturation
      if (this.tier === 0 && isHugeTier1(o) && this.isFinite()) return o;
      if (o.tier === 0 && isHugeTier1(this) && o.isFinite()) return this;
      return fromMetaNum(toMetaNum(this).add(toMetaNum(o)));
    }
    plus(other) { return this.add(other); }

    sub(other) {
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return T_NAN;
        if (o.sign === 0) return this;
        if (this.sign === 0) return o.neg();
        if (this.sign !== o.sign) {
          return this.add(o.neg());
        }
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
      return fromMetaNum(toMetaNum(this).sub(toMetaNum(o)));
    }
    minus(other) { return this.sub(other); }

    mul(other) {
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
        // O(1) saturation above EE_MAX_SAFE_INTEGER (eLayer >= 3)
        if (this.eLayer >= 3 || o.eLayer >= 3) {
          var dom = cmpPosFlat(this, o) >= 0 ? this : o;
          return dom.sign === resSign ? dom : makeFlat(resSign, dom.eLayer, dom.mag);
        }
        // eLayer === 2: 10^(log10(|a|) + log10(|b|)) completely in Tier 0
        var logSum = this.abs().log10().add(o.abs().log10());
        var res = logSum.pow10();
        return resSign < 0 ? res.neg() : res;
      }
      if (this.tier === 0 && isHugeTier1(o) && this.isFinite() && this.sign !== 0) {
        return this.sign < 0 ? o.neg() : o;
      }
      if (o.tier === 0 && isHugeTier1(this) && o.isFinite() && o.sign !== 0) {
        return o.sign < 0 ? this.neg() : this;
      }
      return fromMetaNum(toMetaNum(this).mul(toMetaNum(o)));
    }
    times(other) { return this.mul(other); }

    div(other) {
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
        var logDiff = this.abs().log10().sub(o.abs().log10());
        var res = logDiff.pow10();
        return resSign < 0 ? res.neg() : res;
      }
      return fromMetaNum(toMetaNum(this).div(toMetaNum(o)));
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
      return fromMetaNum(this.inner.log10());
    }

    pLog10() {
      if (this.isNaN()) return T_NAN;
      if (this.lte(T_ZERO)) return T_ZERO;
      return this.log10();
    }

    absLog10() {
      if (this.isNaN()) return T_NAN;
      if (this.isZero()) return T_NEG_INF;
      return this.abs().log10();
    }

    ln() {
      return this.log10().mul(LN10);
    }

    log2() {
      if (this.tier === 0 && this.sign === 1 && this.eLayer === 0 && isFinite(this.mag)) {
        return coerce(Math.log2(this.mag));
      }
      return this.log10().mul(LOG2_10);
    }

    logBase(base) {
      return this.log10().div(coerce(base).log10());
    }
    log(base) { return this.logBase(base); }

    pow10() {
      if (this.tier === 0) {
        if (isNaN(this.sign)) return T_NAN;
        if (this.sign === 0) return T_ONE;
        if (!isFinite(this.mag)) return this.sign < 0 ? T_ZERO : T_POS_INF;
        if (this.eLayer === 0) {
          return normalizeFlat(1, 1, this.sign < 0 ? -this.mag : this.mag);
        }
        if (this.sign < 0) {
          // 10^(-huge) → sub-unit
          if (this.eLayer === 1 && this.mag <= MAX_E) {
            return normalizeFlat(1, 1, -Math.pow(10, this.mag));
          }
          return makeTier1(new MetaNum([[this.mag, this.eLayer + 1]], 2, 0));
        }
        return normalizeFlat(1, this.eLayer + 1, this.mag);
      }
      return fromMetaNum(MetaNum.TEN.pow(this.inner));
    }

    exp() {
      return this.mul(LOG10_E).pow10();
    }

    pow(other) {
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
      return fromMetaNum(toMetaNum(this).pow(toMetaNum(o)));
    }
    pow_base(base) { return coerce(base).pow(this); }
    sqr() { return this.mul(this); }
    square() { return this.mul(this); }
    cube() { return this.pow(3); }
    sqrt() { return this.pow(0.5); }
    cbrt() { return this.sign < 0 ? this.abs().pow(1 / 3).neg() : this.pow(1 / 3); }
    root(other) { return this.pow(coerce(other).rec()); }

    // ── Rounding ──────────────────────────────────────────────────────────
    floor() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.floor(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return this.sign < 0 ? T_NEG_ONE : T_ZERO;
        return this;
      }
      return fromMetaNum(this.inner.floor());
    }

    ceil() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.ceil(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return this.sign < 0 ? T_ZERO : T_ONE;
        return this;
      }
      return fromMetaNum(this.inner.ceil());
    }
    ceiling() { return this.ceil(); }

    round() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.round(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return T_ZERO;
        return this;
      }
      return fromMetaNum(this.inner.round());
    }

    trunc() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.trunc(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return T_ZERO;
        return this;
      }
      return fromMetaNum(this.inner.trunc());
    }

    // ── Conversions & Tier-1 Delegation ───────────────────────────────────
    toNumber() {
      if (this.tier === 0) {
        if (isNaN(this.sign)) return NaN;
        if (this.sign === 0) return 0;
        if (!isFinite(this.mag)) return this.sign < 0 ? -Infinity : Infinity;
        if (this.eLayer === 0) return this.sign < 0 ? -this.mag : this.mag;
        if (this.eLayer === 1) {
          if (this.mag > 308.2547155599167) return this.sign < 0 ? -Infinity : Infinity;
          if (this.mag < -324) return 0;
          return this.sign * Math.pow(10, this.mag);
        }
        return this.sign < 0 ? -Infinity : Infinity;
      }
      return this.inner.toNumber();
    }

    toString() {
      return toMetaNum(this).toString();
    }

    toJSON() {
      return toMetaNum(this).toJSON();
    }

    tetrate(other, payload) {
      return fromMetaNum(toMetaNum(this).tetrate(toMetaNum(coerce(other)), payload !== undefined ? toMetaNum(coerce(payload)) : undefined));
    }
    tetr(other, payload) { return this.tetrate(other, payload); }
    slog(base) {
      return fromMetaNum(toMetaNum(this).slog(base !== undefined ? toMetaNum(coerce(base)) : undefined));
    }
    arrow(arrows) {
      var fn = toMetaNum(this).arrow(toMetaNum(coerce(arrows)));
      return function (y) {
        return fromMetaNum(fn(toMetaNum(coerce(y))));
      };
    }
    expande(y) { return fromMetaNum(toMetaNum(this).expande(toMetaNum(coerce(y)))); }
    aperiote(y) { return fromMetaNum(toMetaNum(this).aperiote(toMetaNum(coerce(y)))); }
    epsilonate(y) { return fromMetaNum(toMetaNum(this).epsilonate(toMetaNum(coerce(y)))); }
    hyper_log(a) {
      var fn = toMetaNum(this).hyper_log(toMetaNum(coerce(a)));
      return function (b, opts) {
        return fromMetaNum(fn(toMetaNum(coerce(b)), opts));
      };
    }
    hyper_root(c) {
      var fn = toMetaNum(this).hyper_root(toMetaNum(coerce(c)));
      return function (b, opts) {
        return fromMetaNum(fn(toMetaNum(coerce(b)), opts));
      };
    }
  }

  var T_ZERO = new TierNum(0, 0, 0, 0, null);
  var T_ONE = new TierNum(0, 1, 0, 1, null);
  var T_NEG_ONE = new TierNum(0, -1, 0, 1, null);
  var T_TEN = new TierNum(0, 1, 0, 10, null);
  var T_NAN = new TierNum(0, NaN, 0, NaN, null);
  var T_POS_INF = new TierNum(0, 1, Infinity, Infinity, null);
  var T_NEG_INF = new TierNum(0, -1, Infinity, Infinity, null);

  TierNum.ZERO = T_ZERO;
  TierNum.ONE = T_ONE;
  TierNum.NEGATIVE_ONE = T_NEG_ONE;
  TierNum.TEN = T_TEN;
  TierNum.NaN = T_NAN;
  TierNum.POSITIVE_INFINITY = T_POS_INF;
  TierNum.NEGATIVE_INFINITY = T_NEG_INF;

  MetaNum.TierNum = TierNum;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = TierNum;
  } else {
    globalScope.MetaNumTier0 = TierNum;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
