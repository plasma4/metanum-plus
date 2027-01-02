/**
 * break_eternity.js compatibility for MetaNum+.
 *
 *   const Decimal = require("metanum-plus/compat");   // Node
 *   <script src="dist/metanum-plus.min.js"></script>
 *   <script src="metanum-compat.js"></script>           // browser: window.Decimal
 *
 * Meant for games moving off break_eternity.js (Incremental Mass Rewritten,
 * DodecaDragons and the many games built from the same templates). `Decimal` is
 * the MetaNum+ class itself (`Decimal === MetaNum`), so every MetaNum+ method
 * keeps working, values beyond break_eternity's range (above F(9e15)) still work,
 * and nothing is wrapped per operation.
 *
 * What loading it adds:
 *   - break_eternity's fields and names: x.layer (MetaNum+'s eLayer), x.m / x.e / x.s,
 *     x.mantissa / x.exponent, the dZero … dNumberMax constants, aliases such as
 *     subtract, multiply, dividedBy, reciprocal, compare, equals, lngamma, and the
 *     fromDecimal / fromComponents_noNormalize / efficiencyOfPurchase helpers.
 *   - break_eternity's text: toString() / toJSON() / valueOf() write "1.5e500",
 *     "ee1000", "(e^7)1234" (what break_eternity saves), and toFixed /
 *     toExponential / toPrecision / toStringWithDecimalPlaces round as it does.
 *     Every one of those spellings reads back with new Decimal(text).
 *
 * What loading it changes. These five follow break_eternity from then on, for
 * MetaNum+ code on the same page too, because Decimal and MetaNum are one class:
 *   - toString() / toJSON() / valueOf(): break_eternity's text (above) instead of
 *     MetaNum+'s exact text. x.toMetaNumString() still gives the exact form.
 *   - x.iteratedlog(base, times) and Decimal.iteratedlog(x, base, times): a single
 *     argument is the base, as in break_eternity, not the count.
 *   - sumGeometricSeries / sumArithmeticSeries: the 4th argument is the number already
 *     owned (break_eternity, OmegaNum, and MetaNum's own afford* functions), not the
 *     index the sum starts from.
 *   - tetrate / iteratedexp / pentate default to height 2, as in break_eternity.
 *   - tetrate / slog / layeradd / iteratedlog with fractional heights use
 *     break_eternity 2.x's smooth "critical section" interpolation (tables ported
 *     from break_eternity.js 2.2.2, MIT). Set Decimal.linearTetration = true for the
 *     linear rule 10^^h = 10^^floor(h) applied to 10^frac(h), which is what MetaNum
 *     uses and what older break_eternity builds (Incremental Mass Rewritten's) did.
 *     Each of those methods also takes break_eternity's trailing `linear` argument.
 *
 * Known differences that remain (see docs/break-eternity-compat.md):
 *   - x/0 is Infinity (break_eternity: NaN). Bugs in some old break_eternity copies
 *     (floor/ceil of negatives truncating, pow of a negative base with a fractional
 *     exponent dropping the sign, log10(0) as "(e^NaN)NaN") are not copied.
 *   - Plain-number results are correctly rounded; break_eternity's are often a few
 *     ulps off (11^2 = 121.00000000000006). Game thresholds can amplify that.
 *   - MetaNum+ keeps values down to 1e-308 on layer 0 (break_eternity moves below
 *     1/9e15 to layer 1), so x.layer differs for tiny values.
 *   - Results can be shared objects (constants, or the receiver for x.pow(1)).
 *     Writing x.sign / x.layer / x.mag is fine on a value you built with
 *     new Decimal(...), not on a result you did not copy.
 */
(function (globalScope) {
  "use strict";

  var MetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-plus.js")
      : globalScope.MetaNum;
  if (!MetaNum) throw new Error("[MetaNum+ compat] Load metanum-plus before metanum-compat.js");

  if (!MetaNum.breakEternityCompat) install(MetaNum);

  function install(D) {
    // Incremental Mass Rewritten and others ask for x.constructor.name === "Decimal"
    Object.defineProperty(D, "name", { value: "Decimal", configurable: true });
    var P = D.prototype;
    var MAX_ES_IN_A_ROW = 5;
    var nativeToString = P.toString;
    var nativeIteratedlog = P.iteratedlog;
    var nativeSumGeometric = D.sumGeometricSeries;
    var nativeSumArithmetic = D.sumArithmeticSeries;
    var nativeTetrate = P.tetrate;
    var nativePentate = P.pentate;
    var nativeSlog = P.slog;
    var nativeLayeradd = P.layeradd;

    function d(x) { return x instanceof D ? x : new D(x); }
    function define(obj, name, desc) {
      desc.configurable = true;
      Object.defineProperty(obj, name, desc);
    }
    function alias(name, target) {
      if (!(name in P)) P[name] = P[target];
      if (!(name in D)) D[name] = function (x, y, z) { return d(x)[target](y, z); };
    }
    function powerOf10(e) { return Number("1e" + e); }
    function decimalPlaces(value, places) {
      var len = places + 1;
      var numDigits = Math.ceil(Math.log10(Math.abs(value)));
      var rounded = Math.round(value * Math.pow(10, len - numDigits)) * Math.pow(10, numDigits - len);
      return parseFloat(rounded.toFixed(Math.max(len - numDigits, 0)));
    }

    // ── Fields ──────────────────────────────────────────────────────────────
    // x.max(NaN) is x, and NaN.max(x) is NaN. clamp() stays NaN for a NaN bound, as in MetaNum+
    var nativeClamp = P.clamp;
    define(P, "clamp", { writable: true, value: function (lo, hi) { return d(lo).isNaN() || d(hi).isNaN() ? new D(NaN) : nativeClamp.call(this, lo, hi); } });
    ["max", "min", "clampMax", "clampMin"].forEach(function (name) {
      var native = P[name];
      define(P, name, { writable: true, value: function (other) { other = d(other); return other.isNaN() ? this : native.call(this, other); } });
      D[name] = function (a, b) { return d(a)[name](b); };
    });

    define(P, "layer", {
      get: function () { return this.eLayer; },
      set: function (v) { this.eLayer = v; }
    });
    define(P, "s", {
      get: function () { return this.sign; },
      set: function (v) { this.sign = v; }
    });
    define(P, "m", {
      get: function () {
        if (this.sign === 0) return 0;
        if (this.layer === 0) {
          var exp = Math.floor(Math.log10(this.mag));
          var man = this.mag === 5e-324 ? 5 : this.mag / powerOf10(exp);
          return this.sign * man;
        }
        if (this.layer === 1) return this.sign * Math.pow(10, this.mag - Math.floor(this.mag));
        return this.sign;
      },
      set: function (v) {
        if (this.layer <= 2) this.fromMantissaExponent(v, this.e);
        else if (Math.sign(v) === 0) this.fromComponents(0, 0, 0);
        else this.fromComponents(Math.sign(v), this.layer, this.mag);
      }
    });
    define(P, "e", {
      get: function () {
        if (this.sign === 0) return 0;
        if (this.layer === 0) return Math.floor(Math.log10(this.mag));
        if (this.layer === 1) return Math.floor(this.mag);
        if (this.layer === 2) return Math.floor(Math.sign(this.mag) * Math.pow(10, Math.abs(this.mag)));
        return this.mag * Number.POSITIVE_INFINITY;
      },
      set: function (v) { this.fromMantissaExponent(this.m, v); }
    });
    define(P, "mantissa", { get: function () { return this.m; }, set: function (v) { this.m = v; } });
    define(P, "exponent", { get: function () { return this.e; }, set: function (v) { this.e = v; } });

    // ── Text ────────────────────────────────────────────────────────────────
    // break_eternity's formats for values in its range; MetaNum+'s exact text above it.
    function inRange(x) { return x.tier === 0; }
    P.toMetaNumString = nativeToString;
    // 1/x for x = 10^…^m with 2 or more E's: MetaNum+ holds it above Tier 0;
    // break_eternity writes it with a negative top exponent ("eee-371.7").
    function smallTowerText(x, places) {
      if (x.tier !== 1 || (x.inner.sign !== 2 && x.inner.sign !== -2)) return null;
      var r = x.abs().rec();
      if (r.tier !== 0 || r.eLayer < 2) return null;
      var mag = places === undefined ? String(r.mag) : decimalPlaces(r.mag, places);
      var sgn = x.inner.sign < 0 ? "-" : "";
      return sgn + (r.eLayer <= MAX_ES_IN_A_ROW ? "e".repeat(r.eLayer) : "(e^" + r.eLayer + ")") + "-" + mag;
    }
    P.toString = function () {
      if (!inRange(this)) return smallTowerText(this) || nativeToString.call(this);
      if (isNaN(this.layer) || isNaN(this.sign) || isNaN(this.mag)) return "NaN";
      if (this.mag === Infinity || this.layer === Infinity) return this.sign === 1 ? "Infinity" : "-Infinity";
      if (this.layer === 0) {
        if ((this.mag < 1e21 && this.mag > 1e-7) || this.mag === 0) return (this.sign * this.mag).toString();
        return this.m + "e" + this.e;
      }
      if (this.layer === 1) return this.m + "e" + this.e;
      if (this.layer <= MAX_ES_IN_A_ROW) return (this.sign === -1 ? "-" : "") + "e".repeat(this.layer) + this.mag;
      return (this.sign === -1 ? "-" : "") + "(e^" + this.layer + ")" + this.mag;
    };
    P.toJSON = function () { return this.toString(); };
    P.valueOf = function () { return this.toString(); };
    P.toStringWithDecimalPlaces = function (places) {
      if (!inRange(this)) return smallTowerText(this, places) || nativeToString.call(this);
      if (isNaN(this.layer) || isNaN(this.sign) || isNaN(this.mag)) return "NaN";
      if (this.layer === 0) {
        if ((this.mag < 1e21 && this.mag > 1e-7) || this.mag === 0) return (this.sign * this.mag).toFixed(places);
        return decimalPlaces(this.m, places) + "e" + decimalPlaces(this.e, places);
      }
      if (this.layer === 1) return decimalPlaces(this.m, places) + "e" + decimalPlaces(this.e, places);
      if (this.layer <= MAX_ES_IN_A_ROW) {
        return (this.sign === -1 ? "-" : "") + "e".repeat(this.layer) + decimalPlaces(this.mag, places);
      }
      return (this.sign === -1 ? "-" : "") + "(e^" + this.layer + ")" + decimalPlaces(this.mag, places);
    };
    P.toExponential = function (places) {
      if (this.layer === 0) return (this.sign * this.mag).toExponential(places);
      return this.toStringWithDecimalPlaces(places);
    };
    P.toFixed = function (places) {
      if (this.layer === 0) return (this.sign * this.mag).toFixed(places);
      return this.toStringWithDecimalPlaces(places);
    };
    P.toPrecision = function (places) {
      if (this.e <= -7) return this.toExponential(places - 1);
      if (places > this.e) return this.toFixed(places - this.exponent - 1);
      return this.toExponential(places - 1);
    };
    P.mantissaWithDecimalPlaces = function (places) {
      if (isNaN(this.m)) return NaN;
      if (this.m === 0) return 0;
      return decimalPlaces(this.m, places);
    };
    P.magnitudeWithDecimalPlaces = function (places) {
      if (isNaN(this.mag)) return NaN;
      if (this.mag === 0) return 0;
      return decimalPlaces(this.mag, places);
    };

    // ── Names ───────────────────────────────────────────────────────────────
    alias("negated", "neg");
    alias("subtract", "sub");
    alias("multiply", "mul");
    alias("divideBy", "div");
    alias("dividedBy", "div");
    alias("reciprocal", "rec");
    alias("modulo", "mod");
    alias("compare", "cmp");
    alias("equals", "eq");
    alias("notEquals", "neq");
    alias("compare_tolerance", "cmp_tolerance");
    alias("equals_tolerance", "eq_tolerance");
    alias("notEquals_tolerance", "neq_tolerance");
    if (!("lngamma" in P)) P.lngamma = function () { return this.gamma().ln(); };
    if (!("lngamma" in D)) D.lngamma = function (x) { return d(x).lngamma(); };
    if (!("sign" in D)) D.sign = function (x) { return d(x).sgn(); };

    D.fromDecimal = function (x) { return d(x).clone(); };
    D.fromComponents_noNormalize = function (sign, layer, mag) {
      var x = new D(0);
      x.sign = sign; x.eLayer = layer; x.mag = mag;
      return x;
    };
    D.fromMantissaExponent_noNormalize = function (m, e) { return D.fromMantissaExponent(m, e); };
    // Instance forms that overwrite the receiver and return it.
    function assign(target, src) {
      target.tier = src.tier; target.sign = src.sign; target.eLayer = src.eLayer;
      target.mag = src.mag; target.inner = src.inner;
      return target;
    }
    P.fromComponents = function (s, l, m) { return assign(this, D.fromComponents(s, l, m)); };
    P.fromComponents_noNormalize = function (s, l, m) {
      this.tier = 0; this.inner = undefined; this.sign = s; this.eLayer = l; this.mag = m;
      return this;
    };
    P.fromMantissaExponent = function (m, e) { return assign(this, D.fromMantissaExponent(m, e)); };
    P.fromMantissaExponent_noNormalize = P.fromMantissaExponent;
    P.fromDecimal = function (x) { return assign(this, d(x)); };
    P.fromNumber = function (n) { return assign(this, D.fromNumber(n)); };
    P.fromString = function (s) { return assign(this, D.fromString(s)); };
    P.fromValue = function (v) { return assign(this, d(v)); };

    D.dZero = D.ZERO;
    D.dOne = D.ONE;
    D.dNegOne = D.NEGATIVE_ONE;
    D.dTwo = D.TWO;
    D.dTen = D.TEN;
    D.dNaN = D.NaN;
    D.dInf = D.POSITIVE_INFINITY;
    D.dNegInf = D.NEGATIVE_INFINITY;
    D.dNumberMax = D.fromNumber(Number.MAX_VALUE);
    D.dNumberMin = D.fromNumber(Number.MIN_VALUE);
    D.dLayerSafeMax = D.fromComponents(1, Number.MAX_SAFE_INTEGER, Math.log10(9e15));
    D.dLayerSafeMin = D.fromComponents(1, Number.MAX_SAFE_INTEGER, -Math.log10(9e15));
    D.dLayerMax = D.fromComponents(1, Number.MAX_VALUE, Math.log10(9e15));
    D.dLayerMin = D.fromComponents(1, Number.MAX_VALUE, -Math.log10(9e15));

    // ── Fractional heights ──────────────────────────────────────────────────
    // break_eternity 2.x (and builds from about 2022 on, such as DodecaDragons')
    // interpolates tetration between whole heights with a table, the "critical
    // section"; MetaNum, and older break_eternity builds such as Incremental Mass
    // Rewritten's, use the linear rule 10^^h = 10^^floor(h) of 10^frac(h). Whole
    // heights agree. Decimal.linearTetration = true selects the linear rule for every
    // call; a call's own `linear` argument (break_eternity's) wins over it.
    // The port covers bases above e^(1/e) and values of at least 1; anything else
    // uses MetaNum's rule.
    // From break_eternity.js 2.2.2 (MIT, Patashu and contributors), as in its source:
    // tetration and slog for heights in [0, 1] at bases 2, e, 3, …, 10, sampled every 0.1.
    // Background: https://github.com/Patashu/break_eternity.js/issues/22
    var CRITICAL_HEADERS = [2, Math.E, 3, 4, 5, 6, 7, 8, 9, 10];
    var CRITICAL_TETR = [
      [1, 1.0891180521811203, 1.1789767925673957, 1.2701455431742086, 1.3632090180450092, 1.4587818160364217, 1.5575237916251419, 1.6601571006859253, 1.767485818836978, 1.8804192098842727, 2],
      [1, 1.1121114330934079, 1.231038924931609, 1.3583836963111375, 1.4960519303993531, 1.6463542337511945, 1.8121385357018724, 1.996971324618307, 2.2053895545527546, 2.4432574483385254, 2.718281828459045],
      [1, 1.1187738849693603, 1.2464963939368214, 1.38527004705667, 1.5376664685821402, 1.7068895236551784, 1.897001227148399, 2.1132403089001035, 2.362480153784171, 2.6539010333870774, 3],
      [1, 1.1367350847096405, 1.2889510672956703, 1.4606478703324786, 1.6570295196661111, 1.8850062585672889, 2.1539465047453485, 2.476829779693097, 2.872061932789197, 3.3664204535587183, 4],
      [1, 1.1494592900767588, 1.319708228183931, 1.5166291280087583, 1.748171114438024, 2.0253263297298045, 2.3636668498288547, 2.7858359149579424, 3.3257226212448145, 4.035730287722532, 5],
      [1, 1.159225940787673, 1.343712473580932, 1.5611293155111927, 1.8221199554561318, 2.14183924486326, 2.542468319282638, 3.0574682501653316, 3.7390572020926873, 4.6719550537360774, 6],
      [1, 1.1670905356972596, 1.3632807444991446, 1.5979222279405536, 1.8842640123816674, 2.2416069644878687, 2.69893426559423, 3.3012632110403577, 4.121250340630164, 5.281493033448316, 7],
      [1, 1.1736630594087796, 1.379783782386201, 1.6292821855668218, 1.9378971836180754, 2.3289975651071977, 2.8384347394720835, 3.5232708454565906, 4.478242031114584, 5.868592169644505, 8],
      [1, 1.1793017514670474, 1.394054150657457, 1.65664127441059, 1.985170999970283, 2.4069682290577457, 2.9647310119960752, 3.7278665320924946, 4.814462547283592, 6.436522247411611, 9],
      [1, 1.1840100246247336, 1.4061375836156955, 1.6802272208863964, 2.026757028388619, 2.4770056063449646, 3.080525271755482, 3.9191964192627284, 5.135152840833187, 6.989961179534715, 10]
    ];
    var CRITICAL_SLOG = [
      [-1, -0.9194161097107025, -0.8335625019330468, -0.7425599821143978, -0.6466611521029437, -0.5462617907227869, -0.4419033816638769, -0.3342645487554494, -0.224140440909962, -0.11241087890006762, 0],
      [-1, -0.90603157029014, -0.80786507256596, -0.7064666939634, -0.60294836853664, -0.49849837513117, -0.39430303318768, -0.29147201034755, -0.19097820800866, -0.09361896280296, 0],
      [-1, -0.9021579584316141, -0.8005762598234203, -0.6964780623319391, -0.5911906810998454, -0.486050182576545, -0.3823089430815083, -0.28106046722897615, -0.1831906535795894, -0.08935809204418144, 0],
      [-1, -0.8917227442365535, -0.781258746326964, -0.6705130326902455, -0.5612813129406509, -0.4551067709033134, -0.35319256652135966, -0.2563741554088552, -0.1651412821106526, -0.0796919581982668, 0],
      [-1, -0.8843387974366064, -0.7678744063886243, -0.6529563724510552, -0.5415870994657841, -0.4352842206588936, -0.33504449124791424, -0.24138853420685147, -0.15445285440944467, -0.07409659641336663, 0],
      [-1, -0.8786709358426346, -0.7577735191184886, -0.6399546189952064, -0.527284921869926, -0.4211627631006314, -0.3223479611761232, -0.23107655627789858, -0.1472057700818259, -0.07035171210706326, 0],
      [-1, -0.8740862815291583, -0.7497032990976209, -0.6297119746181752, -0.5161838335958787, -0.41036238255751956, -0.31277212146489963, -0.2233976621705518, -0.1418697367979619, -0.06762117662323441, 0],
      [-1, -0.8702632331800649, -0.7430366914122081, -0.6213373075161548, -0.5072025698095242, -0.40171437727184167, -0.30517930701410456, -0.21736343968190863, -0.137710238299109, -0.06550774483471955, 0],
      [-1, -0.8670016295947213, -0.7373984232432306, -0.6143173985094293, -0.49973884395492807, -0.394584953527678, -0.2989649949848695, -0.21245647317021688, -0.13434688362382652, -0.0638072667348083, 0],
      [-1, -0.8641642839543857, -0.732534623168535, -0.6083127477059322, -0.4934049257184696, -0.3885773075899922, -0.29376029055315767, -0.2083678561173622, -0.13155653399373268, -0.062401588652553186, 0]
    ];

    var ETA = 1.444667861009766; // e^(1/e): below it, towers converge
    D.linearTetration = false;
    function linearFor(flag) { return flag === undefined ? D.linearTetration === true : !!flag; }
    function plainHeight(h) {
      if (typeof h === "number") return h;
      var x = d(h);
      return x.tier === 0 && x.layer === 0 ? x.sign * x.mag : NaN;
    }
    function portable(base) { return base.tier === 0 && base.gt(ETA) && base.isFinite(); }

    function criticalSection(base, height, grid) {
      height *= 10;
      if (height < 0) height = 0;
      if (height > 10) height = 10;
      if (base < 2) base = 2;
      if (base > 10) base = 10;
      var lower = 0, upper = 0;
      for (var i = 0; i < CRITICAL_HEADERS.length; ++i) {
        if (CRITICAL_HEADERS[i] == base) {
          lower = grid[i][Math.floor(height)];
          upper = grid[i][Math.ceil(height)];
          break;
        } else if (CRITICAL_HEADERS[i] < base && CRITICAL_HEADERS[i + 1] > base) {
          var basefrac = (base - CRITICAL_HEADERS[i]) / (CRITICAL_HEADERS[i + 1] - CRITICAL_HEADERS[i]);
          lower = grid[i][Math.floor(height)] * (1 - basefrac) + grid[i + 1][Math.floor(height)] * basefrac;
          upper = grid[i][Math.ceil(height)] * (1 - basefrac) + grid[i + 1][Math.ceil(height)] * basefrac;
          break;
        }
      }
      var frac = height - Math.floor(height);
      if (lower <= 0 || upper <= 0) return lower * (1 - frac) + upper * frac;
      return Math.pow(base, Math.log(lower) / Math.log(base) * (1 - frac) + Math.log(upper) / Math.log(base) * frac);
    }
    function slogCriticalNumber(base, height) {
      return base > 10 ? height - 1 : criticalSection(base, height, CRITICAL_SLOG);
    }

    // base^…^payload, n times (whole n), as break_eternity iterates it.
    function powerTower(base, n, payload) {
      if (base.eq(10) && payload.tier === 0 && payload.sign >= 0) return nativeTetrate.call(base, n, payload);
      for (var i = 0; i < n; ++i) {
        payload = base.pow(payload);
        if (!isFinite(payload.layer) || !isFinite(payload.mag)) return payload;
        if (payload.layer - base.layer > 3) return D.fromComponents(payload.sign, payload.layer + (n - i - 1), payload.mag);
        if (i > 1e4) return payload;
      }
      return payload;
    }
    // Tetration to a height of at least 0 (break_eternity's tetrate, base above e^(1/e)).
    function tetrateCritical(base, height, payload) {
      var whole = Math.trunc(height), frac = height - whole;
      if (frac !== 0) {
        if (payload.eq(1)) {
          if (base.gt(10)) payload = base.pow(frac);
          else {
            payload = D.fromNumber(criticalSection(base.toNumber(), frac, CRITICAL_TETR));
            if (base.lt(2)) payload = payload.sub(1).mul(base.sub(1)).add(1);
          }
        } else {
          payload = layeraddCritical(payload, frac, base); // (null far below 1)
          if (payload === null) return null;
        }
      }
      return powerTower(base, whole, payload);
    }
    function slogInternalCritical(x, base) {
      var result = 0;
      var copy = x;
      if (copy.layer - base.layer > 3) {
        var layerloss = copy.layer - base.layer - 3;
        result += layerloss;
        copy = D.fromComponents(copy.sign, copy.layer - layerloss, copy.mag);
      }
      for (var i = 0; i < 100; ++i) {
        if (copy.lt(0)) {
          copy = base.pow(copy);
          result -= 1;
        } else if (copy.lte(1)) {
          return result + slogCriticalNumber(base.toNumber(), copy.toNumber());
        } else {
          result += 1;
          copy = copy.log(base);
        }
      }
      return result;
    }
    // break_eternity's slog: the table estimate, then `iterations` steps of a search
    // that makes it the inverse of tetrateCritical.
    function slogCritical(x, base, iterations) {
      var stepSize = 1e-3, changedOnce = false, previouslyRose = false;
      var result = slogInternalCritical(x, base);
      for (var i = 1; i < iterations; ++i) {
        // Just above 1 the search can step below 0, where base^^h is log(base^^(h + 1)).
        // Stopping there kept the overshoot (slog(1.458, 1e500) was -0.0017, not 0.0003).
        var back = result >= 0 ? tetrateCritical(base, result, D.ONE)
          : result >= -1 ? tetrateCritical(base, result + 1, D.ONE).log(base) : null;
        if (back === null) break;
        var rose = back.gt(x);
        if (i > 1 && previouslyRose !== rose) changedOnce = true;
        previouslyRose = rose;
        stepSize = changedOnce ? stepSize / 2 : stepSize * 2;
        stepSize = Math.abs(stepSize) * (rose ? -1 : 1);
        result += stepSize;
        if (stepSize === 0) break;
      }
      return result;
    }
    // x moved by diff on its slog scale; null where the port does not apply.
    function layeraddCritical(x, diff, base) {
      if (x.tier !== 0) return null;
      var lifted = x, dAdj = diff;
      for (var lift = 0; lift < 2 && lifted.lt(1); lift++) {
        lifted = base.pow(lifted);
        dAdj -= 1;
      }
      if (!lifted.gte(1) || lifted.tier !== 0) return null;
      var slogdest = slogCritical(lifted, base, 100) + dAdj;
      if (slogdest >= 0) return tetrateCritical(base, slogdest, D.ONE);
      if (!isFinite(slogdest)) return D.NaN;
      if (slogdest >= -1) {
        var t1 = tetrateCritical(base, slogdest + 1, D.ONE);
        return t1 === null ? null : t1.log(base);
      }
      var t2 = slogdest + 2 >= 0 ? tetrateCritical(base, slogdest + 2, D.ONE) : null;
      return t2 === null ? null : t2.log(base).log(base);
    }

    // ── Argument conventions (and the fractional-height port) ──────────────
    P.tetrate = P.tetr = function (height, payload, linear) {
      if (height === undefined) height = 2;
      var h = plainHeight(height);
      if (!linearFor(linear) && h >= 0 && h !== Math.floor(h) && isFinite(h) && portable(this)) {
        var r = tetrateCritical(this, h, payload === undefined ? D.ONE : d(payload));
        if (r !== null) return r;
      }
      return nativeTetrate.call(this, height, payload);
    };
    P.iteratedexp = function (height, payload, linear) { return this.tetrate(height, payload, linear); };
    D.tetrate = D.tetr = function (x, height, payload, linear) { return d(x).tetrate(height, payload, linear); };
    D.iteratedexp = D.tetrate;

    P.slog = function (base, iterations, linear) {
      var b = d(base === undefined ? 10 : base);
      if (!linearFor(linear) && portable(b) && this.tier === 0 && this.gte(1)) {
        return D.fromNumber(slogCritical(this, b, iterations === undefined ? 100 : iterations));
      }
      return nativeSlog.call(this, base);
    };
    D.slog = function (x, base, iterations, linear) { return d(x).slog(base, iterations, linear); };

    P.layeradd = function (diff, base, linear) {
      var n = plainHeight(diff), b = d(base === undefined ? 10 : base);
      if (!linearFor(linear) && isFinite(n) && n !== Math.floor(n) && portable(b)) {
        var whole = Math.trunc(n);
        var start = whole === 0 ? this : nativeLayeradd.call(this, whole, b);
        var r = start.gte(1) ? layeraddCritical(start, n - whole, b) : layeraddCritical(this, n, b);
        if (r !== null) return r;
      }
      return nativeLayeradd.call(this, diff, base);
    };
    P.layeradd10 = function (diff, linear) { return this.layeradd(diff, 10, linear); };
    D.layeradd = function (x, diff, base, linear) { return d(x).layeradd(diff, base, linear); };
    D.layeradd10 = function (x, diff, linear) { return d(x).layeradd(diff, 10, linear); };

    P.iteratedlog = function (base, times, linear) {
      if (base === undefined) base = 10;
      if (times === undefined) times = 1;
      var n = plainHeight(times), b = d(base);
      if (!linearFor(linear) && n > 0 && isFinite(n) && n !== Math.floor(n) && portable(b)) {
        var whole = Math.trunc(n);
        var start = whole === 0 ? this : nativeIteratedlog.call(this, b, whole);
        var r = start.gte(1) ? layeraddCritical(start, -(n - whole), b) : layeraddCritical(this, -n, b);
        if (r !== null) return r;
      }
      return nativeIteratedlog.call(this, base, times);
    };
    D.iteratedlog = function (x, base, times, linear) { return d(x).iteratedlog(base, times, linear); };

    // break_eternity's lambertw(principal); MetaNum's is lambertw(tolerance, principal).
    var nativeLambertw = P.lambertw;
    P.lambertw = function (tol, principal) {
      return typeof tol === "boolean" ? nativeLambertw.call(this, undefined, tol) : nativeLambertw.call(this, tol, principal);
    };
    D.lambertw = function (x, tol, principal) { return d(x).lambertw(tol, principal); };

    P.pentate = P.pent = function (height) {
      return nativePentate.call(this, height === undefined ? 2 : height);
    };
    D.pentate = D.pent = function (x, height) { return d(x).pentate(height); };

    // Cost of numItems more when currentOwned are already owned.
    D.sumGeometricSeries = function (numItems, priceStart, priceRatio, currentOwned) {
      var r = d(priceRatio);
      var start = currentOwned === undefined ? d(priceStart) : d(priceStart).mul(r.pow(currentOwned));
      return nativeSumGeometric(numItems, start, r);
    };
    D.sumArithmeticSeries = function (numItems, priceStart, priceAdd, currentOwned) {
      var add = d(priceAdd);
      var start = currentOwned === undefined ? d(priceStart) : d(priceStart).add(add.mul(currentOwned));
      return nativeSumArithmetic(numItems, start, add);
    };
    // MetaNum returns the exact count, or NaN when it cannot be checked (a count
    // beyond 2^53). break_eternity returns its closed-form estimate there; a NaN
    // would end up in the save, so do the same.
    var nativeAffordGeometric = D.affordGeometricSeries;
    D.affordGeometricSeries = function (resourcesAvailable, priceStart, priceRatio, currentOwned) {
      var res = d(resourcesAvailable), r = d(priceRatio);
      var est = null;
      if (!res.isNaN() && res.gte(0) && r.gt(1)) {
        var first = d(priceStart).mul(r.pow(currentOwned === undefined ? 0 : currentOwned));
        est = res.mul(r.sub(1)).div(first).add(1).log10().div(r.log10()).floor();
        if (est.isNaN()) est = null;
        // A count past 2^53 cannot be checked one item at a time; skip the search.
        else if (est.gte(Number.MAX_SAFE_INTEGER)) return est;
      }
      var n = nativeAffordGeometric(resourcesAvailable, priceStart, priceRatio, currentOwned);
      if (!n.isNaN() || est === null) return n;
      return est.max(0);
    };
    D.efficiencyOfPurchase = function (cost, currentRpS, deltaRpS) {
      cost = d(cost);
      return cost.div(currentRpS).add(cost.div(deltaRpS));
    };

    // ── Lenient object input ────────────────────────────────────────────────
    // break_eternity reads a { sign, layer, mag } object (a Decimal copied with
    // Object.assign or JSON) as that value and any other object as 0. MetaNum
    // throws for both. Games rely on the silent 0: DodecaDragons multiplies by a
    // variable one tick before assigning it, when the name still resolves to the
    // DOM element with that id.
    D.setForeignObjectReader(function (obj) {
      if ("sign" in obj && "layer" in obj && "mag" in obj) {
        return D.fromComponents(Number(obj.sign), Number(obj.layer), Number(obj.mag));
      }
      return D.ZERO;
    });

    // Not enumerable, like the methods of break_eternity's class: games walk a number with `for (k in x)`
    Object.keys(D.prototype).forEach(function (key) { Object.defineProperty(D.prototype, key, { enumerable: false }); });

    D.breakEternityCompat = true;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = MetaNum;
  else if (globalScope) globalScope.Decimal = MetaNum;
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this);
