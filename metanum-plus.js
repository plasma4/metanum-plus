/**
 * MetaNum+ (Unified 2-Tier `MetaNum` Engine)
 *
 * Based on MetaNum (https://github.com/dlsdl/metanum) by dlsdl, with
 * substantial contributions from Pixel5222, MarchBeta2087, and zwork.
 *
 * Architecture:
 *   - Main class/type remains `MetaNum` (branding is "MetaNum+" in docs only).
 *   - Tier 0 (tier === 0, inner === null): flat monomorphic break_eternity-style
 *     f64 representation up to F(9e15) with zero array allocations, zero-alloc
 *     raw-number fast paths, and O(1) saturation.
 *   - Tier 1 (tier === 1, inner: CoreMetaNum): delegates seamlessly to the
 *     upstream-clean core `metanum.js` engine for values > F(9e15), finite
 *     arrows k >= 3, ordinal rows, layer >= 1, and all 470+ core hyperops,
 *     automatically demoting results back to Tier 0 whenever they fit.
 *   - Includes BreakEternity / OmegaNum API parity (predicates, logs, clamping,
 *     fast constructors, trig & hyperbolic functions).
 */
(function (globalScope) {
  "use strict";

  var CoreMetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum.js")
      : globalScope.MetaNum;

  if (!CoreMetaNum) {
    throw new Error("[MetaNum+] Core metanum.js must be loaded before metanum-plus.js");
  }

  // Optional with <script> tags (load metanum-parse.js after metanum.js and
  // before this file); always present under Node and in the bundles.
  var Parse =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-parse.js")
      : globalScope.MetaNumParse;

  var MAX_SAFE_INTEGER = 9007199254740991;
  var MAX_E = Math.log10(MAX_SAFE_INTEGER); // ~15.954589770191003
  var LOG10_E = Math.LOG10E;
  var LOG2_10 = Math.LOG2E * Math.LN10;
  var LN10 = Math.LN10;
  var LN2 = Math.LN2;

  var PLAIN_DECIMAL = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
  // Tier-0 spellings above the plain range: "E500", "E-400.5" (10^-400.5), "EE20.09", "E^6 21.32"
  var NUM_TOKEN = "\\d+(?:\\.\\d+)?(?:e[-+]?\\d+)?";
  var TIER0_E_REPEAT = new RegExp("^(-?)(E{1,3})(-?" + NUM_TOKEN + ")$");
  var TIER0_E_COUNT = new RegExp("^(-?)E\\^(\\d+) (" + NUM_TOKEN + ")$");
  function tryParseJSON(text) {
    try { return JSON.parse(text); } catch (e) { return null; }
  }

  function makeFlat(sign, eLayer, mag) {
    return new MetaNum(0, sign, eLayer, mag, null, _INTERNAL);
  }

  function makeTier1(core) {
    return new MetaNum(1, core.sign, Infinity, 0, core, _INTERNAL);
  }

  var _INTERNAL = {};
  var MetaNumExport; // the exported, callable MetaNum (set at the end of this file)
  var _theta0Cache = new Map();

  // K05 guard support: epsilonate(x, y) for y in (1, 2) is a marker strictly between x and
  // epsilonate(x, 2). Highest first: one ordinal row at level ω³, ω², ω or 1 with a base in
  // (10, 110); then 10{k}b for the highest arrow level k with 10{k}110 still below
  // epsilonate(x, 2); then (when epsilonate(x, 2) is a plain double, x up to about 2.1)
  // x·(ε₂/x)^t. The choice depends only on x, so each marker family is increasing in y.
  // Computing epsilonate(x, 2) takes up to about 12 ms for x in (1, 4) (x near 2.2), so the
  // fit is cached per x.
  var EPS_MARKER_LEVELS = [[1, 0, 0, 0, 1], [1, 0, 0, 1], [1, 0, 1], [1, 1]];
  var EPS_MARKER_MAX_ARROW = 30;
  var _epsilonFitCache = new Map();

  function _epsilonMarkerFit(x) {
    var key = x.toNumber();
    var fit = _epsilonFitCache.get(key);
    if (fit !== undefined) return fit;
    var hiCore;
    try {
      hiCore = toCore(x).epsilonate(new CoreMetaNum(2));
    } catch (e) {
      hiCore = null; // the core overflows the stack for x = 2 + 1 ulp (K02-like)
    }
    if (hiCore === null || hiCore.isNaN()) {
      // No bound to fit under: keep the ω³ marker this guard has always returned.
      fit = { level: EPS_MARKER_LEVELS[0], arrow: 0, hi: null };
      if (_epsilonFitCache.size >= 32) _epsilonFitCache.clear();
      _epsilonFitCache.set(key, fit);
      return fit;
    }
    fit = { level: null, arrow: 0, hi: fromCore(hiCore) };
    var i;
    // A marker's base stays below 110, so the 110 marker bounds the whole family.
    for (i = 0; i < EPS_MARKER_LEVELS.length && fit.level === null; i++) {
      if (new CoreMetaNum([[110], EPS_MARKER_LEVELS[i].slice()], 1, 0).lt(hiCore)) {
        fit.level = EPS_MARKER_LEVELS[i];
      }
    }
    for (i = EPS_MARKER_MAX_ARROW; i >= 1 && fit.level === null && fit.arrow === 0; i--) {
      if (CoreMetaNum.TEN.arrow(i)(110).lt(hiCore)) fit.arrow = i;
    }
    if (_epsilonFitCache.size >= 32) _epsilonFitCache.clear();
    _epsilonFitCache.set(key, fit);
    return fit;
  }

  // hyper_log(10)(k) fallback (roadmap finding 10). The core inverse bisects on a double
  // height and reports "stagnated" (NaN) for values that carry more structure than a double,
  // such as GGFF10 or GE100. For a value made of finite arrow levels the height follows
  // from x = 10{L}H (CoreMetaNum._arrowCoordinate) by the library's own rules:
  //   above L: 10{j+1}h = 10{j}(10{j+1}(h - 1)) and 10{j}t = 10^t for t <= 1, so
  //            h_{j+1} = 1 + heightOfNumber(j + 1, h_j) (the core's arrowHeightOfNumber);
  //   below L: 10{j}h_j = 10{j+1}h_{j+1} gives h_j = 10{j+1}(h_{j+1} - 1).
  // Returns null where it does not apply, and the core result stands.
  var ARROW_LOG_MAX_DESCENT = 200;

  function _heightOfNumber(level, y) {
    if (y < 10) return Math.log10(y);
    var t = Math.log10(y);
    for (var l = 2; l <= level; l++) {
      var next = 1 + _heightOfNumber(l, t);
      if (next === t) break;
      t = next;
    }
    return t;
  }

  function _arrowLogFallback(x, base, arrows) {
    if (!(x instanceof MetaNum) || x.sign !== 1) return null;
    var b = coerce(base), k = coerce(arrows);
    if (!b.eq(10) || k.tier !== 0 || k.eLayer !== 0 || k.sign !== 1) return null;
    var level = k.mag;
    if (!Number.isInteger(level) || level < 1) return null;
    var coord = CoreMetaNum._arrowCoordinate(toCore(x));
    if (!coord || !(coord.height >= 1) || !isFinite(coord.height)) return null;
    var L = coord.level, h;
    if (level === L) return MetaNum.from(coord.height);
    if (level > L) {
      h = coord.height;
      for (var j = L; j < level; j++) {
        var nh = 1 + _heightOfNumber(j + 1, h);
        if (nh === h) break;
        h = nh;
      }
      return MetaNum.from(h);
    }
    if (L - level > ARROW_LOG_MAX_DESCENT) return null;
    h = T_TEN.arrow(L)(coord.height - 1);
    for (var i = L - 1; i > level; i--) h = T_TEN.arrow(i)(h.sub(1));
    return h;
  }

  function normalizeFlat(sign, eLayer, mag) {
    if (isNaN(sign) || isNaN(mag) || isNaN(eLayer)) return T_NAN;
    if (sign === 0 || (eLayer === 0 && mag === 0)) return T_ZERO;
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
      if (mag > MAX_SAFE_INTEGER || mag < 1e-308) {
        return makeFlat(sgn, 1, Math.log10(mag));
      }
      return makeFlat(sgn, 0, mag);
    }
    while (eLayer > 1 && mag < MAX_E) {
      mag = Math.pow(10, mag);
      eLayer--;
    }
    if (eLayer === 1) {
      // Strictly below MAX_E: log10(2^53 − 1) and log10(2^53) are the same
      // double, so mag === MAX_E is a value above MAX_SAFE_INTEGER and must
      // stay E-form. Turning it into the plain 10^MAX_E = 9007199254740982
      // put 2^53 below 2^53 − 1.
      if (mag >= -308 && mag < MAX_E) {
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
        return makeTier1(new CoreMetaNum([[Math.log10(-mag), 2]], sgn < 0 ? -2 : 2, 0));
      }
      return makeFlat(sgn, 1, mag);
    }
    while (mag > MAX_SAFE_INTEGER) {
      mag = Math.log10(mag);
      eLayer++;
    }
    if (eLayer > MAX_SAFE_INTEGER) {
      return makeTier1(new CoreMetaNum([[mag, eLayer]], sgn, 0));
    }
    return makeFlat(sgn, eLayer, mag);
  }

  function fromCore(m) {
    if (m instanceof MetaNum) return m;
    if (!(m instanceof CoreMetaNum)) m = new CoreMetaNum(m);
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
          return normalizeFlat(m.sign === -2 ? -1 : 1, 1, -eVal);
        }
      }
    }
    return makeTier1(m);
  }

  function toCore(t) {
    if (t.tier === 1) return t.inner;
    if (isNaN(t.sign)) return CoreMetaNum.NaN.clone();
    if (t.sign === 0) return CoreMetaNum.ZERO.clone();
    if (!isFinite(t.mag)) {
      return t.sign < 0 ? CoreMetaNum.NEGATIVE_INFINITY.clone() : CoreMetaNum.POSITIVE_INFINITY.clone();
    }
    if (t.eLayer === 0) {
      return new CoreMetaNum(t.sign < 0 ? -t.mag : t.mag);
    }
    if (t.eLayer === 1) {
      if (t.mag < 0) {
        return new CoreMetaNum([[-t.mag, 1]], t.sign < 0 ? -2 : 2, 0);
      }
      return new CoreMetaNum([[t.mag, 1]], t.sign, 0);
    }
    return new CoreMetaNum([[t.mag, t.eLayer]], t.sign, 0);
  }

  function coerce(x) {
    if (x instanceof MetaNum) return x;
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
    return fromCore(x);
  }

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
    return m.sign === 1 && isFinite(m.layer) && (m.layer > 0 || m.array.length > 1 || m.array[0].length >= 3);
  }

  function isTinySubTier1(t) {
    if (t.tier !== 1) return false;
    return t.inner.sign === 2 || t.inner.sign === -2;
  }

  function isSubUnit(t) {
    if (t.tier === 0) {
      if (t.sign === 0 || isNaN(t.sign) || !isFinite(t.mag)) return false;
      if (t.eLayer === 0) return t.mag < 1;
      return t.eLayer === 1 && t.mag < 0;
    }
    return t.inner.sign === 2 || t.inner.sign === -2;
  }

  class MetaNum {
    constructor(input, input2, input3, input4, input5, tag) {
      if (tag === _INTERNAL) {
        this.tier = input;
        this.sign = input2;
        this.eLayer = input3;
        this.mag = input4;
        this.inner = input5;
        return;
      }
      if (input === undefined || input === null) {
        this.tier = 0;
        this.sign = 0;
        this.eLayer = 0;
        this.mag = 0;
        this.inner = null;
        return;
      }
      if (typeof input === "number" && input2 === undefined) {
        this.tier = 0;
        this.inner = null;
        if (input === 0) {
          this.sign = 0; this.eLayer = 0; this.mag = 0;
        } else if (isFinite(input)) {
          var ax = input < 0 ? -input : input;
          this.sign = input < 0 ? -1 : 1;
          if (ax >= 1e-308 && ax <= MAX_SAFE_INTEGER) {
            this.eLayer = 0; this.mag = ax;
          } else {
            this.eLayer = 1; this.mag = Math.log10(ax);
          }
        } else if (isNaN(input)) {
          this.sign = NaN; this.eLayer = 0; this.mag = NaN;
        } else {
          this.sign = input < 0 ? -1 : 1; this.eLayer = Infinity; this.mag = Infinity;
        }
        return;
      }
      var res =
        input instanceof MetaNum
          ? input
          : typeof input === "string" && input2 === undefined
            ? MetaNum.fromString(input) // same exact reading as fromString (plain decimals, Tier-0 E forms)
            : fromCore(input2 !== undefined ? new CoreMetaNum(input, input2, input3) : input);
      this.tier = res.tier;
      this.sign = res.sign;
      this.eLayer = res.eLayer;
      this.mag = res.mag;
      this.inner = res.inner ? res.inner.clone() : null;
    }

    static from(x) { return coerce(x); }
    static fromValue(x) { return new MetaNum(x); }
    static fromValue_noAlloc(x) { return x instanceof MetaNum ? x : coerce(x); }
    static fromCore(m) { return fromCore(m); }
    static fromMetaNum(m) { return fromCore(m); }
    static fromNumber(n) { return coerce(n); }
    static fromString(s) {
      if (typeof s === "string") {
        var t = s.trim();
        // A plain decimal is read as the double it names. The core stores a
        // value below 1 as its reciprocal, and 1/(1/x) is not always x, so the
        // detour through it changed about 7% of sub-unit doubles by one ulp.
        if (PLAIN_DECIMAL.test(t)) {
          var n = Number(t);
          // Finite and not an underflow: "1e-500" is 0 as a double but not as a MetaNum
          if (isFinite(n) && (n !== 0 || !/[1-9]/.test(t.replace(/[eE].*$/, "")))) return coerce(n);
        }
        // Tier-0 spellings written by toString(): "E<mag>", "EE<mag>", "E^n <mag>"
        var er = TIER0_E_REPEAT.exec(t), ec = er ? null : TIER0_E_COUNT.exec(t);
        if (er || ec) {
          var layers = er ? er[2].length : Number(ec[2]);
          var magE = Number(er ? er[3] : ec[3]);
          if (isFinite(magE) && layers >= 1 && (magE >= 0 || layers === 1)) {
            var flat = normalizeFlat((er || ec)[1] === "-" ? -1 : 1, layers, magE);
            // Only when the text is already in normal form; otherwise let the
            // core decide what it means.
            if (flat.tier === 0 && flat.eLayer === layers && flat.mag === magE) return flat;
          }
        }
      }
      return fromCore(CoreMetaNum.fromString(s));
    }
    static fromJSON(j) {
      var o = typeof j === "string" ? tryParseJSON(j) : j;
      // Sub-unit plain doubles as toJSON() writes them: { sign: ±1, array: [[v]] } with 0 < v < 1
      if (o && typeof o === "object" && !Array.isArray(o) && Array.isArray(o.array) && o.array.length === 1 &&
          Array.isArray(o.array[0]) && o.array[0].length === 1 && !o.layer &&
          typeof o.array[0][0] === "number" && o.array[0][0] > 0 && o.array[0][0] < 1 &&
          (o.sign === 1 || o.sign === -1)) {
        return coerce(o.sign * o.array[0][0]);
      }
      return fromCore(CoreMetaNum.fromJSON(j));
    }
    static fromObject(o) { return fromCore(CoreMetaNum.fromObject(o)); }
    static fromArray(a, s, l) { return fromCore(CoreMetaNum.fromArray(a, s, l)); }
    static fromBigInt(b) { return fromCore(CoreMetaNum.fromBigInt(b)); }
    // Lenient readers (metanum-parse.js): "1/…", "…⁻¹" and "…^-1" for a
    // reciprocal, and NaN rather than 0 for text that is not the notation.
    static fromBeaf(s) { return fromCore(Parse ? Parse.readBeaf(s) : CoreMetaNum.fromBeaf(s)); }
    static fromHyperE(s) { return fromCore(Parse ? Parse.readHyperE(s) : CoreMetaNum.fromHyperE(s)); }

    static fromComponents(sign, layer, mag) {
      return normalizeFlat(sign, layer, mag);
    }

    static fromMantissaExponent(m, e) {
      if (isNaN(m) || isNaN(e)) return T_NAN;
      if (m === 0) return T_ZERO;
      if (e >= -300 && e <= 300 && isFinite(m)) {
        var direct = m * Math.pow(10, e);
        if (isFinite(direct) && direct !== 0) return coerce(direct);
      }
      var sgn = m < 0 ? -1 : 1;
      var am = sgn < 0 ? -m : m;
      return normalizeFlat(sgn, 1, e + Math.log10(am));
    }

    toCore() { return toCore(this); }
    toMetaNum() { return toCore(this); }

    clone() {
      if (this.tier === 0) return makeFlat(this.sign, this.eLayer, this.mag);
      return makeTier1(this.inner.clone());
    }

    // ── Predicates ────────────────────────────────────────────────────────
    isNaN() { return this.tier === 0 ? isNaN(this.sign) : this.inner.isNaN(); }
    isNan() { return this.isNaN(); }
    isZero() {
      if (this.tier === 0) return this.sign === 0;
      var c = this.inner;
      return c.layer === 0 && c.array.length === 1 && c.array[0].length === 1 && c.array[0][0] === 0;
    }
    isFinite() { return this.tier === 0 ? isFinite(this.mag) && !isNaN(this.sign) : this.inner.isFinite(); }
    isInfinite() { return this.tier === 0 ? this.mag === Infinity : this.inner.isInfinite(); }
    isPositive() { return this.tier === 0 ? this.sign === 1 : this.inner.isPositive(); }
    isPos() { return this.isPositive(); }
    ispos() { return this.isPositive(); }
    isNegative() { return this.tier === 0 ? this.sign === -1 : this.inner.isNegative(); }
    isNeg() { return this.isNegative(); }
    isneg() { return this.isNegative(); }

    sgn() {
      if (this.tier === 0) return this.sign;
      if (this.inner.isNaN()) return NaN;
      if (this.inner.eq(CoreMetaNum.ZERO)) return 0;
      return this.inner.sign === 1 || this.inner.sign === 2 ? 1 : -1;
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
        return this.sign === -1 ? makeFlat(1, this.eLayer, this.mag) : this;
      }
      return fromCore(this.inner.abs());
    }
    absoluteValue() { return this.abs(); }

    neg() {
      if (this.tier === 0) {
        if (this.sign === 0 || isNaN(this.sign)) return this;
        return makeFlat(-this.sign, this.eLayer, this.mag);
      }
      return fromCore(this.inner.neg());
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
        return makeTier1(new CoreMetaNum([[this.mag, this.eLayer]], this.sign < 0 ? -2 : 2, 0));
      }
      return fromCore(this.inner.rec());
    }
    recip() { return this.rec(); }
    reciprocate() { return this.rec(); }

    // ── Comparison (with zero-alloc raw-number fast path) ─────────────────
    cmp(other) {
      if (typeof other === "number") {
        if (this.tier === 0) {
          if (isNaN(this.sign) || isNaN(other)) return NaN;
          if (other === 0) return this.sign;
          var oSgn = other < 0 ? -1 : 1;
          if (this.sign !== oSgn) return this.sign > oSgn ? 1 : -1;
          var oAbs = other < 0 ? -other : other;
          if (!isFinite(oAbs)) {
            if (!isFinite(this.mag)) return 0;
            return this.sign === 1 ? -1 : 1;
          }
          if (!isFinite(this.mag)) return this.sign === 1 ? 1 : -1;
          if (this.eLayer === 0) {
            if (this.mag === oAbs) return 0;
            var c0 = this.mag > oAbs ? 1 : -1;
            return this.sign === 1 ? c0 : -c0;
          }
          if (this.eLayer === 1) {
            var c1;
            if (oAbs >= 1e-308 && oAbs <= MAX_SAFE_INTEGER) {
              // A plain double. An E-form value lies outside the plain range on
              // one side or the other; comparing log10 instead made 2^53 equal
              // to 2^53 − 1 (same log10 as a double) while cmp(MetaNum) said >.
              c1 = this.mag < 0 ? -1 : 1;
            } else {
              var oE = Math.log10(oAbs);
              if (this.mag === oE) return 0;
              c1 = this.mag > oE ? 1 : -1;
            }
            return this.sign === 1 ? c1 : -c1;
          }
          return this.sign === 1 ? 1 : -1;
        }
        if (isHugeTier1(this) && isFinite(other)) return 1;
      }
      var o = coerce(other);
      if (this === o) return this.isNaN() ? NaN : 0;
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return NaN;
        if (this.sign !== o.sign) return this.sign > o.sign ? 1 : -1;
        if (this.sign === 0) return 0;
        var c = cmpPosFlat(this, o);
        return c === 0 ? 0 : this.sign === 1 ? c : -c;
      }
      if (this.tier === 0 && isHugeTier1(o) && this.isFinite()) return -1;
      if (o.tier === 0 && isHugeTier1(this) && o.isFinite()) return 1;
      return toCore(this).cmp(toCore(o));
    }
    compareTo(other) { return this.cmp(other); }
    eq(other) { return this.cmp(other) === 0; }
    equal(other) { return this.cmp(other) === 0; }
    equalsTo(other) { return this.cmp(other) === 0; }
    neq(other) { return this.cmp(other) !== 0; }
    notEqual(other) { return this.cmp(other) !== 0; }
    gt(other) { return this.cmp(other) === 1; }
    greaterThan(other) { return this.cmp(other) === 1; }
    gte(other) { var c = this.cmp(other); return c === 1 || c === 0; }
    greaterThanOrEqualTo(other) { return this.gte(other); }
    lt(other) { return this.cmp(other) === -1; }
    lessThan(other) { return this.cmp(other) === -1; }
    lte(other) { var c = this.cmp(other); return c === -1 || c === 0; }
    lessThanOrEqualTo(other) { return this.lte(other); }
    min(other) { var o = coerce(other); return this.cmp(o) <= 0 ? this : o; }
    minimum(other) { return this.min(other); }
    max(other) { var o = coerce(other); return this.cmp(o) >= 0 ? this : o; }
    maximum(other) { return this.max(other); }
    clamp(lo, hi) { return this.max(lo).min(hi); }
    clampMin(lo) { return this.max(lo); }
    clampMax(hi) { return this.min(hi); }
    cmpabs(other) { return this.abs().cmp(coerce(other).abs()); }
    minabs(other) { var o = coerce(other); return this.cmpabs(o) <= 0 ? this : o; }
    maxabs(other) { var o = coerce(other); return this.cmpabs(o) >= 0 ? this : o; }

    // ── Arithmetic (Tier-0 flat + zero-alloc raw-number + O(1) saturation) ──
    add(other) {
      // Zero-alloc raw-number fast path for plain & saturated Tier 0
      if (typeof other === "number") {
        if (other === 0) return this.isNaN() ? T_NAN : this;
        if (this.tier === 0 && isFinite(other) && isFinite(this.mag) && !isNaN(this.sign)) {
          if (this.sign === 0) return coerce(other);
          if (this.eLayer === 0) {
            var sum0 = (this.sign === 1 ? this.mag : -this.mag) + other;
            return coerce(sum0);
          }
          if (this.eLayer >= 2) return this;
          // eLayer === 1: if other is absorbed, return this with 0 allocations
          var oAbs = other < 0 ? -other : other;
          var oE = Math.log10(oAbs);
          if (this.mag - oE > MAX_E) return this;
        }
        if (isHugeTier1(this) && isFinite(other)) return this;
      }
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
        if (this.eLayer >= 2 || o.eLayer >= 2) {
          return cmpPosFlat(this, o) >= 0 ? this : o;
        }
        var eA = this.eLayer === 1 ? this.mag : Math.log10(this.mag);
        var eB = o.eLayer === 1 ? o.mag : Math.log10(o.mag);
        var aBig = eA >= eB;
        var hi = aBig ? eA : eB;
        var lo = aBig ? eB : eA;
        var diff = hi - lo;
        if (diff > MAX_E || hi > MAX_SAFE_INTEGER) return aBig ? this : o;
        return normalizeFlat(sgn, 1, hi + Math.log10(1 + Math.pow(10, -diff)));
      }
      if (this.tier === 0 && isHugeTier1(o) && this.isFinite()) return o;
      if (o.tier === 0 && isHugeTier1(this) && o.isFinite()) return this;
      if (this.tier === 1 && o.tier === 1 && isHugeTier1(this) && isHugeTier1(o)) {
        if (this === o) return this;
        return this.inner.cmp(o.inner) >= 0 ? this : o;
      }
      return fromCore(toCore(this).add(toCore(o)));
    }
    plus(other) { return this.add(other); }

    sub(other) {
      if (typeof other === "number") {
        if (other === 0) return this.isNaN() ? T_NAN : this;
        if (this.tier === 0 && isFinite(other) && isFinite(this.mag) && !isNaN(this.sign)) {
          if (this.sign === 0) return coerce(-other);
          if (this.eLayer === 0) {
            return coerce((this.sign === 1 ? this.mag : -this.mag) - other);
          }
          if (this.eLayer >= 2) return this;
          var oAbs = other < 0 ? -other : other;
          if (this.mag - Math.log10(oAbs) > MAX_E) return this;
        }
        if (isHugeTier1(this) && isFinite(other)) return this;
      }
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0) {
        if (isNaN(this.sign) || isNaN(o.sign)) return T_NAN;
        if (o.sign === 0) return this;
        if (this.sign === 0) return o.neg();
        if (this.sign !== o.sign) return this.add(o.neg());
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
      if (this.tier === 1 && o.tier === 1 && isHugeTier1(this) && isHugeTier1(o)) {
        if (this === o) return T_ZERO;
        var c1 = this.inner.cmp(o.inner);
        if (c1 === 0) return T_ZERO;
        return c1 > 0 ? this : o.neg();
      }
      return fromCore(toCore(this).sub(toCore(o)));
    }
    minus(other) { return this.sub(other); }

    mul(other) {
      // Zero-alloc raw-number fast path
      if (typeof other === "number") {
        if (other === 1) return this.isNaN() ? T_NAN : this;
        if (other === -1) return this.neg();
        if (other === 0) return this.isNaN() || this.isInfinite() ? T_NAN : T_ZERO;
        if (this.tier === 0 && isFinite(other) && isFinite(this.mag) && !isNaN(this.sign)) {
          if (this.sign === 0) return T_ZERO;
          var oSgn = other < 0 ? -1 : 1;
          var oAbs = other < 0 ? -other : other;
          var rSgn = this.sign * oSgn;
          if (this.eLayer === 0) {
            var p0 = this.mag * oAbs;
            if (p0 >= 1e-308 && p0 <= MAX_SAFE_INTEGER) return makeFlat(rSgn, 0, p0);
            return normalizeFlat(rSgn, 1, Math.log10(this.mag) + Math.log10(oAbs));
          }
          if (this.eLayer === 1) {
            return normalizeFlat(rSgn, 1, this.mag + Math.log10(oAbs));
          }
          if (this.eLayer >= 3) {
            return rSgn === this.sign ? this : makeFlat(rSgn, this.eLayer, this.mag);
          }
        }
        if (isHugeTier1(this) && isFinite(other)) {
          return other < 0 ? this.neg() : this;
        }
      }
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
        if (this.eLayer >= 3 || o.eLayer >= 3) {
          var dom = cmpPosFlat(this, o) >= 0 ? this : o;
          return dom.sign === resSign ? dom : makeFlat(resSign, dom.eLayer, dom.mag);
        }
        var logSum = this.abs().log10().add(o.abs().log10());
        var res = logSum.pow10();
        return resSign < 0 ? res.neg() : res;
      }
      // Exact huge * (1/huge) handling: a * (1/b) = a / b (fixes F100 * (1/F100) == 1!)
      var aSub = isSubUnit(this);
      var bSub = isSubUnit(o);
      if (aSub !== bSub) {
        return aSub ? o.div(this.rec()) : this.div(o.rec());
      }
      if (!aSub && !bSub) {
        if (this.tier === 0 && isHugeTier1(o) && this.isFinite() && this.sign !== 0) {
          return this.sign < 0 ? o.neg() : o;
        }
        if (o.tier === 0 && isHugeTier1(this) && o.isFinite() && o.sign !== 0) {
          return o.sign < 0 ? this.neg() : this;
        }
        if (this.tier === 1 && o.tier === 1 && isHugeTier1(this) && isHugeTier1(o)) {
          if (this === o) return this;
          return this.inner.cmp(o.inner) >= 0 ? this : o;
        }
      }
      return fromCore(toCore(this).mul(toCore(o)));
    }
    times(other) { return this.mul(other); }

    div(other) {
      if (typeof other === "number") {
        if (other === 1) return this.isNaN() ? T_NAN : this;
        if (other === -1) return this.neg();
        if (other === 0) return this.isZero() || this.isNaN() ? T_NAN : (this.isNegative() ? T_NEG_INF : T_POS_INF);
        if (this.tier === 0 && isFinite(other) && isFinite(this.mag) && !isNaN(this.sign)) {
          if (this.sign === 0) return T_ZERO;
          var oSgn = other < 0 ? -1 : 1;
          var oAbs = other < 0 ? -other : other;
          var rSgn = this.sign * oSgn;
          if (this.eLayer === 0) {
            var q0 = this.mag / oAbs;
            if (q0 >= 1e-308 && q0 <= MAX_SAFE_INTEGER) return makeFlat(rSgn, 0, q0);
            return normalizeFlat(rSgn, 1, Math.log10(this.mag) - Math.log10(oAbs));
          }
          if (this.eLayer === 1) {
            return normalizeFlat(rSgn, 1, this.mag - Math.log10(oAbs));
          }
        }
      }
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
        if (this.abs().eq(o.abs())) return resSign < 0 ? T_NEG_ONE : T_ONE;
        var logDiff = this.abs().log10().sub(o.abs().log10());
        var res = logDiff.pow10();
        return resSign < 0 ? res.neg() : res;
      }
      return fromCore(toCore(this).div(toCore(o)));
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
      return fromCore(this.inner.log10());
    }
    generalLogarithm() { return this.log10(); }

    pLog10() {
      if (this.isNaN()) return T_NAN;
      if (this.lte(0)) return T_ZERO;
      return this.log10();
    }

    absLog10() {
      if (this.isNaN()) return T_NAN;
      if (this.isZero()) return T_NEG_INF;
      return this.abs().log10();
    }

    ln() { return this.log10().mul(LN10); }
    naturalLogarithm() { return this.ln(); }

    log2() {
      if (this.tier === 0 && this.sign === 1 && this.eLayer === 0 && isFinite(this.mag)) {
        return coerce(Math.log2(this.mag));
      }
      return this.log10().mul(LOG2_10);
    }

    logBase(base) { return this.log10().div(coerce(base).log10()); }
    log(base) { return this.logBase(base); }
    logarithm(base) { return this.logBase(base); }

    pow10() {
      if (this.tier === 0) {
        if (isNaN(this.sign)) return T_NAN;
        if (this.sign === 0) return T_ONE;
        if (!isFinite(this.mag)) return this.sign < 0 ? T_ZERO : T_POS_INF;
        if (this.eLayer === 0) {
          return normalizeFlat(1, 1, this.sign < 0 ? -this.mag : this.mag);
        }
        if (this.sign < 0) {
          if (this.eLayer === 1 && this.mag <= MAX_E) {
            return normalizeFlat(1, 1, -Math.pow(10, this.mag));
          }
          return makeTier1(new CoreMetaNum([[this.mag, this.eLayer + 1]], 2, 0));
        }
        return normalizeFlat(1, this.eLayer + 1, this.mag);
      }
      return fromCore(CoreMetaNum.TEN.pow(this.inner));
    }

    exp() { return this.mul(LOG10_E).pow10(); }
    exponential() { return this.exp(); }

    pow(other) {
      if (typeof other === "number") {
        if (other === 0) return this.isNaN() ? T_NAN : T_ONE;
        if (other === 1) return this.isNaN() ? T_NAN : this;
        if (other === -1) return this.isZero() ? T_POS_INF : this.rec(); // 0^-1 = Infinity, as with an object exponent
        if (other === 2) return this.mul(this);
        if (this.tier === 0 && this.sign === 1 && isFinite(other) && isFinite(this.mag)) {
          if (this.eLayer === 0) {
            var pv = Math.pow(this.mag, other);
            if (isFinite(pv) && pv >= 1e-308 && pv <= MAX_SAFE_INTEGER) return makeFlat(1, 0, pv);
          } else if (this.eLayer === 1) {
            return normalizeFlat(1, 1, this.mag * other);
          }
        }
      }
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
      return fromCore(toCore(this).pow(toCore(o)));
    }
    toPower(other) { return this.pow(other); }
    pow_base(base) { return coerce(base).pow(this); }
    sqr() { return this.mul(this); }
    square() { return this.mul(this); }
    cube() { return this.pow(3); }
    sqrt() { return this.pow(0.5); }
    squareRoot() { return this.sqrt(); }
    cbrt() { return this.sign < 0 ? this.abs().pow(1 / 3).neg() : this.pow(1 / 3); }
    cubeRoot() { return this.cbrt(); }
    root(other) {
      var o = coerce(other);
      // A negative radicand follows the core: an odd integer degree gives the
      // negative real root (root(-8, 3) = -2), anything else NaN. pow(1/n)
      // alone sees a non-integer exponent and returned NaN for both.
      if (this.isNegative() || o.isZero()) return fromCore(toCore(this).root(toCore(o)));
      return this.pow(o.rec());
    }

    // ── Rounding & Modulo ─────────────────────────────────────────────────
    floor() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.floor(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return this.sign < 0 ? T_NEG_ONE : T_ZERO;
        return this;
      }
      return fromCore(this.inner.floor());
    }

    ceil() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.ceil(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return this.sign < 0 ? T_ZERO : T_ONE;
        return this;
      }
      return fromCore(this.inner.ceil());
    }
    ceiling() { return this.ceil(); }

    round() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.round(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return T_ZERO;
        return this;
      }
      return fromCore(this.inner.round());
    }

    trunc() {
      if (this.tier === 0) {
        if (isNaN(this.sign) || !isFinite(this.mag) || this.sign === 0) return this;
        if (this.eLayer === 0) return coerce(Math.trunc(this.sign < 0 ? -this.mag : this.mag));
        if (this.eLayer === 1 && this.mag < 0) return T_ZERO;
        return this;
      }
      return fromCore(this.inner.trunc());
    }

    mod(other) {
      var o = coerce(other);
      if (this.tier === 0 && o.tier === 0 && this.eLayer === 0 && o.eLayer === 0) {
        var a = this.toNumber(), b = o.toNumber();
        if (b === 0) return isNaN(a) ? T_NAN : T_ZERO; // x mod 0 = 0, as in the core
        return coerce(a % b);
      }
      return fromCore(toCore(this).mod(toCore(o)));
    }
    fmod(other) { return this.mod(other); }
    modular(other) { return this.mod(other); }

    // ── BreakEternity Trig & Hyperbolic Parity ────────────────────────────
    sin() {
      if (this.isNaN() || this.isInfinite()) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0) return coerce(Math.sin(this.toNumber()));
      return T_ZERO;
    }
    cos() {
      if (this.isNaN() || this.isInfinite()) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0) return coerce(Math.cos(this.toNumber()));
      return T_ZERO;
    }
    tan() {
      if (this.isNaN() || this.isInfinite()) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0) return coerce(Math.tan(this.toNumber()));
      return T_ZERO;
    }
    asin() { return coerce(Math.asin(this.toNumber())); }
    acos() { return coerce(Math.acos(this.toNumber())); }
    atan() {
      if (this.isNaN()) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0) return coerce(Math.atan(this.toNumber()));
      return coerce(this.sgn() * (Math.PI / 2));
    }
    sinh() {
      if (this.isNaN()) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 700) return coerce(Math.sinh(this.toNumber()));
      // Asymptotic: sinh(x) ≈ sgn(x) * 0.5 * e^|x|
      var res = this.abs().exp().mul(0.5);
      return this.isNegative() ? res.neg() : res;
    }
    cosh() {
      if (this.isNaN()) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 700) return coerce(Math.cosh(this.toNumber()));
      return this.abs().exp().mul(0.5);
    }
    tanh() {
      if (this.isNaN()) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 20) return coerce(Math.tanh(this.toNumber()));
      return coerce(this.sgn());
    }
    asinh() {
      if (this.isNaN()) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 1e150) return coerce(Math.asinh(this.toNumber()));
      var res = this.abs().ln().add(LN2);
      return this.isNegative() ? res.neg() : res;
    }
    acosh() {
      if (this.isNaN() || this.lt(1)) return T_NAN;
      if (this.tier === 0 && this.eLayer === 0 && this.mag < 1e150) return coerce(Math.acosh(this.toNumber()));
      return this.ln().add(LN2);
    }
    atanh() { return coerce(Math.atanh(this.toNumber())); }

    // ── Conversions ───────────────────────────────────────────────────────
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

    valueOf() { return this.toNumber(); }

    // Exact text: MetaNum.fromString(x.toString()) is x, to the last bit. It
    // never rounds; use format() / createFormatter() for display.
    toString() {
      if (this.tier === 0) {
        if (isNaN(this.sign)) return "NaN";
        if (this.sign === 0) return "0";
        if (!isFinite(this.mag)) return this.sign < 0 ? "-Infinity" : "Infinity";
        var neg = this.sign < 0 ? "-" : "";
        var text;
        if (this.eLayer === 0) text = neg + String(this.mag);
        else if (this.eLayer <= 3) text = neg + "EEE".slice(0, this.eLayer) + String(this.mag);
        else text = neg + "E^" + this.eLayer + " " + String(this.mag);
        var back = MetaNum.fromString(text);
        if (back.tier === 0 && back.sign === this.sign && back.eLayer === this.eLayer && back.mag === this.mag) return text;
        // Not in normal form (built by hand): the canonical codec spelling
        return "M0:" + this.sign + ":" + this.eLayer + ":" + this.mag;
      }
      return this.inner.toExactString();
    }
    // The base MetaNum spelling, rounded to 6-8 significant digits.
    toRoundedString() { return toCore(this).toString(); }

    toJSON() {
      // A plain double below 1 is written as itself. The core form holds its
      // reciprocal, which does not always invert back to the same double.
      if (this.tier === 0 && this.eLayer === 0 && this.sign !== 0 && !isNaN(this.sign) &&
          this.mag < 1 && CoreMetaNum.serializeMode === 0) {
        return { sign: this.sign, array: [[this.mag]], layer: 0 };
      }
      if (CoreMetaNum.serializeMode !== 0) return this.toString();
      return toCore(this).toJSON();
    }

    // ── Guarded hyperop overrides (resolving K01, K02, K04, K05 in MetaNum+) ──
    arrow(arrows) {
      var self = this;
      var lev = coerce(arrows);
      if (self.eq(1) && lev.gte(1)) {
        return function (y) {
          var oy = coerce(y);
          if (oy.isNaN() || oy.isNegative()) return T_NAN;
          return T_ONE;
        };
      }
      // Fast-path fractional arrow(L)(y) with theta0 memoization + megaLog acceleration
      if (
        typeof arrows === "number" &&
        isFinite(arrows) &&
        arrows >= 1 &&
        arrows < 20 &&
        !Number.isInteger(arrows) &&
        self.tier === 0 &&
        self.sign === 1 &&
        self.eLayer === 0 &&
        self.mag > 1 &&
        typeof MetaNumExport.megaLog === "function"
      ) {
        var nLev = Math.floor(arrows);
        var frac = arrows - nLev;
        var lev1 = nLev + 1;
        return function (y) {
          var oy = coerce(y);
          if (oy.isNaN() || oy.isNegative()) return T_NAN;
          if (oy.isZero()) return T_ONE;
          if (oy.eq(1)) return self;
          if (oy.tier === 0 && oy.sign === 1 && oy.eLayer === 0 && oy.mag > 1) {
            var cacheKey = self.mag + "|" + nLev + "|" + oy.mag;
            var theta0 = _theta0Cache.get(cacheKey);
            if (theta0 === undefined) {
              var target = self.arrow(nLev)(oy);
              if (target.eq(self)) {
                theta0 = 1;
              } else {
                var solved = MetaNumExport.megaLog(target, self, lev1);
                theta0 = solved.isNaN() ? NaN : solved.toNumber();
              }
              if (isFinite(theta0) && theta0 > 0) {
                if (_theta0Cache.size >= 64) _theta0Cache.clear();
                _theta0Cache.set(cacheKey, theta0);
              }
            }
            if (isFinite(theta0) && theta0 > 0) {
              var theta = theta0 * Math.pow(oy.mag / theta0, frac);
              return self.arrow(lev1)(theta);
            }
          }
          return fromCore(toCore(self).arrow(toCore(lev))(toCore(oy)));
        };
      }
      var fn = toCore(self).arrow(toCore(lev));
      return function (y) {
        return fromCore(fn(toCore(coerce(y))));
      };
    }

    aperiote(y) {
      var oy = coerce(y);
      if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
      return fromCore(toCore(this).aperiote(toCore(oy)));
    }

    expande(y) {
      var oy = coerce(y);
      if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
      var raw = fromCore(toCore(this).expande(toCore(oy)));
      // K01 guard: upstream expande(4, 2.5) collapses to 10; fall back to successor iteration
      if (this.gt(2) && oy.gt(1) && !oy.isInteger() && raw.lte(10)) {
        var m = Math.floor(oy.toNumber());
        var f = oy.toNumber() - m;
        var acc = this.pow(f);
        for (var i = 0; i < Math.min(m, 10); i++) acc = this.aperiote(acc);
        return acc;
      }
      return raw;
    }

    megote(y) {
      var oy = coerce(y);
      if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
      // K02 guard: fractional base in (2, 3) overflows call stack in upstream _hyperopFromOrdinalRaw
      if (!this.isInteger() && this.gt(2) && this.lt(3)) {
        return fromCore(toCore(this.ceil()).megote(toCore(oy)));
      }
      return fromCore(toCore(this).megote(toCore(oy)));
    }

    epsilonate(y) {
      var oy = coerce(y);
      if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
      // K05 guard: upstream epsilonate(x, y) for y in (1, 2) collides with y+1
      if (oy.gt(1) && oy.lt(2)) {
        // Distinct monotone marker between epsilonate(x, 1) = x and epsilonate(x, 2):
        // one row at level ω³ with a base in (10, 110). epsilonate(x, 2) only clears
        // that row from x = 3.01 up, so for x in (1, 4) _epsilonMarkerFit picks a lower one.
        var t = oy.toNumber() - 1;
        var level = EPS_MARKER_LEVELS[0];
        if (this.gt(1) && this.lt(4)) {
          var fit = _epsilonMarkerFit(this);
          if (fit.arrow > 0) return T_TEN.arrow(fit.arrow)(10 + t * 100);
          if (fit.level === null) return this.mul(fit.hi.div(this).pow(t));
          level = fit.level;
        }
        return fromCore(new CoreMetaNum([[10 + t * 100], level.slice()], 1, 0));
      }
      return fromCore(toCore(this).epsilonate(toCore(oy)));
    }

    // Same as the core hyper_log, except that a NaN from base 10 at a whole arrow level is
    // retried through the arrow coordinate (_arrowLogFallback). Diagnostics objects pass through.
    hyper_log(base) {
      var self = this;
      var inner = toCore(self).hyper_log(base instanceof MetaNum ? toCore(base) : base);
      return function (arrows, options) {
        var res = wrapResult(inner(arrows instanceof MetaNum ? toCore(arrows) : arrows, options));
        if (res instanceof MetaNum && res.isNaN()) {
          var alt = _arrowLogFallback(self, base, arrows);
          if (alt !== null) return alt;
        }
        return res;
      };
    }
  }

  // ── Curried hyperop methods (arrow, hyper_log, hyper_root) ──────────────
  function wrapResult(val) {
    if (val instanceof CoreMetaNum) return fromCore(val);
    if (typeof val === "function") {
      return function () {
        var coreArgs = new Array(arguments.length);
        for (var i = 0; i < arguments.length; i++) {
          var a = arguments[i];
          coreArgs[i] = a instanceof MetaNum ? toCore(a) : a;
        }
        return wrapResult(val.apply(this, coreArgs));
      };
    }
    return val;
  }

  // Auto-forward all remaining ~420 prototype methods from CoreMetaNum
  var coreProtoKeys = Object.keys(CoreMetaNum.prototype);
  for (var ki = 0; ki < coreProtoKeys.length; ki++) {
    var key = coreProtoKeys[ki];
    if (key === "constructor" || key in MetaNum.prototype) continue;
    (function (methodName) {
      MetaNum.prototype[methodName] = function () {
        var coreSelf = toCore(this);
        var coreArgs = new Array(arguments.length);
        for (var j = 0; j < arguments.length; j++) {
          var a = arguments[j];
          coreArgs[j] = a instanceof MetaNum ? toCore(a) : a;
        }
        return wrapResult(coreSelf[methodName].apply(coreSelf, coreArgs));
      };
    })(key);
  }

  // ── Constants ───────────────────────────────────────────────────────────
  var T_ZERO = new MetaNum(0, 0, 0, 0, null, _INTERNAL);
  var T_ONE = new MetaNum(0, 1, 0, 1, null, _INTERNAL);
  var T_NEG_ONE = new MetaNum(0, -1, 0, 1, null, _INTERNAL);
  var T_TWO = new MetaNum(0, 1, 0, 2, null, _INTERNAL);
  var T_TEN = new MetaNum(0, 1, 0, 10, null, _INTERNAL);
  var T_NAN = new MetaNum(0, NaN, 0, NaN, null, _INTERNAL);
  var T_POS_INF = new MetaNum(0, 1, Infinity, Infinity, null, _INTERNAL);
  var T_NEG_INF = new MetaNum(0, -1, Infinity, Infinity, null, _INTERNAL);

  MetaNum.ZERO = T_ZERO;
  MetaNum.ONE = T_ONE;
  MetaNum.NEGATIVE_ONE = T_NEG_ONE;
  MetaNum.TWO = T_TWO;
  MetaNum.TEN = T_TEN;
  MetaNum.NaN = T_NAN;
  MetaNum.POSITIVE_INFINITY = T_POS_INF;
  MetaNum.NEGATIVE_INFINITY = T_NEG_INF;
  MetaNum.infinity = T_POS_INF;

  // Forward static constants and static methods from CoreMetaNum
  var coreStaticKeys = Object.keys(CoreMetaNum);
  for (var si = 0; si < coreStaticKeys.length; si++) {
    var sk = coreStaticKeys[si];
    if (sk in MetaNum) continue;
    var sv = CoreMetaNum[sk];
    if (sv instanceof CoreMetaNum) {
      MetaNum[sk] = fromCore(sv);
    } else if (typeof sv === "function") {
      (function (staticName) {
        MetaNum[staticName] = function () {
          var coreArgs = new Array(arguments.length);
          for (var j = 0; j < arguments.length; j++) {
            var a = arguments[j];
            coreArgs[j] = a instanceof MetaNum ? toCore(a) : a;
          }
          return wrapResult(CoreMetaNum[staticName].apply(CoreMetaNum, coreArgs));
        };
      })(sk);
    } else {
      MetaNum[sk] = sv;
    }
  }

  MetaNum.hyper_log = function (x, base, arrows, options) {
    var res = wrapResult(CoreMetaNum.hyper_log(x instanceof MetaNum ? toCore(x) : x,
      base instanceof MetaNum ? toCore(base) : base, arrows instanceof MetaNum ? toCore(arrows) : arrows, options));
    if (res instanceof MetaNum && res.isNaN()) {
      var alt = _arrowLogFallback(coerce(x), base, arrows);
      if (alt !== null) return alt;
    }
    return res;
  };

  // Fast static wrappers for Tier-0 parity methods
  var fastStatics = [
    "isPos", "isNeg", "isInt", "isNan", "isZero", "sgn", "recip", "fmod",
    "log2", "pLog10", "absLog10", "pow10", "pow_base", "sqr", "square", "trunc",
    "clamp", "clampMin", "clampMax", "cmpabs", "minabs", "maxabs",
    "sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh"
  ];
  for (var fi = 0; fi < fastStatics.length; fi++) {
    (function (fnName) {
      MetaNum[fnName] = function (x) {
        var args = new Array(arguments.length - 1);
        for (var j = 1; j < arguments.length; j++) args[j - 1] = arguments[j];
        return coerce(x)[fnName].apply(coerce(x), args);
      };
    })(fastStatics[fi]);
  }

  MetaNum.Core = CoreMetaNum;
  MetaNum.PLUS_VERSION = "0.2.0";

  // Callable without `new`, like core MetaNum: MetaNum(10) and new MetaNum(10) are the same.
  // A class constructor throws when called, so the export is a plain function that builds
  // the class. It shares the class's prototype (instanceof, x.constructor) and statics.
  // Code in this file keeps using the class directly, so internal construction pays nothing.
  // Statics that other modules attach later (MetaNum.megaLog, ...) land on the export only:
  // read them through MetaNumExport. Do not put the export on the class's prototype chain;
  // it holds ~600 statics (a dictionary-mode object), and every instanceof MetaNum in this
  // file then leaves V8's fast path (measured: plain add and mul twice as slow).
  var MetaNumClass = MetaNum;
  MetaNumExport = function MetaNum(input, input2, input3, input4, input5) {
    return new MetaNumClass(input, input2, input3, input4, input5);
  };
  MetaNumExport.prototype = MetaNumClass.prototype;
  Object.defineProperty(MetaNumClass.prototype, "constructor", {
    value: MetaNumExport, writable: true, configurable: true
  });
  Object.getOwnPropertyNames(MetaNumClass).forEach(function (key) {
    if (key === "length" || key === "name" || key === "prototype") return;
    Object.defineProperty(MetaNumExport, key, Object.getOwnPropertyDescriptor(MetaNumClass, key));
  });
  MetaNumExport.TierNum = MetaNumExport; // backwards-compat alias

  if (typeof module !== "undefined" && module.exports) {
    module.exports = MetaNumExport;
  } else {
    globalScope.MetaNum = MetaNumExport;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
