/*!
 * MetaNum+ (Unified 2-Tier MetaNum Engine)
 * Based on MetaNum (https://github.com/dlsdl/metanum) by dlsdl,
 * with substantial contributions from Pixel5222, MarchBeta2087, and zwork.
 * License: MIT | Minimum JS target: ES2015 (ES6)
 */
"use strict";
var MetaNum = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __commonJS = (cb, mod) => function __require2() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };

  // format-metanum.js
  var require_format_metanum = __commonJS({
    "format-metanum.js"(exports, module) {
      var MetaNum = typeof MetaNum !== "undefined" ? MetaNum : typeof __require === "function" ? require_metanum() : void 0;
      var FORMAT_DEBUG = 0;
      var MULTI_TOKEN_CAP = 64;
      var singleDepth = 0;
      var fullChainMode = false;
      var FORMAT_OPTIONS2 = {
        smallNotationUseE: true,
        //true/false
        smallNotationThreshold: 3,
        //0~9
        decimalPlaces: 3,
        //0~9
        decimalThreshold: 3,
        //0~15
        useCommas: true,
        //true/false
        sciThreshold: 9,
        //0~15
        sciDecimalPlaces: 3,
        //0~9
        sciDecimalThreshold: 4,
        //0~15
        gradualDecimals: true,
        //true, false, or a function (digits of β, sciDecimalPlaces) => decimals of α
        gradualPlain: false,
        //true/false: 1,234.57, 12,345.7, 123,457 instead of no decimals from 10^decimalThreshold on (MetaNum+: true)
        gradualEpsilon: false,
        //true/false: gradualDecimals in front of ε as well (MetaNum+: true)
        gradualLetters: false,
        //true/false: gradualDecimals in front of F and later letters as well (MetaNum+: true)
        singleLetterDigits: 3,
        //0~9
        repeatLetterThreshold: 3,
        //2~9
        multiLetterDigits: 3,
        //0~9
        multiLetterRepeatThreshold: 3,
        //2~9
        multiLetterLimit: 4,
        //2~9
        epsilonDecimalPlaces: 6,
        //0~9
        rounding: "default",
        //"floor", "round" or "ceil", of the value: the floor of -1.5 is -2.
        //"default" is "round", but numbers shown without decimals are cut (1,234 for 1234.9)
        significantDigits: 0,
        //0~15: above 0, this many digits in all replace the decimal places above
        layerStyle: "symbols"
        //"symbols" (!2.000Aa4) or "epsilon" (4.000ε1) for levels past the letters, or "omega" (1.000ω4),
        //or a function (value, digits, letterDigits) that writes the levels from ω+1 up to ω^ω. It is asked
        //with letterDigits for every value first, and gives null there for the usual text
        //for every level from ω+1 up, in place of stacked names too (MetaNum+: "omega")
      };
      [["sciSignificantDigits", "sciDecimalPlaces"], ["epsilonSignificantDigits", "epsilonDecimalPlaces"]].forEach(function(names) {
        Object.defineProperty(FORMAT_OPTIONS2, names[0], {
          get: /* @__PURE__ */ __name(function() {
            return FORMAT_OPTIONS2[names[1]];
          }, "get"),
          set: /* @__PURE__ */ __name(function(value) {
            FORMAT_OPTIONS2[names[1]] = value;
          }, "set")
        });
      });
      function commaFormat(num) {
        if (!FORMAT_OPTIONS2.useCommas) {
          let n2 = typeof num === "number" ? num : num.toNumber ? num.toNumber() : Number(num);
          if (isNaN(n2) || !isFinite(n2)) return "NaN";
          return String(Math.floor(n2));
        }
        if (num === null || num === void 0) return "NaN";
        let n = typeof num === "number" ? num : num.toNumber ? num.toNumber() : Number(num);
        if (isNaN(n) || !isFinite(n)) return "NaN";
        if (n < 1e-3) return "0";
        let init = n.toString();
        let portions = init.split(".");
        portions[0] = portions[0].replace(/(\d)(?=(\d\d\d)+(?!\d))/g, "$1,");
        return portions[0];
      }
      __name(commaFormat, "commaFormat");
      function roundDecimals2(n, places, mode, digits, noise) {
        let size = /* @__PURE__ */ __name(function(x) {
          return x > 0 ? Math.floor(Math.log10(x) + 1e-15) : 0;
        }, "size");
        if (digits > 0) places = Math.min(100, Math.max(0, digits - 1 - size(n)));
        let text = n.toFixed(places), unit = Math.pow(10, places), scaled = n * unit;
        if ((mode === "floor" || mode === "ceil") && scaled < Number.MAX_SAFE_INTEGER) {
          let whole = Math.round(scaled);
          let tol = Math.min(0.01, (noise || 3e-14) * scaled);
          if (Math.abs(scaled - whole) > tol) whole = mode === "floor" ? Math.floor(scaled) : Math.ceil(scaled);
          text = (whole / unit).toFixed(places);
        }
        if (digits > 0 && places > 0 && size(Number(text)) > size(n)) text = Number(text).toFixed(places - 1);
        return text;
      }
      __name(roundDecimals2, "roundDecimals");
      var roundingNoise = 3e-14;
      var roundingFlipped = false;
      function roundingMode() {
        let mode = FORMAT_OPTIONS2.rounding;
        if (mode !== "floor" && mode !== "ceil") return "round";
        return mode === "floor" !== roundingFlipped ? "floor" : "ceil";
      }
      __name(roundingMode, "roundingMode");
      function flipped(write) {
        roundingFlipped = !roundingFlipped;
        try {
          return write();
        } finally {
          roundingFlipped = !roundingFlipped;
        }
      }
      __name(flipped, "flipped");
      function regularFormat(num, precision, plain) {
        if (num === null || num === void 0) return "NaN";
        let n = typeof num === "number" ? num : num.toNumber ? num.toNumber() : Number(num);
        if (isNaN(n) || !isFinite(n)) return "NaN";
        let mode = roundingMode();
        if (n < 1e-3 && mode === "round") return 0 .toFixed(precision);
        if (precision === 0 && FORMAT_OPTIONS2.rounding === "default" && (plain || !FORMAT_OPTIONS2.gradualLetters)) mode = "floor";
        let fmt = roundDecimals2(n, precision, mode, precision > 0 ? FORMAT_OPTIONS2.significantDigits : 0, roundingNoise);
        if (FORMAT_OPTIONS2.useCommas) {
          let parts = fmt.split(".");
          parts[0] = parts[0].replace(/(\d)(?=(\d\d\d)+(?!\d))/g, "$1,");
          fmt = parts.join(".");
        }
        return fmt;
      }
      __name(regularFormat, "regularFormat");
      function plainText(n, more) {
        if (FORMAT_OPTIONS2.gradualPlain && FORMAT_OPTIONS2.gradualDecimals && FORMAT_OPTIONS2.decimalThreshold > 0 && n % 1) {
          let size = String(Math.floor(n)).length, first = Math.max(3, FORMAT_OPTIONS2.decimalThreshold);
          for (let digits = size; digits > first && digits <= FORMAT_OPTIONS2.sciThreshold; digits++) {
            let places = gradualPlaces(digits, FORMAT_OPTIONS2.decimalPlaces | 0, first, "plain");
            if (places <= 0 && digits === size) break;
            if (digits > size) return regularFormat(Math.pow(10, size), Math.max(0, places), true);
            let shown2 = regularFormat(n, places, true);
            if (Number(shown2.replace(/,/g, "")) < Math.pow(10, digits)) return shown2;
          }
        }
        let whole = FORMAT_OPTIONS2.decimalThreshold > 0 ? Math.pow(10, Math.max(3, FORMAT_OPTIONS2.decimalThreshold)) : Infinity;
        let text = regularFormat(n, n >= whole ? 0 : FORMAT_OPTIONS2.decimalPlaces + more, true), shown = Number(text.replace(/,/g, ""));
        if (shown >= Math.pow(10, Math.max(3, FORMAT_OPTIONS2.sciThreshold))) return formatR0Arg(shown, 3);
        return n < whole && shown >= whole ? regularFormat(shown, 0, true) : text;
      }
      __name(plainText, "plainText");
      function gradualPlaces(digits, places, from, kind) {
        if (typeof FORMAT_OPTIONS2.gradualDecimals === "function") return FORMAT_OPTIONS2.gradualDecimals(digits, places, kind);
        return FORMAT_OPTIONS2.gradualDecimals && digits > from ? Math.max(0, places - (digits - from)) : places;
      }
      __name(gradualPlaces, "gradualPlaces");
      function metaPolarize(r0, num) {
        if (FORMAT_DEBUG >= 1) console.log("metaPolarize input:", JSON.stringify(r0));
        if (r0.length === 0) r0 = [0];
        let highest = 0;
        for (let i = r0.length - 1; i >= 1; i--) {
          if (r0[i] > 0) {
            highest = i;
            break;
          }
        }
        if (highest === 0) {
          let bottom2 = r0[0];
          let top2 = 0;
          let height2 = 0;
          if (bottom2 >= 10) {
            let logVal = Math.log10(bottom2);
            bottom2 = Math.pow(10, logVal - Math.floor(logVal));
            top2 = Math.floor(logVal);
            height2 = 1;
          }
          if (FORMAT_DEBUG >= 1) console.log("metaPolarize simple:", { bottom: bottom2, top: top2, height: height2, repeat: 1 });
          return { bottom: bottom2, top: top2, height: height2, repeat: 1 };
        }
        let value = r0[0];
        let eCount = r0[1] || 0;
        let eClimbExtra = 0;
        while (value >= 10) {
          value = Math.log10(value);
          eClimbExtra++;
        }
        eCount += eClimbExtra;
        let fArg;
        if (value >= 1) {
          fArg = eCount + Math.log10(value);
        } else {
          fArg = eCount + value - 1;
          if (fArg < 1) fArg = eCount + Math.log10(Math.pow(10, value));
        }
        if (highest === 1) {
          let bottom2 = value;
          let top2 = eCount;
          let height2 = 1;
          let repeat2 = eCount;
          if (top2 >= 2) {
            height2 = 2;
            if (bottom2 < 1) {
              bottom2 = Math.pow(10, bottom2);
            }
            top2 = Math.floor(top2);
            repeat2 = 1;
          } else {
            bottom2 = Math.pow(10, bottom2 - Math.floor(bottom2));
            top2 = Math.floor(top2);
          }
          if (FORMAT_DEBUG >= 1) console.log("metaPolarize E level:", { bottom: bottom2, top: top2, height: height2, repeat: repeat2 });
          return { bottom: bottom2, top: top2, height: height2, repeat: repeat2 };
        }
        let levelArg = fArg;
        let eOps = r0[1] || 0;
        let canCompute = false;
        if (eOps > 0) {
          let eVal = r0[0];
          canCompute = true;
          for (let i = 0; i < eOps; i++) {
            eVal = Math.pow(10, eVal);
            if (!isFinite(eVal) || eVal > 1e308) {
              canCompute = false;
              break;
            }
          }
          if (canCompute) {
            levelArg = eVal;
          }
        }
        let height = highest;
        let repeat = r0[highest] || 0;
        if (canCompute) {
          let bottom2 = 1;
          let top2 = levelArg;
          if (FORMAT_DEBUG >= 1) console.log("metaPolarize computable:", { bottom: bottom2, top: top2, height, repeat });
          return { bottom: bottom2, top: top2, height, repeat };
        }
        let all8 = r0[0] === 1e10;
        for (let i = 2; i < highest && all8; i++) {
          if ((r0[i] || 0) !== 8) all8 = false;
        }
        if (all8) {
          let bottom2 = 1;
          let top2 = 10;
          if (r0[highest] === 8) {
            height = highest + 1;
            repeat = 1;
          } else {
            repeat = 1 + repeat;
          }
          if (FORMAT_DEBUG >= 1) console.log("metaPolarize all-8s:", { bottom: bottom2, top: top2, height, repeat });
          return { bottom: bottom2, top: top2, height, repeat };
        }
        if (eOps > 0) {
          for (let lv = 2; lv < highest; lv++) {
            let cnt = r0[lv] || 0;
            let climbExtra2 = 0;
            while (levelArg >= 10) {
              levelArg = Math.log10(levelArg);
              climbExtra2++;
            }
            cnt += climbExtra2;
            levelArg = cnt + Math.log10(Math.max(levelArg, 1));
          }
        }
        if (highest === 2 && eOps > 0) {
          repeat += 1;
        }
        let climbExtra = 0;
        let argVal = levelArg;
        while (argVal >= 10) {
          argVal = Math.log10(argVal);
          climbExtra++;
        }
        let totalRepeat = repeat + climbExtra;
        let bottom;
        if (argVal < 1) {
          bottom = Math.pow(10, argVal);
        } else {
          bottom = argVal;
        }
        let top = Math.floor(levelArg);
        if (FORMAT_DEBUG >= 1) console.log("metaPolarize high level:", { bottom, top, height, repeat: totalRepeat, levelArg, climbExtra });
        return { bottom, top, height, repeat: totalRepeat };
      }
      __name(metaPolarize, "metaPolarize");
      function letterName(height) {
        if (height < 1) return "E";
        if (height <= 22) {
          return String.fromCharCode(68 + height);
        }
        let n = height - 23;
        let digits = 2;
        let rangeSize = 26 * 26;
        let offset = 0;
        while (n >= offset + rangeSize) {
          offset += rangeSize;
          digits++;
          rangeSize *= 26;
        }
        n -= offset;
        let result = "";
        let divisor = Math.pow(26, digits - 1);
        for (let i = 0; i < digits; i++) {
          let digit = Math.floor(n / divisor);
          n %= divisor;
          divisor /= 26;
          if (i === 0) {
            result += String.fromCharCode(65 + digit);
          } else {
            result += String.fromCharCode(97 + digit);
          }
        }
        return result;
      }
      __name(letterName, "letterName");
      function letterTokenOf(height) {
        let plain = letterName(height);
        let limit = Math.max(2, FORMAT_OPTIONS2.multiLetterLimit | 0);
        if (plain.length <= limit) return { sym: "", letter: plain, arg: 0, mant: null };
        let expo = plain.length - 1;
        if (expo >= 1 && expo <= 22) {
          return { sym: "!", letter: letterName(expo), arg: expo, mant: 1, useBeta: true };
        }
        let mant = plain.charCodeAt(0) - 64;
        for (let i = 1; i < plain.length; i++) {
          mant += (plain.charCodeAt(i) - 97) * Math.pow(10, -i);
        }
        if (mant < 2) mant = 2;
        if (mant >= 10) mant = 9 + (mant - 10) / 170;
        return { sym: "!", letter: "Aa", arg: expo, mant };
      }
      __name(letterTokenOf, "letterTokenOf");
      function emitLetterToken(tok, alphaStr, betaStr, precision) {
        if (!tok.sym) return alphaStr + tok.letter + betaStr;
        let a = tok.mant === null || tok.mant === void 0 ? alphaStr : regularFormat(tok.mant, precision);
        if (tok.useBeta) return tok.sym + a + tok.letter + betaStr;
        return tok.sym + a + tok.letter + formatR0Arg(tok.arg, precision);
      }
      __name(emitLetterToken, "emitLetterToken");
      var SYMBOLS = "!@#$%&~<>?";
      function symbolName2(layer) {
        if (layer <= 0) return "";
        if (layer <= SYMBOLS.length) return SYMBOLS[layer - 1];
        return "";
      }
      __name(symbolName2, "symbolName");
      function snapCoeffsToGrid(coeffs) {
        let r = (coeffs || []).slice();
        for (let i = 0; i < r.length; i++) {
          let c = r[i];
          if (typeof c !== "number" || !isFinite(c) || c < 0) {
            r[i] = 0;
            continue;
          }
          c = Math.round(c);
          let bound = i === r.length - 1 ? 26 : 25;
          if (c <= bound) {
            r[i] = c;
            continue;
          }
          for (let j = 0; j <= i; j++) r[j] = 0;
          if (i === r.length - 1) r.push(1);
          else r[i + 1] = (r[i + 1] || 0) + 1;
        }
        while (r.length > 1 && r[r.length - 1] === 0) r.pop();
        if (r.length === 0) r = [1];
        return r;
      }
      __name(snapCoeffsToGrid, "snapCoeffsToGrid");
      function getOrdinalLetter(ordRows) {
        if (!ordRows || ordRows.length === 0) return null;
        let allTwoElement = true;
        for (let i = 0; i < ordRows.length; i++) {
          if (ordRows[i].length !== 2) {
            allTwoElement = false;
            break;
          }
        }
        if (allTwoElement) {
          return "Aa";
        }
        let tokens = [];
        for (let i = ordRows.length - 1; i >= 0; i--) {
          let row = ordRows[i];
          if (row.length < 2) continue;
          let diag = row[row.length - 1];
          let vals = row.slice(1, row.length - 1);
          let count = row[0] || 1;
          let letter = String.fromCharCode(64 + diag);
          for (let j = vals.length - 1; j >= 0; j--) {
            letter += String.fromCharCode(97 + vals[j]);
          }
          for (let c = 0; c < count; c++) {
            tokens.push(letter);
          }
        }
        return tokens.join("");
      }
      __name(getOrdinalLetter, "getOrdinalLetter");
      function refPolarizeArraySort(array) {
        array.sort(function(a, b) {
          if (typeof a == "number") return;
          else if (a[3] > b[3]) return -1;
          else if (a[3] < b[3]) return 1;
          else if (a[2] == "x" && b[2] != "x") return -1;
          else if (a[2] != "x" && b[2] == "x") return 1;
          else if (a[2] == "x" && b[2] == "x") return -1;
          else if (a[2] > b[2]) return -1;
          else if (a[2] < b[2]) return 1;
          else if (a[0] == "x" && b[0] != "x") return -1;
          else if (a[0] != "x" && b[0] == "x") return 1;
          else if (a[0] == "x" && b[0] == "x") return -1;
          else if (a[0] > b[0]) return -1;
          else if (a[0] < b[0]) return 1;
          else if (a[1] > b[1]) return -1;
          else if (a[1] < b[1]) return 1;
          return -1;
        });
      }
      __name(refPolarizeArraySort, "refPolarizeArraySort");
      function refPolarizeArrayMerge(array) {
        let elemOffset = 0;
        for (let i = 0; i < array.length - 2; ++i) {
          if (array[i][0] == array[i + 1][0] && array[i][2] == array[i + 1][2] && array[i][3] == array[i + 1][3]) {
            array[i][1] += array[i + 1][1];
            array.splice(i + 1, 1);
            --i;
            elemOffset++;
          }
        }
        return elemOffset;
      }
      __name(refPolarizeArrayMerge, "refPolarizeArrayMerge");
      function refPolarizeInput(r0, finiteRows) {
        let arr = [r0[0]];
        for (let i = 1; i < r0.length; i++) {
          if (r0[i] > 0) arr.push([i, r0[i], 1, 1]);
        }
        if (finiteRows) {
          for (let i = 0; i < finiteRows.length; i++) {
            let fr = finiteRows[i];
            if (fr && fr.length === 2 && fr[0] > 0) arr.push([fr[1], fr[0], 1, 1]);
          }
        }
        return arr;
      }
      __name(refPolarizeInput, "refPolarizeInput");
      function refPolarize(array, hasOperationRepeat = true) {
        refPolarizeArraySort(array);
        refPolarizeArrayMerge(array);
        let ptr = array.length - 2;
        let b = /* @__PURE__ */ __name(() => array[array.length - 1], "b");
        let c = /* @__PURE__ */ __name((x) => {
          array[array.length - 1] = x;
        }, "c");
        let repeatResult = 1000001;
        while (--repeatResult >= 0) {
          if (b() >= 10) {
            let a = Math.log10(b());
            array.push([1, 1, 1, 1]);
            ptr++;
            refPolarizeArraySort(array);
            let offset = refPolarizeArrayMerge(array);
            ptr -= offset;
            c(a);
          } else {
            if (ptr == 0 && typeof array[ptr + 1] == "number" && (hasOperationRepeat || !hasOperationRepeat && array[ptr][1] == 1)) break;
            if (ptr != 0 && typeof array[ptr + 1] == "number" && typeof array[ptr][0] == "number" && array[ptr][1] == 1 && (array[ptr - 1][0] == "x" || array[ptr - 1][2] > array[ptr][2] || array[ptr - 1][3] > array[ptr][3]) && array[ptr][0] > 2 && (ptr != 0 || array[ptr - 1][0] == "x")) {
              let arrow_count = array[ptr][0];
              let base = b();
              let Jx;
              if (arrow_count == 3) Jx = base;
              else Jx = arrow_count - 1 + Math.log(base / 2) / Math.log(5);
              array[ptr][0] = "x";
              c(Jx);
              refPolarizeArraySort(array);
              let offset = refPolarizeArrayMerge(array);
              ptr -= offset;
            }
            if (typeof array[ptr + 1] == "number" && array[ptr][0] == "x" && b() < 10 && ptr != 0) {
              let base = b();
              let JRepeation = array[ptr][1];
              let Kx = JRepeation + Math.log10(base);
              array[ptr][1] = 1;
              array[ptr][0] = 1;
              array[ptr][2]++;
              c(Kx);
              refPolarizeArraySort(array);
              let offset = refPolarizeArrayMerge(array);
              ptr -= offset;
            }
            if ((ptr == 0 && !hasOperationRepeat && array[ptr][1] != 1 || ptr != 0) && array[ptr][0] != "x" && b() < 10) {
              if (b() == 1 && ptr > 0 && array[ptr - 1][0] > array[ptr][0] && array[ptr][1] == 1) {
                array[ptr][0] = array[ptr - 1][0];
              } else {
                let right = array[ptr][1] + Math.log10(b());
                array[ptr][0]++;
                array[ptr][1] = 1;
                c(right);
              }
              refPolarizeArraySort(array);
              let offset = refPolarizeArrayMerge(array);
              ptr -= offset;
            }
          }
        }
        return {
          bottom: b(),
          repeation: array[ptr][1],
          arrows: array[ptr][0]
        };
      }
      __name(refPolarize, "refPolarize");
      function normalizedFiniteRows(r0, finiteRows) {
        if (!finiteRows || finiteRows.length < 2 || r0[0] !== 10) return finiteRows;
        let sorted = finiteRows.slice().sort((a, b) => a[1] - b[1]);
        let c0 = sorted[0][0] || 0;
        let c1 = sorted.length > 1 ? sorted[1][0] || 0 : 0;
        if (c0 === c1 + 1) {
          let copy = finiteRows.slice();
          for (let i = 0; i < copy.length; i++) {
            if (copy[i][1] === sorted[0][1]) copy[i] = [c1, copy[i][1]];
          }
          return copy;
        }
        return finiteRows;
      }
      __name(normalizedFiniteRows, "normalizedFiniteRows");
      function aaDiagonalPair(pol) {
        let at = arrowPosition(pol.arrows + 1, Math.log10(pol.bottom) + pol.repeation);
        return { mant: at.height, beta: at.level - 1 };
      }
      __name(aaDiagonalPair, "aaDiagonalPair");
      function arrowPosition(level, height) {
        while (height < 2 && level > 1) {
          height = Math.pow(10, height - 1);
          level--;
        }
        if (height >= 10 - 1e-9) {
          let z = 1;
          while (height > 10 + 1e-9) {
            height = Math.log10(height);
            if (height > 10) z++;
            else z += Math.log10(height);
          }
          for (let l = 3; l <= level + 1 && z > 1 + 1e-15; l++) z = 1 + Math.log10(z);
          height = 1 + z;
          level++;
        }
        return { level, height };
      }
      __name(arrowPosition, "arrowPosition");
      function finiteLevel(r0, finiteRows) {
        if (r0.length === 1 && finiteRows.length === 0) {
          if (r0[0] < 1e10) return 1;
          let at = arrowPosition(1, Math.log10(r0[0]));
          return at.level - 1 + Math.log(at.height / 2) / Math.log(5);
        }
        let pol = polarizeFiniteChain(r0, finiteRows);
        if (!pol || !(pol.bottom > 0)) return 1;
        let pair = aaDiagonalPair(pol);
        return pair.beta + Math.log(pair.mant / 2) / Math.log(5);
      }
      __name(finiteLevel, "finiteLevel");
      function sameLevel(a, b) {
        for (let i = Math.max(a.length, b.length) - 1; i >= 0; i--) if ((a[i] || 0) !== (b[i] || 0)) return false;
        return true;
      }
      __name(sameLevel, "sameLevel");
      function letterArgument(A, rows, r0, finiteRows) {
        let plain = rows.length === 0 && r0.length === 1 && finiteRows.length === 0;
        if (plain && r0[0] <= 10) return Math.log10(r0[0]);
        if (A[0] > 0) {
          let P = [A[0] - 1].concat(A.slice(1)), n = 0;
          if (rows.length > 0 && sameLevel(rows[0].A, P)) {
            n = rows[0].n;
            rows = rows.slice(1);
          }
          if (rows.length === 0 && r0.length === 1 && finiteRows.length === 0 && r0[0] <= 10) return n + Math.log10(r0[0]);
          let next = rows.length > 0 && sameLevel([0].concat(rows[0].A.slice(1)), [0].concat(A.slice(1))) ? rows[0].A[0] || 0 : 0;
          if (n === 0 && P[0] - next > 60) return 1;
          let y = letterArgument(P, rows, r0, finiteRows);
          if (y >= 1e10 && y < Infinity) return n + 1 + letterArgument(A, [], [y], []);
          return n + 1 + Math.log10(Math.min(10, Math.max(1, y)));
        }
        let z = 1;
        while (!A[z]) z++;
        let base = A.slice();
        base[z]--;
        if (rows.length === 0) return z === 1 && sameLevel(base, []) ? finiteLevel(r0, finiteRows) : 1;
        let B = rows[0].A;
        for (let i = Math.max(A.length, B.length) - 1; i >= z; i--) if ((B[i] || 0) !== (base[i] || 0)) return 1;
        return Math.max(1, levelIndex(rows, r0, finiteRows, z) / Math.pow(10, z - 1));
      }
      __name(letterArgument, "letterArgument");
      function levelIndex(rows, r0, finiteRows, digits) {
        let B = rows[0].A, h = letterArgument([(B[0] || 0) + 1].concat(B.slice(1)), rows, r0, finiteRows);
        let index = Math.min(1, Math.log(Math.max(h, 2) / 2) / Math.log(5));
        let from = Math.min(digits, B.length);
        for (let i = from - 1; i >= 0; i--) {
          if (B[i] < 10 || i === B.length - 1 && digits !== Infinity) continue;
          let over = B[i] - 10;
          for (let k = i - 1; k >= 0; k--) over += B[k] / Math.pow(10, i - k);
          index = Math.pow(10, i + 1) + JUST_PAST * over / (over + 100);
          for (let k = i + 1; k < from; k++) index += B[k] * Math.pow(10, k);
          return index;
        }
        for (let i = 0; i < from; i++) index += B[i] * Math.pow(10, i);
        return index;
      }
      __name(levelIndex, "levelIndex");
      var JUST_PAST = 1e-3;
      function ordinalPosition2(num) {
        if (num.sign !== 1 || num.isNaN() || num.isInfinite()) return null;
        let finiteRows = num.array.slice(1).filter((r) => r.length === 2);
        let rows = num.array.slice(1).filter((r) => r.length > 2).map((r) => ({ n: r[0], A: r.slice(1) })).reverse();
        if (rows.length > 0) {
          let index = levelIndex(rows, num.array[0], finiteRows, Infinity);
          return { layer: num.layer, index: index > 1e10 ? 1e10 * (1 + 1e-9 * (1 - 10 / Math.log10(index))) : index };
        }
        if (num.layer === 0) return null;
        let level = finiteLevel(num.array[0], finiteRows);
        return { layer: num.layer, index: level <= 10 ? level : 10 + JUST_PAST * (level - 10) / (level + 90) };
      }
      __name(ordinalPosition2, "ordinalPosition");
      function leadingLevel2(num) {
        if (num.sign !== 1 || num.layer > 0 || num.array[num.array.length - 1].length < 3) return null;
        let finiteRows = num.array.slice(1).filter((r) => r.length === 2);
        let rows = num.array.slice(1).filter((r) => r.length > 2).map((r) => ({ n: r[0], A: r.slice(1) })).reverse();
        let below = rows[0].A, level = [below[0] + 1].concat(below.slice(1)), x = letterArgument(level, rows, num.array[0], finiteRows);
        return x <= 2 ? { level: below.slice(), x: Math.pow(10, x - 1) } : { level, x };
      }
      __name(leadingLevel2, "leadingLevel");
      function levelLetter(A) {
        if (A.length === 1) return letterName(A[0]);
        let out = String.fromCharCode(64 + A[A.length - 1]);
        for (let i = A.length - 2; i >= 0; i--) out += String.fromCharCode(97 + A[i]);
        return out;
      }
      __name(levelLetter, "levelLetter");
      function levelHasLetter(A) {
        for (let i = 0; i < A.length; i++) if (!(A[i] >= 0 && A[i] <= (i === A.length - 1 ? 26 : 25)) || A[i] % 1) return false;
        return A.length <= Math.max(2, FORMAT_OPTIONS2.multiLetterLimit | 0);
      }
      __name(levelHasLetter, "levelHasLetter");
      function letterText(A, x, precision) {
        let beta = Math.floor(x + 1e-9), f = Math.max(0, x - beta), letter = levelLetter(A);
        return regularFormat(A.length > 1 && !A[0] ? 2 * Math.pow(5, f) : Math.pow(10, f), precision) + letter + formatR0Arg(beta, precision);
      }
      __name(letterText, "letterText");
      function nextLetterText(A, rows, r0, finiteRows, precision) {
        let up = [(A[0] || 0) + 1].concat(A.slice(1)), x = letterArgument(up, rows, r0, finiteRows);
        if (up[0] <= 25) return letterText(up, x, precision);
        let limit = [0, (A[1] || 0) + 1].concat(A.slice(2));
        return x < 10 ? regularFormat(x, precision) + levelLetter(limit) + commaFormat(A[0]) : regularFormat(2, precision) + levelLetter(limit) + commaFormat(A[0] + 1);
      }
      __name(nextLetterText, "nextLetterText");
      function pastAlphabet(A, rows, r0, finiteRows, precision) {
        let i = A.length - 1;
        while (i >= 0 && A[i] <= (i === A.length - 1 ? 26 : 25)) i--;
        if (i < 0) return null;
        let h = letterArgument([(A[0] || 0) + 1].concat(A.slice(1)), rows, r0, finiteRows);
        let x = Math.min(1 - 1e-9, Math.log(Math.max(h, 2) / 2) / Math.log(5));
        for (let k = 0; k <= i; k++) x = A[k] + (k ? Math.min(9.999999, x) / 10 : x);
        let limit = A.map((c, k) => k > i ? c : 0);
        limit[i + 1] = (limit[i + 1] || 0) + 1;
        return levelHasLetter(limit) ? letterText(limit, x, precision) : null;
      }
      __name(pastAlphabet, "pastAlphabet");
      function ordinalText(r0, finiteRows, ordinalRows, precision) {
        let rows = ordinalRows.map(function(row) {
          return { n: row[0], A: row.slice(1) };
        }).reverse();
        for (let i = 0; i < rows.length; i++) {
          for (let j = 0; j < rows[i].A.length; j++) if (!(rows[i].A[j] >= 0) || rows[i].A[j] % 1) return null;
          if (!(rows[i].n > 0)) return null;
        }
        let top = rows[0], rest = rows.slice(1), most = Math.max(2, FORMAT_OPTIONS2.multiLetterRepeatThreshold);
        let plain = r0.length === 1 && finiteRows.length === 0;
        let power = top.A[top.A.length - 1] === 1 && top.A.slice(0, -1).every(function(c) {
          return c === 0;
        });
        if (rest.length === 0 && plain && top.n === 1 && top.A.length <= 10 && (power || levelHasLetter(top.A))) return null;
        if (!levelHasLetter(top.A)) {
          let longest = Math.max(2, FORMAT_OPTIONS2.multiLetterLimit | 0);
          let past = top.A.length <= longest ? pastAlphabet(top.A, rows, r0, finiteRows, precision) : null;
          if (past !== null || top.A.length < longest) return past;
          let x = Math.log10(levelIndex(rows, r0, finiteRows, Infinity)), n = Math.floor(x + 1e-12);
          return "!" + ensureBinaryForm(format2(MetaNum(10).arrow(n + 1)(2 * Math.pow(5, Math.max(0, x - n))), precision), precision);
        }
        let above = /* @__PURE__ */ __name(function(A, list) {
          return letterArgument([(A[0] || 0) + 1].concat(A.slice(1)), list, r0, finiteRows) > most + 1 + 1e-9;
        }, "above");
        if (above(top.A, rows)) return nextLetterText(top.A, rows, r0, finiteRows, precision);
        let prefix = levelLetter(top.A).repeat(top.n);
        if (rest.length === 0 && plain) return levelLetter(top.A).repeat(top.n - 1) + letterText(top.A, r0[0], precision);
        if (rest.length === 0) {
          let inner = new MetaNum({ sign: 1, layer: 0, array: [r0.slice(0)].concat(finiteRows.map((r) => r.slice(0))) });
          return prefix + formatSingleLetterType(inner, precision);
        }
        let next = rest[0];
        if (!levelHasLetter(next.A)) {
          let tail = pastAlphabet(next.A, rest, r0, finiteRows, precision);
          return tail && prefix + tail;
        }
        if (rest.length === 1 && plain && !above(next.A, rest)) {
          return prefix + levelLetter(next.A).repeat(next.n - 1) + letterText(next.A, r0[0], precision);
        }
        return prefix + nextLetterText(next.A, rest, r0, finiteRows, precision);
      }
      __name(ordinalText, "ordinalText");
      function polarizeFiniteChain(r0, finiteRows) {
        try {
          finiteRows = normalizedFiniteRows(r0, finiteRows);
          let arr = refPolarizeInput(r0.slice(0), finiteRows);
          if (arr.length === 1) return null;
          return refPolarize(arr, true);
        } catch (e) {
          return null;
        }
      }
      __name(polarizeFiniteChain, "polarizeFiniteChain");
      function formatBangAaValue(num, precision) {
        if (num.sign !== 1 || num.layer !== 0) return null;
        let a = num.array;
        if (a.length !== 2 || a[0].length !== 1) return null;
        let x = a[0][0];
        if (typeof x !== "number" || !isFinite(x) || x < 2) return null;
        let row = a[1];
        if (row.length < 3 || row[0] !== 1 || row[row.length - 1] !== 1) return null;
        for (let i = 1; i < row.length - 1; i++) if (row[i] !== 0) return null;
        let k = row.length - 2;
        if (k !== Math.max(1, Math.floor(x))) return null;
        if (x === Math.floor(x)) {
          return "A" + "a".repeat(k) + formatR0Arg(x, precision);
        }
        let beta = Math.floor(x);
        let mant = 2 * Math.pow(5, x - beta);
        return "!" + regularFormat(mant, precision) + "Aa" + formatR0Arg(beta, precision);
      }
      __name(formatBangAaValue, "formatBangAaValue");
      function formatAaCascade(num, precision) {
        if (num.sign !== 1 || num.layer !== 0) return null;
        let a = num.array;
        if (a.length !== MetaNum.maxRows || a.length < 3) return null;
        if (a[0].length !== 1 || a[0][0] !== 10) return null;
        let last = a[a.length - 1];
        let n = last.length - 1;
        if (n < 2 || last[0] !== 8) return null;
        for (let i = 1; i < last.length; i++) if (last[i] !== 9) return null;
        let coeffs = [];
        for (let i = 0; i < n; i++) coeffs.push(0);
        coeffs.push(1);
        let ref = MetaNum._hyperopFromOrdinalRaw(MetaNum.TEN, MetaNum.TEN, coeffs);
        if (!ref.eq(num)) return null;
        return "!" + regularFormat(2, precision) + "Aa" + formatR0Arg(n, precision);
      }
      __name(formatAaCascade, "formatAaCascade");
      function formatNegativeExponent(mag) {
        let whole = Math.round(mag);
        if (Math.abs(mag - whole) <= Math.max(1e-12, mag * 45e-17)) mag = whole;
        let e = Math.ceil(mag);
        if (e >= Math.pow(10, FORMAT_OPTIONS2.sciThreshold)) return "E-" + flipped(function() {
          return formatR0Arg(mag, 3);
        });
        let mantissa = regularFormat(Math.pow(10, e - mag), sciMantissaPrecision(e));
        if (Number(mantissa) >= 10) {
          e -= 1;
          if (e <= FORMAT_OPTIONS2.smallNotationThreshold) return regularFormat(Math.pow(10, -e), FORMAT_OPTIONS2.decimalPlaces);
          mantissa = regularFormat(1, sciMantissaPrecision(e));
        }
        return mantissa + "E-" + commaFormat(e);
      }
      __name(formatNegativeExponent, "formatNegativeExponent");
      function formatCore(num, precision = 3, small = false) {
        if (MetaNum.isNaN(num)) return "NaN";
        let sciSigDigits = FORMAT_OPTIONS2.sciDecimalPlaces;
        let sciPrecision = Math.max(sciSigDigits, precision);
        let singlePrecision = FORMAT_OPTIONS2.singleLetterDigits;
        let multiPrecision = FORMAT_OPTIONS2.multiLetterDigits;
        num = new MetaNum(num);
        let array = num.array;
        let r0 = array[0];
        if (num.sign !== 2 && num.sign !== -2 && num.abs().lt(1e-308)) return 0 .toFixed(precision);
        if (num.sign < 0) return flipped(function() {
          return "-" + format2(num.neg(), precision, small);
        });
        if (num.isInfinite()) return "Infinity";
        if ((num.sign === 2 || num.sign === -2) && num.layer === 0 && num.array.length === 1 && num.array[0].length === 1 && isFinite(num.array[0][0]) && num.array[0][0] !== 0) {
          let realVal = 1 / num.array[0][0];
          if (isFinite(realVal) && realVal > 0) {
            let asNormal = num.clone();
            asNormal.sign = 1;
            asNormal.array = [[realVal]];
            num = asNormal;
          }
        }
        let smallThreshold = Math.pow(10, -FORMAT_OPTIONS2.smallNotationThreshold);
        if (num.lt(smallThreshold)) {
          if (FORMAT_OPTIONS2.smallNotationUseE) {
            if (num.sign === 2 || num.sign === -2) {
              var recipFmt = num.clone();
              recipFmt.sign = recipFmt.sign === 2 ? 1 : -1;
              var prefix = num.sign === -2 ? "-" : "";
              var mag = recipFmt.log10();
              if (mag.lte(MetaNum.MAX_SAFE_INTEGER)) return prefix + formatNegativeExponent(mag.toNumber());
              var recipStr = flipped(function() {
                return format2(recipFmt, precision, small);
              });
              var magStr = recipStr;
              var eRun = recipStr.match(/^(E+(?![a-z]))(.*)$/);
              var rm = recipStr.match(/^(\d(?:\.\d+)?|(?=[F-Z]))([A-Z])((?:\d[\d,]*)?)(\.\d+)?$/);
              if (eRun && !rm) {
                var restStr = eRun[2];
                if (eRun[1].length >= 2) {
                  magStr = eRun[1].slice(0, -1) + restStr;
                } else if (eRun[1].length === 1) {
                  magStr = restStr;
                }
              } else if (rm) {
                var rAlpha = rm[1], rLetter = rm[2], rArg = rm[3];
                if (rLetter === "E" && rArg !== "") {
                  magStr = rAlpha + "E" + rArg;
                } else if (rLetter === "F" && rArg !== "") {
                  magStr = rAlpha + "F" + commaFormat(Math.max(0, Number(rArg.replace(/,/g, "")) - 1)) + (rm[4] || "");
                }
              }
              return prefix + "E-" + magStr;
            }
            let nVal = num.toNumber();
            if (nVal > 0 && isFinite(nVal)) {
              return formatNegativeExponent(-Math.log10(nVal));
            }
            if (num.layer === 0 && num.array.length === 1 && num.array[0].length === 1) {
              var val = num.array[0][0];
              if (val > 0) {
                var recipVal = 1 / val;
                if (isFinite(recipVal)) {
                  return flipped(function() {
                    return format2(new MetaNum(recipVal), precision, small);
                  }) + "\u207B\xB9";
                }
              }
            }
            return flipped(function() {
              return format2(num.rec(), precision, small);
            }) + "\u207B\xB9";
          } else {
            if (num.sign === 2 || num.sign === -2) {
              var recipSmall = num.clone();
              recipSmall.sign = recipSmall.sign === 2 ? 1 : -1;
              return flipped(function() {
                return format2(recipSmall, precision, small);
              }) + "\u207B\xB9";
            }
            if (num.layer === 0 && num.array.length === 1 && num.array[0].length === 1) {
              var val = num.array[0][0];
              if (val > 0) {
                var recipVal = 1 / val;
                if (isFinite(recipVal)) {
                  return flipped(function() {
                    return format2(new MetaNum(recipVal), precision, small);
                  }) + "\u207B\xB9";
                }
              }
            }
            return flipped(function() {
              return format2(num.rec(), precision, small);
            }) + "\u207B\xB9";
          }
        }
        if (num.lt(Math.pow(10, Math.max(3, FORMAT_OPTIONS2.sciThreshold)))) return plainText(num.toNumber(), small && num.lt(1) ? 2 : 0);
        if (num.layer > 0) {
          return formatLayer(num, precision, sciPrecision, singlePrecision, multiPrecision);
        }
        let hasOrdinalRows = array.length > 1;
        if (hasOrdinalRows) {
          let bang = formatBangAaValue(num, multiPrecision);
          if (bang !== null) return bang;
          let cascade = formatAaCascade(num, multiPrecision);
          if (cascade !== null) return cascade;
          return formatOrdinal(num, precision, multiPrecision);
        }
        let maxLevel = 0;
        for (let i = 1; i < r0.length; i++) {
          if (r0[i] > 0) maxLevel = i;
        }
        if (maxLevel >= 23) {
          let pol = polarizeFiniteChain(r0.slice(0), null);
          if (pol && isFinite(pol.bottom) && pol.bottom > 0 && isFinite(pol.arrows)) {
            let pair = aaDiagonalPair(pol);
            return regularFormat(pair.mant, multiPrecision) + "Aa" + commaFormat(pair.beta);
          }
          let coeff = r0[maxLevel];
          let pow9 = 9;
          for (let i = maxLevel - 1; i >= 1; i--) {
            coeff += (r0[i] || 0) / pow9;
            pow9 *= 9;
          }
          let level = maxLevel;
          while (coeff >= 9) {
            coeff /= 9;
            level++;
          }
          let coeffVal;
          if (Math.abs(coeff - Math.round(coeff)) < 1e-12 && Math.round(coeff) <= Number.MAX_SAFE_INTEGER) {
            coeffVal = Math.round(coeff);
          } else {
            coeffVal = coeff;
          }
          return regularFormat(coeffVal, multiPrecision) + "Aa" + commaFormat(level);
        }
        return formatR0AsChain(r0.slice(0), sciPrecision);
      }
      __name(formatCore, "formatCore");
      function epsilonText(num) {
        let at = ordinalPosition2(num), alpha = Math.max(1, at.index), beta = at.layer;
        while (alpha >= 10) {
          alpha = Math.log10(alpha);
          beta++;
        }
        let places = FORMAT_OPTIONS2.epsilonDecimalPlaces | 0;
        if (FORMAT_OPTIONS2.gradualEpsilon) places = gradualPlaces(String(beta).length, places, FORMAT_OPTIONS2.sciDecimalThreshold | 0, "epsilon");
        return regularFormat(alpha, places) + "\u03B5" + commaFormat(beta);
      }
      __name(epsilonText, "epsilonText");
      function omegaText(num, precision, small) {
        if (typeof FORMAT_OPTIONS2.layerStyle === "function") {
          let one = FORMAT_OPTIONS2.layerStyle(num, FORMAT_OPTIONS2.multiLetterDigits | 0, FORMAT_OPTIONS2.singleLetterDigits | 0);
          if (one !== null) return one;
        }
        let at = num.layer > 0 || num.array.length > 1 ? ordinalPosition2(num) : null;
        if (at === null || num.layer === 0 && num.array.length === 2 && num.array[0].length === 1 && num.array[1].join() === "1,0,1") return null;
        if (FORMAT_OPTIONS2.layerStyle === "names" && num.layer === 0 && at.index < 100 - 1e-9) return null;
        if (num.layer > 0 || at.index >= 1e10) return tidyTail(epsilonText(num));
        if (num.array[num.array.length - 1].some(function(count) {
          return count >= 9;
        })) {
          let one = (typeof FORMAT_OPTIONS2.layerStyle === "function" ? /^(\d[\d.]*)?(?:Aa)(\d[\d,]*|\d(?:\.\d+)?E[\d,]+)$/ : /^(\d[\d.]*)?A[ab](\d[\d,]*|\d(?:\.\d+)?E[\d,]+)$/).exec(formatCanonical(num, precision, small));
          if (one !== null && (/E/.test(one[2]) || Number(one[2].replace(/,/g, "")) > 10)) return null;
        }
        let digits = FORMAT_OPTIONS2.multiLetterDigits | 0, name = "Ab", x = 2 * Math.pow(5, at.index - 10), beta = Math.floor(x + 1e-9), alpha = Math.pow(10, Math.max(0, x - beta));
        if (at.index >= 11) {
          if (typeof FORMAT_OPTIONS2.layerStyle === "function") return FORMAT_OPTIONS2.layerStyle(num, digits);
          let build = (MetaNum.Core || MetaNum)._atLevel, low = at.index, high = low + 0.2;
          if (build && low < 100 && low % 1 < 0.2 && build(low, 0).lt(num) && build(high, 0).gt(num)) {
            for (let i = 0; i < 12; i++) {
              let middle = (low + high) / 2;
              if (build(middle, 0).lte(num)) low = middle;
              else high = middle;
            }
            at.index = low;
          }
          name = "\u03C9";
          beta = Math.floor(Math.log10(at.index) + 1e-12);
          alpha = Math.max(1, at.index / Math.pow(10, beta));
          if (beta === 1) digits++;
        }
        let few = beta === (name === "\u03C9" ? 1 : 2), significant = FORMAT_OPTIONS2.significantDigits | 0;
        if (few && name === "\u03C9" && alpha < 1.2 && !significant) digits = Math.max(digits, 3);
        if (few && name === "Ab" && alpha > 1.00005 && !significant) while (digits < 4 && alpha - 1 < 5 * Math.pow(10, -digits)) digits++;
        let text = few && (digits < 1 || significant === 1) ? roundDecimals2(alpha, 1, roundingMode(), significant && 2, roundingNoise) : regularFormat(alpha, digits);
        if (Number(text) < 10) return text + name + beta;
        if (name === "\u03C9" && beta === 9) return regularFormat(1, FORMAT_OPTIONS2.epsilonDecimalPlaces | 0) + "\u03B52";
        return regularFormat(1, FORMAT_OPTIONS2.multiLetterDigits | 0) + name + (beta + 1);
      }
      __name(omegaText, "omegaText");
      function formatLayer(num, precision, precision2, precision3, precision4) {
        let sym = symbolName2(num.layer);
        let inner = num.clone();
        inner.layer = 0;
        inner.normalize();
        let canCompact = false;
        let compactBase = 0;
        if (inner.array.length > 1) {
          let lastRow = inner.array[inner.array.length - 1];
          let diag = lastRow[lastRow.length - 1];
          let vals = lastRow.slice(1, lastRow.length - 1);
          let allZero = vals.every((v) => v === 0);
          let base = inner.array[0][0];
          if (allZero && inner.array[0].length === 1 && diag === 1 && base === vals.length) {
            canCompact = true;
            compactBase = base;
          }
        }
        if (num.layer > SYMBOLS.length) {
          return epsilonText(num);
        }
        if (num.layer >= 1 && num.array.length === 2 && num.array[1].length === 3 && num.array[1][0] === 1 && num.array[1][1] === 0 && num.array[1][2] === 1 && num.array[0].length >= 2) {
          let finR0 = num.array[0];
          let finLetters = "";
          let finOk = true;
          for (let fj = 1; fj < finR0.length; fj++) {
            let fc = finR0[fj];
            if (typeof fc !== "number" || fc !== Math.floor(fc) || fc < 0 || fc > 26 || fj > 22) {
              finOk = false;
              break;
            }
            if (fc > 0) finLetters += letterName(fj).repeat(fc);
          }
          let finC0 = finR0[0];
          if (finOk && typeof finC0 === "number" && isFinite(finC0) && finC0 >= 0 && finC0 === Math.floor(finC0) && finC0 < 1e15) {
            let c0Str = finC0 === Math.floor(finC0) ? String(finC0) : String(Math.round(finC0 * 1e12) / 1e12);
            if (!/e/i.test(c0Str)) {
              return sym + regularFormat(2, precision4) + "Aa" + finLetters + c0Str;
            }
          }
        }
        let cascadeStr = formatAaCascade(inner, precision4);
        if (cascadeStr !== null) {
          let body = cascadeStr.slice(1);
          if (num.layer < SYMBOLS.length) return SYMBOLS[num.layer] + body;
          return epsilonText(num);
        }
        if (canCompact && compactBase >= 2) {
          let mInt = Math.floor(compactBase);
          let frac = compactBase - mInt;
          let mant = 2 * Math.pow(5, frac);
          if (mInt <= MULTI_TOKEN_CAP) {
            return symbolName2(num.layer) + regularFormat(mant, precision4) + "A" + "a".repeat(mInt) + "10";
          }
          let total = num.layer + 1;
          let body = regularFormat(1, precision4) + letterName(mInt) + formatR0Arg(10, precision4);
          if (total <= SYMBOLS.length) return SYMBOLS[total - 1] + body;
          return epsilonText(num);
        }
        let innerStr = format2(inner, precision, false);
        if (innerStr.length > 1 && SYMBOLS.indexOf(innerStr[0]) >= 0) {
          let total = num.layer + 1;
          if (total <= SYMBOLS.length) return SYMBOLS[total - 1] + innerStr.slice(1);
          return epsilonText(num);
        }
        return sym + innerStr;
      }
      __name(formatLayer, "formatLayer");
      function sciMantissaPrecision(exponent) {
        let t = FORMAT_OPTIONS2.sciDecimalThreshold | 0;
        let places = FORMAT_OPTIONS2.sciDecimalPlaces | 0;
        if (typeof FORMAT_OPTIONS2.gradualDecimals === "function") return FORMAT_OPTIONS2.gradualDecimals(String(Math.abs(Math.trunc(exponent))).length, places);
        if (!(t > 0 && isFinite(exponent) && exponent >= Math.pow(10, t))) return places;
        if (!FORMAT_OPTIONS2.gradualDecimals) return 0;
        let bound = Math.pow(10, t);
        while (places > 0 && exponent >= bound) {
          places--;
          bound *= 10;
        }
        return places;
      }
      __name(sciMantissaPrecision, "sciMantissaPrecision");
      function letterMantissaPrecision(level) {
        if (level <= 1) return FORMAT_OPTIONS2.sciDecimalPlaces | 0;
        if (level <= 22) return FORMAT_OPTIONS2.singleLetterDigits | 0;
        return FORMAT_OPTIONS2.multiLetterDigits | 0;
      }
      __name(letterMantissaPrecision, "letterMantissaPrecision");
      function tidyTail(text) {
        text = text.replace(/(^|[^\d.,])(\d+(?:\.(\d+))?)([A-Z][a-z]*|ε)([\d,]+)$/, function(all, before, alpha, decimals, letter, beta) {
          let next = Number(beta.replace(/,/g, "")), carried = Number(alpha) === 10;
          if (carried) next++;
          if (carried && !Number.isSafeInteger(next)) return all;
          if (next >= Math.pow(10, FORMAT_OPTIONS2.sciThreshold)) return before + letter + formatR0Arg(next, 3);
          if (!carried) return all;
          let places = letter === "E" ? sciMantissaPrecision(next) : decimals ? decimals.length : 0;
          return before + regularFormat(/a$/.test(letter) ? 2 : 1, places) + letter + commaFormat(next);
        });
        return text.replace(/\d[\d,]*(?:\.\d+)?([A-Z][a-z]+|[F-Z]|ε)(\d+(?:\.\d+)?E[\d,]+)$/, "$1$2");
      }
      __name(tidyTail, "tidyTail");
      function formatR0Arg(value, precision) {
        if (!isFinite(value) || isNaN(value)) return "NaN";
        if (value < Math.pow(10, FORMAT_OPTIONS2.sciThreshold)) {
          return commaFormat(value);
        }
        let logVal = Math.log10(value);
        let m = Math.pow(10, logVal - Math.floor(logVal));
        let e = Math.floor(logVal);
        if (m < 1) {
          m *= 10;
          e -= 1;
        }
        if (m >= 9.999999999999998) {
          m = 1;
          e += 1;
        }
        return regularFormat(m, sciMantissaPrecision(e)) + "E" + commaFormat(e);
      }
      __name(formatR0Arg, "formatR0Arg");
      function gammaArgOf(v, level, iters) {
        let direct = (MetaNum.Core || MetaNum)._hyperArgument;
        if (direct && v.gte(10)) {
          let x = direct(v, level);
          if (x !== null) return x;
        }
        if (iters === void 0) iters = 60;
        let G = /* @__PURE__ */ __name(function(x) {
          return MetaNum(10).arrow(level)(x);
        }, "G");
        let lo = 1, hi = 2;
        let guard = 0;
        while (G(hi).lt(v)) {
          lo = hi;
          hi *= 2;
          if (++guard > 200) return null;
        }
        for (let i = 0; i < Math.max(iters, 60) && hi - lo > 2e-16 * hi; i++) {
          let mid = (lo + hi) / 2;
          if (G(mid).lt(v)) lo = mid;
          else hi = mid;
          if (hi - lo < 1e-12) break;
        }
        return lo;
      }
      __name(gammaArgOf, "gammaArgOf");
      function formatGammaBinary(x, level, precision) {
        let sciBound = Math.pow(10, FORMAT_OPTIONS2.sciThreshold);
        let beta = Math.floor(x + 1e-12);
        let frac = x - beta;
        if (frac < 0) {
          frac += 1;
          beta -= 1;
        }
        if (frac >= 1) {
          frac -= 1;
          beta += 1;
        }
        if (beta >= sciBound) {
          let alpha2 = Math.pow(10, frac);
          return letterName(level) + formatR0Arg(beta + Math.log10(alpha2), precision);
        }
        if (frac < 1e-6) {
          return letterName(level) + formatR0Arg(beta, precision);
        }
        let alpha = Math.pow(10, frac);
        if (alpha >= 10 - 1e-6) {
          alpha = 1;
          beta += 1;
          return letterName(level) + formatR0Arg(beta, precision);
        }
        return regularFormat(alpha, letterMantissaPrecision(level)) + letterName(level) + formatR0Arg(beta, precision);
      }
      __name(formatGammaBinary, "formatGammaBinary");
      function distinctLetterTypes(str) {
        let stripped = String(str).replace(/(\d(?:\.\d+)?)E(\d[\d,]*)/g, "$1$2");
        let tokens = stripped.match(/[A-Z][a-z]*/g) || [];
        let seen = {};
        let out = [];
        for (let i = 0; i < tokens.length; i++) {
          if (!seen[tokens[i]]) {
            seen[tokens[i]] = true;
            out.push(tokens[i]);
          }
        }
        return out;
      }
      __name(distinctLetterTypes, "distinctLetterTypes");
      function diagonalMantissa(letter, mantissa) {
        if (letter && letter.charAt(letter.length - 1) === "a") {
          let f = mantissa - Math.floor(mantissa);
          if (!(f >= 0 && f < 1)) f = 0;
          return 2 * Math.pow(5, f);
        }
        let mantVal = Math.pow(10, mantissa - Math.floor(mantissa));
        if (mantVal < 1) mantVal *= 10;
        return mantVal;
      }
      __name(diagonalMantissa, "diagonalMantissa");
      function polarizedText(pol, precision) {
        let level = pol.arrows + 1;
        return regularFormat(pol.bottom, letterMantissaPrecision(level)) + letterName(level) + commaFormat(pol.repeation);
      }
      __name(polarizedText, "polarizedText");
      function formatR0AsChainRaw(r0, precision, used) {
        if (r0.length === 0) r0 = [0];
        let usedCount = used || 0;
        let maxLevel = 0;
        for (let i = r0.length - 1; i >= 1; i--) {
          if (r0[i] > 0) {
            maxLevel = i;
            break;
          }
        }
        if (maxLevel === 0) {
          return formatR0Arg(r0[0], precision);
        }
        let count = r0[maxLevel];
        let effThreshold = Math.max(2, FORMAT_OPTIONS2.repeatLetterThreshold);
        let runLen = 0;
        if (count === 1) {
          runLen = 1;
          while (maxLevel - runLen >= 2 && r0[maxLevel - runLen] === 1) runLen++;
        }
        if (maxLevel >= 2 && maxLevel <= 22 && count <= effThreshold) {
          let spellTypes = 0;
          for (let s = 2; s <= maxLevel; s++) {
            if ((r0[s] || 0) > 0) spellTypes++;
          }
          if (spellTypes > 2) {
            let second = 0;
            for (let s = maxLevel - 1; s >= 2; s--) {
              if (r0[s] > 0) {
                second = s;
                break;
              }
            }
            if (second >= 2) {
              let c2 = r0[second];
              if (c2 <= effThreshold) {
                let restR0 = r0.slice(0);
                restR0[maxLevel] = 0;
                let pol2 = polarizeFiniteChain(restR0, null);
                if (pol2 && pol2.arrows === second && isFinite(pol2.bottom) && pol2.bottom >= 1 && isFinite(pol2.repeation)) {
                  return letterName(maxLevel).repeat(count) + polarizedText(pol2, precision);
                }
              }
            }
          }
        }
        if (count <= effThreshold && runLen <= effThreshold) {
          let innerR0 = r0.slice(0);
          innerR0[maxLevel] = count - 1;
          if (innerR0[maxLevel] === 0) {
            innerR0 = innerR0.slice(0, maxLevel);
          }
          let innerStr = formatR0AsChain(innerR0, precision, usedCount + 1);
          if (innerStr !== null) {
            let hasLetter = /[A-Z]/.test(innerStr);
            if (!hasLetter) {
              let base = r0[0];
              let alpha2 = Math.pow(10, base - Math.floor(base));
              if (alpha2 < 1) alpha2 *= 10;
              let mantPrec = maxLevel === 1 ? sciMantissaPrecision(Number(String(innerStr).replace(/,/g, ""))) : letterMantissaPrecision(maxLevel);
              let alphaStr2 = regularFormat(alpha2, mantPrec);
              return alphaStr2 + letterName(maxLevel) + innerStr;
            } else {
              return letterName(maxLevel) + innerStr;
            }
          }
          if (usedCount > 0) return null;
        }
        if (usedCount + 1 > effThreshold) {
          return null;
        }
        let all8 = r0[0] === 1e10;
        for (let i = 1; i < maxLevel && all8; i++) {
          if ((r0[i] || 0) !== 8) all8 = false;
        }
        let sciBound = Math.pow(10, FORMAT_OPTIONS2.sciThreshold);
        if (all8) {
          let arg = count + 2;
          let level = maxLevel + 1;
          let letter2 = letterName(level);
          if (level >= 23) {
            return regularFormat(2, precision) + "Aa" + commaFormat(maxLevel + 1);
          }
          if (arg >= sciBound) {
            return letter2 + formatR0Arg(arg, precision);
          }
          let alpha2 = Math.pow(10, arg - Math.floor(arg));
          if (alpha2 < 1) alpha2 *= 10;
          let alphaStr2 = regularFormat(alpha2, letterMantissaPrecision(level));
          let betaStr2 = formatR0Arg(Math.floor(arg), precision);
          return alphaStr2 + letter2 + betaStr2;
        }
        let r0Num = new MetaNum({ sign: 1, layer: 0, array: [r0.slice(0)] });
        if (count < effThreshold && maxLevel >= 2 && runLen <= effThreshold) {
          let innerR0 = r0.slice(0);
          innerR0[maxLevel] = count - 1;
          if (innerR0[maxLevel] === 0) {
            innerR0 = innerR0.slice(0, maxLevel);
          }
          let innerStr = formatR0AsChain(innerR0, precision, usedCount);
          if (innerStr === null) {
          } else {
            let hasLetter = /[A-Z]/.test(innerStr);
            if (!hasLetter) {
              let base = r0[0];
              let alpha2 = Math.pow(10, base - Math.floor(base));
              if (alpha2 < 1) alpha2 *= 10;
              return regularFormat(alpha2, letterMantissaPrecision(maxLevel)) + letterName(maxLevel) + innerStr;
            }
            let innerTop = 0;
            for (let it = innerR0.length - 1; it >= 1; it--) {
              if (innerR0[it] > 0) {
                innerTop = it;
                break;
              }
            }
            if (innerTop < maxLevel) {
              let topLetter = letterName(maxLevel);
              let innerTypes = distinctLetterTypes(innerStr);
              if (innerTypes.length >= 2 && innerTypes.indexOf(topLetter) < 0 && innerTypes.indexOf(letterName(innerTop)) < 0) {
              } else {
                let wouldTypes = {};
                wouldTypes[topLetter] = true;
                for (let wt = 0; wt < innerTypes.length; wt++) wouldTypes[innerTypes[wt]] = true;
                if (Object.keys(wouldTypes).length <= 2) {
                  return letterName(maxLevel) + innerStr;
                }
                let innerNum = new MetaNum({ sign: 1, layer: 0, array: [innerR0.slice(0)] });
                let bx = innerTop <= 19 ? gammaArgOf(innerNum, innerTop, 40) : null;
                if (bx !== null && isFinite(bx) && bx >= 2) {
                  return letterName(maxLevel) + formatGammaBinary(bx, innerTop, precision);
                }
                let pol2 = polarizeFiniteChain(innerR0, null);
                if (pol2 && pol2.arrows >= 2 && pol2.arrows <= 21) {
                  return letterName(maxLevel) + polarizedText(pol2, precision);
                }
                if (pol2 && pol2.arrows >= 23) {
                  let aStr = regularFormat(Math.max(pol2.bottom, 1.0001), precision);
                  return letterName(maxLevel) + aStr + "Aa" + commaFormat(pol2.arrows);
                }
              }
            }
          }
        }
        let structuralNext = Math.min(maxLevel + 1, 22);
        let sx = gammaArgOf(r0Num, structuralNext, 40);
        if (sx !== null && isFinite(sx) && sx >= 2) {
          return formatGammaBinary(sx, structuralNext, precision);
        }
        for (let lv = 22; lv >= 2; lv--) {
          if (lv === structuralNext) continue;
          let x = gammaArgOf(r0Num, lv, 40);
          if (x !== null && isFinite(x) && x >= 2) {
            return formatGammaBinary(x, lv, precision);
          }
        }
        let pol = metaPolarize(r0.slice(0), r0Num);
        let h = pol.height;
        let rep = pol.repeat || 1;
        let top = pol.top;
        let bottom = pol.bottom;
        if (runLen > effThreshold) {
          rep = 2;
          h = maxLevel;
        }
        if (rep > 1 && rep >= effThreshold) {
          let newH = h + 1;
          let newTop = rep + 1;
          let newLetter = letterName(newH);
          if (newTop >= sciBound) {
            return newLetter + formatR0Arg(newTop + Math.log10(bottom < 1 ? Math.pow(10, bottom) : bottom), precision);
          }
          let alpha2 = 1;
          let all8s = r0[0] === 1e10;
          for (let ai = 2; ai < pol.height && all8s; ai++) {
            if ((r0[ai] || 0) !== 8) all8s = false;
          }
          if (!all8s) {
            try {
              let av = r0Num.clone();
              for (let si = 0; si < newTop && av.gt(MetaNum(1e15)); si++) av = av.slog();
              if (av.gte(1) && av.lt(10)) alpha2 = av.toNumber();
            } catch (e) {
            }
          }
          let alphaStr2 = regularFormat(alpha2, precision);
          let betaStr2 = formatR0Arg(newTop, precision);
          return alphaStr2 + newLetter + betaStr2;
        }
        if (h <= 22) {
          let letter2 = letterName(h);
          if (rep > 1) {
            let outerLetters = letter2.repeat(rep - 1);
            let alpha3 = bottom;
            let logAlpha = 0;
            if (alpha3 < 1) {
              logAlpha = alpha3;
              alpha3 = Math.pow(10, alpha3);
            } else {
              logAlpha = Math.log10(alpha3);
            }
            let betaVal2 = top + logAlpha;
            if (top >= sciBound) {
              return outerLetters + letter2 + formatR0Arg(betaVal2, precision);
            }
            let alphaStr3 = regularFormat(alpha3, precision);
            let betaStr3 = formatR0Arg(top, precision);
            return outerLetters + alphaStr3 + letter2 + betaStr3;
          }
          let alpha2 = bottom;
          if (alpha2 < 1) alpha2 = Math.pow(10, alpha2);
          let betaVal = top + Math.log10(alpha2);
          if (top >= sciBound) {
            return letter2 + formatR0Arg(betaVal, precision);
          }
          let alphaStr2 = regularFormat(alpha2, precision);
          let betaStr2 = formatR0Arg(top, precision);
          return alphaStr2 + letter2 + betaStr2;
        }
        let letter = letterName(Math.max(h, 23));
        let alpha = bottom;
        if (alpha < 1) alpha = Math.pow(10, alpha);
        let alphaStr = regularFormat(alpha, precision);
        let betaStr = formatR0Arg(top, precision);
        return alphaStr + letter + betaStr;
      }
      __name(formatR0AsChainRaw, "formatR0AsChainRaw");
      function formatSingleLetterType(num, precision) {
        if (precision === void 0) precision = 3;
        let v = num instanceof MetaNum ? num.clone() : MetaNum(num);
        if (v.isNaN()) return "NaN";
        if (v.sign === -1 || v.sign === -2) {
          let pos = v.clone();
          pos.sign = v.sign === -1 ? 1 : 2;
          return "-" + formatSingleLetterType(pos, precision);
        }
        if (v.lte(MetaNum.ONE)) return regularFormat(v.toNumber(), precision);
        return tidyTail(ensureBinaryForm(singleLetterBody(v, precision, 0), precision));
      }
      __name(formatSingleLetterType, "formatSingleLetterType");
      function ensureBinaryForm(s, precision) {
        if (!s) return s;
        if (/\d\.\d/.test(s)) return s;
        if (/[A-Z]\d+E/.test(s)) return s;
        let m2 = String(s).match(/^([!@#$%&~?]*)(\d+)([A-Z][a-z]*(?:[A-Z][a-z]*)*)([\d,].*)$/);
        if (m2) return m2[1] + regularFormat(Number(m2[2]), precision) + m2[3] + m2[4];
        if (/\d[A-Z]/.test(s)) return s;
        let m = String(s).match(/^([!@#$%&~?]*)((?:[A-Z][a-z]*)+)([\d,][\d,]*.*)$/);
        if (m) return m[1] + regularFormat(1, precision) + m[2] + m[3];
        return s;
      }
      __name(ensureBinaryForm, "ensureBinaryForm");
      function singleLetterBody(v, precision, depth) {
        let T = Math.max(2, FORMAT_OPTIONS2.repeatLetterThreshold | 0);
        let sciBound = Math.pow(10, FORMAT_OPTIONS2.sciThreshold);
        if (v.layer === 0 && v.array.length === 1 && v.array[0].length === 1) {
          let n = v.toNumber();
          if (isFinite(n) && n < 1e15) return formatR0Arg(n, precision);
        }
        if (v.layer === 0 && v.array.length === 1) {
          let r0c = v.array[0];
          let top = -1, multiCol = false;
          for (let i = 1; i < r0c.length; i++) {
            if (r0c[i] > 0) {
              if (top >= 0) {
                multiCol = true;
                break;
              }
              top = i;
            }
          }
          let b = r0c[0];
          let cnt = top >= 1 ? Math.round(r0c[top]) : 0;
          if (!multiCol && top >= 1 && cnt >= 1 && Math.abs(r0c[top] - cnt) < 1e-9 && isFinite(b) && b >= 1 && b < sciBound) {
            let lv2 = top, rep2 = cnt;
            if (rep2 <= T) {
              let beta2 = Math.floor(b + 1e-12), frac2 = b - beta2;
              let alpha2 = Math.pow(10, frac2);
              if (alpha2 >= 10 - 1e-6) {
                alpha2 = 1;
                beta2 += 1;
              }
              return letterName(lv2).repeat(rep2 - 1) + regularFormat(alpha2, precision) + letterName(lv2) + formatR0Arg(beta2, precision);
            }
          }
        }
        let pol = null;
        if (v.layer === 0) {
          try {
            pol = polarizeFiniteChain(
              v.array[0].slice(0),
              v.array.length > 1 ? v.array.slice(1) : null
            );
          } catch (e) {
            pol = null;
          }
        }
        if (pol && isFinite(pol.bottom) && pol.bottom > 0 && isFinite(pol.repeation) && pol.repeation >= 1 && isFinite(pol.arrows)) {
          let L = Math.round(pol.arrows);
          let reps = pol.repeation;
          if (L >= 23) {
            let pair = aaDiagonalPair(pol);
            return regularFormat(pair.mant, precision) + "Aa" + commaFormat(pair.beta);
          }
          if (L >= 1) {
            if (reps > T && L <= 21 && pol.bottom >= 1 && pol.bottom < 10) return polarizedText(pol, precision);
            let renderStructural = /* @__PURE__ */ __name(function(lv, rp) {
              let letter = letterName(lv);
              let b = pol.bottom;
              let beta = Math.floor(b + 1e-12);
              let frac = b - beta;
              if (frac < 0) {
                frac += 1;
                beta -= 1;
              }
              let alpha = Math.pow(10, frac);
              if (alpha < 1) alpha *= 10;
              return letter.repeat(Math.max(rp - 1, 0)) + regularFormat(alpha, precision) + letter + formatR0Arg(beta, precision);
            }, "renderStructural");
            if (reps <= T) return renderStructural(L, reps);
            let own = null;
            if (singleDepth < 2) {
              singleDepth++;
              try {
                own = formatCore(v, precision);
              } catch (e) {
                own = null;
              } finally {
                singleDepth--;
              }
              if (own && distinctLetterTypes(own).length <= 1) return own;
            }
            if (reps <= 64) return renderStructural(L, reps);
            return own || formatCore(v, precision);
          }
        }
        if (depth < 2) {
          for (let lv = 1; lv <= 6; lv++) {
            let x = gammaArgOf(v, lv, 40);
            if (x === null || !isFinite(x) || !(x >= 1)) continue;
            let check = MetaNum(10).arrow(lv)(x);
            if (check.eq_tolerance(v, 1e-9)) return formatGammaBinary(x, lv, precision);
          }
        }
        return formatCore(v, precision);
      }
      __name(singleLetterBody, "singleLetterBody");
      function composeLetterChain(prefix, r0, r0Str, precision) {
        let combined = prefix + r0Str;
        if (fullChainMode) return combined;
        if (distinctLetterTypes(combined).length <= 2) return combined;
        try {
          let r0Val = new MetaNum({ sign: 1, layer: 0, array: [r0.slice(0)] });
          let alt = formatSingleLetterType(r0Val, precision);
          if (alt && distinctLetterTypes(alt).length === 1) return prefix + alt;
        } catch (e) {
        }
        return combined;
      }
      __name(composeLetterChain, "composeLetterChain");
      function formatR0AsChain(r0, precision, used) {
        let out = formatR0AsChainRaw(r0, precision, used);
        if (out === null || out === void 0) return out;
        if (fullChainMode) return out;
        if (distinctLetterTypes(out).length <= 2) return out;
        let v = new MetaNum({ sign: 1, layer: 0, array: [r0.slice(0)] });
        let alt = formatSingleLetterType(v, precision);
        if (alt && distinctLetterTypes(alt).length <= 2) return alt;
        return out;
      }
      __name(formatR0AsChain, "formatR0AsChain");
      function formatFull(num, precision, small) {
        const saved = fullChainMode;
        fullChainMode = true;
        try {
          return tidyTail(formatCore(num, precision === void 0 ? 3 : precision, !!small));
        } finally {
          fullChainMode = saved;
        }
      }
      __name(formatFull, "formatFull");
      function format2(num, precision, small) {
        let p = precision === void 0 ? 3 : precision;
        let v = num instanceof MetaNum ? num.clone() : MetaNum(num);
        if (v.isNaN()) return "NaN";
        let noise = roundingNoise, largest = 0;
        v.array.forEach(function(row) {
          row.forEach(function(x) {
            largest = Math.max(largest, x);
          });
        });
        if (v.layer > 0 || v.array.length > 1) roundingNoise = 3e-6;
        else roundingNoise = v.array[0].length > 1 ? Math.min(3e-6, 3e-11 + 1e-12 * largest) : 3e-14;
        try {
          let level = (FORMAT_OPTIONS2.layerStyle === "omega" || FORMAT_OPTIONS2.layerStyle === "names" || typeof FORMAT_OPTIONS2.layerStyle === "function") && v.sign === 1 ? omegaText(v, p, small) : null;
          if (level !== null) return level;
          let text = formatCanonical(v, p, small);
          if (FORMAT_OPTIONS2.gradualLetters) text = shortenLetter(text, v, p, small);
          if (FORMAT_OPTIONS2.layerStyle !== "epsilon" || v.sign !== 1 || !/[!@#$%&~<>?]/.test(text)) return text;
          let name = formatAaCascade(v, p) !== null && v.array[v.array.length - 1].length - 1;
          if (name && name < Math.max(2, FORMAT_OPTIONS2.multiLetterLimit)) return regularFormat(2, FORMAT_OPTIONS2.multiLetterDigits) + "A" + "a".repeat(name) + "10";
          return tidyTail(epsilonText(v));
        } finally {
          roundingNoise = noise;
        }
      }
      __name(format2, "format");
      var LETTER_DIGITS = ["sciDecimalPlaces", "singleLetterDigits", "multiLetterDigits"];
      function shortenLetter(text, v, p, small) {
        let find = /(\d+\.(\d+))([A-Z][a-z]*)(\d[\d,]*)$/, tail = find.exec(text);
        if (tail === null || FORMAT_OPTIONS2.significantDigits > 0) return text;
        let kind = tail[3] === "E" ? 0 : tail[3].length === 1 ? 1 : 2;
        let placesAt = /* @__PURE__ */ __name(function(beta2) {
          return gradualPlaces(String(beta2).length, FORMAT_OPTIONS2[LETTER_DIGITS[kind]] | 0, FORMAT_OPTIONS2.sciDecimalThreshold | 0, ["scientific", "letters", "names"][kind]);
        }, "placesAt");
        let alpha = Number(tail[1]), beta = Number(tail[4].replace(/,/g, "")), places = placesAt(beta);
        if (places >= tail[2].length) return text;
        if (roundingMode() === "round" && kind > 0 && /^50*$/.test(tail[2].slice(places))) {
          let option = LETTER_DIGITS[kind], digits = FORMAT_OPTIONS2[option];
          FORMAT_OPTIONS2[option] = 9;
          try {
            let exact = find.exec(formatCanonical(v, p, small));
            if (exact !== null && exact[3] === tail[3]) {
              alpha = Number(exact[1]);
              beta = Number(exact[4].replace(/,/g, ""));
            }
          } finally {
            FORMAT_OPTIONS2[option] = digits;
          }
        }
        let shown = roundDecimals2(alpha, places, roundingMode(), 0);
        if (Number(shown) >= 10) shown = roundDecimals2(10, placesAt(beta + 1), "round", 0);
        return tidyTail(text.slice(0, tail.index) + shown + tail[3] + commaFormat(beta));
      }
      __name(shortenLetter, "shortenLetter");
      function formatCanonical(v, p, small) {
        if (v.sign === 1 && v.layer === 0 && v.array.length > 1) {
          let finiteRows = v.array.slice(1).filter((r) => r.length === 2), ordinalRows = v.array.slice(1).filter((r) => r.length > 2);
          let text = ordinalRows.length > 0 && formatAaCascade(v, p) === null ? ordinalText(v.array[0], finiteRows, ordinalRows, FORMAT_OPTIONS2.multiLetterDigits) : null;
          if (text !== null) return tidyTail(text);
        }
        let raw = formatFull(v, p, small);
        return tidyTail(binaryLetterCanonical(v, p, raw));
      }
      __name(formatCanonical, "formatCanonical");
      function binaryLetterCanonical(v, precision, raw) {
        if (distinctLetterTypes(raw).length <= 2) return raw;
        if (v.sign !== 1) return raw;
        if (v.layer === 0 && v.array.length === 1) {
          let r0 = v.array[0];
          let top = -1;
          for (let i = r0.length - 1; i >= 1; i--) {
            if (r0[i] > 0) {
              top = i;
              break;
            }
          }
          if (top >= 1 && top <= 26) {
            let count = Math.round(r0[top]);
            if (count >= 1 && count <= 64 && Math.abs(r0[top] - count) < 1e-9) {
              let rest = r0.slice(0);
              rest[top] = 0;
              let rv = new MetaNum({ sign: 1, layer: 0, array: [rest] });
              if (rv.gt(1)) {
                let tail = formatSingleLetterType(rv, precision);
                let out = letterName(top).repeat(count) + tail;
                if (distinctLetterTypes(out).length <= 2) return out;
              }
            }
          }
        }
        if (v.layer === 0 && v.array.length > 1) {
          let ordLetter = getOrdinalLetter(v.array.slice(1));
          if (ordLetter) {
            let r0v = new MetaNum({ sign: 1, layer: 0, array: [v.array[0].slice(0)] });
            if (r0v.gt(1)) {
              let tail = formatSingleLetterType(r0v, precision);
              let out = ordLetter + tail;
              if (distinctLetterTypes(out).length <= 2) return out;
            }
          }
        }
        let alt = formatSingleLetterType(v, precision);
        return distinctLetterTypes(alt).length <= 2 ? alt : raw;
      }
      __name(binaryLetterCanonical, "binaryLetterCanonical");
      function formatFiniteRowChain(r0, finiteRows, precision) {
        function levelCount(lv) {
          if (lv < r0.length && (r0[lv] || 0) > 0) return r0[lv];
          for (let i = 0; i < finiteRows.length; i++) {
            if (finiteRows[i][1] === lv) return finiteRows[i][0];
          }
          return 0;
        }
        __name(levelCount, "levelCount");
        let topLv = 0, c1 = 0;
        for (let i = 1; i < r0.length; i++) {
          if ((r0[i] || 0) > 0) {
            topLv = i;
            c1 = r0[i];
          }
        }
        for (let i = 0; i < finiteRows.length; i++) {
          if (finiteRows[i][1] > topLv) {
            topLv = finiteRows[i][1];
            c1 = finiteRows[i][0];
          }
        }
        if (topLv === 0) return formatR0Arg(r0[0], precision);
        let effThreshold = Math.max(2, FORMAT_OPTIONS2.repeatLetterThreshold);
        if (topLv >= 23) {
          let pol = polarizeFiniteChain(r0, finiteRows);
          if (pol && isFinite(pol.bottom) && pol.bottom > 0 && isFinite(pol.arrows)) {
            let pair = aaDiagonalPair(pol);
            return regularFormat(pair.mant, precision) + "Aa" + commaFormat(pair.beta);
          }
          let lastRow = finiteRows[finiteRows.length - 1];
          if (lastRow) return lastRow[0] + "Aa" + commaFormat(lastRow[1]);
          return formatR0AsChain(r0.slice(0), precision);
        }
        if (c1 >= effThreshold + 1) {
          let lv = topLv + 1;
          if (lv <= 19) {
            let num = new MetaNum({ sign: 1, layer: 0, array: [r0.slice(0)].concat(finiteRows.map((r) => r.slice(0))) });
            let bx = gammaArgOf(num, lv, 40);
            if (bx !== null && isFinite(bx) && bx >= 2) return formatGammaBinary(bx, lv, precision);
          }
          let pol = polarizeFiniteChain(r0, finiteRows);
          if (pol && isFinite(pol.bottom) && pol.bottom > 0 && isFinite(pol.arrows)) {
            if (lv >= 23) {
              let pair = aaDiagonalPair(pol);
              return regularFormat(pair.mant, precision) + "Aa" + commaFormat(pair.beta);
            }
            if (pol.bottom >= 1) {
              return regularFormat(pol.bottom, precision) + letterName(lv) + commaFormat(pol.repeation);
            }
          }
        }
        let secondLv = 0, c2 = 0;
        for (let s = topLv - 1; s >= 1; s--) {
          let c = levelCount(s);
          if (c > 0) {
            secondLv = s;
            c2 = c;
            break;
          }
        }
        if (secondLv >= 1 && c2 <= effThreshold) {
          let restR0 = r0.slice(0, Math.min(secondLv + 1, r0.length));
          let restRows = finiteRows.filter((r) => r[1] <= secondLv);
          if (restRows.length === 0) {
            let arg = formatR0AsChain(restR0, precision);
            let text = letterName(topLv).repeat(Math.min(c1, effThreshold)) + arg;
            if (arg && distinctLetterTypes(text).length <= 2) return text;
          }
          let pol = polarizeFiniteChain(restR0, restRows);
          if (pol && pol.arrows === secondLv && isFinite(pol.bottom) && pol.bottom >= 1) {
            return letterName(topLv).repeat(Math.min(c1, effThreshold)) + polarizedText(pol, precision);
          }
          if (secondLv <= 19) {
            let num = new MetaNum({ sign: 1, layer: 0, array: [restR0].concat(restRows.map((r) => r.slice(0))) });
            let bx = gammaArgOf(num, secondLv, 40);
            if (bx !== null && isFinite(bx) && bx >= 2) {
              let prefix = letterName(topLv).repeat(Math.min(c1, effThreshold));
              return prefix + formatGammaBinary(bx, secondLv, precision);
            }
          }
        }
        let topRow = finiteRows[finiteRows.length - 1];
        if (finiteRows.length >= 1 && topRow && topRow[1] === topLv && Number.isInteger(topRow[0]) && topRow[0] >= 1 && topRow[0] <= effThreshold) {
          let restR0 = r0.slice(0);
          for (let i = 0; i < finiteRows.length - 1; i++) {
            let r = finiteRows[i];
            while (restR0.length <= r[1]) restR0.push(0);
            restR0[r[1]] = r[0];
          }
          let innerStr = formatR0AsChain(restR0, precision);
          if (innerStr) return letterName(topLv).repeat(topRow[0]) + innerStr;
        }
        let polF = polarizeFiniteChain(r0, finiteRows);
        if (polF && isFinite(polF.bottom) && polF.bottom >= 1) {
          return regularFormat(polF.bottom, precision) + letterName(topLv) + commaFormat(polF.repeation);
        }
        return formatR0AsChain(r0.slice(0), precision);
      }
      __name(formatFiniteRowChain, "formatFiniteRowChain");
      function formatOrdinal(num, precision, precision4) {
        let r0 = num.array[0];
        let ordRows = num.array.slice(1);
        let finiteRows = [];
        let ordinalRows = [];
        for (let i = 0; i < ordRows.length; i++) {
          if (ordRows[i].length === 2) finiteRows.push(ordRows[i]);
          else ordinalRows.push(ordRows[i]);
        }
        if (finiteRows.length > 0 && ordinalRows.length === 0) {
          return formatFiniteRowChain(r0, finiteRows, precision4);
        }
        if (finiteRows.length > 0 && ordinalRows.length > 0) {
          let prefixLetter = getOrdinalLetter(ordinalRows);
          if (prefixLetter) {
            return prefixLetter + formatFiniteRowChain(r0, finiteRows, precision4);
          }
        }
        ordRows = ordinalRows;
        let allAaOnly = true;
        let totalAaCount = 0;
        let aaZeroCount = -1;
        for (let i = 0; i < ordRows.length; i++) {
          let row = ordRows[i];
          if (row.length < 3) {
            allAaOnly = false;
            break;
          }
          let diag = row[row.length - 1];
          let vals = row.slice(1, row.length - 1);
          if (diag !== 1 || !vals.every((v) => v === 0)) {
            allAaOnly = false;
            break;
          }
          let nZeros = vals.length;
          if (aaZeroCount === -1) aaZeroCount = nZeros;
          else if (nZeros !== aaZeroCount) {
            allAaOnly = false;
            break;
          }
          totalAaCount += row[0] || 1;
        }
        if (allAaOnly && totalAaCount > 0) {
          let baseHeight;
          if (aaZeroCount === 1) {
            baseHeight = 23;
          } else {
            let nLetters = aaZeroCount + 1;
            let offset = 0;
            for (let k = 2; k < nLetters; k++) {
              offset += Math.pow(26, k);
            }
            baseHeight = 23 + offset;
          }
          let letter2 = letterName(baseHeight);
          let effThreshold = Math.max(2, FORMAT_OPTIONS2.multiLetterRepeatThreshold);
          let hasMultiLevelR02 = r0.length > 1 && (r0[1] || 0) + (r0[2] || 0) + (r0[3] || 0) > 0;
          if (hasMultiLevelR02) {
            let argStr = formatR0AsChain(r0, precision4);
            if (totalAaCount >= effThreshold && aaZeroCount === 1) {
              let finalLevel = baseHeight + 1;
              let finalParam = totalAaCount + 1;
              let finalLetter = letterName(finalLevel);
              let r0Base = r0[0];
              let r0Bottom = Math.pow(10, r0Base - Math.floor(r0Base));
              let mantissa = Math.log10(Math.max(r0Bottom, 1e-3)) + Math.log10(Math.max(finalParam, 1)) * 0.4 + 1.6;
              return regularFormat(mantissa, precision4) + finalLetter + commaFormat(finalParam);
            } else if (totalAaCount > 1) {
              let tokAa = letterTokenOf(baseHeight);
              if (tokAa.sym) {
                return composeLetterChain(
                  tokAa.sym + tokAa.letter,
                  r0,
                  argStr,
                  precision4
                );
              }
              let repArgStr = argStr;
              if (totalAaCount > 64) {
                let r0Bottom = Math.pow(10, r0[0] - Math.floor(r0[0]));
                let repParam = totalAaCount + 1;
                let mantissa = Math.log10(Math.max(r0Bottom, 1e-3)) + Math.log10(Math.max(repParam, 1)) * 0.4 + 1.6;
                return regularFormat(mantissa, precision4) + letterName(baseHeight + 1) + commaFormat(repParam);
              }
              return composeLetterChain(letter2.repeat(totalAaCount), r0, repArgStr, precision4);
            } else {
              let tokAa = letterTokenOf(baseHeight);
              if (tokAa.sym) {
                return composeLetterChain(tokAa.sym + tokAa.letter, r0, argStr, precision4);
              }
              return composeLetterChain(letter2, r0, argStr, precision4);
            }
          } else {
            let base2 = r0[0];
            let alpha2 = Math.pow(10, base2 - Math.floor(base2));
            if (alpha2 < 1) alpha2 *= 10;
            let alphaStr2 = regularFormat(alpha2, precision4);
            let top2 = Math.floor(base2);
            let betaStr2 = formatR0Arg(top2, precision4);
            let collapseAt = effThreshold + 1;
            if (totalAaCount >= collapseAt) {
              let arg = totalAaCount + 1;
              let mantVal = Math.log10(Math.max(alpha2, 1e-3)) + Math.log10(Math.max(arg, 1)) * 0.4 + 1.6;
              let newHeight = baseHeight + 1;
              let newLetter = letterName(newHeight);
              return regularFormat(mantVal, precision4) + newLetter + formatR0Arg(arg, precision4);
            } else if (totalAaCount > 1) {
              let outerLetters = letter2.repeat(totalAaCount - 1);
              return outerLetters + alphaStr2 + letter2 + betaStr2;
            } else {
              let diagMant = 2 * Math.pow(5, base2 - Math.floor(base2));
              let diagBeta = top2;
              let multiLimit = Math.max(2, FORMAT_OPTIONS2.multiLetterLimit | 0);
              if (aaZeroCount >= 2 && (base2 !== top2 || aaZeroCount + 1 > multiLimit)) {
                let argStr = String(base2);
                if (/e-/i.test(argStr)) argStr = base2.toFixed(20);
                argStr = argStr.replace(/e\+?/i, "E");
                if (aaZeroCount <= MULTI_TOKEN_CAP) return letter2 + argStr;
                return "!" + regularFormat(1, precision4) + letterName(aaZeroCount) + argStr;
              }
              return regularFormat(diagMant, precision4) + letter2 + commaFormat(diagBeta);
            }
          }
        }
        let gapStr = null;
        {
          let topRow = ordRows[ordRows.length - 1];
          if (topRow && topRow.length >= 3) {
            let oc = topRow.slice(1);
            let carried = false;
            for (let gi = 0; gi < oc.length; gi++) {
              let gc = oc[gi];
              let gbound = gi === oc.length - 1 ? 26 : 25;
              if (typeof gc !== "number" || !isFinite(gc) || gc < 0 || Math.round(gc) > gbound) {
                carried = true;
                break;
              }
            }
            if (carried) {
              let g = snapCoeffsToGrid(oc);
              let gdiag = g[g.length - 1];
              let gvals = g.slice(0, g.length - 1);
              let gh = 23 + (gdiag - 1) * 26 + (gvals.length ? gvals[0] : 0);
              if (gvals.length >= 2) {
                let goffset = 0;
                for (let gk = 2; gk <= gvals.length; gk++) goffset += Math.pow(26, gk);
                let gn = (gdiag - 1) * Math.pow(26, gvals.length);
                for (let gj = 0; gj < gvals.length; gj++) gn += gvals[gj] * Math.pow(26, gj);
                gh = 23 + goffset + gn;
              }
              let gbeta = (topRow[0] || 1) + 2;
              for (let g2 = oc.length - 1; g2 >= 0; g2--) {
                let gc2 = Math.round(oc[g2]);
                let gbound = g2 === oc.length - 1 ? 26 : 25;
                if (isFinite(gc2) && gc2 > gbound) {
                  gbeta = gc2 + 1;
                  break;
                }
              }
              let gtok = letterTokenOf(gh);
              let gbase = r0[0];
              let galpha = Math.pow(10, gbase - Math.floor(gbase));
              if (galpha < 1) galpha *= 10;
              if (gtok.sym) {
                gapStr = emitLetterToken(
                  gtok,
                  regularFormat(gtok.mant, precision4),
                  formatR0Arg(gbeta, precision4),
                  precision4
                );
              } else {
                gapStr = regularFormat(
                  diagonalMantissa(gtok.letter, Math.log10(galpha)),
                  precision4
                ) + gtok.letter + formatR0Arg(gbeta, precision4);
              }
            }
          }
        }
        if (gapStr !== null) return gapStr;
        let allSameLetter = true;
        let totalRepeat = 0;
        let baseLetterHeight = -1;
        for (let i = 0; i < ordRows.length; i++) {
          let row = ordRows[i];
          if (row.length < 3) {
            allSameLetter = false;
            break;
          }
          let g = snapCoeffsToGrid(row.slice(1));
          let diag = g[g.length - 1];
          let vals = g.slice(0, g.length - 1);
          let nVals = vals.length;
          let height = 0;
          if (nVals === 1) {
            height = 23 + (diag - 1) * 26 + vals[0];
          } else {
            let offset = 0;
            for (let k = 2; k <= nVals; k++) {
              offset += Math.pow(26, k);
            }
            let n = (diag - 1) * Math.pow(26, nVals);
            for (let j = 0; j < nVals; j++) {
              n += vals[j] * Math.pow(26, j);
            }
            height = 23 + offset + n;
          }
          if (baseLetterHeight === -1) {
            baseLetterHeight = height;
          } else if (height !== baseLetterHeight) {
            allSameLetter = false;
            break;
          }
          totalRepeat += row[0] || 1;
        }
        if (allSameLetter && totalRepeat > 0 && baseLetterHeight >= 23) {
          let base2 = r0[0];
          let alpha2 = Math.pow(10, base2 - Math.floor(base2));
          if (alpha2 < 1) alpha2 *= 10;
          let alphaStr2 = regularFormat(alpha2, precision4);
          let top2 = Math.floor(base2);
          let betaStr2 = formatR0Arg(top2, precision4);
          let effThreshold = Math.max(2, FORMAT_OPTIONS2.multiLetterRepeatThreshold);
          let collapseAt = effThreshold + 1;
          let hasMultiLevelR02 = r0.length > 1;
          if (hasMultiLevelR02) {
            let r0Str = formatR0AsChain(r0, precision4);
            let letter2 = letterName(baseLetterHeight);
            let tokAdv = letterTokenOf(baseLetterHeight + 1);
            if (totalRepeat >= collapseAt && tokAdv.sym) {
              return emitLetterToken(
                tokAdv,
                regularFormat(tokAdv.mant, precision4),
                r0Str,
                precision4
              );
            }
            if (totalRepeat >= collapseAt) {
              let mantissa = Math.log10(Math.max(alpha2, 1e-3)) + totalRepeat;
              let newLetter = letterName(baseLetterHeight + 1);
              let betaInt = Math.floor(mantissa);
              return regularFormat(diagonalMantissa(newLetter, mantissa), precision4) + newLetter + commaFormat(betaInt);
            } else if (totalRepeat > 1) {
              let outerLetters = letter2.repeat(totalRepeat);
              return composeLetterChain(outerLetters, r0, r0Str, precision4);
            } else {
              return composeLetterChain(letter2, r0, r0Str, precision4);
            }
          }
          if (totalRepeat >= collapseAt) {
            let tokAdv = letterTokenOf(baseLetterHeight + 1);
            if (tokAdv.sym) {
              return emitLetterToken(tokAdv, regularFormat(tokAdv.mant, precision4), betaStr2, precision4);
            }
            let mantissa = Math.log10(Math.max(alpha2, 1e-3)) + totalRepeat;
            let newHeight = baseLetterHeight + 1;
            let letter2 = letterName(newHeight);
            let mantVal = diagonalMantissa(letter2, mantissa);
            return regularFormat(mantVal, precision4) + letter2 + formatR0Arg(totalRepeat + 1, precision4);
          } else if (totalRepeat > 1) {
            let letter2 = letterName(baseLetterHeight);
            let tokRep = letterTokenOf(baseLetterHeight);
            if (tokRep.sym) {
              return emitLetterToken(tokRep, alphaStr2, betaStr2, precision4);
            }
            let outerLetters = letter2.repeat(totalRepeat - 1);
            return outerLetters + alphaStr2 + letter2 + betaStr2;
          } else {
            let letter2 = letterName(baseLetterHeight);
            let tokSingle = letterTokenOf(baseLetterHeight);
            if (tokSingle.sym) {
              if (letter2.length >= 2 && letter2[letter2.length - 1] === "a") {
                let diagMant = 2 * Math.pow(5, base2 - Math.floor(base2));
                return tokSingle.sym + regularFormat(diagMant, precision4) + tokSingle.letter + formatR0Arg(tokSingle.arg, precision4);
              }
              return emitLetterToken(tokSingle, alphaStr2, betaStr2, precision4);
            }
            if (letter2.length >= 2 && letter2[letter2.length - 1] === "a") {
              let diagMant = 2 * Math.pow(5, base2 - Math.floor(base2));
              return regularFormat(diagMant, precision4) + letter2 + betaStr2;
            }
            return alphaStr2 + letter2 + betaStr2;
          }
        }
        {
          let letterCounts = {};
          let heights = [];
          for (let i = 0; i < ordRows.length; i++) {
            let row = ordRows[i];
            if (row.length < 2) continue;
            let height = -1;
            if (row.length === 2) {
              height = 23;
            } else {
              let g2 = snapCoeffsToGrid(row.slice(1));
              let diag = g2[g2.length - 1];
              let vals = g2.slice(0, g2.length - 1);
              let nVals = vals.length;
              if (nVals === 1) {
                height = 23 + (diag - 1) * 26 + vals[0];
              } else {
                let offset = 0;
                for (let k = 2; k <= nVals; k++) offset += Math.pow(26, k);
                let n = (diag - 1) * Math.pow(26, nVals);
                for (let j = 0; j < nVals; j++) n += vals[j] * Math.pow(26, j);
                height = 23 + offset + n;
              }
            }
            if (height < 0) continue;
            let count = row[0] || 1;
            if (!(height in letterCounts)) heights.push(height);
            letterCounts[height] = (letterCounts[height] || 0) + count;
          }
          if (heights.length >= 1) {
            heights.sort((a, b) => a - b);
            if (heights.length > 2) {
              let keepLo = heights[heights.length - 2];
              for (let i = 0; i < heights.length - 2; i++) delete letterCounts[heights[i]];
              heights = Object.keys(letterCounts).map(Number).sort((a, b) => a - b);
            }
            if (heights.length >= 1) {
              let effTh = Math.max(2, FORMAT_OPTIONS2.multiLetterRepeatThreshold);
              let collapseAt = effTh + 1;
              let base2 = r0[0];
              let r0Alpha = Math.pow(10, base2 - Math.floor(base2));
              if (r0Alpha < 1) r0Alpha *= 10;
              let frac = base2 - Math.floor(base2);
              if (frac < 0) frac += 1;
              let collapseMant = /* @__PURE__ */ __name(function(h, count) {
                let arg = count + 1;
                if (h === 23) {
                  return regularFormat(Math.log10(Math.max(r0Alpha, 1e-3)) + Math.log10(Math.max(arg, 1)) * 0.4 + 1.6, precision4);
                }
                return regularFormat(r0Alpha, precision4);
              }, "collapseMant");
              let collapseStr = /* @__PURE__ */ __name(function(h, count) {
                let tok = letterTokenOf(h + 1);
                if (tok.sym) {
                  return tok.sym + regularFormat(tok.mant, precision4) + tok.letter + formatR0Arg(count + 1, precision4);
                }
                return collapseMant(h, count) + tok.letter + formatR0Arg(count + 1, precision4);
              }, "collapseStr");
              let hTop = heights[heights.length - 1];
              let cTop = letterCounts[hTop] || 1;
              let hLow = heights.length >= 2 ? heights[heights.length - 2] : -1;
              let cLow = hLow < 0 ? 0 : letterCounts[hLow] || 1;
              if (hLow < 0) {
                if (cTop >= collapseAt) return collapseStr(hTop, cTop);
                let tok = letterTokenOf(hTop);
                if (tok.sym) return emitLetterToken(
                  tok,
                  regularFormat(r0Alpha, precision4),
                  formatR0Arg(Math.floor(base2), precision4),
                  precision4
                );
                let aStr = tok.letter.length >= 2 && tok.letter[tok.letter.length - 1] === "a" ? regularFormat(2 * Math.pow(5, frac), precision4) : regularFormat(r0Alpha, precision4);
                return tok.letter.repeat(Math.max(cTop - 1, 0)) + aStr + tok.letter + formatR0Arg(Math.floor(base2), precision4);
              }
              let lowTok = letterTokenOf(hLow);
              let innerStr;
              if (cLow >= collapseAt) {
                innerStr = collapseStr(hLow, cLow);
              } else {
                let aStr = regularFormat(r0Alpha, precision4);
                innerStr = lowTok.letter.repeat(Math.max(cLow - 1, 0)) + aStr + lowTok.letter + formatR0Arg(Math.floor(base2), precision4);
              }
              if (cTop >= collapseAt) return collapseStr(hTop, cTop);
              let topTok = letterTokenOf(hTop);
              if (topTok.sym) {
                if (cLow >= collapseAt) {
                  return topTok.sym + regularFormat(topTok.mant, precision4) + topTok.letter + collapseStr(hLow, cLow);
                }
                return topTok.sym + regularFormat(topTok.mant, precision4) + topTok.letter + formatR0Arg(topTok.arg, precision4);
              }
              return topTok.letter.repeat(Math.min(cTop, effTh)) + innerStr;
            }
          }
        }
        let letter = getOrdinalLetter(ordRows);
        if (!letter) {
          let pol = metaPolarize(r0.slice(0));
          let h = pol.height;
          letter = letterName(Math.max(h, 23));
          let bottomVal = Math.log10(Math.max(pol.bottom, 1)) + pol.top;
          return regularFormat(bottomVal, precision4) + letter + commaFormat(Math.max(h, 23));
        }
        let hasMultiLevelR0 = r0.length > 1;
        if (hasMultiLevelR0) {
          let r0Str = formatR0AsChain(r0, precision4);
          return composeLetterChain(letter, r0, r0Str, precision4);
        }
        let base = r0[0];
        let alpha = Math.pow(10, base - Math.floor(base));
        if (alpha < 1) alpha *= 10;
        let alphaStr = regularFormat(alpha, precision4);
        let top = Math.floor(base);
        let betaStr = formatR0Arg(top, precision4);
        let tokens = [];
        let current = "";
        for (let i = 0; i < letter.length; i++) {
          let c = letter[i];
          if (c >= "A" && c <= "Z") {
            if (current.length > 0) tokens.push(current);
            current = c;
          } else {
            current += c;
          }
        }
        if (current.length > 0) tokens.push(current);
        if (tokens.length <= 1) {
          return alphaStr + letter + betaStr;
        }
        let lastToken = tokens.pop();
        let outerTokens = tokens.join("");
        return outerTokens + alphaStr + lastToken + betaStr;
      }
      __name(formatOrdinal, "formatOrdinal");
      function formatWhole(num) {
        return format2(num, 0);
      }
      __name(formatWhole, "formatWhole");
      function formatSmall(num, precision = 2) {
        return format2(num, precision, true);
      }
      __name(formatSmall, "formatSmall");
      if (typeof module !== "undefined" && module.exports) {
        module.exports = { format: format2, formatFull, formatWhole, formatSmall, formatSingleLetterType, metaPolarize, letterName, symbolName: symbolName2, getOrdinalLetter, formatR0AsChain, FORMAT_OPTIONS: FORMAT_OPTIONS2, polarizeFiniteChain, gammaArgOf, formatGammaBinary, ordinalPosition: ordinalPosition2, leadingLevel: leadingLevel2, roundDecimals: roundDecimals2 };
      }
    }
  });

  // metanum.js
  var require_metanum = __commonJS({
    "metanum.js"(exports, module) {
      (function(globalScope) {
        "use strict";
        var MetaNum = {
          maxRows: 20,
          maxCols: 20,
          serializeMode: 0,
          debug: 0
        }, external = true, metaNumError = "[MetaNumError] ", invalidArgument = metaNumError + "Invalid argument: ", MAX_SAFE_INTEGER = 9007199254740991, MAX_E = Math.log10(MAX_SAFE_INTEGER), MIN_NORMAL = 22250738585072014e-324, P = {}, Q = {}, R = {};
        R.ZERO = 0;
        R.ONE = 1;
        R.NEGATIVE_ONE = -1;
        R.TWO = 2;
        R.TEN = 10;
        R.E = Math.E;
        R.LN2 = Math.LN2;
        R.LN10 = Math.LN10;
        R.LOG2E = Math.LOG2E;
        R.LOG10E = Math.LOG10E;
        R.PI = Math.PI;
        R.SQRT1_2 = Math.SQRT1_2;
        R.SQRT2 = Math.SQRT2;
        R.MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;
        R.MIN_SAFE_INTEGER = Number.MIN_SAFE_INTEGER;
        R.NaN = NaN;
        R.POSITIVE_INFINITY = Infinity;
        R.NEGATIVE_INFINITY = -Infinity;
        R.infinity = Infinity;
        R.E_MAX_SAFE_INTEGER = "E" + MAX_SAFE_INTEGER;
        R.EE_MAX_SAFE_INTEGER = "EE" + MAX_SAFE_INTEGER;
        R.TETRATED_MAX_SAFE_INTEGER = "F" + MAX_SAFE_INTEGER;
        R.PENTATED_MAX_SAFE_INTEGER = "G" + MAX_SAFE_INTEGER;
        R.TRITRI = "[[3638334640023.7783, 7625597484984]]";
        R.GRAHAMS_NUMBER = "[[3638334640023.7783,7625597484984,0,1],[63,0,1]]";
        R.TERR3 = "[[10],[1,374389,2],[1,374387,2],[1,374385,2],[1,374383,2],[1,374381,2],[1,374379,2],[1,374377,2],[1,374375,2],[1,374373,2],[1,374371,2]]";
        R.QqQe308 = "QqQe308";
        function cmpArr(a, b) {
          var al = a.length;
          while (al > 0 && a[al - 1] === 0) al--;
          var bl = b.length;
          while (bl > 0 && b[bl - 1] === 0) bl--;
          if (al !== bl) return al > bl ? 1 : -1;
          for (var i = al - 1; i >= 0; i--) {
            if (a[i] > b[i]) return 1;
            if (a[i] < b[i]) return -1;
          }
          return 0;
        }
        __name(cmpArr, "cmpArr");
        function isZeroArr(arr) {
          if (!arr || arr.length === 0) return true;
          for (var i = 0; i < arr.length; i++) {
            if (arr[i] !== 0) return false;
          }
          return true;
        }
        __name(isZeroArr, "isZeroArr");
        function deepCloneArray(arr) {
          var len = arr.length;
          if (len === 1) {
            var r0 = arr[0];
            if (r0.length === 1) return [[r0[0]]];
            if (r0.length === 2) return [[r0[0], r0[1]]];
            return [r0.slice(0)];
          }
          var result = new Array(len);
          for (var i = 0; i < len; i++) {
            result[i] = arr[i].slice(0);
          }
          return result;
        }
        __name(deepCloneArray, "deepCloneArray");
        function RawMetaNum(array, sign, layer) {
          this.array = array;
          this.sign = sign;
          this.layer = layer;
        }
        __name(RawMetaNum, "RawMetaNum");
        RawMetaNum.prototype = P;
        function makeRaw(array, sign, layer) {
          return new RawMetaNum(array, sign, layer);
        }
        __name(makeRaw, "makeRaw");
        function isZeroFast(x) {
          return x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 0;
        }
        __name(isZeroFast, "isZeroFast");
        function isOneFast(x) {
          return (x.sign === 1 || x.sign === 2) && x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 1;
        }
        __name(isOneFast, "isOneFast");
        function isTenFast(x) {
          return x.sign === 1 && x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 10;
        }
        __name(isTenFast, "isTenFast");
        function isNaNFast(x) {
          return x.array[0] !== void 0 && isNaN(x.array[0][0]);
        }
        __name(isNaNFast, "isNaNFast");
        function isInfFast(x) {
          return x.array[0] !== void 0 && x.array[0][0] === Infinity;
        }
        __name(isInfFast, "isInfFast");
        function isBeyondEMaxSafe(x) {
          if (x.sign !== 1) return false;
          if (x.layer > 0 || x.array.length > 1) return true;
          var r0 = x.array[0];
          if (r0.length >= 3) return true;
          if (r0.length === 2) {
            if (r0[1] >= 2) return true;
            if (r0[1] === 1 && r0[0] > MAX_SAFE_INTEGER) return true;
          }
          return false;
        }
        __name(isBeyondEMaxSafe, "isBeyondEMaxSafe");
        function isBeyondEEMaxSafe(x) {
          if (x.sign !== 1) return false;
          if (x.layer > 0 || x.array.length > 1) return true;
          var r0 = x.array[0];
          if (r0.length >= 3) return true;
          if (r0.length === 2) {
            if (r0[1] >= 3) return true;
            if (r0[1] === 2 && r0[0] > MAX_SAFE_INTEGER) return true;
          }
          return false;
        }
        __name(isBeyondEEMaxSafe, "isBeyondEEMaxSafe");
        function makeFromPositiveExp(expVal, negSign) {
          var sgn = negSign ? -1 : 1;
          if (expVal > MAX_SAFE_INTEGER) {
            return makeRaw([[Math.log10(expVal), 2]], sgn, 0);
          }
          if (expVal >= MAX_E) {
            return makeRaw([[expVal, 1]], sgn, 0);
          }
          if (expVal >= 0) {
            return makeRaw([[Math.pow(10, expVal)]], sgn, 0);
          }
          var posExp = -expVal;
          var subSgn = negSign ? -2 : 2;
          if (!_skipCanon) {
            if (posExp < MAX_E) return makeRaw([[Math.pow(10, posExp)]], subSgn, 0);
            return makeRaw([[posExp, 1]], subSgn, 0);
          }
          if (posExp <= 308) {
            return makeRaw([[Math.pow(10, expVal)]], sgn, 0);
          }
          return makeRaw([[posExp, 1]], subSgn, 0);
        }
        __name(makeFromPositiveExp, "makeFromPositiveExp");
        var DIV_EPS_VAL = null;
        var debugMessageSent = false;
        var f_gamma = /* @__PURE__ */ __name(function(n) {
          if (!isFinite(n)) return n;
          if (n < -50) {
            if (n == Math.trunc(n)) return Number.NEGATIVE_INFINITY;
            return 0;
          }
          var scal1 = 1;
          while (n < 10) {
            scal1 = scal1 * n;
            ++n;
          }
          n -= 1;
          var l = 0.9189385332046727;
          l += (n + 0.5) * Math.log(n);
          l -= n;
          var n2 = n * n;
          var np = n;
          l += 1 / (12 * np);
          np *= n2;
          l -= 1 / (360 * np);
          np *= n2;
          l += 1 / (1260 * np);
          np *= n2;
          l -= 1 / (1680 * np);
          np *= n2;
          l += 1 / (1188 * np);
          np *= n2;
          l -= 691 / (360360 * np);
          np *= n2;
          l += 7 / (1092 * np);
          np *= n2;
          l -= 3617 / (122400 * np);
          return Math.exp(l) / scal1;
        }, "f_gamma");
        var f_logGamma = /* @__PURE__ */ __name(function(n) {
          if (!isFinite(n) || n <= 0) return NaN;
          var scalLog = 0;
          while (n < 10) {
            scalLog += Math.log(n);
            ++n;
          }
          n -= 1;
          var l = 0.9189385332046727;
          l += (n + 0.5) * Math.log(n);
          l -= n;
          var n2 = n * n;
          var np = n;
          l += 1 / (12 * np);
          np *= n2;
          l -= 1 / (360 * np);
          np *= n2;
          l += 1 / (1260 * np);
          np *= n2;
          l -= 1 / (1680 * np);
          np *= n2;
          l += 1 / (1188 * np);
          np *= n2;
          l -= 691 / (360360 * np);
          np *= n2;
          l += 7 / (1092 * np);
          np *= n2;
          l -= 3617 / (122400 * np);
          return (l - scalLog) / Math.LN10;
        }, "f_logGamma");
        var OMEGA = 0.5671432904097838;
        var f_lambertw = /* @__PURE__ */ __name(function(z, tol, principal) {
          if (tol === void 0) tol = 1e-10;
          if (principal === void 0) principal = true;
          var w;
          if (!Number.isFinite(z)) return z;
          var p = 2 * (Math.E * z + 1);
          if (p < 1e-8) {
            p = Math.sqrt(Math.max(p, 0)) * (principal ? 1 : -1);
            return -1 + p - p * p / 3 + 11 * p * p * p / 72;
          }
          if (principal) {
            if (z === 0) return z;
            if (z === 1) return OMEGA;
            if (z < 10) w = 0;
            else w = Math.log(z) - Math.log(Math.log(z));
          } else {
            if (z === 0) return -Infinity;
            if (z <= -0.1) w = -2;
            else w = Math.log(-z) - Math.log(-Math.log(-z));
          }
          for (var i = 0; i < 100; ++i) {
            var wn = (z * Math.exp(-w) + w * w) / (w + 1);
            if (Math.abs(wn - w) < tol * Math.abs(wn)) return wn;
            w = wn;
          }
          throw Error("Iteration failed to converge: " + z);
        }, "f_lambertw");
        var d_lambertw = /* @__PURE__ */ __name(function(z, tol, principal) {
          if (tol === void 0) tol = 1e-10;
          if (principal === void 0) principal = true;
          z = new MetaNum(z);
          var w;
          if (!z.isFinite()) return z;
          if (principal) {
            if (z.eq(MetaNum.ZERO)) return z;
            if (z.eq(MetaNum.ONE)) return new MetaNum(OMEGA);
            w = MetaNum.ln(z);
          } else {
            if (z.eq(MetaNum.ZERO)) return MetaNum.NEGATIVE_INFINITY.clone();
            w = MetaNum.ln(z.neg());
          }
          for (var i = 0; i < 100; ++i) {
            var ew = w.neg().exp();
            var wewz = w.sub(z.mul(ew));
            var dd = w.add(MetaNum.ONE).sub(w.add(2).mul(wewz).div(MetaNum.mul(2, w).add(2)));
            if (dd.eq(MetaNum.ZERO)) return w;
            var wn = w.sub(wewz.div(dd));
            if (MetaNum.abs(wn.sub(w)).lt(MetaNum.abs(wn).mul(tol))) return wn;
            w = wn;
          }
          throw Error("Iteration failed to converge: " + z);
        }, "d_lambertw");
        var decimalPlaces = /* @__PURE__ */ __name(function(value, places) {
          var len = places + 1;
          var numDigits = Math.ceil(Math.log10(Math.abs(value)));
          if (numDigits < 100) numDigits = 0;
          if (numDigits === 0 && Math.abs(value) * Math.pow(10, len) > MAX_SAFE_INTEGER) return value;
          var rounded = Math.round(value * Math.pow(10, len - numDigits)) * Math.pow(10, numDigits - len);
          return parseFloat(rounded.toFixed(Math.max(len - numDigits, 0)));
        }, "decimalPlaces");
        var log10PosBigInt = /* @__PURE__ */ __name(function(input) {
          var exp = BigInt(64);
          while (input >= BigInt(1) << exp) exp *= BigInt(2);
          var expdel = exp / BigInt(2);
          while (expdel > BigInt(0)) {
            if (input >= BigInt(1) << exp) exp += expdel;
            else exp -= expdel;
            expdel /= BigInt(2);
          }
          var cutbits = exp - BigInt(54);
          var firstbits = input >> cutbits;
          return Math.log10(Number(firstbits)) + Math.LOG10E / Math.LOG2E * Number(cutbits);
        }, "log10PosBigInt");
        var LONG_STRING_MIN_LENGTH = 17;
        var log10LongString = /* @__PURE__ */ __name(function(str) {
          return Math.log10(Number(str.substring(0, LONG_STRING_MIN_LENGTH))) + (str.length - LONG_STRING_MIN_LENGTH);
        }, "log10LongString");
        var _skipCanon = 0;
        function canonicalizeSubUnit(x) {
          if (_skipCanon) return x;
          if (x.layer !== 0 || x.array.length !== 1) return x;
          var r = x.array[0];
          if (x.sign !== 1 && x.sign !== -1) return x;
          if (r.length === 1) {
            var v = r[0];
            if (!(typeof v === "number") || !isFinite(v) || v <= 0 || v >= 1) return x;
            var rv = 1 / v;
            if (rv > MAX_SAFE_INTEGER) {
              r[0] = -Math.log10(v);
              r[1] = 1;
            } else r[0] = rv;
            x.sign = x.sign === -1 ? -2 : 2;
            return x;
          }
          if (r.length === 2 && r[1] === 1) {
            var e = r[0];
            if (!(typeof e === "number") || !isFinite(e) || e >= 0) return x;
            r[0] = -e;
            x.sign = x.sign === -1 ? -2 : 2;
            return x;
          }
          return x;
        }
        __name(canonicalizeSubUnit, "canonicalizeSubUnit");
        P.normalize = function() {
          var b;
          var x = this;
          if (!x.array || !Array.isArray(x.array) || x.array.length === 0) {
            x.array = [[0]];
          }
          if (x.sign !== 1 && x.sign !== -1 && x.sign !== 2 && x.sign !== -2) {
            var s = Number(x.sign);
            if (isNaN(s)) s = 1;
            x.sign = s < 0 ? -1 : 1;
          }
          if (typeof x.layer !== "number" || !isFinite(x.layer) || x.layer < 0) {
            x.layer = 0;
          }
          x.layer = Math.floor(x.layer);
          for (var i = 0; i < x.array.length; i++) {
            if (!Array.isArray(x.array[i])) {
              x.array[i] = [x.array[i]];
            }
          }
          if (x.array[0] && x.array[0].length > 0) {
            if (isNaN(x.array[0][0])) {
              x.array = [[NaN]];
              x.sign = 1;
              x.layer = 0;
              return x;
            }
            if (!isFinite(x.array[0][0])) {
              var isNegInf = x.array[0][0] === -Infinity || x.sign === -1 || x.sign === -2;
              x.array = [[Infinity]];
              x.sign = isNegInf ? -1 : 1;
              x.layer = 0;
              return x;
            }
          }
          var r0 = x.array[0];
          for (var i = 0; i < r0.length; i++) {
            if (r0[i] === null || r0[i] === void 0) {
              r0[i] = 0;
              continue;
            }
            if (i !== 0 && !Number.isInteger(r0[i])) r0[i] = Math.floor(r0[i]);
          }
          var small = isSmall(x);
          if (!small && x.layer === 0) {
            var hasHigherLevel = false;
            for (var hl = 2; hl < r0.length; hl++) {
              if (r0[hl] > 0) {
                hasHigherLevel = true;
                break;
              }
            }
            if (!hasHigherLevel && r0.length >= 2 && r0[1] === 1 && r0[0] < -308 && isFinite(r0[0])) {
              r0[0] = -r0[0];
              x.sign = x.sign === -1 ? -2 : 2;
              small = true;
            } else if (r0.length === 1 && r0[0] > 0 && r0[0] < 1e-308) {
              var logRecip = -Math.log10(r0[0]);
              if (isFinite(logRecip) && logRecip > 0) {
                r0[0] = logRecip;
                r0[1] = 1;
                x.sign = x.sign === -1 ? -2 : 2;
                small = true;
              }
            }
          }
          do {
            b = false;
            while (r0.length > 1 && r0[r0.length - 1] === 0) {
              r0.pop();
              b = true;
            }
            if ((!small || r0.length === 1 && (x.sign === 2 || x.sign === -2)) && x.layer === 0 && r0[0] > MAX_SAFE_INTEGER) {
              r0[1] = (r0[1] || 0) + 1;
              r0[0] = Math.log10(r0[0]);
              b = true;
            }
            while (!small && x.layer === 0 && r0.length > 1 && r0[0] < MAX_E && r0[1]) {
              r0[0] = Math.pow(10, r0[0]);
              r0[1]--;
              b = true;
            }
            if (!small && x.layer === 0 && r0.length > 2 && !r0[1]) {
              for (var i = 2; !r0[i]; ++i) continue;
              var whole = Math.floor(r0[0]);
              r0[i - 1] = whole;
              r0[0] = r0[0] === whole ? 1 : Math.pow(10, r0[0] - whole);
              r0[i]--;
              b = true;
            }
            for (var i = 1; i < r0.length; i++) {
              if (!small && r0[i] > MAX_SAFE_INTEGER) {
                r0[i + 1] = (r0[i + 1] || 0) + 1;
                r0[0] = r0[i] + 1;
                for (var j = 1; j <= i; j++) r0[j] = 0;
                b = true;
              }
            }
            while (x.array.length > 1 && isZeroArr(x.array[x.array.length - 1])) {
              x.array.pop();
              b = true;
            }
            while (x.array.length > MetaNum.maxRows && x.array[0].length === 1 && x.array[0][0] === 10 && x.array[1].length === 2 && x.array[2].length === 2 && x.array[2][1] === x.array[1][1] + 1 && x.array[1][0] < 10) {
              dropLowestRowExactly(x);
              b = true;
            }
            if (x.array.length > MetaNum.maxRows) {
              x._ordTrunc = true;
              x.array = [x.array[0]].concat(x.array.slice(x.array.length - (MetaNum.maxRows - 1)));
              b = true;
            }
            if (r0.length > MetaNum.maxCols && !b) {
              var r0Settled = !(r0[0] > MAX_SAFE_INTEGER) && !(r0[1] && r0[0] < MAX_E) && !(!r0[1] && r0.length > 2);
              if (r0Settled) {
                var pushedOverflow = false;
                for (var ov = MetaNum.maxCols; ov < r0.length; ov++) {
                  if (r0[ov] > 0) {
                    x.array.push([r0[ov], ov]);
                    r0[ov] = 0;
                    pushedOverflow = true;
                  }
                }
                if (pushedOverflow) b = true;
              }
            }
            for (var i = 0; i < x.array.length; i++) {
              if (i > 0 && x.array[i].length > MetaNum.maxCols) {
                x.array[i] = x.array[i].slice(0, MetaNum.maxCols);
                b = true;
              }
            }
            if (x.array.length === 0) {
              x.array = [[0]];
              b = true;
            }
            for (var i = 0; i < x.array.length; i++) {
              for (var j = 0; j < x.array[i].length; j++) {
                if (x.array[i][j] === null || x.array[i][j] === void 0) {
                  x.array[i][j] = 0;
                  b = true;
                }
                if ((i > 0 || j > 0) && (!isFinite(x.array[i][j]) || isNaN(x.array[i][j]))) {
                  x.array[i][j] = 0;
                  b = true;
                }
              }
            }
            for (var i = 1; i < x.array.length; i++) {
              var row = x.array[i];
              while (row.length > 0 && row[row.length - 1] === 0) {
                row.pop();
                b = true;
              }
            }
            if (x.array.length > 2) {
              var rows2plus = x.array.slice(1);
              rows2plus.sort(function(a, b2) {
                return cmpArr(a, b2);
              });
              var orderChanged = false;
              for (var i = 0; i < rows2plus.length; i++) {
                if (cmpArr(rows2plus[i], x.array[i + 1]) !== 0) {
                  orderChanged = true;
                  break;
                }
              }
              if (orderChanged) {
                for (var i = 0; i < rows2plus.length; i++) {
                  x.array[i + 1] = rows2plus[i].slice(0);
                }
                b = true;
              }
            }
            for (var i = x.array.length - 1; i > 1; i--) {
              var rowA = x.array[i];
              var rowB = x.array[i - 1];
              if (rowA.length === rowB.length && rowA.length >= 2) {
                var same = true;
                for (var k = 1; k < rowA.length; k++) {
                  if (rowA[k] !== rowB[k]) {
                    same = false;
                    break;
                  }
                }
                if (same) {
                  rowB[0] += rowA[0];
                  x.array.splice(i, 1);
                  b = true;
                }
              }
            }
          } while (b);
          if (!x.array.length || !x.array[0]) {
            x.array = [[0]];
            x.sign = isSmall(x) ? 2 : 1;
          }
          if (x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 0 && (x.sign === -1 || x.sign === -2)) {
            x.sign = x.sign === -2 ? 2 : 1;
          }
          return x;
        };
        function canonicalizeResult(x) {
          if (x instanceof MetaNum) canonicalizeSubUnit(x);
          return x;
        }
        __name(canonicalizeResult, "canonicalizeResult");
        function rawMetaNum(v) {
          _skipCanon++;
          try {
            return new MetaNum(v);
          } finally {
            _skipCanon--;
          }
        }
        __name(rawMetaNum, "rawMetaNum");
        function rawBody(fn, self2, args) {
          _skipCanon++;
          try {
            return fn.apply(self2, args || []);
          } finally {
            _skipCanon--;
          }
        }
        __name(rawBody, "rawBody");
        var standardizeMessageSent = false;
        P.standardize = function() {
          if (!standardizeMessageSent) console.warn(metaNumError + "'standardize' method is being deprecated in favor of 'normalize' and will be removed in the future!"), standardizeMessageSent = true;
          return this.normalize();
        };
        P.absoluteValue = P.abs = function() {
          var x = this.clone();
          x.sign = x.sign === 2 || x.sign === -2 ? 2 : 1;
          return x;
        };
        Q.absoluteValue = Q.abs = function(x) {
          return new MetaNum(x).abs();
        };
        P.negate = P.neg = function() {
          var x = this.clone();
          x.sign = x.sign === 1 ? -1 : x.sign === -1 ? 1 : x.sign === 2 ? -2 : 2;
          return x.normalize();
        };
        Q.negate = Q.neg = function(x) {
          return new MetaNum(x).neg();
        };
        P.compareTo = P.cmp = function(other) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          if (this.array[0] && isNaN(this.array[0][0])) return NaN;
          if (other.array[0] && isNaN(other.array[0][0])) return NaN;
          var tNum = plainNumericValue(this);
          var oNum = plainNumericValue(other);
          if (tNum !== null && oNum !== null) {
            if (tNum < oNum) return -1;
            if (tNum > oNum) return 1;
            return 0;
          }
          var tInf = this.array[0] && this.array[0][0] === Infinity;
          var oInf = other.array[0] && other.array[0][0] === Infinity;
          if (tInf && !oInf) return this.sign;
          if (!tInf && oInf) return -other.sign;
          if (tInf && oInf) {
            if (this.sign !== other.sign) return this.sign;
            return 0;
          }
          var tAllZero = this.array.length === 1 && this.array[0].length === 1 && this.array[0][0] === 0;
          var oAllZero = other.array.length === 1 && other.array[0].length === 1 && other.array[0][0] === 0;
          if (tAllZero && oAllZero) return 0;
          var tSmall = isSmall(this);
          var oSmall = isSmall(other);
          var tNormSign = toNormalizedSign(this.sign);
          var oNormSign = toNormalizedSign(other.sign);
          if (tNormSign !== oNormSign) return tNormSign;
          if (tSmall && !oSmall) {
            if (oAllZero) return tNormSign;
            return tNormSign === 1 ? -1 : 1;
          }
          if (oSmall && !tSmall) {
            if (tAllZero) return -oNormSign;
            return tNormSign === 1 ? 1 : -1;
          }
          var m = tNormSign;
          if (tSmall && oSmall) m = -m;
          if (this.layer !== other.layer) {
            return (this.layer > other.layer ? 1 : -1) * m;
          }
          var tRows = this.array.length;
          var oRows = other.array.length;
          while (tRows > 1 && isZeroArr(this.array[tRows - 1])) tRows--;
          while (oRows > 1 && isZeroArr(other.array[oRows - 1])) oRows--;
          var i = tRows - 1;
          var j = oRows - 1;
          while (i >= 1 || j >= 1) {
            var aRow = i >= 1 ? this.array[i] : null;
            var bRow = j >= 1 ? other.array[j] : null;
            if (aRow === null) return -1 * m;
            if (bRow === null) return 1 * m;
            var c = cmpArr(aRow, bRow);
            if (c !== 0) return c * m;
            i--;
            j--;
          }
          return cmpArr(this.array[0], other.array[0]) * m;
        };
        Q.compare = Q.cmp = function(x, y) {
          return new MetaNum(x).cmp(y);
        };
        P.greaterThan = P.gt = function(other) {
          return this.cmp(other) > 0;
        };
        Q.greaterThan = Q.gt = function(x, y) {
          return new MetaNum(x).gt(y);
        };
        P.greaterThanOrEqualTo = P.gte = function(other) {
          return this.cmp(other) >= 0;
        };
        Q.greaterThanOrEqualTo = Q.gte = function(x, y) {
          return new MetaNum(x).gte(y);
        };
        P.lessThan = P.lt = function(other) {
          return this.cmp(other) < 0;
        };
        Q.lessThan = Q.lt = function(x, y) {
          return new MetaNum(x).lt(y);
        };
        P.lessThanOrEqualTo = P.lte = function(other) {
          return this.cmp(other) <= 0;
        };
        Q.lessThanOrEqualTo = Q.lte = function(x, y) {
          return new MetaNum(x).lte(y);
        };
        P.equalsTo = P.equal = P.eq = function(other) {
          return this.cmp(other) === 0;
        };
        Q.equalsTo = Q.equal = Q.eq = function(x, y) {
          return new MetaNum(x).eq(y);
        };
        P.notEqualsTo = P.notEqual = P.neq = function(other) {
          return this.cmp(other) !== 0;
        };
        Q.notEqualsTo = Q.notEqual = Q.neq = function(x, y) {
          return new MetaNum(x).neq(y);
        };
        P.minimum = P.min = function(other) {
          other = new MetaNum(other);
          return this.isNaN() || this.lt(other) ? this.clone() : other;
        };
        Q.minimum = Q.min = function(x, y) {
          return new MetaNum(x).min(y);
        };
        P.maximum = P.max = function(other) {
          other = new MetaNum(other);
          return this.isNaN() || this.gt(other) ? this.clone() : other;
        };
        Q.maximum = Q.max = function(x, y) {
          return new MetaNum(x).max(y);
        };
        P.compareTo_tolerance = P.cmp_tolerance = function(other, tolerance) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          return this.eq_tolerance(other, tolerance) ? 0 : this.cmp(other);
        };
        Q.compare_tolerance = Q.cmp_tolerance = function(x, y, tolerance) {
          return new MetaNum(x).cmp_tolerance(y, tolerance);
        };
        P.greaterThan_tolerance = P.gt_tolerance = function(other, tolerance) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          return !this.eq_tolerance(other, tolerance) && this.gt(other);
        };
        Q.greaterThan_tolerance = Q.gt_tolerance = function(x, y, tolerance) {
          return new MetaNum(x).gt_tolerance(y, tolerance);
        };
        P.greaterThanOrEqualTo_tolerance = P.gte_tolerance = function(other, tolerance) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          return this.eq_tolerance(other, tolerance) || this.gt(other);
        };
        Q.greaterThanOrEqualTo_tolerance = Q.gte_tolerance = function(x, y, tolerance) {
          return new MetaNum(x).gte_tolerance(y, tolerance);
        };
        P.lessThan_tolerance = P.lt_tolerance = function(other, tolerance) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          return !this.eq_tolerance(other, tolerance) && this.lt(other);
        };
        Q.lessThan_tolerance = Q.lt_tolerance = function(x, y, tolerance) {
          return new MetaNum(x).lt_tolerance(y, tolerance);
        };
        P.lessThanOrEqualTo_tolerance = P.lte_tolerance = function(other, tolerance) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          return this.eq_tolerance(other, tolerance) || this.lt(other);
        };
        Q.lessThanOrEqualTo_tolerance = Q.lte_tolerance = function(x, y, tolerance) {
          return new MetaNum(x).lte_tolerance(y, tolerance);
        };
        P.equalsTo_tolerance = P.equal_tolerance = P.eq_tolerance = function(other, tolerance) {
          var a, b;
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          if (tolerance == null) tolerance = 1e-7;
          if (this.isNaN() || other.isNaN()) return false;
          if (this.eq(other)) return true;
          if (!this.isFinite() || !other.isFinite()) return false;
          if (isNumeric(this) && isNumeric(other)) {
            a = magnitudeOf(this) * (this.sign < 0 ? -1 : 1);
            b = magnitudeOf(other) * (other.sign < 0 ? -1 : 1);
            return Math.abs(a - b) <= tolerance * Math.max(Math.abs(a), Math.abs(b));
          }
          if (this.sign !== other.sign || this.layer !== other.layer) return false;
          var tR = this.array.length, oR = other.array.length;
          if (tR <= 1 && oR <= 1) {
            var ra = this.array[0], rb = other.array[0];
            for (var j = Math.max(ra.length, rb.length) - 1; j >= 2; j--) {
              if ((ra[j] || 0) !== (rb[j] || 0)) return false;
            }
            a = ra[0];
            b = rb[0];
            var levels = (ra[1] || 0) - (rb[1] || 0);
            if (levels === 1) a = Math.pow(10, a);
            else if (levels === -1) b = Math.pow(10, b);
            else if (levels !== 0) return false;
            if (!isFinite(a) || !isFinite(b)) return false;
            return Math.abs(a - b) <= tolerance * Math.max(Math.abs(a), Math.abs(b));
          }
          if (Math.abs(tR - oR) > 1) return false;
          for (var i = Math.max(tR, oR) - 1; i >= 0; i--) {
            var tRow = this.array[i] || [0];
            var oRow = other.array[i] || [0];
            if (cmpArr(tRow, oRow) !== 0) return false;
          }
          return true;
        };
        Q.equalsTo_tolerance = Q.equal_tolerance = Q.eq_tolerance = function(x, y, tolerance) {
          return new MetaNum(x).eq_tolerance(y, tolerance);
        };
        P.notEqualsTo_tolerance = P.notEqual_tolerance = P.neq_tolerance = function(other, tolerance) {
          return !this.eq_tolerance(other, tolerance);
        };
        Q.notEqualsTo_tolerance = Q.notEqual_tolerance = Q.neq_tolerance = function(x, y, tolerance) {
          return new MetaNum(x).neq_tolerance(y, tolerance);
        };
        P.isPositive = P.ispos = function() {
          if (!this.array[0]) return false;
          var v0 = this.array[0][0];
          if (isNaN(v0)) return false;
          if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
            if (v0 === 0) return false;
            if (v0 < 0) return this.gt(MetaNum.ZERO);
          }
          return this.sign === 1 || this.sign === 2;
        };
        Q.isPositive = Q.ispos = function(x) {
          return (x instanceof MetaNum ? x : new MetaNum(x)).ispos();
        };
        P.isNegative = P.isneg = function() {
          if (!this.array[0]) return false;
          var v0 = this.array[0][0];
          if (isNaN(v0)) return false;
          if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
            if (v0 === 0) return false;
            if (v0 < 0) return this.lt(MetaNum.ZERO);
          }
          return this.sign === -1 || this.sign === -2;
        };
        Q.isNegative = Q.isneg = function(x) {
          return (x instanceof MetaNum ? x : new MetaNum(x)).isneg();
        };
        P.isNaN = function() {
          return this.array[0] && isNaN(this.array[0][0]);
        };
        Q.isNaN = function(x) {
          return new MetaNum(x).isNaN();
        };
        P.isFinite = function() {
          if (!this.array[0]) return true;
          return isFinite(this.array[0][0]);
        };
        Q.isFinite = function(x) {
          return new MetaNum(x).isFinite();
        };
        P.isInfinite = function() {
          return this.array[0] && this.array[0][0] === Infinity;
        };
        Q.isInfinite = function(x) {
          return new MetaNum(x).isInfinite();
        };
        P.layerUp = function() {
          var x = this.clone();
          if (x.isNaN()) return x;
          var actualRows = x.array.length;
          while (actualRows > 1 && isZeroArr(x.array[actualRows - 1])) actualRows--;
          if (actualRows <= 1) return x;
          var maxRow = x.array[actualRows - 1];
          x.array[0] = maxRow.slice(0);
          x.array = [x.array[0]];
          var savedLayer = x.layer + 1;
          x.layer = savedLayer;
          x.normalize();
          x.layer = savedLayer;
          return x;
        };
        Q.layerUp = function(x) {
          return new MetaNum(x).layerUp();
        };
        P.layerDown = function() {
          var x = this.clone();
          if (x.isNaN() || x.layer <= 0) return x;
          var hasRowsAfter = false;
          for (var i = 1; i < x.array.length; i++) {
            if (!isZeroArr(x.array[i])) {
              hasRowsAfter = true;
              break;
            }
          }
          if (hasRowsAfter) return x;
          if (x.array.length < 2) x.array.push([0]);
          x.array[1] = x.array[0].slice(0);
          x.array[0] = [0];
          var savedLayer = x.layer - 1;
          x.layer = savedLayer;
          x.normalize();
          x.layer = savedLayer;
          return x;
        };
        Q.layerDown = function(x) {
          return new MetaNum(x).layerDown();
        };
        function isSimple(x) {
          return x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && isFinite(x.array[0][0]) && Math.abs(x.array[0][0]) <= MAX_SAFE_INTEGER;
        }
        __name(isSimple, "isSimple");
        function isTowerHeightEncoded(x) {
          if (!(x.layer === 0 && x.array.length === 1 && x.array[0].length >= 3)) return false;
          var r0 = x.array[0];
          var hasHigher = false;
          for (var i = 2; i < r0.length; i++) {
            if (r0[i] > 0) {
              hasHigher = true;
              break;
            }
          }
          if (!hasHigher) return false;
          return r0[1] > 0 || r0[0] > Math.log10(MAX_SAFE_INTEGER);
        }
        __name(isTowerHeightEncoded, "isTowerHeightEncoded");
        function factorialLog10(x) {
          var logX = x.log10();
          var result = x.mul(logX.sub(new MetaNum(Math.LOG10E)));
          if (result.isNaN() || result.isInfinite()) return null;
          return result;
        }
        __name(factorialLog10, "factorialLog10");
        function isSmall(x) {
          return x.sign === 2 || x.sign === -2;
        }
        __name(isSmall, "isSmall");
        function magnitudeOf(x) {
          if (!isSmall(x)) return x.array[0][0];
          return 1 / x.array[0][0];
        }
        __name(magnitudeOf, "magnitudeOf");
        function plainNumericValue(x) {
          if (x.layer !== 0 || x.array.length !== 1) return null;
          var r0 = x.array[0];
          if (r0.length !== 1) return null;
          var v = r0[0];
          if (typeof v !== "number" || !isFinite(v) || v === 0) return null;
          if (x.sign === 2) return 1 / v;
          if (x.sign === -2) return -1 / v;
          return x.sign === -1 ? -v : v;
        }
        __name(plainNumericValue, "plainNumericValue");
        function isNumeric(x) {
          return x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && isFinite(x.array[0][0]);
        }
        __name(isNumeric, "isNumeric");
        function toNormalizedSign(s) {
          return s === 2 ? 1 : s === -2 ? -1 : s;
        }
        __name(toNormalizedSign, "toNormalizedSign");
        function hyperLevel(n, val) {
          var arr = new Array(n + 1);
          for (var i = 0; i <= n; i++) arr[i] = 0;
          arr[0] = val;
          arr[n] = 1;
          return new MetaNum([arr]);
        }
        __name(hyperLevel, "hyperLevel");
        var hyperLevelSafeCache = {};
        function hyperLevelSafe(n, val) {
          var key = n + "|" + val;
          var cached = hyperLevelSafeCache[key];
          if (cached) return cached;
          var arr = new Array(n + 1);
          for (var i = 0; i <= n; i++) arr[i] = 0;
          arr[0] = val;
          arr[n] = 1;
          var oldMaxCols = MetaNum.maxCols;
          MetaNum.maxCols = Math.max(oldMaxCols, n + 1);
          var r = new MetaNum([arr]);
          MetaNum.maxCols = oldMaxCols;
          if (n >= 0 && n <= 1e5) hyperLevelSafeCache[key] = r;
          return r;
        }
        __name(hyperLevelSafe, "hyperLevelSafe");
        function addOrdinalRow(metaNum, count, rawLevel) {
          var x = metaNum.clone();
          if (typeof rawLevel !== "number" || !isFinite(rawLevel) || rawLevel < 0) {
            return x;
          }
          if (count <= 0) return x;
          for (var i = 1; i < x.array.length; i++) {
            var row = x.array[i];
            if (row.length === 2 && row[1] === rawLevel) {
              row[0] += count;
              return x;
            }
          }
          if (x.array.length >= MetaNum.maxRows && rawLevel > x.array[1][1]) dropLowestRowExactly(x);
          if (x.array.length < MetaNum.maxRows) {
            x.array.push([count, rawLevel]);
          }
          return x;
        }
        __name(addOrdinalRow, "addOrdinalRow");
        function metaFiniteCount(y) {
          if (y.isNaN()) return NaN;
          if (y.sign === 2) {
            if (y.layer > 0 || y.array.length > 1) return 0;
            var r0s = y.array[0];
            if (r0s.length === 1) return 1 / r0s[0];
            if (r0s.length === 2 && r0s[1] === 1) return r0s[0] < 309 ? Math.pow(10, -r0s[0]) : 0;
            return 0;
          }
          if (y.sign === -1 || y.sign === -2) return -metaFiniteCount(y.neg());
          if (y.layer > 0) return Infinity;
          if (y.array.length > 1) return Infinity;
          var r0 = y.array[0];
          if (r0.length === 1) return r0[0];
          if (r0.length === 2 && r0[1] === 1) {
            var v = Math.pow(10, r0[0]);
            if (!isFinite(v)) return Number.MAX_VALUE;
            return r0[0] >= MAX_E && v < 9007199254740992 ? 9007199254740992 : v;
          }
          return Number.MAX_VALUE;
        }
        __name(metaFiniteCount, "metaFiniteCount");
        P.plus = P.add = function(other) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          if (this.sign === 1 && other.sign === 1 && this.layer === 0 && other.layer === 0 && this.array.length === 1 && other.array.length === 1) {
            var rA = this.array[0];
            var rB = other.array[0];
            var vA = rA[0];
            var vB = rB[0];
            if (isFinite(vA) && isFinite(vB)) {
              var lenA = rA.length;
              var lenB = rB.length;
              if (lenA === 1 && lenB === 1) {
                if (vA === 0) return other.clone();
                if (vB === 0) return this.clone();
                if (vA >= 0 && vB >= 0 && vA <= MAX_SAFE_INTEGER && vB <= MAX_SAFE_INTEGER) {
                  var directSum = vA + vB;
                  if (directSum <= MAX_SAFE_INTEGER) {
                    if (directSum >= 1 || _skipCanon) return makeRaw([[directSum]], 1, 0);
                    return new MetaNum(directSum);
                  }
                  if (isFinite(directSum)) return makeRaw([[Math.log10(directSum), 1]], 1, 0);
                }
              } else if ((lenA === 1 || lenA === 2 && rA[1] === 1) && (lenB === 1 || lenB === 2 && rB[1] === 1)) {
                if (lenA === 1 && vA === 0) return other.clone();
                if (lenB === 1 && vB === 0) return this.clone();
                if (vA >= 0 && vB >= 0) {
                  var eA = lenA === 2 ? vA : Math.log10(vA);
                  var eB = lenB === 2 ? vB : Math.log10(vB);
                  var aBigger = eA >= eB;
                  var hi = aBigger ? eA : eB;
                  var lo = aBigger ? eB : eA;
                  var diff = hi - lo;
                  if (hi > MAX_SAFE_INTEGER || diff > MAX_E) {
                    return (aBigger ? this : other).clone();
                  }
                  var resExp = hi + Math.log10(1 + Math.pow(10, -diff));
                  return makeFromPositiveExp(resExp, false);
                }
              }
            }
          }
          if (this.sign === -1 || this.sign === -2) return this.neg().add(other.neg()).neg();
          if (other.sign === -1 || other.sign === -2) return this.sub(other.neg());
          if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
          if (isZeroFast(this)) return other.clone();
          if (isZeroFast(other)) return this.clone();
          var tInf = isInfFast(this);
          var oInf = isInfFast(other);
          if (tInf && oInf && this.sign !== other.sign) return MetaNum.NaN.clone();
          if (tInf) return this.clone();
          if (oInf) return other.clone();
          if (isBeyondEMaxSafe(this) || isBeyondEMaxSafe(other)) {
            if (isSmall(this) !== isSmall(other)) return (isSmall(this) ? other : this).clone();
            if (this.layer > 0 || other.layer > 0) {
              var domAdd = layerDominant(this, other);
              if (domAdd !== null) return domAdd.clone().normalize();
            }
            return this.cmp(other) >= 0 ? this.clone() : other.clone();
          }
          var x = this.clone();
          if (isSimple(x) && isSimple(other)) {
            var directSum2 = x.toNumber() + other.toNumber();
            if (isFinite(directSum2)) return new MetaNum(directSum2);
          }
          var xIsSmall = isSmall(x);
          var oIsSmall = isSmall(other);
          if (xIsSmall !== oIsSmall) {
            return oIsSmall ? x : other.clone();
          }
          if (xIsSmall && oIsSmall) {
            var xInv = x.clone();
            xInv.sign = 1;
            var oInv = other.clone();
            oInv.sign = 1;
            var minInv = xInv.lte(oInv) ? xInv : oInv;
            var maxInv = xInv.lte(oInv) ? oInv : xInv;
            if (minInv.gt(MetaNum.E_MAX_SAFE_INTEGER) || maxInv.gt(MetaNum.E_MAX_SAFE_INTEGER) || maxInv.div(minInv).gt(MetaNum.MAX_SAFE_INTEGER)) {
              return (xInv.lte(oInv) ? x : other).clone();
            }
            var xNum = x.toNumber(), oNum = other.toNumber();
            if (isFinite(xNum) && isFinite(oNum) && Math.min(xNum, oNum) >= 22250738585072014e-324) {
              return new MetaNum(xNum + oNum);
            }
            return xInv.add(oInv).div(xInv.mul(oInv));
          }
          var cmpVal = x.cmp(other);
          var p = cmpVal <= 0 ? x : other;
          var q = cmpVal >= 0 ? x : other;
          var t;
          if (q.gt(MetaNum.E_MAX_SAFE_INTEGER) || q.div(p).gt(MetaNum.MAX_SAFE_INTEGER)) {
            t = q === x ? x : other.clone();
          } else if (!q.array[0][1]) {
            t = new MetaNum(x.toNumber() + other.toNumber());
          } else if (q.array[0][1] === 1) {
            var a = p.array[0][1] ? p.array[0][0] : Math.log10(p.array[0][0]);
            t = new MetaNum([a + Math.log10(Math.pow(10, q.array[0][0] - a) + 1), 1]);
          }
          return t;
        };
        Q.plus = Q.add = function(x, y) {
          return (x instanceof MetaNum ? x : new MetaNum(x)).add(y);
        };
        P.minus = P.sub = function(other) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          if (this.sign === 1 && other.sign === 1 && this.layer === 0 && other.layer === 0 && this.array.length === 1 && other.array.length === 1) {
            var rA = this.array[0];
            var rB = other.array[0];
            var vA = rA[0];
            var vB = rB[0];
            if (isFinite(vA) && isFinite(vB)) {
              var lenA = rA.length;
              var lenB = rB.length;
              if (lenA === 1 && lenB === 1) {
                if (vB === 0) return this.clone();
                if (vA === vB) return makeRaw([[0]], 1, 0);
                if (vA >= 0 && vB >= 0 && vA <= MAX_SAFE_INTEGER && vB <= MAX_SAFE_INTEGER) {
                  var directDiff = vA - vB;
                  var absDiff = directDiff < 0 ? -directDiff : directDiff;
                  if (absDiff <= MAX_SAFE_INTEGER) {
                    if (absDiff >= 1 || _skipCanon) return makeRaw([[absDiff]], directDiff < 0 ? -1 : 1, 0);
                    return new MetaNum(directDiff);
                  }
                }
              } else if ((lenA === 1 || lenA === 2 && rA[1] === 1) && (lenB === 1 || lenB === 2 && rB[1] === 1)) {
                if (lenB === 1 && vB === 0) return this.clone();
                if (lenA === 1 && vA === 0) return other.neg();
                if (vA >= 0 && vB >= 0) {
                  var eA = lenA === 2 ? vA : Math.log10(vA);
                  var eB = lenB === 2 ? vB : Math.log10(vB);
                  if (eA === eB) return makeRaw([[0]], 1, 0);
                  var neg = eB > eA;
                  var hi = neg ? eB : eA;
                  var lo = neg ? eA : eB;
                  var diff = hi - lo;
                  if (hi > MAX_SAFE_INTEGER || diff > MAX_E) {
                    var dom = (neg ? other : this).clone();
                    if (neg) dom.sign = -1;
                    return dom;
                  }
                  var resExp = hi + Math.log10(-Math.expm1(-diff * Math.LN10));
                  return makeFromPositiveExp(resExp, neg);
                }
              }
            }
          }
          if (this.sign === -1 || this.sign === -2) return this.neg().sub(other.neg()).neg();
          if (other.sign === -1 || other.sign === -2) return this.add(other.neg());
          if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
          var tInf = isInfFast(this);
          var oInf = isInfFast(other);
          if (tInf && oInf) return MetaNum.NaN.clone();
          if (tInf) return this.clone();
          if (oInf) return other.neg();
          if (isZeroFast(other)) return this.clone();
          var cmpVal = this.cmp(other);
          if (cmpVal === 0) return makeRaw([[0]], 1, 0);
          if (isBeyondEMaxSafe(this) || isBeyondEMaxSafe(other)) {
            if (cmpVal > 0) return this.clone();
            return other.neg();
          }
          var x = this.clone();
          var n = cmpVal < 0;
          var p = n ? x : other;
          var q = n ? other : x;
          var t;
          if (isSmall(p) && isSmall(q)) {
            var pInv = p.clone();
            pInv.sign = 1;
            if (pInv.gt(MetaNum.E_MAX_SAFE_INTEGER) || q.div(p).gt(MetaNum.MAX_SAFE_INTEGER)) {
              t = q.clone();
              return n ? t.neg() : t;
            }
            var xNum = x.toNumber(), oNum = other.toNumber();
            if (xNum > 0 && oNum > 0 && isFinite(xNum) && isFinite(oNum) && Math.min(xNum, oNum) >= 22250738585072014e-324) {
              return new MetaNum(xNum - oNum);
            }
            var qInv = q.clone();
            qInv.sign = 1;
            t = pInv.sub(qInv).div(pInv.mul(qInv));
            return n ? t.neg() : t;
          }
          if (q.gt(MetaNum.E_MAX_SAFE_INTEGER) || q.div(p).gt(MetaNum.MAX_SAFE_INTEGER)) {
            t = q.clone();
            t = n ? t.neg() : t;
          } else if (!q.array[0][1]) {
            t = new MetaNum(x.toNumber() - other.toNumber());
          } else if (q.array[0][1] === 1) {
            var a = p.array[0][1] ? p.array[0][0] : Math.log10(p.array[0][0]);
            t = new MetaNum([a + Math.log10(Math.pow(10, q.array[0][0] - a) - 1), 1]);
            t = n ? t.neg() : t;
          }
          return t;
        };
        Q.minus = Q.sub = function(x, y) {
          return (x instanceof MetaNum ? x : new MetaNum(x)).sub(y);
        };
        P.times = P.mul = function(other) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          if (this.sign === 1 && other.sign === 1 && this.layer === 0 && other.layer === 0 && this.array.length === 1 && other.array.length === 1) {
            var rA = this.array[0];
            var rB = other.array[0];
            var vA = rA[0];
            var vB = rB[0];
            if (isFinite(vA) && isFinite(vB)) {
              var lenA = rA.length;
              var lenB = rB.length;
              if (lenA === 1 && lenB === 1) {
                if (vA === 0 || vB === 0) return makeRaw([[0]], 1, 0);
                if (vA === 1) return other.clone();
                if (vB === 1) return this.clone();
                if (vA > 0 && vB > 0 && vA <= MAX_SAFE_INTEGER && vB <= MAX_SAFE_INTEGER) {
                  var prod = vA * vB;
                  if (prod <= MAX_SAFE_INTEGER) {
                    if (prod >= 1 || _skipCanon) return makeRaw([[prod]], 1, 0);
                    return new MetaNum(prod);
                  }
                  return makeFromPositiveExp(Math.log10(vA) + Math.log10(vB), false);
                }
              } else if ((lenA === 1 || lenA === 2 && rA[1] === 1) && (lenB === 1 || lenB === 2 && rB[1] === 1)) {
                if (lenA === 1 && vA === 0 || lenB === 1 && vB === 0) return makeRaw([[0]], 1, 0);
                if (lenA === 1 && vA === 1) return other.clone();
                if (lenB === 1 && vB === 1) return this.clone();
                if (vA > 0 && vB > 0) {
                  var eA = lenA === 2 ? vA : Math.log10(vA);
                  var eB = lenB === 2 ? vB : Math.log10(vB);
                  return makeFromPositiveExp(eA + eB, false);
                }
              }
            }
          }
          var xNS = toNormalizedSign(this.sign);
          var oNS = toNormalizedSign(other.sign);
          if (xNS * oNS === -1) return this.abs().mul(other.abs()).neg();
          if (this.sign === -2 || this.sign === -1) return this.abs().mul(other.abs());
          if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
          var xZero = isZeroFast(this);
          var oZero = isZeroFast(other);
          var xInf = isInfFast(this);
          var oInf = isInfFast(other);
          if (xZero && oInf || xInf && oZero) return MetaNum.NaN.clone();
          if (xZero || oZero) return makeRaw([[0]], 1, 0);
          if (isOneFast(other)) return this.clone();
          if (isOneFast(this)) return other.clone();
          if (xInf) return this.clone();
          if (oInf) return other.clone();
          var xSmall = isSmall(this);
          var oSmall = isSmall(other);
          if (xSmall && oSmall && (!isSimple(this) || !isSimple(other))) {
            var xInvMul = this.clone();
            xInvMul.sign = 1;
            var oInvMul = other.clone();
            oInvMul.sign = 1;
            return xInvMul.mul(oInvMul).rec();
          }
          if (xSmall !== oSmall && (!isSimple(this) || !isSimple(other))) {
            if (xSmall) {
              var xUnwrapped = this.clone();
              xUnwrapped.sign = 1;
              return other.div(xUnwrapped);
            } else {
              var oUnwrapped = other.clone();
              oUnwrapped.sign = 1;
              return this.div(oUnwrapped);
            }
          }
          if (isBeyondEEMaxSafe(this) || isBeyondEEMaxSafe(other)) {
            if (this.layer > 0 || other.layer > 0) {
              var domMul = layerDominant(this, other);
              if (domMul !== null) return domMul.clone().normalize();
            }
            return this.cmp(other) >= 0 ? this.clone() : other.clone();
          }
          if (this.layer > 0 || other.layer > 0) {
            var domMulSub = layerDominant(this, other);
            if (domMulSub !== null) return domMulSub.clone().normalize();
          }
          if (isSimple(this) && isSimple(other)) {
            var nx = magnitudeOf(this);
            var ny = magnitudeOf(other);
            var n = nx * ny;
            if (isFinite(n) && n !== 0 && Math.abs(n) <= MAX_SAFE_INTEGER) {
              if (Math.abs(n) < 1) return new MetaNum(1 / Math.abs(n)).rec();
              return new MetaNum(n);
            }
          }
          var logSum = this.log10().add(other.log10());
          if (logSum.sign === -1) {
            return MetaNum.pow(MetaNum.TEN, logSum.abs()).rec();
          }
          return MetaNum.pow(MetaNum.TEN, logSum);
        };
        Q.times = Q.mul = function(x, y) {
          return (x instanceof MetaNum ? x : new MetaNum(x)).mul(y);
        };
        P.divide = P.div = function(other) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          if (this.sign === 1 && other.sign === 1 && this.layer === 0 && other.layer === 0 && this.array.length === 1 && other.array.length === 1) {
            var rA = this.array[0];
            var rB = other.array[0];
            var vA = rA[0];
            var vB = rB[0];
            if (isFinite(vA) && isFinite(vB)) {
              var lenA = rA.length;
              var lenB = rB.length;
              if (lenA === 1 && lenB === 1) {
                if (vB === 0) return vA === 0 ? MetaNum.NaN.clone() : MetaNum.POSITIVE_INFINITY.clone();
                if (vA === 0) return makeRaw([[0]], 1, 0);
                if (vB === 1) return this.clone();
                if (vA === vB) return makeRaw([[1]], 1, 0);
                if (vA > 0 && vB > 0 && vA <= MAX_SAFE_INTEGER && vB <= MAX_SAFE_INTEGER) {
                  var quot = vA / vB;
                  if (isFinite(quot) && quot !== 0 && quot <= MAX_SAFE_INTEGER) {
                    if (quot >= 1 || _skipCanon) return makeRaw([[quot]], 1, 0);
                    return makeRaw([[1 / quot]], 2, 0);
                  }
                }
              } else if ((lenA === 1 || lenA === 2 && rA[1] === 1) && (lenB === 1 || lenB === 2 && rB[1] === 1)) {
                if (lenB === 1 && vB === 0) return MetaNum.POSITIVE_INFINITY.clone();
                if (lenA === 1 && vA === 0) return makeRaw([[0]], 1, 0);
                if (lenB === 1 && vB === 1) return this.clone();
                if (vA > 0 && vB > 0) {
                  var eA = lenA === 2 ? vA : Math.log10(vA);
                  var eB = lenB === 2 ? vB : Math.log10(vB);
                  var diffE = eA - eB;
                  if (diffE === 0) return makeRaw([[1]], 1, 0);
                  if (diffE > 0 && diffE < MAX_E) {
                    var qv = Math.pow(10, diffE);
                    var qf = Math.round(qv);
                    if (Math.abs(qv - qf) < qv * (1 + eA) * 1e-15) qv = qf;
                    return makeRaw([[qv]], 1, 0);
                  }
                  return makeFromPositiveExp(diffE, false);
                }
              }
            }
          }
          var xNS = toNormalizedSign(this.sign);
          var oNS = toNormalizedSign(other.sign);
          if (xNS * oNS === -1) return this.abs().div(other.abs()).neg();
          if (this.sign === -2 || this.sign === -1) return this.abs().div(other.abs());
          if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
          var xInf = isInfFast(this);
          var oInf = isInfFast(other);
          if (xInf && oInf) return MetaNum.NaN.clone();
          var xZero = isZeroFast(this);
          var oZero = isZeroFast(other);
          if (xZero && oZero) return MetaNum.NaN.clone();
          if (oZero) return MetaNum.POSITIVE_INFINITY.clone();
          if (isOneFast(other)) return this.clone();
          if (this.eq(other)) return makeRaw([[1]], 1, 0);
          if (xInf) return this.clone();
          if (oInf) return makeRaw([[0]], 1, 0);
          if (xZero) return makeRaw([[0]], 1, 0);
          var xSmallDiv = isSmall(this);
          var oSmallDiv = isSmall(other);
          if ((xSmallDiv || oSmallDiv) && (!isSimple(this) || !isSimple(other))) {
            var xInvDiv = this, oInvDiv = other;
            if (xSmallDiv) {
              xInvDiv = this.clone();
              xInvDiv.sign = 1;
            }
            if (oSmallDiv) {
              oInvDiv = other.clone();
              oInvDiv.sign = 1;
            }
            if (xSmallDiv && oSmallDiv) return oInvDiv.div(xInvDiv);
            if (xSmallDiv) return xInvDiv.mul(other).rec();
            return this.mul(oInvDiv);
          }
          if (isBeyondEEMaxSafe(this) || isBeyondEEMaxSafe(other)) {
            if (this.gt(other)) return this.clone();
            var logDiffHi = this.log10().sub(other.log10());
            if (logDiffHi.sign === -1) {
              return MetaNum.pow(MetaNum.TEN, logDiffHi.abs()).rec();
            }
            return MetaNum.pow(MetaNum.TEN, logDiffHi);
          }
          if (isSimple(this) && isSimple(other)) {
            var nx = magnitudeOf(this);
            var ny = magnitudeOf(other);
            var n = nx / ny;
            if (isFinite(n) && n !== 0 && Math.abs(n) <= MAX_SAFE_INTEGER) {
              if (Math.abs(n) < 1) return new MetaNum(1 / Math.abs(n)).rec();
              return new MetaNum(n);
            }
          }
          var logDiff = this.log10().sub(other.log10());
          if (logDiff.sign === -1) {
            return MetaNum.pow(MetaNum.TEN, logDiff.abs()).rec();
          }
          var result = MetaNum.pow(MetaNum.TEN, logDiff);
          var fp = result.floor();
          if (DIV_EPS_VAL === null) DIV_EPS_VAL = new MetaNum(1e-9);
          if (result.sub(fp).abs().lt(DIV_EPS_VAL)) return fp;
          return result;
        };
        Q.divide = Q.div = function(x, y) {
          return (x instanceof MetaNum ? x : new MetaNum(x)).div(y);
        };
        P.reciprocate = P.rec = function() {
          if (this.isNaN()) return MetaNum.NaN.clone();
          if (this.eq(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (this.isInfinite()) return MetaNum.ZERO.clone();
          var x = this.clone();
          if (x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 1) return x;
          x.sign = x.sign === 1 ? 2 : x.sign === 2 ? 1 : x.sign === -1 ? -2 : -1;
          _skipCanon++;
          try {
            return x.normalize();
          } finally {
            _skipCanon--;
          }
        };
        Q.reciprocate = Q.rec = function(x) {
          return new MetaNum(x).rec();
        };
        P.toPower = P.pow = function(other) {
          if (!(other instanceof MetaNum)) other = new MetaNum(other);
          if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
          if (this.sign === -1 || this.sign === -2) {
            var absPow = this.abs().pow(other);
            if (other.isint()) {
              return other.mod(2).eq(0) ? absPow : absPow.neg();
            }
            return MetaNum.NaN.clone();
          }
          if (isZeroFast(other)) return makeRaw([[1]], 1, 0);
          if (isZeroFast(this)) {
            return other.sign === -1 || other.sign === -2 ? MetaNum.POSITIVE_INFINITY.clone() : makeRaw([[0]], 1, 0);
          }
          if (isOneFast(this)) return makeRaw([[1]], 1, 0);
          if (isOneFast(other)) return this.clone();
          if (isInfFast(this) || isInfFast(other)) {
            var negExp = other.sign === -1 || other.sign === -2;
            var grows = isInfFast(this) || this.gt(MetaNum.ONE);
            return grows !== negExp ? MetaNum.POSITIVE_INFINITY.clone() : makeRaw([[0]], 1, 0);
          }
          if (isTenFast(this) && other.sign === 1) {
            if (other.layer > 0 || other.array.length > 1) return other.clone();
            if (isTowerHeightEncoded(other)) return other.clone();
            var oR0 = other.array[0];
            if (oR0.length === 1 && isFinite(oR0[0]) && oR0[0] >= MAX_E && oR0[0] <= MAX_SAFE_INTEGER) {
              return makeRaw([[oR0[0], 1]], 1, 0);
            }
            if (oR0.length === 2 && isFinite(oR0[0]) && oR0[0] >= MAX_E && oR0[0] <= MAX_SAFE_INTEGER) {
              return makeRaw([[oR0[0], oR0[1] + 1]], 1, 0);
            }
            var newRow0 = oR0.slice(0);
            newRow0[1] = (newRow0[1] || 0) + 1;
            return new MetaNum(newRow0);
          }
          if (this.sign === 1 && other.sign === 1 && this.layer === 0 && other.layer === 0 && this.array.length === 1 && other.array.length === 1 && this.array[0].length === 2 && this.array[0][1] === 1 && other.array[0].length === 1) {
            var eBase = this.array[0][0];
            var yVal = other.array[0][0];
            if (isFinite(eBase) && isFinite(yVal) && eBase > 0 && yVal > 0) {
              var prodE = eBase * yVal;
              if (isFinite(prodE)) return makeFromPositiveExp(prodE, false);
            }
          }
          if (isSimple(this) && isSimple(other)) {
            var powVal = Math.pow(this.toNumber(), other.toNumber());
            if (Number.isFinite(powVal) && Math.abs(powVal) <= MAX_SAFE_INTEGER && Math.abs(powVal) >= MIN_NORMAL) return new MetaNum(powVal);
          }
          if (!isSimple(this) || !isSimple(other)) {
            if (other.sign === -1 || other.sign === -2) return this.pow(other.neg()).rec();
            if (isSmall(this)) {
              var baseInvPow = this.clone();
              baseInvPow.sign = 1;
              return baseInvPow.pow(other).rec();
            }
          }
          if (isSmall(other) && !isSimple(this)) {
            var expInvPow = other.clone();
            expInvPow.sign = 1;
            if (expInvPow.gte(this)) return makeRaw([[1]], 1, 0);
          }
          if (isSimple(this) && isSimple(other) && isSmall(other)) {
            var smallPow = Math.pow(this.toNumber(), other.toNumber());
            if (Number.isFinite(smallPow)) return new MetaNum(smallPow);
          }
          if (isTenFast(this) && isSmall(other)) {
            return makeRaw([[1]], 1, 0);
          }
          var logResult = this.log10().mul(other);
          if (logResult.sign === -1 || logResult.sign === -2) {
            var posResult = MetaNum.pow(MetaNum.TEN, logResult.neg());
            posResult.sign = posResult.sign === 1 ? 2 : posResult.sign === 2 ? 1 : posResult.sign === -1 ? -2 : -1;
            return posResult.normalize();
          }
          return MetaNum.pow(MetaNum.TEN, logResult);
        };
        Q.toPower = Q.pow = function(x, y) {
          return (x instanceof MetaNum ? x : new MetaNum(x)).pow(y);
        };
        P.exponential = P.exp = function() {
          if (this.isNaN()) return MetaNum.NaN.clone();
          if (this.isInfinite()) return this.sign < 0 ? makeRaw([[0]], 1, 0) : this.clone();
          if (this.sign === -1 || this.sign === -2) return this.abs().exp().rec();
          if (isSimple(this) && !isSmall(this)) {
            var ev = Math.exp(this.array[0][0]);
            if (Number.isFinite(ev)) return new MetaNum(ev);
          }
          return MetaNum.pow(Math.E, this);
        };
        Q.exponential = Q.exp = function(x) {
          return new MetaNum(x).exp();
        };
        P.squareRoot = P.sqrt = function() {
          return this.root(2);
        };
        Q.squareRoot = Q.sqrt = function(x) {
          return new MetaNum(x).sqrt();
        };
        function nearestExact(v, isExact) {
          var whole = Math.round(v);
          return Math.abs(v - whole) < 1e-12 * Math.abs(whole) && isExact(whole) ? whole : v;
        }
        __name(nearestExact, "nearestExact");
        P.cubeRoot = P.cbrt = function() {
          return this.root(3);
        };
        Q.cubeRoot = Q.cbrt = function(x) {
          return new MetaNum(x).cbrt();
        };
        P.root = function(other) {
          var x = this.clone();
          other = new MetaNum(other);
          if (x.isNaN() || other.isNaN()) return MetaNum.NaN.clone();
          if (other.eq(MetaNum.ZERO)) return MetaNum.POSITIVE_INFINITY.clone();
          if (x.sign === -1 || x.sign === -2) {
            if (other.abs().mod(2).eq(MetaNum.ONE)) return x.abs().root(other).neg();
            var recip = other.rec();
            if (recip.isint()) {
              var rPow = x.abs().pow(recip);
              return recip.abs().mod(2).eq(MetaNum.ONE) ? rPow.neg() : rPow;
            }
            return MetaNum.NaN.clone();
          }
          if (other.sign === -1 || other.sign === -2) return isZeroFast(x) ? MetaNum.POSITIVE_INFINITY.clone() : x.root(other.neg()).rec();
          if (x.isInfinite()) return x;
          if (!isNumeric(other)) return x.pow(other.rec());
          if (isNumeric(x) && isNumeric(other)) {
            var plainRoot = Math.pow(magnitudeOf(x), 1 / magnitudeOf(other));
            if (isFinite(plainRoot) && plainRoot >= 22250738585072014e-324) {
              var radicand = magnitudeOf(x), degree = magnitudeOf(other);
              return new MetaNum(nearestExact(plainRoot, function(w) {
                return Math.pow(w, degree) === radicand;
              }));
            }
            return x.pow(other.rec());
          }
          if (isSmall(x)) {
            var radicandInv = x.clone();
            radicandInv.sign = 1;
            return radicandInv.root(other).rec();
          }
          if (other.sign === 2) return x.pow(other.rec());
          if (x.layer === 0 && x.array.length === 1 && x.array[0].length > 1 && isNumeric(other)) {
            var r0 = x.array[0];
            var n = other.array[0][0];
            if (isTowerHeightEncoded(x)) return x.clone();
            var m = r0[1];
            var newR0;
            if (m === 1) {
              newR0 = r0.slice(0);
              newR0[0] = r0[0] / n;
            } else if (m === 2) {
              var powVal = Math.pow(10, r0[0]);
              if (isFinite(powVal) && powVal > 0 && powVal / n > 0) {
                newR0 = [powVal / n, 1];
              } else {
                newR0 = r0.slice(0);
                newR0[0] = r0[0] - Math.log10(n);
              }
            } else {
              var wVal = m === 3 ? Math.pow(10, r0[0]) : Infinity;
              if (isFinite(wVal) && wVal < MAX_SAFE_INTEGER && wVal - Math.log10(n) > 0) {
                newR0 = r0.slice(0);
                newR0[0] = Math.log10(wVal - Math.log10(n));
              } else {
                return x.clone();
              }
            }
            var result = new MetaNum();
            result.array = [newR0];
            result.sign = 1;
            result.layer = 0;
            result.normalize = P.normalize;
            return result.normalize();
          }
          return x;
        };
        Q.root = function(x, y) {
          return new MetaNum(x).root(y);
        };
        P.generalLogarithm = P.log10 = function() {
          if (this.isNaN() || this.sign === -1 || this.sign === -2) return MetaNum.NaN.clone();
          if (this.isInfinite()) return this;
          if (this.eq(MetaNum.ZERO)) return MetaNum.NEGATIVE_INFINITY.clone();
          if (isNumeric(this)) {
            var lv = Math.log10(magnitudeOf(this));
            if (Number.isFinite(lv)) return new MetaNum(lv);
          }
          if (this.sign === 2) {
            var unwrappedLog = this.clone();
            unwrappedLog.sign = 1;
            return unwrappedLog.log10().neg();
          }
          if (this.layer === 0 && this.array.length === 1 && this.array[0].length > 1) {
            var r0 = this.array[0];
            if (isTowerHeightEncoded(this)) return this.clone();
            if (r0[1] > 0) {
              if (r0.length === 2 && isFinite(r0[0]) && r0[0] >= 1 && r0[0] <= MAX_SAFE_INTEGER) {
                if (r0[1] === 1) return makeRaw([[r0[0]]], 1, 0);
                if (r0[0] >= MAX_E) return makeRaw([[r0[0], r0[1] - 1]], 1, 0);
              }
              var newR0 = r0.slice(0);
              newR0[1]--;
              return new MetaNum(newR0);
            }
            return this;
          }
          return this;
        };
        Q.generalLogarithm = Q.log10 = function(x) {
          return new MetaNum(x).log10();
        };
        P.logarithm = P.logBase = P.log = function(base) {
          var x = this.clone();
          if (x.isNaN() || x.sign === -1 || x.sign === -2) return MetaNum.NaN.clone();
          base = new MetaNum(base);
          if (base.isNaN() || base.sign === -1 || base.sign === -2 || base.eq(MetaNum.ZERO) || base.eq(MetaNum.ONE)) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ZERO)) return (base.lt(MetaNum.ONE) ? MetaNum.POSITIVE_INFINITY : MetaNum.NEGATIVE_INFINITY).clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ZERO.clone();
          if (isNumeric(x) && isNumeric(base)) {
            var antilog = magnitudeOf(x), logOf = magnitudeOf(base);
            var lv = nearestExact(Math.log(antilog) / Math.log(logOf), function(w) {
              return Math.pow(logOf, w) === antilog;
            });
            if (Number.isFinite(lv)) return new MetaNum(lv);
          }
          return x.log10().div(base.log10());
        };
        Q.logarithm = Q.logBase = Q.log = function(x, base) {
          return new MetaNum(x).logBase(base);
        };
        P.naturalLogarithm = P.ln = function() {
          if (this.sign === -1 || this.sign === -2) return MetaNum.NaN.clone();
          if (this.isNaN()) return MetaNum.NaN.clone();
          if (this.eq(MetaNum.ZERO)) return MetaNum.NEGATIVE_INFINITY.clone();
          if (this.isInfinite()) return this;
          if (isNumeric(this)) {
            var lv = Math.log(magnitudeOf(this));
            if (Number.isFinite(lv)) return new MetaNum(lv);
          }
          return this.log10().div(new MetaNum(Math.LOG10E));
        };
        Q.naturalLogarithm = Q.ln = function(x) {
          return new MetaNum(x).ln();
        };
        P.modular = P.mod = function(other) {
          other = new MetaNum(other);
          if (other.eq(MetaNum.ZERO)) return MetaNum.ZERO.clone();
          if (this.sign === -1 || this.sign === -2) return this.abs().mod(other.abs()).neg();
          if (other.sign === -1 || other.sign === -2) return this.mod(other.abs());
          if (this.isInfinite()) return MetaNum.NaN.clone();
          if (this.lt(other)) return this.clone();
          var plainDivisor = other.sign === 1 && isNumeric(other) ? other.array[0][0] : NaN;
          if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 2 && this.array[0][1] === 1) {
            var exp = this.array[0][0];
            if (Number.isInteger(exp) && Number.isInteger(plainDivisor)) {
              var big = plainDivisor > 94906265 && typeof BigInt === "function";
              var modVal = big ? BigInt(plainDivisor) : plainDivisor;
              var result = big ? BigInt(1) : 1;
              var base = big ? BigInt(10) % modVal : 10 % modVal;
              for (var e = exp; e > 0; e = Math.floor(e / 2)) {
                if (e % 2 === 1) result = result * base % modVal;
                base = base * base % modVal;
              }
              return new MetaNum(Number(result));
            }
          }
          var remainder = this.toNumber() % other.toNumber();
          if (isFinite(remainder)) {
            if (remainder > 0 && remainder < 1) {
              if (1 / remainder === Infinity) return makeRaw([[-Math.log10(remainder), 1]], 2, 0);
              var inverse = new MetaNum(1 / remainder);
              inverse.sign = 2;
              return inverse;
            }
            return new MetaNum(remainder);
          }
          var quotient = this.div(other);
          if (quotient.gt(MetaNum.MAX_SAFE_INTEGER)) return makeRaw([[0]], 1, 0);
          return this.sub(quotient.floor().mul(other));
        };
        Q.modular = Q.mod = function(x, y) {
          return new MetaNum(x).mod(y);
        };
        P.gamma = function() {
          if (this.isNaN()) return this.clone();
          if (isZeroFast(this)) return MetaNum.NaN.clone();
          if (this.sign === -1 || this.sign === -2) {
            if (this.isInfinite() || this.isint()) return MetaNum.NaN.clone();
            if (this.gt(-1e-15)) return this.rec();
            var at = this.toNumber(), nearest = Math.round(at), gap = at - nearest;
            var sine = Math.sin(Math.PI * gap) * (nearest % 2 ? -1 : 1);
            return new MetaNum(Math.PI / sine).div(new MetaNum(1 - at).gamma());
          }
          if (this.isInfinite()) return this.clone();
          if (this.lt(1e-15)) return this.rec();
          if (isSimple(this)) {
            var n = magnitudeOf(this);
            if (Number.isInteger(n) && n >= 0 && n <= 100) {
              var f = 1;
              for (var i = 2; i < n; i++) f *= i;
              return new MetaNum(f);
            }
            var g = f_gamma(n);
            if (Number.isFinite(g) && Math.abs(g) <= MAX_SAFE_INTEGER) return new MetaNum(g);
            var logG = f_logGamma(n);
            if (Number.isFinite(logG)) {
              return MetaNum.pow(10, new MetaNum(logG));
            }
          }
          var lg = factorialLog10(this);
          if (lg !== null) return MetaNum.pow(10, lg);
          return this;
        };
        Q.gamma = function(x) {
          return new MetaNum(x).gamma();
        };
        P.factorial = P.fact = function() {
          if (this.isNaN() || this.isInfinite()) return this;
          if (this.sign === -1 || this.sign === -2) return this.add(1).gamma();
          if (isSimple(this)) {
            var n = magnitudeOf(this);
            if (Number.isInteger(n) && n >= 0 && n <= 20) {
              var f = 1;
              for (var i = 2; i <= n; i++) f *= i;
              return new MetaNum(f);
            }
            var fa = f_gamma(n + 1);
            if (Number.isFinite(fa) && Math.abs(fa) <= MAX_SAFE_INTEGER) return new MetaNum(fa);
            var logFa = f_logGamma(n + 1);
            if (Number.isFinite(logFa)) {
              return MetaNum.pow(10, new MetaNum(logFa));
            }
          }
          var lf = factorialLog10(this);
          if (lf !== null) return MetaNum.pow(10, lf);
          return this;
        };
        Q.factorial = Q.fact = function(x) {
          return new MetaNum(x).fact();
        };
        P.lambertw = function(tol, principal) {
          if (tol === void 0) tol = 1e-10;
          if (principal === void 0) principal = true;
          if (this.isNaN()) return MetaNum.NaN.clone();
          if (this.isInfinite()) return this.clone();
          if (this.lt(-0.36787944117144233)) return MetaNum.NaN.clone();
          if (principal && this.abs().lt(1e-16)) return this.clone();
          if (principal) {
            if (this.gt(MetaNum.TETRATED_MAX_SAFE_INTEGER)) return this.clone();
            if (this.gt(MetaNum.EE_MAX_SAFE_INTEGER)) {
              var result = this.clone();
              result.array[0][1]--;
              result.normalize();
              return result;
            }
            if (this.gt(MetaNum.E_MAX_SAFE_INTEGER)) return d_lambertw(this, tol, principal);
            if (isNumeric(this)) {
              try {
                var z = magnitudeOf(this);
                return new MetaNum(f_lambertw(this.sign < 0 ? -z : z, tol, principal));
              } catch (e) {
                return MetaNum.NaN.clone();
              }
            }
          } else {
            if (this.sign === 1 || this.sign === 2) return MetaNum.NaN.clone();
            if (this.abs().gt(MetaNum.EE_MAX_SAFE_INTEGER)) {
              return this.abs().recip().lambertw(tol, principal).neg();
            }
            if (this.abs().gt(MetaNum.E_MAX_SAFE_INTEGER)) return d_lambertw(this, tol, principal);
            if (isNumeric(this)) {
              try {
                return new MetaNum(f_lambertw(
                  (this.sign === -2 ? -1 : this.sign) * magnitudeOf(this.abs()),
                  tol,
                  principal
                ));
              } catch (e) {
                return MetaNum.NaN.clone();
              }
            }
          }
          return d_lambertw(this, tol, principal);
        };
        Q.lambertw = function(x, tol, principal) {
          return new MetaNum(x).lambertw(tol, principal);
        };
        P.floor = function() {
          if (this.isNaN() || this.isInfinite()) return this.clone();
          if (isSmall(this)) {
            if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
              var sm = 1 / this.array[0][0];
              return new MetaNum(Math.floor(this.sign === -2 ? -sm : sm));
            }
            return this.sign === 2 ? MetaNum.ZERO.clone() : MetaNum.NEGATIVE_ONE.clone();
          }
          if (this.layer > 0 || this.array.length > 1 || this.array[0].length > 1) return this.clone();
          var v = this.sign === -1 ? -this.array[0][0] : this.array[0][0];
          return new MetaNum(Math.floor(v));
        };
        Q.floor = function(x) {
          return new MetaNum(x).floor();
        };
        P.ceiling = P.ceil = function() {
          if (this.isNaN() || this.isInfinite()) return this.clone();
          if (isSmall(this)) {
            if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
              var sm = 1 / this.array[0][0];
              return new MetaNum(Math.ceil(this.sign === -2 ? -sm : sm));
            }
            return this.sign === 2 ? MetaNum.ONE.clone() : MetaNum.ZERO.clone();
          }
          if (this.layer > 0 || this.array.length > 1 || this.array[0].length > 1) return this.clone();
          var v = this.sign === -1 ? -this.array[0][0] : this.array[0][0];
          return new MetaNum(Math.ceil(v));
        };
        Q.ceiling = Q.ceil = function(x) {
          return new MetaNum(x).ceil();
        };
        P.round = function() {
          if (this.isNaN() || this.isInfinite()) return this.clone();
          if (isSmall(this)) {
            if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
              var sm = 1 / this.array[0][0];
              return new MetaNum(Math.round(this.sign === -2 ? -sm : sm));
            }
            return MetaNum.ZERO.clone();
          }
          if (this.layer > 0 || this.array.length > 1 || this.array[0].length > 1) return this.clone();
          var v = this.sign === -1 ? -this.array[0][0] : this.array[0][0];
          return new MetaNum(Math.round(v));
        };
        Q.round = function(x) {
          return new MetaNum(x).round();
        };
        P.isInteger = P.isint = function() {
          if (this.isNaN() || this.isInfinite()) return false;
          if (isSmall(this)) {
            return this.layer === 0 && this.array.length === 1 && this.array[0].length === 1 && this.array[0][0] === 1;
          }
          if (this.sign === -1) return this.abs().isint();
          if (this.layer > 0 || this.array.length > 1 || this.array[0].length > 1) return true;
          return Number.isInteger(this.array[0][0]);
        };
        Q.isInteger = Q.isint = function(x) {
          return new MetaNum(x).isint();
        };
        P.tetrate = P.tetr = function(other, payload) {
          if (payload === void 0) payload = MetaNum.ONE;
          var x = this.clone();
          other = new MetaNum(other);
          payload = new MetaNum(payload);
          if (x.isNaN() || other.isNaN() || payload.isNaN()) return MetaNum.NaN.clone();
          if (other.eq(MetaNum.ZERO)) return payload.clone();
          if (other.eq(-1) && x.gt(MetaNum.ZERO) && x.neq(MetaNum.ONE)) {
            return payload.logBase(x);
          }
          if (x.eq(MetaNum.ONE)) return other.eq(-1) ? MetaNum.ZERO.clone() : other.lt(MetaNum.ZERO) ? MetaNum.NaN.clone() : MetaNum.ONE.clone();
          if (x.gt(MetaNum.ZERO) && x.lt(MetaNum.ONE) && (other.isInfinite() || other.gt(MetaNum.MAX_SAFE_INTEGER)) && (other.sign === 1 || other.sign === 2)) {
            var subBase = x.toNumber();
            if (subBase < 0.06598803584531253) return MetaNum.NaN.clone();
            for (var subLow = 0, subHigh = 1, subStep = 0; subStep < 80; subStep++) {
              var subMiddle = (subLow + subHigh) / 2;
              if (Math.pow(subBase, subMiddle) > subMiddle) subLow = subMiddle;
              else subHigh = subMiddle;
            }
            return new MetaNum(subHigh);
          }
          if (x.gt(MetaNum.ZERO) && x.lt(MetaNum.ONE) && other.isint() && other.gte(MetaNum.ZERO) && other.lte(MetaNum.MAX_SAFE_INTEGER)) {
            var spSteps = other.toNumber(), spCur = payload.clone();
            for (var spI = 0; spI < 1e3 && spSteps > 0; spI++, spSteps--) spCur = x.pow(spCur);
            if (spSteps === 0) return spCur;
            var spBase = x.toNumber(), spAt = spCur.toNumber();
            if (spBase === 0) return spSteps % 2 ? x.pow(spCur) : spCur;
            for (spI = 0; spI < 5e6 && spSteps > 1; spI++, spSteps -= 2) {
              var spThen = Math.pow(spBase, Math.pow(spBase, spAt));
              if (spThen === spAt) break;
              spAt = spThen;
            }
            return new MetaNum(spSteps % 2 ? Math.pow(spBase, spAt) : spAt);
          }
          if ((payload.lt(MetaNum.ZERO) || payload.eq(MetaNum.ZERO) && x.gt(MetaNum.ZERO)) && other.gte(MetaNum.ONE)) {
            payload = x.pow(payload);
            other = other.sub(MetaNum.ONE);
            if (other.eq(MetaNum.ZERO)) return payload;
          }
          if (x.gt(MetaNum.ONE) && x.lte(1.444667861009766) && payload.gt(MetaNum.ZERO) && payload.lte(Math.E) && other.gt(MetaNum.MAX_SAFE_INTEGER)) {
            for (var endLog = Math.log(x.toNumber()), endLow = 1, endHigh = Math.E, endStep = 0; endStep < 80; endStep++) {
              var endMiddle = (endLow + endHigh) / 2;
              if (Math.log(endMiddle) / endMiddle < endLog) endLow = endMiddle;
              else endHigh = endMiddle;
            }
            return new MetaNum(endHigh);
          }
          if (x.gt(MetaNum.ONE) && (x.lte(1.444667861009766) || x.lt(1.5) && payload.neq(MetaNum.ONE) && other.lte(MetaNum.MAX_SAFE_INTEGER)) && payload.gt(MetaNum.ZERO) && !payload.isInfinite() && (other.sign === 1 || other.sign === 2) && (payload.neq(MetaNum.ONE) || other.gt(MetaNum.MAX_SAFE_INTEGER))) {
            var base = x.toNumber(), left = other.floor(), part = other.gt(MetaNum.MAX_SAFE_INTEGER) ? 0 : other.sub(left).toNumber();
            var top = part > 0 ? payload.pow(1 - part).mul(x.pow(payload).pow(part)) : payload;
            var plain = top.toNumber(), steps = left.toNumber();
            for (var done = 0; done < steps && done < 1e7 && plain < 1e300; done++) {
              var next = Math.pow(base, plain);
              if (next === plain) return new MetaNum(plain);
              if (next === Infinity) break;
              plain = next;
            }
            if (done > 0) top = new MetaNum(plain);
            if (done === steps || done === 1e7) return top;
            left = left.sub(done);
            while (left.gt(MetaNum.ZERO) && top.lt(MetaNum.E_MAX_SAFE_INTEGER)) {
              top = x.pow(top);
              left = left.sub(MetaNum.ONE);
            }
            return left.eq(MetaNum.ZERO) ? top : MetaNum.TEN.tetr(top.slog(10).add(left));
          }
          if (x.eq(MetaNum.ZERO) && payload.gte(MetaNum.ZERO) && payload.neq(MetaNum.ONE) && other.gte(MetaNum.ZERO) && other.isint()) {
            if (other.eq(MetaNum.ZERO)) return payload.clone();
            return new MetaNum(other.mod(2).eq(MetaNum.ZERO) === payload.gt(MetaNum.ZERO) ? 1 : 0);
          }
          if (payload.neq(MetaNum.ONE)) other = other.add(payload.slog(x));
          if (x.gt(MetaNum.ONE) && other.lt(MetaNum.ZERO) && other.gt(-2)) {
            var above = other.add(MetaNum.ONE);
            return other.gt(-1) ? above : above.add(MetaNum.ONE).logBase(x);
          }
          if (other.isNaN()) return MetaNum.NaN.clone();
          if (other.sign === -1 || other.sign === -2) {
            if (other.eq(-1)) return MetaNum.ZERO.clone();
            return MetaNum.NaN.clone();
          }
          if (other.eq(MetaNum.NEGATIVE_INFINITY)) return MetaNum.ZERO.clone();
          if (other.eq(MetaNum.ZERO)) return MetaNum.ONE.clone();
          if (other.eq(MetaNum.ONE)) return x.clone();
          if (other.eq(2)) return x.pow(x);
          if (x.eq(MetaNum.ZERO)) {
            if (other.eq(MetaNum.ZERO)) return MetaNum.NaN.clone();
            if (other.mod(2).eq(MetaNum.ZERO)) return MetaNum.ONE.clone();
            return MetaNum.ZERO.clone();
          }
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (x.eq(2)) {
            if (other.eq(3)) return new MetaNum(16);
            if (other.eq(4)) return new MetaNum(65536);
          }
          if (x.isInfinite() || other.isInfinite()) return x.max(other);
          var m = x.max(other);
          if (m.gt(hyperLevel(3, MAX_SAFE_INTEGER))) return m;
          if (m.gt(MetaNum.TETRATED_MAX_SAFE_INTEGER) || other.gt(MetaNum.MAX_SAFE_INTEGER)) {
            var j = x.slog(10).add(other);
            j.array[0][2] = (j.array[0][2] || 0) + 1;
            j.normalize();
            return j;
          }
          var y = other.toNumber();
          var f = Math.floor(y);
          var r = x.pow(y - f);
          if (x.sign > 0 && isSimple(x) && isSimple(r) && f > 90) {
            var xv = magnitudeOf(x), rv = magnitudeOf(r);
            for (var pre = 0; pre < 1e7 && f > 0; pre++) {
              var rn = Math.pow(xv, rv);
              if (rn === rv) return new MetaNum(rv);
              if (!(rn < 1e10)) break;
              rv = rn;
              f--;
            }
            r = new MetaNum(rv);
          }
          for (var i = 0; f !== 0 && r.lt(MetaNum.E_MAX_SAFE_INTEGER) && i < 100; i++) {
            if (f > 0) {
              r = x.pow(r);
              f--;
            }
          }
          if (i === 100) f = 0;
          r.array[0][1] = r.array[0][1] + f || f;
          r.normalize();
          return r;
        };
        Q.tetrate = Q.tetr = function(x, y, payload) {
          return new MetaNum(x).tetr(y, payload);
        };
        P.iteratedexp = function(other, payload) {
          return this.tetr(other, payload);
        };
        Q.iteratedexp = function(x, y, payload) {
          return new MetaNum(x).iteratedexp(y, payload);
        };
        P.iteratedlog = function(other, times) {
          var x = this.clone();
          var base = MetaNum.TEN;
          if (times !== void 0) {
            base = new MetaNum(other);
            other = times;
          }
          other = new MetaNum(other);
          if (x.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
          if (other.sign === -1 || other.sign === -2) return base.tetr(other.neg(), x);
          if (other.eq(MetaNum.ZERO)) return x.clone();
          if (x.isNaN() || other.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
          var ten = base.eq(MetaNum.TEN);
          if (ten && (x.sign === 1 || x.sign === 2) && isSimple(x) && other.sign === 1 && isSimple(other) && Number.isInteger(other.array[0][0]) && other.array[0][0] <= 4) {
            var iv = magnitudeOf(x);
            var ic = other.array[0][0];
            var r = iv;
            for (var i = 0; i < ic; i++) r = Math.log10(r);
            return new MetaNum(r);
          }
          var whole = other.floor();
          var rest = other.sub(whole);
          if (whole.gt(100) && x.sign === 1 && base.sign === 1 && base.lt(new MetaNum([[10, 2]]))) {
            if (x.layer === 0 && x.array.length === 1 && x.array[0].length === 2) {
              var drop = Math.min(whole.toNumber(), x.array[0][1] - 4);
              if (drop > 0) {
                x.array[0][1] -= drop;
                whole = whole.sub(drop);
              }
            } else if (!isNumeric(x)) {
              return MetaNum.TEN.tetr(x.slog().sub(other));
            }
          }
          var count = Math.min(whole.toNumber(), 1e5);
          for (var k = 0; k < count && !x.isNaN(); k++) {
            var next = ten ? x.log10() : x.logBase(base);
            if (next.eq(x)) break;
            x = next;
          }
          if (rest.gt(MetaNum.ZERO) && !x.isNaN()) {
            var height = (x.sign === -1 || x.sign === -2 ? base.pow(x).sub(2) : x.lt(MetaNum.ONE) ? x.sub(MetaNum.ONE) : x.slog(base)).sub(rest);
            var up = height.gte(MetaNum.ZERO) ? 0 : height.gte(-1) ? 1 : height.gte(-2) ? 2 : NaN;
            if (up !== up) return MetaNum.NaN.clone();
            x = base.tetr(height.add(up));
            for (; up > 0; up--) x = x.logBase(base);
          }
          return x;
        };
        Q.iteratedlog = function(x, y, z) {
          return z === void 0 ? new MetaNum(x).iteratedlog(y) : new MetaNum(x).iteratedlog(y, z);
        };
        P.layeradd = function(other, base) {
          if (base == null) base = 10;
          if (other == null) other = MetaNum.ONE.clone();
          var x = this.clone();
          other = new MetaNum(other);
          base = new MetaNum(base);
          if (x.isNaN() || other.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
          if (other.eq(MetaNum.ZERO)) return x.clone();
          if (other.sign === -1 || other.sign === -2) return x.iteratedlog(base, other.neg());
          return base.tetr(x.slog(base).add(other));
        };
        Q.layeradd = function(x, y, base) {
          return new MetaNum(x).layeradd(y, base);
        };
        P.layeradd10 = function(other) {
          return this.layeradd(other, 10);
        };
        Q.layeradd10 = function(x, y) {
          return new MetaNum(x).layeradd10(y);
        };
        P.ssqrt = P.ssrt = function() {
          if (this.sign === -1 || this.sign === -2) return MetaNum.NaN.clone();
          if (this.isNaN()) return MetaNum.NaN.clone();
          if (this.eq(MetaNum.ZERO)) return MetaNum.ZERO.clone();
          if (this.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (isSimple(this)) {
            var v = magnitudeOf(this);
            if (v < 0.6922006275553463) return MetaNum.NaN.clone();
            try {
              var w = f_lambertw(Math.log(v));
              if (Number.isFinite(w)) return new MetaNum(Math.exp(w));
            } catch (e) {
            }
          }
          var ln = this.ln();
          var w = ln.lambertw();
          return w.exp();
        };
        Q.ssqrt = Q.ssrt = function(x) {
          return new MetaNum(x).ssqrt();
        };
        P.linear_sroot = function(other) {
          var x = this.clone();
          other = new MetaNum(other);
          if (x.isNaN() || other.isNaN()) return MetaNum.NaN.clone();
          if (x.sign === -1 || x.sign === -2 || other.sign === -1 || other.sign === -2) return MetaNum.NaN.clone();
          var degreeNum = other.toNumber();
          if (degreeNum === 1) return x.clone();
          if (x.eq(MetaNum.POSITIVE_INFINITY)) return MetaNum.POSITIVE_INFINITY.clone();
          if (!x.isFinite()) return MetaNum.NaN.clone();
          if (degreeNum > 0 && degreeNum < 1) return x.pow(1 / degreeNum);
          if (degreeNum <= 0) return MetaNum.NaN.clone();
          if (other.gt(MetaNum.MAX_SAFE_INTEGER)) {
            var xNum = x.toNumber();
            if (xNum < Math.E && xNum > 1 / Math.E) return x.pow(x.rec());
            if (x.gt(MetaNum.TETRATED_MAX_SAFE_INTEGER)) return MetaNum.tetr(10, x.slog(10).sub(other));
            return MetaNum.NaN.clone();
          }
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (x.lt(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (degreeNum > 1e6 && x.gt(MetaNum.ONE)) {
            var end = x.toNumber(), passing = degreeNum - Math.max(0, x.slog(10).toNumber());
            if (end < Math.E && degreeNum * (Math.E - end) >= 2 * Math.E) return x.pow(x.rec());
            if (passing > 1e6) {
              for (var low = -40, high = 0, k = 0; k < 60; k++) {
                var middle = (low + high) / 2, d = Math.pow(10, middle);
                if (Math.sqrt(2 / d) * (Math.PI / 2 + Math.atan((end - Math.E) / (Math.E * Math.sqrt(2 * d)))) > passing) low = middle;
                else high = middle;
              }
              return new MetaNum(Math.exp((1 + Math.pow(10, low)) / Math.E));
            }
          }
          if (x.gt(MetaNum.ONE)) {
            var solved = MetaNum.hyper_root(x, other, 2);
            if (!solved.isNaN() && solved.isFinite()) return solved;
            var upperBound;
            if (degreeNum <= 1) {
              upperBound = x.root(degreeNum);
            } else if (x.gte(MetaNum.tetr(10, other))) {
              upperBound = x.iteratedlog(10, Math.floor(degreeNum) - 1);
            } else {
              upperBound = new MetaNum(10);
            }
            var lower = MetaNum.ZERO.clone();
            var layer = upperBound.array[0][2] || 0;
            var upper = upperBound.iteratedlog(10, layer);
            var guess = upper.div(2);
            for (var iter = 0; iter < 200; iter++) {
              var testVal = MetaNum.iteratedexp(10, layer, guess).tetr(other);
              if (testVal.gt(x)) {
                upper = guess;
              } else {
                lower = guess;
              }
              var newguess = lower.add(upper).div(2);
              if (newguess.eq(guess)) break;
              guess = newguess;
            }
            return MetaNum.iteratedexp(10, layer, guess);
          }
          return x;
        };
        Q.linear_sroot = function(x, y) {
          return new MetaNum(x).linear_sroot(y);
        };
        P.slog = function(base) {
          if (base === void 0) base = 10;
          var x = this.clone();
          base = new MetaNum(base);
          if (x.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
          if (x.sign === -1 || x.sign === -2 || base.sign === -1 || base.sign === -2) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ZERO.clone();
          if (x.eq(base)) return MetaNum.ONE.clone();
          if (x.gt(MetaNum.ONE) && base.lte(MetaNum.ONE)) return MetaNum.NaN.clone();
          if (x.lt(MetaNum.ONE)) return base.gt(MetaNum.ONE) ? x.sub(MetaNum.ONE) : MetaNum.NaN.clone();
          if (base.gt(MetaNum.ONE) && (base.lte(1.444667861009766) || base.lt(1.5) && isSimple(x))) {
            var lnBase = Math.log(base.toNumber()), limit = base.gt(1.444667861009766) ? Infinity : 1, above = Math.E;
            for (var go = 0; go < 60 && limit < Infinity; go++) {
              var middle = (limit + above) / 2;
              if (Math.log(middle) / middle < lnBase) limit = middle;
              else above = middle;
            }
            if (x.gte(limit)) return MetaNum.NaN.clone();
            var down = x.toNumber();
            for (var logs = 0; down > 1; logs++) {
              var lower = Math.log(down) / lnBase;
              if (!(lower < down) || logs > 1e7) return MetaNum.NaN.clone();
              down = lower;
            }
            return new MetaNum(logs + down - 1);
          }
          var m = x.max(base);
          if (m.gt(hyperLevel(3, MAX_SAFE_INTEGER))) {
            if (x.gt(base)) return x.clone();
            return MetaNum.ZERO.clone();
          }
          if (m.gt(MetaNum.TETRATED_MAX_SAFE_INTEGER)) {
            if (x.gt(base)) {
              x.array[0][2]--;
              x.normalize();
              return x.sub(x.array[0][1] || 0);
            }
            return MetaNum.ZERO.clone();
          }
          if (isSimple(x) && isSimple(base) && base.array[0][0] > 1) {
            var v = x.array[0][0];
            var b = base.array[0][0];
            if (v <= Math.pow(b, b)) {
              if (v <= 1) return MetaNum.ZERO.clone();
              var sl = 0;
              while (v > 1 && sl < 10) {
                v = Math.log(v) / Math.log(b);
                sl++;
              }
              if (sl > 0) {
                var result = sl + v - 1;
                if (!Number.isFinite(result) || result < 0) {
                  return MetaNum.hyper_log(x, base, 2);
                }
                return new MetaNum(result);
              }
            }
          }
          var r = 0;
          var t = (x.array[0][1] || 0) - (base.array[0][1] || 0);
          if (t > 3) {
            var l = t - 3;
            r += l;
            x.array[0][1] = x.array[0][1] - l;
          }
          for (var i = 0; i < 100; i++) {
            if (x.lt(0)) {
              x = MetaNum.pow(base, x);
              r--;
            } else if (x.lte(1)) {
              return new MetaNum(r + x.toNumber() - 1);
            } else {
              if (base.lt(1.5) && base.gt(MetaNum.ONE) && isSimple(x)) return x.slog(base).add(r);
              r++;
              x = x.logBase(base);
            }
          }
          if (x.gt(10)) return new MetaNum(r);
          return new MetaNum(r + x.array[0][0] - 1);
        };
        Q.slog = function(x, base) {
          return new MetaNum(x).slog(base);
        };
        P.pentate = P.pent = function(other) {
          return this.arrow(3)(other);
        };
        Q.pentate = Q.pent = function(x, y) {
          return MetaNum.arrow(x, 3, y);
        };
        P.pentate_log = P.pent_log = function(base) {
          if (base === void 0) base = 10;
          var x = this.clone();
          base = new MetaNum(base);
          if (x.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
          if (x.sign === -1 || x.sign === -2 || base.sign === -1 || base.sign === -2) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ZERO.clone();
          if (x.eq(base)) return MetaNum.ONE.clone();
          if (x.gt(MetaNum.ONE) && base.lte(MetaNum.ONE)) return MetaNum.NaN.clone();
          if (x.lt(base)) {
            if (x.gt(MetaNum.ONE) && base.gt(MetaNum.ONE) && x.isFinite() && base.isFinite()) {
              var unifiedLowPentLog = MetaNum.hyper_log(x, base, 3);
              if (!unifiedLowPentLog.isNaN() && unifiedLowPentLog.isFinite()) return unifiedLowPentLog;
            }
            return MetaNum.ZERO.clone();
          }
          var m = x.max(base);
          if (m.gt(hyperLevel(4, MAX_SAFE_INTEGER))) {
            if (x.gt(base)) return x.clone();
            return MetaNum.ZERO.clone();
          }
          if (x.gt(MetaNum.ONE) && base.gt(MetaNum.ONE) && x.isFinite() && base.isFinite()) {
            var unifiedPentLog = MetaNum.hyper_log(x, base, 3);
            if (!unifiedPentLog.isNaN() && unifiedPentLog.isFinite() && unifiedPentLog.isint()) return unifiedPentLog;
          }
          if (isSimple(x) && isSimple(base) && base.array[0][0] > 1) {
            var v = x.array[0][0];
            var b = base.array[0][0];
            var count = 0;
            while (v > b && count < 100) {
              var slogVal = new MetaNum(v).slog(base);
              if (slogVal.array.length <= 1 && slogVal.array[0].length <= 1) {
                v = slogVal.array[0][0];
                count++;
              } else {
                return new MetaNum(count).add(slogVal);
              }
            }
            if (count > 0) {
              if (v < 1) {
                if (typeof unifiedPentLog !== "undefined" && !unifiedPentLog.isNaN() && unifiedPentLog.isFinite()) return unifiedPentLog;
                return MetaNum.NaN.clone();
              }
              return new MetaNum(count).add(new MetaNum(v).slog(base));
            }
          }
          var r = 0;
          for (var i = 0; i < 100; i++) {
            if (isSimple(base) && x.sign === 1 && x.layer === 0 && x.array.length === 1) {
              var xr = x.array[0];
              if (xr.length > 4) return x.clone();
              if (xr.length === 4) {
                var inner = xr.slice(0);
                inner[3]--;
                return new MetaNum(r).add(MetaNum.fromArray([inner], 1, 0));
              }
              if (xr.length === 3 && xr[2] > 8) {
                r += xr[2] - 8;
                x = MetaNum.fromArray([[xr[0], xr[1], 8]], 1, 0);
                continue;
              }
            }
            if (x.lte(base)) {
              if (x.lte(1)) return new MetaNum(r);
              return new MetaNum(r).add(x.logBase(base));
            } else {
              r++;
              x = x.slog(base);
            }
          }
          if (x.gt(10)) return new MetaNum(r);
          return new MetaNum(r);
        };
        Q.pentate_log = Q.pent_log = function(x, base) {
          return new MetaNum(x).pentate_log(base);
        };
        P.pentate_root = P.pent_root = function(height) {
          var x = this.clone();
          height = new MetaNum(height);
          if (x.isNaN() || height.isNaN()) return MetaNum.NaN.clone();
          if (x.sign === -1 || x.sign === -2 || height.sign === -1 || height.sign === -2) return MetaNum.NaN.clone();
          if (height.eq(MetaNum.ZERO)) {
            if (x.eq(MetaNum.ONE)) return MetaNum.NaN.clone();
            return MetaNum.NaN.clone();
          }
          if (height.eq(MetaNum.ONE) || x.eq(MetaNum.ONE)) return x.clone();
          if (x.gt(MetaNum.ONE) && height.gt(MetaNum.ZERO) && x.isFinite() && height.isFinite()) {
            var unifiedPentRoot = MetaNum.hyper_root(x, height, 3);
            if (!unifiedPentRoot.isNaN() && unifiedPentRoot.isFinite()) return unifiedPentRoot;
          }
          if (height.gte(2) && isSimple(height) && x.gt(MetaNum.ONE)) {
            var lo = 1, hi = Math.min(x.toNumber(), MAX_SAFE_INTEGER), mid;
            if (MetaNum.pentate(hi, height).lt(x)) return MetaNum.NaN.clone();
            for (var i = 0; i < 1100 && (mid = (lo + hi) / 2) > lo && mid < hi; i++) {
              if (MetaNum.pentate(mid, height).lt(x)) lo = mid;
              else hi = mid;
            }
            return new MetaNum(hi);
          }
          return MetaNum.NaN.clone();
        };
        Q.pentate_root = Q.pent_root = function(x, height) {
          return new MetaNum(x).pentate_root(height);
        };
        function layerDominant(a, b) {
          if (a.layer > 0 && b.layer === 0) return a;
          if (b.layer > 0 && a.layer === 0) return b;
          if (a.layer > b.layer) return a;
          if (b.layer > a.layer) return b;
          return null;
        }
        __name(layerDominant, "layerDominant");
        function canFastDiagonal(t) {
          if (t.layer !== 0 || t.array.length !== 1) return false;
          var n = t.toNumber();
          if (!isFinite(n) || n < 1 || Math.floor(n) !== n) return false;
          return n - 2 <= 1e3;
        }
        __name(canFastDiagonal, "canFastDiagonal");
        function diagonalChain(t, L) {
          var repeat = Math.max(Math.floor(t.toNumber()) - 2, 0);
          var r = t.pow(t);
          for (var n = 1; n < L; n++) {
            for (var k = 0; k < repeat; k++) {
              if (n >= 3) {
                var j = MetaNum.ZERO.add(r);
                if (j.array.length === 1) {
                  while (j.array[0].length <= n) j.array[0].push(0);
                  j.array[0][n] = (j.array[0][n] || 0) + 1;
                }
                j.normalize();
                r = j;
              } else {
                r = t.arrow(n)(r);
              }
            }
          }
          return r;
        }
        __name(diagonalChain, "diagonalChain");
        function countToDiagonalAlpha(C, n, r0OfC, rowsOfC) {
          var t, level;
          if (r0OfC === void 0 || r0OfC === null) {
            t = Math.log10(C);
            level = 1;
          } else {
            var pr0 = r0OfC.slice();
            var prows = rowsOfC ? rowsOfC.slice() : [];
            if (pr0[0] === 10 && prows.length > 0) {
              var li = 0;
              for (var pi = 1; pi < prows.length; pi++) {
                if (prows[pi][1] < prows[li][1]) li = pi;
              }
              var sortedLv = prows.slice().sort(function(a, b) {
                return a[1] - b[1];
              });
              var c0v = sortedLv[0][0] || 0;
              var c1v = sortedLv.length > 1 ? sortedLv[1][0] || 0 : 0;
              if (c0v === c1v + 1) {
                prows[li] = [c1v, prows[li][1]];
                pr0[0] = 1e10;
              }
            }
            var pol = polarizeLike(pr0, prows);
            if (!pol) return null;
            t = Math.log10(pol.bottom) + pol.repeation;
            level = pol.arrows + 1;
          }
          while (level < n + 2) {
            t = t >= 9.999999999 ? 2 : 1 + Math.log10(t);
            level++;
            if (!(t > 0)) return null;
          }
          if (t >= 9.999999999) t = 2;
          return t < 2 ? 1 + t : t > 10 ? 10 : t;
        }
        __name(countToDiagonalAlpha, "countToDiagonalAlpha");
        function polarizeLike(r0, finiteRows) {
          var array = [r0[0]];
          for (var i = 1; i < r0.length; i++) if ((r0[i] || 0) > 0) array.push([i, r0[i], 1, 1]);
          if (finiteRows) for (i = 0; i < finiteRows.length; i++) {
            var fr0 = finiteRows[i];
            if (fr0 && fr0.length === 2 && (fr0[0] || 0) > 0) array.push([fr0[1], fr0[0], 1, 1]);
          }
          function arraySort() {
            array.sort(function(a2, b2) {
              if (typeof a2 == "number") return;
              else if (a2[3] > b2[3]) return -1;
              else if (a2[3] < b2[3]) return 1;
              else if (a2[2] == "x" && b2[2] != "x") return -1;
              else if (a2[2] != "x" && b2[2] == "x") return 1;
              else if (a2[2] == "x" && b2[2] == "x") return -1;
              else if (a2[2] > b2[2]) return -1;
              else if (a2[2] < b2[2]) return 1;
              else if (a2[0] == "x" && b2[0] != "x") return -1;
              else if (a2[0] != "x" && b2[0] == "x") return 1;
              else if (a2[0] == "x" && b2[0] == "x") return -1;
              else if (a2[0] > b2[0]) return -1;
              else if (a2[0] < b2[0]) return 1;
              else if (a2[1] > b2[1]) return -1;
              else if (a2[1] < b2[1]) return 1;
              return -1;
            });
          }
          __name(arraySort, "arraySort");
          function arrayMerge() {
            var elemOffset = 0;
            for (var mi = 0; mi < array.length - 2; ++mi) {
              if (array[mi][0] == array[mi + 1][0] && array[mi][2] == array[mi + 1][2] && array[mi][3] == array[mi + 1][3]) {
                array[mi][1] += array[mi + 1][1];
                array.splice(mi + 1, 1);
                --mi;
                elemOffset++;
              }
            }
            return elemOffset;
          }
          __name(arrayMerge, "arrayMerge");
          arraySort();
          arrayMerge();
          var ptr = array.length - 2;
          var b = /* @__PURE__ */ __name(function() {
            return array[array.length - 1];
          }, "b");
          var c = /* @__PURE__ */ __name(function(x) {
            array[array.length - 1] = x;
          }, "c");
          var repeatResult = 5e5;
          while (--repeatResult >= 0) {
            if (b() >= 10) {
              var a = Math.log10(b());
              array.push([1, 1, 1, 1]);
              ptr++;
              arraySort();
              var offset = arrayMerge();
              ptr -= offset;
              c(a);
            } else {
              if (ptr == 0 && typeof array[ptr + 1] == "number") break;
              if (ptr != 0 && typeof array[ptr + 1] == "number" && typeof array[ptr][0] == "number" && array[ptr][1] == 1 && (array[ptr - 1][0] == "x" || array[ptr - 1][2] > array[ptr][2] || array[ptr - 1][3] > array[ptr][3]) && array[ptr][0] > 2 && (ptr != 0 || array[ptr - 1][0] == "x")) {
                var arrow_count = array[ptr][0];
                var base = b();
                var Jx = arrow_count == 3 ? base : arrow_count - 1 + Math.log(base / 2) / Math.log(5);
                array[ptr][0] = "x";
                c(Jx);
                arraySort();
                var off2 = arrayMerge();
                ptr -= off2;
              }
              if (typeof array[ptr + 1] == "number" && array[ptr][0] == "x" && b() < 10 && ptr != 0) {
                var base2 = b();
                var JRepeation = array[ptr][1];
                var Kx = JRepeation + Math.log10(base2);
                array[ptr][1] = 1;
                array[ptr][0] = 1;
                array[ptr][2]++;
                c(Kx);
                arraySort();
                var off3 = arrayMerge();
                ptr -= off3;
              }
              if ((ptr == 0 || ptr != 0) && array[ptr][0] != "x" && b() < 10) {
                if (b() == 1 && ptr > 0 && array[ptr - 1][0] > array[ptr][0] && array[ptr][1] == 1) {
                  array[ptr][0] = array[ptr - 1][0];
                } else {
                  var right = array[ptr][1] + Math.log10(b());
                  array[ptr][0]++;
                  array[ptr][1] = 1;
                  c(right);
                }
                arraySort();
                var off4 = arrayMerge();
                ptr -= off4;
              }
            }
          }
          if (typeof array[ptr][0] !== "number" || !isFinite(b())) return null;
          return { bottom: b(), repeation: array[ptr][1], arrows: array[ptr][0] };
        }
        __name(polarizeLike, "polarizeLike");
        function plainArrow(t, x, level, z, rows) {
          for (; ; ) {
            if (level === 1) {
              var power = Math.pow(x, z);
              return power <= MAX_SAFE_INTEGER ? power : t.pow(z);
            }
            if (rows > MetaNum.maxRows && level > MetaNum.maxCols) return MetaNum(10);
            var n = Math.max(Math.ceil(z) - 2, 0), first = z, l = level, value = null, settled = false;
            z -= n;
            while (l > 1 && z > 1 && z <= 2 && !settled) {
              var next = Math.pow(x, z - 1);
              if (next === z || next === 1) settled = true;
              else l--;
              z = next;
            }
            if (settled || l === 1 || z <= 1) {
              value = Math.pow(x, z);
              if (value > MAX_SAFE_INTEGER) value = t.pow(z);
            } else if (n > 0) value = plainArrow(t, x, l, z, rows + 1);
            else {
              level = l;
              continue;
            }
            if (n === 0) return value;
            for (; n > 1 && typeof value === "number"; n--) {
              value = nearWhole(value);
              var up = plainArrow(t, x, level - 1, value, rows + 1);
              if (typeof up === "number" && up <= value) return value;
              value = up;
            }
            if (typeof value !== "number") {
              if (level - 1 >= MetaNum.maxCols) return addOrdinalRow(value, n, level - 1);
              var r0 = value.array[0];
              while (r0.length < level) r0.push(0);
              r0[level - 1] += n;
              return value.normalize();
            }
            z = nearWhole(value);
            level = settled && z === first ? Math.min(level - 1, Math.max(level - l + 2, 1)) : level - 1;
          }
        }
        __name(plainArrow, "plainArrow");
        function nearWhole(v) {
          var whole = Math.round(v);
          return Math.abs(v - whole) < 1e-14 * whole ? whole : v;
        }
        __name(nearWhole, "nearWhole");
        function applyLevelAboveColsOnce(X, L) {
          if (X.layer > 0) return X.clone();
          var top = 0, i;
          for (i = 1; i < X.array.length; i++) {
            var row = X.array[i];
            if (!row || row.length < 2) return null;
            if (row.length >= 3) return X.clone();
            if (row[0] > 0 && row[1] > top) top = row[1];
          }
          if (top === 0) {
            var r0 = X.array[0];
            for (i = r0.length - 1; i >= 1; i--) {
              if (r0[i] > 0) {
                top = i;
                break;
              }
            }
          }
          if (top > L) return X.clone();
          var out = X.clone();
          for (i = 1; i < out.array.length; i++) {
            if (out.array[i].length === 2 && out.array[i][1] === L) {
              out.array[i][0] = Math.min(out.array[i][0] + 1, MAX_SAFE_INTEGER);
              return out.normalize();
            }
          }
          if (out.array.length >= MetaNum.maxRows) dropLowestRowExactly(out);
          out.array.push([1, L]);
          return out.normalize();
        }
        __name(applyLevelAboveColsOnce, "applyLevelAboveColsOnce");
        function dropLowestRowExactly(x) {
          var low = x.array[1], next = x.array[2];
          if (!low || !next || low.length !== 2 || next.length !== 2) return;
          var r0 = x.array[0];
          var saturated = r0.length === MetaNum.maxCols && r0[0] === 1e10 && low[1] === MetaNum.maxCols;
          for (var i = 1; saturated && i < r0.length; i++) if (r0[i] !== 8) saturated = false;
          var d = low[0] + (saturated ? 2 : 1);
          x.array.splice(1, 1);
          if (next[1] === low[1] + 1 && d <= 10) {
            x.array[0] = [d];
            next[0] += 1;
          } else {
            x.array[0] = [10];
          }
        }
        __name(dropLowestRowExactly, "dropLowestRowExactly");
        function compactSmoothValue(L, alpha) {
          var m = new MetaNum({ sign: 1, layer: 0, array: [[1], [alpha, L - 1]] });
          return m.normalize();
        }
        __name(compactSmoothValue, "compactSmoothValue");
        P.arrow = function(arrows) {
          var t = this.clone();
          arrows = new MetaNum(arrows);
          if (arrows.sign === -1 || arrows.sign === -2) return function() {
            return MetaNum.NaN.clone();
          };
          if (arrows.isInfinite()) return function(other) {
            other = new MetaNum(other);
            if (t.isNaN() || other.isNaN() || !t.gte(MetaNum.ONE) || other.sign < 0) return MetaNum.NaN.clone();
            if (other.lte(MetaNum.ONE) || t.eq(MetaNum.ONE)) return t.pow(other);
            return t.eq(2) && other.eq(2) ? new MetaNum(4) : MetaNum.POSITIVE_INFINITY.clone();
          };
          if (!arrows.isint()) {
            if (arrows.gte(MetaNum.ONE)) {
              var nLev = arrows.floor();
              var frac = arrows.sub(nLev);
              var self2 = t;
              return function(other) {
                other = new MetaNum(other);
                if (other.eq(MetaNum.ZERO)) return MetaNum.ONE.clone();
                if (other.eq(MetaNum.ONE)) return self2.clone();
                if (frac.eq(MetaNum.ZERO)) return self2.arrow(nLev)(other);
                var target = self2.arrow(nLev)(other);
                var lev1 = nLev.add(MetaNum.ONE);
                var theta0;
                if (nLev.gte(MetaNum.ONE) && isNumeric(self2) && isNumeric(other) && self2.gt(MetaNum.ONE) && other.gt(MetaNum.ONE) && other.lte(self2)) {
                  theta0 = MetaNum.ONE.add(Math.log(other.toNumber()) / Math.log(self2.toNumber()));
                } else if (target.eq(self2)) {
                  theta0 = MetaNum.ONE.clone();
                } else {
                  theta0 = hyperAnchorReal(self2, lev1, target);
                  if (theta0 === null || theta0.lt(1e-6) && target.gt(self2)) {
                    theta0 = target.hyper_log(self2)(lev1);
                  }
                }
                if (theta0.isNaN() || !theta0.gt(MetaNum.ZERO)) theta0 = MetaNum.ONE.clone();
                var theta = theta0.mul(other.div(theta0).pow(frac));
                var res = self2.arrow(lev1)(theta);
                if (hasFractionOutsideR00(res)) {
                  var ti = Math.max(1, Math.floor(theta.toNumber()));
                  if (isFinite(ti)) res = self2.arrow(lev1)(new MetaNum(ti)).max(target);
                }
                return res;
              };
            }
            return function() {
              return MetaNum.NaN.clone();
            };
          }
          if (arrows.eq(MetaNum.ZERO)) return function(other) {
            return t.mul(other);
          };
          if (arrows.eq(MetaNum.ONE)) return function(other) {
            return t.pow(other);
          };
          if (arrows.eq(2)) return function(other) {
            return t.tetr(other);
          };
          return function(other) {
            other = new MetaNum(other);
            if (other.sign === -1 || other.sign === -2) return MetaNum.NaN.clone();
            if (other.eq(MetaNum.ZERO)) return MetaNum.ONE.clone();
            if (other.eq(MetaNum.ONE)) return t.clone();
            if (t.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
            if (other.eq(2)) {
              if (t.eq(2)) return MetaNum(4);
              var diagArrowsNum = arrows.toNumber();
              if (isFinite(diagArrowsNum) && diagArrowsNum >= 2 && diagArrowsNum <= MetaNum.maxCols && canFastDiagonal(t)) {
                return diagonalChain(t, diagArrowsNum - 1);
              }
              return t.arrow(arrows.sub(MetaNum.ONE))(t);
            }
            var dom = layerDominant(t, other);
            if (dom !== null) return dom.clone().normalize();
            if (t.layer > 0) return t.max(other).normalize();
            var arrowsNum = arrows.toNumber();
            if (!isFinite(arrowsNum)) {
              var j = t.max(other).max(arrows).clone();
              j.array.push([1, 0, 1]);
              j.normalize();
              return j;
            }
            if (arrows.gte(Number.MAX_SAFE_INTEGER)) {
              var j = t.max(other).max(arrows).clone();
              j.array.push([1, 0, 1]);
              j.normalize();
              return j;
            }
            var yNumPre = other.toNumber();
            var boundaryFractional = isFinite(yNumPre) && yNumPre !== Math.floor(yNumPre);
            if (arrowsNum >= MetaNum.maxCols && isSimple(t) && !isSmall(t) && t.toNumber() >= 2 && (other.sign === 1 || other.sign === 2)) {
              if (!isFinite(yNumPre) || yNumPre > MAX_SAFE_INTEGER) {
                var onceMore = applyLevelAboveColsOnce(other, arrowsNum);
                if (onceMore !== null) return onceMore;
              } else if (yNumPre >= 1 && (boundaryFractional || !t.isint())) {
                return new MetaNum(plainArrow(t, t.toNumber(), arrowsNum, yNumPre, 0)).normalize();
              }
            }
            if (arrowsNum >= MetaNum.maxCols && isNumeric(t) && t.sign === 1) {
              if (other.sign === 2 || yNumPre > 0 && yNumPre < 1) return t.pow(other);
              if (t.toNumber() < 2) return new MetaNum(plainArrow(t, t.toNumber(), arrowsNum, Math.min(yNumPre, MAX_SAFE_INTEGER), 0)).normalize();
            }
            if (arrowsNum >= MetaNum.maxCols && t.sign === 1 && t.layer === 0 && t.isFinite() && !isSimple(t) && other.layer === 0) {
              if (other.lt(MetaNum.ONE)) return t.pow(other);
              if (!(yNumPre <= MAX_SAFE_INTEGER)) {
                var upOnce = applyLevelAboveColsOnce(t.max(other), arrowsNum);
                if (upOnce !== null) return upOnce;
              } else {
                var more = Math.ceil(yNumPre) - 1, below;
                if (more < 1) return t.clone();
                if (arrowsNum === MetaNum.maxCols) {
                  if (t.array.length > 1) return t.clone();
                  below = t.clone();
                  while (below.array[0].length < arrowsNum) below.array[0].push(0);
                  below.array[0][arrowsNum - 1] = Math.min(below.array[0][arrowsNum - 1] + more, MAX_SAFE_INTEGER);
                  return below.normalize();
                }
                below = applyLevelAboveColsOnce(t, arrowsNum - 1);
                if (below !== null) {
                  var last = below.array[below.array.length - 1];
                  if (last.length !== 2 || last[1] !== arrowsNum - 1) return below;
                  last[0] = Math.min(last[0] + more - 1, MAX_SAFE_INTEGER);
                  return below.normalize();
                }
              }
            }
            var otherFiniteChain = other.layer === 0 && other.array.slice(1).every(function(rr) {
              return rr.length === 2;
            });
            var otherHasChain = other.array[0].length >= 2 || other.array.length >= 2;
            if (arrowsNum >= MetaNum.maxCols && otherFiniteChain && otherHasChain && !isFinite(yNumPre) && t.layer === 0 && t.array.length === 1) {
              var alphaC = countToDiagonalAlpha(
                null,
                arrowsNum - 1,
                other.array[0],
                other.array.slice(1)
              );
              if (alphaC !== null && alphaC >= 2) return compactSmoothValue(arrowsNum + 1, alphaC);
            }
            if (arrowsNum >= MetaNum.maxCols && (!boundaryFractional || yNumPre > 100 || arrowsNum - MetaNum.maxCols > 10)) {
              let countAt = function(lv3) {
                if (base2mode && lv3 === arrowsNum - 1) return yBase - 3;
                return lv3 === arrowsNum - 1 ? topCnt : fillCnt;
              };
              __name(countAt, "countAt");
              var j = t.max(other).clone();
              if (j.layer > 0) return j;
              var idx = -1;
              for (var i = j.array.length - 1; i >= 1; i--) {
                var row = j.array[i];
                if (row && row.length >= 2 && (row[0] || 0) > 0) {
                  idx = i;
                  break;
                }
              }
              if (idx >= 0) {
                var belowRow = j.array[idx];
                var belowIsTower = belowRow.length >= 3;
                var belowLevel = belowIsTower ? Infinity : belowRow[1];
                if (belowIsTower || belowLevel > arrowsNum) {
                  j.normalize();
                  return j;
                }
                if (belowLevel === arrowsNum) {
                  belowRow[0] = Math.min((belowRow[0] || 0) + 1, MAX_SAFE_INTEGER);
                  j.normalize();
                  return j;
                }
                var rowBudgetA = MetaNum.maxRows - 1;
                var startA = Math.max(MetaNum.maxCols, belowLevel + 1);
                var endA = arrowsNum - 1;
                if (endA - startA + 1 <= rowBudgetA) {
                  for (var la = startA; la <= endA; la++) j.array.push([1, la]);
                } else {
                  var keptFromA = endA - rowBudgetA + 1;
                  for (var lb = keptFromA; lb <= endA; lb++) {
                    var cntA = lb === endA ? yCnt : xCnt;
                    if (lb === keptFromA) cntA += 1;
                    j.array.push([cntA, lb]);
                  }
                  j.array[0] = [10];
                }
                j.normalize();
                return j;
              }
              var subDepth = MetaNum.maxCols - 1;
              var xBase = t.toNumber();
              var yBase = other.toNumber();
              if (xBase > MAX_SAFE_INTEGER && !t.isInfinite()) {
                var bigRes = new MetaNum(0);
                bigRes.sign = 1;
                bigRes.layer = 0;
                if (t.array[0].length === 1) {
                  var logxB = Math.log10(xBase);
                  bigRes.array = [[isFinite(logxB) ? logxB : xBase, 1]];
                } else {
                  bigRes.array = [t.array[0].slice()];
                }
                var bigY = isFinite(yBase) ? yBase : MAX_SAFE_INTEGER;
                var bigTop = Math.max(bigY - 1, 1);
                if (bigTop > MAX_SAFE_INTEGER) bigTop = MAX_SAFE_INTEGER;
                if (arrowsNum - 1 >= MetaNum.maxCols) bigRes.array.push([bigTop, arrowsNum - 1]);
                else {
                  while (bigRes.array[0].length < arrowsNum) bigRes.array[0].push(0);
                  bigRes.array[0][arrowsNum - 1] += bigTop;
                }
                bigRes.normalize();
                return bigRes;
              }
              var xCnt = isFinite(xBase) ? Math.min(Math.max(xBase - 2, 0), MAX_SAFE_INTEGER) : MAX_SAFE_INTEGER;
              var topCnt;
              if (!isFinite(yBase)) topCnt = MAX_SAFE_INTEGER;
              else if (yBase <= 2) topCnt = xCnt;
              else topCnt = Math.min(Math.max(yBase - 2, 1), MAX_SAFE_INTEGER);
              var base2mode = xCnt === 0 && isFinite(yBase) && yBase >= 3;
              var fillCnt = base2mode ? 1 : xCnt;
              var sub;
              if (subDepth >= 2 && subDepth < arrowsNum) {
                if (base2mode) sub = t.arrow(subDepth)(4);
                else sub = canFastDiagonal(t) ? diagonalChain(t, subDepth) : t.arrow(subDepth)(t);
              } else {
                sub = t.max(other).clone();
              }
              if (sub.layer > 0) {
                sub.normalize();
                return sub;
              }
              if (sub.array.length === 1) {
                var wantLen = subDepth + 1;
                while (sub.array[0].length < wantLen) sub.array[0].push(0);
                if (arrowsNum === MetaNum.maxCols) {
                  if (base2mode) {
                    sub.array[0][subDepth] = yBase - 3;
                  } else if (topCnt > 0) {
                    sub.array[0][subDepth] = topCnt;
                  }
                } else if (fillCnt > 0) {
                  sub.array[0][subDepth] = (sub.array[0][subDepth] || 0) + fillCnt;
                }
              }
              var rowBudget = MetaNum.maxRows - 1;
              var startLv = subDepth + 1;
              var endLv = arrowsNum - 1;
              if (countAt(endLv) === 0) endLv--;
              var nRows = endLv - startLv + 1;
              if (nRows > rowBudget) {
                var keptFrom = endLv - rowBudget + 1;
                for (var lv = keptFrom; lv <= endLv; lv++) {
                  var cnt = countAt(lv);
                  if (lv === keptFrom) cnt += 1;
                  if (cnt > 0) sub.array.push([cnt, lv]);
                }
                sub.array[0] = [!base2mode ? 10 : nRows === rowBudget + 1 ? 2 : 3];
              } else {
                for (var lv2 = startLv; lv2 <= endLv; lv2++) {
                  var cnt2 = countAt(lv2);
                  if (cnt2 > 0) sub.array.push([cnt2, lv2]);
                }
              }
              sub.normalize();
              return sub;
            }
            if (t.max(other).gt(hyperLevelSafe(arrowsNum + 1, MAX_SAFE_INTEGER))) {
              return t.max(other);
            }
            if (t.gt(hyperLevelSafe(arrowsNum, MAX_SAFE_INTEGER)) || other.gt(MetaNum.MAX_SAFE_INTEGER)) {
              var r;
              if (t.gt(hyperLevelSafe(arrowsNum, MAX_SAFE_INTEGER))) {
                r = t.clone();
                if (arrowsNum < MetaNum.maxCols) {
                  r.array[0][arrowsNum]--;
                } else {
                  var lastRow = r.array[r.array.length - 1];
                  if (lastRow && lastRow.length >= 2 && typeof lastRow[lastRow.length - 1] === "number") {
                    lastRow[0] = (lastRow[0] || 0) - 1;
                    if (lastRow[0] <= 0) r.array.pop();
                  }
                }
                r.normalize();
              } else if (t.gt(hyperLevelSafe(arrowsNum - 1, MAX_SAFE_INTEGER))) {
                if (arrowsNum - 1 < MetaNum.maxCols) {
                  r = new MetaNum(t.array[0][arrowsNum - 1]);
                } else {
                  r = MetaNum.ZERO.clone();
                }
              } else {
                r = MetaNum.ZERO.clone();
              }
              var j = r.add(other);
              if (arrowsNum < MetaNum.maxCols) {
                j.array[0][arrowsNum] = (j.array[0][arrowsNum] || 0) + 1;
              } else {
                j = addOrdinalRow(j, 1, arrowsNum);
              }
              j.normalize();
              return j;
            }
            var y = other.toNumber();
            if (arrowsNum > MetaNum.maxCols && boundaryFractional) {
              var fNum = Math.floor(yNumPre);
              var fracNum = Number((yNumPre - fNum).toPrecision(15));
              var seed = t.tetr(fracNum);
              var afterOne = t.arrow(arrowsNum - 1)(seed);
              var result = afterOne.clone();
              if (fNum - 1 > 0) {
                result = addOrdinalRow(result, fNum - 1, arrowsNum - 1);
              }
              result.normalize();
              return result;
            }
            var fastDiag = isFinite(y) && Math.floor(y) === y && canFastDiagonal(t);
            if (arrowsNum >= 23 && y !== Math.floor(y) && Math.floor(y) > 2) {
              y = 10;
              fastDiag = false;
            }
            var f = Math.floor(y);
            var arrows_m1 = arrows.sub(MetaNum.ONE);
            var initFloor = Math.floor(other.toNumber());
            var r, i;
            if (fastDiag && arrowsNum >= 2 && f >= 2) {
              r = diagonalChain(t, arrowsNum - 1);
              f -= 2;
              for (i = 0; f !== 0 && r.lt(hyperLevelSafe(arrowsNum - 1, MAX_SAFE_INTEGER)) && i < 98; i++) {
                if (f > 0) {
                  r = t.arrow(arrows_m1)(r);
                  f--;
                }
              }
              if (i === 98) f = 0;
            } else {
              r = t.arrow(arrows_m1)(y - f);
              for (i = 0; f !== 0 && r.lt(hyperLevelSafe(arrowsNum - 1, MAX_SAFE_INTEGER)) && i < 100; i++) {
                if (f > 0) {
                  r = t.arrow(arrows_m1)(r);
                  f--;
                }
              }
              if (i === 100) f = 0;
            }
            if (arrowsNum - 1 < MetaNum.maxCols) {
              if (f > 0) {
                r.array[0][arrowsNum - 1] = (r.array[0][arrowsNum - 1] || 0) + f;
              }
            } else {
              var count = f > 0 ? f : i > 0 && initFloor > 0 ? initFloor - 1 : 0;
              if (count > 0) {
                r = addOrdinalRow(r, count, arrowsNum - 1);
              }
            }
            r.normalize();
            return r;
          };
        };
        P.chain = function(other, arrows) {
          return this.arrow(arrows)(other);
        };
        Q.arrow = function(x, arrows, y) {
          return new MetaNum(x).arrow(arrows)(y);
        };
        function hyperBisect(f, target, bound) {
          var lo = MetaNum.ONE.clone();
          var hi = new MetaNum(2);
          var iters = 0;
          while (f(hi).lt(target)) {
            lo = hi.clone();
            hi = hi.mul(2);
            if (++iters > bound) return hi;
          }
          iters = 0;
          while (hi.sub(lo).gt(MetaNum.ONE) && iters++ < bound) {
            var mid = lo.add(hi).div(2);
            if (mid.lte(lo)) mid = lo.add(MetaNum.ONE);
            if (mid.gte(hi)) mid = hi.sub(MetaNum.ONE);
            if (f(mid).lt(target)) lo = mid.clone();
            else hi = mid.clone();
          }
          return hi;
        }
        __name(hyperBisect, "hyperBisect");
        function hyperAnchorReal(a, b, d) {
          try {
            var lo = 0, hi = 1, it = 0;
            while (it++ < 60 && a.arrow(b)(new MetaNum(hi)).lt(d)) {
              lo = hi;
              hi = hi * 2;
            }
            if (!isFinite(hi) || hi > 1e15) return null;
            for (var k = 0; k < 80; k++) {
              var mid = (lo + hi) / 2;
              if (a.arrow(b)(new MetaNum(mid)).lt(d)) lo = mid;
              else hi = mid;
            }
            var r = new MetaNum((lo + hi) / 2);
            return r.isNaN() ? null : r;
          } catch (e) {
            return null;
          }
        }
        __name(hyperAnchorReal, "hyperAnchorReal");
        var INVERSE_DEFAULTS = {
          tol: 1e-12,
          maxIterations: 200,
          maxBracketExpansions: 60,
          branch: "principal",
          acceleration: "auto",
          diagnostics: false
        };
        var INVERSE_LIMITS = { maxIterations: 1e4, maxBracketExpansions: 2048 };
        var INVERSE_OPTION_KEYS = {
          tol: true,
          maxIterations: true,
          maxBracketExpansions: true,
          branch: true,
          acceleration: true,
          diagnostics: true
        };
        function normalizeInverseOptions(input) {
          var options = {};
          var clampedOptions = {};
          var key;
          for (key in INVERSE_DEFAULTS) options[key] = INVERSE_DEFAULTS[key];
          if (input === void 0) return { options, clampedOptions, error: null };
          if (input === null || typeof input !== "object" || Array.isArray(input)) {
            return { options, clampedOptions, error: "options must be an object" };
          }
          for (key in input) {
            if (Object.prototype.hasOwnProperty.call(input, key) && !Object.prototype.hasOwnProperty.call(INVERSE_OPTION_KEYS, key)) {
              return { options, clampedOptions, error: "unknown option: " + key };
            }
          }
          if (input.tol !== void 0) {
            if (typeof input.tol !== "number" || !isFinite(input.tol) || input.tol <= 0) {
              return { options, clampedOptions, error: "tol must be finite and positive" };
            }
            options.tol = input.tol;
          }
          var budgets = ["maxIterations", "maxBracketExpansions"];
          for (var i = 0; i < budgets.length; i++) {
            key = budgets[i];
            if (input[key] === void 0) continue;
            var budget = input[key];
            if (typeof budget !== "number" || !isFinite(budget) || budget <= 0 || Math.floor(budget) !== budget) {
              return { options, clampedOptions, error: key + " must be a positive integer" };
            }
            if (budget > INVERSE_LIMITS[key]) {
              clampedOptions[key] = INVERSE_LIMITS[key];
              options[key] = INVERSE_LIMITS[key];
            } else options[key] = budget;
          }
          if (input.branch !== void 0) {
            if (input.branch !== "principal") return { options, clampedOptions, error: "unsupported branch" };
            options.branch = input.branch;
          }
          if (input.acceleration !== void 0) {
            if (input.acceleration !== "auto" && input.acceleration !== "bisection") {
              return { options, clampedOptions, error: "unsupported acceleration" };
            }
            options.acceleration = input.acceleration;
          }
          if (input.diagnostics !== void 0) {
            if (typeof input.diagnostics !== "boolean") {
              return { options, clampedOptions, error: "diagnostics must be boolean" };
            }
            options.diagnostics = input.diagnostics;
          }
          return { options, clampedOptions, error: null };
        }
        __name(normalizeInverseOptions, "normalizeInverseOptions");
        function createInverseContext(direction, descriptor, levelText, normalized) {
          return {
            direction,
            descriptor,
            levelText,
            options: normalized.options,
            clampedOptions: normalized.clampedOptions,
            iterations: 0,
            expansions: 0,
            forwardEvaluations: 0,
            fallbackCount: 0,
            bracket: null,
            environment: { maxRows: MetaNum.maxRows, maxCols: MetaNum.maxCols }
          };
        }
        __name(createInverseContext, "createInverseContext");
        function cloneInverseBracket(bracket) {
          if (!bracket) return null;
          return {
            lo: bracket.lo === null || bracket.lo === void 0 ? null : new MetaNum(bracket.lo),
            hi: bracket.hi === null || bracket.hi === void 0 ? null : new MetaNum(bracket.hi),
            loCmp: bracket.loCmp === void 0 ? null : bracket.loCmp,
            hiCmp: bracket.hiCmp === void 0 ? null : bracket.hiCmp,
            coordinate: bracket.coordinate
          };
        }
        __name(cloneInverseBracket, "cloneInverseBracket");
        function cloneInverseResidual(residual) {
          if (!residual) return { kind: "unavailable", absolute: null, relative: null, comparison: null, width: null, reason: "not evaluated" };
          var copy = {};
          for (var key in residual) {
            if (!Object.prototype.hasOwnProperty.call(residual, key)) continue;
            copy[key] = residual[key] instanceof MetaNum ? residual[key].clone() : residual[key];
          }
          return copy;
        }
        __name(cloneInverseResidual, "cloneInverseResidual");
        function finalizeInverseResult(ctx, fields) {
          fields = fields || {};
          var status = fields.status || "unrecoverable";
          var successful = status === "exact" || status === "minimal-reproducing" || status === "lower-bound" || status === "approximate";
          var value = fields.value instanceof MetaNum ? fields.value.clone() : MetaNum.NaN.clone();
          if (!successful || value.isNaN() || !value.isFinite()) value = MetaNum.NaN.clone();
          if (!successful) status = fields.status || "unrecoverable";
          var actualOptions = {};
          for (var key in ctx.options) actualOptions[key] = ctx.options[key];
          actualOptions.clampedOptions = {};
          for (key in ctx.clampedOptions) actualOptions.clampedOptions[key] = ctx.clampedOptions[key];
          return {
            status,
            value,
            direction: ctx.direction,
            operation: ctx.descriptor ? ctx.descriptor.op : "arrow",
            unknown: ctx.direction === "log" ? "b" : "n",
            level: ctx.levelText,
            branch: ctx.options.branch,
            method: fields.method || "none",
            iterations: ctx.iterations,
            expansions: ctx.expansions,
            forwardEvaluations: ctx.forwardEvaluations,
            fallbackCount: ctx.fallbackCount,
            bracket: cloneInverseBracket(fields.bracket === void 0 ? ctx.bracket : fields.bracket),
            residual: cloneInverseResidual(fields.residual),
            termination: fields.termination || status,
            message: fields.message || status,
            evidence: fields.evidence || (status === "exact" ? "definition-guaranteed" : "numerical-experiment"),
            multipleSolutions: !!fields.multipleSolutions,
            representationLevel: !!fields.representationLevel,
            legacyAnchor: !!fields.legacyAnchor,
            minimalityAttained: fields.minimalityAttained === void 0 ? null : fields.minimalityAttained,
            encoding: fields.encoding || null,
            loss: fields.loss || null,
            provenance: fields.provenance || null,
            options: actualOptions,
            environment: { maxRows: ctx.environment.maxRows, maxCols: ctx.environment.maxCols }
          };
        }
        __name(finalizeInverseResult, "finalizeInverseResult");
        function inverseFailure(ctx, status, termination, message, flags) {
          flags = flags || {};
          flags.status = status;
          flags.termination = termination || status;
          flags.message = message || termination || status;
          return finalizeInverseResult(ctx, flags);
        }
        __name(inverseFailure, "inverseFailure");
        function exposeInverseResult(result, diagnostics) {
          return diagnostics ? result : result.value.clone();
        }
        __name(exposeInverseResult, "exposeInverseResult");
        function safeInverseNumber(x) {
          if (!(x instanceof MetaNum) || !isNumeric(x)) return null;
          var value = x.toNumber();
          return isFinite(value) ? value : null;
        }
        __name(safeInverseNumber, "safeInverseNumber");
        function firstStructureDifference(a, b) {
          if (a.layer !== b.layer) return { field: "layer", left: a.layer, right: b.layer };
          var rows = Math.max(a.array.length, b.array.length);
          for (var i = 0; i < rows; i++) {
            var ar = a.array[i] || [], br = b.array[i] || [];
            var cols = Math.max(ar.length, br.length);
            for (var j = 0; j < cols; j++) {
              if (ar[j] !== br[j]) return { field: "array", row: i, column: j, left: ar[j], right: br[j] };
            }
          }
          return null;
        }
        __name(firstStructureDifference, "firstStructureDifference");
        function measureInverseResidual(value, target, bracket) {
          var comparison = value.cmp(target);
          var base = {
            absolute: null,
            relative: null,
            comparison: typeof comparison === "number" && !isNaN(comparison) ? comparison : null,
            width: null,
            representationLevel: false
          };
          if (typeof comparison !== "number" || isNaN(comparison)) {
            base.kind = "unavailable";
            base.reason = "MetaNum comparison is unavailable";
            return base;
          }
          var vn = safeInverseNumber(value), cn = safeInverseNumber(target);
          if (vn !== null && cn !== null) {
            var absolute = Math.abs(vn - cn);
            var relative = absolute / Math.max(1, Math.abs(cn));
            if (isFinite(absolute) && isFinite(relative)) {
              base.kind = "number-absolute-relative";
              base.absolute = absolute;
              base.relative = relative;
              return base;
            }
          }
          var structured = value.layer > 0 || target.layer > 0 || value.array.length > 1 || target.array.length > 1;
          base.representationLevel = comparison === 0 && (structured || vn === null || cn === null);
          if (!structured && value.gt(MetaNum.ZERO) && target.gt(MetaNum.ZERO)) {
            var lv = value.log10(), lc = target.log10();
            var lvn = safeInverseNumber(lv), lcn = safeInverseNumber(lc);
            if (lvn !== null && lcn !== null) {
              var logAbsolute = Math.abs(lvn - lcn);
              var logRelative = logAbsolute / Math.max(1, Math.abs(lcn));
              if (isFinite(logAbsolute) && isFinite(logRelative)) {
                base.kind = "log-space";
                base.absolute = logAbsolute;
                base.relative = logRelative;
                base.transform = "log10";
                return base;
              }
            }
          }
          if (structured) {
            base.kind = "ordinal-structure";
            base.structureDifference = firstStructureDifference(value, target);
            base.reason = comparison === 0 ? "representation-level equality; numeric residual unavailable" : "ordinal structures differ";
          } else if (bracket) {
            base.kind = "bracket-only";
            base.reason = "only comparison and bracket evidence are available";
          } else {
            base.kind = "meta-comparison";
            base.reason = "numeric residual is not faithfully representable";
          }
          return base;
        }
        __name(measureInverseResidual, "measureInverseResidual");
        var OPERATION_REGISTRY = /* @__PURE__ */ Object.create(null);
        var OPERATION_DESCRIPTORS = [];
        function registerOperationDescriptor(op, levelText, invShort, invCode, rootShort, rootCode, options) {
          options = options || {};
          var high = !!options.baseIndependent;
          var descriptor = {
            op,
            levelText,
            forwardKind: "named",
            logNames: ["inv_" + op, invShort, invCode].concat(options.extraLogNames || []).filter(function(name) {
              return !!name;
            }),
            rootNames: [op + "_root", rootShort, rootCode, "root_" + op],
            logDomain: { unknown: "b", lower: 1, upper: null, lowerOpen: false, upperOpen: true, direction: 1, certificate: "ordinal-recursion" },
            rootDomain: { unknown: "n", lower: high ? 2 : 1, upper: null, lowerOpen: false, upperOpen: true, direction: 1, certificate: high ? "base-independent-marker" : "ordinal-recursion" },
            initialBracket: { log: [1, 2], root: high ? [2, 4] : [1, 2] },
            monotonicityEvidence: high ? "representation-level ordinal marker monotonicity" : "successor/limit recursion on the principal domain",
            structuralDecoder: null,
            markerPolicy: options.markerPolicy || (high ? "base-independent-marker" : "ordinal-structure"),
            legacyAnchorPolicy: high ? "legacy-anchor" : "verified"
          };
          OPERATION_REGISTRY[op] = descriptor;
          OPERATION_DESCRIPTORS.push(descriptor);
          return descriptor;
        }
        __name(registerOperationDescriptor, "registerOperationDescriptor");
        registerOperationDescriptor("aperiote", "\u03C9", "i_aper", "i10", "r_aper", "r10");
        registerOperationDescriptor("expande", "\u03C9+1", "i_expa", "i11", "r_expa", "r11");
        registerOperationDescriptor("multiexpande", "\u03C9+2", "i_muea", "i12", "r_muea", "r12");
        registerOperationDescriptor("powerexpande", "\u03C9+3", "i_poea", "i13", "r_poea", "r13");
        registerOperationDescriptor("aperioexpande", "\u03C9*2", "i_apea", "i20", "r_apea", "r20");
        registerOperationDescriptor("explode", "\u03C9*2+1", "i_expl", "i21", "r_expl", "r21");
        registerOperationDescriptor("multiexplode", "\u03C9*2+2", "i_muel", "i22", "r_muel", "r22");
        registerOperationDescriptor("aperioexplode", "\u03C9*3", "i_apel", "i30", "r_apel", "r30");
        registerOperationDescriptor("detonate", "\u03C9*3+1", "i_deto", "i31", "r_deto", "r31");
        registerOperationDescriptor("aperiodetonate", "\u03C9*4", "i_apdt", "i40", "r_apdt", "r40");
        registerOperationDescriptor("aperionate", "\u03C9^2", "i_apeo", "i100", "r_apeo", "r100");
        registerOperationDescriptor("megote", "\u03C9^2+1", "i_mego", "i101", "r_mego", "r101");
        registerOperationDescriptor("multimegote", "\u03C9^2+2", "i_mume", "i102", "r_mume", "r102");
        registerOperationDescriptor("aperimegote", "\u03C9^2+\u03C9", "i_apmg", "i110", "r_apmg", "r110");
        registerOperationDescriptor("megoexpande", "\u03C9^2+\u03C9+1", "i_mgea", "i111", "r_mgea", "r111");
        registerOperationDescriptor("aperimegoexpande", "\u03C9^2+\u03C9*2", "i_apme", "i120", "r_apme", "r120");
        registerOperationDescriptor("megoaperionate", "\u03C9^2*2", "i_mgao", "i200", "r_mgao", "r200");
        registerOperationDescriptor("gigote", "\u03C9^2*2+1", "i_gigo", "i201", "r_gigo", "r201");
        registerOperationDescriptor("aperigigote", "\u03C9^2*2+\u03C9", "i_apgg", "i210", "r_apgg", "r210");
        registerOperationDescriptor("gigoaperionate", "\u03C9^2*3", "i_ggap", "i300", "r_ggap", "r300");
        registerOperationDescriptor("aperiatote", "\u03C9^3", "i_apat", "i1000", "r_apat", "r1000");
        registerOperationDescriptor("powiainate", "\u03C9^3+1", "i_pwan", "i1001", "r_pwan", "r1001");
        registerOperationDescriptor("expandainate", "\u03C9^3+\u03C9", "i_epan", "i1010", "r_epan", "r1010");
        registerOperationDescriptor("megodainate", "\u03C9^3+\u03C9^2", "i_mgan", "i1100", "r_mgan", "r1100");
        registerOperationDescriptor("powiairate", "\u03C9^3*2", "i_pwar", "i2000", "r_pwar", "r2000");
        registerOperationDescriptor("aperioguate", "\u03C9^4", "i_apgu", "i10000", "r_apgu", "r10000");
        registerOperationDescriptor("iterate", "\u03C9^\u03C9", null, "iww", "r_iter", "rww", { extraLogNames: ["inv_iter"] });
        registerOperationDescriptor("itermult", "\u03C9^\u03C9+1", "i_itmu", "iw01", "r_itmu", "rw01", { baseIndependent: true, markerPolicy: "ceil-height" });
        registerOperationDescriptor("iteraperiate", "\u03C9^\u03C9+\u03C9", "i_itap", "iw0w", "r_itap", "rw0w", { baseIndependent: false });
        registerOperationDescriptor("cuboiter", "\u03C9^\u03C9*2", "i_cube", "iwx2", "r_cube", "rwx2", { baseIndependent: true });
        registerOperationDescriptor("expoiter", "\u03C9^(\u03C9+1)", "i_expo", "iwa1", "r_expo", "rwa1", { baseIndependent: true });
        registerOperationDescriptor("trioterate", "\u03C9^(\u03C9*2)", "i_tria", "iwm2", "r_tria", "rwm2", { baseIndependent: true });
        registerOperationDescriptor("trixxate", "\u03C9^(\u03C9^2)", "i_trix", "iwp2", "r_trix", "rwp2", { baseIndependent: true });
        registerOperationDescriptor("aperixxate", "\u03C9^(\u03C9^\u03C9)", "i_apix", "iwpw", "r_apix", "rwpw", { baseIndependent: true });
        registerOperationDescriptor("epsilonate", "\u03B5\u2080", "i_epsl", "iepsl", "r_epsl", "repsl", { baseIndependent: true, markerPolicy: "epsilon-fraction" });
        function getOperationDescriptor(levelOrOp) {
          if (typeof levelOrOp === "string") return OPERATION_REGISTRY[levelOrOp] || null;
          return levelOrOp && levelOrOp.op ? levelOrOp : null;
        }
        __name(getOperationDescriptor, "getOperationDescriptor");
        function createArrowDescriptor(level, levelText) {
          return {
            op: "arrow",
            levelText,
            level,
            forwardKind: "arrow",
            logDomain: { unknown: "b", lower: 0, upper: null, lowerOpen: false, upperOpen: true, direction: 1, certificate: "successor-recursion" },
            rootDomain: { unknown: "n", lower: 1, upper: null, lowerOpen: false, upperOpen: true, direction: 1, certificate: "successor-recursion" },
            initialBracket: { log: [0, 1], root: [1, 2] },
            monotonicityEvidence: "finite/fractional successor recursion on the certified principal domain",
            structuralDecoder: null,
            markerPolicy: "not-applicable",
            legacyAnchorPolicy: "verified"
          };
        }
        __name(createArrowDescriptor, "createArrowDescriptor");
        function makeForwardEvaluator(descriptor, direction, fixed, ctx) {
          return function(x) {
            ctx.forwardEvaluations++;
            try {
              var n = new MetaNum(direction === "log" ? fixed : x);
              var b = new MetaNum(direction === "log" ? x : fixed);
              if (descriptor.forwardKind === "named" && isSmall(b) && isNumeric(b)) b = rawMetaNum(b.toNumber());
              if (descriptor.forwardKind === "arrow") return n.arrow(descriptor.level)(b);
              return n[descriptor.op](b);
            } catch (e) {
              return MetaNum.NaN.clone();
            }
          };
        }
        __name(makeForwardEvaluator, "makeForwardEvaluator");
        function evaluateAndCompare(ctx, evaluator, x, target, direction) {
          var value = evaluator(x);
          var comparison = value.isNaN() ? NaN : value.cmp(target);
          var valid = !(value instanceof MetaNum) || !value.isNaN();
          if (typeof comparison !== "number" || isNaN(comparison)) valid = false;
          comparison = valid ? comparison > 0 ? 1 : comparison < 0 ? -1 : 0 : NaN;
          return {
            x,
            value,
            cmp: comparison,
            side: valid ? direction * comparison : NaN,
            valid,
            residual: valid ? measureInverseResidual(value, target, ctx.bracket) : null
          };
        }
        __name(evaluateAndCompare, "evaluateAndCompare");
        function inverseBranchContains(branch, x) {
          if (!branch) return true;
          if (!(x instanceof MetaNum)) x = new MetaNum(x);
          if (branch.lower !== null && branch.lower !== void 0) {
            var lower = x.cmp(branch.lower);
            if (branch.lowerOpen ? lower <= 0 : lower < 0) return false;
          }
          if (branch.upper !== null && branch.upper !== void 0) {
            var upper = x.cmp(branch.upper);
            if (branch.upperOpen ? upper >= 0 : upper > 0) return false;
          }
          return true;
        }
        __name(inverseBranchContains, "inverseBranchContains");
        function verifyInverseCandidate(ctx, evaluator, candidate, target, details) {
          details = details || {};
          if (!(candidate instanceof MetaNum)) candidate = new MetaNum(candidate);
          if (candidate.isNaN() || !candidate.isFinite()) return null;
          if (!inverseBranchContains(details.branch === void 0 ? ctx.branch : details.branch, candidate)) return null;
          var evaluated = evaluateAndCompare(ctx, evaluator, candidate, target, ctx.branch && ctx.branch.direction === -1 ? -1 : 1);
          if (!evaluated.valid) return null;
          var status = details.status || (details.exact ? "exact" : "approximate");
          var residual = evaluated.residual;
          var sufficientlyClose = residual && residual.kind === "number-absolute-relative" && residual.relative !== null && residual.relative <= ctx.options.tol;
          if (evaluated.cmp !== 0 && !(status === "approximate" && sufficientlyClose)) return null;
          if ((status === "exact" || status === "minimal-reproducing" || status === "lower-bound") && evaluated.cmp !== 0) return null;
          var representationLevel = !!details.representationLevel || !!residual.representationLevel;
          var evidence = details.evidence || (representationLevel ? "representation-level" : status === "exact" || status === "minimal-reproducing" ? "definition-guaranteed" : "numerical-experiment");
          return finalizeInverseResult(ctx, {
            status,
            value: candidate,
            method: details.method || "analytic",
            residual,
            termination: details.termination || (status === "approximate" ? "verified-approximation" : "verified-candidate"),
            message: details.message || "candidate verified by the public forward operation",
            evidence,
            multipleSolutions: details.multipleSolutions,
            representationLevel,
            legacyAnchor: details.legacyAnchor,
            minimalityAttained: details.minimalityAttained,
            encoding: details.encoding,
            loss: details.loss,
            provenance: details.provenance
          });
        }
        __name(verifyInverseCandidate, "verifyInverseCandidate");
        function tryVerifiedIntegerAnchor(ctx, evaluator, candidate, target) {
          var number = candidate instanceof MetaNum ? safeInverseNumber(candidate) : candidate;
          if (number === null || !isFinite(number)) return null;
          var nearest = Math.round(number);
          var radius = Math.max(ctx.options.tol * Math.max(1, Math.abs(number)), Number.EPSILON * Math.max(1, Math.abs(number)) * 4);
          if (Math.abs(number - nearest) > radius || !inverseBranchContains(ctx.branch, new MetaNum(nearest))) return null;
          var evaluated = evaluateAndCompare(ctx, evaluator, new MetaNum(nearest), target, 1);
          if (!evaluated.valid || evaluated.cmp !== 0) return null;
          var representation = !!evaluated.residual.representationLevel;
          var legacy = representation;
          return finalizeInverseResult(ctx, {
            status: legacy ? "approximate" : "exact",
            value: new MetaNum(nearest),
            method: "real-bracket",
            residual: evaluated.residual,
            termination: "verified-integer-anchor",
            message: legacy ? "verified legacy integer representative" : "verified exact integer anchor",
            evidence: legacy ? "representation-level" : "definition-guaranteed",
            multipleSolutions: representation,
            representationLevel: representation,
            legacyAnchor: legacy
          });
        }
        __name(tryVerifiedIntegerAnchor, "tryVerifiedIntegerAnchor");
        function analyzeInverseDomain(ctx, descriptor, direction, target, fixed, levelNumber) {
          var branch = direction === "log" ? descriptor.logDomain : descriptor.rootDomain;
          branch = {
            unknown: branch.unknown,
            lower: branch.lower,
            upper: branch.upper,
            lowerOpen: branch.lowerOpen,
            upperOpen: branch.upperOpen,
            direction: branch.direction,
            certificate: branch.certificate,
            initial: descriptor.initialBracket[direction].slice()
          };
          ctx.branch = branch;
          if (descriptor.forwardKind === "arrow" && (levelNumber === 0 || levelNumber === 1)) {
            branch.lower = null;
            branch.initial = null;
            return { branch };
          }
          if (direction === "log") {
            if (fixed.lt(MetaNum.ONE)) {
              return { failure: inverseFailure(ctx, "unsupported-domain", "unsupported-base", "the principal high-level logarithm requires n > 1 or the degenerate n = 1 case") };
            }
          } else if (fixed.lt(MetaNum.ZERO)) {
            return { failure: inverseFailure(ctx, "unsupported-domain", "negative-height", "negative heights are outside the certified principal root branch") };
          }
          return { branch };
        }
        __name(analyzeInverseDomain, "analyzeInverseDomain");
        function tryDegenerateInverse(ctx, descriptor, direction, target, fixed, levelNumber, evaluator) {
          function verified(candidate, status, flags) {
            flags = flags || {};
            flags.status = status;
            flags.method = "degenerate";
            flags.exact = status === "exact";
            flags.minimalityAttained = status === "minimal-reproducing" ? true : flags.minimalityAttained;
            var result = verifyInverseCandidate(ctx, evaluator, candidate, target, flags);
            return result || inverseFailure(ctx, "unrecoverable", "degenerate-verification-failed", "the degenerate candidate did not reproduce the target");
          }
          __name(verified, "verified");
          var isNamed = descriptor.forwardKind === "named";
          var highLevel = isNamed || levelNumber > 1;
          if (!isNamed && levelNumber === 0) {
            if (direction === "log" && fixed.eq(MetaNum.ZERO) || direction === "root" && fixed.eq(MetaNum.ZERO)) {
              if (target.neq(MetaNum.ZERO)) return inverseFailure(ctx, "no-solution", "outside-image", "zero coefficient has a constant zero image");
              return inverseFailure(ctx, "unrecoverable", "unbounded-below", "all real unknowns reproduce zero; no finite minimum exists", { multipleSolutions: true });
            }
            return null;
          }
          if (!isNamed && levelNumber === 1) {
            if (direction === "log" && fixed.eq(MetaNum.ONE)) {
              if (target.neq(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "outside-image", "1^b is constantly 1");
              return inverseFailure(ctx, "unrecoverable", "unbounded-below", "all real heights reproduce 1; no finite minimum exists", { multipleSolutions: true });
            }
            if (direction === "root" && fixed.eq(MetaNum.ZERO)) {
              if (target.neq(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "outside-image", "a zero exponent has image 1 on the positive-base branch");
              return finalizeInverseResult(ctx, {
                status: "lower-bound",
                value: MetaNum.ZERO,
                method: "degenerate",
                termination: "open-infimum",
                message: "0 is the unattained infimum of positive bases",
                evidence: "definition-guaranteed",
                multipleSolutions: true,
                minimalityAttained: false
              });
            }
            return null;
          }
          if (!highLevel) return null;
          if (direction === "log") {
            if (fixed.eq(MetaNum.ONE)) {
              if (target.neq(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "constant-base", "base 1 has the constant image 1");
              return verified(isNamed ? MetaNum.ONE : MetaNum.ZERO, "minimal-reproducing", { multipleSolutions: true });
            }
            if (isNamed && descriptor.op === "aperiote" && target.eq(MetaNum.ZERO)) {
              return verified(MetaNum.ZERO, "exact", { branch: null });
            }
            var lowerImage = isNamed ? fixed : MetaNum.ONE;
            if (target.lt(lowerImage)) return inverseFailure(ctx, "no-solution", "below-branch-image", "target lies below the principal branch image");
            if (target.eq(MetaNum.ONE) && !isNamed) return verified(MetaNum.ZERO, "exact");
            if (target.eq(fixed)) return verified(MetaNum.ONE, "exact");
            if (fixed.eq(MetaNum.TWO) && target.eq(4)) return verified(MetaNum.TWO, "exact");
          } else {
            if (fixed.eq(MetaNum.ZERO)) {
              if (isNamed) return inverseFailure(ctx, "unsupported-domain", "zero-height", "zero height is outside the named principal root branch");
              if (target.neq(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "outside-image", "zero height has the constant image 1");
              return verified(MetaNum.ONE, "minimal-reproducing", { multipleSolutions: true });
            }
            if (fixed.eq(MetaNum.ONE)) {
              if (target.lt(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "below-branch-image", "height 1 maps the principal base branch to n >= 1");
              if (target.eq(MetaNum.ONE)) return verified(MetaNum.ONE, "minimal-reproducing", { multipleSolutions: true, branch: null });
              return verified(target, "exact", { branch: null });
            }
            if (target.lt(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "below-branch-image", "principal high-level roots are at least 1");
            if (target.eq(MetaNum.ONE)) return verified(MetaNum.ONE, "minimal-reproducing", { multipleSolutions: true, branch: null });
            if (fixed.eq(MetaNum.TWO) && target.eq(4)) return verified(MetaNum.TWO, "exact");
          }
          return null;
        }
        __name(tryDegenerateInverse, "tryDegenerateInverse");
        function tryAnalyticInverse(ctx, direction, target, fixed, levelNumber, evaluator) {
          if (levelNumber !== 0 && levelNumber !== 1) return null;
          var candidate;
          if (levelNumber === 0) {
            candidate = target.div(fixed);
            var multiplied = verifyInverseCandidate(ctx, evaluator, candidate, target, {
              branch: null,
              exact: true,
              method: "analytic",
              evidence: "definition-guaranteed"
            });
            return multiplied || inverseFailure(ctx, "unrepresentable", "analytic-verification-failed", "the multiplicative inverse candidate is not faithfully representable");
          }
          if (direction === "log") {
            if (fixed.lte(MetaNum.ZERO) || fixed.eq(MetaNum.ONE)) {
              return inverseFailure(ctx, "unsupported-domain", "invalid-log-base", "the analytic exponential logarithm requires n > 0 and n != 1");
            }
            if (target.lte(MetaNum.ZERO)) return inverseFailure(ctx, "no-solution", "outside-image", "a real exponential image is positive");
            candidate = target.logBase(fixed);
            var logarithm = verifyInverseCandidate(ctx, evaluator, candidate, target, {
              branch: null,
              exact: candidate.isint(),
              method: "analytic"
            });
            return logarithm || inverseFailure(ctx, "unrecoverable", "analytic-verification-failed", "the logarithm candidate failed forward verification");
          }
          var exponent = safeInverseNumber(fixed);
          var integerExponent = exponent !== null && Number.isInteger(exponent);
          if (target.lt(MetaNum.ZERO) && (!integerExponent || Math.abs(exponent) % 2 !== 1)) {
            return inverseFailure(ctx, "no-solution", "outside-real-image", "a negative target requires an odd integer exponent");
          }
          if (target.eq(MetaNum.ZERO)) {
            if (integerExponent && exponent > 0) {
              return verifyInverseCandidate(ctx, evaluator, MetaNum.ZERO, target, { branch: null, exact: true, method: "analytic" });
            }
            if (integerExponent && exponent < 0) {
              return inverseFailure(ctx, "no-solution", "zero-negative-exponent", "zero has no real negative-integer power");
            }
            if (fixed.gt(MetaNum.ZERO)) {
              return finalizeInverseResult(ctx, {
                status: "lower-bound",
                value: MetaNum.ZERO,
                method: "analytic",
                termination: "open-infimum",
                message: "0 is the unattained positive-base infimum",
                evidence: "definition-guaranteed",
                minimalityAttained: false
              });
            }
            return inverseFailure(ctx, "no-solution", "outside-image", "zero is not in the image for this exponent");
          }
          if (target.gt(MetaNum.ZERO)) candidate = target.pow(fixed.rec());
          else candidate = target.abs().pow(fixed.rec()).neg();
          if (candidate.eq(MetaNum.ZERO)) {
            return inverseFailure(ctx, "unrepresentable", "underflow", "a nonzero analytic root underflowed to zero");
          }
          var root = verifyInverseCandidate(ctx, evaluator, candidate, target, {
            branch: null,
            exact: candidate.isint(),
            method: "analytic",
            multipleSolutions: integerExponent && exponent % 2 === 0 && target.gt(MetaNum.ZERO)
          });
          return root || inverseFailure(ctx, "unrecoverable", "analytic-verification-failed", "the power-root candidate failed forward verification");
        }
        __name(tryAnalyticInverse, "tryAnalyticInverse");
        function tryStructuralInverse(ctx, descriptor, target, fixed, evaluator) {
          if (ctx.direction !== "log" || descriptor.forwardKind !== "named") return null;
          if (descriptor.markerPolicy === "epsilon-fraction" && target.layer >= 1) {
            var matched = false;
            var fsOffset = 1;
            for (var ei = 1; ei < target.array.length; ei++) {
              var er = target.array[ei];
              if (er.length === 3 && er[0] === 1 && er[2] === 1 && (er[1] || 0) >= 2) matched = true;
              if (er.length === target.layer + 4 && er[0] === 1 && er[er.length - 1] === 1 && er.slice(1, -1).every(function(d) {
                return d === 0;
              })) {
                matched = true;
                fsOffset = 2;
              }
              if (er.length === 2 && er[0] === 1 && er[1] === target.layer + 1) matched = true;
            }
            var top = target.array[0];
            if (target.array.length === 1 && top.length === target.layer + 2 && top[top.length - 1] === 1 && top.slice(1, -1).every(function(d) {
              return d === 0;
            })) matched = true;
            if (matched) {
              var fraction = 0;
              if ((target.array[0].length === 1 || target.array.length === 1) && isFinite(target.array[0][0])) {
                var stored = target.array[0][0];
                if (stored > 0 && stored < 1) fraction = stored;
                else {
                  var storedFraction = stored - 10;
                  if (storedFraction >= 0 && storedFraction < 1) fraction = storedFraction;
                }
              }
              var capped = target.layer + fsOffset >= MAX_SAFE_INTEGER;
              var epsilonCandidate = new MetaNum(target.layer + fsOffset + fraction);
              var epsilonResult = verifyInverseCandidate(ctx, evaluator, epsilonCandidate, target, {
                status: capped ? "lower-bound" : fraction > 0 ? "approximate" : "exact",
                method: "structural",
                encoding: "epsilon-layer",
                loss: capped ? "capped" : "fraction-preserved",
                representationLevel: capped || fraction > 0,
                legacyAnchor: capped,
                minimalityAttained: capped ? false : null,
                evidence: capped || fraction > 0 ? "representation-level" : "definition-guaranteed"
              });
              if (epsilonResult) return epsilonResult;
            }
          }
          if (typeof descriptor.structuralDecoder !== "function") return null;
          var candidate;
          try {
            candidate = descriptor.structuralDecoder.call(target.clone(), fixed.clone());
          } catch (e) {
            return null;
          }
          if (!(candidate instanceof MetaNum) || candidate.isNaN() || !candidate.isFinite()) return null;
          var high = descriptor.rootDomain.lower === 2;
          var legacy = high || candidate.eq(fixed);
          if (candidate._hugeFs) {
            return finalizeInverseResult(ctx, {
              status: "approximate",
              value: candidate,
              method: "structural",
              termination: "verified-approximation",
              message: "hugeFs marker row [1|\u03C9\xB7k]: nearest-y estimate, substitution not applicable",
              evidence: "representation-level",
              representationLevel: true,
              legacyAnchor: true,
              multipleSolutions: true,
              provenance: "hugeFs-marker"
            });
          }
          return verifyInverseCandidate(ctx, evaluator, candidate, target, {
            status: legacy ? "approximate" : "exact",
            method: "structural",
            encoding: high ? descriptor.markerPolicy : "complete",
            loss: high ? descriptor.markerPolicy : "none",
            representationLevel: legacy,
            legacyAnchor: legacy,
            evidence: legacy ? "representation-level" : "definition-guaranteed",
            multipleSolutions: legacy,
            provenance: "legacy-structural-decoder"
          });
        }
        __name(tryStructuralInverse, "tryStructuralInverse");
        function buildInitialBracket(ctx, evaluator, target, branch) {
          var lo = branch.initial[0], hi = branch.initial[1];
          var loEval = evaluateAndCompare(ctx, evaluator, lo, target, branch.direction);
          var hiEval = evaluateAndCompare(ctx, evaluator, hi, target, branch.direction);
          return { lo, hi, loEval, hiEval, coordinate: "number" };
        }
        __name(buildInitialBracket, "buildInitialBracket");
        function expandBracket(ctx, evaluator, target, branch, bracket) {
          var lo = bracket.lo, hi = bracket.hi;
          var loEval = bracket.loEval, hiEval = bracket.hiEval;
          if (!loEval.valid || !hiEval.valid) return { failure: "bracketing-failed", termination: "invalid-forward-point", bracket };
          if (loEval.cmp === 0) return { endpoint: loEval, bracket };
          if (hiEval.cmp === 0) return { endpoint: hiEval, bracket };
          for (var expansion = 0; expansion < ctx.options.maxBracketExpansions; expansion++) {
            bracket.lo = lo;
            bracket.hi = hi;
            bracket.loEval = loEval;
            bracket.hiEval = hiEval;
            bracket.loCmp = loEval.cmp;
            bracket.hiCmp = hiEval.cmp;
            if (loEval.side < 0 && hiEval.side > 0) return { bracket };
            if (loEval.side > 0 && hiEval.side > 0) {
              return { failure: "no-solution", termination: "below-branch-image", bracket };
            }
            if (!(loEval.side < 0 && hiEval.side < 0)) {
              return { failure: "bracketing-failed", termination: "non-monotone", bracket };
            }
            lo = hi;
            loEval = hiEval;
            var oldHi = hi, newHi;
            if (bracket.coordinate === "number") {
              if (oldHi > Number.MAX_VALUE / 2) {
                bracket.coordinate = "metanum";
                lo = new MetaNum(lo);
                hi = new MetaNum(oldHi);
                newHi = hi.mul(2);
              } else {
                newHi = oldHi === 0 ? 1 : oldHi * 2;
                if (!isFinite(newHi) || newHi <= oldHi) {
                  return { failure: "bracketing-failed", termination: "expansion-stagnated", bracket };
                }
                hi = newHi;
              }
            } else newHi = hi.mul(2);
            if (bracket.coordinate === "metanum") {
              if (!(newHi instanceof MetaNum) || newHi.isNaN() || !newHi.isFinite() || !newHi.gt(hi)) {
                return { failure: "unrepresentable", termination: "representation-ceiling", bracket };
              }
              hi = newHi;
            }
            ctx.expansions++;
            hiEval = evaluateAndCompare(ctx, evaluator, hi, target, branch.direction);
            if (!hiEval.valid) return { failure: "bracketing-failed", termination: "invalid-forward-point", bracket };
            if (hiEval.cmp === 0) {
              bracket.lo = lo;
              bracket.hi = hi;
              bracket.loEval = loEval;
              bracket.hiEval = hiEval;
              bracket.loCmp = loEval.cmp;
              bracket.hiCmp = hiEval.cmp;
              return { endpoint: hiEval, bracket };
            }
            if (loEval.side < 0 && hiEval.side > 0) {
              bracket.lo = lo;
              bracket.hi = hi;
              bracket.loEval = loEval;
              bracket.hiEval = hiEval;
              bracket.loCmp = loEval.cmp;
              bracket.hiCmp = hiEval.cmp;
              return { bracket };
            }
          }
          bracket.lo = lo;
          bracket.hi = hi;
          bracket.loEval = loEval;
          bracket.hiEval = hiEval;
          bracket.loCmp = loEval.cmp;
          bracket.hiCmp = hiEval.cmp;
          return { failure: "bracketing-failed", termination: "expansion-budget-exhausted", bracket };
        }
        __name(expandBracket, "expandBracket");
        function inverseMidpoint(lo, hi, coordinate) {
          if (coordinate === "metanum") return lo.add(hi).div(2);
          if (lo >= 0 && hi >= 0 || lo <= 0 && hi <= 0) return lo + (hi - lo) / 2;
          return lo / 2 + hi / 2;
        }
        __name(inverseMidpoint, "inverseMidpoint");
        function shortestReproducing(ctx, evaluator, candidate, target) {
          for (var digits = 1; digits <= 12; digits++) {
            var rounded = Number(candidate.toPrecision(digits));
            if (rounded === candidate) return candidate;
            if (Math.abs(rounded - candidate) > 1e-7 * Math.abs(candidate)) continue;
            if (!inverseBranchContains(ctx.branch, new MetaNum(rounded))) continue;
            var evaluated = evaluateAndCompare(ctx, evaluator, new MetaNum(rounded), target, 1);
            if (evaluated.valid && evaluated.cmp === 0) return rounded;
          }
          return candidate;
        }
        __name(shortestReproducing, "shortestReproducing");
        function nearlySame(a, b) {
          for (var i = 0; i < 8; i++) {
            var x = a.toNumber(), y = b.toNumber();
            if (isFinite(x) && isFinite(y)) return Math.abs(x - y) <= 1e-9 * Math.max(Math.abs(x), Math.abs(y), 1);
            a = a.log10();
            b = b.log10();
          }
          return false;
        }
        __name(nearlySame, "nearlySame");
        function solveRealBracket(ctx, evaluator, target, branch) {
          var built = buildInitialBracket(ctx, evaluator, target, branch);
          var expanded = expandBracket(ctx, evaluator, target, branch, built);
          ctx.bracket = expanded.bracket || built;
          if (expanded.failure) {
            return inverseFailure(ctx, expanded.failure, expanded.termination, expanded.termination);
          }
          if (expanded.endpoint) {
            var endpointResult = tryVerifiedIntegerAnchor(ctx, evaluator, expanded.endpoint.x, target);
            if (endpointResult) return endpointResult;
            return verifyInverseCandidate(ctx, evaluator, expanded.endpoint.x, target, {
              status: "approximate",
              method: "real-bracket",
              representationLevel: true,
              termination: "reproducing-endpoint"
            }) || inverseFailure(ctx, "unrecoverable", "endpoint-verification-failed", "the reproducing endpoint was not accepted");
          }
          var bracket = expanded.bracket;
          ctx.bracket = bracket;
          var lo = bracket.lo, hi = bracket.hi, loEval = bracket.loEval, hiEval = bracket.hiEval;
          var previous = null, lastCandidate = null, slowAcceleration = 0, forceBisection = false;
          for (var iteration = 0; iteration < ctx.options.maxIterations; iteration++) {
            ctx.iterations = iteration + 1;
            var midpoint = inverseMidpoint(lo, hi, bracket.coordinate);
            var midpointInside = bracket.coordinate === "number" ? midpoint > lo && midpoint < hi : midpoint.gt(lo) && midpoint.lt(hi);
            if (!midpointInside) {
              var stagnant = loEval.cmp === 0 ? loEval : hiEval.cmp === 0 ? hiEval : null;
              if (stagnant) {
                return finalizeInverseResult(ctx, {
                  status: "approximate",
                  value: new MetaNum(stagnant.x),
                  method: "real-bracket",
                  residual: stagnant.residual,
                  termination: "stagnated",
                  message: "representation resolution reached with a reproducing endpoint",
                  evidence: "representation-level",
                  representationLevel: true
                });
              }
              if (bracket.coordinate === "number" && nearlySame(loEval.value, target) && nearlySame(hiEval.value, target)) {
                return finalizeInverseResult(ctx, {
                  status: "approximate",
                  value: new MetaNum(lo),
                  method: "real-bracket",
                  residual: loEval.residual,
                  termination: "converged",
                  message: "neighbouring doubles bracket the target",
                  evidence: "numerical-experiment"
                });
              }
              return inverseFailure(ctx, "stagnated", "midpoint-not-interior", "the bracket midpoint reached representation resolution");
            }
            var candidate = midpoint, usedAcceleration = false, fallback = forceBisection;
            if (ctx.options.acceleration === "auto" && !forceBisection && bracket.coordinate === "number") {
              var lv = safeInverseNumber(loEval.value), hv = safeInverseNumber(hiEval.value), tv = safeInverseNumber(target);
              if (lv !== null && hv !== null && tv !== null && hv !== lv) {
                var secant = lo + (tv - lv) * (hi - lo) / (hv - lv);
                if (isFinite(secant) && secant > lo && secant < hi && secant !== lastCandidate) {
                  candidate = secant;
                  usedAcceleration = true;
                } else fallback = true;
              } else fallback = true;
            } else if (ctx.options.acceleration === "auto" && !forceBisection) fallback = true;
            if (fallback) ctx.fallbackCount++;
            forceBisection = false;
            var evaluated = evaluateAndCompare(ctx, evaluator, candidate, target, branch.direction);
            if (!evaluated.valid) return inverseFailure(ctx, "bracketing-failed", "invalid-forward-point", "forward evaluation produced NaN or an incomparable value");
            if (usedAcceleration) {
              var ar = safeInverseNumber(evaluated.value), lr = safeInverseNumber(loEval.value), hr = safeInverseNumber(hiEval.value), tr = safeInverseNumber(target);
              if (ar !== null && lr !== null && hr !== null && tr !== null && Math.abs(ar - tr) > Math.max(Math.abs(lr - tr), Math.abs(hr - tr))) {
                candidate = midpoint;
                usedAcceleration = false;
                ctx.fallbackCount++;
                evaluated = evaluateAndCompare(ctx, evaluator, candidate, target, branch.direction);
                if (!evaluated.valid) return inverseFailure(ctx, "bracketing-failed", "invalid-forward-point", "fallback forward evaluation failed");
              }
            }
            var anchor = tryVerifiedIntegerAnchor(ctx, evaluator, candidate, target);
            if (anchor) return anchor;
            var oldWidth = bracket.coordinate === "number" ? hi - lo : null;
            if (evaluated.side < 0) {
              lo = candidate;
              loEval = evaluated;
            } else {
              hi = candidate;
              hiEval = evaluated;
            }
            bracket.lo = lo;
            bracket.hi = hi;
            bracket.loEval = loEval;
            bracket.hiEval = hiEval;
            bracket.loCmp = loEval.cmp;
            bracket.hiCmp = hiEval.cmp;
            if (usedAcceleration && oldWidth !== null) {
              var newWidth = hi - lo;
              if (newWidth > oldWidth / 2) slowAcceleration++;
              else slowAcceleration = 0;
              if (slowAcceleration >= 2) {
                forceBisection = true;
                slowAcceleration = 0;
              }
            } else slowAcceleration = 0;
            var stepOk = false;
            if (bracket.coordinate === "number") {
              var width = hi - lo;
              var step = previous === null ? Infinity : Math.abs(candidate - previous);
              stepOk = step <= ctx.options.tol * Math.max(1, Math.abs(candidate)) || width <= 2 * ctx.options.tol * Math.max(1, Math.abs(candidate));
            } else {
              var metaWidth = hi.sub(lo);
              var toleranceWidth = candidate.abs().max(MetaNum.ONE).mul(2 * ctx.options.tol);
              stepOk = metaWidth.lte(toleranceWidth);
            }
            var residualOk = evaluated.cmp === 0 || evaluated.residual && evaluated.residual.kind === "number-absolute-relative" && evaluated.residual.relative !== null && evaluated.residual.relative <= ctx.options.tol;
            if (stepOk && residualOk) {
              if (evaluated.cmp === 0 && bracket.coordinate === "number") {
                candidate = shortestReproducing(ctx, evaluator, candidate, target);
              }
              return finalizeInverseResult(ctx, {
                status: "approximate",
                value: new MetaNum(candidate),
                method: "real-bracket",
                residual: evaluated.residual,
                termination: "converged",
                message: "solution-space and forward-residual criteria satisfied",
                evidence: evaluated.residual.representationLevel ? "representation-level" : "numerical-experiment",
                representationLevel: !!evaluated.residual.representationLevel
              });
            }
            previous = candidate;
            lastCandidate = candidate;
          }
          ctx.iterations = ctx.options.maxIterations;
          return inverseFailure(ctx, "non-converged", "iteration-budget-exhausted", "the real solver exhausted maxIterations without convergence evidence");
        }
        __name(solveRealBracket, "solveRealBracket");
        var INVERSE_ZERO_LITERAL = /^[+-]?(?:0+(?:\.0*)?|\.0+)(?:[eE][+-]?\d+)?$/;
        function inverseStringInputInvalid(input, constructed) {
          if (typeof input !== "string" || !(constructed instanceof MetaNum)) return false;
          var text = input.trim();
          if (constructed.isNaN()) return text !== "NaN";
          if (text === "") return true;
          return constructed.eq(MetaNum.ZERO) && !INVERSE_ZERO_LITERAL.test(text);
        }
        __name(inverseStringInputInvalid, "inverseStringInputInvalid");
        function dispatchInverse(target, fixed, level, descriptor, direction, optionsInput) {
          var diagnostics = !!(optionsInput && optionsInput.diagnostics === true);
          var normalized = normalizeInverseOptions(optionsInput);
          var c, f, lev = null;
          try {
            c = new MetaNum(target);
          } catch (e) {
            c = MetaNum.NaN.clone();
          }
          try {
            f = new MetaNum(fixed);
          } catch (e) {
            f = MetaNum.NaN.clone();
          }
          var levelNumber = null;
          if (!descriptor) {
            try {
              lev = new MetaNum(level);
            } catch (e) {
              lev = MetaNum.NaN.clone();
            }
            levelNumber = safeInverseNumber(lev);
            descriptor = createArrowDescriptor(lev, lev.toString());
          } else descriptor = getOperationDescriptor(descriptor);
          var levelText = descriptor ? descriptor.levelText : lev === null ? "unknown" : lev.toString();
          var ctx = createInverseContext(direction, descriptor, levelText, normalized);
          if (normalized.error) return exposeInverseResult(inverseFailure(ctx, "invalid-input", "invalid-options", normalized.error), diagnostics);
          if (!descriptor) return exposeInverseResult(inverseFailure(ctx, "invalid-level", "unknown-operation", "unknown operation descriptor"), diagnostics);
          if (c.isNaN() || f.isNaN() || lev && lev.isNaN()) {
            return exposeInverseResult(inverseFailure(ctx, "invalid-input", "nan-input", "inverse inputs must not be NaN"), diagnostics);
          }
          if (inverseStringInputInvalid(target, c) || inverseStringInputInvalid(fixed, f) || lev && inverseStringInputInvalid(level, lev)) {
            return exposeInverseResult(inverseFailure(ctx, "invalid-input", "unparseable-input", "a string input is not a parsable number"), diagnostics);
          }
          if (!c.isFinite() || !f.isFinite() || lev && !lev.isFinite()) {
            return exposeInverseResult(inverseFailure(ctx, "non-finite-input", "infinite-input", "inverse inputs must be finite"), diagnostics);
          }
          if (!descriptor || descriptor.forwardKind !== "arrow" && !getOperationDescriptor(descriptor.op)) {
            return exposeInverseResult(inverseFailure(ctx, "invalid-level", "unknown-operation", "unknown operation"), diagnostics);
          }
          if (descriptor.forwardKind === "arrow") {
            if (levelNumber === null || levelNumber < 0 || !Number.isInteger(levelNumber) && levelNumber < 1) {
              return exposeInverseResult(inverseFailure(ctx, "invalid-level", "unsupported-level", "arrow inverse level must be a supported nonnegative finite real"), diagnostics);
            }
            descriptor.level = lev.clone();
            descriptor.levelText = String(levelNumber);
            ctx.levelText = descriptor.levelText;
          }
          var evaluator = makeForwardEvaluator(descriptor, direction, f, ctx);
          var domain = analyzeInverseDomain(ctx, descriptor, direction, c, f, levelNumber);
          if (domain.failure) return exposeInverseResult(domain.failure, diagnostics);
          var degenerate = tryDegenerateInverse(ctx, descriptor, direction, c, f, levelNumber, evaluator);
          if (degenerate) return exposeInverseResult(degenerate, diagnostics);
          var analytic = tryAnalyticInverse(ctx, direction, c, f, levelNumber, evaluator);
          if (analytic) return exposeInverseResult(analytic, diagnostics);
          var structural = tryStructuralInverse(ctx, descriptor, c, f, evaluator);
          if (structural) return exposeInverseResult(structural, diagnostics);
          if (descriptor.forwardKind === "named" && direction === "root" && descriptor.rootDomain.lower === 2) {
            var twoEvaluation = evaluateAndCompare(ctx, evaluator, MetaNum.TWO, c, 1);
            if (twoEvaluation.valid && twoEvaluation.cmp === 0) {
              return exposeInverseResult(finalizeInverseResult(ctx, {
                status: "minimal-reproducing",
                value: MetaNum.TWO,
                method: "degenerate",
                residual: twoEvaluation.residual,
                termination: "minimum-on-n>=2-branch",
                message: "2 is the minimum of the declared n >= 2 reproducing branch",
                evidence: "definition-guaranteed",
                representationLevel: true,
                minimalityAttained: true,
                multipleSolutions: true
              }), diagnostics);
            }
            return exposeInverseResult(inverseFailure(ctx, "unrecoverable", "base-independent-marker", "the target does not carry a recoverable base on the n >= 2 branch"), diagnostics);
          }
          var result = solveRealBracket(ctx, evaluator, c, ctx.branch);
          return exposeInverseResult(result, diagnostics);
        }
        __name(dispatchInverse, "dispatchInverse");
        function inverseStaticTargetRejected(x, direction, options) {
          if (typeof x !== "string") return null;
          var constructed;
          try {
            constructed = new MetaNum(x);
          } catch (e) {
            return null;
          }
          if (!inverseStringInputInvalid(x, constructed)) return null;
          var ctx = createInverseContext(direction, null, "unknown", normalizeInverseOptions(options));
          return exposeInverseResult(
            inverseFailure(ctx, "invalid-input", "unparseable-input", "the target string is not a parsable number"),
            !!(options && options.diagnostics === true)
          );
        }
        __name(inverseStaticTargetRejected, "inverseStaticTargetRejected");
        P.hyper_log = function(a) {
          var d = this.clone();
          return function(b, options) {
            return dispatchInverse(d, a, b, null, "log", options);
          };
        };
        Q.hyper_log = function(d, a, b, options) {
          var rejected = inverseStaticTargetRejected(d, "log", options);
          if (rejected) return rejected;
          return new MetaNum(d).hyper_log(a)(b, options);
        };
        P.hyper_root = function(c) {
          var d = this.clone();
          return function(b, options) {
            return dispatchInverse(d, c, b, null, "root", options);
          };
        };
        Q.hyper_root = function(d, c, b, options) {
          var rejected = inverseStaticTargetRejected(d, "root", options);
          if (rejected) return rejected;
          return new MetaNum(d).hyper_root(c)(b, options);
        };
        Q.chain = function(x, y, arrows) {
          return new MetaNum(x).arrow(arrows)(y);
        };
        function ordinalHyperRoot(c, y, descriptor, options) {
          return dispatchInverse(c, y, null, descriptor, "root", options);
        }
        __name(ordinalHyperRoot, "ordinalHyperRoot");
        function defineHyperRoot(descriptor) {
          descriptor.rootNames.forEach(function(name) {
            P[name] = function(y, options) {
              return ordinalHyperRoot(this, y, descriptor, options);
            };
            Q[name] = function(x, y, options) {
              var rejected = inverseStaticTargetRejected(x, "root", options);
              if (rejected) return rejected;
              return new MetaNum(x)[name](y, options);
            };
          });
        }
        __name(defineHyperRoot, "defineHyperRoot");
        OPERATION_DESCRIPTORS.forEach(defineHyperRoot);
        P.aperiote = P.aper = P.h10 = function(y) {
          var direct = Q._plainOrdinal(this, new MetaNum(y), [0, 1]);
          return direct !== null ? direct : this.arrow(y)(y);
        };
        Q.aperiote = Q.aper = Q.h10 = function(x, y) {
          return new MetaNum(x).aperiote(y);
        };
        P.inv_aperiote = P.i_aper = P.i10 = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] > 0) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
          }
          if (x.layer === 0 && x.array.length === 1) {
            var r0 = x.array[0];
            if (r0.length > 1) {
              return new MetaNum(r0.length);
            }
            return new MetaNum(1);
          }
          return null;
        };
        Q.inv_aperiote = Q.i_aper = Q.i10 = function(x, z) {
          return new MetaNum(x).inv_aperiote(z);
        };
        P.expande = P.expa = P.h11 = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          var base = x.aperiote(x);
          if (y.eq(2)) return base.clone();
          return Q._hyperopFromOrdinal(x, y, [1, 1]);
        };
        Q.expande = Q.expa = Q.h11 = function(x, y) {
          return new MetaNum(x).expande(y);
        };
        P.inv_expande = P.i_expa = P.i11 = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 1 && row[2] === 1 && row[0] === 1) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] > 0) {
                return new MetaNum(row[0] + hyperopWarmup(z, [0, 1]));
              }
            }
          }
          return null;
        };
        Q.inv_expande = Q.i_expa = Q.i11 = function(x, z) {
          return new MetaNum(x).inv_expande(z);
        };
        P.multiexpande = P.muea = P.h12 = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          var base = x.expande(x);
          if (y.eq(2)) return base.clone();
          return Q._hyperopFromOrdinal(x, y, [2, 1]);
        };
        Q.multiexpande = Q.muea = Q.h12 = function(x, y) {
          return new MetaNum(x).multiexpande(y);
        };
        P.inv_multiexpande = P.i_muea = P.i12 = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 2 && row[2] === 1 && row[0] === 1) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 1 && row[2] === 1 && row[0] > 0) {
                return new MetaNum(row[0] + hyperopWarmup(z, [1, 1]));
              }
            }
          }
          return null;
        };
        Q.inv_multiexpande = Q.i_muea = Q.i12 = function(x, z) {
          return new MetaNum(x).inv_multiexpande(z);
        };
        P.powerexpande = P.poea = P.h13 = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          var base = x.multiexpande(x);
          if (y.eq(2)) return base.clone();
          return Q._hyperopFromOrdinal(x, y, [3, 1]);
        };
        Q.powerexpande = Q.poea = Q.h13 = function(x, y) {
          return new MetaNum(x).powerexpande(y);
        };
        P.inv_powerexpande = P.i_poea = P.i13 = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 3 && row[2] === 1 && row[0] === 1) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 2 && row[2] === 1 && row[0] > 0) {
                return new MetaNum(row[0] + hyperopWarmup(z, [2, 1]));
              }
            }
          }
          return null;
        };
        Q.inv_powerexpande = Q.i_poea = Q.i13 = function(x, z) {
          return new MetaNum(x).inv_powerexpande(z);
        };
        var COEFF_BOUND = 100;
        function trimCoeffs(coeffs) {
          while (coeffs.length > 0 && (coeffs[coeffs.length - 1] || 0) === 0) coeffs.pop();
          return coeffs;
        }
        __name(trimCoeffs, "trimCoeffs");
        function coeffsHaveOmegaPart(coeffs) {
          for (var i = 1; i < coeffs.length; i++) if ((coeffs[i] || 0) !== 0) return true;
          return false;
        }
        __name(coeffsHaveOmegaPart, "coeffsHaveOmegaPart");
        function fsCoeffs(coeffs, n) {
          var r = trimCoeffs(coeffs.slice());
          var p = 1;
          while (p < r.length && (r[p] || 0) === 0) p++;
          if (p >= r.length) return r;
          r[p] = r[p] - 1;
          r[p - 1] = (r[p - 1] || 0) + n;
          return trimCoeffs(r);
        }
        __name(fsCoeffs, "fsCoeffs");
        function succCoeffs(coeffs) {
          var r = coeffs.slice();
          r[0] = (r[0] || 0) - 1;
          return trimCoeffs(r);
        }
        __name(succCoeffs, "succCoeffs");
        function cmpCoeffsLevel(a, b) {
          var m = Math.max(a.length, b.length);
          for (var i = m - 1; i >= 0; i--) {
            var av = i < a.length ? a[i] || 0 : 0;
            var bv = i < b.length ? b[i] || 0 : 0;
            if (av !== bv) return av - bv;
          }
          return 0;
        }
        __name(cmpCoeffsLevel, "cmpCoeffsLevel");
        function rowToCoeffs(row) {
          return trimCoeffs(row.slice(1));
        }
        __name(rowToCoeffs, "rowToCoeffs");
        function collapseCoeffs(coeffs) {
          var r = coeffs.slice();
          if (!coeffsHaveOmegaPart(r)) return trimCoeffs(r);
          var changed = true;
          while (changed) {
            changed = false;
            for (var i = 0; i < r.length; i++) {
              if ((r[i] || 0) > COEFF_BOUND) {
                r[i] = 0;
                while (r.length <= i + 1) r.push(0);
                r[i + 1] = (r[i + 1] || 0) + 1;
                changed = true;
              }
            }
          }
          return trimCoeffs(r);
        }
        __name(collapseCoeffs, "collapseCoeffs");
        Q._applyOrdinalRows = function(V, beta, k) {
          var x = V.clone();
          if (!(k >= 1)) return x.normalize();
          if (k > MAX_SAFE_INTEGER) k = MAX_SAFE_INTEGER;
          var bt = trimCoeffs((beta || []).slice());
          if (bt.length === 0 || !coeffsHaveOmegaPart(bt)) {
            var lev = Math.floor(bt.length ? bt[0] : 0);
            return x.arrow(lev)(x).normalize();
          }
          var idx = -1;
          for (var i = x.array.length - 1; i >= 1; i--) {
            var row = x.array[i];
            if (row && row.length >= 2 && (row[0] || 0) > 0) {
              idx = i;
              break;
            }
          }
          if (idx < 0) {
            x.array.push([k].concat(bt));
          } else {
            var c = cmpCoeffsLevel(bt, rowToCoeffs(x.array[idx]));
            if (c > 0) {
              x.array.push([k].concat(bt));
            } else if (c === 0) {
              var cnt = (x.array[idx][0] || 0) + k;
              x.array[idx][0] = cnt > MAX_SAFE_INTEGER ? MAX_SAFE_INTEGER : cnt;
            }
          }
          return x.normalize();
        };
        Q._applyExpansionTruncation = function(x) {
          if (x._counted) return x;
          x = x.normalize();
          var maxOrdinalRows = MetaNum.maxRows - 1;
          if (x.array.length >= 2 && x.array.length - 1 >= maxOrdinalRows) {
            x.array[0] = [10];
            x.array[1][0] = (x.array[1][0] || 0) + 1;
            if (x.array[1][0] > MAX_SAFE_INTEGER) x.array[1][0] = MAX_SAFE_INTEGER;
          }
          return x;
        };
        Q._layerMarker = function(r0, layer, rows) {
          var v = new MetaNum(0);
          v.array = [r0 && r0.length ? r0.slice() : [0]];
          for (var i = 0; i < (rows ? rows.length : 0); i++) {
            if (rows[i] && rows[i].length > 1) v.array.push(rows[i].slice());
          }
          v.layer = layer > 0 ? layer : 0;
          return Q._standardizeLayerValue(v);
        };
        function mergeFiniteRowsIntoR0(arr) {
          var r0 = arr[0];
          var keep = [];
          for (var i = 1; i < arr.length; i++) {
            var row = arr[i];
            if (row && row.length === 2 && row[1] >= 1 && row[1] < MetaNum.maxCols) {
              var k = row[1];
              while (r0.length <= k) r0.push(0);
              r0[k] += row[0] || 0;
              continue;
            }
            keep.push(row);
          }
          arr.length = 1;
          for (var j = 0; j < keep.length; j++) arr.push(keep[j]);
        }
        __name(mergeFiniteRowsIntoR0, "mergeFiniteRowsIntoR0");
        Q._rawLayerMarker = function(r0, layer, rows) {
          var v = new MetaNum(0);
          v.sign = 1;
          v.layer = layer > 0 ? layer : 0;
          v.array = [r0 && r0.length ? r0.slice() : [0]];
          for (var i = 0; i < (rows ? rows.length : 0); i++) {
            if (rows[i] && rows[i].length > 1) v.array.push(rows[i].slice());
          }
          return v;
        };
        Q._standardizeLayerValue = function(v) {
          if (!v || v.layer < 1) return v.normalize();
          var L = v.layer;
          var arr = [v.array[0].slice()];
          for (var i = 1; i < v.array.length; i++) arr.push(v.array[i].slice());
          mergeFiniteRowsIntoR0(arr);
          var deLayered = false;
          while (L >= 2 && arr.length === 1) {
            var poly = arr[0].slice();
            while (poly.length > 0 && poly[poly.length - 1] === 0) poly.pop();
            if (poly.length === 0) break;
            var row = [1].concat(poly);
            if (row.length > MetaNum.maxCols) break;
            arr = [[0], row];
            L--;
            deLayered = true;
            mergeFiniteRowsIntoR0(arr);
          }
          if (deLayered && (arr[0][0] || 0) === 0) arr[0][0] = 10;
          v.array = arr;
          v.layer = L;
          return v.normalize();
        };
        Q._ordinalOperandOp = function(y, layer, row) {
          var v = y.clone();
          if (v.layer < layer) {
            if (v.array.length > 1) v.array = [[10]];
            v.layer = layer;
          }
          var bt = trimCoeffs((row || []).slice(1));
          var k = row && row[0] > 0 ? row[0] : 1;
          if (bt.length === 0) return v.normalize();
          return Q._applyOrdinalRows(v, bt, k).normalize();
        };
        function plainOrdinal(t, x, level, z, rows) {
          if (rows === 0) {
            smallResults = /* @__PURE__ */ Object.create(null);
            ordinalSteps = 0;
          }
          var key = x < 3 && rows > 0 ? level.join() + "|" + z : null;
          if (key !== null && smallResults[key] !== void 0) return smallResults[key];
          var result = plainOrdinalValue(t, x, level.slice(), z, rows);
          if (key !== null && typeof result === "number") smallResults[key] = result;
          return result;
        }
        __name(plainOrdinal, "plainOrdinal");
        var smallResults = {}, ordinalSteps = 0;
        function countOnTop(v, n, level) {
          var last = v.array[v.array.length - 1];
          if (v.array.length > 1 && last.length === level.length + 1 && last.slice(1).join() === level.join()) last[0] = Math.min(last[0] + n, MAX_SAFE_INTEGER);
          else v.array.push([Math.min(n, MAX_SAFE_INTEGER)].concat(level));
          return v;
        }
        __name(countOnTop, "countOnTop");
        function plainOrdinalValue(t, x, level, z, rows) {
          var atLimit = [];
          for (; ; ) {
            if (z <= 1) return Math.pow(x, z);
            if (coeffsHaveFraction(level)) {
              var split = Q._resolveFracLevel(level, z);
              level = split.ord;
              if (split.frac > 0) {
                if (!coeffsHaveOmegaPart(level)) {
                  var whole = level[0] || 0;
                  if (whole < 1) {
                    var product = t.arrow(whole + split.frac)(z);
                    return isNumeric(product) ? product.toNumber() : product;
                  }
                  var from = 1 + operandAt(t, x, whole + 1, z);
                  z = from * Math.pow(z / from, split.frac);
                  level = [whole + 1];
                  continue;
                }
                var above = level.slice();
                above[0] = (above[0] || 0) + 1;
                if (z <= x) {
                  var start = 1 + Math.log(z) / Math.log(x);
                  z = start * Math.pow(z / start, split.frac);
                  level = above;
                  continue;
                }
                var inside = plainOrdinal(t, x, above, 2 * Math.pow(z / 2, split.frac) - 1, rows + 1);
                if (typeof inside !== "number") {
                  return countOnTop(inside, 1, level);
                }
                z = Math.max(z, inside);
                continue;
              }
            }
            if (!coeffsHaveOmegaPart(level)) {
              var finite = level[0] || 0;
              var low = finite > 0 && (finite >= MetaNum.maxCols || x < 3) ? plainArrow(t, x, finite, z, rows) : t.arrow(finite)(z);
              return typeof low !== "number" && isNumeric(low) ? low.toNumber() : low;
            }
            if (rows > 2 * MetaNum.maxRows) return new MetaNum(10);
            if (++ordinalSteps > 2e4 && x > 2) return new MetaNum(10);
            if (!(level[0] > 0)) {
              var p = 1;
              while (!(level[p] > 0)) p++;
              if (level[p] > 8 && z === atLimit[p]) level[p] = 8;
              atLimit.length = Math.min(atLimit.length, p);
              for (var q = atLimit.length; q < p; q++) atLimit[q] = 0;
              for (q = 1; q < p; q++) atLimit[q] = 0;
              atLimit[p] = z;
              level = fsCoeffs(level, z);
              continue;
            }
            var n = Math.max(Math.ceil(z) - 2, 0), first = z, at = level.slice(), settled = false, value;
            z = Number((z - n).toPrecision(15));
            while (at[0] > 0 && z > 1 && z <= 2 && !settled) {
              var next = Math.pow(x, Number((z - 1).toPrecision(15)));
              if (next === z || next === 1) settled = true;
              else at[0]--;
              z = next;
            }
            if (settled || z <= 1) value = Math.pow(x, z);
            else if (n > 0) value = plainOrdinal(t, x, at, z, rows + 1);
            else {
              level = at;
              continue;
            }
            if (n === 0) return value;
            var below = succCoeffs(level);
            for (; n > 1 && typeof value === "number"; n--) {
              value = nearWhole(value);
              var up = plainOrdinal(t, x, below, value, rows + 1);
              if (typeof up === "number" && up <= value) return value;
              value = up;
            }
            if (typeof value !== "number") {
              return countOnTop(value, n, below);
            }
            z = nearWhole(value);
            if (settled && z === first) below[0] = Math.min(below[0] || 0, level[0] - at[0] + 2);
            level = below;
          }
        }
        __name(plainOrdinalValue, "plainOrdinalValue");
        function operandAt(t, x, level, z) {
          if (z <= x) return Math.log(z) / Math.log(x);
          var lo = 1, hi = 2, v;
          while (hi < 1e3 && typeof (v = plainArrow(t, x, level, hi, 0)) === "number" && v < z) {
            lo = hi;
            hi *= 2;
          }
          for (var i = 0; i < 50 && hi - lo > 1e-15 * hi; i++) {
            var mid = (lo + hi) / 2;
            v = plainArrow(t, x, level, mid, 0);
            if (typeof v === "number" && v < z) lo = mid;
            else hi = mid;
          }
          return hi;
        }
        __name(operandAt, "operandAt");
        function layeredOperand(x, y) {
          if (x.sign < 0 && !x.isNaN() && !isZeroFast(x)) return MetaNum.NaN.clone();
          if (x.layer === 0 && y.layer === 0 || x.isNaN() || y.isNaN() || x.sign < 0 || y.sign < 0) return null;
          if (y.lte(MetaNum.ONE)) return x.pow(y);
          if (x.lte(MetaNum.ONE)) return x.eq(MetaNum.ONE) ? MetaNum.ONE.clone() : null;
          return x.max(y);
        }
        __name(layeredOperand, "layeredOperand");
        Q._plainOrdinal = function(x, y, coeffs) {
          if (x.sign === 1 && x.gte(MetaNum.ONE) && y.gt(MetaNum.ZERO) && y.lt(MetaNum.ONE) && coeffsHaveOmegaPart(trimCoeffs(coeffs.slice()))) return x.pow(y);
          if (!isNumeric(x) || x.sign !== 1 || !isNumeric(y) || y.sign !== 1 && y.sign !== 2) return null;
          var xv = x.toNumber(), yv = y.toNumber(), level = trimCoeffs(coeffs.slice());
          if (!(xv > 1 && xv <= MAX_SAFE_INTEGER && yv > 0) || !coeffsHaveOmegaPart(level)) return null;
          var v = plainOrdinal(x, xv, level, yv, 0);
          if (typeof v === "number") return new MetaNum(v);
          var most = MetaNum.maxRows - 1, r = v.clone();
          if (r.array.length - 1 >= most) {
            r.array = [[10]].concat(r.array.slice(r.array.length - most));
            r.array[1][0] = Math.min(r.array[1][0] + 1, MAX_SAFE_INTEGER);
          }
          r = r.normalize();
          r._counted = true;
          return r;
        };
        Q._ordinalHyperop = function(x, y, coeffs, depth) {
          if (depth === void 0) {
            var tower = layeredOperand(new MetaNum(x), new MetaNum(y));
            if (tower !== null) return tower;
            var direct = Q._plainOrdinal(new MetaNum(x), new MetaNum(y), coeffs || []);
            if (direct !== null) return direct;
          }
          x = new MetaNum(x);
          y = new MetaNum(y);
          if (depth === void 0) depth = 0;
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (y.sign === -1 || y.sign === -2) return MetaNum.NaN.clone();
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          var cf = collapseCoeffs(trimCoeffs((coeffs || []).slice()));
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (cf.length === 0) return x.mul(y);
          if (x.eq(2) && y.eq(2) && coeffsHaveOmegaPart(cf)) return new MetaNum(4);
          if (!coeffsHaveOmegaPart(cf)) {
            return x.arrow(cf[0] || 0)(y);
          }
          var yCnt2 = metaFiniteCount(y);
          if (!(yCnt2 <= MAX_SAFE_INTEGER)) {
            var whole = trimCoeffs((coeffs || []).slice());
            return Q._applyOrdinalRows(y, whole.every(function(c) {
              return (c || 0) % 1 === 0 && (c || 0) <= MAX_SAFE_INTEGER;
            }) ? whole : cf, 1);
          }
          if (depth > 2e3) {
            return Q._applyOrdinalRows(x.max(y), cf, 1);
          }
          if ((cf[0] || 0) > 0) {
            return Q._iterateOrdinal(x, succCoeffs(cf), x.clone(), yCnt2 - 1, depth);
          }
          var aboveOmega = (cf[1] || 0) > 1;
          for (var mi = 2; mi < cf.length; mi++) if ((cf[mi] || 0) > 0) aboveOmega = true;
          var hugeFs = yCnt2 > COEFF_BOUND && aboveOmega;
          if (hugeFs) return Q._applyOrdinalRows(x.max(y), fsCoeffs(cf, Math.floor(yCnt2)), 1);
          var nxt = fsCoeffs(cf, yCnt2);
          if (coeffsHaveFraction(nxt)) {
            return Q._hyperopFromOrdinalRaw(x, y, nxt, true);
          }
          return Q._ordinalHyperop(x, y, nxt, depth + 1);
        };
        Q._iterateOrdinal = function(x, beta, V0, iters, depth) {
          var V = V0.clone();
          var i = 0;
          var guard = 0;
          var total = Math.ceil(iters);
          while (i < total) {
            if (++guard > 200) return Q._applyOrdinalRows(V, beta, total - i);
            var vCnt = metaFiniteCount(V);
            if (!(vCnt <= MAX_SAFE_INTEGER)) {
              return Q._applyOrdinalRows(V, beta, total - i);
            }
            V = Q._ordinalHyperop(x, V, beta, (depth || 0) + 1);
            i++;
          }
          return V;
        };
        Q._hyperopFromOrdinalRaw = function(x, y, coeffs, skipFrac) {
          x = new MetaNum(x);
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (y.sign === -1 || y.sign === -2) return MetaNum.NaN.clone();
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          var cf0 = trimCoeffs((coeffs || []).slice());
          if (cf0.length === 0) return x.mul(y);
          if (x.eq(2) && y.eq(2) && coeffsHaveOmegaPart(cf0)) return new MetaNum(4);
          if (coeffsHaveFraction(cf0)) {
            var ynf = y.toNumber();
            if (isFinite(ynf) && ynf >= 2) {
              var rs = Q._resolveFracLevel(cf0, ynf);
              if (rs.frac > 0) {
                var up = rs.ord.slice();
                while (up.length < 1) up.push(0);
                up[0] = (up[0] || 0) + 1;
                var argF = 2 * Math.pow(ynf / 2, rs.frac);
                return Q._hyperopFromOrdinal(x, new MetaNum(argF), trimCoeffs(up));
              }
              cf0 = rs.ord;
            } else {
              for (var fi = 0; fi < cf0.length; fi++) cf0[fi] = Math.floor(cf0[fi] || 0);
              cf0 = trimCoeffs(cf0);
            }
          }
          var yFracNum = y.toNumber();
          if (!y.isint() && y.gt(MetaNum.ONE) && y.array.length === 1 && isFinite(yFracNum)) {
            if (!coeffsHaveOmegaPart(cf0)) return x.arrow(cf0[0])(y);
            if (cf0.length === 2 && cf0[1] === 1 && !(cf0[0] > 0)) return x.aperiote(y);
            var ym = Math.floor(yFracNum);
            var yf = new MetaNum(Number((yFracNum - ym).toPrecision(15)));
            if ((cf0[0] || 0) > 0) {
              var xnfS = x.toNumber();
              var xOkS = isFinite(xnfS) && xnfS >= 3 && xnfS <= MAX_SAFE_INTEGER;
              var pred = succCoeffs(cf0);
              var bigLevel = (pred[1] || 0) >= 2;
              for (var bi = 2; bi < pred.length; bi++) if ((pred[bi] || 0) > 0) bigLevel = true;
              if (xOkS && bigLevel && ym <= 1e5) {
                return Q._expandedHyperop(
                  x,
                  new MetaNum(ym + 1),
                  cf0,
                  Math.pow(xnfS, Number((yFracNum - ym).toPrecision(15)))
                );
              }
              if (ym <= 1e5) {
                var succ = cf0.slice();
                succ[0] = succ[0] - 1;
                succ = trimCoeffs(succ);
                var v = x.pow(yf);
                for (var it = 0; it < ym; it++) v = Q._hyperopFromOrdinalRaw(x, v, succ, true);
                return v;
              }
              return Q._ordinalHyperop(x, y, cf0);
            }
            if (ym >= 1) {
              var fsIdx = skipFrac ? Math.floor(yFracNum) : yFracNum;
              return Q._hyperopFromOrdinalRaw(x, y, fsCoeffs(cf0, fsIdx), skipFrac);
            }
          }
          var cf = cf0;
          var deg = 0;
          for (var di = 1; di < cf.length; di++) if ((cf[di] || 0) !== 0) deg = di;
          if (deg >= 1 && x.array.length === 1 && x.layer === 0 && y.array.length === 1 && y.layer === 0) {
            var xC = metaFiniteCount(x), yC = metaFiniteCount(y);
            if (xC >= 3 && xC <= MAX_SAFE_INTEGER && yC >= 3 && yC <= MAX_SAFE_INTEGER) {
              return Q._expandedHyperop(x, y, cf);
            }
          }
          return Q._ordinalHyperop(x, y, cf);
        };
        Q._hyperopFromOrdinal = function(x, y, coeffs) {
          var tower = layeredOperand(new MetaNum(x), new MetaNum(y));
          if (tower !== null) return tower;
          var direct = Q._plainOrdinal(new MetaNum(x), new MetaNum(y), coeffs);
          if (direct !== null) return direct;
          var r = Q._hyperopFromOrdinalRaw(x, y, coeffs);
          if (r && r._ordTrunc) {
            delete r._ordTrunc;
            r = Q._applyExpansionTruncation(r);
          }
          return r;
        };
        Q._cascadeRows = function(xn, cf, yn, budget, fsOpd) {
          var rows = [];
          if (!(budget >= 1)) return rows;
          var cfs = trimCoeffs((cf || []).slice());
          var opd = Math.min(yn, MAX_SAFE_INTEGER);
          var first = true;
          var fracOpd = fsOpd === void 0 ? null : fsOpd;
          var baseIdx = xn;
          var fracRem = 0;
          var guard = 0;
          while (rows.length < budget && guard++ < 1e4) {
            if (!coeffsHaveOmegaPart(cfs)) break;
            if ((cfs[0] || 0) > 0) {
              var mRaw = cfs[0];
              var m = Math.floor(mRaw);
              var mFr = Number((mRaw - m).toPrecision(15));
              if (mFr > 1e-9) fracRem = mFr;
              var beta = trimCoeffs(cfs.slice());
              beta[0] = 0;
              beta = trimCoeffs(beta);
              var steps = Math.min(m, budget - rows.length + 1);
              for (var s = 0; s < steps; s++) {
                var j = m - 1 - s;
                var cnt = (first ? opd : xn) - 2;
                first = false;
                if (cnt < 1) continue;
                if (cnt > MAX_SAFE_INTEGER) cnt = MAX_SAFE_INTEGER;
                var ord = beta.slice();
                if (j > 0) ord[0] = (ord[0] || 0) + j;
                ord = trimCoeffs(ord);
                if (!coeffsHaveOmegaPart(ord)) continue;
                var row = [snapInt(cnt)];
                for (var oi = 0; oi < ord.length; oi++) row.push(snapInt(ord[oi]));
                rows.push(row);
              }
              cfs = beta;
              opd = Math.min(xn, MAX_SAFE_INTEGER);
              continue;
            }
            var idx = fracOpd !== null ? fracOpd : opd;
            fracOpd = null;
            baseIdx = idx;
            var nxt = fsCoeffs(cfs, idx);
            if (coeffsHaveFraction(nxt)) {
              var rs2 = Q._resolveFracLevel(nxt, idx);
              cfs = rs2.ord;
              if (rs2.frac > 0) fracRem = rs2.frac;
            } else {
              cfs = trimCoeffs(nxt);
            }
            if (!first) opd = Math.min(xn, MAX_SAFE_INTEGER);
          }
          rows.baseIdx = baseIdx + fracRem;
          return rows;
        };
        Q._expandedHyperop = function(x, y, cf, fsOpd) {
          var maxRows = MetaNum.maxRows;
          var xn = Math.floor(metaFiniteCount(x));
          var yn = Math.ceil(metaFiniteCount(y));
          var budget = maxRows - 1;
          var desc = Q._cascadeRows(xn, cf, yn, budget + 1, fsOpd);
          var truncated = desc.length > budget;
          if (truncated) desc = desc.slice(0, budget);
          var rows = desc.reverse();
          var baseIdx = desc.baseIdx === void 0 ? xn : desc.baseIdx;
          var baseResult = x.arrow(Math.max(baseIdx, 3))(x);
          var result = baseResult.clone();
          var baseRows = [];
          for (var br = 1; br < baseResult.array.length; br++) {
            var brow = baseResult.array[br];
            if (brow && brow.length >= 2 && (brow[0] || 0) > 0) baseRows.push(brow.slice());
          }
          var merged = baseRows.concat(rows);
          if (truncated || merged.length > budget) {
            result.array = [[10]];
            merged = merged.slice(merged.length - budget);
            merged[0][0] = (merged[0][0] || 0) + 1;
            if (merged[0][0] > MAX_SAFE_INTEGER) merged[0][0] = MAX_SAFE_INTEGER;
          } else {
            result.array = [baseResult.array[0].slice()];
          }
          for (var i = 0; i < merged.length; i++) result.array.push(merged[i]);
          result.layer = 0;
          return result.normalize();
        };
        function snapInt(v) {
          if (!isFinite(v)) return v;
          var r = Math.round(v);
          return Math.abs(v - r) < 1e-9 ? r : v;
        }
        __name(snapInt, "snapInt");
        function hasFractionOutsideR00(v) {
          if (!v || !v.array) return false;
          for (var i = 0; i < v.array.length; i++) {
            var row = v.array[i];
            for (var j = 0; j < row.length; j++) {
              if (i === 0 && j === 0) continue;
              var c = row[j];
              if (typeof c === "number" && isFinite(c) && c !== Math.floor(c)) return true;
            }
          }
          return false;
        }
        __name(hasFractionOutsideR00, "hasFractionOutsideR00");
        function coeffsHaveFraction(coeffs) {
          for (var i = 0; i < coeffs.length; i++) {
            var c = coeffs[i] || 0;
            if (c !== Math.floor(c)) return true;
          }
          return false;
        }
        __name(coeffsHaveFraction, "coeffsHaveFraction");
        Q._resolveFracLevel = function(cf, xn) {
          var r = trimCoeffs((cf || []).slice());
          for (var k = r.length - 1; k >= 1; k--) {
            var c = r[k] || 0;
            var fl = Math.floor(c);
            var fr = Number((c - fl).toPrecision(15));
            if (fr > 1e-9) {
              r[k] = fl;
              r[k - 1] = (r[k - 1] || 0) + xn * fr;
            } else {
              r[k] = fl;
            }
          }
          var c0 = r[0] || 0;
          var fl0 = Math.floor(c0);
          var fr0 = Number((c0 - fl0).toPrecision(15));
          if (!(fr0 > 1e-9)) fr0 = 0;
          r[0] = fl0;
          return { ord: trimCoeffs(r), frac: fr0 };
        };
        function hyperopWarmup(x, beta) {
          var V = new MetaNum(x);
          var steps = 0;
          while (steps < 4) {
            if (!(metaFiniteCount(V) <= MAX_SAFE_INTEGER)) break;
            V = Q._ordinalHyperop(x, V, beta);
            steps++;
          }
          return steps + 1;
        }
        __name(hyperopWarmup, "hyperopWarmup");
        Q._invExpandedLimit = function(base, value, coeffs) {
          var v2 = Q._expandedHyperop(base, MetaNum.TWO, coeffs);
          if (value.lt(v2)) return base.clone();
          if (value.eq(v2)) return new MetaNum(2);
          var lo = 3, hi = MAX_SAFE_INTEGER, best = 0;
          var v3 = Q._expandedHyperop(base, new MetaNum(3), coeffs);
          if (value.lt(v3)) return base.clone();
          while (lo <= hi) {
            var mid = lo + Math.floor((hi - lo) / 2);
            if (Q._expandedHyperop(base, new MetaNum(mid), coeffs).lte(value)) {
              best = mid;
              lo = mid + 1;
            } else {
              hi = mid - 1;
            }
          }
          if (best === 0) return base.clone();
          var vb = Q._expandedHyperop(base, new MetaNum(best), coeffs);
          return new MetaNum(best);
        };
        Q._invHyperopFromOrdinal = function(x, z, coeffs) {
          x = new MetaNum(x);
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length <= 1) return null;
          var cf = trimCoeffs((coeffs || []).slice());
          for (var i = x.array.length - 1; i >= 1; i--) {
            var row = x.array[i];
            if (row && row.length >= 2 && row[0] === 1) {
              var lv = rowToCoeffs(row);
              if (cf.length > 0 && cmpCoeffsLevel(lv, cf) === 0) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
              if (i === x.array.length - 1 && cf.length > 0 && (cf[0] || 0) === 0 && row.length === 3 && row[1] === 0 && Number.isInteger(row[2]) && row[2] > COEFF_BOUND) {
                var hugeFsResult = new MetaNum(row[2]);
                hugeFsResult._hugeFs = true;
                return hugeFsResult;
              }
            }
          }
          if (cf.length === 0) return null;
          var zC = metaFiniteCount(z);
          if (z.array.length === 1 && z.layer === 0 && zC >= 3 && zC <= MAX_SAFE_INTEGER) {
            if ((cf[0] || 0) > 0) {
              var pred = succCoeffs(cf);
              var predRow = null;
              for (var pi = x.array.length - 1; pi >= 1; pi--) {
                var prow = x.array[pi];
                if (prow && prow.length >= 2 && (prow[0] || 0) > 0 && cmpCoeffsLevel(rowToCoeffs(prow), pred) === 0) {
                  predRow = prow;
                  break;
                }
              }
              if (predRow) return new MetaNum((predRow[0] || 0) + 2);
              var lastRow = x.array[x.array.length - 1];
              if (lastRow && lastRow.length >= 2 && (lastRow[0] || 0) > 0) {
                return new MetaNum((lastRow[0] || 0) + 2);
              }
              return null;
            }
            return Q._invExpandedLimit(z, x, cf);
          }
          var below = null;
          if ((cf[0] || 0) > 0) below = succCoeffs(cf);
          if (below && coeffsHaveOmegaPart(below)) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row && row.length >= 2 && (row[0] || 0) > 0) {
                if (cmpCoeffsLevel(rowToCoeffs(row), below) === 0) {
                  return new MetaNum((row[0] || 0) + hyperopWarmup(z, below));
                }
              }
            }
          }
          return null;
        };
        P.aperioexpande = P.apea = P.h20 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 2]);
        };
        Q.aperioexpande = Q.apea = Q.h20 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 2]);
        };
        P.inv_aperioexpande = P.i_apea = P.i20 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 2]);
        };
        Q.inv_aperioexpande = Q.i_apea = Q.i20 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 2]);
        };
        P.explode = P.expl = P.h21 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [1, 2]);
        };
        Q.explode = Q.expl = Q.h21 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [1, 2]);
        };
        P.inv_explode = P.i_expl = P.i21 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [1, 2]);
        };
        Q.inv_explode = Q.i_expl = Q.i21 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [1, 2]);
        };
        P.multiexplode = P.muel = P.h22 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [2, 2]);
        };
        Q.multiexplode = Q.muel = Q.h22 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [2, 2]);
        };
        P.inv_multiexplode = P.i_muel = P.i22 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [2, 2]);
        };
        Q.inv_multiexplode = Q.i_muel = Q.i22 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [2, 2]);
        };
        P.aperioexplode = P.apel = P.h30 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 3]);
        };
        Q.aperioexplode = Q.apel = Q.h30 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 3]);
        };
        P.inv_aperioexplode = P.i_apel = P.i30 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 3]);
        };
        Q.inv_aperioexplode = Q.i_apel = Q.i30 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 3]);
        };
        P.detonate = P.deto = P.h31 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [1, 3]);
        };
        Q.detonate = Q.deto = Q.h31 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [1, 3]);
        };
        P.inv_detonate = P.i_deto = P.i31 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [1, 3]);
        };
        Q.inv_detonate = Q.i_deto = Q.i31 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [1, 3]);
        };
        P.aperiodetonate = P.apdt = P.h40 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 4]);
        };
        Q.aperiodetonate = Q.apdt = Q.h40 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 4]);
        };
        P.inv_aperiodetonate = P.i_apdt = P.i40 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 4]);
        };
        Q.inv_aperiodetonate = Q.i_apdt = Q.i40 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 4]);
        };
        P.aperionate = P.apeo = P.h100 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 0, 1]);
        };
        Q.aperionate = Q.apeo = Q.h100 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 0, 1]);
        };
        P.inv_aperionate = P.i_apeo = P.i100 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 0, 1]);
        };
        Q.inv_aperionate = Q.i_apeo = Q.i100 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 0, 1]);
        };
        P.megote = P.mego = P.h101 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [1, 0, 1]);
        };
        Q.megote = Q.mego = Q.h101 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [1, 0, 1]);
        };
        P.inv_megote = P.i_mego = P.i101 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [1, 0, 1]);
        };
        Q.inv_megote = Q.i_mego = Q.i101 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [1, 0, 1]);
        };
        P.multimegote = P.mume = P.h102 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [2, 0, 1]);
        };
        Q.multimegote = Q.mume = Q.h102 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [2, 0, 1]);
        };
        P.inv_multimegote = P.i_mume = P.i102 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [2, 0, 1]);
        };
        Q.inv_multimegote = Q.i_mume = Q.i102 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [2, 0, 1]);
        };
        P.aperimegote = P.apmg = P.h110 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 1, 1]);
        };
        Q.aperimegote = Q.apmg = Q.h110 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 1, 1]);
        };
        P.inv_aperimegote = P.i_apmg = P.i110 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 1, 1]);
        };
        Q.inv_aperimegote = Q.i_apmg = Q.i110 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 1, 1]);
        };
        P.megoexpande = P.mgea = P.h111 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [1, 1, 1]);
        };
        Q.megoexpande = Q.mgea = Q.h111 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [1, 1, 1]);
        };
        P.inv_megoexpande = P.i_mgea = P.i111 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [1, 1, 1]);
        };
        Q.inv_megoexpande = Q.i_mgea = Q.i111 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [1, 1, 1]);
        };
        P.aperimegoexpande = P.apme = P.h120 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 2, 1]);
        };
        Q.aperimegoexpande = Q.apme = Q.h120 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 2, 1]);
        };
        P.inv_aperimegoexpande = P.i_apme = P.i120 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 2, 1]);
        };
        Q.inv_aperimegoexpande = Q.i_apme = Q.i120 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 2, 1]);
        };
        P.megoaperionate = P.mgao = P.h200 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 0, 2]);
        };
        Q.megoaperionate = Q.mgao = Q.h200 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 0, 2]);
        };
        P.inv_megoaperionate = P.i_mgao = P.i200 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 0, 2]);
        };
        Q.inv_megoaperionate = Q.i_mgao = Q.i200 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 0, 2]);
        };
        P.gigote = P.gigo = P.h201 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [1, 0, 2]);
        };
        Q.gigote = Q.gigo = Q.h201 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [1, 0, 2]);
        };
        P.inv_gigote = P.i_gigo = P.i201 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [1, 0, 2]);
        };
        Q.inv_gigote = Q.i_gigo = Q.i201 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [1, 0, 2]);
        };
        P.aperigigote = P.apgg = P.h210 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 1, 2]);
        };
        Q.aperigigote = Q.apgg = Q.h210 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 1, 2]);
        };
        P.inv_aperigigote = P.i_apgg = P.i210 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 1, 2]);
        };
        Q.inv_aperigigote = Q.i_apgg = Q.i210 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 1, 2]);
        };
        P.gigoaperionate = P.ggap = P.h300 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 0, 3]);
        };
        Q.gigoaperionate = Q.ggap = Q.h300 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 0, 3]);
        };
        P.inv_gigoaperionate = P.i_ggap = P.i300 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 0, 3]);
        };
        Q.inv_gigoaperionate = Q.i_ggap = Q.i300 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 0, 3]);
        };
        P.aperiatote = P.apat = P.h1000 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 0, 0, 1]);
        };
        Q.aperiatote = Q.apat = Q.h1000 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 0, 0, 1]);
        };
        P.inv_aperiatote = P.i_apat = P.i1000 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 0, 0, 1]);
        };
        Q.inv_aperiatote = Q.i_apat = Q.i1000 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 0, 0, 1]);
        };
        P.powiainate = P.pwan = P.h1001 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [1, 0, 0, 1]);
        };
        Q.powiainate = Q.pwan = Q.h1001 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [1, 0, 0, 1]);
        };
        P.inv_powiainate = P.i_pwan = P.i1001 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [1, 0, 0, 1]);
        };
        Q.inv_powiainate = Q.i_pwan = Q.i1001 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [1, 0, 0, 1]);
        };
        P.expandainate = P.epan = P.h1010 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 1, 0, 1]);
        };
        Q.expandainate = Q.epan = Q.h1010 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 1, 0, 1]);
        };
        P.inv_expandainate = P.i_epan = P.i1010 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 1, 0, 1]);
        };
        Q.inv_expandainate = Q.i_epan = Q.i1010 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 1, 0, 1]);
        };
        P.megodainate = P.mgan = P.h1100 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 0, 1, 1]);
        };
        Q.megodainate = Q.mgan = Q.h1100 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 0, 1, 1]);
        };
        P.inv_megodainate = P.i_mgan = P.i1100 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 0, 1, 1]);
        };
        Q.inv_megodainate = Q.i_mgan = Q.i1100 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 0, 1, 1]);
        };
        P.powiairate = P.pwar = P.h2000 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 0, 0, 2]);
        };
        Q.powiairate = Q.pwar = Q.h2000 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 0, 0, 2]);
        };
        P.inv_powiairate = P.i_pwar = P.i2000 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 0, 0, 2]);
        };
        Q.inv_powiairate = Q.i_pwar = Q.i2000 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 0, 0, 2]);
        };
        P.aperioguate = P.apgu = P.h10000 = function(y) {
          return Q._hyperopFromOrdinal(this, y, [0, 0, 0, 0, 1]);
        };
        Q.aperioguate = Q.apgu = Q.h10000 = function(x, y) {
          return Q._hyperopFromOrdinal(x, y, [0, 0, 0, 0, 1]);
        };
        P.inv_aperioguate = P.i_apgu = P.i10000 = function(z) {
          return Q._invHyperopFromOrdinal(this, z, [0, 0, 0, 0, 1]);
        };
        Q.inv_aperioguate = Q.i_apgu = Q.i10000 = function(x, z) {
          return Q._invHyperopFromOrdinal(x, z, [0, 0, 0, 0, 1]);
        };
        P.iterate = P.iter = P.hww = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (x.eq(2) && y.eq(2)) return new MetaNum(4);
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          var yc = metaFiniteCount(y);
          if (yc === Math.floor(yc) && yc <= MAX_SAFE_INTEGER) {
            var m = Math.max(2, Math.floor(yc));
            if (m < MetaNum.maxCols) {
              var coeffs = [];
              for (var ci = 0; ci < m; ci++) coeffs.push(0);
              coeffs.push(1);
              return Q._hyperopFromOrdinal(x, y, coeffs);
            }
            return Q._layerMarker([10], 1, [[1, m]]);
          }
          if (yc <= MAX_SAFE_INTEGER) {
            var mf = Math.max(2, Math.floor(yc));
            var ff = Number((yc - Math.floor(yc)).toPrecision(15));
            var cfac = yc >= 2 && ff > 0 ? Math.pow(yc, ff) : 1;
            if (mf < MetaNum.maxCols - 1) {
              var cfw = [];
              for (var cw = 0; cw < mf; cw++) cfw.push(0);
              cfw.push(cfac);
              return Q._hyperopFromOrdinal(x, y, cfw);
            }
            if (mf >= MetaNum.maxCols - 1) {
              var cfFl = Math.floor(cfac), cfFr = cfac - cfFl;
              var mkRows = [];
              if (cfFl >= 1) mkRows.push([cfFl, mf]);
              if (cfFr > 1e-9 && mf >= 2) mkRows.push([Math.max(1, Math.round(yc * cfFr)), mf - 1]);
              if (mkRows.length === 0) mkRows.push([1, mf]);
              return Q._layerMarker([10], 1, mkRows);
            }
            return Q._layerMarker([10], 1, [[cfac, mf]]);
          }
          return Q._ordinalOperandOp(y, 1, [1, 0, 1]);
        };
        Q.iterate = Q.iter = Q.hww = function(x, y) {
          return new MetaNum(x).iterate(y);
        };
        P.inv_iterate = P.inv_iter = P.iww = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length === 2 && row[0] === 1 && row[1] > 0 && x.layer >= 1) {
                return new MetaNum(row[1]);
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
                return new MetaNum(row[1]);
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[0] === 1 && row[row.length - 1] === 1) {
                var zeros = 0;
                for (var j = 1; j < row.length - 1; j++) {
                  if (row[j] === 0) zeros++;
                  else break;
                }
                if (zeros > 0) {
                  return new MetaNum(zeros);
                }
              }
            }
          }
          return null;
        };
        Q.inv_iterate = Q.inv_iter = Q.iww = function(x, z) {
          return new MetaNum(x).inv_iterate(z);
        };
        P.itermult = P.itmu = P.hw01 = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (x.eq(2) && y.eq(2)) return new MetaNum(4);
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (y.lt(MetaNum.ONE)) return x.pow(y);
          var yc = metaFiniteCount(y);
          if (yc <= MAX_SAFE_INTEGER) {
            if (yc <= 2) {
              var f = y.sub(MetaNum.ONE);
              return f.eq(MetaNum.ZERO) ? x.iterate(x) : x.iterate(x.pow(f));
            }
            if (yc < 3) {
              var fracPos = (yc - 2) / 8;
              return Q._layerMarker([fracPos], 1, [[1, 0, 1]]);
            }
            var c0 = (yc - 2) / 8;
            if (c0 > 1) c0 = 1;
            return Q._layerMarker([c0], 1, [[1, 0, 1]]);
          }
          return Q._ordinalOperandOp(y, 1, [1, 0, 1]);
        };
        Q.itermult = Q.itmu = Q.hw01 = function(x, y) {
          return new MetaNum(x).itermult(y);
        };
        P.inv_itermult = P.i_itmu = P.iw01 = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.layer >= 1) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length === 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
                var n = x.array[0][0] || 0;
                if (n > 1) n = 1;
                return new MetaNum(2 + n * 8);
              }
            }
          }
          if (x.array.length >= 2) {
            var result = x.clone();
            for (var j = result.array.length - 1; j >= 1; j--) {
              var row2 = result.array[j];
              if (row2.length >= 3 && row2[0] > 0) {
                row2[0]--;
                if (row2[0] <= 0) result.array.splice(j, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
            return result;
          }
          return null;
        };
        Q.inv_itermult = Q.i_itmu = Q.iw01 = function(x, z) {
          return new MetaNum(x).inv_itermult(z);
        };
        Q._iteraperiateFinite = function(x, y) {
          var yNum = y.toNumber();
          if (!isFinite(yNum)) yNum = MAX_SAFE_INTEGER;
          var xNum = x.toNumber();
          if (!isFinite(xNum) || xNum < 1) xNum = 10;
          var r0 = [xNum, yNum];
          if (x.sign === 1 && x.layer === 0 && x.array.length === 1 && x.array[0].length >= 2) {
            r0 = x.array[0].slice();
            if (r0.length === 2) r0[1] = Math.min(r0[1] + yNum, MAX_SAFE_INTEGER);
          }
          return Q._layerMarker(r0, 1, [[1, 0, 1]]);
        };
        P.iteraperiate = P.itap = P.hw0w = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (x.eq(2) && y.eq(2)) return new MetaNum(4);
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (y.lt(MetaNum.ONE)) return x.pow(y);
          var yc = metaFiniteCount(y);
          if (yc <= MAX_SAFE_INTEGER) {
            return Q._iteraperiateFinite(x, y);
          }
          if (y.sign === 1 && y.layer === 0 && y.array.length === 1) {
            var towerY = MetaNum.TEN.clone().tetr(y);
            if (towerY.layer === 0 && towerY.array.length === 1 && !towerY.isNaN()) {
              return Q._layerMarker(towerY.array[0], 1, [[1, 0, 1]]);
            }
          }
          var v = y.clone();
          if (v.layer < 1) v.layer = 1;
          v.array.push([1, 1]);
          v.array.push([1, 0, 1]);
          return Q._standardizeLayerValue(v);
        };
        Q.iteraperiate = Q.itap = Q.hw0w = function(x, y) {
          return new MetaNum(x).iteraperiate(y);
        };
        P.inv_iteraperiate = P.i_itap = P.iw0w = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length >= 2) {
            if (x.layer >= 1 && x.array.length === 2) {
              var row = x.array[1];
              if (row.length === 3 && row[0] === 1 && row[1] === 0 && row[2] === 1) {
                var r0 = x.array[0];
                if (r0.length >= 2 && isFinite(r0[1])) {
                  return new MetaNum(r0[1]);
                }
                return new MetaNum(2);
              }
            }
            var result = x.clone();
            var stripped = 0;
            for (var k = result.array.length - 1; k >= 1 && stripped < 2; k--) {
              var row2 = result.array[k];
              if (stripped === 0 && row2.length === 3 && row2[1] === 0 && row2[2] === 1) {
                row2[0] -= 1;
                stripped++;
                if (row2[0] <= 0) result.array.splice(k, 1);
              } else if (stripped === 1 && row2.length === 2 && row2[1] === 1) {
                row2[0] -= 1;
                stripped++;
                if (row2[0] <= 0) result.array.splice(k, 1);
              }
            }
            if (stripped === 1 && result.array[0].length >= 2 && (result.array[0][1] || 0) > 0) {
              result.array[0][1] -= 1;
              if (result.array[0][1] === 0) {
                result.array[0].splice(1, 1);
                for (var t3 = 1; t3 < result.array[0].length; t3++) {
                  if (result.array[0][t3] !== 0) break;
                  result.array[0].splice(t3, 1);
                  t3--;
                }
              }
              stripped = 2;
            }
            if (stripped === 2) {
              result.normalize();
              if (result.array.length <= 1) result.layer = 0;
              return result;
            }
          }
          return null;
        };
        Q.inv_iteraperiate = Q.i_itap = Q.iw0w = function(x, z) {
          return new MetaNum(x).inv_iteraperiate(z);
        };
        P.cuboiter = P.cube = P.hwx2 = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (x.eq(2) && y.eq(2)) return new MetaNum(4);
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (y.lt(MetaNum.ONE)) return x.pow(y);
          var yc = metaFiniteCount(y);
          if (yc <= MAX_SAFE_INTEGER) {
            var m = Math.max(2, Math.floor(yc));
            if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
            return Q._layerMarker([10], 1, [[1, m], [1, 0, 1]]);
          }
          return Q._ordinalOperandOp(y, 1, [2, 0, 1]);
        };
        Q.cuboiter = Q.cube = Q.hwx2 = function(x, y) {
          return new MetaNum(x).cuboiter(y);
        };
        P.inv_cuboiter = P.i_cube = P.iwx2 = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length >= 2) {
            if (x.layer >= 1) {
              var r0 = x.array[0];
              for (var j = r0.length - 1; j >= 1; j--) {
                if ((r0[j] || 0) > 0) return new MetaNum(j);
              }
              for (var i = x.array.length - 1; i >= 1; i--) {
                var row = x.array[i];
                if (row.length === 2 && row[0] === 1 && row[1] > 0) {
                  return new MetaNum(row[1]);
                }
              }
            }
            for (var k = x.array.length - 1; k >= 1; k--) {
              var row2 = x.array[k];
              if (row2.length >= 3 && row2[1] === 0 && row2[2] === 1 && row2[0] === 1) {
                var result = x.clone();
                result.array.splice(k, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
          }
          return null;
        };
        Q.inv_cuboiter = Q.i_cube = Q.iwx2 = function(x, z) {
          return new MetaNum(x).inv_cuboiter(z);
        };
        P.expoiter = P.expo = P.hwa1 = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (x.eq(2) && y.eq(2)) return new MetaNum(4);
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (y.lt(MetaNum.ONE)) return x.pow(y);
          var yc = metaFiniteCount(y);
          if (yc <= MAX_SAFE_INTEGER) {
            var m = Math.max(2, Math.floor(yc));
            if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
            return Q._layerMarker([10], 1, [[m, 0, 1]]);
          }
          return Q._ordinalOperandOp(y, 1, [1, 1, 1]);
        };
        Q.expoiter = Q.expo = Q.hwa1 = function(x, y) {
          return new MetaNum(x).expoiter(y);
        };
        P.inv_expoiter = P.i_expo = P.iwa1 = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length === 3 && row[1] === 0 && row[2] === 1 && row[0] > 0) {
                return new MetaNum(row[0]);
              }
            }
            for (var k = x.array.length - 1; k >= 1; k--) {
              var row2 = x.array[k];
              if (row2.length >= 3 && row2[1] === 0 && row2[2] === 1 && row2[0] === 1) {
                var result = x.clone();
                result.array.splice(k, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
          }
          return null;
        };
        Q.inv_expoiter = Q.i_expo = Q.iwa1 = function(x, z) {
          return new MetaNum(x).inv_expoiter(z);
        };
        P.trioterate = P.tria = P.hwm2 = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (x.eq(2) && y.eq(2)) return new MetaNum(4);
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (y.lt(MetaNum.ONE)) return x.pow(y);
          var yc = metaFiniteCount(y);
          if (yc <= MAX_SAFE_INTEGER) {
            var m = Math.max(2, Math.floor(yc));
            if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
            return Q._layerMarker([10], 1, [[1, m, 1]]);
          }
          return Q._ordinalOperandOp(y, 1, [1, 0, 2]);
        };
        Q.trioterate = Q.tria = Q.hwm2 = function(x, y) {
          return new MetaNum(x).trioterate(y);
        };
        P.inv_trioterate = P.i_tria = P.iwm2 = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
                return new MetaNum(row[1]);
              }
            }
          }
          return null;
        };
        Q.inv_trioterate = Q.i_tria = Q.iwm2 = function(x, z) {
          return new MetaNum(x).inv_trioterate(z);
        };
        P.trixxate = P.trix = P.hwp2 = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (x.eq(2) && y.eq(2)) return new MetaNum(4);
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (y.lt(MetaNum.ONE)) return x.pow(y);
          var yc = metaFiniteCount(y);
          if (yc <= MAX_SAFE_INTEGER) {
            var m = Math.max(2, Math.floor(yc));
            if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
            return Q._layerMarker([10], 2, [[m, 1]]);
          }
          return Q._ordinalOperandOp(y, 2, [1, 2]);
        };
        Q.trixxate = Q.trix = Q.hwp2 = function(x, y) {
          return new MetaNum(x).trixxate(y);
        };
        P.inv_trixxate = P.i_trix = P.iwp2 = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          for (var k = x.array.length - 1; k >= 1; k--) {
            var rw = x.array[k];
            if (rw.length === 2 && rw[0] > 0 && rw[1] === 1) return new MetaNum(rw[0]);
            if (rw.length === 3 && rw[0] === 1 && rw[2] >= 2) return new MetaNum(rw[2]);
          }
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
                return new MetaNum(row[1]);
              }
            }
          }
          return null;
        };
        Q.inv_trixxate = Q.i_trix = Q.iwp2 = function(x, z) {
          return new MetaNum(x).inv_trixxate(z);
        };
        P.aperixxate = P.apix = P.hwpw = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (x.eq(2) && y.eq(2)) return new MetaNum(4);
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (y.lt(MetaNum.ONE)) return x.pow(y);
          var yc = metaFiniteCount(y);
          if (yc <= MAX_SAFE_INTEGER) {
            var m = Math.max(2, Math.floor(yc));
            if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
            return Q._layerMarker([m], 3, []);
          }
          return Q._ordinalOperandOp(y, 3, [1, 1]);
        };
        Q.aperixxate = Q.apix = Q.hwpw = function(x, y) {
          return new MetaNum(x).aperixxate(y);
        };
        P.inv_aperixxate = P.i_apix = P.iwpw = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          for (var k = x.array.length - 1; k >= 1; k--) {
            var rw = x.array[k];
            if (rw.length >= 3 && rw[0] === 1 && rw[rw.length - 1] === 1) {
              var zeros = 0;
              for (var j = 1; j < rw.length - 1; j++) {
                if ((rw[j] || 0) === 0) zeros++;
                else break;
              }
              if (zeros === rw.length - 2 && zeros > 0) return new MetaNum(zeros);
            }
          }
          if (x.layer >= 2 && x.array.length === 1) {
            var rr = x.array[0];
            for (var j2 = rr.length - 1; j2 >= 1; j2--) {
              if ((rr[j2] || 0) > 0) return new MetaNum(j2);
            }
          }
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
                return new MetaNum(row[1]);
              }
            }
          }
          return null;
        };
        Q.inv_aperixxate = Q.i_apix = Q.iwpw = function(x, z) {
          return new MetaNum(x).inv_aperixxate(z);
        };
        P.epsilonate = P.epsl = P.hepsl = function(y) {
          var x = this.clone();
          y = new MetaNum(y);
          if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
          if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
          if (y.eq(MetaNum.ONE)) return x.clone();
          if (x.eq(2) && y.eq(2)) return new MetaNum(4);
          if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (y.lt(MetaNum.ONE)) return x.pow(y);
          if (y.eq(2)) return x.iterate(x);
          var yc = metaFiniteCount(y);
          if (yc <= MAX_SAFE_INTEGER) {
            if (yc < 3) {
              var marker = Q._layerMarker([10], 2, [[1, 1]]);
              var mf0 = Number((yc - Math.floor(yc)).toPrecision(15));
              if (isFinite(mf0) && mf0 > 0) marker.array[0][0] = 10 + mf0;
              return marker;
            }
            var m = Math.min(Math.floor(yc), MAX_SAFE_INTEGER);
            var marker = Q._layerMarker([m], m, []);
            var mf = Number((yc - Math.floor(yc)).toPrecision(15));
            if (isFinite(mf) && mf > 0) marker.array[0][0] = 10 + mf;
            return marker;
          }
          return MetaNum.POSITIVE_INFINITY.clone();
        };
        Q.epsilonate = Q.epsl = Q.hepsl = function(x, y) {
          return new MetaNum(x).epsilonate(y);
        };
        P.inv_epsilonate = P.i_epsl = P.iepsl = function(z) {
          var x = this.clone();
          z = new MetaNum(z);
          if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
          if (x.layer >= 1) {
            for (var k = x.array.length - 1; k >= 1; k--) {
              var rw = x.array[k];
              if (rw.length === 3 && rw[0] === 1 && rw[2] === 1 && (rw[1] || 0) >= 2) {
                return new MetaNum(x.layer + 1);
              }
            }
          }
          if (x.array.length >= 2) {
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
                var result = x.clone();
                result.array.splice(i, 1);
                result.normalize();
                if (result.array.length <= 1) result.layer = 0;
                return result;
              }
            }
            for (var i = x.array.length - 1; i >= 1; i--) {
              var row = x.array[i];
              if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
                return new MetaNum(row[1]);
              }
            }
          }
          return null;
        };
        Q.inv_epsilonate = Q.i_epsl = Q.iepsl = function(x, z) {
          return new MetaNum(x).inv_epsilonate(z);
        };
        function installOrdinalLogAdapters() {
          OPERATION_DESCRIPTORS.forEach(function(descriptor) {
            descriptor.structuralDecoder = P["inv_" + descriptor.op] || null;
            descriptor.logNames.forEach(function(name) {
              P[name] = function(z, options) {
                return dispatchInverse(this, z, null, descriptor, "log", options);
              };
              Q[name] = function(x, z, options) {
                var rejected = inverseStaticTargetRejected(x, "log", options);
                if (rejected) return rejected;
                return new MetaNum(x)[name](z, options);
              };
            });
          });
        }
        __name(installOrdinalLogAdapters, "installOrdinalLogAdapters");
        installOrdinalLogAdapters();
        P.choose = function(other) {
          var x = this.clone();
          other = new MetaNum(other);
          if (x.isNaN() || other.isNaN()) return MetaNum.NaN.clone();
          if (x.sign === -1 || x.sign === -2 || other.sign === -1 || other.sign === -2) return MetaNum.ZERO.clone();
          if (other.eq(MetaNum.ZERO) || x.eq(other)) return MetaNum.ONE.clone();
          if (x.lt(other)) return MetaNum.ZERO.clone();
          var n = x.toNumber(), k = other.toNumber();
          if (isFinite(n) && Number.isInteger(n) && Number.isInteger(k)) {
            if (k > n - k) k = n - k;
            if (k === 0) return MetaNum.ONE.clone();
            if (k <= 1e3) {
              var result = 1, log = 0;
              for (var i = 0; i < k; i++) {
                result = result * (n - i) / (i + 1);
                if (result > 1e290 / n) {
                  log += Math.log10(result);
                  result = 1;
                }
              }
              return log === 0 ? new MetaNum(result) : MetaNum.TEN.pow(log + Math.log10(result));
            }
            var rest = n - k;
            var lnC = k * Math.log(n / k) - rest * Math.log1p(-k / n) + 0.5 * (Math.log(n / rest) - Math.log(2 * Math.PI) - Math.log(k)) + (1 / n - 1 / k - 1 / rest) / 12;
            return MetaNum.TEN.pow(lnC * Math.LOG10E);
          }
          if (!isFinite(n) && isFinite(k)) return x.pow(k).div(other.fact());
          return x.fact().div(other.fact().mul(x.sub(other).fact()));
        };
        Q.choose = function(x, y) {
          return new MetaNum(x).choose(y);
        };
        P.toNumber = function() {
          if (this.sign === -1) return -this.abs().toNumber();
          if (this.isNaN()) return NaN;
          if (this.sign === -2) return -this.abs().toNumber();
          if (this.isInfinite()) return Infinity;
          if (isSmall(this)) {
            if (this.layer > 0) return 0;
            if (this.array.length > 1) return 0;
            var r0 = this.array[0];
            if (r0.length === 1) {
              return 1 / r0[0];
            }
            if (r0.length === 2 && r0[1] === 1) return Math.pow(10, -r0[0]);
            return 0;
          }
          if (this.layer > 0) return Infinity;
          if (this.array.length > 1) return Infinity;
          var r0 = this.array[0];
          if (r0.length === 1) return r0[0];
          if (r0.length === 2 && r0[1] == 1 && r0[0] < 309) {
            var v = Math.pow(10, r0[0]);
            return r0[0] >= MAX_E && v < 9007199254740992 ? 9007199254740992 : v;
          }
          return Infinity;
        };
        Q.toNumber = function(x) {
          return new MetaNum(x).toNumber();
        };
        P.valueOf = function() {
          return this.toString();
        };
        var _exactDigits = false, _allRows = false;
        function tsDigits(value, places) {
          return _exactDigits ? String(value) : decimalPlaces(value, places);
        }
        __name(tsDigits, "tsDigits");
        function sameStored(a, b) {
          if (a.sign !== b.sign || a.layer !== b.layer || a.array.length !== b.array.length) return false;
          for (var i = 0; i < a.array.length; i++) {
            var ra = a.array[i], rb = b.array[i];
            if (ra.length !== rb.length) return false;
            for (var j = 0; j < ra.length; j++) if (ra[j] !== rb[j]) return false;
          }
          return true;
        }
        __name(sameStored, "sameStored");
        function readsBackAs(text, x) {
          try {
            return sameStored(Q.fromString(text), x);
          } catch (e) {
            return false;
          }
        }
        __name(readsBackAs, "readsBackAs");
        P.toExactString = function() {
          if (this.isNaN()) return "NaN";
          if (this.isInfinite()) return this.sign < 0 ? "-Infinity" : "Infinity";
          var prev = _exactDigits, text;
          _exactDigits = true;
          try {
            text = this.toString();
          } finally {
            _exactDigits = prev;
          }
          if (readsBackAs(text, this)) return text;
          _exactDigits = _allRows = true;
          try {
            text = this.toString();
          } finally {
            _exactDigits = prev;
            _allRows = false;
          }
          if (readsBackAs(text, this)) return text;
          if (this.sign === 2 || this.sign === -2) {
            var inv = this.clone();
            inv.sign = 1;
            var recipText = (this.sign === -2 ? "-" : "") + inv.toExactString() + "\u207B\xB9";
            if (readsBackAs(recipText, this)) return recipText;
          }
          return JSON.stringify({ sign: this.sign, array: this.array, layer: this.layer });
        };
        P.toString = function() {
          function formatCount(pattern, count) {
            return count >= 4 ? pattern + "^" + count : pattern.repeat(count);
          }
          __name(formatCount, "formatCount");
          function formatFiniteOps(r02) {
            var highest2 = -1;
            for (var i2 = r02.length - 1; i2 >= 1; i2--) {
              if (r02[i2] > 0) {
                highest2 = i2;
                break;
              }
            }
            if (highest2 === -1) return "";
            if (highest2 >= 23) {
              var coeff2 = r02[highest2];
              var pow92 = 9;
              for (var i2 = highest2 - 1; i2 >= 1; i2--) {
                coeff2 += (r02[i2] || 0) / pow92;
                pow92 *= 9;
              }
              var level2 = highest2;
              while (coeff2 >= 9) {
                coeff2 /= 9;
                level2++;
              }
              var coeffStr2;
              if (Math.abs(coeff2 - Math.round(coeff2)) < 1e-12 && Math.round(coeff2) <= Number.MAX_SAFE_INTEGER) {
                coeffStr2 = String(Math.round(coeff2));
              } else {
                coeffStr2 = tsDigits(coeff2, 8);
              }
              return coeffStr2 + "Aa" + level2;
            }
            var parts = [];
            for (var i2 = highest2; i2 >= 1; i2--) {
              if (r02[i2] > 0) {
                var letter2 = String.fromCharCode(68 + i2);
                var token2 = formatCount(letter2, r02[i2]);
                parts.push(token2);
              }
            }
            if (parts.length === 0) return "";
            var hasPower = false;
            for (var j2 = 0; j2 < parts.length; j2++) {
              if (parts[j2].indexOf("^") !== -1) {
                hasPower = true;
                break;
              }
            }
            var sep = hasPower ? " " : "";
            return parts.join(sep) + (hasPower ? " " : "");
          }
          __name(formatFiniteOps, "formatFiniteOps");
          function formatExponent(num) {
            if (isSimple(num)) {
              var val = num.toNumber();
              if (isFinite(val) && val !== 0) {
                return _exactDigits ? String(val) : val.toExponential(6).replace(/\+/g, "");
              }
            }
            if (num.layer === 0 && num.array.length === 1) {
              var r02 = num.array[0];
              if (r02.length === 2) {
                var m2 = r02[0];
                if (Number.isInteger(m2)) {
                  return "1E" + m2;
                }
                var mant = Math.pow(10, m2 % 1);
                var exp = Math.floor(m2);
                return (_exactDigits ? String(mant) : mant.toPrecision(6).replace(/0+$/, "").replace(/\.$/, "")) + "E" + exp;
              }
            }
            return num.toString();
          }
          __name(formatExponent, "formatExponent");
          if (this.isNaN()) return "NaN";
          if (this.isInfinite()) return this.sign === -1 || this.sign === -2 ? "-Infinity" : "Infinity";
          if (this.eq(MetaNum.ZERO)) return "0";
          if (this.sign === -1 || this.sign === -2) return "-" + this.abs().toString();
          if (isSmall(this)) {
            var recip = this.clone();
            recip.sign = 1;
            var mag = recip.log10();
            var maxSf = new MetaNum(MAX_SAFE_INTEGER);
            var eMaxSf = MetaNum.pow(MetaNum.TEN, maxSf);
            if (mag.lt(maxSf)) {
              var expVal = mag.toNumber();
              if (Number.isFinite(expVal)) {
                if (Number.isInteger(expVal)) {
                  return "1E-" + String(Math.round(expVal));
                }
                var frac = expVal - Math.floor(expVal);
                var mantissa = Math.pow(10, 1 - frac);
                var intExp = Math.floor(expVal) + 1;
                var mantStr = _exactDigits ? String(mantissa) : mantissa.toPrecision(6).replace(/0+$/, "").replace(/\.$/, "");
                return mantStr + "E-" + intExp;
              }
            }
            if (!mag.isInfinite() && mag.gte(maxSf) && mag.lt(eMaxSf)) {
              var expStr = formatExponent(mag);
              return "E-" + expStr;
            }
            if (recip.layer === 0 && recip.array.length === 1 && recip.array[0].length === 1) {
              return recip.array[0][0] + "\u207B\xB9";
            }
            return recip.toString() + "\u207B\xB9";
          }
          if (this.layer > 0) {
            var LAYER_SYMBOLS = { 1: "!", 2: "@", 3: "#", 4: "$", 5: "%", 6: "&", 7: "~", 8: "<", 9: ">", 10: "?" };
            var sym = this.layer <= 10 ? LAYER_SYMBOLS[this.layer] : null;
            if (this.layer >= 11) {
              var topRow = this.array[this.array.length - 1];
              if (this.array.length === 1 && topRow.length === 2 && topRow[1] >= 99 && topRow[1] <= MAX_SAFE_INTEGER) {
                return "{" + topRow[1] + "}\u03B5{" + this.layer + "}";
              }
              if (this.array.length === 2 && this.array[0].length === 1 && this.array[0][0] === 10 && topRow.length > 2 && topRow[0] === 1 && topRow[topRow.length - 1] === 1 && topRow.slice(1, -1).every(function(c) {
                return c === 0;
              })) {
                return "{" + (topRow.length - 2) + "}\u03B5{" + this.layer + "}";
              }
              var topped = this.array.length === 1 ? 1 : topRow.length - 1;
              if (topped < 10 && Q._atLevel(topped, this.layer + 1).eq(this)) return topped + "\u03B5" + (this.layer + 1);
              return JSON.stringify({ sign: 1, array: this.array, layer: this.layer });
            }
            if (sym && this.array.length === 1 && this.array[0].length === 2 && this.array[0][1] >= 99 && this.array[0][1] <= Number.MAX_SAFE_INTEGER) {
              return "{" + this.array[0][1] + "}\u03B5{" + (this.layer - 1) + "}";
            }
            if (sym && this.array.length === 2 && this.array[0].length === 1 && this.array[0][0] === 10) {
              var lastRow = this.array[1];
              if (lastRow[0] === 1 && lastRow[lastRow.length - 1] === 1) {
                var allZeros = true;
                for (var ei = 1; ei < lastRow.length - 1; ei++) {
                  if (lastRow[ei] !== 0) {
                    allZeros = false;
                    break;
                  }
                }
                if (allZeros) {
                  var m = lastRow.length - 2;
                  return "{" + m + "}\u03B5{" + this.layer + "}";
                }
              }
            }
            if (sym && this.array.length >= 2 && !_allRows) {
              var ordTokens = [];
              var validLetter = true;
              for (var i = this.array.length - 1; i >= 1; i--) {
                var row = this.array[i];
                if (row.length < 3) {
                  validLetter = false;
                  break;
                }
                var diag = row[row.length - 1];
                var countVals = row[0];
                var vals = row.slice(1, row.length - 1);
                var n = vals.length;
                if (diag < 1 || diag > 26) {
                  validLetter = false;
                  break;
                }
                var U = String.fromCharCode(64 + diag);
                var allZero = true;
                var anyLarge = false;
                var largeVal = -1;
                for (var j = 0; j < n; j++) {
                  if (vals[j] > 25) {
                    anyLarge = true;
                    largeVal = vals[j];
                  }
                  if (vals[j] !== 0) allZero = false;
                }
                var token;
                if (allZero) {
                  token = n > 26 ? U + "a" + n : U + "a".repeat(n);
                } else if (anyLarge && n === 1) {
                  token = U + "a" + largeVal;
                } else {
                  var lower = "";
                  var ok = true;
                  for (var j = n - 1; j >= 0; j--) {
                    if (vals[j] > 25) {
                      ok = false;
                      break;
                    }
                    lower += String.fromCharCode(97 + vals[j]);
                  }
                  if (!ok) {
                    validLetter = false;
                    break;
                  }
                  token = U + lower;
                }
                if (countVals > 1) {
                  token = countVals >= 4 ? token + "^" + countVals : token.repeat(countVals);
                }
                ordTokens.push(token);
              }
              if (validLetter && ordTokens.length > 0) {
                var finOps = formatFiniteOps(this.array[0]);
                var hasAa = finOps && finOps.indexOf("Aa") !== -1;
                var baseStr = "";
                if (!hasAa) {
                  if (this.array[0].length === 1) {
                    baseStr = String(this.array[0][0]);
                  } else if (finOps !== "" && this.array[0].length >= 1 && this.array[0][0] > 0) {
                    baseStr = String(this.array[0][0]);
                  }
                }
                if (this.layer >= 1 && finOps === "" && baseStr !== "") {
                  var hasPowS = false;
                  for (var ps = 0; ps < ordTokens.length; ps++) {
                    if (ordTokens[ps].indexOf("^") !== -1) {
                      hasPowS = true;
                      break;
                    }
                  }
                  return sym + ordTokens.join(hasPowS ? " " : "") + (hasPowS ? " " : "") + baseStr;
                }
                var hasPowL = false;
                for (var pl = 0; pl < ordTokens.length; pl++) {
                  if (ordTokens[pl].indexOf("^") !== -1) {
                    hasPowL = true;
                    break;
                  }
                }
                var bodyL = ordTokens.join(hasPowL ? " " : "");
                if (hasPowL && (finOps || baseStr)) bodyL += " ";
                if (!hasPowL && finOps.indexOf("^") === -1) return sym + bodyL + (finOps ? finOps : "") + baseStr;
              }
            }
            var s = (this.layer <= 10 ? LAYER_SYMBOLS[this.layer] || "!".repeat(this.layer) : "E" + this.layer) + " ";
            for (var i = 0; i < this.array.length; i++) {
              if (i > 0) s += " ";
              s += "[" + this.array[i].join(",") + "]";
            }
            return s;
          }
          if (this.array.length <= 1) {
            var r0 = this.array[0];
            if (r0.length === 1) return String(r0[0]);
            if (r0.length >= 24) {
              var highest = -1;
              for (var j = r0.length - 1; j >= 1; j--) {
                if (r0[j] && r0[j] !== 0) {
                  highest = j;
                  break;
                }
              }
              if (highest >= 23) {
                var coeff = r0[highest];
                var pow9 = 9;
                for (var j = highest - 1; j >= 1; j--) {
                  coeff += (r0[j] || 0) / pow9;
                  pow9 *= 9;
                }
                var level = highest;
                while (coeff >= 9) {
                  coeff /= 9;
                  level++;
                }
                var coeffStr;
                if (Math.abs(coeff - Math.round(coeff)) < 1e-12 && Math.round(coeff) <= Number.MAX_SAFE_INTEGER) {
                  coeffStr = String(Math.round(coeff));
                } else {
                  coeffStr = tsDigits(coeff, 8);
                }
                return coeffStr + "Aa" + level;
              }
              var result = "";
              for (var j = r0.length - 1; j >= 1; j--) {
                if (!r0[j] || r0[j] === 0) continue;
                var letter = String.fromCharCode(68 + j);
                if (r0[j] > 3) {
                  result += letter + "^" + r0[j] + " ";
                } else {
                  result += letter.repeat(r0[j]);
                }
              }
              result += tsDigits(r0[0], 6);
              return result;
            }
            var result = "";
            for (var j = r0.length - 1; j >= 1; j--) {
              if (!r0[j] || r0[j] === 0) continue;
              if (j <= 22) {
                var letter = String.fromCharCode(68 + j);
                if (r0[j] > 3) {
                  result += letter + "^" + r0[j] + " ";
                } else {
                  result += letter.repeat(r0[j]);
                }
              } else {
                result += r0[j] + "Aa" + j + " ";
              }
            }
            result += tsDigits(r0[0], 6);
            return result;
          }
          if (this.array.length > 1) {
            var allTwoElement = true;
            for (var i = 1; i < this.array.length; i++) {
              if (this.array[i].length !== 2) {
                allTwoElement = false;
                break;
              }
            }
            if (allTwoElement) {
              var tokens = [];
              for (var i = this.array.length - 1; i >= 1; i--) {
                var row = this.array[i];
                tokens.push(row[0] + "Aa" + row[1]);
              }
              var finOps = formatFiniteOps(this.array[0]);
              var hasAa = finOps && finOps.indexOf("Aa") !== -1;
              var baseNum = hasAa ? "" : tsDigits(this.array[0][0], 6);
              var tokStr = tokens.join(" ");
              if (tokStr !== "" && (finOps !== "" || baseNum !== "")) tokStr += " ";
              return tokStr + (finOps ? finOps : "") + baseNum;
            }
            var ordTokens = [];
            var validLetter = true;
            var useExclaim = false;
            for (var i = this.array.length - 1; i >= 1; i--) {
              var row = this.array[i];
              if (row.length < 3) {
                validLetter = false;
                break;
              }
              var diag = row[row.length - 1];
              var countVals = row[0];
              var vals = row.slice(1, row.length - 1);
              var n = vals.length;
              if (diag < 1 || diag > 26) {
                validLetter = false;
                break;
              }
              var U = String.fromCharCode(64 + diag);
              var allZero = true;
              var anyLarge = false;
              for (var j = 0; j < n; j++) {
                if (vals[j] > 25) {
                  anyLarge = true;
                }
                if (vals[j] !== 0) allZero = false;
              }
              if (anyLarge) {
                validLetter = false;
                break;
              }
              if (!validLetter) break;
              var token;
              if (allZero) {
                if (n > 26) {
                  useExclaim = true;
                  token = U + "a" + n;
                } else {
                  token = U + "a".repeat(n);
                }
              } else {
                var lower = "";
                for (var j = n - 1; j >= 0; j--) {
                  lower += String.fromCharCode(97 + vals[j]);
                }
                token = U + lower;
              }
              if (countVals > 1) {
                token = countVals >= 4 ? token + "^" + countVals : token.repeat(countVals);
              }
              ordTokens.push(token);
            }
            if (validLetter) {
              var finOps = formatFiniteOps(this.array[0]);
              var hasAa = finOps && finOps.indexOf("Aa") !== -1;
              var prefix = useExclaim ? "!" : "";
              var baseNum = useExclaim || hasAa ? "" : tsDigits(this.array[0][0], 6);
              var hasPow = false;
              for (var pi = 0; pi < ordTokens.length; pi++) {
                if (ordTokens[pi].indexOf("^") !== -1) {
                  hasPow = true;
                  break;
                }
              }
              var body = ordTokens.join(hasPow ? " " : "");
              if (hasPow && (finOps || baseNum)) body += " ";
              return prefix + body + (finOps ? finOps : "") + baseNum;
            }
          }
          if (this.array.length === 2 && this.array[0].length === 1 && this.array[0][0] === 10 && this.array[1].length === 2) {
            return this.array[1][0] + "Aa" + this.array[1][1];
          }
          var multiResult = "";
          for (var i = 0; i < this.array.length; i++) {
            if (i > 0) multiResult += " ";
            multiResult += "[" + this.array[i].join(",") + "]";
          }
          return multiResult;
        };
        P.toJSON = function() {
          if (MetaNum.serializeMode === 0) {
            if (this.isNaN()) return { sign: 1, array: [["NaN"]], layer: 0 };
            if (this.isInfinite()) return { sign: this.sign < 0 ? -1 : 1, array: [["Infinity"]], layer: 0 };
            return {
              sign: this.sign,
              array: deepCloneArray(this.array),
              layer: this.layer
            };
          } else {
            return this.toString();
          }
        };
        P.toStringWithDecimalPlaces = function(places) {
          if (this.sign === -1 || this.sign === -2) return "-" + this.abs().toStringWithDecimalPlaces(places);
          if (this.isNaN()) return "NaN";
          if (this.isInfinite()) return "Infinity";
          if (isSimple(this)) {
            var v = decimalPlaces(magnitudeOf(this), places);
            if (Number.isFinite(v)) return v.toString();
          }
          return this.toString();
        };
        P.format = function(precision, small) {
          var formatter = null;
          if (typeof __require == "function") {
            try {
              formatter = require_format_metanum().format;
            } catch (e) {
              formatter = null;
            }
          }
          if (!formatter && typeof format === "function") formatter = format;
          if (!formatter) {
            var plain = this.toNumber();
            return isFinite(plain) ? String(plain) : this.toString();
          }
          return formatter(this, precision, small);
        };
        function numberText(x, write, exponential) {
          if (x.sign === -1 || x.sign === -2) return "-" + numberText(x.abs(), write, exponential);
          if (x.isNaN()) return "NaN";
          if (x.isInfinite()) return "Infinity";
          var plain = x.toNumber();
          if (isFinite(plain)) return write(plain);
          var r0 = x.array[0];
          if (!exponential || x.layer > 0 || x.array.length > 1 || r0.length !== 2 || r0[1] !== 1 || r0[0] >= 1e15) return x.toString();
          var mantissa = Math.pow(10, r0[0] % 1), exponent = Math.floor(r0[0]);
          var text = exponential(mantissa);
          if (parseFloat(text) >= 10) {
            text = exponential(1);
            exponent++;
          }
          return text.replace(/e.*$/, "") + "e+" + exponent;
        }
        __name(numberText, "numberText");
        P.toExponential = function(places) {
          return numberText(this, function(v) {
            return v.toExponential(places);
          }, function(m) {
            return m.toExponential(places);
          });
        };
        P.toFixed = function(places) {
          return numberText(this, function(v) {
            if (Math.abs(v) < 1e21) return v.toFixed(places);
            return BigInt(v).toString() + (places > 0 ? "." + "0".repeat(places) : "");
          });
        };
        P.toPrecision = function(places) {
          return numberText(this, function(v) {
            return v.toPrecision(places);
          }, function(m) {
            return places === void 0 ? String(m) : m.toPrecision(places);
          });
        };
        P.toHyperE = function(options) {
          if (this.isNaN()) return "NaN";
          if (this.sign === -1 || this.sign === -2) return "-" + this.abs().toHyperE(options);
          if (this.isInfinite()) return "Infinity";
          if (isSimple(this)) {
            var v = magnitudeOf(this);
            var k = Math.round(Math.log10(v));
            if (k >= 1 && Math.pow(10, k) === v) return "E" + String(k);
            return String(v);
          }
          var levels = finiteArrowLevels(this);
          if (!levels || !levels.length || levels[levels.length - 1][0] > 1e4) return this.toExactString();
          var r0 = this.array[0];
          if (this.sign === 2) {
            if (levels.length === 1 && levels[0][0] === 1 && levels[0][1] === 1) return "E-" + String(r0[0]);
            var recip = this.clone();
            recip.sign = 1;
            return recip.toHyperE(options) + "\u207B\xB9";
          }
          var flat = !!(options && options.flat);
          var text = String(r0[0]);
          function ones(n) {
            var o = "";
            for (var i = 0; i < n; i++) o += "#1";
            return o;
          }
          __name(ones, "ones");
          function arg(t) {
            return /^[0-9.]+(?:e[+-]?[0-9]+)?$/i.test(t) ? t : "(" + t + ")";
          }
          __name(arg, "arg");
          var top = walkArrowLevels(this, levels, function(lvl, cnt, u, exact) {
            if (flat) return;
            if (exact) {
              text = "E1" + ones(exact[0] - 2) + "#" + exact[1];
            } else if (lvl === 1) {
              if (cnt <= 4) {
                var es = "";
                for (var k2 = 0; k2 < cnt; k2++) es += "E";
                text = es + text;
              } else text = "E" + text + "#" + cnt;
            } else {
              text = "E1" + ones(lvl - 2) + "#" + arg(text) + (cnt === 1 ? "" : "#" + cnt);
            }
          });
          if (flat) {
            if (top.exact) text = "E1" + ones(top.exact[0] - 2) + "#" + top.exact[1];
            else if (levels.length === 1 && levels[0][0] === 1 && levels[0][1] === 1) text = "E" + text;
            else text = "E1" + ones(top.level - 2) + "#" + String(top.height);
          }
          return text;
        };
        Q.fromNumber = function(input) {
          if (typeof input !== "number") throw Error(invalidArgument + "Expected Number");
          var x = new MetaNum();
          x.array = [[Math.abs(input)]];
          x.sign = input < 0 ? -1 : 1;
          x.layer = 0;
          return canonicalizeResult(x.normalize());
        };
        Q.fromArray = function(array, sign, layer) {
          if (!Array.isArray(array)) throw Error(invalidArgument + "Expected Array");
          var x = new MetaNum();
          if (array.length > 0 && !Array.isArray(array[0])) {
            x.array = [array.slice(0)];
          } else {
            x.array = deepCloneArray(array);
          }
          if (typeof sign === "number") {
            if (sign === -2 || sign === 2) x.sign = sign;
            else x.sign = sign < 0 ? -1 : 1;
          } else x.sign = 1;
          if (typeof layer === "number" && isFinite(layer) && layer >= 0) x.layer = Math.floor(layer);
          else x.layer = 0;
          return x.normalize();
        };
        Q.fromObject = function(input) {
          if (typeof input !== "object") throw Error(invalidArgument + "Expected Object");
          if (input === null) return MetaNum.ZERO.clone();
          if (Array.isArray(input)) return MetaNum.fromArray(input);
          if (input instanceof MetaNum) return new MetaNum(input);
          if (!(input.array instanceof Array)) throw Error(invalidArgument + "Expected that property 'array' exists");
          if (input.array.length === 1 && input.array[0] instanceof Array && input.array[0].length === 1) {
            var only = input.array[0][0];
            if (only === "NaN") return MetaNum.NaN.clone();
            if (only === "Infinity") {
              return (input.sign < 0 ? MetaNum.NEGATIVE_INFINITY : MetaNum.POSITIVE_INFINITY).clone();
            }
          }
          var x = new MetaNum();
          x.array = deepCloneArray(input.array);
          x.sign = typeof input.sign === "number" ? input.sign === 2 || input.sign === -2 ? input.sign : input.sign < 0 ? -1 : 1 : 1;
          x.layer = typeof input.layer === "number" && isFinite(input.layer) && input.layer >= 0 ? Math.floor(input.layer) : 0;
          return x.normalize();
        };
        Q.fromJSON = function(input) {
          if (typeof input === "object") return MetaNum.fromObject(input);
          if (typeof input !== "string") throw Error(invalidArgument + "Expected String");
          var parsedObject;
          try {
            parsedObject = JSON.parse(input);
          } catch (e) {
            throw Error(invalidArgument + "Invalid JSON string");
          }
          if (typeof parsedObject === "string") return MetaNum.fromString(parsedObject);
          return MetaNum.fromObject(parsedObject);
        };
        Q.hyper = function(n, a, b) {
          if (n === void 0) n = 2;
          n = new MetaNum(n);
          a = new MetaNum(a);
          b = new MetaNum(b);
          if (n.isNaN() || a.isNaN() || b.isNaN()) return MetaNum.NaN.clone();
          if (n.eq(MetaNum.ZERO)) return b.add(MetaNum.ONE);
          if (n.eq(MetaNum.ONE)) return a.add(b);
          if (n.eq(2)) return a.mul(b);
          if (n.eq(3)) return a.pow(b);
          if (n.eq(4)) return a.tetr(b);
          if (n.eq(5)) return a.pent(b);
          return MetaNum.arrow(a, n.sub(2), b);
        };
        function maxAffordableSeries(resourcesAvailable, firstPrice, cost, decreasingSupremum, estimate) {
          if (resourcesAvailable.lt(firstPrice)) return MetaNum.ZERO.clone();
          var unchecked = MetaNum.NaN.clone();
          if (estimate !== void 0 && !estimate.isNaN() && estimate.isFinite() && estimate.gte(MetaNum.ZERO)) {
            var e0 = estimate.floor();
            if (estimate.gte(MetaNum.MAX_SAFE_INTEGER)) return e0;
            if (estimate.gte(1e15)) unchecked = e0;
            var tries = [e0, e0.sub(MetaNum.ONE), e0.add(MetaNum.ONE)];
            for (var t = 0; t < tries.length; t++) {
              var k = tries[t];
              if (k.gte(MetaNum.ZERO) && cost(k).lte(resourcesAvailable) && cost(k.add(MetaNum.ONE)).gt(resourcesAvailable)) return k;
            }
          }
          var low = MetaNum.ZERO.clone();
          var high;
          if (decreasingSupremum === void 0) {
            high = resourcesAvailable.div(firstPrice).floor().add(MetaNum.ONE);
          } else {
            if (resourcesAvailable.gte(decreasingSupremum)) return MetaNum.POSITIVE_INFINITY.clone();
            high = MetaNum.ONE.clone();
            var expanded = false;
            for (var expand = 0; expand < 2048; expand++) {
              if (cost(high).gt(resourcesAvailable)) {
                expanded = true;
                break;
              }
              high = high.mul(2);
            }
            if (!expanded) return MetaNum.NaN.clone();
          }
          var settled = false;
          for (var iteration = 0; iteration < 2048; iteration++) {
            if (high.sub(low).lte(MetaNum.ONE)) {
              settled = true;
              break;
            }
            var mid = low.add(high).div(2).floor();
            if (mid.lte(low) || mid.gte(high)) return unchecked;
            if (cost(mid).lte(resourcesAvailable)) low = mid;
            else high = mid;
          }
          if (!settled && high.sub(low).gt(MetaNum.ONE)) return unchecked;
          if (cost(low).lte(resourcesAvailable) && cost(low.add(MetaNum.ONE)).gt(resourcesAvailable)) return low;
          return unchecked;
        }
        __name(maxAffordableSeries, "maxAffordableSeries");
        Q.affordGeometricSeries = function(resourcesAvailable, priceStart, priceRatio, currentOwned) {
          resourcesAvailable = new MetaNum(resourcesAvailable);
          priceStart = new MetaNum(priceStart);
          priceRatio = new MetaNum(priceRatio);
          currentOwned = new MetaNum(currentOwned);
          if (resourcesAvailable.isNaN() || priceStart.isNaN() || priceRatio.isNaN() || currentOwned.isNaN() || !resourcesAvailable.isFinite() || !priceStart.isFinite() || !priceRatio.isFinite() || !currentOwned.isFinite() || resourcesAvailable.isneg() || priceStart.lte(MetaNum.ZERO) || priceRatio.lte(MetaNum.ZERO) || currentOwned.isneg() || !currentOwned.isint()) return MetaNum.NaN.clone();
          var firstPrice = priceStart.mul(priceRatio.pow(currentOwned));
          if (priceRatio.eq(MetaNum.ONE)) return resourcesAvailable.div(firstPrice).floor().max(MetaNum.ZERO);
          var cost = /* @__PURE__ */ __name(function(n) {
            return Q.sumGeometricSeries(n, firstPrice, priceRatio);
          }, "cost");
          var supremum = priceRatio.lt(MetaNum.ONE) ? firstPrice.div(MetaNum.ONE.sub(priceRatio)) : void 0;
          var estimate = resourcesAvailable.mul(priceRatio.sub(MetaNum.ONE)).div(firstPrice).add(MetaNum.ONE).log10().div(priceRatio.log10());
          return maxAffordableSeries(resourcesAvailable, firstPrice, cost, supremum, estimate);
        };
        Q.affordArithmeticSeries = function(resourcesAvailable, priceStart, priceAdd, currentOwned) {
          resourcesAvailable = new MetaNum(resourcesAvailable);
          priceStart = new MetaNum(priceStart);
          priceAdd = new MetaNum(priceAdd);
          currentOwned = new MetaNum(currentOwned);
          if (resourcesAvailable.isNaN() || priceStart.isNaN() || priceAdd.isNaN() || currentOwned.isNaN() || !resourcesAvailable.isFinite() || !priceStart.isFinite() || !priceAdd.isFinite() || !currentOwned.isFinite() || resourcesAvailable.isneg() || priceStart.lte(MetaNum.ZERO) || priceAdd.isneg() || currentOwned.isneg() || !currentOwned.isint()) return MetaNum.NaN.clone();
          var firstPrice = priceStart.add(priceAdd.mul(currentOwned));
          if (priceAdd.eq(MetaNum.ZERO)) return resourcesAvailable.div(firstPrice).floor().max(MetaNum.ZERO);
          var cost = /* @__PURE__ */ __name(function(n) {
            return Q.sumArithmeticSeries(n, firstPrice, priceAdd);
          }, "cost");
          var q = firstPrice.sub(priceAdd.div(2));
          var root = q.mul(q).add(priceAdd.mul(resourcesAvailable).mul(2)).sqrt();
          var estimate = q.gte(MetaNum.ZERO) ? resourcesAvailable.mul(2).div(q.add(root)) : root.sub(q).div(priceAdd);
          return maxAffordableSeries(resourcesAvailable, firstPrice, cost, void 0, estimate);
        };
        Q.sumGeometricSeries = function(numItems, start, ratio, numItemsStart) {
          if (numItemsStart === void 0) numItemsStart = 0;
          numItems = new MetaNum(numItems);
          start = new MetaNum(start);
          ratio = new MetaNum(ratio);
          numItemsStart = new MetaNum(numItemsStart);
          var n = numItems.sub(numItemsStart);
          if (n.lte(MetaNum.ZERO)) return MetaNum.ZERO.clone();
          if (ratio.eq(MetaNum.ONE)) return start.mul(n);
          return start.mul(MetaNum.ONE.sub(ratio.pow(n))).div(MetaNum.ONE.sub(ratio));
        };
        Q.sumArithmeticSeries = function(numItems, start, add, numItemsStart) {
          if (numItemsStart === void 0) numItemsStart = 0;
          numItems = new MetaNum(numItems);
          start = new MetaNum(start);
          add = new MetaNum(add);
          numItemsStart = new MetaNum(numItemsStart);
          var n = numItems.sub(numItemsStart);
          if (n.lte(MetaNum.ZERO)) return MetaNum.ZERO.clone();
          return n.mul(start).add(add.mul(n).mul(n.sub(MetaNum.ONE)).div(2));
        };
        Q.choose = function(x, y) {
          return new MetaNum(x).choose(y);
        };
        Q.fromBigInt = function(input) {
          if (typeof BigInt === "undefined") throw Error(metaNumError + "BigInt is not supported in current environment");
          if (typeof input === "bigint") {
            var negative = input < BigInt(0);
            var inputStr = (negative ? -input : input).toString();
            var inputLen = inputStr.length;
            if (inputLen <= LONG_STRING_MIN_LENGTH) {
              return new MetaNum(Number(input));
            }
            var x = new MetaNum();
            x.array = [[log10LongString(inputStr), 1]];
            x.sign = negative ? -1 : 1;
            x.layer = 0;
            return x.normalize();
          } else {
            throw Error(invalidArgument + "Expected BigInt");
          }
        };
        function applyArrowLevel(x, L, c) {
          c = new MetaNum(c);
          if (x.isNaN() || c.isNaN()) return MetaNum.NaN.clone();
          if (c.eq(MetaNum.ZERO)) return x;
          var cNum = plainNumericValue(c);
          if (cNum !== null ? cNum < 0 : c.sign !== 1) return MetaNum.NaN.clone();
          var cInt = cNum !== null && cNum === Math.floor(cNum);
          if (x.sign !== 1) {
            if (L !== 1 || !cInt) return MetaNum.NaN.clone();
            return applyArrowLevel(MetaNum.TEN.pow(x), 1, cNum - 1);
          }
          var levels = finiteArrowLevels(x);
          var xTop = !levels ? Infinity : levels.length ? levels[levels.length - 1][0] : 0;
          var r0 = x.array[0], i;
          if (xTop <= L && cInt && L < MetaNum.maxCols && x.array.length === 1 && isFinite(r0[0])) {
            var row = r0.slice(0);
            while (row.length <= L) row.push(0);
            row[L] += cNum;
            return MetaNum.fromArray([row], 1, 0);
          }
          if (cInt && cNum <= 64) {
            var v = x;
            for (i = 0; i < cNum; i++) v = L === 1 ? MetaNum.TEN.pow(v) : MetaNum.arrow(MetaNum.TEN, L, v);
            return v;
          }
          if (xTop <= L) {
            var h;
            if (!levels.length) h = arrowHeightOfNumber(L + 1, r0[0]);
            else {
              var top = walkArrowLevels(x, levels, function() {
              });
              h = top.height;
              for (i = top.level; i <= L; i++) {
                var nh = 1 + arrowHeightOfNumber(i + 1, h);
                if (nh === h) break;
                h = nh;
              }
            }
            return MetaNum.arrow(MetaNum.TEN, L + 1, c.add(h));
          }
          if (xTop === L + 1 && x.array.length === 1 && r0[L + 1] === 1) {
            return MetaNum.arrow(MetaNum.TEN, L + 1, MetaNum.fromArray([r0.slice(0, L + 1)], 1, 0).add(c));
          }
          return x.max(MetaNum.arrow(MetaNum.TEN, L + 1, c));
        }
        __name(applyArrowLevel, "applyArrowLevel");
        function evalHyperEChain(args) {
          var n = args.length;
          if (n === 1) {
            var a0 = plainNumericValue(args[0]);
            return a0 !== null && a0 < 0 ? MetaNum.TEN.pow(-a0).rec() : MetaNum.TEN.pow(args[0]);
          }
          if (n === 2) return applyArrowLevel(args[0], 1, args[1]);
          var L = n - 1, b = args[n - 2], c = args[n - 1], allOnes = true;
          for (var i = 0; i < n - 2; i++) if (!args[i].eq(MetaNum.ONE)) {
            allOnes = false;
            break;
          }
          if (allOnes) return applyArrowLevel(b, L, c);
          var prefix = args.slice(0, n - 2), v = b, done = 0;
          var cNum = isSimple(c) && c.sign === 1 ? c.array[0][0] : null;
          if (cNum !== null) {
            while (done < Math.floor(cNum) && done < 64 && isSimple(v)) {
              v = evalHyperEChain(prefix.concat([v]));
              done++;
            }
            if (v.isNaN()) return v;
            return cNum - done > 0 ? applyArrowLevel(v, L, cNum - done) : v;
          }
          return applyArrowLevel(v, L, c);
        }
        __name(evalHyperEChain, "evalHyperEChain");
        Q.fromHyperE = function(input) {
          if (typeof input !== "string") throw Error(invalidArgument + "Expected String");
          var s = input.trim();
          var negateIt = false;
          if (s[0] === "-") {
            negateIt = true;
            s = s.substring(1).trim();
          }
          if (s === "NaN" || s === "Infinity") {
            var x = new MetaNum();
            x.array = [[s === "NaN" ? NaN : Infinity]];
            x.sign = negateIt ? -1 : 1;
            return x;
          }
          var reciprocal = false;
          if (s.slice(-2) === "\u207B\xB9" && s.charAt(0) === "E") {
            reciprocal = true;
            s = s.slice(0, -2).trim();
          }
          var pos = 0, bad = false;
          function skipSpace() {
            while (pos < s.length && /\s/.test(s.charAt(pos))) pos++;
          }
          __name(skipSpace, "skipSpace");
          function parseNumber() {
            var m = /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/.exec(s.slice(pos));
            if (!m) {
              bad = true;
              return null;
            }
            pos += m[0].length;
            return new MetaNum(Number(m[0]));
          }
          __name(parseNumber, "parseNumber");
          function parseArg(depth) {
            skipSpace();
            if (s.charAt(pos) === "(") {
              pos++;
              var inner = parseExpr(depth + 1);
              skipSpace();
              if (bad || s.charAt(pos) !== ")") {
                bad = true;
                return null;
              }
              pos++;
              return inner;
            }
            return parseNumber();
          }
          __name(parseArg, "parseArg");
          function parseExpr(depth) {
            if (depth > 200) {
              bad = true;
              return null;
            }
            skipSpace();
            var es = 0;
            while (s.charAt(pos) === "E") {
              es++;
              pos++;
              skipSpace();
            }
            if (es === 0) return parseArg(depth);
            var args = [parseArg(depth)];
            skipSpace();
            while (!bad && s.charAt(pos) === "#") {
              pos++;
              args.push(parseArg(depth));
              skipSpace();
            }
            if (bad) return null;
            var value = evalHyperEChain(args);
            return es > 1 ? applyArrowLevel(value, 1, es - 1) : value;
          }
          __name(parseExpr, "parseExpr");
          var out = s.charAt(0) === "E" ? parseExpr(0) : null;
          if (out === null || bad || pos !== s.length) {
            return MetaNum.fromString((negateIt ? "-" : "") + s + (reciprocal ? "\u207B\xB9" : ""));
          }
          if (reciprocal) out = out.rec();
          return negateIt ? out.neg() : out;
        };
        function applyLetterTokens(tokens, number) {
          var value = new MetaNum(number);
          for (var i = tokens.length - 1; i >= 0; i--) {
            var name = tokens[i].token, level = [];
            for (var j = name.length - 1; j >= 1; j--) level.push(name.charCodeAt(j) - 97);
            level.push(name.charCodeAt(0) - 64);
            if (level.length + 1 > MetaNum.maxCols) return null;
            for (var times = tokens[i].rep; times > 0 && (isNumeric(value) || times === tokens[i].rep); times--) {
              value = isNumeric(value) && level[0] === 0 ? atLimitLevel(level, value) : Q._hyperopFromOrdinal(MetaNum.TEN, value, level);
            }
            if (times > 0) value = Q._applyOrdinalRows(value, level, times);
          }
          return value;
        }
        __name(applyLetterTokens, "applyLetterTokens");
        function letterValue(level, x) {
          if (!isNumeric(x)) return Q._hyperopFromOrdinal(MetaNum.TEN, x, level);
          if (level[0] === 0) return atLimitLevel(level, x);
          var height = x.toNumber(), n = Math.floor(height + 1e-12), before = level.slice();
          if (n < 1 || height - n < 1e-12) return Q._hyperopFromOrdinal(MetaNum.TEN, n < 1 ? x : new MetaNum(n), level);
          before[0]--;
          var value = letterValue(before, new MetaNum(Math.pow(10, height - n)));
          for (n--; n > 0 && isNumeric(value); n--) value = letterValue(before, value);
          if (n > 0) {
            value = letterValue(before, value);
            n--;
          }
          return n > 0 ? Q._applyOrdinalRows(value, before, n) : value;
        }
        __name(letterValue, "letterValue");
        function diagonalLevel(level, height) {
          while (height < 2 && level > 1) {
            height = Math.pow(10, height - 1);
            level--;
          }
          if (height >= 10) {
            var z = 1;
            while (height > 10) {
              height = Math.log10(height);
              z += height > 10 ? 1 : Math.log10(height);
            }
            for (var l = 3; l <= level + 1 && z > 1; l++) z = 1 + Math.log10(z);
            height = 1 + z;
            level++;
          }
          return level - 1 + Math.log(height / 2) / Math.log(5);
        }
        __name(diagonalLevel, "diagonalLevel");
        function readDisplayText(text) {
          text = text.replace(/(\d)e(?=\d[\d,]*$)/, "$1E");
          var m = text.match(/^([!@#$%&~<>?]?)((?:[A-Z][a-z]*)*)(\d[\d,]*(?:\.\d+)?)([A-Z][a-z]*)(\d[\d,]*)$/);
          if (!m || !m[1] && !m[2] && m[4].length === 1) return null;
          if (/^Aa+$/.test(m[4]) && !m[2] && (!m[1] || m[1] === "!" || Number(m[3].replace(/,/g, "")) <= 2)) return null;
          var alpha = Number(m[3].replace(/,/g, "")), beta = Number(m[5].replace(/,/g, "")), layers = "!@#$%&~<>?".indexOf(m[1]) + 1;
          if (!m[1]) layers = 0;
          if (!(alpha > 0 && isFinite(alpha) && isFinite(beta))) return null;
          function apply(name, x) {
            if (name.length === 1) return name < "E" ? null : MetaNum.TEN.arrow(name.charCodeAt(0) - 68)(x);
            var level2 = [name.charCodeAt(0) - 64];
            for (var j = 1; j < name.length; j++) level2.unshift(name.charCodeAt(j) - 97);
            return level2.length + 1 > MetaNum.maxCols ? null : letterValue(level2, x);
          }
          __name(apply, "apply");
          var limit = m[4].length > 1 && m[4].slice(-1) === "a";
          var value = m[4] === "E" ? readInner(alpha + "e" + beta) : m[4].length === 1 && alpha >= 10 ? readInner(m[3] + m[4] + m[5]) : apply(m[4], new MetaNum(Math.max(0, beta + (limit ? Math.log(alpha / 2) / Math.log(5) : Math.log10(alpha)))));
          var names = m[2].match(/[A-Z][a-z]*/g) || [];
          for (var i = names.length - 1; i >= 0 && value !== null; i--) value = apply(names[i], value);
          if (value === null || value.isNaN() || layers === 0) return value;
          var at = value.layer === 0 ? Q._arrowCoordinate(value) : null;
          var level = at === null ? Infinity : diagonalLevel(at.level, at.height);
          if (level < 10 - 1e-9) return level >= 0 ? Q._atLevel(level, layers) : null;
          value = value.clone();
          value.layer += layers;
          return value;
        }
        __name(readDisplayText, "readDisplayText");
        function atLimitLevel(level, x) {
          var at = fsCoeffs(level, x.toNumber());
          if (coeffsHaveFraction(at)) {
            var split = Q._resolveFracLevel(at, 10);
            at = split.ord;
            at[0] = (at[0] || 0) + 1;
            return Q._hyperopFromOrdinal(MetaNum.TEN, new MetaNum(2 * Math.pow(5, split.frac)), at);
          }
          return coeffsHaveOmegaPart(at) ? Q._hyperopFromOrdinal(MetaNum.TEN, MetaNum.TEN, at) : MetaNum.TEN.arrow(at[0] || 0)(10);
        }
        __name(atLimitLevel, "atLimitLevel");
        Q._atLevel = function(index, layer) {
          if (!isFinite(index)) return index > 0 && layer >= 0 ? MetaNum.POSITIVE_INFINITY.clone() : MetaNum.NaN.clone();
          var cap = Math.pow(10, Math.min(15, Math.max(2, MetaNum.maxCols - 1)));
          for (; index < 10 && layer > 0; layer--) index = Number(Math.pow(10, index).toPrecision(14));
          for (; index >= cap; layer++) index = Math.log10(index);
          if (!(index >= 0) || !(layer <= MAX_SAFE_INTEGER)) return layer > 0 && index >= 0 ? MetaNum.POSITIVE_INFINITY.clone() : MetaNum.NaN.clone();
          var whole = Math.floor(index), y = 2 * Math.pow(5, index - whole);
          var digits = String(whole).split("").reverse().map(Number);
          digits[0]++;
          var v = digits.length > 1 ? Q._hyperopFromOrdinal(MetaNum.TEN, new MetaNum(y), digits) : MetaNum.TEN.arrow(digits[0])(y);
          v = v.clone();
          v.layer += layer;
          return v;
        };
        var textDepth = 0;
        function readInner(text) {
          if (textDepth >= 100) return MetaNum.NaN.clone();
          textDepth++;
          try {
            return MetaNum.fromString(text);
          } finally {
            textDepth--;
          }
        }
        __name(readInner, "readInner");
        Q.fromString = function(input) {
          if (typeof input !== "string") throw Error(invalidArgument + "Expected String");
          if (/^\s*\{/.test(input)) {
            try {
              var parsed = JSON.parse(input);
              if (parsed && typeof parsed === "object" && parsed.array) {
                return MetaNum.fromJSON(parsed);
              }
            } catch (e) {
            }
          }
          var x = new MetaNum();
          x.array = [[0]];
          x.sign = 1;
          x.layer = 0;
          var s = input.trim();
          if (/^[-+]?0x[\da-f]*(?:,|e\+)/i.test(s)) return MetaNum.NaN.clone();
          if (s.indexOf("[") === -1) s = s.replace(/(\d),(?=\d)/g, "$1");
          if (s === "" || s === "0") {
            return x;
          }
          var negateIt = false;
          if (s[0] === "-" || s[0] === "+") {
            var signMatch = s.match(/^[-\+]+/);
            var signs = signMatch[0];
            negateIt = (signs.match(/-/g) || []).length % 2 === 1;
            s = s.substring(signMatch[0].length).trim();
            if (s === "") return MetaNum.NaN.clone();
          }
          if (s === "NaN") {
            x.array = [[NaN]];
            return x;
          }
          if (s === "Infinity") {
            x.array = [[Infinity]];
            x.sign = negateIt ? -1 : 1;
            return x;
          }
          if (s.length > 2 && s.slice(-2) === "\u207B\xB9") {
            var marked = readInner(s.slice(0, -2)).rec();
            return negateIt ? marked.neg() : marked;
          }
          var displayed = readDisplayText(s);
          if (displayed !== null) return negateIt ? displayed.neg() : displayed;
          var repeated = s.match(/^\(e\^(\d+)\)(.+)$/i);
          if (repeated) {
            var wrapped = readInner(repeated[2]), times = Number(repeated[1]);
            if (wrapped.isNaN() || !(times <= MAX_SAFE_INTEGER)) return MetaNum.NaN.clone();
            for (; times > 0 && (!(wrapped.sign === 1) || isNumeric(wrapped)); times--) wrapped = MetaNum.TEN.pow(wrapped);
            if (times > 0 && wrapped.layer === 0 && wrapped.array.length === 1) {
              wrapped.array[0][1] = (wrapped.array[0][1] || 0) + times;
              wrapped = wrapped.normalize();
            }
            return negateIt ? wrapped.neg() : wrapped;
          }
          var symbolRows = s.match(/^([!@#\$%&~<>?])\s+(\[.*)$/);
          if (symbolRows) {
            var rowsValue = MetaNum.fromString(symbolRows[2]);
            rowsValue.layer += "!@#$%&~<>?".indexOf(symbolRows[1]) + 1;
            if (negateIt) rowsValue.sign = -rowsValue.sign;
            return rowsValue.normalize();
          }
          s = s.replace(/(\d[eE])\+(?=\d)/g, "$1");
          var hMatch = s.match(/^E([0-9]+(?:\.[0-9]+)?)#([0-9]+)$/);
          if (hMatch) {
            x.array = [[Number(hMatch[1]), Number(hMatch[2])]];
            x.sign = negateIt ? -1 : 1;
            return x.normalize();
          }
          if (s.indexOf("+") > 0) {
            var sumParts = s.split("+");
            if (sumParts.length === 2 && sumParts[0] !== "" && sumParts[1] !== "" && !/[eE^}]$/.test(sumParts[0]) && !/[eE]$/.test(sumParts[1])) {
              var sumA = Q.fromString(sumParts[0].trim());
              var sumB = Q.fromString(sumParts[1].trim());
              if (!sumA.isNaN() && !sumB.isNaN()) {
                return (negateIt ? sumA.neg() : sumA).add(sumB);
              }
            }
          }
          var layerMatch = s.match(/^\u03C9\^(\d+)\s*/);
          if (layerMatch) {
            x.layer = parseInt(layerMatch[1], 10);
            s = s.substring(layerMatch[0].length).trim();
          }
          var epsMatch = s.match(/^\{(\d+(?:\.\d+)?)\}\u03B5\{(\d+)\}\s*/);
          if (epsMatch) {
            var epsN = parseInt(epsMatch[2], 10);
            var epsM = Math.floor(Number(epsMatch[1]));
            s = s.substring(epsMatch[0].length).trim();
            if (s !== "") return MetaNum.NaN.clone();
            if (epsM < 1 || epsN < 1) {
              x.array = [[0]];
              if (negateIt) x.sign = -1;
              return x;
            }
            if (epsM >= MetaNum.maxCols - 1) {
              x.layer = epsN + 1;
              x.array[0] = [10];
              x.array.push([1, epsM]);
            } else {
              x.layer = epsN;
              x.array[0] = [10];
              var epsRow = [1];
              for (var ei = 0; ei < epsM; ei++) epsRow.push(0);
              epsRow.push(1);
              x.array.push(epsRow);
            }
            if (negateIt) x.sign = -1;
            if (x.layer > 0 && x.array.length >= 2) {
              var lastRow = x.array[x.array.length - 1];
              if (lastRow.length === 3 && lastRow[1] === 0 && lastRow[lastRow.length - 1] === 1 && x.array[0].length === 1 && x.array[0][0] >= 0 && x.array[0][0] <= MetaNum.maxCols - 2) {
                var baseVal = x.array[0][0];
                lastRow = [lastRow[0]];
                for (var di = 0; di < baseVal; di++) lastRow.push(0);
                lastRow.push(1);
                x.array[x.array.length - 1] = lastRow;
                x.layer--;
              }
            }
            return x.normalize();
          }
          var omegaLetter = s.match(/^(\d[\d,]*(?:\.\d+)?)?\u03C9(\d[\d,]*(?:\.\d+)?)(?:e(\d[\d,]*))?$/i);
          if (omegaLetter) {
            var omPlain = /* @__PURE__ */ __name(function(text) {
              return text === void 0 ? "" : text.replace(/,/g, "");
            }, "omPlain");
            var omBeta = Number(omPlain(omegaLetter[2]) + (omegaLetter[3] ? "e" + omPlain(omegaLetter[3]) : ""));
            var omAlpha = omegaLetter[1] === void 0 ? 1 : Number(omPlain(omegaLetter[1]));
            if (!(omAlpha > 0 && isFinite(omAlpha) && omBeta >= 0)) return MetaNum.NaN.clone();
            var omegaValue = omBeta < 15 ? Q._atLevel(Number((Math.pow(10, omBeta) * omAlpha).toPrecision(15)), 0) : Q._atLevel(omBeta + Math.log10(omAlpha), 1);
            return negateIt ? omegaValue.neg() : omegaValue;
          }
          var epsilonText = s.match(/^(\d[\d,]*(?:\.\d+)?)?\u03B5(\d[\d,]*(?:\.\d+)?)(?:e(\d[\d,]*))?$/i);
          if (epsilonText) {
            var epsPlain = /* @__PURE__ */ __name(function(text) {
              return text === void 0 ? "" : text.replace(/,/g, "");
            }, "epsPlain");
            var epsBeta = Number(epsPlain(epsilonText[2]) + (epsilonText[3] ? "e" + epsPlain(epsilonText[3]) : ""));
            var epsAlpha = epsilonText[1] === void 0 ? 1 : Number(epsPlain(epsilonText[1])), epsWhole = Math.floor(epsBeta);
            if (epsBeta > epsWhole) {
              epsAlpha *= Math.pow(10, epsBeta - epsWhole);
              if (epsAlpha >= 10 && Number(epsPlain(epsilonText[1] || "1")) < 10) {
                epsAlpha /= 10;
                epsWhole++;
              }
            }
            var epsValue = Q._atLevel(epsAlpha, epsWhole);
            return negateIt ? epsValue.neg() : epsValue;
          }
          var epsSimpleMatch = s.match(/^\u03B5\{(\d+)\}\s*/);
          if (epsSimpleMatch) {
            x.layer = parseInt(epsSimpleMatch[1], 10);
            s = s.substring(epsSimpleMatch[0].length).trim();
            if (s !== "") return MetaNum.NaN.clone();
            if (negateIt) x.sign = -1;
            return x.normalize();
          }
          var symSimpleMatch = s.match(/^([!@#\$%&~<>?])\{(\d+(?:\.\d+)?)\}\s*$/);
          if (symSimpleMatch) {
            var SYMBOL_LAYERS = { "!": 1, "@": 2, "#": 3, "$": 4, "%": 5, "&": 6, "~": 7, "<": 8, ">": 9, "?": 10 };
            x.layer = SYMBOL_LAYERS[symSimpleMatch[1]] || 1;
            var symSimpleVal = Number(symSimpleMatch[2]);
            if (!isNaN(symSimpleVal) && isFinite(symSimpleVal)) {
              x.array[0] = [symSimpleVal];
            }
            if (negateIt) x.sign = -1;
            return x.normalize();
          }
          var symParseMatch = s.match(/^([!@#\$%&~<>?])(.*?)\{(\d+(?:\.\d+)?)\}\s*$/);
          if (symParseMatch) {
            var SYMBOL_LAYERS3 = { "!": 1, "@": 2, "#": 3, "$": 4, "%": 5, "&": 6, "~": 7, "<": 8, ">": 9, "?": 10 };
            x.layer = SYMBOL_LAYERS3[symParseMatch[1]] || 1;
            var symLetters2 = symParseMatch[2].trim();
            if (!/^(?:[A-Z][a-z]*(?:\^\d+)?\s*)*$/.test(symLetters2)) return MetaNum.NaN.clone();
            var symBase2 = Number(symParseMatch[3]);
            var symTokens2 = [];
            var symFinOps = [];
            var symTokRegex = /([A-Z][a-z]*)(?:\^(\d+))?/g;
            var symTokM;
            while ((symTokM = symTokRegex.exec(symLetters2)) !== null) {
              var tokName = symTokM[1];
              var tokCount = symTokM[2] ? parseInt(symTokM[2], 10) : 1;
              if (tokName.length === 1 && tokName[0] >= "D") {
                var finLevel = tokName.charCodeAt(0) - 68;
                if (finLevel > 0) {
                  symFinOps.push({ level: finLevel, count: tokCount });
                }
              } else {
                symTokens2.push({ name: tokName, count: tokCount });
              }
            }
            if (symTokens2.length === 0) {
              x.array[0] = [symBase2];
              if (negateIt) x.sign = -1;
              return x;
            }
            var symGroups2 = [];
            for (var ti = 0; ti < symTokens2.length; ti++) {
              if (symGroups2.length > 0 && symGroups2[symGroups2.length - 1].name === symTokens2[ti].name) {
                symGroups2[symGroups2.length - 1].count += symTokens2[ti].count;
              } else {
                symGroups2.push({ name: symTokens2[ti].name, count: symTokens2[ti].count });
              }
            }
            var symRows2 = [];
            for (var gi3 = 0; gi3 < symGroups2.length; gi3++) {
              var g3 = symGroups2[gi3];
              var gName3 = g3.name;
              var gU3 = gName3[0];
              var gUIdx3 = gU3.charCodeAt(0) - 64;
              var gLower3 = gName3.slice(1);
              var gIndices3 = [];
              for (var li3 = 0; li3 < gLower3.length; li3++) {
                gIndices3.push(gLower3.charCodeAt(li3) - 97);
              }
              var gK3 = gIndices3.length;
              var gAllZero3 = true;
              var gFirstNonZero3 = -1;
              for (var li3 = 0; li3 < gK3; li3++) {
                if (gIndices3[li3] !== 0) {
                  gAllZero3 = false;
                  if (gFirstNonZero3 === -1) gFirstNonZero3 = li3;
                }
              }
              var gLastIsA3 = gIndices3[gK3 - 1] === 0;
              var gRow3 = [g3.count];
              var gIsDiag3 = false;
              if (gAllZero3) {
                for (var li3 = 0; li3 < gK3; li3++) gRow3.push(0);
                gRow3.push(gUIdx3);
              } else if (gLastIsA3 && gFirstNonZero3 >= 0) {
                gIsDiag3 = true;
                for (var li3 = gK3 - 1; li3 >= 0; li3--) {
                  gRow3.push(gIndices3[li3]);
                }
                gRow3.push(gUIdx3);
              } else {
                for (var li3 = gK3 - 1; li3 >= 0; li3--) {
                  gRow3.push(gIndices3[li3]);
                }
                gRow3.push(gUIdx3);
              }
              symRows2.push({
                row: gRow3,
                isDiag: gIsDiag3,
                lowerIndices: gIndices3,
                level: gUIdx3
              });
            }
            symRows2.sort(function(a, b) {
              if (a.level !== b.level) return a.level - b.level;
              var maxLen = Math.max(a.lowerIndices.length, b.lowerIndices.length);
              for (var ii = 0; ii < maxLen; ii++) {
                var va = ii < a.lowerIndices.length ? a.lowerIndices[ii] : 0;
                var vb = ii < b.lowerIndices.length ? b.lowerIndices[ii] : 0;
                if (va !== vb) return va - vb;
              }
              return 0;
            });
            x.array = [[symBase2]];
            for (var fi = 0; fi < symFinOps.length; fi++) {
              var fo = symFinOps[fi];
              x.array[0][fo.level] = (x.array[0][fo.level] || 0) + fo.count;
            }
            x._oaRowData = [];
            for (var gi3 = 0; gi3 < symRows2.length; gi3++) {
              x.array.push(symRows2[gi3].row);
              x._oaRowData.push({ isDiag: symRows2[gi3].isDiag });
            }
            if (negateIt) x.sign = -1;
            if (x.layer > 0 && x.array.length >= 2) {
              var lastRow = x.array[x.array.length - 1];
              if (lastRow.length === 3 && lastRow[1] === 0 && lastRow[lastRow.length - 1] === 1 && x.array[0].length === 1 && x.array[0][0] >= 0 && x.array[0][0] <= MetaNum.maxCols - 2) {
                var baseVal = x.array[0][0];
                lastRow = [lastRow[0]];
                for (var di = 0; di < baseVal; di++) lastRow.push(0);
                lastRow.push(1);
                x.array[x.array.length - 1] = lastRow;
                x.layer--;
              }
            }
            return x.normalize();
          }
          if (s.indexOf("[") >= 0) {
            var rowsText = s.replace(/\s+/g, "");
            if (!/^\[?(?:\[[-+\d.eE,]+\],?)+\]?$/.test(rowsText) || rowsText.slice(0, 2) === "[[" !== (rowsText.slice(-2) === "]]")) return MetaNum.NaN.clone();
          }
          var bracketPattern = /\[([^\]]*)\]/g;
          var match;
          var rowIndex = 0;
          while ((match = bracketPattern.exec(s)) !== null) {
            var nums = match[1].split(",");
            var row = [];
            for (var i = 0; i < nums.length; i++) {
              var raw = nums[i].trim();
              if (raw[0] === "[") raw = raw.substring(1);
              if (raw[raw.length - 1] === "]") raw = raw.substring(0, raw.length - 1);
              var n = Number(raw);
              if (raw === "" || !isFinite(n)) return MetaNum.NaN.clone();
              row.push(n);
            }
            if (rowIndex === 0) {
              x.array[0] = row;
            } else {
              x.array.push(row);
            }
            rowIndex++;
            if (rowIndex >= MetaNum.maxRows) break;
          }
          if (rowIndex === 0) {
            var rem = s;
            var recipSlashMatch = rem.match(/^1\/(.+)$/);
            if (recipSlashMatch) {
              var recipInnerStr = recipSlashMatch[1].trim();
              var recipInner = MetaNum.fromString(recipInnerStr);
              if (recipInner.isNaN()) return recipInner;
              var recipResult = MetaNum.ONE.div(recipInner);
              if (negateIt) recipResult = recipResult.neg();
              return recipResult;
            }
            var eDashMatch = rem.match(/^E-(.+)$/);
            if (eDashMatch) {
              var eDashInnerStr = eDashMatch[1].trim();
              var eDashInner = MetaNum.fromString(eDashInnerStr);
              if (eDashInner.isNaN()) return eDashInner;
              if (eDashInner.sign < 0) {
                var absInner = eDashInner.abs();
                var ePosResult = MetaNum.pow(MetaNum.TEN, absInner);
                if (negateIt) ePosResult.sign = ePosResult.sign === 1 ? -1 : 1;
                return ePosResult.normalize();
              }
              var tetrMaxSafe = MetaNum(R.TETRATED_MAX_SAFE_INTEGER);
              var eDashResult;
              if (eDashInner.lte(tetrMaxSafe)) {
                var eApplied = MetaNum.pow(MetaNum.TEN, eDashInner);
                eDashResult = eApplied.clone();
              } else {
                eDashResult = eDashInner.clone();
              }
              eDashResult.sign = eDashResult.sign === 1 ? 2 : eDashResult.sign === -1 ? -2 : eDashResult.sign;
              if (negateIt) {
                eDashResult.sign = eDashResult.sign === 2 ? -2 : eDashResult.sign === -2 ? 2 : eDashResult.sign;
              }
              return eDashResult.normalize();
            }
            var opMatch = rem.match(/^(\d+(?:\.\d+)?(?:[eE]-?\d+)?)\s*(\^+|\{\d+\})\s*\+?([^\s^{+].*)$/);
            if (opMatch && !(opMatch[2] === "^^" && /^\d+\s*$/.test(opMatch[3]) && Number(opMatch[3]) <= 100)) {
              var opRight = readInner(opMatch[3]);
              var opLevel = opMatch[2].charAt(0) === "^" ? opMatch[2].length : Number(opMatch[2].slice(1, -1));
              if (/^-?[\d.]/.test(opMatch[3]) && !opRight.isNaN() && isFinite(opLevel)) {
                var opValue = MetaNum.fromString(opMatch[1]).arrow(opLevel)(opRight);
                return negateIt ? opValue.neg() : opValue;
              }
            }
            var nestedE = rem.match(/^(\d+(?:\.\d+)?)[eE](-?)(\d+(?:\.\d+)?[eE].+|\d{309,})$/);
            if (nestedE) {
              var nestedExp = readInner(nestedE[3]);
              if (!nestedExp.isNaN() && nestedExp.gte(MetaNum.ZERO)) {
                var nestedValue = MetaNum.TEN.pow(nestedE[2] ? nestedExp.neg() : nestedExp).mul(Number(nestedE[1]));
                return negateIt ? nestedValue.neg() : nestedValue;
              }
            }
            var tetrMatch = rem.match(/^(\d+(?:\.\d+)?)\s*\^\^\s*(\d+(?:\.\d+)?)\s*$/);
            if (tetrMatch) {
              var tetrBase = Number(tetrMatch[1]);
              var tetrHeight = Number(tetrMatch[2]);
              if (!isNaN(tetrBase) && !isNaN(tetrHeight) && isFinite(tetrHeight) && tetrHeight >= 0 && tetrHeight === Math.floor(tetrHeight)) {
                if (tetrHeight === 0) {
                  x.array = [[1]];
                } else if (tetrHeight === 1) {
                  x.array = [[tetrBase]];
                } else {
                  var tetrResult = MetaNum.pow(tetrBase, new MetaNum(tetrBase));
                  for (var ti = 3; ti <= tetrHeight; ti++) {
                    tetrResult = MetaNum.pow(tetrBase, tetrResult);
                  }
                  x.array = deepCloneArray(tetrResult.array);
                  x.sign = tetrResult.sign;
                  x.layer = tetrResult.layer;
                }
                if (negateIt) x.sign = -1;
                return x.normalize();
              }
            }
            var coeffEMatch = rem.match(/^(\d+(?:\.\d+)?)\s*[Ee]\s*(\d+(?:\.\d+)?)\s*$/);
            if (coeffEMatch) {
              var coeff = Number(coeffEMatch[1]);
              var exp = Number(coeffEMatch[2]);
              if (!isNaN(coeff) && !isNaN(exp) && isFinite(exp) && coeff > 0) {
                x.array[0] = [exp + Math.log10(coeff), 1];
                x.sign = negateIt ? -1 : 1;
                x.layer = 0;
                return x.normalize();
              }
            }
            var chainMatch = rem.match(/^((?:[A-Z][a-z]+(?:\^\d+)?\s*)*)((?:(?:[A-Z]+(?:\^\d+)?|\d+Aa\d+)\s+)+)([A-Z]*)(\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?)\s*$/);
            if (chainMatch) {
              var chainOk = true;
              var chainFin = {};
              var chainTokRe = /(\d+)Aa(\d+)|([A-Z]+)(?:\^(\d+))?/g;
              var chainTokM;
              while ((chainTokM = chainTokRe.exec(chainMatch[2])) !== null) {
                var cLevel, cCount;
                if (chainTokM[3] !== void 0) {
                  var cLetters = chainTokM[3];
                  cCount = chainTokM[4] !== void 0 ? parseInt(chainTokM[4], 10) : 1;
                  for (var cli = 0; cli < cLetters.length; cli++) {
                    var clLevel = cLetters.charCodeAt(cli) - 68;
                    if (clLevel < 1 || clLevel > 99) {
                      chainOk = false;
                      break;
                    }
                    chainFin[clLevel] = (chainFin[clLevel] || 0) + (cli === cLetters.length - 1 ? cCount : 1);
                  }
                  if (!chainOk) break;
                } else {
                  cLevel = parseInt(chainTokM[2], 10);
                  cCount = parseInt(chainTokM[1], 10);
                  if (cLevel < 1 || cLevel > MAX_SAFE_INTEGER) {
                    chainOk = false;
                    break;
                  }
                  chainFin[cLevel] = (chainFin[cLevel] || 0) + cCount;
                }
              }
              var chainCompact = chainMatch[3] || "";
              for (var cci = 0; cci < chainCompact.length && chainOk; cci++) {
                var cclLevel = chainCompact.charCodeAt(cci) - 68;
                if (cclLevel >= 1 && cclLevel <= 99) {
                  chainFin[cclLevel] = (chainFin[cclLevel] || 0) + 1;
                }
              }
              if (chainOk) {
                var chainBase = Number(chainMatch[4]);
                if (!isNaN(chainBase) && isFinite(chainBase)) {
                  x.array[0] = [chainBase];
                  Object.keys(chainFin).map(Number).sort(function(a, b) {
                    return a - b;
                  }).forEach(function(lv) {
                    if (lv < MetaNum.maxCols) x.array[0][lv] = (x.array[0][lv] || 0) + chainFin[lv];
                    else x.array.push([chainFin[lv], lv]);
                  });
                  for (var gap = 1; gap < x.array[0].length; gap++) x.array[0][gap] = x.array[0][gap] || 0;
                  var chainOrd = chainMatch[1] || "";
                  var chainOrdRe = /([A-Z][a-z]+)(?:\^(\d+))?/g;
                  var chainOrdM;
                  var chainGroups = [];
                  while ((chainOrdM = chainOrdRe.exec(chainOrd)) !== null) {
                    var ctk = chainOrdM[1];
                    var ctkCount = chainOrdM[2] !== void 0 ? parseInt(chainOrdM[2], 10) : 1;
                    if (chainGroups.length > 0 && chainGroups[chainGroups.length - 1].token === ctk) {
                      chainGroups[chainGroups.length - 1].count += ctkCount;
                    } else {
                      chainGroups.push({ token: ctk, count: ctkCount });
                    }
                  }
                  var chainRows = [];
                  for (var cgi = 0; cgi < chainGroups.length; cgi++) {
                    var cg = chainGroups[cgi];
                    var cgUIdx = cg.token.charCodeAt(0) - 64;
                    var cgLower = cg.token.slice(1);
                    var cgIndices = [];
                    for (var cili = 0; cili < cgLower.length; cili++) cgIndices.push(cgLower.charCodeAt(cili) - 97);
                    var cgK = cgIndices.length;
                    var cgAllZero = true;
                    var cgFirstNonZero = -1;
                    for (var cz = 0; cz < cgK; cz++) {
                      if (cgIndices[cz] !== 0) {
                        cgAllZero = false;
                        if (cgFirstNonZero === -1) cgFirstNonZero = cz;
                      }
                    }
                    var cgRow = [cg.count];
                    var cgIsDiag = false;
                    if (cgAllZero) {
                      for (var cz2 = 0; cz2 < cgK; cz2++) cgRow.push(0);
                      cgRow.push(cgUIdx);
                    } else {
                      if (cgIndices[cgK - 1] === 0 && cgFirstNonZero >= 0) cgIsDiag = true;
                      for (var cz3 = cgK - 1; cz3 >= 0; cz3--) cgRow.push(cgIndices[cz3]);
                      cgRow.push(cgUIdx);
                    }
                    chainRows.push({ row: cgRow, isDiag: cgIsDiag, lowerIndices: cgIndices, level: cgUIdx });
                  }
                  chainRows.sort(function(a, b) {
                    if (a.level !== b.level) return a.level - b.level;
                    var cLen = Math.max(a.lowerIndices.length, b.lowerIndices.length);
                    for (var csi = 0; csi < cLen; csi++) {
                      var csa = csi < a.lowerIndices.length ? a.lowerIndices[csi] : 0;
                      var csb = csi < b.lowerIndices.length ? b.lowerIndices[csi] : 0;
                      if (csa !== csb) return csa - csb;
                    }
                    return 0;
                  });
                  x._oaRowData = [];
                  for (var cri = 0; cri < chainRows.length; cri++) {
                    x.array.push(chainRows[cri].row);
                    x._oaRowData.push({ isDiag: chainRows[cri].isDiag });
                  }
                  if (negateIt) x.sign = -1;
                  return x.normalize();
                }
              }
            }
            var aaMatch = rem.match(/^(\d+)Aa(\d+(?:\.\d+)?)$/i);
            if (aaMatch) {
              var aaCount = Number(aaMatch[1]);
              var aaN = Number(aaMatch[2]);
              if (!isNaN(aaN) && isFinite(aaN) && aaN >= 0 && isFinite(aaCount) && aaCount >= 1) {
                var aaVal = MetaNum.TEN.clone().arrow(aaN + 1)(aaCount);
                if (negateIt) aaVal.sign = -1;
                return aaVal;
              }
            }
            var aaBareMatch = rem.match(/^Aa(\d+(?:\.\d+)?)$/i);
            if (aaBareMatch) {
              var abN = Number(aaBareMatch[1]);
              if (isFinite(abN) && abN >= 0) {
                var abVal;
                if (abN < 1) abVal = MetaNum.TEN.clone().arrow(1)(2 * Math.pow(5, abN));
                else abVal = MetaNum.TEN.clone().arrow(abN)(MetaNum.TEN.clone());
                if (negateIt) abVal.sign = -1;
                return abVal;
              }
            }
            var stackedSym = rem.match(/^([!@#\$%&~<>?])([!@#\$%&~<>?]+\S*)$/);
            if (stackedSym) {
              var innerS = Q.fromString(stackedSym[2]);
              innerS.layer = (innerS.layer || 0) + 1;
              if (negateIt) innerS.sign = -1;
              return innerS.normalize();
            }
            var bangAaMatch = rem.match(/^!Aa(\d+\.\d+)$/);
            if (bangAaMatch) {
              var baA = Number(bangAaMatch[1]);
              if (isFinite(baA) && baA >= MetaNum.maxCols - 1) {
                var baUp = bangAaInteger(baA, 0);
                if (negateIt) baUp.sign = -1;
                return baUp;
              }
              if (isFinite(baA) && baA > 0) {
                var baN = Math.max(1, Math.floor(baA));
                var baTok = "A" + new Array(baN + 1).join("a");
                var baVal = Q.fromString(baTok + String(baA));
                if (negateIt) baVal.sign = -1;
                return baVal;
              }
            }
            var aaBinMatch = rem.match(/^!(\d+(?:\.\d+)?)Aa(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
            if (aaBinMatch) {
              var aaMant = Number(aaBinMatch[1]);
              var aaBeta = Number(aaBinMatch[2]);
              var aaSkipLegacy = aaMant === 1 && aaBinMatch[1].indexOf(".") >= 0;
              if (!aaSkipLegacy && isFinite(aaMant) && aaMant > 0 && isFinite(aaBeta) && aaBeta >= 0) {
                var aaX = aaBeta + Math.log(aaMant / 2) / Math.log(5);
                if (aaX >= 1 && aaX === Math.floor(aaX) || aaX >= MetaNum.maxCols - 1) {
                  var anVal = bangAaInteger(aaX, 0);
                  anVal.sign = 1;
                  if (negateIt) anVal.sign = -1;
                  return anVal;
                }
                var aaK = Math.max(1, Math.floor(aaX));
                var aaVal = new MetaNum();
                if (aaX >= 1) {
                  var aaRow = [1];
                  for (var ai = 0; ai < aaK; ai++) aaRow.push(0);
                  aaRow.push(1);
                  aaVal.array = [[aaX], aaRow];
                  aaVal.layer = 0;
                } else {
                  aaVal.array = [[aaX], [1, 0, 1]];
                  aaVal.layer = 0;
                }
                aaVal.sign = 1;
                aaVal.normalize();
                if (negateIt) aaVal.sign = -1;
                return aaVal;
              }
            }
            var aaDeepMatch = rem.match(/^([!@#\$%&~<>?]?)(\d+(?:\.\d+)?)A(a{2,})(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
            if (aaDeepMatch) {
              var adSym = aaDeepMatch[1] || "";
              var adAlpha = Number(aaDeepMatch[2]);
              var adDepth = aaDeepMatch[3].length;
              var adBeta = Number(aaDeepMatch[4]);
              if (isFinite(adAlpha) && adAlpha > 0 && isFinite(adBeta)) {
                var adX = adBeta + Math.log(adAlpha / 2) / Math.log(5);
                var adVal = Q.fromString(adSym + "A" + new Array(adDepth + 1).join("a") + String(adX));
                if (negateIt) adVal.sign = -1;
                return adVal;
              }
            }
            var diagBinMatch = rem.match(/^([!@#\$%&~<>?]?)(\d+\.\d+)([A-Z][a-z]+)(\d[\d,]*)\s*$/);
            if (diagBinMatch) {
              var dbSym = diagBinMatch[1];
              var dbMant = Number(diagBinMatch[2]);
              var dbTok = diagBinMatch[3];
              var dbBeta = Number(String(diagBinMatch[4]).replace(/,/g, ""));
              if (isFinite(dbMant) && isFinite(dbBeta) && dbTok[dbTok.length - 1] === "a" && dbMant >= 2 && dbMant < 10) {
                var dbVal;
                if (Math.abs(dbMant - 2) < 1e-9) {
                  dbVal = Q.fromString(dbSym + dbTok + String(dbBeta));
                } else if (dbTok === "Aa" && !dbSym && dbBeta >= 2 && dbBeta < MetaNum.maxCols - 1) {
                  dbVal = MetaNum.TEN.arrow(dbBeta + 1)(dbMant);
                } else {
                  dbVal = new MetaNum({ sign: 1, layer: 0, array: [[1], [dbMant, dbBeta]] });
                  dbVal.normalize();
                  if (dbSym) {
                    dbVal.layer = "!@#$%&~<>?".indexOf(dbSym) + 1;
                    dbVal.normalize();
                  }
                }
                if (negateIt) dbVal.sign = -1;
                return dbVal;
              }
            }
            rem = rem.replace(/^([!@#\$%&~<>?]?)1\.0+(?=[A-Z])/, "$1");
            var symSingleMatch = rem.match(/^([!@#\$%&~<>?])([A-Z])(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
            if (symSingleMatch) {
              var ssShown = symSingleMatch[2] === "E" ? null : readDisplayText(symSingleMatch[1] + "1" + symSingleMatch[2] + symSingleMatch[3]);
              if (ssShown) return negateIt ? ssShown.neg() : ssShown;
              var ssVal = Q.fromString(symSingleMatch[2] + symSingleMatch[3]);
              ssVal.layer = (ssVal.layer || 0) + ("!@#$%&~<>?".indexOf(symSingleMatch[1]) + 1);
              if (negateIt) ssVal.sign = -1;
              return ssVal;
            }
            var alphaSingleMatch = rem.match(/^(\d+(?:\.\d+)?)([F-Z])(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
            var alphaSingleSymMatch = rem.match(/^([!@#\$%&~<>?])(\d+(?:\.\d+)?)([F-Z])(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
            if (alphaSingleMatch || alphaSingleSymMatch) {
              var alsSym = alphaSingleSymMatch ? alphaSingleSymMatch[1] : "";
              var alsAlpha = Number(alphaSingleSymMatch ? alphaSingleSymMatch[2] : alphaSingleMatch[1]);
              var alsLetter = alphaSingleSymMatch ? alphaSingleSymMatch[3] : alphaSingleMatch[2];
              var alsBeta = Number(alphaSingleSymMatch ? alphaSingleSymMatch[4] : alphaSingleMatch[3]);
              if (isFinite(alsAlpha) && alsAlpha > 0 && isFinite(alsBeta)) {
                if (alsAlpha > 10 && alsBeta === Math.floor(alsBeta)) {
                  var alsRow = [alsAlpha];
                  while (alsRow.length < alsLetter.charCodeAt(0) - 68) alsRow.push(0);
                  alsRow[alsLetter.charCodeAt(0) - 69] = alsBeta;
                  var alsTall = MetaNum.fromArray([alsRow], 1, alsSym ? "!@#$%&~<>?".indexOf(alsSym) + 1 : 0);
                  return negateIt ? alsTall.neg() : alsTall;
                }
                var alsVal = Q.fromString(alsLetter + String(alsBeta + Math.log10(alsAlpha)));
                if (alsSym) {
                  alsVal.layer = (alsVal.layer || 0) + ("!@#$%&~<>?".indexOf(alsSym) + 1);
                }
                if (negateIt) alsVal.sign = -1;
                return alsVal;
              }
            }
            var aaSymMatch = rem.match(/^([!@#\$%&~<>?])(2(?:\.0+)?)?Aa(\d+(?:\.\d+)?)$/);
            if (aaSymMatch) {
              var asIdx = "!@#$%&~<>?".indexOf(aaSymMatch[1]);
              var asN = Number(aaSymMatch[3]);
              if (asIdx >= 0 && isFinite(asN) && asN >= 1 && (asN === Math.floor(asN) || asN >= MetaNum.maxCols - 1)) {
                var asVal = bangAaInteger(asN, asIdx);
                asVal.sign = 1;
                if (negateIt) asVal.sign = -1;
                return asVal;
              }
            }
            var symMantVal = null;
            var symMantStrip = rem.match(/^([!@#\$%&~<>?])(\d+(?:\.\d+)?)((?:[A-Z][a-z]+)+)([A-Z]+)(\d+(?:\.\d+)?)\s*$/);
            if (symMantStrip) {
              symMantVal = Number(symMantStrip[2]);
              rem = symMantStrip[1] + symMantStrip[3] + symMantStrip[4] + symMantStrip[5];
            }
            var symPrefixMatch = rem.match(/^([!@#\$%&~<>?])((?:[A-Z][a-z]+(?:\^\d+)?\s*)+)([A-Z]*)((?:\d+(?:\.\d+)?(?:[Ee]\d+)?))\s*$/);
            if (symPrefixMatch) {
              var SYMBOL_LAYERS_P = { "!": 1, "@": 2, "#": 3, "$": 4, "%": 5, "&": 6, "~": 7, "<": 8, ">": 9, "?": 10 };
              x.layer = SYMBOL_LAYERS_P[symPrefixMatch[1]] || 1;
              rem = symPrefixMatch[2] + (symPrefixMatch[3] || "") + symPrefixMatch[4];
            }
            var oaMatch = rem.match(/^((?:[A-Z][a-z]+(?:\^\d+)?\s*)+)([A-Z]*)((?:\d+(?:\.\d+)?(?:[Ee]\d+)?))$/);
            if (oaMatch) {
              var oaFullPrefix = oaMatch[1];
              var oaFinOps = oaMatch[2];
              var oaN = Number(oaMatch[3]);
              if (!isNaN(oaN) && isFinite(oaN) && oaN >= 0) {
                var oaTokens = [];
                var oaTokenRegex = /[A-Z][a-z]+(?:\^(\d+))?/g;
                var oaTm;
                while ((oaTm = oaTokenRegex.exec(oaFullPrefix)) !== null) {
                  oaTokens.push({ token: oaTm[0].split("^")[0], rep: oaTm[1] ? Number(oaTm[1]) : 1 });
                }
                var oaFull = oaTokens.filter(function(t, i2) {
                  return i2 === 0 || t.token !== oaTokens[i2 - 1].token;
                }).length >= MetaNum.maxRows - 1;
                var oaValue = !oaFinOps && !oaFull && x.layer === 0 && symMantVal === null ? applyLetterTokens(oaTokens, oaN) : null;
                if (oaValue !== null) return negateIt ? oaValue.neg() : oaValue;
                var oaGroups = [];
                for (var ti = 0; ti < oaTokens.length; ti++) {
                  var ot = oaTokens[ti];
                  if (oaGroups.length > 0 && oaGroups[oaGroups.length - 1].token === ot.token) {
                    oaGroups[oaGroups.length - 1].count += ot.rep;
                  } else {
                    oaGroups.push({ token: ot.token, count: ot.rep });
                  }
                }
                var oaRows = [];
                for (var gi = 0; gi < oaGroups.length; gi++) {
                  var g = oaGroups[gi];
                  var gU = g.token[0];
                  var gUIdx = gU.charCodeAt(0) - 64;
                  var gLower = g.token.slice(1);
                  var gIndices = [];
                  for (var li = 0; li < gLower.length; li++) {
                    gIndices.push(gLower.charCodeAt(li) - 97);
                  }
                  var gK = gIndices.length;
                  var gAllZero = true;
                  var gFirstNonZero = -1;
                  for (var li = 0; li < gK; li++) {
                    if (gIndices[li] !== 0) {
                      gAllZero = false;
                      if (gFirstNonZero === -1) gFirstNonZero = li;
                    }
                  }
                  var gLastIsA = gIndices[gK - 1] === 0;
                  var gRow = [g.count];
                  var gIsDiag = false;
                  if (gAllZero) {
                    for (var li = 0; li < gK; li++) gRow.push(0);
                    gRow.push(gUIdx);
                  } else if (gLastIsA && gFirstNonZero >= 0) {
                    gIsDiag = true;
                    for (var li = gK - 1; li >= 0; li--) {
                      gRow.push(gIndices[li]);
                    }
                    gRow.push(gUIdx);
                  } else {
                    for (var li = gK - 1; li >= 0; li--) {
                      gRow.push(gIndices[li]);
                    }
                    gRow.push(gUIdx);
                  }
                  oaRows.push({
                    row: gRow,
                    isDiag: gIsDiag,
                    lowerIndices: gIndices,
                    level: gUIdx
                  });
                }
                oaRows.sort(function(a, b) {
                  if (a.level !== b.level) return a.level - b.level;
                  var maxLen = Math.max(a.lowerIndices.length, b.lowerIndices.length);
                  for (var i2 = 0; i2 < maxLen; i2++) {
                    var va = i2 < a.lowerIndices.length ? a.lowerIndices[i2] : 0;
                    var vb = i2 < b.lowerIndices.length ? b.lowerIndices[i2] : 0;
                    if (va !== vb) return va - vb;
                  }
                  return 0;
                });
                x.array = [[oaN]];
                if (oaFinOps) {
                  for (var fi = 0; fi < oaFinOps.length; fi++) {
                    var finLevel = oaFinOps.charCodeAt(fi) - 68;
                    if (finLevel > 0) {
                      x.array[0][finLevel] = (x.array[0][finLevel] || 0) + 1;
                    }
                  }
                  if (symMantVal !== null && isFinite(symMantVal) && symMantVal > 0) {
                    x.array[0][0] = (x.array[0][0] || 0) + Math.log(symMantVal / 2) / Math.log(5);
                  }
                }
                x._oaRowData = [];
                for (var gi = 0; gi < oaRows.length; gi++) {
                  x.array.push(oaRows[gi].row);
                  x._oaRowData.push({ isDiag: oaRows[gi].isDiag });
                }
                if (negateIt) x.sign = -1;
                if (x.layer > 0 && x.array.length >= 2) {
                  var lastRow = x.array[x.array.length - 1];
                  if (lastRow.length === 3 && lastRow[1] === 0 && lastRow[lastRow.length - 1] === 1 && x.array[0].length === 1 && x.array[0][0] >= 0 && x.array[0][0] <= MetaNum.maxCols - 2) {
                    var baseVal = x.array[0][0];
                    lastRow = [lastRow[0]];
                    for (var di = 0; di < baseVal; di++) lastRow.push(0);
                    lastRow.push(1);
                    x.array[x.array.length - 1] = lastRow;
                    x.layer--;
                  }
                }
                return x.normalize();
              }
            }
            if (/^[A-Z]+/i.test(rem)) {
              var prefixMatch = rem.match(/^([A-Z]+)/i);
              var prefix = prefixMatch[0].toUpperCase();
              rem = rem.substring(prefixMatch[0].length).trim();
              if (!/^(?:[E-Z]|e)+$/.test(prefixMatch[0]) || rem === "") return MetaNum.NaN.clone();
              if (/[^Z]/.test(prefix) && prefix.split("").some(function(l, i2) {
                return i2 > 0 && l > prefix[i2 - 1];
              })) {
                var inOrder = readInner(rem);
                for (var oi = prefix.length - 1; oi >= 0; oi--) inOrder = MetaNum.TEN.arrow(prefix.charCodeAt(oi) - 68)(inOrder);
                return negateIt ? inOrder.neg() : inOrder;
              }
              var val = Number(rem);
              if (!isNaN(val) && isFinite(val)) {
                var counts = {};
                var maxIdx = 0;
                for (var i = 0; i < prefix.length; i++) {
                  var letterPos = prefix.charCodeAt(i) - 64;
                  if (letterPos >= 5) {
                    var idx = letterPos - 4;
                    counts[idx] = (counts[idx] || 0) + 1;
                    maxIdx = Math.max(maxIdx, idx);
                  }
                }
                x.array[0] = [val];
                var eCount = counts[1] || 0;
                var fCount = counts[2] || 0;
                if (maxIdx >= 2 && val < 0) {
                  if (prefix === "F" && val === -1) return MetaNum.ZERO.clone();
                  return MetaNum.NaN.clone();
                }
                if (fCount > 0 && eCount === 0 && fCount === 1 && maxIdx === 2 && val >= 0 && val === Math.floor(val)) {
                  if (val === 0) {
                    x.array = [[1]];
                  } else if (val === 1) {
                    x.array = [[10]];
                  } else {
                    x.array[0] = [1e10, val - 2];
                  }
                } else if (maxIdx === 1) {
                  x.array[0][1] = eCount;
                } else {
                  for (var idx = 1; idx <= maxIdx; idx++) {
                    x.array[0][idx] = counts[idx] || 0;
                  }
                }
                if (negateIt) x.sign = -1;
                return x.normalize();
              }
              var sciRest = rem.match(/^([\d.]+)[Ee](-?\d+)\s*$/);
              if (sciRest) {
                var sciMantR = Number(sciRest[1]);
                var sciExpR = Number(sciRest[2]);
                if (!isNaN(sciMantR) && isFinite(sciMantR) && isFinite(sciExpR) && sciMantR > 0) {
                  var logValR = Math.log10(sciMantR) + sciExpR;
                  var countsR = {};
                  var maxIdxR = 0;
                  for (var ri = 0; ri < prefix.length; ri++) {
                    var letterPosR = prefix.charCodeAt(ri) - 64;
                    if (letterPosR >= 5) {
                      var idxR = letterPosR - 4;
                      countsR[idxR] = (countsR[idxR] || 0) + 1;
                      maxIdxR = Math.max(maxIdxR, idxR);
                    }
                  }
                  if (maxIdxR === 1) {
                    x.array[0] = [logValR, (countsR[1] || 0) + 1];
                  } else {
                    x.array[0] = [logValR, 1];
                    for (var idx3 = 1; idx3 <= maxIdxR; idx3++) {
                      x.array[0][idx3] = (x.array[0][idx3] || 0) + (countsR[idx3] || 0);
                    }
                  }
                  if (negateIt) x.sign = -1;
                  return x.normalize();
                }
              }
              if (rem.length > 300 && /^\d*(?:\.\d*)?$/.test(rem)) {
                var longArg = MetaNum.fromString(rem);
                for (var li2 = prefix.length - 1; li2 >= 0; li2--) {
                  var longLevel = prefix.charCodeAt(li2) - 68;
                  if (longLevel >= 1) longArg = MetaNum.TEN.arrow(longLevel)(longArg);
                }
                return negateIt ? longArg.neg() : longArg;
              }
            }
            var sciExtreme = rem.match(/^([\d.]+)[Ee](-?\d+)\s*$/);
            if (sciExtreme) {
              var sciMant = Number(sciExtreme[1]);
              var sciExp = Number(sciExtreme[2]);
              if (!isNaN(sciMant) && isFinite(sciMant) && isFinite(sciExp) && sciMant > 0) {
                var logVal = Math.log10(sciMant) + sciExp;
                if (logVal < -308) {
                  x.array[0][0] = -logVal;
                  x.array[0][1] = 1;
                  x.sign = negateIt ? -2 : 2;
                  return x.normalize();
                } else if (logVal > 308) {
                  x.array[0][0] = logVal;
                  x.array[0][1] = 1;
                  if (negateIt) x.sign = -1;
                  return x.normalize();
                }
              }
            }
            if (rem.length > 300 && /^\d*(?:\.\d*)?$/.test(rem)) {
              var point = rem.indexOf(".");
              var whole = (point < 0 ? rem : rem.slice(0, point)).replace(/^0+/, "");
              var decimals = point < 0 ? "" : rem.slice(point + 1);
              var first = decimals.search(/[1-9]/);
              if (whole.length > 308) {
                return MetaNum.fromString((negateIt ? "-" : "") + whole.charAt(0) + "." + whole.slice(1, 20) + "e" + (whole.length - 1));
              }
              if (whole === "" && first >= 300) {
                return MetaNum.fromString((negateIt ? "-" : "") + decimals.charAt(first) + "." + (decimals.slice(first + 1, first + 20) || "0") + "e-" + (first + 1));
              }
            }
            var num = Number(rem);
            if (!isNaN(num) && isFinite(num)) {
              x.array[0][0] = num;
            } else {
              return MetaNum.NaN.clone();
            }
          }
          if (negateIt) x.sign = -1;
          return x.normalize();
        };
        var readString = Q.fromString;
        Q.fromString = function(input) {
          return canonicalizeResult(readString(input));
        };
        ["iterate", "itermult", "cuboiter", "iteraperiate", "expoiter", "trioterate", "trixxate", "aperixxate", "epsilonate"].forEach(function(name) {
          var marker = P[name];
          if (typeof marker !== "function") return;
          var withBase = /* @__PURE__ */ __name(function(y) {
            var r = marker.apply(this, arguments);
            return (this.array.length > 1 || this.layer > 0) && this.sign === 1 && r.lt(this) && new MetaNum(y).gte(MetaNum.ONE) ? this.clone() : r;
          }, "withBase");
          Object.keys(P).forEach(function(key) {
            if (P[key] === marker) P[key] = withBase;
          });
        });
        Q._buildOrdinalCoeffs = function(args) {
          var coeffs = [];
          var hugeArgs = [];
          for (var i = 2; i < args.length; i++) {
            var arg = args[i];
            var eff = Infinity;
            if (arg.layer === 0 && arg.array.length === 1) {
              eff = metaFiniteCount(arg);
            }
            if (!(eff <= MAX_SAFE_INTEGER)) {
              hugeArgs.push(arg.clone());
              coeffs.push(Infinity);
            } else {
              coeffs.push(i === 2 ? Math.max(0, Math.floor(eff)) : Math.max(0, Math.floor(eff) - 1));
            }
          }
          return { coeffs, hugeArgs };
        };
        Q._beafOrdinal = function(a, b, coeffs, hugeArgs) {
          a = new MetaNum(a);
          b = new MetaNum(b);
          var iHuge = -1;
          for (var i = coeffs.length - 1; i >= 0; i--) {
            if (!(coeffs[i] <= MAX_SAFE_INTEGER)) {
              iHuge = i;
              break;
            }
          }
          if (iHuge < 0) {
            var cf = trimCoeffs(coeffs.map(function(c) {
              return Math.max(0, Math.floor(c));
            }));
            if (cf.length === 0) return a.pow(b);
            if (!coeffsHaveOmegaPart(cf)) return a.arrow(cf[0])(b);
            return Q._applyExpansionTruncation(Q._ordinalHyperop(a, b, cf));
          }
          var cf = coeffs.slice();
          for (var j = 0; j <= iHuge; j++) cf[j] = 0;
          while (cf.length <= iHuge + 1) cf.push(0);
          cf[iHuge + 1] = (cf[iHuge + 1] || 0) + 1;
          cf = trimCoeffs(cf);
          var anchor = a.max(b);
          for (var j = 0; j < (hugeArgs || []).length; j++) anchor = anchor.max(hugeArgs[j]);
          return Q._applyExpansionTruncation(Q._applyOrdinalRows(anchor, cf, 1));
        };
        Q._hyperArgument = function(v, level) {
          var r0 = v.array[0], rows = v.array;
          if (v.sign !== 1 || v.layer !== 0 || !(level >= 1) || r0.length > level || !isFinite(r0[0])) return null;
          for (var i = 1; i < rows.length; i++) if (rows[i].length !== 2 || rows[i][1] >= level) return null;
          var x = Math.log10(r0[0]), k = 1;
          for (i = 1; i < r0.length; i++) if (k < level) {
            k++;
            x = r0[i] + (x >= 1 ? 1 + plainHyperArgument(x, k) : x);
          }
          for (i = 1; i < rows.length; i++) {
            x = hyperArgumentUp(x, k, rows[i][1]);
            k = rows[i][1] + 1;
            x = rows[i][0] + (x >= 1 ? 1 + plainHyperArgument(x, k) : x);
          }
          return hyperArgumentUp(x, k, level);
        };
        function hyperArgumentUp(x, k, level) {
          while (k < level && x > 1) x = 1 + plainHyperArgument(x, ++k);
          return x;
        }
        __name(hyperArgumentUp, "hyperArgumentUp");
        function plainHyperArgument(b, level) {
          return b < 10 ? Math.log10(b) : hyperArgumentUp(Math.log10(b), 1, level);
        }
        __name(plainHyperArgument, "plainHyperArgument");
        var HARDY_EXACT_BOUND = 50;
        function hardyPositive(x) {
          if (x.layer !== 0 || x.array.length !== 1 || x.array[0].length !== 1 || x.sign !== 1) return x.gt(MetaNum.ZERO);
          return x.array[0][0] > 0;
        }
        __name(hardyPositive, "hardyPositive");
        function hardyZero(x) {
          if (x.layer !== 0 || x.array.length !== 1 || x.array[0].length !== 1 || x.sign !== 1) return x.eq(MetaNum.ZERO);
          return x.array[0][0] === 0;
        }
        __name(hardyZero, "hardyZero");
        Q._repeatArrow = function(n, k, times) {
          var rows = n.array, top = rows[rows.length - 1];
          if (times === Infinity && n.isFinite()) return MetaNum.POSITIVE_INFINITY.clone();
          if (!(times > 0) || !n.isFinite() || n.layer > 0 || rows.length > 1 && top.length > 2) return n.clone();
          for (; times > 0; times--) {
            n = MetaNum.TEN.arrow(k)(n).clone();
            rows = n.array;
            top = rows[rows.length - 1];
            if (n.layer > 0 || rows.length > 1 && top.length > 2) return n;
            var level = rows.length > 1 ? top[1] : top.length - 1;
            if (level > k) return n;
            if (level === k) {
              top[rows.length > 1 ? 0 : k] += times - 1;
              return n.normalize();
            }
          }
          return n;
        };
        Q._hardyH = function(coeffs, nArg) {
          _skipCanon++;
          try {
            let MN = function(v) {
              return v instanceof MetaNum ? v.clone() : new MetaNum(v || 0);
            }, nIsSmallPlain = function() {
              if (n.layer !== 0 || n.array.length !== 1) return false;
              var nv = n.toNumber();
              return isFinite(nv) && nv === Math.floor(nv) && Math.abs(nv) <= HARDY_EXACT_BOUND;
            };
            __name(MN, "MN");
            __name(nIsSmallPlain, "nIsSmallPlain");
            var c = [];
            for (var i0 = 0; i0 < coeffs.length; i0++) c.push(MN(coeffs[i0]));
            var n = MN(nArg);
            var guard2 = 2e5;
            while (--guard2 >= 0) {
              while (c.length > 0 && hardyZero(c[c.length - 1])) c.pop();
              if (c.length === 0) return n;
              if (c.length === 1) return n.add(c[0]);
              if (hardyPositive(c[0])) {
                n = n.add(c[0]);
                c[0] = MetaNum.ZERO.clone();
                continue;
              }
              var j = 1;
              while (j < c.length && !hardyPositive(c[j])) j++;
              if (j === 1) {
                var nWf = n.mul(new MetaNum(2).pow(c[1]));
                var beta = [MetaNum.ZERO.clone(), MetaNum.ZERO.clone()];
                for (var k = 2; k < c.length; k++) beta.push(c[k]);
                c = beta;
                n = nWf;
                continue;
              }
              if (j >= c.length) return n;
              var cjN = c[j].toNumber();
              if (isFinite(cjN) && cjN > 0 && cjN < 1 && j >= 2) {
                c[j] = MetaNum.ZERO.clone();
                c[j - 1] = n.mul(new MetaNum(Number(cjN.toPrecision(15))));
                continue;
              }
              if (c[j].gt(HARDY_EXACT_BOUND) && isNumeric(c[j]) && c[j].sign === 1) {
                if (n.layer === 0 && n.array.length === 1 && (n.array[0].length === 1 || j === 2 && n.array[0].length === 2 && n.log10().lt(1e14))) {
                  c[j] = c[j].sub(MetaNum.ONE);
                  c[j - 1] = n.clone();
                  continue;
                }
                n = Q._repeatArrow(n, j - 1, Math.floor(c[j].toNumber()));
                c[j] = MetaNum.ZERO.clone();
                continue;
              }
              if (c[j].gt(HARDY_EXACT_BOUND)) {
                var nCol, r0c = c[j].array[0];
                if (j >= 3 && j < MetaNum.maxCols && c[j].sign === 1 && c[j].layer === 0 && c[j].array.length === 1 && r0c.length >= 3 && r0c.length <= j + 1) {
                  nCol = c[j].clone();
                  while (nCol.array[0].length <= j) nCol.array[0].push(0);
                  nCol.array[0][j]++;
                  nCol.normalize();
                } else nCol = new MetaNum(2).arrow(j)(c[j]);
                var beta2 = [MetaNum.ZERO.clone()];
                for (var k2 = 0; k2 < j; k2++) beta2.push(MetaNum.ZERO.clone());
                for (var k3 = j + 1; k3 < c.length; k3++) beta2.push(c[k3]);
                c = beta2;
                n = nCol;
                continue;
              }
              c[j] = c[j].sub(MetaNum.ONE);
              c[j - 1] = n.clone();
            }
            return n;
          } finally {
            _skipCanon--;
          }
        };
        var omegaPowers = {}, omegaPowersFor = "";
        Q._hardyOmegaPower = function(n1) {
          var n1Num = n1.layer === 0 && n1.array.length === 1 && n1.array[0].length === 1 ? n1.toNumber() : Infinity;
          if (n1Num <= 20 && n1Num >= 2 && n1Num === Math.floor(n1Num)) {
            var limits = MetaNum.maxCols + "," + MetaNum.maxRows + "," + MetaNum.maxOps;
            if (omegaPowersFor !== limits) {
              omegaPowers = {};
              omegaPowersFor = limits;
            }
            if (!omegaPowers[n1Num]) omegaPowers[n1Num] = Q._hardyOmegaPowerOf(n1, n1Num);
            return omegaPowers[n1Num].clone();
          }
          return Q._hardyOmegaPowerOf(n1, n1Num);
        };
        Q._hardyOmegaPowerOf = function(n1, n1Num) {
          if (isFinite(n1Num) && n1Num >= 2) {
            var kFit = Math.floor(n1Num);
            if (kFit <= MetaNum.maxCols + 1) {
              var ec = [];
              for (var zi = 0; zi < kFit; zi++) ec.push(0);
              ec.push(1);
              return Q._hardyH(ec, n1);
            }
            return MetaNum.TEN.arrow(kFit - 1)(n1.add(1));
          }
          return Q._applyOrdinalRows(n1, [0, 1], 1);
        };
        Q._hardyDigitsOfPowForm = function(r0) {
          var parts = Q._hardyDigitParts(r0);
          return parts === null ? null : parts[0] + "0".repeat(parts[1]);
        };
        Q._hardyDigitParts = function(r0) {
          if (!r0 || r0.length !== 2 || r0[1] !== 1 || !isFinite(r0[0])) return null;
          if (r0[0] >= 1e10) return null;
          var exN = Math.floor(r0[0]);
          if (exN < 0 || exN > 1e6) return null;
          var mantN = Math.pow(10, r0[0] - exN);
          if (!isFinite(mantN)) return null;
          if (mantN > 0) mantN = Number(mantN.toPrecision(12));
          if (mantN >= 10 - 1e-9) {
            mantN /= 10;
            exN += 1;
          }
          var digN = String(mantN).replace(".", "");
          var zeroN = exN - (digN.length - 1);
          if (zeroN < 0) return null;
          return [digN, zeroN];
        };
        Q._hardyBaseR0 = function() {
          return Q._hardyOmegaPower(MetaNum.TEN.clone()).array[0].slice();
        };
        Q._hardyKeepBase = function(v) {
          var r0 = v.array[0];
          if (r0 && r0.length === 1 && r0[0] === 10) v.array[0] = Q._hardyBaseR0();
          return v;
        };
        Q.hardy = function(n, base) {
          var b = hardyBase(base);
          if (b === 10) return Q._hardyDecimal(n);
          return Q._hardyBased(n, b);
        };
        function hardyBase(base) {
          if (base === void 0 || base === null) return 10;
          var b = base instanceof MetaNum ? base.toNumber() : base;
          if (typeof b !== "number" || !isFinite(b) || b !== Math.floor(b) || b < 2 || b > 1e3) {
            throw Error(metaNumError + "hardy: base must be an integer in [2, 1000]");
          }
          return b;
        }
        __name(hardyBase, "hardyBase");
        Q.fgh = function(x, y) {
          var b = hardyBase(y);
          x = new MetaNum(x);
          if (x.isNaN() || x.lt(MetaNum.ZERO)) return MetaNum.NaN.clone();
          if (x.isint() && x.layer === 0 && x.array.length === 1 && x.array[0].length === 1) {
            var xi = x.toNumber();
            if (xi === 0) return new MetaNum(b + 1);
            if (xi < MetaNum.maxCols) {
              var coeffs = new Array(xi + 1);
              for (var i = 0; i < xi; i++) coeffs[i] = 0;
              coeffs[xi] = 1;
              return Q._hardyH(coeffs, new MetaNum(b));
            }
            if (Math.pow(b, xi) > MAX_SAFE_INTEGER) {
              return MetaNum.TEN.arrow(xi - 1)(b + 1);
            }
          }
          var arg = new MetaNum(b).pow(x);
          return Q._hardyBased(arg, b);
        };
        function hardyBaseCoeffs(decStr, b) {
          if (b === 10) {
            var c10 = [];
            for (var i = decStr.length - 1; i >= 0; i--) c10.push(decStr.charCodeAt(i) - 48);
            return c10;
          }
          var coeffs = [];
          var cur = decStr.replace(/^0+/, "");
          if (cur === "") cur = "0";
          var guard = 0;
          while (cur !== "0") {
            if (++guard > 1e5 || coeffs.length > 1e5) return null;
            var q = "";
            var rem = 0;
            for (var i = 0; i < cur.length; i++) {
              var acc = rem * 10 + (cur.charCodeAt(i) - 48);
              var d = Math.floor(acc / b);
              rem = acc - d * b;
              q += String.fromCharCode(48 + d);
            }
            cur = q.replace(/^0+/, "") || "0";
            coeffs.push(rem);
          }
          return coeffs;
        }
        __name(hardyBaseCoeffs, "hardyBaseCoeffs");
        Q._hardyBased = function(n, b) {
          var rawNum = typeof n === "number" ? n : typeof n === "string" ? Number(n) : null;
          if (typeof n === "string" && n.indexOf("+") > 0) {
            var plusParts = n.split("+");
            if (plusParts.length === 2 && plusParts[0] !== "" && plusParts[1] !== "" && !/[eE]$/.test(plusParts[0]) && !/[eE]$/.test(plusParts[1])) {
              var pvA = new MetaNum(plusParts[0].trim());
              var pvB = new MetaNum(plusParts[1].trim());
              if (!pvA.isNaN() && !pvB.isNaN()) {
                n = pvA.add(pvB);
                rawNum = null;
              }
            }
          }
          if (rawNum !== null && !isFinite(rawNum)) rawNum = null;
          n = new MetaNum(n);
          if (n.isNaN()) return MetaNum.NaN.clone();
          if (n.sign === 2) return new MetaNum(b + n.toNumber());
          if (n.sign !== 1) {
            throw Error(metaNumError + "hardy: n must be a non-negative number");
          }
          var num = rawNum !== null ? rawNum : n.layer === 0 && n.array.length === 1 ? n.toNumber() : Infinity;
          var hStr = rawNum === null && n.layer === 0 && n.array.length === 1 ? Q._hardyDigitsOfPowForm(n.array[0]) : null;
          if (!isFinite(num)) {
            if (n.layer === 0 && n.array.length === 1 && hStr !== null) {
            } else {
              throw Error(metaNumError + "hardy: base != 10 supports plain finite inputs only");
            }
          }
          var s = hStr !== null ? hStr : String(num);
          var eMatch = s.match(/^(\d)(?:\.(\d+))?e\+?(\d+)$/);
          if (eMatch) {
            var eFrac = eMatch[2] || "";
            var eZeros = Number(eMatch[3]) - eFrac.length;
            if (eZeros > 0) s = eMatch[1] + eFrac + "0".repeat(eZeros);
          }
          var hFrac = 0;
          var hDot = s.indexOf(".");
          if (hDot >= 0) {
            hFrac = Number("0." + s.slice(hDot + 1));
            s = s.slice(0, hDot);
          }
          var coeffs = hardyBaseCoeffs(s, b);
          if (coeffs === null) {
            throw Error(metaNumError + "hardy: base expansion exceeds the digit budget");
          }
          return Q._hardyH(coeffs, new MetaNum(b + hFrac));
        };
        Q._hardyDecimal = function(n) {
          var rawNum = typeof n === "number" ? n : typeof n === "string" ? Number(n) : null;
          if (typeof n === "string" && n.indexOf("+") > 0) {
            var plusParts = n.split("+");
            if (plusParts.length === 2 && plusParts[0] !== "" && plusParts[1] !== "" && !/[eE]$/.test(plusParts[0]) && !/[eE]$/.test(plusParts[1])) {
              var pvA = new MetaNum(plusParts[0].trim());
              var pvB = new MetaNum(plusParts[1].trim());
              if (!pvA.isNaN() && !pvB.isNaN()) {
                n = pvA.add(pvB);
                rawNum = null;
              }
            }
          }
          if (rawNum !== null && !isFinite(rawNum)) rawNum = null;
          n = new MetaNum(n);
          if (n.isNaN()) return MetaNum.NaN.clone();
          if (n.sign === 2) return new MetaNum(10 + n.toNumber());
          if (n.sign !== 1) {
            throw Error(metaNumError + "hardy: n must be a non-negative number");
          }
          var num = rawNum !== null ? rawNum : n.layer === 0 && n.array.length === 1 ? n.toNumber() : Infinity;
          var hStr = rawNum === null && n.layer === 0 && n.array.length === 1 ? Q._hardyDigitParts(n.array[0]) : null;
          if (!isFinite(num)) {
            if (n.layer === 0 && n.array.length === 1) {
              if (hStr === null) {
                var hVal = n.slog();
                if (hVal.layer === 0 && hVal.array.length === 1 && hVal.array[0].length === 1) {
                  var hNum = hVal.toNumber();
                  if (isFinite(hNum) && hNum >= 2 && hNum <= Number.MAX_SAFE_INTEGER) {
                    var r0T = n.array[0];
                    if (r0T && r0T.length === 2 && r0T[1] >= 1 && r0T[1] === Math.floor(r0T[1]) && isFinite(r0T[0]) && r0T[0] >= 10 && (r0T[1] >= 2 || r0T[0] >= 1e10)) {
                      var towerInner;
                      if (r0T[1] >= 2) {
                        var towerBase = new MetaNum(0);
                        towerBase.sign = 1;
                        towerBase.layer = 0;
                        towerBase.array = [[r0T[0], 1]];
                        towerInner = Q.hardy(towerBase);
                        return Q._rawLayerMarker(
                          towerInner.array[0],
                          n.layer + (r0T[1] - 1) + towerInner.layer,
                          towerInner.array.slice(1)
                        );
                      }
                      towerInner = Q.hardy(r0T[0]);
                      return Q._rawLayerMarker(
                        towerInner.array[0],
                        n.layer + 1,
                        towerInner.array.slice(1)
                      );
                    }
                    if (hNum <= 3 && r0T && r0T.length === 2 && r0T[1] === 1 && isFinite(r0T[0]) && r0T[0] >= 10) {
                      return Q._hardyLeading(r0T[0], 1, MetaNum.TEN.clone());
                    }
                    var kc = Math.ceil(hNum - 1e-9);
                    var kFrac = Math.min(Math.max(hNum - (kc - 1), 0), 0.999999);
                    if (kc <= 4) {
                      var tv = Math.max(1, Math.round((hNum - 3) * 1e6));
                      return Q._layerMarker(Q._hardyBaseR0(), 1, [[1, tv, 1]]);
                    }
                    return Q._layerMarker(
                      [kc > 1e15 || kFrac < 1e-15 ? 10 : 10 + Number((kc - 2 + kFrac - (kc - 2)).toPrecision(15))],
                      kc - 4,
                      [[1, 0, 0, 0, 1]]
                    ).normalize();
                  }
                }
                return new MetaNum(Infinity);
              }
            }
            if (hStr === null) {
              if (n.layer === 0 && n.array.length > 1) return new MetaNum(Infinity);
              return n.clone().normalize();
            }
          }
          return hStr !== null ? Q._hardyDigits(hStr[0], num, hStr[1]) : Q._hardyDigits(String(num), num, 0);
        };
        Q._hardyDigits = function(s, num, zeros) {
          if (zeros > 320) {
            var rest = s.slice(1).replace(/^0+/, "");
            return Q._hardyLeading(
              s.length + zeros - 1,
              s.charCodeAt(0) - 48,
              rest === "" ? MetaNum.TEN.clone() : Q._hardyDigits(rest, Infinity, zeros)
            );
          }
          if (zeros > 0) s += "0".repeat(zeros);
          var eMatch = s.match(/^(\d)(?:\.(\d+))?e\+?(\d+)$/);
          if (eMatch) {
            var eFrac = eMatch[2] || "";
            var eZeros = Number(eMatch[3]) - eFrac.length;
            if (eZeros > 0) s = eMatch[1] + eFrac + "0".repeat(eZeros);
          }
          var hFrac = 0;
          var hDot = s.indexOf(".");
          if (hDot >= 0) {
            hFrac = Number("0." + s.slice(hDot + 1));
            s = s.slice(0, hDot);
          }
          var hArg = hFrac > 0 ? new MetaNum(10 + hFrac) : MetaNum.TEN.clone();
          if (s.length >= 11) {
            var kExp = s.length - 1;
            var dk = s.charCodeAt(0) - 48;
            var restStr = s.slice(1);
            var restNum = Number(restStr);
            var n1 = hArg.clone();
            if (isFinite(restNum) && restNum > 0) n1 = Q.hardy(restNum + hFrac);
            else if (/[1-9]/.test(restStr)) {
              n1 = Q._hardyDigits(restStr.replace(/^0+/, ""), Infinity, 0);
            }
            return Q._hardyLeading(kExp, dk, n1);
          }
          if (num < 10) return new MetaNum(10 + num);
          var coeffs = [];
          for (var i = s.length - 1; i >= 0; i--) coeffs.push(s.charCodeAt(i) - 48);
          return Q._hardyH(coeffs, hArg);
        };
        var mirrorRows = /* @__PURE__ */ new Map(), mirrorRowsFor = "";
        Q._hardySuccessorMirrorRows = function(ordCoeffs, n, budget) {
          var limits = MetaNum.maxCols + "," + MetaNum.maxRows + "," + MetaNum.maxOps, key = ordCoeffs.join();
          if (mirrorRowsFor !== limits || mirrorRows.size >= 200) {
            mirrorRows.clear();
            mirrorRowsFor = limits;
          }
          var kept = mirrorRows.get(key);
          if (!kept) mirrorRows.set(key, kept = Q._hardySuccessorMirrorRowsOf(ordCoeffs));
          return kept;
        };
        Q._hardySuccessorMirrorRowsOf = function(ordCoeffs) {
          var mir = Q._hyperopFromOrdinalRaw(MetaNum.TEN.clone(), MetaNum.TEN.clone(), ordCoeffs);
          var rows = [];
          for (var ri = 1; ri < mir.array.length; ri++) {
            var row = mir.array[ri].slice();
            row[0] = row[0] + 1;
            rows.push(row);
          }
          return rows;
        };
        Q._hardyLeading = function(kExp, dk, n1) {
          var nPlain = n1.layer === 0 && n1.array.length === 1 && n1.array[0].length === 1;
          var n1Num = nPlain ? n1.toNumber() : Infinity;
          if (kExp === 10) {
            return Q._hardyKeepBase(
              Q._applyOrdinalRows(Q._hardyOmegaPower(n1), [0, 1], dk - 1)
            ).normalize();
          }
          var kInt = Math.floor(kExp);
          var kFracH = kExp - kInt;
          var ks = String(kInt);
          var ordCoeffs = [];
          for (var oi = ks.length - 1; oi >= 0; oi--) ordCoeffs.push(ks.charCodeAt(oi) - 48);
          var out, extra;
          if (nPlain && isFinite(n1Num) && n1Num >= 2) {
            var baseN1 = kFracH > 1e-12 ? n1.add(new MetaNum(Number(kFracH.toPrecision(15)))) : n1;
            out = Q._hardyOmegaPower(baseN1);
            var mirRows = Q._hardySuccessorMirrorRows(ordCoeffs, 10, MetaNum.maxRows);
            for (var ri = 0; ri < mirRows.length; ri++) {
              out = Q._applyOrdinalRows(out, mirRows[ri].slice(1), mirRows[ri][0]);
            }
            extra = dk - 1;
          } else {
            out = n1.clone();
            extra = dk;
          }
          if (extra > 0) out = Q._applyOrdinalRows(out, ordCoeffs, extra);
          return Q._hardyKeepBase(out).normalize();
        };
        Q._beafRecursive = function(args, depth) {
          if (depth === void 0) depth = 0;
          if (depth > 500) return MetaNum.NaN.clone();
          var len = args.length;
          if (len === 0) return MetaNum.ONE.clone();
          if (len === 1) return args[0].clone();
          if (len === 2) return args[0].pow(args[1]);
          while (len > 2 && args[len - 1].eq(MetaNum.ONE)) {
            args.pop();
            len--;
          }
          if (len <= 2) {
            return len === 1 ? args[0].clone() : args[0].pow(args[1]);
          }
          if (len === 3) {
            var c = args[2];
            if (c.isint() && c.sign === 1) {
              var cNum = c.toNumber();
              if (isFinite(cNum)) return args[0].arrow(cNum)(args[1]);
            }
            return args[0].arrow(c)(args[1]);
          }
          if (args[1].eq(MetaNum.ONE)) return args[0].clone();
          if (len >= 4) {
            var coeffsInfo = Q._buildOrdinalCoeffs(args);
            return Q._beafOrdinal(args[0], args[1], coeffsInfo.coeffs, coeffsInfo.hugeArgs);
          }
          if (args[2].eq(MetaNum.ONE)) {
            var pilotIdx = 2;
            while (pilotIdx < len && args[pilotIdx].eq(MetaNum.ONE)) pilotIdx++;
            if (pilotIdx >= len) {
              return args[0].pow(args[1]);
            }
            var c = args[pilotIdx];
            var newArgs = [args[0].clone()];
            for (var i = 1; i < pilotIdx - 1; i++) newArgs.push(args[0].clone());
            var orig = args.map(function(x) {
              return x.clone();
            });
            orig[1] = args[1].sub(MetaNum.ONE);
            newArgs.push(Q._beafRecursive(orig, depth + 1));
            newArgs.push(c.sub(MetaNum.ONE));
            for (var i = pilotIdx + 1; i < len; i++) newArgs.push(args[i].clone());
            return Q._beafRecursive(newArgs, depth + 1);
          }
          var orig = args.map(function(x) {
            return x.clone();
          });
          orig[1] = args[1].sub(MetaNum.ONE);
          var newArgs = [args[0].clone(), Q._beafRecursive(orig, depth + 1), args[2].sub(MetaNum.ONE)];
          for (var i = 3; i < len; i++) newArgs.push(args[i].clone());
          return Q._beafRecursive(newArgs, depth + 1);
        };
        Q.BEAF = function() {
          var args = Array.prototype.slice.call(arguments);
          if (args.length > MetaNum.maxCols) {
            throw Error(metaNumError + "BEAF: too many arguments (max " + MetaNum.maxCols + ")");
          }
          var metaArgs = args.map(function(a) {
            return new MetaNum(a);
          });
          return Q._beafRecursive(metaArgs);
        };
        function arrowHeightOfNumber(L, y) {
          if (y < 10) return Math.log10(y);
          var t = Math.log10(y);
          for (var l = 2; l <= L; l++) {
            var next = 1 + arrowHeightOfNumber(l, t);
            if (next === t) break;
            t = next;
          }
          return t;
        }
        __name(arrowHeightOfNumber, "arrowHeightOfNumber");
        function finiteArrowLevels(x) {
          if (x.layer !== 0) return null;
          var r0 = x.array[0], levels = [], i;
          for (i = 1; i < r0.length; i++) if (r0[i] > 0) levels.push([i, r0[i]]);
          var rows = [];
          for (i = 1; i < x.array.length; i++) {
            var row = x.array[i];
            if (row.length !== 2 || !(row[0] > 0) || !(row[1] >= 1) || row[1] !== Math.floor(row[1])) return null;
            rows.push([row[1], row[0]]);
          }
          rows.sort(function(p, q) {
            return p[0] - q[0];
          });
          for (i = 0; i < rows.length; i++) {
            if (levels.length && rows[i][0] <= levels[levels.length - 1][0]) return null;
            levels.push(rows[i]);
          }
          return levels;
        }
        __name(finiteArrowLevels, "finiteArrowLevels");
        function walkArrowLevels(x, levels, visit) {
          var a = x.array[0][0];
          var u = Math.log10(a), small = a < 10, cur = 0;
          var exact = null, ten = a === 10;
          if (!ten && a > 10) {
            var k = Math.round(u);
            if (k >= 2 && k <= 15 && Math.pow(10, k) === a) exact = [1, k];
          }
          for (var i = 0; i < levels.length; i++) {
            var lvl = levels[i][0], cnt = levels[i][1];
            if (!small) {
              for (var j = cur + 1; j < lvl; j++) {
                var nu = 1 + arrowHeightOfNumber(j + 1, u);
                if (nu === u) break;
                u = nu;
              }
            }
            u = cnt + (small ? u : 1 + arrowHeightOfNumber(lvl + 1, u));
            if (ten) exact = [lvl + 1, cnt + 1];
            else if (exact && exact[0] === lvl && exact[1] === 10) exact = [lvl + 1, cnt + 2];
            else exact = null;
            if (exact && exact[1] > MAX_SAFE_INTEGER) exact = null;
            ten = false;
            small = false;
            cur = lvl;
            visit(lvl, cnt, u, exact);
          }
          return { level: cur + 1, height: u, exact };
        }
        __name(walkArrowLevels, "walkArrowLevels");
        Q._arrowCoordinate = function(x) {
          x = new MetaNum(x);
          if (x.sign !== 1 || x.isNaN() || x.isInfinite()) return null;
          var levels = finiteArrowLevels(x);
          if (!levels || !levels.length) return null;
          var top = walkArrowLevels(x, levels, function() {
          });
          if (top.exact) return { level: top.exact[0], height: top.exact[1] };
          return { level: top.level, height: top.height };
        };
        Q.fromBeaf = function(str) {
          if (typeof str !== "string") return MetaNum.NaN.clone();
          var s = str.trim();
          var negate = false;
          if (s.charAt(0) === "-") {
            negate = true;
            s = s.slice(1).trim();
          }
          if (s === "Infinity") return negate ? MetaNum.NEGATIVE_INFINITY.clone() : MetaNum.POSITIVE_INFINITY.clone();
          var reciprocal = false;
          if (s.slice(-2) === "\u207B\xB9") {
            reciprocal = true;
            s = s.slice(0, -2).trim();
          }
          var pos = 0, bad = false;
          function skipSpace() {
            while (pos < s.length && /\s/.test(s.charAt(pos))) pos++;
          }
          __name(skipSpace, "skipSpace");
          function parseArray(depth) {
            if (depth > 200) {
              bad = true;
              return null;
            }
            pos++;
            var args = [];
            for (; ; ) {
              skipSpace();
              if (s.charAt(pos) === "{") {
                var nested = parseArray(depth + 1);
                if (bad) return null;
                args.push(nested);
              } else {
                var start = pos;
                while (pos < s.length && s.charAt(pos) !== "," && s.charAt(pos) !== "}" && s.charAt(pos) !== "{") pos++;
                var text = s.slice(start, pos).trim();
                var val = text === "" ? NaN : Number(text);
                if (!isFinite(val) || val < 1) {
                  bad = true;
                  return null;
                }
                args.push(val);
              }
              skipSpace();
              var ch = s.charAt(pos);
              if (ch === ",") {
                pos++;
                continue;
              }
              if (ch === "}") {
                pos++;
                break;
              }
              bad = true;
              return null;
            }
            return Q.BEAF.apply(null, args);
          }
          __name(parseArray, "parseArray");
          if (s.charAt(0) !== "{") return MetaNum.NaN.clone();
          if (/^\{\s*0\s*\}$/.test(s)) return MetaNum.ZERO.clone();
          var out = parseArray(0);
          if (bad || pos !== s.length) return MetaNum.NaN.clone();
          if (reciprocal) out = out.rec();
          if (negate) out = out.neg();
          return out;
        };
        function bangAaInteger(n, layer) {
          if (n + 1 <= MetaNum.maxCols) {
            var coeffs = [];
            for (var i = 0; i < n; i++) coeffs.push(0);
            coeffs.push(1);
            var v = Q._hyperopFromOrdinalRaw(MetaNum.TEN.clone(), MetaNum.TEN.clone(), coeffs);
            v.layer = layer || 0;
            return v;
          }
          var whole = Math.floor(n), f = n - whole;
          var up = f > 0 ? MetaNum.TEN.arrow(whole + 1)(2 * Math.pow(5, f)) : MetaNum.TEN.arrow(whole)(10);
          up.layer += (layer || 0) + 1;
          return up;
        }
        __name(bangAaInteger, "bangAaInteger");
        function unrepresentableToBeaf(x) {
          var err = new Error(metaNumError + "toBeaf: value has no BEAF representation (ordinal-row / layered internal form cannot be encoded as {a,b,...})");
          err.name = "MetaNumUnrepresentableError";
          err.code = "METANUM_UNREPRESENTABLE";
          return err;
        }
        __name(unrepresentableToBeaf, "unrepresentableToBeaf");
        function beafNumber(v) {
          return String(v);
        }
        __name(beafNumber, "beafNumber");
        P.toBeaf = function(options) {
          var x = this.clone().normalize();
          if (x.isNaN()) return "NaN";
          if (x.isInfinite()) return x.sign < 0 ? "-Infinity" : "Infinity";
          if (x.sign === -1 || x.sign === -2) {
            var pos = x.clone();
            pos.sign = x.sign === -1 ? 1 : 2;
            return "-" + pos.toBeaf(options);
          }
          var suffix = "";
          if (x.sign === 2) {
            var recipCheck = x.clone();
            recipCheck.sign = 1;
            if (!(x.layer === 0 && (x.array.length === 1 || finiteArrowLevels(recipCheck)))) throw unrepresentableToBeaf(x);
            suffix = "\u207B\xB9";
            x = recipCheck;
          }
          if (x.layer === 0 && x.array.length === 1 && x.array[0].length === 1) {
            if (x.eq(MetaNum.ZERO)) return "{0}";
            return "{" + decimalPlaces(x.array[0][0], 6) + "}" + suffix;
          }
          var levels = finiteArrowLevels(x);
          if (!levels || !levels.length || x.sign !== 1) throw unrepresentableToBeaf(x);
          var flat = !!(options && options.flat);
          var maxNest = options && typeof options.maxNest === "number" && options.maxNest >= 0 ? Math.floor(options.maxNest) : 4;
          var text = beafNumber(x.array[0][0]);
          var top = walkArrowLevels(x, levels, function(lvl, cnt, u, exact) {
            if (flat) return;
            if (exact) {
              text = "{10," + exact[1] + "," + exact[0] + "}";
            } else if (cnt > maxNest) {
              text = "{10," + beafNumber(u) + "," + (lvl + 1) + "}";
            } else {
              for (var k = 0; k < cnt; k++) text = "{10," + text + (lvl === 1 ? "" : "," + lvl) + "}";
            }
          });
          if (flat) {
            if (top.exact) text = "{10," + top.exact[1] + "," + top.exact[0] + "}";
            else if (levels.length === 1 && levels[0][0] === 1 && levels[0][1] === 1) text = "{10," + text + "}";
            else text = "{10," + beafNumber(top.height) + "," + top.level + "}";
          }
          return text + suffix;
        };
        P.clone = function() {
          var x = makeRaw(deepCloneArray(this.array), this.sign, this.layer);
          if (this._oaIsDiag !== void 0) x._oaIsDiag = this._oaIsDiag;
          if (this._oaRowData !== void 0) x._oaRowData = this._oaRowData.map(function(d) {
            return { isDiag: d.isDiag };
          });
          return x;
        };
        function objectCreate() {
          var x = {};
          x.array = [[0]];
          x.sign = 1;
          x.layer = 0;
          return x;
        }
        __name(objectCreate, "objectCreate");
        function clone(obj) {
          var i, p, ps;
          function MetaNum2(input, input2, input3) {
            var x = this;
            if (!(x instanceof MetaNum2)) return new MetaNum2(input, input2, input3);
            if (input === void 0 || input === null) {
              x.array = [[0]];
              x.sign = 1;
              x.layer = 0;
              return x;
            }
            if (typeof input === "number" && input2 === void 0) {
              if (input === 0) {
                x.array = [[0]];
                x.sign = 1;
                x.layer = 0;
                return x;
              }
              if (isFinite(input)) {
                var av = input < 0 ? -input : input;
                var sgn = input < 0 ? -1 : 1;
                if (av >= 1) {
                  if (av <= MAX_SAFE_INTEGER) {
                    x.array = [[av]];
                  } else {
                    x.array = [[Math.log10(av), 1]];
                  }
                  x.sign = sgn;
                  x.layer = 0;
                  return x;
                }
                if (av < 1e-308) {
                  var logRecip = -Math.log10(av);
                  if (isFinite(logRecip) && logRecip > 0) {
                    x.array = [[logRecip, 1]];
                    x.sign = sgn === -1 ? -2 : 2;
                    x.layer = 0;
                    return x;
                  }
                }
                if (!_skipCanon) {
                  x.array = 1 / av > MAX_SAFE_INTEGER ? [[-Math.log10(av), 1]] : [[1 / av]];
                  x.sign = sgn === -1 ? -2 : 2;
                } else {
                  x.array = [[av]];
                  x.sign = sgn;
                }
                x.layer = 0;
                return x;
              }
              x.array = [[isNaN(input) ? NaN : Infinity]];
              x.sign = input < 0 ? -1 : 1;
              x.layer = 0;
              return x;
            }
            if (input instanceof MetaNum2) {
              x.array = deepCloneArray(input.array);
              x.sign = input.sign;
              x.layer = input.layer;
              if (input._oaIsDiag !== void 0) x._oaIsDiag = input._oaIsDiag;
              if (input._oaRowData !== void 0) x._oaRowData = input._oaRowData.map(function(d) {
                return { isDiag: d.isDiag };
              });
              return x;
            }
            var parsedObject = null;
            if (typeof input === "string" && (input[0] === "[" || input[0] === "{")) {
              try {
                parsedObject = JSON.parse(input);
              } catch (e) {
              }
            }
            var temp;
            var publicInput = false;
            if (parsedObject) {
              temp = Q.fromObject(parsedObject);
            } else if (typeof input === "string") {
              publicInput = true;
              temp = Q.fromString(input);
            } else if (Array.isArray(input)) {
              temp = Q.fromArray(input, input2, input3);
            } else if (typeof input === "object") {
              temp = Q.fromObject(input);
            } else if (typeof input === "bigint") {
              temp = Q.fromBigInt(input);
            } else {
              publicInput = true;
              temp = objectCreate();
              var num = Number(input);
              if (!isNaN(num) && isFinite(num)) {
                temp.array = [[Math.abs(num)]];
                temp.sign = num < 0 ? -1 : 1;
                temp.layer = 0;
                temp.normalize = P.normalize;
                temp = temp.normalize();
              } else if (isNaN(num)) {
                temp.array = [[NaN]];
              } else {
                temp.array = [[Infinity]];
                temp.sign = num < 0 ? -1 : 1;
              }
            }
            if (publicInput) canonicalizeSubUnit(temp);
            x.array = deepCloneArray(temp.array);
            x.sign = temp.sign;
            x.layer = temp.layer;
            if (temp._oaIsDiag !== void 0) x._oaIsDiag = temp._oaIsDiag;
            if (temp._oaRowData !== void 0) x._oaRowData = temp._oaRowData.map(function(d) {
              return { isDiag: d.isDiag };
            });
            return x;
          }
          __name(MetaNum2, "MetaNum");
          P.constructor = MetaNum2;
          MetaNum2.prototype = P;
          MetaNum2.JSON = 0;
          MetaNum2.STRING = 1;
          MetaNum2.NONE = 0;
          MetaNum2.NORMAL = 1;
          MetaNum2.ALL = 2;
          MetaNum2.expandOrdinals = function(cantorLevel, maxVal) {
            var rows = [];
            var maxRows = MetaNum2.maxCols - 1;
            if (cantorLevel < 0) cantorLevel = 0;
            var nvMax = Math.max(cantorLevel, 0);
            var diagMax = Math.max(maxVal, 1);
            for (var nv = 0; nv <= nvMax && rows.length < maxRows; nv++) {
              if (nv === 0) {
                for (var d0 = diagMax; d0 >= 1 && rows.length < maxRows; d0--) {
                  rows.push([1, d0]);
                }
                continue;
              }
              for (var d = 1; d <= diagMax && rows.length < maxRows; d++) {
                var total = Math.pow(maxVal + 1, nv);
                for (var ci = 0; ci < total && rows.length < maxRows; ci++) {
                  var vals = [];
                  var tmp = ci;
                  for (var k = 0; k < nv; k++) {
                    vals.push(tmp % (maxVal + 1));
                    tmp = Math.floor(tmp / (maxVal + 1));
                  }
                  var row = [1];
                  for (var k = 0; k < nv; k++) row.push(vals[k]);
                  row.push(d);
                  rows.push(row);
                }
              }
            }
            if (rows.length < maxRows) {
              var boundaryNv = Math.min(maxVal + 1, nvMax);
              if (boundaryNv >= 0) {
                var bRow = [1];
                for (var k = 0; k < boundaryNv; k++) bRow.push(0);
                bRow.push(1);
                rows.push(bRow);
              }
            }
            return rows;
          };
          MetaNum2.getCantorLevel = function(levelN) {
            if (levelN <= 0) return 0;
            if (levelN <= 2) return 1;
            if (levelN <= 5) return 1;
            if (levelN <= 9) return 1;
            if (levelN <= 11) return 2;
            return Math.min(Math.floor(levelN / 5) + 1, MetaNum2.maxCols);
          };
          MetaNum2.clone = clone;
          MetaNum2.config = MetaNum2.set = config;
          for (var prop in Q) {
            if (Q.hasOwnProperty(prop)) {
              MetaNum2[prop] = Q[prop];
            }
          }
          if (obj === void 0) obj = {};
          if (obj) {
            ps = ["maxRows", "maxCols", "serializeMode", "debug"];
            for (i = 0; i < ps.length; ) if (!obj.hasOwnProperty(p = ps[i++])) obj[p] = this[p];
          }
          MetaNum2.config(obj);
          return MetaNum2;
        }
        __name(clone, "clone");
        function defineConstants(obj) {
          if (Object.defineProperty) {
            ["maxRows", "maxCols"].forEach(function(p) {
              var store = obj[p];
              Object.defineProperty(obj, p, {
                configurable: true,
                enumerable: true,
                get: /* @__PURE__ */ __name(function() {
                  return store;
                }, "get"),
                set: /* @__PURE__ */ __name(function(v) {
                  var n = Math.floor(Number(v));
                  if (!isFinite(n)) return;
                  if (n < 10) n = 10;
                  if (n > 1e3) n = 1e3;
                  store = n;
                }, "set")
              });
            });
          }
          for (var prop in R) {
            if (R.hasOwnProperty(prop)) {
              var val = R[prop];
              if (typeof val === "string") {
                obj[prop] = new MetaNum(val);
              } else if (Object.defineProperty) {
                Object.defineProperty(obj, prop, {
                  configurable: false,
                  enumerable: true,
                  writable: false,
                  value: new MetaNum(val)
                });
              } else {
                obj[prop] = new MetaNum(val);
              }
            }
          }
          return obj;
        }
        __name(defineConstants, "defineConstants");
        function config(obj) {
          if (!obj || typeof obj !== "object") {
            throw Error(metaNumError + "Object expected");
          }
          var i, p, v, ps = [
            "maxRows",
            10,
            1e3,
            "maxCols",
            10,
            1e3,
            "serializeMode",
            0,
            1,
            "debug",
            0,
            2
          ];
          for (i = 0; i < ps.length; i += 3) {
            if ((v = obj[p = ps[i]]) !== void 0) {
              if (Math.floor(v) === v && v >= ps[i + 1] && v <= ps[i + 2]) this[p] = v;
              else throw Error(invalidArgument + p + ": " + v);
            }
          }
          return this;
        }
        __name(config, "config");
        MetaNum = clone(MetaNum);
        MetaNum = defineConstants(MetaNum);
        (function() {
          var rawConsumers = [
            "gamma",
            "lambertw",
            "slog",
            "layeradd",
            "layeradd10",
            "pentate",
            "pentate_log",
            "pentate_root",
            "ssrt",
            "linear_sroot",
            "hyper_log",
            "hyper_root",
            "tetrate",
            "expande",
            "explode",
            "expandainate",
            "expoiter",
            "slayer",
            "fastest_hypergrow",
            "logBase",
            "mod",
            "arrow"
          ];
          for (var ri = 0; ri < rawConsumers.length; ri++) {
            var name = rawConsumers[ri];
            var fn = P[name];
            if (typeof fn !== "function") continue;
            P[name] = /* @__PURE__ */ (function(orig) {
              return function() {
                _skipCanon++;
                var out;
                try {
                  out = orig.apply(this, arguments);
                } finally {
                  _skipCanon--;
                }
                if (typeof out === "function") {
                  return function() {
                    _skipCanon++;
                    try {
                      return out.apply(this, arguments);
                    } finally {
                      _skipCanon--;
                    }
                  };
                }
                return out;
              };
            })(fn);
          }
          var rawMod = P.mod;
          P.mod = function(other) {
            return rawMod.call(this, this.sign === 2 || this.sign === -2 ? new MetaNum(other) : other);
          };
          var rawStatics = ["BEAF", "_beafRecursive", "arrow", "beaf"];
          for (var si = 0; si < rawStatics.length; si++) {
            var sfn = Q[rawStatics[si]];
            if (typeof sfn !== "function") continue;
            Q[rawStatics[si]] = /* @__PURE__ */ (function(orig) {
              return function() {
                _skipCanon++;
                try {
                  return orig.apply(this, arguments);
                } finally {
                  _skipCanon--;
                }
              };
            })(sfn);
          }
        })();
        MetaNum["default"] = MetaNum.MetaNum = MetaNum;
        if (typeof define == "function" && define.amd) {
          define(function() {
            return MetaNum;
          });
        } else if (typeof module != "undefined" && module.exports) {
          module.exports = MetaNum;
        } else {
          if (!globalScope) {
            globalScope = typeof self != "undefined" && self && self.self == self ? self : Function("return this")();
          }
          globalScope.MetaNum = MetaNum;
        }
      })(exports);
    }
  });

  // metanum-plus.js
  var require_metanum_plus = __commonJS({
    "metanum-plus.js"(exports, module) {
      (function(globalScope) {
        "use strict";
        var CoreMetaNum = typeof module !== "undefined" && module.exports ? require_metanum() : globalScope.MetaNum;
        if (!CoreMetaNum) {
          throw new Error("[MetaNum+] Core metanum.js must be loaded before metanum-plus.js");
        }
        var Parse = /* @__PURE__ */ (function(Core) {
          var SUP_MINUS_ONE = "\u207B\xB9";
          var LETTERS = "EFGHIJKLMNOPQRSTUVWXYZ";
          var PLAIN_DECIMAL2 = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
          var ZERO_LITERAL = /^[-+]?(?:0+\.?0*|\.0+)(?:[eE][-+]?\d+)?$/;
          function nan() {
            return Core.NaN.clone();
          }
          __name(nan, "nan");
          function wrappedInParens(s) {
            if (s.charAt(0) !== "(" || s.charAt(s.length - 1) !== ")") return false;
            var depth = 0;
            for (var i = 0; i < s.length; i++) {
              var ch = s.charAt(i);
              if (ch === "(") depth++;
              else if (ch === ")") {
                depth--;
                if (depth === 0 && i < s.length - 1) return false;
                if (depth < 0) return false;
              }
            }
            return depth === 0;
          }
          __name(wrappedInParens, "wrappedInParens");
          function splitReciprocal(text) {
            var s = String(text).trim();
            var negative = false, reciprocal = false;
            if (s.charAt(0) === "-") {
              negative = true;
              s = s.slice(1).trim();
            } else if (s.charAt(0) === "+") s = s.slice(1).trim();
            var m = /^1\s*\/\s*(?=\S)/.exec(s);
            if (m) {
              reciprocal = !reciprocal;
              s = s.slice(m[0].length).trim();
              if (wrappedInParens(s)) s = s.slice(1, -1).trim();
            }
            if (s.slice(-2) === SUP_MINUS_ONE) {
              reciprocal = !reciprocal;
              s = s.slice(0, -2).trim();
            } else if (/\^\s*-\s*1$/.test(s)) {
              reciprocal = !reciprocal;
              s = s.replace(/\s*\^\s*-\s*1$/, "").trim();
            }
            if (wrappedInParens(s)) s = s.slice(1, -1).trim();
            return { negative, reciprocal, body: s };
          }
          __name(splitReciprocal, "splitReciprocal");
          function finish(value, parts) {
            if (value.isNaN()) return value;
            if (parts.reciprocal) value = value.rec();
            return parts.negative ? value.neg() : value;
          }
          __name(finish, "finish");
          function readHyperE(text) {
            if (typeof text !== "string") return nan();
            var parts = splitReciprocal(text);
            var body = parts.body;
            if (body === "") return nan();
            var value;
            try {
              if (body === "NaN" || body === "Infinity" || PLAIN_DECIMAL2.test(body) || body.charAt(0) === "E" && /^[E\d.#()\s+\-e]+$/.test(body)) {
                value = Core.fromHyperE(body);
                if (value.eq(Core.ZERO) && !ZERO_LITERAL.test(body)) return nan();
              } else {
                value = readLetters(body);
                if (value === null) {
                  value = Core.fromString(body);
                  if (value.isNaN() || value.toString().replace(/\s+/g, "") !== body.replace(/\s+/g, "")) return nan();
                }
              }
            } catch (e) {
              return nan();
            }
            return finish(value, parts);
          }
          __name(readHyperE, "readHyperE");
          function readBeaf(text) {
            if (typeof text !== "string") return nan();
            var parts = splitReciprocal(text);
            var value;
            try {
              value = Core.fromBeaf(parts.body);
            } catch (e) {
              return nan();
            }
            return finish(value, parts);
          }
          __name(readBeaf, "readBeaf");
          function readLetters(text) {
            if (typeof text !== "string") return null;
            var s = text.trim().replace(/(\d),(?=\d)/g, "$1");
            var negative = false;
            if (s.charAt(0) === "-") {
              negative = true;
              s = s.slice(1).trim();
            }
            if (s === "" || PLAIN_DECIMAL2.test(s)) return null;
            if (/\d[A-Z][a-z]+\d/.test(s)) return null;
            var re = /\s*(?:([eE-Z])(?:\^(\d+))?|(\d+(?:\.\d+)?(?:e[+-]?\d+)?))/y;
            var tokens = [], pos = 0, m;
            while (pos < s.length) {
              re.lastIndex = pos;
              m = re.exec(s);
              if (!m) return null;
              pos = re.lastIndex;
              if (m[1]) tokens.push({ level: LETTERS.indexOf(m[1].toUpperCase()) + 1, count: m[2] ? Number(m[2]) : 1 });
              else tokens.push({ number: Number(m[3]), text: m[3] });
            }
            var n = tokens.length;
            if (n < 2 || tokens[n - 1].number === void 0 || !/[E-Z]/.test(s)) return null;
            var plain = tokens[n - 1].number;
            var hyperE = String(plain);
            if (!isFinite(plain)) {
              var big = /^([\d.]+)e\+?(\d+)$/.exec(tokens[n - 1].text);
              if (!big || !(Number(big[1]) > 0) || !isFinite(Number(big[2]))) return null;
              hyperE = "E(" + (Number(big[2]) + Math.log10(Number(big[1]))) + ")";
              plain = null;
            }
            var sawLetter = false;
            for (var i = n - 2; i >= 0; i--) {
              var t = tokens[i];
              if (t.number !== void 0) return null;
              if (!(t.count >= 1) || t.count !== Math.floor(t.count)) return null;
              var mantissa = null;
              if (i > 0 && tokens[i - 1].number !== void 0) {
                mantissa = tokens[i - 1].number;
                i--;
                if (/e/.test(tokens[i].text)) return null;
              }
              var arg;
              if (plain !== null && mantissa !== null && t.level > 1 && !(mantissa >= 1 && mantissa < 10)) {
                if (!(mantissa > 0) || plain !== Math.floor(plain)) return null;
                var below = "";
                for (var q = 1; q < t.level - 1; q++) below += "1#";
                sawLetter = true;
                if (plain > 0) {
                  hyperE = "E" + below + "(" + mantissa + ")#" + plain;
                  plain = null;
                } else {
                  hyperE = String(mantissa);
                  plain = mantissa;
                }
                if (t.count === 1) continue;
                t.count--;
                mantissa = null;
              }
              if (plain !== null) {
                var h = plain;
                if (mantissa !== null) {
                  if (!(mantissa > 0)) return null;
                  h += Math.log10(mantissa);
                }
                arg = String(h);
                if (h < 0 || arg.indexOf("e") !== -1) arg = "(" + arg + ")";
              } else {
                arg = "(" + hyperE + ")";
              }
              if (t.level === 1) hyperE = "E" + arg + (t.count === 1 ? "" : "#" + t.count);
              else {
                var ones = "";
                for (var k = 1; k < t.level; k++) ones += "1#";
                hyperE = "E" + ones + arg + "#" + t.count;
              }
              plain = null;
              sawLetter = true;
            }
            if (!sawLetter) return null;
            var value;
            try {
              value = Core.fromHyperE(hyperE);
            } catch (e) {
              return null;
            }
            if (value.isNaN()) return null;
            return negative ? value.neg() : value;
          }
          __name(readLetters, "readLetters");
          function needsWrittenOrder(text) {
            var s = text.replace(/\^\d+/g, "").replace(/[\s,]/g, "");
            if (!/^-?[\d.eE-Z+]+$/.test(s) || !/[F-Z]/.test(s)) return false;
            if (/[E-Z]e+(?![\de])/.test(s)) return false;
            var letters = s.replace(/\de[+-]?\d/g, "").replace(/[^eE-Z]/g, "").toUpperCase();
            for (var i = 1; i < letters.length; i++) if (letters[i] > letters[i - 1]) return true;
            var m = /(\d+(?:\.\d+)?)[F-Z]/.exec(s);
            return m !== null && !(Number(m[1]) >= 1 && Number(m[1]) < 10);
          }
          __name(needsWrittenOrder, "needsWrittenOrder");
          var api = {
            needsWrittenOrder,
            splitReciprocal,
            readHyperE,
            readBeaf,
            readLetters
          };
          return api;
        })(CoreMetaNum);
        var MAX_SAFE_INTEGER = 9007199254740991;
        var MAX_E = Math.log10(MAX_SAFE_INTEGER);
        var LOG10_E = Math.LOG10E;
        var LOG2_10 = Math.LOG2E * Math.LN10;
        var LN10 = Math.LN10;
        var LN2 = Math.LN2;
        var PLAIN_DECIMAL = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
        var NUM_TOKEN = "\\d+(?:\\.\\d+)?(?:e[-+]?\\d+)?";
        var TIER0_E_REPEAT = new RegExp("^(-?)(E{1,3})(-?" + NUM_TOKEN + ")$");
        var TIER0_E_COUNT = new RegExp("^(-?)E\\^(\\d+) (" + NUM_TOKEN + ")$");
        var GAME_E_REPEAT = /^(-?)(e+)(-?\d+(?:\.\d*)?(?:e[-+]?\d+)?)$/;
        var GAME_E_COUNT = /^(-?)\(e\^(\d+(?:\.\d+)?(?:e\+?\d+)?)\)(-?\d+(?:\.\d*)?(?:e[-+]?\d+)?)$/;
        var GAME_SCI = /^(-?)(\d+(?:\.\d*)?|\.\d+)[eE]([-+]?\d+)$/;
        function readGameNumber(t) {
          var c = t.charCodeAt(0);
          if (c === 73 && t === "Infinity") return T_POS_INF;
          if (c === 78 && t === "NaN") return T_NAN;
          var neg = c === 45;
          var c1 = neg ? t.charCodeAt(1) : c;
          if (c1 === 73 && t === "-Infinity") return T_NEG_INF;
          var m, mag;
          if (c1 === 101) {
            m = GAME_E_REPEAT.exec(t);
            if (m === null) return null;
            mag = Number(m[3]);
            if (!isFinite(mag) || m[2].length > 64) return null;
            if (mag < 0 && m[2].length > 1) {
              var top = normalizeFlat(1, m[2].length, -mag).rec();
              return neg ? top.neg() : top;
            }
            return normalizeFlat(neg ? -1 : 1, m[2].length, mag);
          }
          if (c1 === 40) {
            m = GAME_E_COUNT.exec(t);
            if (m === null) return null;
            var k = Number(m[2]);
            mag = Number(m[3]);
            if (!isFinite(mag) || !(k >= 1 && isFinite(k) && k === Math.floor(k))) return null;
            if (mag < 0 && k > 1) {
              var recip = normalizeFlat(1, k, -mag).rec();
              return neg ? recip.neg() : recip;
            }
            return normalizeFlat(neg ? -1 : 1, k, mag);
          }
          if (c1 >= 48 && c1 <= 57 || c1 === 46) {
            m = GAME_SCI.exec(t);
            if (m === null) return null;
            var e = Number(m[3]);
            if (e > -300 && e < 300) return null;
            if (e > -340 && e < 310) {
              var inRange = Math.abs(Number(t));
              if (inRange >= 1e-308 && inRange < Infinity) return null;
            }
            var mant = Number(m[2]);
            if (!(mant > 0) || !isFinite(mant) || !isFinite(e) || Math.abs(e) > MAX_SAFE_INTEGER) return null;
            return normalizeFlat(neg ? -1 : 1, 1, e + Math.log10(mant));
          }
          return null;
        }
        __name(readGameNumber, "readGameNumber");
        function tryParseJSON(text) {
          try {
            return JSON.parse(text);
          } catch (e) {
            return null;
          }
        }
        __name(tryParseJSON, "tryParseJSON");
        function makeFlat(sign, eLayer, mag) {
          return new MetaNum(0, sign, eLayer, mag, null, _INTERNAL);
        }
        __name(makeFlat, "makeFlat");
        function makeTier1(core) {
          var sign = core.sign < 0 ? -1 : 1, eLayer = Infinity, mag = 0;
          if (core.layer === 0 && core.array.length === 1 && core.array[0].length === 2) {
            eLayer = core.array[0][1];
            mag = core.sign === 2 || core.sign === -2 ? -core.array[0][0] : core.array[0][0];
          }
          return new MetaNum(1, sign, eLayer, mag, core, _INTERNAL);
        }
        __name(makeTier1, "makeTier1");
        var _INTERNAL = {};
        var _theta0Cache = /* @__PURE__ */ new Map();
        var EPS_MARKER_LEVELS = [[1, 0, 0, 0, 1], [1, 0, 0, 1], [1, 0, 1], [1, 1]];
        var EPS_MARKER_MAX_ARROW = 30;
        var _epsilonFitCache = /* @__PURE__ */ new Map();
        function _epsilonMarkerFit(x) {
          var key2 = x.toNumber();
          var fit = _epsilonFitCache.get(key2);
          if (fit !== void 0) return fit;
          var hiCore;
          try {
            hiCore = toCore(x).epsilonate(new CoreMetaNum(2));
          } catch (e) {
            hiCore = null;
          }
          if (hiCore === null || hiCore.isNaN()) {
            fit = { level: EPS_MARKER_LEVELS[0], arrow: 0, hi: null };
            if (_epsilonFitCache.size >= 32) _epsilonFitCache.clear();
            _epsilonFitCache.set(key2, fit);
            return fit;
          }
          fit = { level: null, arrow: 0, hi: fromCore(hiCore) };
          var i;
          for (i = 0; i < EPS_MARKER_LEVELS.length && fit.level === null; i++) {
            if (new CoreMetaNum([[110], EPS_MARKER_LEVELS[i].slice()], 1, 0).lt(hiCore)) {
              fit.level = EPS_MARKER_LEVELS[i];
            }
          }
          for (i = EPS_MARKER_MAX_ARROW; i >= 1 && fit.level === null && fit.arrow === 0; i--) {
            if (CoreMetaNum.TEN.arrow(i)(110).lt(hiCore)) fit.arrow = i;
          }
          if (_epsilonFitCache.size >= 32) _epsilonFitCache.clear();
          _epsilonFitCache.set(key2, fit);
          return fit;
        }
        __name(_epsilonMarkerFit, "_epsilonMarkerFit");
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
        __name(_heightOfNumber, "_heightOfNumber");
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
        __name(_arrowLogFallback, "_arrowLogFallback");
        function tinyFlat(sgn, mag) {
          var l = Math.log10(mag);
          return l >= -308 ? makeFlat(sgn, 0, 1e-308) : makeFlat(sgn, 1, l);
        }
        __name(tinyFlat, "tinyFlat");
        function normalizeFlat(sign, eLayer, mag) {
          if (isNaN(sign) || isNaN(mag) || isNaN(eLayer)) return T_NAN;
          if (sign === 0 || eLayer === 0 && mag === 0) return T_ZERO;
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
            if (mag > MAX_SAFE_INTEGER) return makeFlat(sgn, 1, Math.log10(mag));
            if (mag < 1e-308) return tinyFlat(sgn, mag);
            return makeFlat(sgn, 0, mag);
          }
          while (eLayer > 1 && mag < MAX_E) {
            mag = Math.pow(10, mag);
            eLayer--;
          }
          if (eLayer === 1) {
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
        __name(normalizeFlat, "normalizeFlat");
        var foreignObjectReader = null;
        function fromCore(m) {
          if (m instanceof MetaNum) return m;
          if (!(m instanceof CoreMetaNum)) {
            if (foreignObjectReader !== null && m !== null && typeof m === "object" && !Array.isArray(m) && !("array" in m)) {
              var foreign = foreignObjectReader(m);
              if (foreign instanceof MetaNum) return foreign;
            }
            m = new CoreMetaNum(m);
          }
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
        __name(fromCore, "fromCore");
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
        __name(toCore, "toCore");
        function toCoreArg(a) {
          if (typeof a === "string") a = MetaNum.fromString(a);
          if (!(a instanceof MetaNum)) return a;
          if (a.tier === 0 && a.eLayer === 0 && a.mag < 1 && a.sign !== 0) return a.sign * a.mag;
          return toCore(a);
        }
        __name(toCoreArg, "toCoreArg");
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
              return ax < 1 ? tinyFlat(sgn, ax) : makeFlat(sgn, 1, Math.log10(ax));
            }
            if (isNaN(x)) return T_NAN;
            return x < 0 ? T_NEG_INF : T_POS_INF;
          }
          if (typeof x === "string") return MetaNum.fromString(x);
          return fromCore(x);
        }
        __name(coerce, "coerce");
        function isNormalFlat(t) {
          var L = t.eLayer, m = t.mag;
          if (L === 0) return m >= 1e-308 && m <= MAX_SAFE_INTEGER;
          if (m < 0 && L !== 1) return false;
          var f = normalizeFlat(t.sign, L, m);
          return f.tier === 0 && f.sign === t.sign && f.eLayer === L && f.mag === m;
        }
        __name(isNormalFlat, "isNormalFlat");
        function cmpPosFlat(a, b) {
          var aSub = a.eLayer === 1 && a.mag < 0;
          var bSub = b.eLayer === 1 && b.mag < 0;
          if (aSub !== bSub) return aSub ? -1 : 1;
          if (a.eLayer !== b.eLayer) return a.eLayer > b.eLayer ? 1 : -1;
          if (a.mag !== b.mag) return a.mag > b.mag ? 1 : -1;
          return 0;
        }
        __name(cmpPosFlat, "cmpPosFlat");
        function isHugeTier1(t) {
          if (t.tier !== 1) return false;
          var m = t.inner;
          return m.sign === 1 && isFinite(m.layer) && (m.layer > 0 || m.array.length > 1 || m.array[0].length >= 3);
        }
        __name(isHugeTier1, "isHugeTier1");
        function isTinySubTier1(t) {
          if (t.tier !== 1) return false;
          return t.inner.sign === 2 || t.inner.sign === -2;
        }
        __name(isTinySubTier1, "isTinySubTier1");
        function isSubUnit(t) {
          if (t.tier === 0) {
            if (t.sign === 0 || isNaN(t.sign) || !isFinite(t.mag)) return false;
            if (t.eLayer === 0) return t.mag < 1;
            return t.eLayer === 1 && t.mag < 0;
          }
          return t.inner.sign === 2 || t.inner.sign === -2;
        }
        __name(isSubUnit, "isSubUnit");
        function isTiny(t) {
          return isSubUnit(t) && !(t.tier === 0 && t.eLayer === 0);
        }
        __name(isTiny, "isTiny");
        const _MetaNum = class _MetaNum {
          constructor(input, input2, input3, input4, input5, tag) {
            if (tag === _INTERNAL) {
              this.tier = input;
              this.sign = input2;
              this.eLayer = input3;
              this.mag = input4;
              this.inner = input5;
              return;
            }
            if (input === void 0 || input === null) {
              this.tier = 0;
              this.sign = 0;
              this.eLayer = 0;
              this.mag = 0;
              this.inner = void 0;
              return;
            }
            if (typeof input === "number" && input2 === void 0) {
              this.tier = 0;
              if (input === 0) {
                this.sign = 0;
                this.eLayer = 0;
                this.mag = 0;
              } else if (isFinite(input)) {
                var ax = input < 0 ? -input : input;
                this.sign = input < 0 ? -1 : 1;
                if (ax >= 1e-308 && ax <= MAX_SAFE_INTEGER) {
                  this.eLayer = 0;
                  this.mag = ax;
                } else {
                  this.eLayer = 1;
                  this.mag = Math.log10(ax);
                  if (this.mag === -308) {
                    this.eLayer = 0;
                    this.mag = 1e-308;
                  }
                }
              } else if (isNaN(input)) {
                this.sign = NaN;
                this.eLayer = 0;
                this.mag = NaN;
              } else {
                this.sign = input < 0 ? -1 : 1;
                this.eLayer = Infinity;
                this.mag = Infinity;
              }
              this.inner = void 0;
              return;
            }
            var res = input instanceof _MetaNum ? input : typeof input === "string" && input2 === void 0 ? _MetaNum.fromString(input) : fromCore(input2 !== void 0 ? new CoreMetaNum(input, input2, input3) : input);
            this.tier = res.tier;
            this.sign = res.sign;
            this.eLayer = res.eLayer;
            this.mag = res.mag;
            this.inner = res.inner ? res.inner.clone() : void 0;
          }
          static from(x) {
            return coerce(x);
          }
          static fromValue(x) {
            return new _MetaNum(x);
          }
          static fromValue_noAlloc(x) {
            return x instanceof _MetaNum ? x : coerce(x);
          }
          static fromCore(m) {
            return fromCore(m);
          }
          static fromMetaNum(m) {
            return fromCore(m);
          }
          static fromNumber(n) {
            return coerce(n);
          }
          static fromString(s) {
            if (typeof s === "string") {
              var t = s.trim();
              var fast = readGameNumber(t);
              if (fast !== null) return fast;
              if (PLAIN_DECIMAL.test(t)) {
                var n = Number(t);
                if (isFinite(n) && (n !== 0 || !/[1-9]/.test(t.replace(/[eE].*$/, "")))) return coerce(n);
              }
              var er = TIER0_E_REPEAT.exec(t), ec = er ? null : TIER0_E_COUNT.exec(t);
              if (er || ec) {
                var layers = er ? er[2].length : Number(ec[2]);
                var magE = Number(er ? er[3] : ec[3]);
                if (isFinite(magE) && layers >= 1 && (magE >= 0 || layers === 1)) {
                  var flat = normalizeFlat((er || ec)[1] === "-" ? -1 : 1, layers, magE);
                  if (flat.tier === 0 && flat.eLayer === layers && flat.mag === magE) return flat;
                }
              }
            }
            if (typeof s === "string" && Parse.needsWrittenOrder(t)) {
              var written = Parse.readLetters(t);
              if (written !== null) return fromCore(written);
            }
            if (typeof s === "string" && t.charCodeAt(0) !== 123) s = t.replace(/^(-?)(e+)(?=-\d[\d.,]*[eE]\d)/, function(all, minus, es) {
              return minus + es.toUpperCase();
            });
            var read = fromCore(CoreMetaNum.fromString(s));
            if (read.isNaN() && typeof s === "string" && Parse.levelText && /^-?(?:1\/|[eE]-)?(?:10\{+[\dωwA-Z]|\{10,|[\d.]+eps\d|(?:[A-Z][a-z]+|ε|eps)\d[\d,]*\(|[^\dA-Za-z\s().,^\/{}+|-]\()/.test(t)) return Parse.levelText(t);
            return read;
          }
          static fromJSON(j) {
            var o = typeof j === "string" ? tryParseJSON(j) : j;
            if (typeof o === "string") return _MetaNum.fromString(o);
            if (o && typeof o === "object" && !Array.isArray(o) && Array.isArray(o.array) && o.array.length === 1 && Array.isArray(o.array[0]) && o.array[0].length === 1 && !o.layer && typeof o.array[0][0] === "number" && o.array[0][0] > 0 && o.array[0][0] < 1 && (o.sign === 1 || o.sign === -1)) {
              return coerce(o.sign * o.array[0][0]);
            }
            return fromCore(CoreMetaNum.fromJSON(j));
          }
          static fromObject(o) {
            return fromCore(CoreMetaNum.fromObject(o));
          }
          static fromArray(a, s, l) {
            return fromCore(CoreMetaNum.fromArray(a, s, l));
          }
          static fromBigInt(b) {
            return fromCore(CoreMetaNum.fromBigInt(b));
          }
          // Lenient readers (Parse, above): "1/…", "…⁻¹" and "…^-1" for a
          // reciprocal, and NaN rather than 0 for text that is not the notation.
          static fromBeaf(s) {
            return fromCore(Parse ? Parse.readBeaf(s) : CoreMetaNum.fromBeaf(s));
          }
          static fromHyperE(s) {
            return fromCore(Parse ? Parse.readHyperE(s) : CoreMetaNum.fromHyperE(s));
          }
          // A negative mag from layer 2 up is break_eternity's reciprocal: (1, 3, -20) is 1/eee20.
          static fromComponents(sign, layer, mag) {
            if (layer >= 2 && mag < 0 && isFinite(mag) && sign !== 0) return normalizeFlat(sign, layer, -mag).rec();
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
          toCore() {
            return toCore(this);
          }
          toMetaNum() {
            return toCore(this);
          }
          clone() {
            if (this.tier === 0) return makeFlat(this.sign, this.eLayer, this.mag);
            return makeTier1(this.inner.clone());
          }
          // ── Predicates ────────────────────────────────────────────────────────
          isNaN() {
            return this.tier === 0 ? isNaN(this.sign) : this.inner.isNaN();
          }
          isNan() {
            return this.isNaN();
          }
          isZero() {
            if (this.tier === 0) return this.sign === 0;
            var c = this.inner;
            return c.layer === 0 && c.array.length === 1 && c.array[0].length === 1 && c.array[0][0] === 0;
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
          isPos() {
            return this.isPositive();
          }
          ispos() {
            return this.isPositive();
          }
          isNegative() {
            return this.tier === 0 ? this.sign === -1 : this.inner.isNegative();
          }
          isNeg() {
            return this.isNegative();
          }
          isneg() {
            return this.isNegative();
          }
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
          isInt() {
            return this.isInteger();
          }
          isint() {
            return this.isInteger();
          }
          // ── Sign / Unary ──────────────────────────────────────────────────────
          abs() {
            if (this.tier === 0) {
              return this.sign === -1 ? makeFlat(1, this.eLayer, this.mag) : this;
            }
            return fromCore(this.inner.abs());
          }
          absoluteValue() {
            return this.abs();
          }
          neg() {
            if (this.tier === 0) {
              if (this.sign === 0 || isNaN(this.sign)) return this;
              return makeFlat(-this.sign, this.eLayer, this.mag);
            }
            return fromCore(this.inner.neg());
          }
          negate() {
            return this.neg();
          }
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
          recip() {
            return this.rec();
          }
          reciprocate() {
            return this.rec();
          }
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
          compareTo(other) {
            return this.cmp(other);
          }
          eq(other) {
            return this.cmp(other) === 0;
          }
          equal(other) {
            return this.cmp(other) === 0;
          }
          equalsTo(other) {
            return this.cmp(other) === 0;
          }
          neq(other) {
            return this.cmp(other) !== 0;
          }
          notEqual(other) {
            return this.cmp(other) !== 0;
          }
          gt(other) {
            return this.cmp(other) === 1;
          }
          greaterThan(other) {
            return this.cmp(other) === 1;
          }
          gte(other) {
            var c = this.cmp(other);
            return c === 1 || c === 0;
          }
          greaterThanOrEqualTo(other) {
            return this.gte(other);
          }
          lt(other) {
            return this.cmp(other) === -1;
          }
          lessThan(other) {
            return this.cmp(other) === -1;
          }
          lte(other) {
            var c = this.cmp(other);
            return c === -1 || c === 0;
          }
          lessThanOrEqualTo(other) {
            return this.lte(other);
          }
          min(other) {
            var o = coerce(other);
            var c = this.cmp(o);
            return isNaN(c) ? T_NAN : c <= 0 ? this : o;
          }
          minimum(other) {
            return this.min(other);
          }
          max(other) {
            var o = coerce(other);
            var c = this.cmp(o);
            return isNaN(c) ? T_NAN : c >= 0 ? this : o;
          }
          maximum(other) {
            return this.max(other);
          }
          clamp(lo, hi) {
            return this.max(lo).min(hi);
          }
          clampMin(lo) {
            return this.max(lo);
          }
          clampMax(hi) {
            return this.min(hi);
          }
          cmpabs(other) {
            return this.abs().cmp(coerce(other).abs());
          }
          minabs(other) {
            var o = coerce(other);
            var c = this.cmpabs(o);
            return isNaN(c) ? T_NAN : c <= 0 ? this : o;
          }
          maxabs(other) {
            var o = coerce(other);
            var c = this.cmpabs(o);
            return isNaN(c) ? T_NAN : c >= 0 ? this : o;
          }
          // ── Arithmetic (Tier-0 flat + zero-alloc raw-number + O(1) saturation) ──
          add(other) {
            if (typeof other === "number") {
              if (other === 0) return this.isNaN() ? T_NAN : this;
              if (this.tier === 0 && isFinite(other) && isFinite(this.mag) && !isNaN(this.sign)) {
                if (this.sign === 0) return coerce(other);
                if (this.eLayer === 0) {
                  var sum0 = (this.sign === 1 ? this.mag : -this.mag) + other;
                  return coerce(sum0);
                }
                if (this.eLayer >= 2) return this;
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
          plus(other) {
            return this.add(other);
          }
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
          minus(other) {
            return this.sub(other);
          }
          mul(other) {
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
              if (this.sign === 0 && !isFinite(o.mag) || !isFinite(this.mag) && o.sign === 0) return T_NAN;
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
          times(other) {
            return this.mul(other);
          }
          div(other) {
            if (typeof other === "number") {
              if (other === 1) return this.isNaN() ? T_NAN : this;
              if (other === -1) return this.neg();
              if (other === 0) return this.isZero() || this.isNaN() ? T_NAN : this.isNegative() ? T_NEG_INF : T_POS_INF;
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
          divide(other) {
            return this.div(other);
          }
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
          generalLogarithm() {
            return this.log10();
          }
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
          ln() {
            return this.log10().mul(LN10);
          }
          naturalLogarithm() {
            return this.ln();
          }
          log2() {
            if (this.tier === 0 && this.sign === 1 && this.eLayer === 0 && isFinite(this.mag)) {
              return coerce(Math.log2(this.mag));
            }
            return this.log10().mul(LOG2_10);
          }
          // No real logarithm for base 0, base 1 or a missing base: NaN, as in the core.
          logBase(base) {
            if (base === void 0) return T_NAN;
            var bObj = coerce(base);
            var lb = bObj.log10();
            if (lb.sign === 0 || lb.sign === -1 && lb.mag === Infinity) return T_NAN;
            var res = this.log10().div(lb);
            if (this.tier === 0 && this.eLayer === 0 && this.sign === 1 && bObj.tier === 0 && bObj.eLayer === 0 && bObj.sign === 1 && res.tier === 0 && res.eLayer === 0 && isFinite(res.mag)) {
              var rv = res.sign * res.mag, w = Math.round(rv);
              if (Math.abs(rv - w) <= 1e-12 * Math.max(1, Math.abs(w)) && Math.pow(bObj.mag, w) === this.mag) {
                return coerce(w);
              }
            }
            return res;
          }
          log(base) {
            return this.logBase(base);
          }
          logarithm(base) {
            return this.logBase(base);
          }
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
          exp() {
            if (this.tier === 0 && this.eLayer === 0) {
              var ev = Math.exp(this.sign * this.mag);
              if (ev >= 1e-308 && ev <= MAX_SAFE_INTEGER) return makeFlat(1, 0, ev);
            }
            return this.mul(LOG10_E).pow10();
          }
          exponential() {
            return this.exp();
          }
          pow(other) {
            if (typeof other === "number") {
              if (other === 0) return this.isNaN() ? T_NAN : T_ONE;
              if (other === 1) return this.isNaN() ? T_NAN : this;
              if (other === -1) return this.isZero() ? T_POS_INF : this.rec();
              if (other === 2) return this.mul(this);
              if (this.tier === 0 && this.sign === 1 && isFinite(other) && isFinite(this.mag)) {
                if (this.eLayer === 0) {
                  var pv = Math.pow(this.mag, other);
                  if (isFinite(pv) && pv >= 1e-308 && pv <= MAX_SAFE_INTEGER) return makeFlat(1, 0, pv);
                } else if (this.eLayer === 1) {
                  var pe = this.mag * other;
                  if (isFinite(pe)) return normalizeFlat(1, 1, pe);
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
          toPower(other) {
            return this.pow(other);
          }
          pow_base(base) {
            return coerce(base).pow(this);
          }
          sqr() {
            return this.mul(this);
          }
          square() {
            return this.mul(this);
          }
          // x.cube() is x^3 (break_eternity). With an argument it is the core's short name for
          // cuboiter, x{ω^ω·2}y.
          cube(y) {
            return y === void 0 ? this.pow(3) : this.cuboiter(y);
          }
          sqrt() {
            return this.pow(0.5);
          }
          squareRoot() {
            return this.sqrt();
          }
          cbrt() {
            if (this.sign < 0) return this.abs().cbrt().neg();
            var root = this.pow(1 / 3), whole = Math.round(root.toNumber());
            return whole > 0 && whole < 208065 && this.eq(whole * whole * whole) ? new _MetaNum(whole) : root;
          }
          cubeRoot() {
            return this.cbrt();
          }
          root(other) {
            var o = coerce(other);
            if (this.isNegative() || o.isZero()) return fromCore(toCore(this).root(toCore(o)));
            var res = this.pow(o.rec());
            if (this.tier === 0 && this.eLayer === 0 && o.tier === 0 && o.eLayer === 0 && o.sign === 1 && o.mag === Math.floor(o.mag) && o.mag >= 2 && res.tier === 0 && res.eLayer === 0 && res.sign === 1) {
              var w = Math.round(res.mag);
              if (w > 0 && Math.abs(res.mag - w) <= 1e-12 * w && Math.pow(w, o.mag) === this.mag) return makeFlat(1, 0, w);
            }
            return res;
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
          ceiling() {
            return this.ceil();
          }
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
            return this.inner.sign < 0 ? this.ceil() : this.floor();
          }
          mod(other) {
            var o = coerce(other);
            if (this.tier === 0 && o.tier === 0 && this.eLayer === 0 && o.eLayer === 0) {
              var a = this.toNumber(), b = o.toNumber();
              if (b === 0) return isNaN(a) ? T_NAN : T_ZERO;
              return coerce(a % b);
            }
            return fromCore(toCore(this).mod(toCore(o)));
          }
          fmod(other) {
            return this.mod(other);
          }
          modular(other) {
            return this.mod(other);
          }
          // ── BreakEternity Trig & Hyperbolic Parity ────────────────────────────
          // Below 1e-308 (E-form or a reciprocal tower) x is its own sine, tangent, ... and
          // the cosines are 1. Values past the double range are the other non-plain case.
          sin() {
            if (this.isNaN() || this.isInfinite()) return T_NAN;
            if (isTiny(this)) return this;
            if (this.tier === 0 && this.eLayer === 0) return coerce(Math.sin(this.toNumber()));
            return T_ZERO;
          }
          cos() {
            if (this.isNaN() || this.isInfinite()) return T_NAN;
            if (isTiny(this)) return T_ONE;
            if (this.tier === 0 && this.eLayer === 0) return coerce(Math.cos(this.toNumber()));
            return T_ZERO;
          }
          tan() {
            if (this.isNaN() || this.isInfinite()) return T_NAN;
            if (isTiny(this)) return this;
            if (this.tier === 0 && this.eLayer === 0) return coerce(Math.tan(this.toNumber()));
            return T_ZERO;
          }
          asin() {
            return isTiny(this) ? this : coerce(Math.asin(this.toNumber()));
          }
          acos() {
            return coerce(Math.acos(this.toNumber()));
          }
          atan() {
            if (this.isNaN()) return T_NAN;
            if (isTiny(this)) return this;
            if (this.tier === 0 && this.eLayer === 0) return coerce(Math.atan(this.toNumber()));
            return coerce(this.sgn() * (Math.PI / 2));
          }
          sinh() {
            if (this.isNaN()) return T_NAN;
            if (isTiny(this)) return this;
            if (this.tier === 0 && this.eLayer === 0 && this.mag < 700) return coerce(Math.sinh(this.toNumber()));
            var res = this.abs().exp().mul(0.5);
            return this.isNegative() ? res.neg() : res;
          }
          cosh() {
            if (this.isNaN()) return T_NAN;
            if (isTiny(this)) return T_ONE;
            if (this.tier === 0 && this.eLayer === 0 && this.mag < 700) return coerce(Math.cosh(this.toNumber()));
            return this.abs().exp().mul(0.5);
          }
          tanh() {
            if (this.isNaN()) return T_NAN;
            if (isTiny(this)) return this;
            if (this.tier === 0 && this.eLayer === 0 && this.mag < 20) return coerce(Math.tanh(this.toNumber()));
            return coerce(this.sgn());
          }
          asinh() {
            if (this.isNaN()) return T_NAN;
            if (isTiny(this)) return this;
            if (this.tier === 0 && this.eLayer === 0 && this.mag < 1e150) return coerce(Math.asinh(this.toNumber()));
            var res = this.abs().ln().add(LN2);
            return this.isNegative() ? res.neg() : res;
          }
          acosh() {
            if (this.isNaN() || this.lt(1)) return T_NAN;
            if (this.tier === 0 && this.eLayer === 0 && this.mag < 1e150) return coerce(Math.acosh(this.toNumber()));
            return this.ln().add(LN2);
          }
          atanh() {
            return isTiny(this) ? this : coerce(Math.atanh(this.toNumber()));
          }
          // ── Conversions ───────────────────────────────────────────────────────
          toNumber() {
            if (this.tier === 0) {
              if (isNaN(this.sign)) return NaN;
              if (this.sign === 0) return 0;
              if (!isFinite(this.mag)) return this.sign < 0 ? -Infinity : Infinity;
              if (this.eLayer === 0) return this.sign < 0 ? -this.mag : this.mag;
              if (this.eLayer === 1) {
                if (this.mag > 308.25471555991675) return this.sign < 0 ? -Infinity : Infinity;
                if (this.mag < -324) return 0;
                var n = Math.pow(10, this.mag);
                return this.sign * (n === Infinity ? Number.MAX_VALUE : n);
              }
              return this.sign < 0 ? -Infinity : Infinity;
            }
            return this.inner.toNumber();
          }
          valueOf() {
            return this.toNumber();
          }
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
              if (isNormalFlat(this)) return text;
              return "M0:" + this.sign + ":" + this.eLayer + ":" + this.mag;
            }
            return this.inner.toExactString();
          }
          // The base MetaNum spelling, rounded to 6-8 significant digits.
          toRoundedString() {
            return toCore(this).toString();
          }
          toJSON() {
            if (this.tier === 0 && this.eLayer === 0 && this.sign !== 0 && !isNaN(this.sign) && this.mag < 1 && CoreMetaNum.serializeMode === 0) {
              return { sign: this.sign, array: [[this.mag]], layer: 0 };
            }
            if (CoreMetaNum.serializeMode !== 0) return this.toString();
            return toCore(this).toJSON();
          }
          // ── Guarded hyperop overrides (resolving K04 and K05 in MetaNum+) ──
          arrow(arrows) {
            var self2 = this;
            var lev = coerce(arrows);
            if (self2.eq(1) && lev.gte(1)) {
              return function(y) {
                var oy = coerce(y);
                if (oy.isNaN() || oy.isNegative()) return T_NAN;
                return T_ONE;
              };
            }
            if (typeof arrows === "number" && isFinite(arrows) && arrows >= 1 && arrows < 20 && !Number.isInteger(arrows) && self2.tier === 0 && self2.sign === 1 && self2.eLayer === 0 && self2.mag > 1 && typeof _MetaNum.megaLog === "function") {
              var nLev = Math.floor(arrows);
              var frac = arrows - nLev;
              var lev1 = nLev + 1;
              return function(y) {
                var oy = coerce(y);
                if (oy.isNaN() || oy.isNegative()) return T_NAN;
                if (oy.isZero()) return T_ONE;
                if (oy.eq(1)) return self2;
                if (oy.tier === 0 && oy.sign === 1 && oy.eLayer === 0 && oy.mag > 1) {
                  var cacheKey = self2.mag + "|" + nLev + "|" + oy.mag;
                  var theta0 = _theta0Cache.get(cacheKey);
                  if (theta0 === void 0) {
                    var target = self2.arrow(nLev)(oy);
                    if (target.eq(self2)) {
                      theta0 = 1;
                    } else {
                      var solved = _MetaNum.megaLog(target, self2, lev1);
                      theta0 = solved.isNaN() ? NaN : solved.toNumber();
                    }
                    if (isFinite(theta0) && theta0 > 0) {
                      if (_theta0Cache.size >= 64) _theta0Cache.clear();
                      _theta0Cache.set(cacheKey, theta0);
                    }
                  }
                  if (isFinite(theta0) && theta0 > 0) {
                    var theta = theta0 * Math.pow(oy.mag / theta0, frac);
                    return self2.arrow(lev1)(theta);
                  }
                }
                return fromCore(toCore(self2).arrow(toCore(lev))(toCore(oy)));
              };
            }
            var fn = toCore(self2).arrow(toCore(lev));
            return function(y) {
              return fromCore(fn(toCoreArg(coerce(y))));
            };
          }
          aperiote(y) {
            var oy = coerce(y);
            if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
            return fromCore(toCore(this).aperiote(toCoreArg(oy)));
          }
          expande(y) {
            var oy = coerce(y);
            if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
            return fromCore(toCore(this).expande(toCoreArg(oy)));
          }
          megote(y) {
            var oy = coerce(y);
            if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
            return fromCore(toCore(this).megote(toCoreArg(oy)));
          }
          epsilonate(y) {
            var oy = coerce(y);
            if (this.eq(1) && !oy.isNaN() && !oy.isNegative()) return T_ONE;
            if (oy.gt(1) && oy.lt(2)) {
              if (this.isNaN() || this.lte(0)) return T_NAN;
              if (!this.isFinite()) return T_POS_INF;
              var t = oy.toNumber() - 1;
              var level = EPS_MARKER_LEVELS[0];
              if (this.gt(1) && this.lt(4)) {
                var fit = _epsilonMarkerFit(this);
                if (fit.arrow > 0) return T_TEN.arrow(fit.arrow)(10 + t * 100);
                if (fit.level === null) return this.mul(fit.hi.div(this).pow(t));
                level = fit.level;
              }
              return this.max(fromCore(new CoreMetaNum([[10 + t * 100], level.slice()], 1, 0)));
            }
            return fromCore(toCore(this).epsilonate(toCoreArg(oy)));
          }
          // Same as the core hyper_log, except that a NaN from base 10 at a whole arrow level is
          // retried through the arrow coordinate (_arrowLogFallback). Diagnostics objects pass through.
          hyper_log(base) {
            var self2 = this;
            var inner = toCore(self2).hyper_log(toCoreArg(base));
            return function(arrows, options) {
              var res = wrapResult(inner(toCoreArg(arrows), options));
              if (res instanceof _MetaNum && res.isNaN()) {
                var alt = _arrowLogFallback(self2, base, arrows);
                if (alt !== null) return alt;
              }
              return res;
            };
          }
        };
        __name(_MetaNum, "MetaNum");
        let MetaNum = _MetaNum;
        function wrapResult(val) {
          if (val instanceof CoreMetaNum) return fromCore(val);
          if (typeof val === "function") {
            return function() {
              var coreArgs = new Array(arguments.length);
              for (var i = 0; i < arguments.length; i++) coreArgs[i] = toCoreArg(arguments[i]);
              return wrapResult(val.apply(this, coreArgs));
            };
          }
          return val;
        }
        __name(wrapResult, "wrapResult");
        var TAKES_TEXT = /^(?:to(?:Exact)?String|toStringWithDecimalPlaces|toJSON|toHyperE|toBeaf|toExponential|toFixed|toPrecision|format|from[A-Z]\w*|config|set|clone|getCantorLevel|_\w*)$/;
        var forwardedMethods = /* @__PURE__ */ Object.create(null);
        var coreProtoKeys = Object.keys(CoreMetaNum.prototype);
        for (var ki = 0; ki < coreProtoKeys.length; ki++) {
          var key = coreProtoKeys[ki];
          if (key === "constructor" || key in MetaNum.prototype) continue;
          forwardedMethods[key] = true;
          (function(methodName) {
            var raw = TAKES_TEXT.test(methodName);
            MetaNum.prototype[methodName] = function() {
              var coreSelf = toCore(this);
              var coreArgs = new Array(arguments.length);
              for (var j = 0; j < arguments.length; j++) {
                var a = arguments[j];
                coreArgs[j] = !raw ? toCoreArg(a) : a instanceof MetaNum ? toCore(a) : a;
              }
              return wrapResult(coreSelf[methodName].apply(coreSelf, coreArgs));
            };
          })(key);
        }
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
        var coreStaticKeys = Object.keys(CoreMetaNum);
        var forwardedStatics = /* @__PURE__ */ Object.create(null);
        for (var si = 0; si < coreStaticKeys.length; si++) {
          var sk = coreStaticKeys[si];
          if (sk in MetaNum) continue;
          var sv = CoreMetaNum[sk];
          if (sv instanceof CoreMetaNum) {
            MetaNum[sk] = fromCore(sv);
          } else if (typeof sv === "function") {
            forwardedStatics[sk] = true;
            (function(staticName) {
              var raw = TAKES_TEXT.test(staticName);
              MetaNum[staticName] = function() {
                var coreArgs = new Array(arguments.length);
                for (var j = 0; j < arguments.length; j++) {
                  var a = arguments[j];
                  coreArgs[j] = !raw ? toCoreArg(a) : a instanceof MetaNum ? toCore(a) : a;
                }
                return wrapResult(CoreMetaNum[staticName].apply(CoreMetaNum, coreArgs));
              };
            })(sk);
          } else {
            (function(name) {
              Object.defineProperty(MetaNum, name, {
                get: /* @__PURE__ */ __name(function() {
                  return CoreMetaNum[name];
                }, "get"),
                set: /* @__PURE__ */ __name(function(v) {
                  CoreMetaNum[name] = v;
                }, "set"),
                enumerable: true,
                configurable: true
              });
            })(sk);
          }
        }
        MetaNum.config = MetaNum.set = function(options) {
          CoreMetaNum.config(options);
          return MetaNum.prototype.constructor;
        };
        MetaNum.hyper_log = function(x, base, arrows, options) {
          var res = wrapResult(CoreMetaNum.hyper_log(toCoreArg(x), toCoreArg(base), toCoreArg(arrows), options));
          if (res instanceof MetaNum && res.isNaN()) {
            var alt = _arrowLogFallback(coerce(x), base, arrows);
            if (alt !== null) return alt;
          }
          return res;
        };
        var fastStatics = [
          "isPos",
          "isNeg",
          "isInt",
          "isNan",
          "isZero",
          "sgn",
          "recip",
          "fmod",
          "log2",
          "pLog10",
          "absLog10",
          "pow10",
          "pow_base",
          "sqr",
          "square",
          "trunc",
          "clamp",
          "clampMin",
          "clampMax",
          "cmpabs",
          "minabs",
          "maxabs",
          "sin",
          "cos",
          "tan",
          "asin",
          "acos",
          "atan",
          "sinh",
          "cosh",
          "tanh",
          "asinh",
          "acosh",
          "atanh"
        ];
        for (var fi = 0; fi < fastStatics.length; fi++) {
          (function(fnName) {
            MetaNum[fnName] = function(x) {
              var args = new Array(arguments.length - 1);
              for (var j = 1; j < arguments.length; j++) args[j - 1] = arguments[j];
              return coerce(x)[fnName].apply(coerce(x), args);
            };
          })(fastStatics[fi]);
        }
        function plainNumber(v) {
          if (typeof v === "number") return v;
          var t = v instanceof MetaNum ? v : coerce(v);
          if (t.tier !== 0 || t.eLayer !== 0) return NaN;
          return t.sign === 0 ? 0 : t.sign * t.mag;
        }
        __name(plainNumber, "plainNumber");
        function isBaseTen(b) {
          if (b === void 0 || b === 10) return true;
          if (typeof b === "number") return false;
          var t = b instanceof MetaNum ? b : coerce(b);
          return t.tier === 0 && t.sign === 1 && t.eLayer === 0 && t.mag === 10;
        }
        __name(isBaseTen, "isBaseTen");
        var ITERATED_LOG_LOOP_MAX = 100;
        function iteratedLog(x, base, times) {
          var n = plainNumber(times);
          if (x.isNaN() || isNaN(n) && coerce(times).isNaN()) return T_NAN;
          if (isNaN(n)) return fromCore(toCore(x).iteratedlog(isBaseTen(base) ? 10 : toCoreArg(coerce(base)), toCoreArg(coerce(times))));
          if (n < 0) return (isBaseTen(base) ? T_TEN : coerce(base)).tetrate(-n, x);
          if (n === 0) return x;
          var ten = isBaseTen(base);
          if (!ten) {
            var bObj = coerce(base);
            if (bObj.isNaN() || bObj.lte(0) || bObj.eq(1)) return T_NAN;
          }
          var whole = Math.floor(n), rest = n - whole;
          var cur = x;
          if (ten && cur.tier === 0 && cur.sign === 1 && isFinite(cur.mag) && whole >= 1) {
            var drop = Math.min(whole, cur.eLayer);
            if (drop > 0) {
              cur = normalizeFlat(1, cur.eLayer - drop, cur.mag);
              whole -= drop;
            }
          }
          if (whole > ITERATED_LOG_LOOP_MAX) {
            cur = fromCore(toCore(cur).iteratedlog(ten ? 10 : toCoreArg(coerce(base)), whole));
            whole = 0;
          }
          var bLog = ten || whole === 0 ? null : coerce(base).log10();
          while (whole > 0 && !cur.isNaN()) {
            cur = ten ? cur.log10() : cur.log10().div(bLog);
            whole--;
          }
          if (rest > 0 && !cur.isNaN()) cur = towerAt(ten ? T_TEN : coerce(base), heightOf(cur, ten ? T_TEN : coerce(base)).sub(rest));
          return cur;
        }
        __name(iteratedLog, "iteratedLog");
        function heightOf(x, base) {
          return x.lt(0) && base.gt(1) ? base.pow(x).sub(2) : x.slog(base);
        }
        __name(heightOf, "heightOf");
        function towerAt(base, h) {
          var hn = plainNumber(h);
          if (hn >= 0 || isNaN(hn)) return base.tetrate(h);
          if (hn >= -1) return base.tetrate(hn + 1).logBase(base);
          if (hn >= -2) return base.tetrate(hn + 2).logBase(base).logBase(base);
          return T_NAN;
        }
        __name(towerAt, "towerAt");
        MetaNum.prototype.iteratedlog = function(a, b) {
          if (arguments.length >= 2) return iteratedLog(this, a, b === void 0 ? 1 : b);
          return iteratedLog(this, 10, a === void 0 ? 1 : a);
        };
        MetaNum.iteratedlog = function(x, a, b) {
          if (arguments.length >= 3) return iteratedLog(coerce(x), a, b === void 0 ? 1 : b);
          return iteratedLog(coerce(x), 10, a === void 0 ? 1 : a);
        };
        function tetrateTenFast(height, payload) {
          var h = plainNumber(height);
          if (!(h >= 0 && h === Math.floor(h))) return null;
          var p = payload === void 0 ? T_ONE : payload instanceof MetaNum ? payload : coerce(payload);
          if (p.tier !== 0 || isNaN(p.sign) || p.sign < 0 || !isFinite(p.mag)) return null;
          if (h === 0) return p;
          if (p.sign === 0) {
            if (h - 1 > MAX_SAFE_INTEGER) return null;
            return normalizeFlat(1, h - 1, 1);
          }
          if (p.eLayer + h > MAX_SAFE_INTEGER) return null;
          return normalizeFlat(1, p.eLayer + h, p.mag);
        }
        __name(tetrateTenFast, "tetrateTenFast");
        var coreTetrate = MetaNum.prototype.tetrate;
        MetaNum.prototype.tetrate = MetaNum.prototype.tetr = function(other, payload) {
          if (this.tier === 0 && this.sign === 1 && this.eLayer === 0 && this.mag === 10) {
            var fast = tetrateTenFast(other, payload);
            if (fast !== null) return fast;
          }
          return coreTetrate.apply(this, arguments);
        };
        MetaNum.prototype.iteratedexp = function(other, payload) {
          return this.tetrate(other, payload);
        };
        MetaNum.tetrate = MetaNum.tetr = function(x, y, payload) {
          return coerce(x).tetrate(y, payload);
        };
        MetaNum.iteratedexp = function(x, y, payload) {
          return coerce(x).tetrate(y, payload);
        };
        var coreSlog = MetaNum.prototype.slog;
        MetaNum.prototype.slog = function(base) {
          if (this.tier === 0 && this.sign === 1 && isFinite(this.mag) && isBaseTen(base) && (this.eLayer > 0 ? this.mag >= 0 : this.mag >= 1)) {
            var r = this.eLayer;
            var v = this.mag;
            if (r === 0) {
              if (v === 1) return T_ZERO;
              if (v === 10) return T_ONE;
              if (v <= 1e10) {
                var sl = 0;
                while (v > 1 && sl < 10) {
                  v = Math.log(v) / LN10;
                  sl++;
                }
                var res0 = sl + v - 1;
                if (isFinite(res0) && res0 >= 0) return coerce(res0);
                return coreSlog.apply(this, arguments);
              }
            }
            for (var i = 0; i < 100 && v > 1; i++) {
              v = Math.log10(v);
              r++;
            }
            if (v <= 1) return coerce(r + v - 1);
          }
          return coreSlog.apply(this, arguments);
        };
        MetaNum.slog = function(x, base) {
          return coerce(x).slog(base);
        };
        var coreLayeradd = MetaNum.prototype.layeradd;
        MetaNum.prototype.layeradd = function(other, base) {
          if (other === void 0 || other === null) other = 1;
          var n = plainNumber(other);
          if (n < 0 && !this.isNaN()) return iteratedLog(this, base === void 0 || base === null ? 10 : base, -n);
          if (n >= 0 && n === Math.floor(n) && isBaseTen(base === null ? void 0 : base) && this.tier === 0 && this.sign >= 0) {
            var fast = tetrateTenFast(n, this);
            if (fast !== null) return fast;
          }
          if (n > 0 && this.lt(0)) {
            var up = base === void 0 || base === null ? T_TEN : coerce(base);
            if (up.gt(1)) return towerAt(up, heightOf(this, up).add(n));
          }
          return coreLayeradd.apply(this, arguments);
        };
        MetaNum.prototype.layeradd10 = function(other) {
          return this.layeradd(other, 10);
        };
        MetaNum.layeradd = function(x, y, base) {
          return coerce(x).layeradd(y, base);
        };
        MetaNum.layeradd10 = function(x, y) {
          return coerce(x).layeradd(y, 10);
        };
        var coreAffordGeometric = MetaNum.affordGeometricSeries;
        MetaNum.sumGeometricSeries = function(numItems, start, ratio, numItemsStart) {
          var n = coerce(numItems).sub(numItemsStart === void 0 ? T_ZERO : coerce(numItemsStart));
          start = coerce(start);
          ratio = coerce(ratio);
          if (n.lte(T_ZERO)) return T_ZERO;
          if (ratio.eq(T_ONE)) return start.mul(n);
          return start.mul(T_ONE.sub(ratio.pow(n))).div(T_ONE.sub(ratio));
        };
        MetaNum.affordGeometricSeries = function(resourcesAvailable, priceStart, priceRatio, currentOwned) {
          var res = coerce(resourcesAvailable), p0 = coerce(priceStart), r = coerce(priceRatio), own = coerce(currentOwned);
          if (res.tier === 0 && p0.tier === 0 && r.tier === 0 && own.tier === 0 && res.isFinite() && p0.isFinite() && r.isFinite() && own.isFinite() && res.sign >= 0 && p0.sign > 0 && r.sign > 0 && !r.eq(T_ONE) && own.sign >= 0 && own.isInteger()) {
            var first = p0.mul(r.pow(own));
            if (res.lt(first)) return T_ZERO;
            var est = res.mul(r.sub(T_ONE)).div(first).add(T_ONE).log10().div(r.log10());
            var e = est.toNumber();
            if (e >= 0 && e < MAX_SAFE_INTEGER) {
              var affordable = /* @__PURE__ */ __name(function(n) {
                return MetaNum.sumGeometricSeries(n, first, r).lte(res);
              }, "affordable");
              var lo = Math.floor(e), hi = lo + 1;
              if ((lo === 0 || affordable(lo)) && !affordable(hi)) return coerce(lo);
              var step = Math.max(2, Math.ceil(e * 4e-15));
              var tries = 0;
              while (lo > 0 && !affordable(lo) && tries++ < 60) {
                hi = lo;
                lo = Math.max(0, lo - step);
                step *= 2;
              }
              while (affordable(hi) && tries++ < 120) {
                lo = hi;
                hi = Math.min(MAX_SAFE_INTEGER, hi + step);
                step *= 2;
              }
              if (tries < 120 && affordable(lo) && !affordable(hi)) {
                while (hi - lo > 1) {
                  var mid = lo + Math.floor((hi - lo) / 2);
                  if (affordable(mid)) lo = mid;
                  else hi = mid;
                }
                return coerce(lo);
              }
            }
          }
          return coreAffordGeometric.apply(MetaNum, arguments);
        };
        (function() {
          var forwardRe = /^function\s*\(([\w\s,]*)\)\s*\{\s*return (?:new MetaNum\((\w+)\)|\((\w+) instanceof MetaNum \? \w+ : new MetaNum\(\w+\)\))\.(\w+)\(([\w\s,]*)\);?\s*\}$/;
          var ordinalRe = /^function\s*\(x, y\)\s*\{\s*return Q\._hyperopFromOrdinal\(x, y, \[[\d,\s]*\]\);?\s*\}$/;
          var keys = Object.keys(forwardedStatics);
          for (var i = 0; i < keys.length; i++) {
            var name = keys[i];
            var body = Function.prototype.toString.call(CoreMetaNum[name]);
            var m = forwardRe.exec(body);
            if (!m && ordinalRe.test(body)) {
              var full = keys.filter(function(k) {
                return CoreMetaNum[k] === CoreMetaNum[name];
              }).sort(function(p, q) {
                return q.length - p.length;
              })[0];
              m = [body, "x, y", "x", void 0, full, "y"];
            }
            if (!m || !(m[4] in MetaNum.prototype)) continue;
            if (name !== m[4] && forwardedMethods[name]) MetaNum.prototype[name] = MetaNum.prototype[m[4]];
            var params = m[1].split(",").map(function(s) {
              return s.trim();
            }).filter(Boolean);
            var args = m[5].split(",").map(function(s) {
              return s.trim();
            }).filter(Boolean);
            if (params.length === 0 || (m[2] || m[3]) !== params[0] || args.join(",") !== params.slice(1).join(",")) continue;
            (function(name2, methodName, arity) {
              var method = MetaNum.prototype[name2 in MetaNum.prototype ? name2 : methodName];
              MetaNum[name2] = arity === 1 ? function(x) {
                return method.call(coerce(x));
              } : arity === 2 ? function(x, y) {
                return method.call(coerce(x), y);
              } : function(x) {
                var rest = new Array(arguments.length - 1);
                for (var j = 1; j < arguments.length; j++) rest[j - 1] = arguments[j];
                return method.apply(coerce(x), rest);
              };
            })(name, m[4], params.length);
          }
        })();
        MetaNum.setForeignObjectReader = function(fn) {
          foreignObjectReader = typeof fn === "function" ? fn : null;
        };
        MetaNum.Core = CoreMetaNum;
        MetaNum.Parse = Parse;
        (function() {
          function toCanonicalString(x) {
            var m = MetaNum.fromValue_noAlloc(x);
            if (m.isNaN()) return "NaN";
            if (m.isZero()) return "0";
            if (m.isInfinite()) return m.isNegative() ? "-Infinity" : "Infinity";
            if (m.tier === 0) {
              if (m.eLayer === 0) {
                return String(m.sign < 0 ? -m.mag : m.mag);
              }
              return "M0:" + m.sign + ":" + m.eLayer + ":" + m.mag;
            }
            var c = m.inner;
            var rows = new Array(c.array.length);
            for (var i = 0; i < c.array.length; i++) {
              rows[i] = c.array[i].join(",");
            }
            return "M1:" + c.sign + ":" + c.layer + ":" + rows.join(";");
          }
          __name(toCanonicalString, "toCanonicalString");
          function fromCanonicalString(str) {
            if (typeof str !== "string") return MetaNum.from(str);
            var s = str.trim();
            if (s === "NaN") return MetaNum.NaN;
            if (s === "0") return MetaNum.ZERO;
            if (s === "Infinity") return MetaNum.POSITIVE_INFINITY;
            if (s === "-Infinity") return MetaNum.NEGATIVE_INFINITY;
            if (s.indexOf("M0:") === 0) {
              var p0 = s.split(":");
              return MetaNum.fromComponents(Number(p0[1]), Number(p0[2]), Number(p0[3]));
            }
            if (s.indexOf("M1:") === 0) {
              var p1 = s.split(":");
              var sign = Number(p1[1]);
              var layer = Number(p1[2]);
              var rowStrs = p1.slice(3).join(":").split(";");
              var arr = new Array(rowStrs.length);
              for (var i = 0; i < rowStrs.length; i++) {
                var cols = rowStrs[i].split(",");
                var row = new Array(cols.length);
                for (var j = 0; j < cols.length; j++) row[j] = Number(cols[j]);
                arr[i] = row;
              }
              var core = new CoreMetaNum();
              core.array = arr;
              core.sign = sign;
              core.layer = layer;
              return MetaNum.fromCore(core);
            }
            var plain = Number(s);
            if (s !== "" && isFinite(plain) && (plain !== 0 || !/[1-9]/.test(s.replace(/[eE].*$/, "")))) return MetaNum.from(plain);
            return new MetaNum(s);
          }
          __name(fromCanonicalString, "fromCanonicalString");
          function encodeSignCode(sign, isNan, isInf, isNeg) {
            if (isNan) return 5;
            if (isInf) return isNeg ? 7 : 6;
            if (sign === 0) return 0;
            if (sign === 1) return 1;
            if (sign === -1) return 2;
            if (sign === 2) return 3;
            if (sign === -2) return 4;
            return 1;
          }
          __name(encodeSignCode, "encodeSignCode");
          function decodeSignCode(code) {
            if (code === 0) return 0;
            if (code === 1) return 1;
            if (code === 2) return -1;
            if (code === 3) return 2;
            if (code === 4) return -2;
            return NaN;
          }
          __name(decodeSignCode, "decodeSignCode");
          function writeVarint(out, n) {
            var v = Math.floor(n);
            while (v >= 128) {
              out.push(v & 127 | 128);
              v = Math.floor(v / 128);
            }
            out.push(v & 127);
          }
          __name(writeVarint, "writeVarint");
          function readVarint(bytes, state) {
            var result = 0;
            var mul = 1;
            while (state.pos < bytes.length) {
              var b = bytes[state.pos++];
              result += (b & 127) * mul;
              if ((b & 128) === 0) return result;
              mul *= 128;
            }
            throw new Error("[MetaNum+ Codec] Truncated varint");
          }
          __name(readVarint, "readVarint");
          var f64Buf = new ArrayBuffer(8);
          var f64View = new DataView(f64Buf);
          var f64Bytes = new Uint8Array(f64Buf);
          function writeF64(out, val) {
            f64View.setFloat64(0, val, true);
            for (var i = 0; i < 8; i++) out.push(f64Bytes[i]);
          }
          __name(writeF64, "writeF64");
          function readF64(bytes, state) {
            if (state.pos + 8 > bytes.length) throw new Error("[MetaNum+ Codec] Truncated number");
            for (var i = 0; i < 8; i++) f64Bytes[i] = bytes[state.pos++];
            return f64View.getFloat64(0, true);
          }
          __name(readF64, "readF64");
          function toBinary(x) {
            var m = MetaNum.fromValue_noAlloc(x);
            var isNan = m.isNaN();
            var isInf = m.isInfinite();
            var isNeg = m.isNegative();
            var code = encodeSignCode(m.sign, isNan, isInf, isNeg);
            if (isNan || isInf || m.isZero()) {
              return new Uint8Array([code << 1]);
            }
            var out = [];
            if (m.tier === 0) {
              out.push(code << 1);
              writeVarint(out, m.eLayer);
              writeF64(out, m.mag);
              return new Uint8Array(out);
            }
            var c = m.inner;
            var cCode = encodeSignCode(c.sign, false, false, false);
            out.push(cCode << 1 | 1);
            writeVarint(out, c.layer);
            writeVarint(out, c.array.length);
            for (var i = 0; i < c.array.length; i++) {
              var row = c.array[i];
              writeVarint(out, row.length);
              for (var j = 0; j < row.length; j++) writeF64(out, row[j]);
            }
            return new Uint8Array(out);
          }
          __name(toBinary, "toBinary");
          function fromBinary(bytes) {
            var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
            if (u8.length === 0) throw new Error("[MetaNum+ Codec] No data");
            var header = u8[0];
            var tier = header & 1;
            var code = header >>> 1;
            if (code === 0) return MetaNum.ZERO;
            if (code === 5) return MetaNum.NaN;
            if (code === 6) return MetaNum.POSITIVE_INFINITY;
            if (code === 7) return MetaNum.NEGATIVE_INFINITY;
            var sign = decodeSignCode(code);
            var state = { pos: 1 };
            if (tier === 0) {
              var eLayer = readVarint(u8, state);
              var mag = readF64(u8, state);
              return MetaNum.fromComponents(sign, eLayer, mag);
            }
            var layer = readVarint(u8, state);
            var numRows = readVarint(u8, state);
            var arr = new Array(numRows);
            for (var i = 0; i < numRows; i++) {
              var rowLen = readVarint(u8, state);
              var row = new Array(rowLen);
              for (var j = 0; j < rowLen; j++) row[j] = readF64(u8, state);
              arr[i] = row;
            }
            var coreBin = new CoreMetaNum();
            coreBin.array = arr;
            coreBin.sign = sign;
            coreBin.layer = layer;
            return MetaNum.fromCore(coreBin);
          }
          __name(fromBinary, "fromBinary");
          var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
          var B64_REV = new Int16Array(128).fill(-1);
          for (var bi = 0; bi < B64.length; bi++) B64_REV[B64.charCodeAt(bi)] = bi;
          function toBase64(x) {
            var u8 = toBinary(x);
            var out = "";
            var i = 0;
            for (; i + 2 < u8.length; i += 3) {
              var n = u8[i] << 16 | u8[i + 1] << 8 | u8[i + 2];
              out += B64[n >>> 18 & 63] + B64[n >>> 12 & 63] + B64[n >>> 6 & 63] + B64[n & 63];
            }
            if (i < u8.length) {
              var a = u8[i];
              var b = i + 1 < u8.length ? u8[i + 1] : 0;
              var n2 = a << 16 | b << 8;
              out += B64[n2 >>> 18 & 63] + B64[n2 >>> 12 & 63];
              if (i + 1 < u8.length) out += B64[n2 >>> 6 & 63];
            }
            return out;
          }
          __name(toBase64, "toBase64");
          function fromBase64(str) {
            var s = str.replace(/=+$/, "");
            if (/[^\w-]/.test(s) || s.length % 4 === 1) throw new Error("[MetaNum+ Codec] Not Base64 text");
            var len = s.length;
            var outLen = Math.floor(len * 3 / 4);
            var u8 = new Uint8Array(outLen);
            var p = 0;
            for (var i = 0; i < len; i += 4) {
              var c0 = B64_REV[s.charCodeAt(i)];
              var c1 = B64_REV[s.charCodeAt(i + 1)];
              var c2 = i + 2 < len ? B64_REV[s.charCodeAt(i + 2)] : 0;
              var c3 = i + 3 < len ? B64_REV[s.charCodeAt(i + 3)] : 0;
              var n = c0 << 18 | c1 << 12 | c2 << 6 | c3;
              u8[p++] = n >>> 16 & 255;
              if (p < outLen) u8[p++] = n >>> 8 & 255;
              if (p < outLen) u8[p++] = n & 255;
            }
            return fromBinary(u8);
          }
          __name(fromBase64, "fromBase64");
          var codec = {
            toCanonicalString,
            fromCanonicalString,
            toBinary,
            fromBinary,
            toBase64,
            fromBase64
          };
          MetaNum.prototype.toCanonicalString = function() {
            return toCanonicalString(this);
          };
          MetaNum.prototype.toBinary = function() {
            return toBinary(this);
          };
          MetaNum.prototype.toBase64 = function() {
            return toBase64(this);
          };
          MetaNum.toCanonicalString = toCanonicalString;
          MetaNum.fromCanonicalString = fromCanonicalString;
          MetaNum.toBinary = toBinary;
          MetaNum.fromBinary = fromBinary;
          MetaNum.toBase64 = toBase64;
          MetaNum.fromBase64 = fromBase64;
        })();
        (function() {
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
            if (raw <= 1e3) return raw;
            return 1e3 + Math.log10(raw / 1e3) * 100;
          }
          __name(slogSmooth, "slogSmooth");
          function rankPositiveGte1(m) {
            if (m.tier === 0) {
              if (!isFinite(m.mag)) return Infinity;
              return slogSmooth(m.eLayer, m.mag);
            }
            var c = m.inner;
            if (c.layer > 0) {
              var topL = c.array.length > 1 ? c.array[c.array.length - 1] : c.array[0];
              var tieL = Math.log10(Math.max(1, (topL[0] || 0) + 1)) * 0.01;
              return 1e5 + Math.log10(c.layer + 1) * 1e4 + c.array.length * 10 + tieL;
            }
            if (c.array.length > 1) {
              var top = c.array[c.array.length - 1];
              var deg = top.length;
              var lead = top[deg - 1] || 0;
              var cnt = top[0] || 0;
              return 2e4 + deg * 1e3 + Math.log10(lead + 2) * 50 + Math.log10(cnt + 2) * 2 + c.array.length * 0.01;
            }
            var r0 = c.array[0];
            var highest = r0.length - 1;
            while (highest > 0 && !r0[highest]) highest--;
            if (highest <= 1) {
              return slogSmooth(r0[1] || 0, r0[0]);
            }
            var main = Math.log10((r0[highest] || 0) + 2) * 5;
            var sub = highest >= 2 ? Math.log10((r0[highest - 1] || 0) + 2) * 0.1 : 0;
            var baseTie = Math.log10(Math.max(1, r0[0]) + 1) * 1e-4;
            return 3e3 + highest * 100 + main + sub + baseTie;
          }
          __name(rankPositiveGte1, "rankPositiveGte1");
          function toRank(x) {
            var m = MetaNum.fromValue_noAlloc(x);
            if (m.isNaN()) return NaN;
            if (m.isZero()) return 0;
            if (m.isInfinite()) return m.isNegative() ? -Infinity : Infinity;
            var neg = m.isNegative();
            var am = neg ? m.abs() : m;
            var r;
            if (am.lt(1)) {
              r = 1 / (1 + rankPositiveGte1(am.rec()));
            } else {
              r = 1 + rankPositiveGte1(am);
            }
            return neg ? -r : r;
          }
          __name(toRank, "toRank");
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
            while (cHi < 0 && expand < 60) {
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
              if (isFinite(rLo) && isFinite(rHi) && rHi > rLo && i % 3 !== 2) {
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
              if (cMid < 0 || fMid.isNaN()) {
                lo = mid;
                rLo = toRank(fMid);
              } else {
                hi = mid;
                rHi = toRank(fMid);
              }
            }
            return MetaNum.from(0.5 * (lo + hi));
          }
          __name(solveIncreasing, "solveIncreasing");
          function makeForwardOp(base, level) {
            if (typeof level === "string") {
              var l = level.trim().toLowerCase();
              if (l === "\u03C9" || l === "w" || l === "aperiote") {
                return function(y) {
                  return base.aperiote(y);
                };
              }
              if (l === "\u03C9+1" || l === "w+1" || l === "expande") {
                return function(y) {
                  return base.expande(y);
                };
              }
              if (l === "\u03B50" || l === "\u03B5\u2080" || l === "e_0" || l === "epsilonate") {
                return function(y) {
                  return base.epsilonate(y);
                };
              }
            }
            var levNum = MetaNum.from(level);
            return function(y) {
              return base.arrow(levNum)(y);
            };
          }
          __name(makeForwardOp, "makeForwardOp");
          function megaLog(target, base, level, opts) {
            var t = MetaNum.fromValue_noAlloc(target);
            var b = MetaNum.fromValue_noAlloc(base);
            if (t.isNaN() || b.isNaN()) return MetaNum.NaN;
            if (typeof level === "number") {
              if (level === 0) return t.div(b);
              if (level === 1) return t.logBase(b);
            }
            var op = makeForwardOp(b, level);
            var lowest = typeof level === "string" && isNaN(Number(level)) ? 1 : 0;
            var tol = opts && opts.tol || 1e-12;
            var maxIter = opts && opts.maxIter || 64;
            return solveIncreasing(op, t, lowest, 10, maxIter, tol);
          }
          __name(megaLog, "megaLog");
          function megaRoot(target, height, level, opts) {
            var t = MetaNum.fromValue_noAlloc(target);
            var h = MetaNum.fromValue_noAlloc(height);
            if (t.isNaN() || h.isNaN()) return MetaNum.NaN;
            if (typeof level === "number") {
              if (level === 0) return t.div(h);
              if (level === 1) return t.root(h);
            }
            var tol = opts && opts.tol || 1e-12;
            var maxIter = opts && opts.maxIter || 64;
            return solveIncreasing(
              function(x) {
                return makeForwardOp(MetaNum.from(x), level)(h);
              },
              t,
              1.000001,
              10,
              maxIter,
              tol
            );
          }
          __name(megaRoot, "megaRoot");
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
            var tol = opts && opts.tol || 1e-10;
            var maxIter = opts && opts.maxIter || 60;
            return solveIncreasing(
              function(L) {
                return b.arrow(L)(h);
              },
              t,
              1,
              10,
              maxIter,
              tol
            );
          }
          __name(megaLevel, "megaLevel");
          var api = {
            toRank,
            megaLog,
            megaRoot,
            megaLevel
          };
          MetaNum.toRank = toRank;
          MetaNum.megaLog = megaLog;
          MetaNum.megaRoot = megaRoot;
          MetaNum.megaLevel = megaLevel;
          MetaNum.prototype.toRank = function() {
            return toRank(this);
          };
        })();
        function hideMethods(proto) {
          Object.keys(proto).forEach(function(key2) {
            Object.defineProperty(proto, key2, { enumerable: false });
          });
        }
        __name(hideMethods, "hideMethods");
        MetaNum.PLUS_VERSION = "0.2.0";
        var MetaNumClass = MetaNum;
        hideMethods(MetaNumClass.prototype);
        var MetaNumExport = /* @__PURE__ */ __name(function MetaNum2(input, input2, input3, input4, input5) {
          return new MetaNumClass(input, input2, input3, input4, input5);
        }, "MetaNum");
        MetaNumExport.prototype = MetaNumClass.prototype;
        Object.defineProperty(MetaNumClass.prototype, "constructor", {
          value: MetaNumExport,
          writable: true,
          configurable: true
        });
        Object.getOwnPropertyNames(MetaNumClass).forEach(function(key2) {
          if (key2 === "length" || key2 === "name" || key2 === "prototype") return;
          Object.defineProperty(MetaNumExport, key2, Object.getOwnPropertyDescriptor(MetaNumClass, key2));
        });
        MetaNumExport["default"] = MetaNumExport.MetaNum = MetaNumExport;
        MetaNumExport.TierNum = MetaNumExport;
        if (typeof module !== "undefined" && module.exports) {
          module.exports = MetaNumExport;
        } else {
          globalScope.MetaNum = MetaNumExport;
        }
      })(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
    }
  });

  // metanum-scorer.js
  var require_metanum_scorer = __commonJS({
    "metanum-scorer.js"(exports, module) {
      (function(globalScope) {
        "use strict";
        var MetaNum = typeof module !== "undefined" && module.exports ? require_metanum_plus() : globalScope.MetaNumPlus || globalScope.MetaNum;
        var TierNum = MetaNum;
        function toTier(x) {
          return x instanceof TierNum ? x : TierNum.from(x);
        }
        __name(toTier, "toTier");
        function createScorer(segments, options) {
          if (!Array.isArray(segments) || segments.length === 0) {
            throw new Error("[MetaNum+ Scorer] segments must be a non-empty array");
          }
          var opts = options || {};
          var checkMonotonicity = opts.checkMonotonicity !== false;
          var checkContiguity = opts.checkContiguity !== false;
          var compiled = new Array(segments.length);
          var acc = opts.baseOffset !== void 0 ? opts.baseOffset : 0;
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
            if (!minVal.lt(maxVal)) {
              throw new Error("[MetaNum+ Scorer] segment " + i + " requires min < max");
            }
            if (i > 0 && checkContiguity) {
              var prevMax = compiled[i - 1].max;
              if (!prevMax.eq(minVal)) {
                throw new Error(
                  "[MetaNum+ Scorer] segment " + i + " min (" + minVal.toString() + ") does not match previous max (" + prevMax.toString() + ")"
                );
              }
            }
            var weight = seg.weight !== void 0 ? seg.weight : 10;
            if (!(typeof weight === "number" && isFinite(weight) && weight > 0)) {
              throw new Error("[MetaNum+ Scorer] segment " + i + " weight must be > 0");
            }
            var fMin = seg.func(minVal);
            var fMax = seg.func(maxVal);
            if (!isFinite(fMin) || !isFinite(fMax) || fMax <= fMin) {
              throw new Error(
                "[MetaNum+ Scorer] segment " + i + " (" + (seg.label || i) + ") func must be finite and strictly increasing: f(min)=" + fMin + ", f(max)=" + fMax
              );
            }
            var fSpan = fMax - fMin;
            if (checkMonotonicity && typeof seg.invFunc === "function") {
              var prevF = fMin;
              for (var k = 1; k < 4; k++) {
                var u = k / 4;
                var sample = toTier(seg.invFunc(u));
                var fs = seg.func(sample);
                if (!(fs >= prevF - 1e-9 && fs <= fMax + 1e-9)) {
                  throw new Error(
                    "[MetaNum+ Scorer] segment " + i + " (" + (seg.label || i) + ") failed monotonicity check at u=" + u + ": f=" + fs + " vs prev=" + prevF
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
              weight,
              scoreStart: acc,
              scoreEnd: acc + weight,
              fMin,
              fMax,
              fSpan,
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
            var lo = 0;
            var hi = compiled.length - 1;
            while (lo <= hi) {
              var mid = lo + hi >>> 1;
              var s = compiled[mid];
              if (t.lt(s.min)) {
                hi = mid - 1;
              } else if (t.gt(s.max)) {
                lo = mid + 1;
              } else {
                var raw = s.func(t);
                var u2 = (raw - s.fMin) / s.fSpan;
                if (u2 < 0) u2 = 0;
                else if (u2 > 1) u2 = 1;
                return s.scoreStart + u2 * s.weight;
              }
            }
            return hi >= 0 ? compiled[hi].scoreEnd : compiled[0].scoreStart;
          }
          __name(score, "score");
          function fromScore(sVal) {
            if (isNaN(sVal)) return TierNum.NaN;
            if (sVal <= compiled[0].scoreStart) return firstMin;
            if (sVal >= totalScore) return lastMax;
            var lo = 0;
            var hi = compiled.length - 1;
            while (lo <= hi) {
              var mid = lo + hi >>> 1;
              var seg2 = compiled[mid];
              if (sVal < seg2.scoreStart) {
                hi = mid - 1;
              } else if (sVal > seg2.scoreEnd) {
                lo = mid + 1;
              } else {
                if (!seg2.invFunc) {
                  throw new Error("[MetaNum+ Scorer] segment '" + seg2.label + "' has no invFunc");
                }
                var u2 = (sVal - seg2.scoreStart) / seg2.weight;
                if (u2 <= 0) return seg2.min;
                if (u2 >= 1) return seg2.max;
                return toTier(seg2.invFunc(u2));
              }
            }
            return lastMax;
          }
          __name(fromScore, "fromScore");
          function sampleGrid(count) {
            var n = Math.max(2, count | 0);
            var out = new Array(n);
            var start = compiled[0].scoreStart;
            var span = totalScore - start;
            for (var i2 = 0; i2 < n; i2++) {
              var s = start + span * i2 / (n - 1);
              out[i2] = { score: s, value: fromScore(s) };
            }
            return out;
          }
          __name(sampleGrid, "sampleGrid");
          return {
            segments: compiled,
            minScore: compiled[0].scoreStart,
            maxScore: totalScore,
            score,
            fromScore,
            sampleGrid
          };
        }
        __name(createScorer, "createScorer");
        var LN5 = Math.log(5);
        function plainSlog(x) {
          return x <= 10 ? Math.log10(x) : 1 + plainSlog(Math.log10(x));
        }
        __name(plainSlog, "plainSlog");
        function levelOf(x) {
          var c = MetaNum.Core._arrowCoordinate(x.toCore());
          if (!c) return NaN;
          var level = c.level, h = c.height;
          while (h < 2 && level > 1) {
            h = Math.pow(10, h - 1);
            level--;
          }
          if (h > 10) {
            var z = plainSlog(h);
            for (var i = 3; i <= level + 1 && i < 60; i++) z = 1 + Math.log10(z);
            h = 1 + z;
            level++;
          }
          return level - 1 + Math.log(h / 2) / LN5;
        }
        __name(levelOf, "levelOf");
        function fromLevel(L) {
          var k = Math.floor(L);
          return TierNum.from(10).arrow(k + 1)(2 * Math.pow(5, L - k));
        }
        __name(fromLevel, "fromLevel");
        function aa(y) {
          return MetaNum.Core(10).aperiote(y);
        }
        __name(aa, "aa");
        var ordinalPosition2 = typeof module !== "undefined" && module.exports ? require_format_metanum().ordinalPosition : globalScope.ordinalPosition;
        function atLevel(index, layer) {
          return MetaNum.Core._atLevel(index, layer || 0);
        }
        __name(atLevel, "atLevel");
        function towerOf(x) {
          var at = ordinalPosition2(x.toCore());
          return at === null ? NaN : at.layer + plainSlog(Math.max(at.index, 10));
        }
        __name(towerOf, "towerOf");
        function fromTower(h) {
          var layers = Math.max(0, Math.floor(h) - 1);
          return atLevel(Math.pow(10, Math.pow(10, h - 1 - layers)), Math.min(layers, TOP));
        }
        __name(fromTower, "fromTower");
        function indexDigits(x) {
          var at = ordinalPosition2(x.toCore());
          return at === null ? NaN : Math.log10(at.index);
        }
        __name(indexDigits, "indexDigits");
        var TOP = 9007199254740991;
        var BANDS = [
          {
            label: "digits",
            max: 1e10,
            from: 0,
            to: 10,
            func: /* @__PURE__ */ __name(function(x) {
              return x.log10().toNumber();
            }, "func"),
            inverse: /* @__PURE__ */ __name(function(c) {
              return TierNum.from(10).pow(c);
            }, "inverse")
          },
          {
            label: "tower height",
            max: "F10",
            from: 2,
            to: 10,
            func: /* @__PURE__ */ __name(function(x) {
              return x.slog().toNumber();
            }, "func"),
            inverse: /* @__PURE__ */ __name(function(c) {
              return TierNum.from(10).tetrate(c);
            }, "inverse")
          },
          {
            label: "digits of the height",
            max: "F10000000000",
            from: 1,
            to: 10,
            func: /* @__PURE__ */ __name(function(x) {
              return Math.log10(x.slog().toNumber());
            }, "func"),
            inverse: /* @__PURE__ */ __name(function(c) {
              return TierNum.from(10).tetrate(Math.pow(10, c));
            }, "inverse")
          },
          {
            label: "arrow level",
            max: "N10",
            from: 2 + Math.log((2 + Math.log10(2)) / 2) / LN5,
            to: 10,
            func: levelOf,
            inverse: fromLevel
          },
          {
            label: "digits of the level",
            max: null,
            from: 1,
            to: 10,
            func: /* @__PURE__ */ __name(function(x) {
              return Math.log10(levelOf(x));
            }, "func"),
            inverse: /* @__PURE__ */ __name(function(c) {
              return fromLevel(Math.pow(10, c));
            }, "inverse")
          },
          // score() searches this band: the values have no closed form to invert.
          {
            label: "nesting of 10{w}y",
            from: 1,
            to: null,
            inverse: /* @__PURE__ */ __name(function(c, bands) {
              var n = Math.floor(c), g = c - n;
              var y = bands.fromScore(g < 0.97 ? 10 + 30 * g / 0.97 : 40 + 10 * (g - 0.97) / 0.03).toCore();
              while (n-- > 0) y = aa(y);
              return y;
            }, "inverse")
          },
          {
            label: "ordinal level up to w2",
            from: 11,
            to: 20,
            near: true,
            inverse: /* @__PURE__ */ __name(function(c) {
              return atLevel(c);
            }, "inverse"),
            func: /* @__PURE__ */ __name(function(x) {
              var at = ordinalPosition2(x.toCore());
              return at === null ? NaN : at.index;
            }, "func")
          },
          {
            label: "ordinal level up to w^2",
            from: 2,
            to: 10,
            near: true,
            inverse: /* @__PURE__ */ __name(function(c) {
              return atLevel(10 * c);
            }, "inverse"),
            func: /* @__PURE__ */ __name(function(x) {
              var at = ordinalPosition2(x.toCore());
              return at === null ? NaN : at.index / 10;
            }, "func")
          },
          { label: "ordinal level up to w^w", from: 2, to: 10, near: true, func: indexDigits, inverse: /* @__PURE__ */ __name(function(c) {
            return atLevel(Math.pow(10, c));
          }, "inverse") },
          { label: "height of the ordinal tower", from: 2, to: 10, near: true, func: towerOf, inverse: fromTower },
          {
            label: "digits of that height",
            from: 1,
            to: Math.log10(TOP),
            near: true,
            func: /* @__PURE__ */ __name(function(x) {
              return Math.log10(towerOf(x));
            }, "func"),
            inverse: /* @__PURE__ */ __name(function(c) {
              return fromTower(Math.min(Math.pow(10, c), TOP + 1));
            }, "inverse")
          }
        ];
        function pace(total, r0, r1, w0, w1) {
          function part(w, r, m2) {
            var g = Math.log(m2 / r);
            return w === 0 ? 0 : Math.abs(g) < 1e-9 ? w * m2 : w * (m2 - r) / g;
          }
          __name(part, "part");
          var lo = 0, hi = total / Math.max(1e-9, 1 - w0 - w1);
          for (var n = 0; n < 200; n++) {
            var m = (lo + hi) / 2;
            if (part(w0, r0, m) + part(w1, r1, m) + m * (1 - w0 - w1) < total) lo = m;
            else hi = m;
          }
          var mid = (lo + hi) / 2, first = part(w0, r0, mid), last = part(w1, r1, mid);
          function along(w, r, x) {
            var g = Math.log(mid / r);
            return Math.abs(g) < 1e-9 ? x * mid : r * w / g * Math.expm1(g * x / w);
          }
          __name(along, "along");
          function back(w, r, y) {
            var g = Math.log(mid / r);
            return Math.abs(g) < 1e-9 ? y / mid : w / g * Math.log1p(y * g / (r * w));
          }
          __name(back, "back");
          return {
            rate: mid,
            at: /* @__PURE__ */ __name(function(u) {
              return u <= 0 ? 0 : u >= 1 ? total : u < w0 ? along(w0, r0, u) : u > 1 - w1 ? total - along(w1, r1, 1 - u) : first + (u - w0) * mid;
            }, "at"),
            rateAt: /* @__PURE__ */ __name(function(u) {
              return u < w0 ? r0 * Math.pow(mid / r0, u / w0) : u > 1 - w1 ? r1 * Math.pow(mid / r1, (1 - u) / w1) : mid;
            }, "rateAt"),
            inverse: /* @__PURE__ */ __name(function(y) {
              return y <= 0 ? 0 : y >= total ? 1 : y < first ? back(w0, r0, y) : y > total - last ? 1 - back(w1, r1, total - y) : w0 + (y - first) / mid;
            }, "inverse")
          };
        }
        __name(pace, "pace");
        var STEP_IN = 0.4, LOG3 = Math.log(10 / 3);
        function applyWhole(k, y) {
          if (k < 10) return TierNum.from(10).arrow(k)(y);
          var plain = toTier(y).lt(1e9) ? toTier(y).toNumber() : 0, n = Math.floor(plain), f = plain - n, low = k % 10;
          if (f > 0) return MetaNum.fromCore(new MetaNum.Core((low ? Math.pow(10, f) : 2 * Math.pow(5, f)).toFixed(14) + String.fromCharCode(64 + Math.floor(k / 10), 97 + low) + n));
          return MetaNum.fromCore(MetaNum.Core._hyperopFromOrdinal(MetaNum.Core.TEN, toTier(y).toCore(), [low, Math.floor(k / 10)]));
        }
        __name(applyWhole, "applyWhole");
        function createBandScorer(options) {
          var ramp = options && options.ramp !== void 0 ? options.ramp : 3;
          if (options && options.curve !== void 0) throw new Error("[MetaNum+ Scorer] curve was replaced by ramp: { ramp: 3 } is the default, { ramp: 0 } the straight bands");
          if (!(ramp >= 0 && ramp <= 9)) throw new Error("[MetaNum+ Scorer] ramp must be a number from 0 to 9, not " + ramp);
          var smooth = ramp > 0;
          var bands = BANDS.map(function(b) {
            return {
              label: b.label,
              max: b.max === void 0 || b.max === null ? null : toTier(b.max),
              from: b.from,
              to: b.to,
              func: b.func || null,
              near: !!b.near,
              inverse: b.inverse,
              pace: null
            };
          });
          var self2 = { bands, minScore: 0, maxScore: 10 * bands.length, ramp, score, fromScore };
          function begin(i, rate) {
            var b = bands[i], total = b.to - b.from;
            b.pace = smooth && rate < total ? pace(total, rate, 1, ramp / 10, 0) : pace(total, 1, 1, 0, 0);
          }
          __name(begin, "begin");
          function valueAt(b, u) {
            return toTier(b.inverse(b.from + b.pace.at(u), self2));
          }
          __name(valueAt, "valueAt");
          function search(f, lo, hi) {
            for (var n = 0; n < 60; n++) {
              var mid = (lo + hi) / 2;
              if (mid === lo || mid === hi) break;
              if (f(mid)) lo = mid;
              else hi = mid;
            }
            return lo;
          }
          __name(search, "search");
          function searchFrom(f, guess, step) {
            var lo = Math.max(0, guess - step), hi = Math.min(1, guess + step);
            for (var by = step; lo > 0 && !f(lo); by *= 4) {
              hi = lo;
              lo = Math.max(0, lo - by);
            }
            for (by = step; hi < 1 && f(hi); by *= 4) {
              lo = hi;
              hi = Math.min(1, hi + by);
            }
            return search(f, lo, hi);
          }
          __name(searchFrom, "searchFrom");
          var steps = {};
          function stepIn(k) {
            if (!steps[k]) {
              var end = 20, before = bands[1].pace.rate / 10;
              if (k > 2) {
                var i = k < 10 ? 3 : k < 20 ? 6 : 7, b = bands[i], wide = i === 7 ? 10 : 1, u = b.pace.inverse(k / wide - b.from);
                end = 10 * (i + u);
                before = b.pace.rateAt(u) / 10 * wide;
              }
              var r0 = STEP_IN * LOG3 / Math.LN10 / (1 - STEP_IN);
              var r1 = STEP_IN * 3 * LOG3 / (1 - STEP_IN) / (LOG3 / Math.LN10 / (1 - STEP_IN) * before);
              steps[k] = pace(end - 1, Math.min(r0, (end - 1) / 2), Math.min(Math.max(r1, r0), 2 * end), 0.35, 0.35);
            }
            return steps[k];
          }
          __name(stepIn, "stepIn");
          function fromPosition(c) {
            var k = Math.floor(c + 1e-13), f = Math.max(0, c - k);
            if (f < STEP_IN && k > 1) return applyWhole(k, f < 1e-13 ? 10 : fromScore(1 + stepIn(k).at(f / STEP_IN)));
            var h = 3 * Math.exp(LOG3 * (f - STEP_IN) / (1 - STEP_IN)), level = k + Math.log(h / 2) / LN5;
            return k < 10 ? fromLevel(level) : k % 10 < 9 ? applyWhole(k + 1, h) : atLevel(level);
          }
          __name(fromPosition, "fromPosition");
          function toPosition(level) {
            var k = Math.floor(level), h = 2 * Math.pow(5, level - k);
            return k + (h < 3 ? STEP_IN / 2 : STEP_IN + (1 - STEP_IN) * Math.log(h / 3) / LOG3);
          }
          __name(toPosition, "toPosition");
          var STACKED = 40;
          begin(0, Infinity);
          begin(1, bands[0].pace.rate / (10 * Math.LN10 * Math.LN10));
          begin(2, bands[1].pace.rate / (10 * Math.LN10));
          if (smooth) {
            bands[3].inverse = fromPosition;
            bands[3].func = function(x) {
              return toPosition(levelOf(x));
            };
            bands[3].near = true;
            bands[3].from = 2 + STEP_IN * stepIn(2).inverse(9);
            begin(3, STEP_IN * bands[2].pace.rate / stepIn(2).rateAt(stepIn(2).inverse(9)));
          } else begin(3, 1);
          var climb = LOG3 / LN5 / (1 - STEP_IN);
          begin(4, bands[3].pace.rate * climb / (10 * Math.LN10));
          bands[4].max = valueAt(bands[4], 1);
          var nest = smooth ? pace(40, 220, 170, 0.15, 0.15) : null;
          if (smooth) bands[5].inverse = function(c) {
            var n = Math.floor(c), y = fromScore(10 + nest.at(c - n)).toCore();
            while (n-- > 0) y = aa(y);
            return y;
          };
          bands[5].max = toTier(atLevel(11));
          bands[5].from = 0;
          bands[5].to = 16;
          bands[5].pace = pace(16, 1, 1, 0, 0);
          var joined = 16 * search(function(u) {
            return u === 0 || 16 * u < 1 || valueAt(bands[5], u).lte(bands[5].max);
          }, 0, 1);
          bands[5].from = 1;
          bands[5].to = joined;
          begin(5, smooth ? bands[4].pace.rate / 220 : 1);
          if (smooth) {
            bands[6].inverse = fromPosition;
            bands[6].func = function(x) {
              var at = ordinalPosition2(x.toCore());
              return at === null ? NaN : toPosition(at.index);
            };
            begin(6, bands[5].pace.rate * nest.rateAt(joined % 1) / 10 * bands[3].pace.rate * climb / (100 * Math.LN10 * Math.LN10) / (LOG3 / Math.LN10 / (1 - STEP_IN)));
            bands[7].inverse = function(c) {
              return 10 * c < STACKED ? fromPosition(10 * c) : atLevel(10 * c);
            };
            bands[7].func = function(x) {
              var at = ordinalPosition2(x.toCore());
              return at === null ? NaN : (at.index < STACKED ? toPosition(at.index) : at.index) / 10;
            };
          } else begin(6, 1);
          begin(7, bands[6].pace.rate / 10);
          begin(8, bands[7].pace.rate / (10 * Math.LN10));
          begin(9, bands[8].pace.rate / (10 * Math.LN10 * Math.LN10));
          begin(10, bands[9].pace.rate / (10 * Math.LN10));
          for (var j = 6; j < bands.length; j++) bands[j].max = valueAt(bands[j], 1);
          function score(x) {
            var t = toTier(x);
            if (t.isNaN()) return NaN;
            if (t.lte(1)) return 0;
            for (var i = 0; i < bands.length; i++) {
              var b = bands[i];
              if (t.gt(b.max)) continue;
              if (t.eq(b.max)) return 10 * (i + 1);
              var fits = /* @__PURE__ */ __name(function(v) {
                return valueAt(b, v).lte(t);
              }, "fits");
              var u = b.func ? b.pace.inverse(b.func(t) - b.from) : search(fits, 0, 1);
              if (b.near) u = searchFrom(fits, u >= 0 && u <= 1 ? u : 0.5, 2e-3);
              return 10 * (i + (u >= 1 ? 1 : u > 0 ? u : 0));
            }
            return self2.maxScore;
          }
          __name(score, "score");
          function fromScore(s) {
            if (!(s >= 0 && s <= self2.maxScore)) return TierNum.NaN;
            var i = Math.min(Math.floor(s / 10), bands.length - 1), b = bands[i], u = s / 10 - i;
            return u >= 1 ? b.max : valueAt(b, u);
          }
          __name(fromScore, "fromScore");
          return self2;
        }
        __name(createBandScorer, "createBandScorer");
        var api = {
          createScorer,
          createBandScorer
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
    }
  });

  // metanum-words.js
  var require_metanum_words = __commonJS({
    "metanum-words.js"(exports, module) {
      (function(root, factory) {
        var node = typeof module === "object" && module.exports, api = factory();
        if (node) module.exports = api;
        else root.MetaNumWords = api;
      })(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : exports, function() {
        "use strict";
        var SMALL = ["n", "m", "b", "tr", "quadr", "quint", "sext", "sept", "oct", "non"];
        var UNITS = ["", "un", "duo", "tre", "quattuor", "quin", "se", "septe", "octo", "nove"];
        var TENS = [["", ""], ["deci", "N"], ["viginti", "MS"], ["triginta", "NS"], ["quadraginta", "NS"], ["quinquaginta", "NS"], ["sexaginta", "N"], ["septuaginta", "N"], ["octoginta", "MX"], ["nonaginta", ""]];
        var HUNDREDS = [["", ""], ["centi", "NX"], ["ducenti", "N"], ["trecenti", "NS"], ["quadringenti", "NS"], ["quingenti", "NS"], ["sescenti", "N"], ["septingenti", "N"], ["octingenti", "MX"], ["nongenti", ""]];
        function group(n) {
          if (n < 10) return SMALL[n];
          var u = n % 10, t = Math.floor(n / 10) % 10, h = Math.floor(n / 100), marks = (t ? TENS[t] : HUNDREDS[h])[1], unit = UNITS[u];
          if (n === 16) unit = "sex";
          else if (n === 19) unit = "novem";
          else if (u === 3 && /[SX]/.test(marks)) unit = "tres";
          else if (u === 6) unit += /S/.test(marks) ? "s" : /X/.test(marks) ? "x" : "";
          else if (u === 7 || u === 9) unit += /M/.test(marks) ? "m" : /N/.test(marks) ? "n" : "";
          return (unit + TENS[t][0] + HUNDREDS[h][0]).replace(/[ai]$/, "");
        }
        __name(group, "group");
        function illion(n) {
          var text = "";
          for (; n >= 1; n = Math.floor(n / 1e3)) text = group(n % 1e3) + "illi" + text;
          return text + "on";
        }
        __name(illion, "illion");
        var READ_UNITS = [[""], ["un"], ["duo", "do"], ["tre", "tres"], ["quattuor", "quatuor"], ["quin", "quinqua", "quinque"], ["se", "ses", "sex"], ["septe", "septem", "septen"], ["octo"], ["nove", "novem", "noven"]];
        var groups = null;
        function readGroups() {
          groups = /* @__PURE__ */ Object.create(null);
          SMALL.forEach(function(name, n2) {
            groups[name] = n2;
          });
          for (var n = 10; n < 1e3; n++) READ_UNITS[n % 10].forEach(function(unit) {
            groups[(unit + TENS[Math.floor(n / 10) % 10][0] + HUNDREDS[Math.floor(n / 100)][0]).replace(/[ai]$/, "")] = n;
          });
        }
        __name(readGroups, "readGroups");
        function readIllion(name) {
          if (!/^(?:[a-z]+?illi)+ons?$/.test(name)) return 0;
          if (groups === null) readGroups();
          var n = 0, part = /([a-z]+?)illi/g, m;
          while (m = part.exec(name)) {
            if (groups[m[1]] === void 0) return 0;
            n = n * 1e3 + groups[m[1]];
          }
          return n <= 3e15 ? n : 0;
        }
        __name(readIllion, "readIllion");
        var U = ["", "U", "D", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No"], T = ["", "Dc", "Vg", "Tg", "Qag", "Qig", "Sxg", "Spg", "Ocg", "Nog"];
        var STANDARD = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No"], i;
        for (i = 10; i < 100; i++) STANDARD.push(U[i % 10] + T[Math.floor(i / 10)]);
        STANDARD.push("Ce");
        var HYPER = "|K|M|B|T|q|Q|s|S|O|N|D|Ud|Dd|Td|qd|Qd|sd|Sd|Od|Nd|V|Uv|Dv|Tv|qv|Qv|sv|Sv|Ov|Nv|t|Ut|Dt|Tt|qt|Qt|st|St|Ot|Nt|qr|Uq|Dq|Tq|qq|Qq|sq|Sq|Oq|Nq|Qu|UQ|DQ|TQ|qQ|QQ|sQ|SQ|OQ|NQ|Sg|Us|Ds|Ts|qs|Qs|ss|Ss|Os|Ns|Sp|US|DS|TS|qS|QS|sS|SS|OS|NS|Og|Uo|Do|To|qo|Qo|so|So|Oo|No|Na|Un|Dn|Tn|qn|Qn|sn|Sn|On|Nn|C".split("|");
        var exact = /* @__PURE__ */ Object.create(null), loose = /* @__PURE__ */ Object.create(null);
        function put(names) {
          names.forEach(function(name, i2) {
            if (name && exact[name] === void 0) exact[name] = 3 * i2;
          });
        }
        __name(put, "put");
        function relax(names) {
          var seen = /* @__PURE__ */ Object.create(null);
          names.forEach(function(name, i2) {
            var low2 = name.toLowerCase();
            if (name && exact[name] === 3 * i2 && loose[low2] === void 0) seen[low2] = seen[low2] === void 0 ? 3 * i2 : null;
          });
          for (var low in seen) loose[low] = seen[low];
        }
        __name(relax, "relax");
        put(STANDARD);
        put(HYPER);
        [["Qd", 15], ["Qt", 18], ["O", 27], ["N", 30], ["De", 33], ["mil", 6], ["mill", 6], ["mio", 6], ["bil", 9], ["bn", 9], ["bln", 9], ["tn", 12], ["tril", 12], ["quad", 15], ["quint", 18]].forEach(function(p) {
          if (exact[p[0]] === void 0) exact[p[0]] = p[1];
          if (p[0].length > 1 && p[0] === p[0].toLowerCase()) loose[p[0]] = p[1];
        });
        relax(STANDARD);
        relax(["", "", "", "", "", "", "", "", "", "O", "N", "D"]);
        delete exact.t;
        function shortExponent(name) {
          if (exact[name] !== void 0) return exact[name];
          var e = loose[name.toLowerCase()];
          return e === void 0 || e === null ? null : e;
        }
        __name(shortExponent, "shortExponent");
        function longExponent(name) {
          name = name.toLowerCase();
          if (name === "thousand" || name === "thousands") return 3;
          var n = readIllion(name);
          return n ? 3 * n + 3 : null;
        }
        __name(longExponent, "longExponent");
        function exponentOf(name) {
          var e = longExponent(name);
          return e === null ? shortExponent(name) : e;
        }
        __name(exponentOf, "exponentOf");
        var ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
        var TIES = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
        function readWords(text) {
          var words = text.toLowerCase().replace(/(\d)(?=[a-z]{3})/g, "$1 ").replace(/(\de)-(?=\d)/g, "$1~").split(/[\s-]+/), out = [], now = null, power = 0, last = Infinity, step = 0;
          if (text.length > 2e3) return null;
          for (var i2 = 0; i2 < words.length; i2++) {
            var w = words[i2], e;
            if (w === "and" && i2 > 0 && i2 < words.length - 1) continue;
            if (/^\d+(?:\.\d+)?(?:e[+~]?\d+)?$/.test(w)) {
              if (now !== null) return null;
              w = w.replace("~", "-").split("e");
              now = Number(w[0]);
              power = Number(w[1] || 0);
              step = 1;
              if (power > -300 && now * Math.pow(10, power) < 1e15) {
                now *= Math.pow(10, power);
                power = 0;
              }
              continue;
            }
            if ((w === "a" || w === "an") && i2 === 0 && words.length > 1) {
              now = 1;
              step = 1;
              continue;
            }
            if (power && (ONES.indexOf(w) >= 0 || TIES.indexOf(w) >= 0 || w === "hundred")) return null;
            if (ONES.indexOf(w) >= 0) {
              e = ONES.indexOf(w);
              if (now !== null && !(step === 100 || step === 10 && e > 0 && e < 10)) return null;
              now = (now || 0) + e;
              step = 1;
              continue;
            }
            if (TIES.indexOf(w) >= 0) {
              if (now !== null && step !== 100) return null;
              now = (now || 0) + 10 * (TIES.indexOf(w) + 2);
              step = 10;
              continue;
            }
            if (w === "hundred") {
              if (now === null || step === 100 || now >= 100) return null;
              now *= 100;
              step = 100;
              continue;
            }
            e = longExponent(w);
            if (e === null || now === null || e >= last) return null;
            out.push([now, e + power]);
            last = e;
            now = null;
            power = step = 0;
          }
          if (now !== null) {
            if (out.length && (now >= Math.pow(10, last) || Math.log10(now) + power >= last)) return null;
            out.push([now, power]);
          }
          return out.length ? out : null;
        }
        __name(readWords, "readWords");
        return { illion, readIllion, exponentOf, longExponent, shortExponent, readWords, STANDARD, HYPER };
      });
    }
  });

  // metanum-psicubed.js
  var require_metanum_psicubed = __commonJS({
    "metanum-psicubed.js"(exports, module) {
      (function(root, factory) {
        var node = typeof module !== "undefined" && module.exports;
        if (node) module.exports = factory(require_metanum_plus().Core);
        else root.MetaNumPsiCubed = factory(root.MetaNum.Core);
      })(typeof globalThis !== "undefined" ? globalThis : exports, function(Core) {
        "use strict";
        var LOG5 = Math.log(5);
        function isPlain(c) {
          return c.layer === 0 && c.array.length === 1 && c.array[0].length === 1 && isFinite(c.array[0][0]);
        }
        __name(isPlain, "isPlain");
        function arrowH(L, y) {
          if (y < 10) return Math.log10(y);
          var t = Math.log10(y);
          for (var l = 2; l <= L; l++) {
            var next = 1 + arrowH(l, t);
            if (next === t) break;
            t = next;
          }
          return t;
        }
        __name(arrowH, "arrowH");
        function arrowH(L, y) {
          if (y < 10) return Math.log10(y);
          var t = Math.log10(y);
          for (var l = 2; l <= L; l++) {
            var next = 1 + arrowH(l, t);
            if (next === t) break;
            t = next;
          }
          return t;
        }
        __name(arrowH, "arrowH");
        function arrowCoordinate(c) {
          if (c.sign !== 1) return null;
          if (isPlain(c)) return c.array[0][0] >= 1 ? { level: 1, height: Math.log10(c.array[0][0]) } : null;
          return Core._arrowCoordinate(c);
        }
        __name(arrowCoordinate, "arrowCoordinate");
        function psiPlain(a, b, y) {
          if (y < 10) return Math.log10(y);
          if (a === 0) return arrowH(b, y);
          if (a > 40) a = 40;
          var t = psiPlain(a - 1, 3, y);
          for (var l = 1; l <= b; l++) {
            var next = 1 + (t < 10 ? Math.log10(t) : psiPlain(a, l, t));
            if (next === t) break;
            t = next;
          }
          return t;
        }
        __name(psiPlain, "psiPlain");
        function psiCanon(s) {
          var a = s.a, b = s.b, u = s.u, guard = 0;
          for (; ; ) {
            if (++guard > 400) return null;
            if (u >= 10) {
              b += 1;
              u = 1 + psiPlain(a, b, u);
              continue;
            }
            if (u >= 2 || a === 0 && b === 1) break;
            if (b > (a === 0 ? 1 : 0)) {
              u = Math.pow(10, u - 1);
              b -= 1;
              continue;
            }
            a -= 1;
            b = 3;
          }
          if (a >= 1 && b === 0) {
            var i = Math.floor(u);
            return psiCanon({ a: a - 1, b: i + 1, u: 2 * Math.pow(5, u - i) });
          }
          return { a, b, u };
        }
        __name(psiCanon, "psiCanon");
        function psiRaise(s, A, B) {
          var a = s.a, b = s.b, u = s.u;
          while (a < A) {
            var c = psiCanon({ a, b, u });
            if (!c) return null;
            if (c.a < a) {
              u = psiRaiseWithin(a, b, u, 3);
              a += 1;
              b = 0;
            } else if (c.b >= 3) {
              u = c.b - 1 + Math.log(c.u / 2) / LOG5;
              a += 1;
              b = 0;
            } else {
              u = psiRaiseWithin(c.a, c.b, c.u, 3);
              a += 1;
              b = 0;
            }
          }
          return psiRaiseWithin(a, b, u, B);
        }
        __name(psiRaise, "psiRaise");
        function psiRaiseWithin(a, b, u, B) {
          for (var l = b + 1; l <= B; l++) {
            var next = 1 + psiPlain(a, l, u);
            if (next === u) break;
            u = next;
          }
          return u;
        }
        __name(psiRaiseWithin, "psiRaiseWithin");
        function psiState(c, counted) {
          if (c.sign !== 1 || c.layer !== 0) return null;
          var finite = [c.array[0]], rows = [], i;
          for (i = 1; i < c.array.length; i++) {
            var row = c.array[i];
            if (row.length === 2) finite.push(row);
            else if (row.length === 3) rows.push(row);
            else return null;
          }
          var base = finite.length > 1 ? Core.fromArray(finite, 1, 0) : Core.fromArray([c.array[0]], 1, 0);
          var s;
          var co = arrowCoordinate(base);
          if (!co) return null;
          var plainBase = isPlain(base) ? base.array[0][0] : null;
          s = { a: 0, b: co.level, u: co.height };
          rows.sort(function(p, q) {
            return p[2] - q[2] || p[1] - q[1];
          });
          for (i = 0; i < rows.length; i++) {
            var cnt = rows[i][0], rb = rows[i][1], ra = rows[i][2];
            if (i === 0 && plainBase !== null && plainBase < 1e10) {
              if (plainBase !== Math.floor(plainBase) || plainBase < 2) return null;
              if (rb >= 1) s = { a: ra, b: rb, u: plainBase };
              else s = { a: ra - 1, b: plainBase, u: plainBase };
              cnt -= 1;
              if (cnt === 0) continue;
            }
            var w = psiRaise(s, ra, rb + 1);
            if (w === null) return null;
            s = { a: ra, b: rb + 1, u: cnt + w };
          }
          return counted === "raw" || counted && s.u >= 10 && s.u < 1e9 ? s : psiCanon(s);
        }
        __name(psiState, "psiState");
        var PSI_SUCCESSOR = { E: [0, 1], F: [0, 2], G: [0, 3], H: [0, 4], K: [1, 1], L: [1, 2] };
        function psiCoordinate(c) {
          var s = psiState(c);
          if (!s) return null;
          var j, w;
          if (s.a === 0) {
            if (s.b <= 4) return { letter: "EFGH".charAt(s.b - 1), arg: s.u };
            j = s.b - 1 + Math.log(s.u / 2) / LOG5;
            if (j < 10) return { letter: "J", arg: j };
            return { letter: "K", arg: 1 + psiPlain(1, 1, j) };
          }
          if (s.a === 1 && s.b <= 2) return { letter: s.b === 1 ? "K" : "L", arg: s.u };
          var m = s.b - 1 + Math.log(s.u / 2) / LOG5;
          if (s.a === 1 && m < 10) return { letter: "M", arg: m };
          var A = s.a, t = m;
          if (m >= 10 || s.a === 1) {
            w = 1 + psiPlain(A + 1, 1, m);
            var cn = psiCanon({ a: A + 1, b: 1, u: w });
            if (!cn || cn.a !== A + 1) return null;
            A = cn.a;
            t = cn.b - 1 + Math.log(cn.u / 2) / LOG5;
          }
          var n = A + t / 10;
          return n < 10 ? { letter: "N", arg: n } : null;
        }
        __name(psiCoordinate, "psiCoordinate");
        function psiApply(a, b, v) {
          if (a === 0) return b === 1 ? Core.TEN.pow(v) : Core.arrow(Core.TEN, b, v);
          return Core._hyperopFromOrdinal(Core.TEN, new Core(v), [b, a]);
        }
        __name(psiApply, "psiApply");
        function psiValue(a, b, x, depth) {
          if (!depth) {
            var found = psiValue(a, b, x, 1);
            if (!found.isNaN() || a === 0) return found;
            if (b === 0) return x < 2 ? psiValue(a - 1, 2, Math.pow(10, x - 1)) : psiValue(a - 1, Math.floor(x) + 1, 2 * Math.pow(5, x % 1));
            if (x < 2) return psiValue(a, b - 1, Math.pow(10, x - 1));
            var low = a > 20 && x % 1 ? psiValue(20, b, x, 1) : found;
            if (low.isNaN() || low.layer !== 0 || low.array.slice(1).some(function(row) {
              return row.length !== 3;
            })) return Core._hyperopFromOrdinal(Core.TEN, new Core(x), [b, a]);
            low = low.clone();
            for (var j = 1; j < low.array.length; j++) low.array[j][2] += a - 20;
            return low;
          }
          if (depth > 400) return Core.NaN.clone();
          if (x <= 1) return new Core(Math.pow(10, x));
          if (a === 0) return b === 1 ? Core.TEN.pow(x) : Core.arrow(Core.TEN, b, x);
          var i = Math.floor(x), f = x - i;
          if (b === 0) {
            if (x < 2) return psiValue(a - 1, 2, Math.pow(10, x - 1), depth + 1);
            return psiValue(a - 1, i + 1, 2 * Math.pow(5, f), depth + 1);
          }
          if (a > 0 && (b > 25 || a > 50) && x >= 2 && (i === x || b > 25)) return Core._hyperopFromOrdinal(Core.TEN, new Core(x), [b, a]);
          var v = psiValue(a, b - 1, Math.pow(10, f), depth + 1);
          for (var k = 1; k < i; k++) {
            if (k > 64) return psiApply(a, b, i);
            v = isPlain(v) && v.sign === 1 && v.array[0][0] < 1e15 ? psiValue(a, b - 1, v.array[0][0], depth + 1) : psiApply(a, b - 1, v);
          }
          return v;
        }
        __name(psiValue, "psiValue");
        function psiLetterValue(letter, x) {
          if (PSI_SUCCESSOR[letter]) return psiValue(PSI_SUCCESSOR[letter][0], PSI_SUCCESSOR[letter][1], x);
          if (letter === "J") return psiValue(1, 0, x);
          if (letter === "M") return psiValue(2, 0, x);
          if (letter === "N") {
            if (x < 2) return psiValue(2, 1, x);
            var i = Math.floor(x), t = 10 * (x - i), ti = Math.floor(t + 1e-9);
            if (Math.abs(t - ti) < 1e-9) return psiValue(i, ti, 10);
            return psiValue(i, ti + 1, 2 * Math.pow(5, Math.max(0, t - ti)));
          }
          if (letter === "P") {
            if (x <= 1) return psiValue(0, 1, x);
            if (x < 2) {
              var y = Math.pow(10, x - 1);
              return y < 2 ? psiLetterValue("M", Math.pow(10, y - 1)) : psiLetterValue("N", y);
            }
            return Core._atLevel(Math.pow(10, x < 10 ? x : Math.log10(x)), x < 10 ? 0 : 1);
          }
          return null;
        }
        __name(psiLetterValue, "psiLetterValue");
        function applyLetter(letter, y) {
          if (isPlain(y) && y.sign === 1 && y.array[0][0] < 1e15) return psiLetterValue(letter, y.array[0][0]);
          if (y.sign !== 1) return null;
          var level = PSI_SUCCESSOR[letter];
          if (level) return psiApply(level[0], level[1], y);
          if (letter === "P") return null;
          return Core._hyperopFromOrdinal(Core.TEN, y.clone(), letter === "J" ? [0, 1] : letter === "M" ? [0, 2] : [0, 0, 1]);
        }
        __name(applyLetter, "applyLetter");
        return {
          // { a, b, u } with value = (a,b)|u; u can be past 10, as it was counted (past 10^9 too with "raw"). Null from 10{ω^2}10 on
          state: psiState,
          canonical: psiCanon,
          coordinate: psiCoordinate,
          letterValue: psiLetterValue,
          value: psiValue,
          applyLetter
        };
      });
    }
  });

  // metanum-format.js
  var require_metanum_format = __commonJS({
    "metanum-format.js"(exports, module) {
      (function(globalScope) {
        "use strict";
        var MetaNum = typeof module !== "undefined" && module.exports ? require_metanum_plus() : globalScope.MetaNum;
        var Codec = MetaNum;
        var Parse = MetaNum.Parse;
        var Words = typeof module !== "undefined" && module.exports ? require_metanum_words() : globalScope.MetaNumWords;
        var Psi = typeof module !== "undefined" && module.exports ? require_metanum_psicubed() : globalScope.MetaNumPsiCubed;
        var Letter = null;
        if (typeof module !== "undefined" && module.exports) {
          try {
            Letter = require_format_metanum();
          } catch (e) {
            Letter = null;
          }
        }
        function letterEngine() {
          if (Letter) return Letter;
          if (typeof format === "function" && typeof FORMAT_OPTIONS !== "undefined") {
            Letter = { format, FORMAT_OPTIONS, ordinalPosition, leadingLevel, roundDecimals, symbolName };
          }
          return Letter;
        }
        __name(letterEngine, "letterEngine");
        var ASCII = { "\u03C6": "phi", "\u03C8": "psi", "\u03A9": "W", "\u03B6": "z", "\u03B7": "eta", "\u0393": "G", "\u03C9": "w", "\xB7": "*", "\xD7": "*", "\u03B5": "eps", "\u207B\xB9": "^-1", "\u2218": " o ", "\u2026": "...", "\u2191": "^" };
        function toAscii(text) {
          if (text.indexOf("g_{") >= 0) return text.replace(/⁻¹|…|[φψΩζηΓω·×ε]/g, function(sign) {
            return sign === "\u03B5" ? "e" : ASCII[sign];
          });
          return text.replace(/⁻¹|[ω·×ε∘…↑]/g, function(sign) {
            return ASCII[sign];
          });
        }
        __name(toAscii, "toAscii");
        function fromAscii(text) {
          if (/^-?(?:1\/)?g_\{/.test(text)) {
            var LETTERS = { phi: "\u03C6", psi: "\u03C8", W: "\u03A9", z: "\u03B6", eta: "\u03B7", G: "\u0393", w: "\u03C9", "*": "\xB7", "...": "\u2026", e: "\u03B5" };
            return text.replace(/phi|psi|eta|\.\.\.|[Wzwe*G]/g, function(sign) {
              return LETTERS[sign];
            });
          }
          if (/^-?(?:1\/)?\(0,[\d.,eE]*\)/.test(text)) return text.replace(/,\.\.\.(?=[,)])/, ",\u2026");
          if (text.indexOf("eps") >= 0) text = text.replace(/eps(?=[\d.eE])/, "\u03B5");
          if (/^-?(?:1\/)?(?:\d[\d,]*(?:\.\d+)?)?w\d/.test(text)) return text.replace(/w/, "\u03C9");
          if (!/^-?(?:1\/)?(?:[Hf]_\{|10\{)/.test(text)) return text;
          return text.replace(/[A-Z][a-z]+|w/g, function(sign) {
            return sign === "w" ? "\u03C9" : sign;
          }).replace(/\*/g, "\xB7").replace(/ o /g, "\u2218").replace(/\.\.\./g, "\u2026").replace(/\^\^/g, "\u2191\u2191");
        }
        __name(fromAscii, "fromAscii");
        function overLevel(text) {
          return text.replace(/^(-?)E-(?=10\{|\{)/, "$11/");
        }
        __name(overLevel, "overLevel");
        var DEFAULT_SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
        var ARROW_LETTERS = "EFGHIJKLMNOPQRSTUVWXYZ";
        function letterForLevel(level) {
          if (level >= 1 && level <= 22) return ARROW_LETTERS[level - 1];
          return "{" + level + "}";
        }
        __name(letterForLevel, "letterForLevel");
        function formatRepeat(sym, count) {
          if (count <= 0) return "";
          if (count <= 3) return sym.repeat(count);
          return sym + "{" + count + "}";
        }
        __name(formatRepeat, "formatRepeat");
        function choice(cfg, key, names, fallback) {
          if (cfg[key] === void 0) return fallback;
          if (names.indexOf(cfg[key]) < 0) throw new Error("[MetaNumFormat] " + key + " must be one of " + names.join(", ") + ", not " + cfg[key]);
          return cfg[key];
        }
        __name(choice, "choice");
        function gradualRule(option) {
          if (option === false) return null;
          if (typeof option === "function") return function(digits, decimals, kind) {
            return option(digits, decimals, kind || "scientific");
          };
          var o = option && typeof option === "object" ? option : {};
          checkKeys("gradualDecimals", o, ["after", "step", "min", "plain", "epsilon", "letters"]);
          var after = o.after === void 0 ? 4 : o.after, step = o.step === void 0 ? 1 : o.step, min = o.min === void 0 ? 0 : o.min;
          if (!(after >= 0 && step > 0 && min >= 0)) throw new Error("[MetaNumFormat] gradualDecimals needs after >= 0, step > 0 and min >= 0");
          return function(digits, decimals, kind) {
            if (kind === "plain") digits++;
            return digits <= after ? decimals : Math.max(Math.min(min, decimals), decimals - Math.ceil((digits - after) / step));
          };
        }
        __name(gradualRule, "gradualRule");
        var REGIONS = ["scientific", "letters", "names", "epsilon"];
        function regionOf(letter) {
          return letter === "e" || letter === "E" ? "scientific" : letter === "\u03B5" ? "epsilon" : letter === "\u03C9" ? "names" : letter.length === 1 ? "letters" : "names";
        }
        __name(regionOf, "regionOf");
        function checkKeys(name, object, keys) {
          for (var k in object) if (keys.indexOf(k) < 0) throw new Error("[MetaNumFormat] " + name + " has " + keys.join(", ") + ", not " + k);
        }
        __name(checkKeys, "checkKeys");
        function mantissaRule(option) {
          if (option === void 0 || option === true) return null;
          if (option === false) return function() {
            return false;
          };
          if (typeof option === "function") return function(letter) {
            return option(letter === "E" ? "e" : letter) !== false;
          };
          if (typeof option === "string") {
            if (REGIONS.indexOf(option) < 0) throw new Error("[MetaNumFormat] mantissa must be true, false, a function, an object or one of " + REGIONS.join(", ") + ", not " + option);
            return function(letter) {
              return regionOf(letter) === option;
            };
          }
          if (typeof option !== "object" || option === null || Array.isArray(option)) {
            throw new Error("[MetaNumFormat] mantissa must be true, false, a function, an object or one of " + REGIONS.join(", ") + ", not " + option);
          }
          checkKeys("mantissa", option, REGIONS);
          return function(letter) {
            return option[regionOf(letter)] !== false;
          };
        }
        __name(mantissaRule, "mantissaRule");
        function exponentStyle(text, letter, keepFront) {
          if (letter === "E") return text.indexOf("e") < 0 ? text : text.replace(/(^-?|[\d\/ (}])(e+)(?=-?\d|\{)/g, function(all, before, es) {
            return before + es.toUpperCase();
          });
          if (text.indexOf("E") < 0) return text;
          text = text.replace(/(\d)E(?=-?\d)/g, "$1e");
          return keepFront ? text : text.replace(/^(-?)(E+)(?=-?\d[\d.,]*(?:e\d[\d,]*)?$)/, function(all, minus, es) {
            return minus + es.toLowerCase();
          });
        }
        __name(exponentStyle, "exponentStyle");
        function inverseRule(option) {
          if (option === void 0 || option === "slash") return function(text) {
            return "1/" + text;
          };
          if (option === "power") return function(text) {
            return text + "\u207B\xB9";
          };
          if (typeof option !== "function") throw new Error('reciprocal must be "slash", "power" or a function of the text, like (x) => "1 / " + x');
          var rule = /* @__PURE__ */ __name(function(text) {
            return String(option(text));
          }, "rule"), parts = rule("1.500F6").split("1.500F6");
          if (parts.length !== 2 || !(parts[0] + parts[1]).trim()) throw new Error('reciprocal: the function must return the text it is given with something around it, like (x) => "1 / " + x');
          rule.around = parts;
          return rule;
        }
        __name(inverseRule, "inverseRule");
        function baseMetaNum(cfg) {
          var given = {}, places = cfg.precision === void 0 ? 3 : cfg.precision;
          for (var key in cfg) if (cfg[key] !== void 0) given[key] = cfg[key];
          cfg = given;
          var out = Object.assign({ layers: "symbols", nesting: cfg.oneLevel === void 0 ? Infinity : void 0, gradualDecimals: false, exponentLetter: "E" }, cfg, { notation: "letter" });
          out.decimals = Object.assign({ epsilon: cfg.precision === void 0 ? 6 : places, scientific: /* @__PURE__ */ __name(function(length) {
            return length > 3 ? 0 : places;
          }, "scientific"), plain: /* @__PURE__ */ __name(function(length) {
            return length > 3 ? 0 : places;
          }, "plain") }, cfg.decimals);
          return out;
        }
        __name(baseMetaNum, "baseMetaNum");
        function createFormatter(userConfig) {
          var cfg = userConfig || {};
          if (cfg.notation === "metanum") cfg = baseMetaNum(cfg);
          var precision = cfg.precision !== void 0 ? cfg.precision : 3;
          if (typeof precision !== "number" || !isFinite(precision) || precision < 0 || precision > 100) {
            throw new Error("[MetaNumFormat] precision must be a number in [0, 100], not " + precision);
          }
          var smallCutoff;
          if (typeof cfg.suffixes === "string") choice(cfg, "suffixes", ["standard", "hyper"]);
          var ownNames = Array.isArray(cfg.suffixes);
          var suffixes = (ownNames ? cfg.suffixes : cfg.suffixes === "standard" ? Words.STANDARD : cfg.suffixes === "hyper" ? Words.HYPER : DEFAULT_SUFFIXES).map(function(name) {
            return name === void 0 || name === null || !String(name).trim() ? "" : String(name);
          });
          var suffixCutoff = cfg.suffixCutoff !== void 0 ? cfg.suffixCutoff : ownNames ? 1e3 : 1e6;
          var words = cfg.notation === "words";
          var sciCutoffExp = cfg.sciCutoffExp !== void 0 ? cfg.sciCutoffExp : words ? 3006 : suffixes.length * 3;
          function nameOf(i) {
            return !words ? suffixes[i] || "" : i < 1 || i > 3e15 ? "" : i === 1 ? " thousand" : " " + Words.illion(i - 1);
          }
          __name(nameOf, "nameOf");
          var eChainCutoff = cfg.eChainCutoff !== void 0 ? cfg.eChainCutoff : 4;
          var psiVariant = choice(cfg, "psiVariant", ["prefixed", "lazy", "rle"], "prefixed");
          var notation = choice(cfg, "notation", ["auto", "suffix", "words", "scientific", "psi", "psicubed", "hypere", "beaf", "arrow", "letter", "metanum", "full", "hh", "fgh", "prss", "sgh"], "auto");
          var fullPrecision = cfg.fullPrecision === true || notation === "full";
          var rounding = choice(cfg, "rounding", ["floor", "round", "ceil"], "round");
          var significantDigits = cfg.significantDigits > 0 ? cfg.significantDigits : 0;
          var layers = choice(cfg, "layers", ["braces", "omega", "names", "symbols", "epsilon", "ordinal"], notation === "psicubed" ? "omega" : "braces");
          var beafStyle = choice(cfg, "beafStyle", ["array", "braces"], "array");
          var nesting = cfg.oneLevel === true ? 1 : cfg.oneLevel === false ? Infinity : cfg.nesting !== void 0 ? cfg.nesting : layers === "symbols" || layers === "epsilon" || layers === "names" ? Infinity : notation === "psicubed" ? 2 : layers === "omega" ? 1 : 2;
          if (nesting !== 1 && nesting !== 2 && nesting !== Infinity) throw new Error("[MetaNumFormat] nesting must be 1, 2 or Infinity, not " + nesting);
          var oneLevel = nesting <= 2, twoLevels = nesting === 2;
          if (cfg.nested !== void 0 && typeof cfg.nested !== "boolean") throw new Error("[MetaNumFormat] nested must be true or false, not " + JSON.stringify(cfg.nested));
          var nested = cfg.nested === true, insides = {};
          var exponentLetter = choice(cfg, "exponentLetter", ["e", "E"], "e");
          var times = cfg.times === void 0 ? "\xD7" : cfg.times;
          if (typeof times !== "string" || !/^[^\w.,+\-^(){}\[\]ωΩ…@/]+$|^ ?x ?$/.test(times) || !times.trim()) throw new Error('[MetaNumFormat] times must be a sign like "\xD7", "\xB7" or "*", not ' + JSON.stringify(times));
          var inverse = inverseRule(cfg.reciprocal), inverseAround = inverse.around;
          var hierarchy = null, hierarchyNumber = null;
          if (notation === "hh" || notation === "fgh" || notation === "prss" || notation === "sgh") {
            var sgh = notation === "sgh", prss = notation === "prss";
            var form = choice(cfg, "hierarchyForm", sgh ? ["ordinal", "psi", "one"] : prss ? ["functions", "ordinal"] : ["ordinal", "functions", "one"], notation === "fgh" || prss ? "functions" : "ordinal");
            var fraction = cfg.hierarchyFraction !== false, detail = cfg.ordinals === void 0 ? {} : cfg.ordinals;
            if (detail === null || typeof detail !== "object") throw new Error("[MetaNumFormat] ordinals must be an object, like { terms: 4 }");
            checkKeys("ordinals", detail, sgh ? ["terms", "depth", "powers", "decimals", "more"] : prss ? ["terms", "length", "decimals", "more", "tower"] : ["terms", "powers", "decimals", "more", "tower"]);
            ["terms", "depth", "powers", "length", "tower"].forEach(function(key) {
              if (detail[key] !== void 0 && typeof detail[key] !== "boolean" && !(detail[key] >= 1)) throw new Error("[MetaNumFormat] ordinals." + key + " must be a number from 1 up, not " + detail[key]);
            });
            if (detail.decimals !== void 0 && !(detail.decimals >= 0 && detail.decimals <= 15)) throw new Error("[MetaNumFormat] ordinals.decimals must be a number from 0 to 15, not " + detail.decimals);
            if (detail.more !== void 0 && typeof detail.more !== "boolean" && !/^\D+$/.test(detail.more)) throw new Error('[MetaNumFormat] ordinals.more must be true, false or a text without digits, like "..."');
            var repeats = detail.powers === false ? Infinity : detail.powers === true || detail.powers === void 0 ? sgh ? 4 : 2 : Math.max(2, detail.powers);
            var plainPlaces = cfg.decimals && typeof cfg.decimals.plain === "number" ? cfg.decimals.plain : precision;
            hierarchy = {
              hierarchy: notation,
              form,
              fraction,
              places: !fraction ? 0 : detail.decimals !== void 0 ? detail.decimals : sgh && cfg.precision === void 0 && plainPlaces === precision ? void 0 : plainPlaces,
              terms: detail.terms,
              depth: detail.depth,
              length: detail.length,
              tower: detail.tower === false ? Infinity : detail.tower === true ? void 0 : detail.tower,
              more: detail.more === void 0 || detail.more === true ? "\u2026" : detail.more || "",
              powers: repeats,
              number: /* @__PURE__ */ __name(function(value) {
                return hierarchyNumber.format(value);
              }, "number"),
              height: /* @__PURE__ */ __name(function(h) {
                if (h >= 1e9) return countText(h);
                var places = fraction ? hierarchy.places : 0, size = String(Math.floor(h)).length;
                if (gradual) places = gradual(size, places, "epsilon");
                var unit = Math.pow(10, places), cut = Math.floor(h * unit + Math.max(1e-4, h * unit * 1e-14)) / unit;
                return grouped(Number.isInteger(cut) ? String(cut) : cut.toFixed(places));
              }, "height")
            };
            if (!(sgh ? MetaNum._slowGrowing : MetaNum._hierarchy)) throw new Error('notation: "' + notation + '" needs metanum-' + (sgh ? "sgh" : "hardy") + ".js");
            hierarchyNumber = createFormatter(Object.assign(
              {},
              cfg,
              { notation: "scientific", suffixCutoff: 1e6, transform: void 0, ordinals: void 0, hierarchyForm: void 0 },
              fraction ? null : { decimals: Object.assign({}, cfg.decimals, { plain: 0 }), rounding: "floor" }
            ));
          }
          var useCommas = cfg.useCommas !== false;
          var kinds = cfg.decimals || {};
          var byLength = {}, listed = false;
          function kind(name, fallback) {
            var value = kinds[name] !== void 0 ? kinds[name] : fallback, list = Array.isArray(value);
            if (list ? !value.length || !value.every(isPlaces) : typeof value !== "function" && !isPlaces(value)) {
              throw new Error("[MetaNumFormat] decimals." + name + " must be a number from 0 to 100, a list of them or a function of the number of digits");
            }
            if (!list && typeof value !== "function") return value;
            listed = true;
            byLength[name] = list ? function(digits) {
              return value[Math.min(digits, value.length) - 1];
            } : function(digits) {
              var n = value(digits);
              if (!isPlaces(n)) throw new Error("[MetaNumFormat] decimals." + name + "(" + digits + ") must be a number from 0 to 100, not " + n);
              return n;
            };
            if (list) return Math.max.apply(null, value);
            for (var most = 0, d = 1; d <= (name === "suffix" ? 3 : 9); d++) most = Math.max(most, byLength[name](d));
            return most;
          }
          __name(kind, "kind");
          function isPlaces(n) {
            return typeof n === "number" && n >= 0 && n <= 100;
          }
          __name(isPlaces, "isPlaces");
          function own(name) {
            return kinds[name] !== void 0 ? kinds[name] : precision;
          }
          __name(own, "own");
          var plainDecimals = kind("plain", precision), suffixDecimals = kind("suffix", cfg.precision === void 0 ? [4, 3, 2] : precision), sciDecimals = kind("scientific", precision);
          var letterDecimals = kind("letters", precision), nameDecimals = kind("names", own("letters")), epsilonDecimals = kind("epsilon", own("letters"));
          checkKeys("decimals", kinds, ["plain", "suffix"].concat(REGIONS));
          var gradual = gradualRule(cfg.gradualDecimals);
          if (byLength.plain || byLength.scientific || byLength.letters || byLength.names || byLength.epsilon) {
            var usual = gradual || function(digits, decimals) {
              return decimals;
            };
            gradual = /* @__PURE__ */ __name(function(digits, decimals, name) {
              return (byLength[name || "scientific"] || function() {
                return usual(digits, decimals, name);
              })(digits);
            }, "gradual");
          }
          var gradualPlain = byLength.plain ? gradual : gradual && !(cfg.gradualDecimals && cfg.gradualDecimals.plain === false) ? gradual : null;
          var gradualEpsilon = byLength.epsilon ? gradual : gradual && !(cfg.gradualDecimals && cfg.gradualDecimals.epsilon === false) ? gradual : null;
          var gradualLetters = byLength.letters || byLength.names ? gradual : gradual && !(cfg.gradualDecimals && cfg.gradualDecimals.letters === false) ? gradual : null;
          var withMantissa = mantissaRule(cfg.mantissa);
          smallCutoff = plainDecimals >= 1 ? Math.pow(10, -plainDecimals) : 1e-3;
          var direction = rounding;
          function turned(write2) {
            var before = direction;
            direction = before === "floor" ? "ceil" : before === "ceil" ? "floor" : before;
            try {
              return write2();
            } finally {
              direction = before;
            }
          }
          __name(turned, "turned");
          function trimFixed(num, prec, from, stored) {
            if (direction === "round" && !significantDigits) return num.toFixed(prec);
            var eng = letterEngine();
            return eng ? eng.roundDecimals(num, prec, direction, significantDigits, from ? Math.min(3e-6, 3e-11 + (stored ? 2e-15 : 1e-12) * from) : 3e-14) : num.toFixed(prec);
          }
          __name(trimFixed, "trimFixed");
          function roundMantissa(mant, exp, prec) {
            var text = trimFixed(mant, mantissaPlaces(prec, exp), Math.abs(exp), true);
            return (mant >= 9.4 || direction === "ceil") && Number(text) >= 10 ? { mant: trimFixed(1, mantissaPlaces(prec, exp + 1)), exp: exp + 1 } : { mant: text, exp };
          }
          __name(roundMantissa, "roundMantissa");
          function mantissaPlaces(prec, exp) {
            return gradual ? gradual(String(Math.abs(exp)).length, prec) : prec;
          }
          __name(mantissaPlaces, "mantissaPlaces");
          function argument(x, decimals, kind2) {
            var rule = kind2 === "scientific" ? gradual : gradualLetters;
            if (!rule || !(x >= 1e3)) return trimFixed(x, decimals);
            var text = trimFixed(x, rule(String(Math.floor(x)).length, decimals, kind2 || "letters")), shown = Number(text);
            return Math.floor(shown) > Math.floor(x) ? trimFixed(shown, rule(String(Math.floor(shown)).length, decimals, kind2 || "letters")) : text;
          }
          __name(argument, "argument");
          function grouped(text) {
            text = String(text);
            if (!useCommas || text.length < 4 || text.indexOf("e") >= 0) return text;
            var from = text.charCodeAt(0) === 45 ? 1 : 0, end = text.indexOf(".");
            for (var at = (end < 0 ? text.length : end) - 3; at > from; at -= 3) text = text.slice(0, at) + "," + text.slice(at);
            return text;
          }
          __name(grouped, "grouped");
          var letterOpts = { epsilonDecimalPlaces: epsilonDecimals, layerStyle: layers === "ordinal" ? "epsilon" : layers === "braces" ? braceLevel : layers, significantDigits };
          if (cfg.precision !== void 0 || cfg.decimals) {
            letterOpts.decimalPlaces = plainDecimals;
            letterOpts.sciDecimalPlaces = sciDecimals;
            letterOpts.singleLetterDigits = letterDecimals;
            letterOpts.multiLetterDigits = nameDecimals;
          }
          if (cfg.useCommas !== void 0) letterOpts.useCommas = useCommas;
          if (cfg.gradualDecimals !== void 0 || listed && gradual) {
            letterOpts.gradualDecimals = gradual || function(digits, decimals) {
              return decimals;
            };
            letterOpts.gradualPlain = gradualPlain !== null;
            letterOpts.gradualEpsilon = gradualEpsilon !== null;
            letterOpts.gradualLetters = gradualLetters !== null;
          }
          if (cfg.letter && typeof cfg.letter === "object") {
            for (var lk in cfg.letter) if (Object.prototype.hasOwnProperty.call(cfg.letter, lk)) letterOpts[lk] = cfg.letter[lk];
          }
          function letterFormat(core) {
            var one = oneLevel ? oneLetter(core) : towerText(core);
            if (one !== null) return one;
            var text = engineText(core);
            if (!withMantissa) return text;
            var TAIL = /(\d[\d.,]*)([A-Z][a-z]*|[εω])(-?)(\d[\d,]*)$/, tail = TAIL.exec(text);
            if (tail === null || withMantissa(tail[2])) return text;
            var before = letterOpts, way = direction, exact;
            letterOpts = Object.assign({}, letterOpts, EXACT_DIGITS);
            direction = "round";
            try {
              exact = engineText(core);
            } finally {
              letterOpts = before;
              direction = way;
            }
            var at = TAIL.exec(exact);
            if (at === null) return text;
            var alpha = Number(at[1]), log = /[a-z]a$|^[A-Z]a$/.test(at[2]) ? Math.log(alpha / 2) / Math.log(5) : Math.log10(alpha);
            var write2 = /* @__PURE__ */ __name(function() {
              return exact.slice(0, at.index) + tailText(at[2], nearWhole(at[3] ? Number(at[4]) - log : Number(at[4]) + log), at[3]);
            }, "write");
            return core.sign < 0 !== (core.sign === 2 || core.sign === -2) ? turned(write2) : write2();
          }
          __name(letterFormat, "letterFormat");
          function oneLetter(core) {
            if (core.sign !== 1 || core.layer > 0) return null;
            var tower = towerText(core);
            if (tower !== null) return tower;
            var pair = twoLevels ? twoLetters(core) : null;
            if (pair !== null) return pair;
            var eng = letterEngine(), top = finiteTop(core), at = top ? null : eng && eng.leadingLevel ? eng.leadingLevel(core) : null;
            if (top && top.level > 2 && top.level <= 10 && (top.height < 1e9 || top.level === 10) && !(top.level === 10 && top.height > 10 && nesting === 2)) return top.height < 1e9 ? tailText(letterForLevel(top.level), top.height, "") : "N" + countBehind(top.height);
            var height = top && top.level >= 10 ? finiteLevel(core) : 0;
            if (height > 10 && height < 1e9) return tailText("Aa", nearWhole(height), "");
            if (layers !== "symbols" && layers !== "epsilon" && layers !== "names") return null;
            if (at === null || at.level.length !== 2 || at.level[1] !== 1 || at.level[0] !== 1 || at.x > 10) return null;
            return tailText("Ab", nearWhole(at.x), "");
          }
          __name(oneLetter, "oneLetter");
          function towerText(core) {
            if (core.sign !== 1 || core.layer > 0 || core.array.length > 1) return null;
            var row = core.array[0];
            if (!(row[1] > 0) || row.length > 2 && row.slice(2).some(Boolean)) return null;
            var top = finiteTop(core);
            return top && top.level === 2 && top.height >= eChainCutoff + 1 - 1e-12 && top.height < 1e9 ? tailText("F", nearWhole(top.height), "") : null;
          }
          __name(towerText, "towerText");
          function twoLetters(core, inner) {
            var rows = core.array, top = rows[rows.length - 1], at, below, rest;
            if (rows.length === 1) {
              if (inner) return null;
              var k = top.length - 1;
              while (k > 0 && !top[k]) k--;
              if (k < 2 || k > 9 || top[k] !== 1) return null;
              at = finiteTop(core);
              if (!at || at.level !== k + 1 || at.height > 3 - 1e-9) return null;
              return letterForLevel(k) + innerText([top.slice(0, k)]);
            }
            var eng = letterEngine();
            if (top.length !== 3 || !eng || !eng.leadingLevel) return null;
            at = eng.leadingLevel(core);
            below = top.slice(1);
            var bracing = layers === "braces" && at !== null && !isSquare(at, core);
            var unseen = at !== null && top[0] === 1 && (at.level[0] === below[0] + 1 ? at.x < 2.001 : at.x === 10) && !(rows.length === 2 && rows[0].length === 1 && rows[0][0] < 1e9);
            if (bracing && at.level[0] > 10 && !unseen) return braced(at.level, heightText(nearWhole(at.x), nameDecimals));
            if (at === null || top[0] !== 1 || (at.level[0] === below[0] + 1 ? at.x > 3 - 1e-9 : at.x !== 10)) return null;
            rest = rows.slice(0, -1);
            var plain2 = rest.length === 1 && rest[0].length === 1 ? rest[0][0] : Infinity;
            if (plain2 <= 10 || inner && at.x !== 10 && at.x > 2.001) return null;
            if (below.join() === "0,1") return plain2 < 1e9 ? null : "Aa" + innerText(rest);
            if (!bracing) return null;
            var y = below[0] > 0 || plain2 >= 1e9 ? innerText(rest) : "", isArray = below[1] > (below[0] > 0 ? 3 : 4);
            if (isArray && y.indexOf("{") >= 0) {
              y = unseen ? nameText(rest) : "{";
              if (y === "{") return null;
            }
            if (below[0] > 0) return braced(below, y);
            if (plain2 < 1e9) {
              var whole = Math.floor(plain2 + 1e-9), f = plain2 - whole;
              return f < 1e-9 ? braced([whole, below[1] - 1], "10") : braced([whole + 1, below[1] - 1], heightText(2 * Math.pow(5, f), nameDecimals));
            }
            return isArray ? "{10, 10, " + inArray(y) + ", " + below[1] + "}" : "10" + "{".repeat(below[1]) + y + "}".repeat(below[1]) + "10";
          }
          __name(twoLetters, "twoLetters");
          function isSquare(at, core) {
            return at.level.join() === "10,9" && at.x === 10 && core.array[core.array.length - 1].join() !== "1,10,9";
          }
          __name(isSquare, "isSquare");
          function braced(level, text) {
            if (exponentLetter === "e") text = text.replace(/^E+(?=\d)/, function(es) {
              return es.toLowerCase();
            });
            var style = beafStyle;
            beafStyle = "braces";
            try {
              return level[1] < 4 ? beafText(level, text) : beafText(level, inArray(text));
            } finally {
              beafStyle = style;
            }
          }
          __name(braced, "braced");
          function inArray(text) {
            return text.replace(/(\d),(?=\d)/g, "$1");
          }
          __name(inArray, "inArray");
          var memo = /* @__PURE__ */ new Map();
          function remember(kind2, rows, write2) {
            var key = [kind2, direction, letterOpts.singleLetterDigits, letterOpts.multiLetterLimit, letterDecimals, nameDecimals, beafStyle, oneLevel, insideArray, exponentLetter, JSON.stringify(rows)].join();
            if (!memo.has(key)) {
              if (memo.size > 200) memo.clear();
              var text = write2(rows);
              memo.set(key, text);
              return text;
            }
            return memo.get(key);
          }
          __name(remember, "remember");
          function nameText(rows) {
            return remember("name", rows, writeName);
          }
          __name(nameText, "nameText");
          function innerText(rows) {
            return remember("inner", rows, writeInner);
          }
          __name(innerText, "innerText");
          function writeName(rows) {
            var core = new MetaNum.Core(0);
            core.sign = 1;
            core.layer = 0;
            core.array = rows;
            core.normalize();
            var eng = letterEngine(), at = eng && eng.leadingLevel ? eng.leadingLevel(core) : null;
            if (at === null || at.level.length !== 2) return "{";
            var top = core.array[core.array.length - 1], below = top.slice(1), rest = core.array.slice(0, -1);
            if (top[0] === 1 && (at.level[0] === below[0] + 1 ? Number(argument(at.x, nameDecimals)) <= 2 : at.x === 10) && !(rest.length === 1 && rest[0].length === 1 && rest[0][0] < 1e9)) {
              var y = innerText(rest);
              if (y.indexOf("{") >= 0) y = nameText(rest);
              if (y !== "{") return "{10, " + (below[0] ? inArray(y) + ", " + below[0] + ", " + (below[1] + 1) : "10, " + inArray(y) + ", " + below[1]) + "}";
            }
            if (at.level[0] > 25 || at.level[1] > 26) return "{10, " + inArray(heightText(nearWhole(at.x), nameDecimals)) + ", " + (at.level[0] ? at.level[0] + ", " + (at.level[1] + 1) : "10, " + at.level[1]) + "}";
            return tailText(String.fromCharCode(64 + at.level[1], 97 + at.level[0]), nearWhole(at.x), "");
          }
          __name(writeName, "writeName");
          function writeInner(rows) {
            var core = new MetaNum.Core(0);
            core.sign = 1;
            core.layer = 0;
            core.array = rows;
            core.normalize();
            var whole = twoLetters(core, true);
            if (whole !== null) return whole;
            twoLevels = false;
            try {
              var top = rows.length === 1 && rows[0].length > 1 && core.gte("EE10") ? finiteTop(core) : null;
              return top && top.level === 2 && top.height < 1e9 ? tailText("F", top.height, "") : letterFormat(core);
            } finally {
              twoLevels = nesting === 2;
            }
          }
          __name(writeInner, "writeInner");
          var EXACT_DIGITS = {
            sciDecimalPlaces: 12,
            singleLetterDigits: 12,
            multiLetterDigits: 12,
            epsilonDecimalPlaces: 12,
            useCommas: false,
            significantDigits: 0,
            gradualDecimals: /* @__PURE__ */ __name(function(digits, decimals) {
              return decimals;
            }, "gradualDecimals")
          };
          function tailText(letter, x, minus) {
            var region = regionOf(letter), rule = region === "scientific" ? gradual : region === "epsilon" ? gradualEpsilon : gradualLetters;
            var decimals = region === "scientific" ? sciDecimals : region === "letters" ? letterDecimals : region === "names" ? nameDecimals : epsilonDecimals;
            if (letter === "\u03C9" && x < 2) decimals = Math.max(x < 1.1 ? 4 : 2, decimals + 1);
            if (/^[G-N]$/.test(letter) && x > 2 && x < 3) decimals = Math.max(1, decimals);
            if (letter === "Ab" && x < 3) decimals = Math.max(x < 2.1 ? 3 : 2, decimals);
            var places = /* @__PURE__ */ __name(function(n) {
              return rule ? rule(String(Math.floor(n)).length, decimals, region) : decimals;
            }, "places");
            if (withMantissa && !withMantissa(letter)) {
              var near = Math.round(x * 1e3) / 1e3, error = region === "names" || region === "epsilon" ? 3e-6 : Math.min(3e-6, 3e-11 + 1e-12 * x);
              if (Math.abs(x - near) < error) x = near;
              var text = trimFixed(x, places(x));
              if (String(Math.floor(Number(text))).length > String(Math.floor(x)).length) text = trimFixed(Number(text), places(Number(text)));
              if (Number(text) >= 1e9 && region !== "scientific") return letter + minus + countBehind(Number(text));
              return letter + minus + grouped(text);
            }
            var whole = Math.floor(x), limit = letter.length > 1 && letter.slice(-1) === "a", f = x - whole;
            var alpha = trimFixed(limit ? 2 * Math.pow(5, f) : Math.pow(10, f), places(whole), whole);
            if (letter === "Ab" && whole < 10 && Number(alpha) === 1) {
              for (var d = places(whole) + 1; d <= 4 && Number(alpha) === 1; d++) if (Math.pow(10, f) - 1 >= 0.5 * Math.pow(10, -d)) alpha = trimFixed(Math.pow(10, f), d);
            }
            if (Number(alpha) >= 10) {
              whole++;
              if (whole >= 1e9) return letter + countBehind(whole);
              alpha = trimFixed(limit ? 2 : 1, places(whole));
            }
            return alpha + letter + grouped(whole);
          }
          __name(tailText, "tailText");
          function countText(h) {
            return tailText("e", Math.log10(h), "");
          }
          __name(countText, "countText");
          function countInside(inner) {
            var h = inner.toNumber();
            return h >= 1e3 && h < 1e300 ? countOf(h, letterDecimals) : formatPositive(inner);
          }
          __name(countInside, "countInside");
          function countBehind(h) {
            return countText(h).replace(/^e/, "E");
          }
          __name(countBehind, "countBehind");
          function countOf(h, decimals, kind2) {
            return h >= 1e9 ? countText(h) : grouped(argument(h, decimals, kind2));
          }
          __name(countOf, "countOf");
          function exponentText(x) {
            return x < 0 ? turned(function() {
              return tailText("e", -x, "-");
            }) : tailText("e", x, "");
          }
          __name(exponentText, "exponentText");
          function engineText(core) {
            var eng = letterEngine();
            if (!eng) return core.toString();
            var opts = eng.FORMAT_OPTIONS, saved = {}, k;
            letterOpts.rounding = direction;
            for (k in letterOpts) {
              saved[k] = opts[k];
              opts[k] = letterOpts[k];
            }
            try {
              return eng.format(core, sciDecimals);
            } finally {
              for (k in saved) opts[k] = saved[k];
            }
          }
          __name(engineText, "engineText");
          var suffixMap = /* @__PURE__ */ Object.create(null), looseMap = /* @__PURE__ */ Object.create(null);
          var checking = false;
          function readSuffixes() {
            checking = true;
            var names = suffixes.map(function(suffix) {
              return suffix.trim();
            });
            function refuse(name, why) {
              throw new Error("suffixes: " + JSON.stringify(name) + " " + why);
            }
            __name(refuse, "refuse");
            if (ownNames) names.forEach(function(name, i) {
              if (i === 0 || !name) return;
              if (names.indexOf(name, 1) !== i) refuse(name, "is there twice, so 1.5" + name + " would be two numbers");
              if (/^\d/.test(name) || !parse("10" + suffixes[i]).isNaN()) refuse(name, "after a number is the text of another number");
            });
            names.forEach(function(name, i) {
              if (i === 0 || !name) return;
              var low = name.toLowerCase();
              suffixMap[name] = i * 3;
              looseMap[low] = looseMap[low] === void 0 ? i * 3 : null;
            });
            checking = false;
          }
          __name(readSuffixes, "readSuffixes");
          function readSuffixed(text) {
            var m = /^(-?\d+(?:\.\d+)?)(\D.*)$/.exec(text);
            if (!m) return null;
            var name = m[2].trim(), exp = suffixMap[name];
            if (exp === void 0) exp = looseMap[name.toLowerCase()];
            if ((exp === void 0 || exp === null) && !checking) {
              exp = Words.longExponent(name);
              if (exp === null && !ownNames) exp = Words.shortExponent(name);
            }
            return exp === void 0 || exp === null ? null : MetaNum.fromMantissaExponent(Number(m[1]), exp);
          }
          __name(readSuffixed, "readSuffixed");
          function formatPlain(val) {
            if (val === 0) return notation === "beaf" ? "{0}" : "0";
            if (val < smallCutoff) return formatELevel(Math.log10(val));
            if (notation === "beaf") return "{" + (Number.isInteger(val) ? String(val) : trimFixed(val, plainDecimals)) + "}";
            if (val < suffixCutoff) {
              if (Number.isInteger(val)) return grouped(val);
              var fixed = trimFixed(val, gradualPlain && (val >= 1e3 || byLength.plain) ? gradualPlain(String(Math.floor(val)).length, plainDecimals, "plain") : plainDecimals);
              if (gradualPlain && (val >= 999 || byLength.plain) && String(Math.floor(Number(fixed))).length > String(Math.floor(val)).length && Number(fixed) >= (byLength.plain ? 1 : 1e3) && Math.floor(Number(fixed)) > Math.floor(val)) fixed = trimFixed(Number(fixed), gradualPlain(String(Math.floor(Number(fixed))).length, plainDecimals, "plain"));
              if (val < suffixCutoff - 1 && direction !== "ceil" || Number(fixed) < suffixCutoff) return grouped(fixed);
              val = suffixCutoff;
            }
            var exp = Math.floor(Math.log10(val));
            var suffixed = formatSuffix(exp, val);
            if (suffixed !== null) return suffixed;
            if (notation === "hypere") return "E" + trimFixed(Math.log10(val), sciDecimals);
            if (withMantissa && !withMantissa("e")) return exponentText(Math.log10(val));
            var r = roundMantissa(val / Math.pow(10, exp), exp, sciDecimals);
            return r.mant + "e" + grouped(r.exp);
          }
          __name(formatPlain, "formatPlain");
          function suffixMantissa(x, from) {
            var rule = byLength.suffix, size = String(Math.floor(x)).length;
            var text = trimFixed(x, rule ? rule(size) : suffixDecimals, from), after = String(Math.floor(Number(text))).length;
            return rule && after > size && after <= 3 ? trimFixed(Number(text), rule(after)) : text;
          }
          __name(suffixMantissa, "suffixMantissa");
          function formatSuffix(exp, val) {
            if (notation !== "auto" && notation !== "suffix" && !words || !(exp < sciCutoffExp)) return null;
            var idx = Math.floor(exp / 3);
            if (idx < 1 || !nameOf(idx)) return null;
            var scaled = val === null ? Math.pow(10, exp - idx * 3) : val / Math.pow(10, idx * 3);
            var text = suffixMantissa(scaled, val === null ? exp : 0);
            if (scaled < 999 && direction !== "ceil" || Number(text) < 1e3) return text + nameOf(idx);
            if (nameOf(idx + 1) && (idx + 1) * 3 < sciCutoffExp) return suffixMantissa(1, 0) + nameOf(idx + 1);
            return withMantissa && !withMantissa("e") ? exponentText((idx + 1) * 3) : trimFixed(1, mantissaPlaces(sciDecimals, (idx + 1) * 3)) + "e" + grouped((idx + 1) * 3);
          }
          __name(formatSuffix, "formatSuffix");
          function formatELevel(eVal) {
            if (notation === "beaf") {
              var entry = /* @__PURE__ */ __name(function(x) {
                return x >= 1e9 ? countText(x) : argument(x, sciDecimals, "scientific");
              }, "entry");
              if (eVal < 0) return inverse("{10, " + turned(function() {
                return entry(-eVal);
              }) + "}");
              return "{10, " + entry(eVal) + "}";
            }
            if (withMantissa && Math.abs(eVal) < 1e9 && (eVal < 0 || notation !== "hypere" && notation !== "arrow") && !withMantissa("e")) {
              var named = eVal < 0 ? null : formatSuffix(eVal, null);
              return named !== null ? named : exponentText(eVal);
            }
            if (eVal < 0) {
              var pe = -eVal;
              if (pe < 1e9) {
                var fl = Math.floor(pe);
                var frac = fl - pe;
                var mant = Math.pow(10, frac + 1);
                var expOut = fl + 1;
                var rs = roundMantissa(mant, -expOut, sciDecimals);
                return rs.mant + "e" + grouped(rs.exp);
              }
              return inverse(turned(function() {
                return formatELevel(pe);
              }));
            }
            var suffixed = formatSuffix(eVal, null);
            if (suffixed !== null) return suffixed;
            if (notation === "hypere") return "E" + countOf(eVal, sciDecimals, "scientific");
            if (notation === "arrow") return "10{1}" + countOf(eVal, sciDecimals, "scientific");
            if (eVal < 1e9) {
              var eFloor = Math.floor(eVal);
              var r = roundMantissa(Math.pow(10, eVal - eFloor), eFloor, sciDecimals);
              if (r.exp >= 1e9) return "e" + countText(r.exp);
              return r.mant + "e" + grouped(r.exp);
            }
            return "e" + countText(eVal);
          }
          __name(formatELevel, "formatELevel");
          function formatTowerTier0(eLayer, mag) {
            var magSlog0 = 0;
            if (mag > 1) {
              var c0 = mag;
              while (c0 >= 10) {
                c0 = Math.log10(c0);
                magSlog0++;
              }
              magSlog0 += Math.log10(c0);
            }
            var towerH = eLayer + magSlog0;
            if (notation === "hypere") {
              if (eLayer <= 3) return "E" + countOf(mag, letterDecimals) + "#" + eLayer;
              return "E1#" + countOf(towerH, letterDecimals);
            }
            if (notation === "beaf") {
              return beafText([2], heightText(towerH));
            }
            if (notation === "arrow") {
              return "10{2}" + countOf(towerH, letterDecimals);
            }
            while (mag >= 1e9 && !(eLayer === eChainCutoff - 1 && mag < 1e10)) {
              mag = Math.log10(mag);
              eLayer++;
            }
            if (eLayer < eChainCutoff) {
              var prefix = psiVariant === "rle" ? formatRepeat("e", eLayer) : "e".repeat(eLayer);
              return prefix + (mag >= 1e9 && /[A-Z]$/.test(prefix) ? countBehind(mag) : countOf(mag, letterDecimals));
            }
            var magSlog = 0;
            if (mag > 1) {
              var cur = mag;
              while (cur >= 10) {
                cur = Math.log10(cur);
                magSlog++;
              }
              magSlog += Math.log10(cur);
            }
            var height = eLayer + magSlog;
            if (psiVariant === "lazy") {
              return "F" + (height >= 1e9 ? countBehind(height) : countOf(height, letterDecimals));
            }
            if (psiVariant === "rle") {
              return formatRepeat("e", eLayer) + grouped(argument(mag, letterDecimals));
            }
            if (height >= 1e9) return "F" + countBehind(height);
            return tailText("F", height, "");
          }
          __name(formatTowerTier0, "formatTowerTier0");
          function finiteTop(core) {
            var CoreMetaNum = core.constructor;
            if (typeof CoreMetaNum._arrowCoordinate !== "function") return null;
            return CoreMetaNum._arrowCoordinate(core);
          }
          __name(finiteTop, "finiteTop");
          function heightText(h, decimals) {
            if (h >= 1e9) return countText(h);
            return Number.isInteger(h) ? String(h) : argument(h, decimals === void 0 ? letterDecimals : decimals);
          }
          __name(heightText, "heightText");
          function levelArgument(core, front, level, x) {
            if (!Number.isInteger(x) || x >= 1e3) {
              var shown = heightText(x, nameDecimals), whole = Math.floor(x);
              if (nesting === Infinity && x < 1e3 && x - whole > 1e-9) for (var d = nameDecimals + 1; d <= 9 && Number(shown) === whole; d++) shown = trimFixed(x, d);
              return shown;
            }
            var steps = front.concat([level]), y = x, z = 0;
            if (level[0] === 0) {
              steps[front.length] = level = level.slice();
              while (level[z] === 0) z++;
              level[z]--;
              level[z - 1] = x;
              y = 10;
            }
            var value = steps.reduceRight(function(v, step) {
              return applyLevel(step, v);
            }, MetaNum.from(y));
            return sameRows(value.toCore().array, core.array) ? String(x) : argument(x, nameDecimals);
          }
          __name(levelArgument, "levelArgument");
          function sameRows(a, b) {
            var n = Math.min(a.length, b.length), cut = n > 10 && a[0].join() === "10" && b[0].join() === "10";
            if (!cut && a.length !== b.length) return false;
            for (var i = 1; i <= (cut ? n - 2 : n); i++) if (a[a.length - i].join() !== b[b.length - i].join()) return false;
            return true;
          }
          __name(sameRows, "sameRows");
          function levelsOf(core, limit) {
            var eng = letterEngine();
            if (!eng || core.layer > 0) return null;
            var before = letterOpts, text;
            letterOpts = {
              multiLetterLimit: limit,
              multiLetterRepeatThreshold: 2,
              multiLetterDigits: 12,
              singleLetterDigits: 12,
              sciDecimalPlaces: 12,
              gradualDecimals: gradualRule({ after: 99 }),
              significantDigits: 0,
              layerStyle: "symbols",
              useCommas: false,
              sciThreshold: 9
            };
            try {
              text = engineText(core);
            } finally {
              letterOpts = before;
            }
            var front = [], m;
            while (m = /^[A-Z][a-z]+/.exec(text)) {
              front.push(coefficients(m[0]));
              text = text.slice(m[0].length);
            }
            if (/^[^\dA-Z]/.test(text) || oneLevel && front.length && !(front.length === 1 && front[0].join() === "0,1" && /^[\d.]+$/.test(text))) {
              var one = eng.leadingLevel ? eng.leadingLevel(core) : null;
              if (one && (oneLevel || one.x === 10)) return { front: [], level: one.level, x: nearWhole(one.x) };
            }
            m = /^([\d.]+)([A-Z][a-z]+)(\d+)$/.exec(text);
            if (m) {
              var level = coefficients(m[2]), x = Number(m[3]) + (level[0] === 0 ? Math.log(Number(m[1]) / 2) / Math.log(5) : Math.log10(Number(m[1])));
              return collapsed({ front, level, x: nearWhole(x) });
            }
            if (front.length === 0 || !/^[A-Z\d.]+$/.test(text)) return null;
            var inner = /^[\d.]+(?:E\d+)?$/.test(text) ? new MetaNum(text) : MetaNum.fromCore(Parse.readLetters(text) || new MetaNum.Core(text));
            var position = inner.gte(1e10) ? finiteLevel(inner.toCore()) : 0;
            if (front[front.length - 1].join() === "0,1" && position >= 1 && position <= 10) return collapsed({ front, level: [0, 1], x: nearWhole(position) });
            return { front, inner };
          }
          __name(levelsOf, "levelsOf");
          function finiteLevel(core) {
            var top = finiteTop(core);
            if (!top) return 0;
            var level = top.level, h = top.height;
            if (h > 10) {
              for (var z = 0; h > 10; z++) h = Math.log10(h);
              z += Math.log10(h);
              for (var i = 3; i <= level + 1 && i < 60; i++) z = 1 + Math.log10(z);
              h = 1 + z;
              level++;
            }
            return level - 1 + Math.log(h / 2) / Math.log(5);
          }
          __name(finiteLevel, "finiteLevel");
          function collapsed(at) {
            while (at.front.length && at.x >= 1 && at.x <= 10 && at.front[at.front.length - 1].join() === at.level.join()) {
              for (var n = 0; at.front.length && at.front[at.front.length - 1].join() === at.level.join(); n++) at.front.pop();
              at.x = nearWhole(n + 1 + Math.log10(at.x));
              at.level[0]++;
            }
            return at;
          }
          __name(collapsed, "collapsed");
          function nearWhole(x) {
            return Math.abs(x - Math.round(x)) < Math.min(1e-6, 1e-9 * Math.max(1, x)) ? Math.round(x) : x;
          }
          __name(nearWhole, "nearWhole");
          function coefficients(name) {
            var out = [name.charCodeAt(0) - 64];
            for (var i = 1; i < name.length; i++) out.unshift(name.charCodeAt(i) - 97);
            return out;
          }
          __name(coefficients, "coefficients");
          function justPast(core, arrays) {
            var rows = core.array, top = rows[rows.length - 1], eng = letterEngine();
            if (!oneLevel && !(arrays && nesting === Infinity) || core.layer > 0 || top.length !== 3 || top[0] !== 1 || !eng || !eng.leadingLevel) return null;
            var rest = rows.slice(0, -1), at = eng.leadingLevel(core), below = top.slice(1);
            if (at === null || rest.length === 1 && rest[0].length === 1 && rest[0][0] < 1e9) return null;
            var up = at.level[0] === below[0] + 1 && at.level[1] === below[1], f = up ? at.x - 2 : at.x === 10 ? 0 : 1;
            if (f >= 1 || f < 0 || f > 0 && Number(argument(2 + f, nameDecimals)) > 2) return null;
            var write2 = /* @__PURE__ */ __name(function(level, b, nested2) {
              if (!arrays) return "10{\u03C9" + (level[1] > 1 ? times + level[1] : "") + (level[0] ? "+" + level[0] : "") + "}" + b;
              if (beafStyle === "braces" && level[1] < 4) return level[0] ? beafText(level, b) : "10" + "{".repeat(level[1]) + b + "}".repeat(level[1]) + "10";
              return b.indexOf("{") >= 0 && !nested2 || b === "{" ? null : level[0] ? "{10, " + inArray(b) + ", " + level[0] + ", " + (level[1] + 1) + "}" : "{10, 10, " + inArray(b) + ", " + level[1] + "}";
            }, "write");
            for (var d = nameDecimals + 1; d <= 4; d++) {
              var more = trimFixed(2 + f, d);
              if (Number(more) > 2) return write2([below[0] + 1, below[1]], more);
            }
            var two = write2(below, innerText(rest));
            for (; two === null && d <= 9; d++) if (Number(trimFixed(2 + f, d)) > 2) return write2([below[0] + 1, below[1]], trimFixed(2 + f, d));
            return two === null ? write2(below, nameText(rest), true) : two;
          }
          __name(justPast, "justPast");
          function ordinalFormat(core) {
            var eng = letterEngine(), at = eng ? eng.ordinalPosition(core) : null;
            if (at === null || at.layer === 0 && at.index < 100) {
              var levels = levelsOf(core, 2);
              if (levels === null) return letterFormat(core);
              var past = levels.front.length ? null : justPast(core, false);
              if (past !== null) return past;
              var name = /* @__PURE__ */ __name(function(c2) {
                return "10{" + (c2.length === 1 ? c2[0] : "\u03C9" + (c2[1] > 1 ? times + c2[1] : "") + (c2[0] ? "+" + c2[0] : "")) + "}";
              }, "name");
              return levels.front.map(name).join("") + (levels.level ? name(levels.level) + grouped(levelArgument(core, levels.front, levels.level, levels.x)) : countInside(levels.inner));
            }
            var alpha = Math.max(1, at.index), towers = at.layer;
            while (alpha >= 10) {
              alpha = Math.log10(alpha);
              towers++;
            }
            if (towers > 3) return letterFormat(core);
            var power = Math.floor(alpha + 1e-12), c = trimFixed(Math.pow(10, Math.max(0, alpha - power)), nameDecimals, 1);
            if (Number(c) >= 10) {
              c = trimFixed(1, nameDecimals);
              power++;
            }
            if (power === 10) {
              power = 1;
              towers++;
            }
            if (towers > 3) return tailText("\u03B5", towers, "");
            return "10{" + ["", "\u03C9^(", "\u03C9^\u03C9^("][towers - 1] + (power === 1 ? "\u03C9" : "\u03C9^" + power) + times + c + (towers > 1 ? ")" : "") + "}10";
          }
          __name(ordinalFormat, "ordinalFormat");
          function braceLevel(core, digits, letterDigits) {
            if (letterDigits !== void 0) {
              if (!oneLevel) return towerText(core);
              var both = [letterDecimals, nameDecimals];
              letterDecimals = letterDigits;
              nameDecimals = digits;
              try {
                return oneLetter(core);
              } finally {
                letterDecimals = both[0];
                nameDecimals = both[1];
              }
            }
            var before = nameDecimals, style = beafStyle, one = oneLevel, eng = letterEngine();
            nameDecimals = digits;
            oneLevel = nesting <= 2;
            beafStyle = "braces";
            var at = eng.leadingLevel(core);
            try {
              return at !== null && at.level.length === 2 && !isSquare(at, core) && beafFormat(core) || ordinalFormat(core);
            } finally {
              nameDecimals = before;
              beafStyle = style;
              oneLevel = one;
            }
          }
          __name(braceLevel, "braceLevel");
          var insideArray = false;
          function beafText(level, b) {
            if (beafStyle === "braces" && !insideArray && level.length <= 2 && (level[1] || 0) < 4) {
              var depth = (level[1] || 0) + 1;
              var plain2 = /^[\d.]+$/.test(b), count = plain2 && depth > 1 && Number(b) >= 1e9 ? exponentText(Math.log10(Number(b))) : plain2 ? grouped(b) : b;
              return "10" + "{".repeat(depth) + (depth > 1 && level[0] >= 1e9 ? exponentText(Math.log10(level[0])) : grouped(level[0])) + "}".repeat(depth) + count;
            }
            return "{10, " + inArray(b) + ", " + level.map(function(c, i) {
              return i ? c + 1 : c;
            }).join(", ") + "}";
          }
          __name(beafText, "beafText");
          function beafFormat(core) {
            var levels = levelsOf(core, 10);
            if (levels === null) return null;
            var past = levels.front.length ? null : justPast(core, true);
            if (past !== null) return past;
            insideArray = levels.front.some(function(c) {
              return c.length > 2 || c[1] > (c[0] === 0 ? 4 : 3);
            });
            try {
              return beafLevels(levels, core);
            } finally {
              insideArray = false;
            }
          }
          __name(beafFormat, "beafFormat");
          function beafLevels(levels, core) {
            var text, i, z, level;
            if (levels.inner) {
              text = formatPositive(levels.inner);
              if (beafStyle === "braces" && !insideArray && levels.inner.gte(1e9) && levels.inner.lt(1e36)) text = exponentText(levels.inner.log10().toNumber());
            } else {
              level = levels.level.slice();
              var x = levels.x;
              if (level[0] === 0) {
                for (z = 1; level[z] === 0; ) z++;
                level[z]--;
                for (i = z - 1; i >= 0; i--) {
                  level[i] = Math.floor(x + 1e-9);
                  x = Math.max(0, x - level[i]) * (i ? 10 : 1);
                }
                while (level.length > 1 && !level[level.length - 1]) level.pop();
                if (x < 1e-9 && level[0] > 0) x = 10;
                else {
                  level[0]++;
                  x = 2 * Math.pow(5, x);
                }
              }
              text = levelArgument(core, levels.front, level, nearWhole(x));
              if (nearWhole(x) === 10 && text !== "10" && level.length === 2 && level[0] > 0 && (level[0] < 10 || level[0] === 10 && level[1] < 9)) {
                level = level[0] < 10 ? [level[0] + 1, level[1]] : [1, level[1] + 1];
                text = argument(2, nameDecimals);
              }
              text = beafText(level, text);
            }
            for (var f = levels.front.length - 1; f >= 0; f--) {
              level = levels.front[f];
              if (level[0] > 0) {
                text = beafText(level, text);
                continue;
              }
              for (z = 1; level[z] === 0; ) z++;
              if (beafStyle === "braces" && !insideArray && level.length === 2) {
                text = "10" + "{".repeat(level[1]) + text + "}".repeat(level[1]) + "10";
                continue;
              }
              var entries = ["10", "10"];
              for (i = 1; i < z; i++) entries.push("10");
              entries.push(inArray(text));
              for (i = z; i < level.length; i++) entries.push(i === z ? level[i] : level[i] + 1);
              while (entries[entries.length - 1] === 1) entries.pop();
              text = "{" + entries.join(", ") + "}";
            }
            return text;
          }
          __name(beafLevels, "beafLevels");
          function formatTier1(core) {
            return exponentStyle(nestedText(core) || writeTier1(core), "e", notation === "hypere");
          }
          __name(formatTier1, "formatTier1");
          function nestedText(core) {
            if (!nested || core.sign !== 1) return "";
            var rows = core.array, rest = core.clone();
            if (core.layer > 0) {
              if (core.layer >= 1e9 || !/ε/.test(notation === "psicubed" ? psiText(core) : writeTier1(core))) return "";
              rest.layer = 0;
              return "\u03B5" + grouped(core.layer + 1) + "(" + insideText(rest, true) + ")";
            }
            var last = rows[rows.length - 1];
            if (rows.length < 2 || last.length !== 3 || last[1] !== 0 || last[2] !== 1 || notation === "psicubed" || !/^(?:\d[\d.,]*)?Ab\d[\d.,]*$/.test(writeTier1(core))) return "";
            var n = last[0];
            rest.array.pop();
            rest.normalize();
            var level = finiteLevel(rest);
            if (level > 10) {
              n++;
              rest = new MetaNum.Core(nearWhole(level));
            }
            return n < 2 || n >= 1e9 ? "" : "Ab" + grouped(n) + "(" + insideText(rest, false) + ")";
          }
          __name(nestedText, "nestedText");
          function insideText(core, again) {
            var key = direction + again;
            if (!insides[key]) insides[key] = createFormatter(Object.assign({}, cfg, { nested: again, nesting: 1, oneLevel: void 0, rounding: direction, transform: void 0, ascii: false }));
            return insides[key].format(MetaNum.fromCore(core));
          }
          __name(insideText, "insideText");
          function writeTier1(core) {
            if (notation === "arrow" || notation === "beaf" || notation === "hypere") {
              var ft = finiteTop(core);
              if (ft) {
                var ht = heightText(ft.height);
                for (var d = letterDecimals + 1; d <= 12 && ft.height > 2 && ft.height < 3 && Number(ht) === 2; d++) ht = trimFixed(ft.height, d);
                if (notation === "beaf") return beafText([ft.level], ht);
                ht = grouped(ht);
                if (notation === "arrow") return "10{" + (ft.level >= 1e9 ? countText(ft.level) : grouped(ft.level)) + "}" + ht;
                if (ft.level <= 8) return "E1" + "#1".repeat(ft.level - 2) + "#" + ht;
                return "10{" + (ft.level >= 1e9 ? countText(ft.level) : grouped(ft.level)) + "}" + ht;
              }
              var array = notation === "beaf" ? beafFormat(core) : null;
              if (array !== null) return array;
              return layers === "ordinal" ? ordinalFormat(core) : letterFormat(core);
            }
            if (layers === "ordinal" && notation !== "letter" && (core.layer > 0 || core.array.length > 1)) return ordinalFormat(core);
            if (psiVariant === "rle" && notation !== "letter" && core.layer === 0 && core.array.length === 1) {
              var r0 = core.array[0];
              var highest = r0.length - 1;
              while (highest > 0 && !r0[highest]) highest--;
              var tokens = [];
              for (var ri = highest; ri >= 1; ri--) {
                var cnt = r0[ri] || 0;
                if (cnt > 0) {
                  var sym = ri === 1 ? "e" : letterForLevel(ri);
                  tokens.push(formatRepeat(sym, cnt));
                }
              }
              var arg = grouped(argument(r0[0], letterDecimals));
              return tokens.join("").replace(/([A-Z])(e+)$/, function(all, letter, es) {
                return arg.indexOf(".") < 0 ? all : letter + es.toUpperCase();
              }) + arg;
            }
            var text = letterFormat(core);
            if (psiVariant === "lazy" && notation !== "letter") {
              var bm = /^(\d+(?:\.\d+)?)([E-Z])(\d+)$/.exec(text.replace(/,/g, ""));
              if (bm && Number(bm[1]) >= 1 && Number(bm[1]) < 10) {
                return bm[2] + grouped(argument(Number(bm[3]) + Math.log10(Number(bm[1])), letterDecimals));
              }
            }
            return text;
          }
          __name(writeTier1, "writeTier1");
          function format2(x) {
            var m = MetaNum.fromValue_noAlloc(x);
            if (fullPrecision) return Codec.toCanonicalString(m);
            if (m.isNaN()) return "NaN";
            if (notation === "letter") {
              if (nested && !m.isZero() && !m.isInfinite()) {
                var below0 = m.isNegative(), size = below0 ? m.neg() : m, below1 = size.lt(1), big = (below1 ? size.rec() : size).toCore();
                var write2 = /* @__PURE__ */ __name(function() {
                  return nestedText(big);
                }, "write"), inBrackets = below0 !== below1 ? turned(write2) : write2();
                if (inBrackets) return (below0 ? "-" : "") + (!below1 ? inBrackets : letterOpts.smallNotationUseE === false ? inverse(inBrackets) : "E-" + inBrackets);
              }
              var rawLetter = exponentStyle(letterFormat(m.toCore()), "e");
              var levelRec = /^(-?)E-(10\{.+|\{.+)$/.exec(rawLetter);
              if (levelRec) return levelRec[1] + inverse(levelRec[2]);
              var letterText = overLevel(rawLetter), over = /^(-?)(.+)⁻¹$/.exec(letterText);
              return over ? over[1] + inverse(over[2]) : letterText;
            }
            if (m.isZero()) return notation === "beaf" ? "{0}" : "0";
            if (m.isInfinite()) return m.isNegative() ? "-Infinity" : "Infinity";
            if (m.isNegative()) {
              var negBody = rounding === "round" ? formatPositive(m.neg()) : turned(function() {
                return formatPositive(m.neg());
              });
              return /^\{?0(?:\.0+)?\}?$/.test(negBody) ? negBody : "-" + negBody;
            }
            return formatPositive(m);
          }
          __name(format2, "format");
          function psiText(core, inner) {
            if (core.sign !== 1) return null;
            var s = core.layer > 0 ? null : Psi.state(core, true);
            if (s === null) {
              var text = letterFormat(core);
              return /^[\d.,]*ω[\d.,eE]+$/.test(text) ? text.replace("\u03C9", "P") : text.indexOf("\u03B5") < 0 ? null : text;
            }
            if (s.a === 0 && s.b === 1) return null;
            if (!inner && s.u < 3 - 1e-9 && (nesting > 1 || s.u < 2 + 2 * Math.pow(10, -nameDecimals))) {
              var behind = psiBehind(core);
              if (behind !== null) return behind;
            }
            if (nesting > 1 && !inner && s.b > 1 - (s.a ? 1 : 0) && s.b <= 1e3 && s.u >= 2 && s.u < 3 - 1e-9) {
              var stored = Psi.state(core, "raw"), rows = core.array, last = rows[rows.length - 1];
              var below = stored && stored.a === s.a && stored.b === s.b - 1 && stored.u >= 1e9 ? new MetaNum.Core(stored.u) : s.a === 0 && last.length === 2 && last[0] === 1 && last[1] === s.b - 1 ? MetaNum.Core.fromArray(rows.slice(0, -1), 1, 0) : Psi.value(s.a, s.b - 1, Math.pow(10, s.u - 2));
              if (below.gte(1e9 - 1)) {
                var plain2 = below.lt(1e300) ? countBehind(below.toNumber()).replace(/^E/, "e") : psiText(below, true) || formatPositive(MetaNum.fromCore(below));
                var head = psiHead(s.a, s.b - 1);
                return head + (/[A-Z]$/.test(head) ? plain2.replace(/^e+/, function(es) {
                  return es.toUpperCase();
                }) : plain2);
              }
            }
            var single = s.b < 5 - 2 * s.a && s.a < 2 && s.b > 0 ? psiHead(s.a, s.b) : "";
            if (single) return s.a === 0 && s.b === 2 && s.u < eChainCutoff + 1 - 1e-12 ? null : psiTail(single, nearWhole(s.u));
            var level = s.b - 1 + Math.log(s.u / 2) / Math.log(5);
            if (s.a < 2 && s.b >= 1e9) return psiHead(s.a + 1, 0) + countBehind(s.b);
            var full = s.u <= 10 + 1e-9;
            if (full && s.a < 2) return level < 1e9 ? psiTail(s.a ? "M" : "J", nearWhole(level)) : (s.a ? "M" : "J") + countBehind(level);
            if (full && level < 10 && s.a < 10) return "N" + trimFixed(s.a + level / 10, Math.max(2, nameDecimals + 1));
            return psiHead(s.a, s.b) + heightText(nearWhole(s.u), nameDecimals);
          }
          __name(psiText, "psiText");
          function psiBehind(core) {
            var rows = core.array, top = rows[rows.length - 1], head, number;
            if (top.length !== 3) return null;
            if (top[0] === 1) {
              var rest = MetaNum.Core.fromArray(rows.slice(0, -1), 1, 0);
              if (!rest.gte(1e9)) return null;
              head = psiHead(top[2], top[1]);
              number = rest.lt(1e300) ? countBehind(rest.toNumber()).replace(/^E/, "e") : psiText(rest, true) || formatPositive(MetaNum.fromCore(rest));
            } else {
              var counted = Psi.state(core, "raw");
              if (counted === null || !(counted.u >= 1e9)) return null;
              head = psiHead(counted.a, counted.b);
              number = countBehind(counted.u).replace(/^E/, "e");
            }
            return head + (/[A-Z]$/.test(head) ? number.replace(/^e+/, function(es) {
              return es.toUpperCase();
            }) : number);
          }
          __name(psiBehind, "psiBehind");
          function psiHead(a, b) {
            if (a === 0) return b < 5 ? "?EFGH".charAt(b) : b + "|";
            return a === 1 && b < 3 ? "JKL".charAt(b) : a === 2 && b === 0 ? "M" : "(" + a + "," + b + ")|";
          }
          __name(psiHead, "psiHead");
          function psiTail(letter, x) {
            if (letter !== "J" && letter !== "M") return tailText(letter, x, "");
            return tailText("Aa", x, "").replace("Aa", letter);
          }
          __name(psiTail, "psiTail");
          function formatPositive(m) {
            if (notation === "psicubed" && m.tier !== 0 || notation === "psicubed" && m.eLayer > 1) {
              var tiny = m.tier !== 0 && m.inner.sign === 2, letters = tiny ? turned(function() {
                return psiText(m.rec().toCore());
              }) : psiText(m.toCore());
              if (letters !== null && !(nested && /ε/.test(letters))) return tiny ? inverse(letters) : letters;
            }
            if (hierarchy) {
              var small = m.tier !== 0 && m.inner.sign === 2, reading = (notation === "sgh" ? MetaNum._slowGrowing : MetaNum._hierarchy).write(small ? m.rec() : m, hierarchy);
              if (reading !== null) reading = reading.replace(/·/g, times);
              if (reading !== null) return small ? inverse(reading) : reading;
            }
            if (m.tier === 0) {
              if (m.eLayer === 0) return formatPlain(m.mag);
              if (m.eLayer === 1) return formatELevel(m.mag);
              return formatTowerTier0(m.eLayer, m.mag);
            }
            var c = m.inner;
            if (c.sign !== 2) return formatTier1(c);
            var whole = c.clone();
            whole.sign = 1;
            return inverse(turned(function() {
              return formatTier1(whole);
            }));
          }
          __name(formatPositive, "formatPositive");
          function readPsi(text, parseOpts) {
            var s = text.replace(/\s+/g, "").replace(/(\d),(?=\d{3}(?!\d))(?![^(]*\)\|)/g, "$1"), m, value;
            if (!/[J-NP]\(?[\d.A-Ze(]|\|/.test(s) || /[a-df-z]/.test(s)) return null;
            if (/^(?:1\/)?[^\dA-Za-z\s().,^/{}|ε-]/.test(s)) return null;
            var rest = /* @__PURE__ */ __name(function(inner) {
              value = readPsi(inner, parseOpts);
              return value === null ? parse(inner, parseOpts) : value;
            }, "rest");
            if (s[0] === "-") return rest(s.slice(1)).neg();
            if (inverseAround) {
              var head = inverseAround[0].replace(/\s+/g, ""), tail = inverseAround[1].replace(/\s+/g, "");
              if (s.length > head.length + tail.length && s.slice(0, head.length) === head && s.slice(s.length - tail.length) === tail) {
                var below = rest(s.slice(head.length, s.length - tail.length)).rec();
                if (!below.isNaN()) return below;
              }
            }
            var parts = Parse.splitReciprocal(s);
            if (parts.reciprocal) return rest(parts.body).rec();
            if (m = /^(?:\(([\d,]+)\)|(\d+))\|(.+)$/.exec(s)) {
              if (m[1] !== void 0 && !/^\d+(?:,\d+)*$/.test(m[1])) return MetaNum.NaN;
              var level = (m[1] || m[2]).split(",").map(Number).reverse(), y = rest(m[3]);
              while (level.length > 1 && !level[level.length - 1]) level.pop();
              if (y.isNaN() || level.length === 1 && !level[0]) return MetaNum.NaN;
              var real = y.tier === 0 && y.eLayer === 0 ? y.toNumber() : NaN;
              if (real >= 0 && level.length <= 2 && level[0] <= 1e15) return MetaNum.fromCore(Psi.value(level[1] || 0, level[0], real));
              return applyLevel(level, y);
            }
            if ((m = /^(\d+(?:\.\d+)?)?([E-HJ-NP])(\d+(?:\.\d+)?(?:e\d+)?)$/.exec(s)) && isFinite(Number(m[3]))) {
              var x = Number(m[3]), front = m[1] === void 0 ? 0 : Number(m[1]), fives = m[2] === "J" || m[2] === "M";
              if (m[1] !== void 0) {
                if (!Number.isInteger(x) || !(front >= (fives ? 2 : m[2] === "N" ? 0 : 1) && front < 10)) return MetaNum.NaN;
                x += fives ? Math.log(front / 2) / Math.log(5) : m[2] === "N" ? front / 10 : Math.log10(front);
              }
              value = Psi.letterValue(m[2], x);
              return value === null ? MetaNum.NaN : MetaNum.fromCore(value);
            }
            if (!(m = /^([E-HJ-NP])(.+)$/.exec(s))) return MetaNum.NaN;
            var below = rest(m[2]);
            if (below.isNaN() || below.lt(0)) return MetaNum.NaN;
            if (below.tier === 0 && below.eLayer === 0) value = Psi.letterValue(m[1], below.toNumber());
            else value = Psi.applyLetter(m[1], below.toCore());
            return value === null ? MetaNum.NaN : MetaNum.fromCore(value);
          }
          __name(readPsi, "readPsi");
          function orNaN(value, text) {
            if (!value.isZero() || /^[-+]?(?:0[\d,]*(?:\.0*)?|\.0+)(?:e[-+]?\d+)?$/i.test(text) && !/^[^e]*[1-9]/i.test(text)) return value;
            if (/^[[{]/.test(text)) {
              try {
                JSON.parse(text);
                return value;
              } catch (e) {
                return MetaNum.NaN;
              }
            }
            return MetaNum.NaN;
          }
          __name(orNaN, "orNaN");
          function readArray(text) {
            var parts = [], depth = 0, from = 1, body = text.trim();
            if (body[0] !== "{" || body[body.length - 1] !== "}") return MetaNum.NaN;
            for (var i = 1; i < body.length; i++) {
              var ch = body[i];
              if (ch === "," && depth === 0 || i === body.length - 1) {
                parts.push(body.slice(from, i).trim());
                from = i + 1;
              } else if (ch === "{") depth++;
              else if (ch === "}" && --depth < 0) return MetaNum.NaN;
            }
            if (depth !== 0) return MetaNum.NaN;
            var bad = false, values = parts.map(function(part) {
              if (part[0] === "{") return readArray(part);
              if (/^(?:[\d.]*[A-Za-zωε]|10\{)/.test(part) && !/^\d+(?:\.\d+)?e\d+$/.test(part)) return parse(part);
              if (!/^\d+(?:\.\d+)?(?:e\d+)?$/.test(part)) bad = true;
              return MetaNum.from(part);
            });
            if (bad || values.some(function(v) {
              return v.isNaN();
            })) return MetaNum.NaN;
            if (values.length === 1) return values[0];
            if (values.length === 4 && parts[0] === "10" && parts[1] === "10" && !/^\d+$/.test(parts[2]) && /^[1-9]\d*$/.test(parts[3])) return applyCount(values[2], Number(parts[3]));
            if (values.length === 2) return values[0].pow(values[1]);
            var rest = parts.slice(2), whole = rest.every(function(part) {
              return /^\d+$/.test(part);
            });
            if (values.length === 3 && rest[0][0] !== "{" && values[2].tier === 0 && values[2].eLayer === 0) return values[0].arrow(values[2].toNumber())(values[1]);
            if (whole && parts[0] === "10" && !/^\d+$/.test(parts[1]) && rest.every(function(part) {
              return Number(part) > 0;
            })) {
              return applyLevel(rest.map(function(part, i2) {
                return Number(part) - (i2 ? 1 : 0);
              }), values[1]);
            }
            return MetaNum.fromCore(MetaNum.Core.BEAF.apply(null, values.map(function(v) {
              return v.toCore();
            })));
          }
          __name(readArray, "readArray");
          function applyLevel(level, x) {
            var Core = MetaNum.Core;
            level = level.slice();
            while (level.length > 1 && !level[level.length - 1]) level.pop();
            if (x.isNaN()) return x;
            var short = x.tier !== 0 && x.inner.layer === 0 && x.inner.array.length === 2 ? x.inner.array : null;
            if (short && short[0].length === 1 && short[0][0] === 1 && short[1].length === 2 && short[1][0] % 1 && short[1][1] < 1e6) x = MetaNum.TEN.arrow(short[1][1] + 1)(short[1][0]);
            if (level.length === 1) return level[0] === 0 ? MetaNum.NaN : MetaNum.TEN.arrow(level[0])(x);
            var plain2 = x.tier === 0 && x.eLayer === 0 ? x.toNumber() : NaN;
            if (plain2 >= 1 && !Number.isInteger(plain2) && plain2 < 1e9 && level.every(function(c, i2) {
              return c <= (i2 === level.length - 1 ? 26 : 25);
            })) {
              var name = "", n = Math.floor(plain2), f = plain2 - n;
              for (var i = level.length - 1; i >= 0; i--) name += String.fromCharCode((i === level.length - 1 ? 64 : 97) + level[i]);
              var read = new Core((level[0] === 0 ? 2 * Math.pow(5, f) : Math.pow(10, f)).toFixed(14) + name + n);
              if (!read.isNaN()) return MetaNum.fromCore(read);
            }
            return MetaNum.fromCore(Core._hyperopFromOrdinal(Core.TEN, x.toCore(), level));
          }
          __name(applyLevel, "applyLevel");
          function applyCount(v, d) {
            var n = v.tier === 0 && v.eLayer === 0 ? v.toNumber() : NaN;
            return n >= 1 && n <= Number.MAX_SAFE_INTEGER && (Number.isInteger(n) || n >= 1e9) ? applyLevel([Math.round(n), d - 1], MetaNum.TEN) : applyLevel([0, d], v);
          }
          __name(applyCount, "applyCount");
          function applyFar(v, d, y) {
            if (!y.gt(0)) return MetaNum.NaN;
            if (y.lte(1)) return MetaNum.TEN.pow(y);
            return MetaNum.max(applyCount(v, d), y);
          }
          __name(applyFar, "applyFar");
          function readOrdinalLevel(text, rest, parseOpts) {
            var layer = 0, m;
            while ((m = /^ω\^(ω.*)$/.exec(text)) || (m = /^ω\^\((ω.*)\)$/.exec(text))) {
              layer++;
              text = m[1];
              if (text[0] === "(") text = text.slice(1, -1);
            }
            if ((m = /^ω(?:\^(\d+))?·(\d+\.\d+)$/.exec(text)) || layer > 0 && (m = /^ω(?:\^(\d+))?(?:·(\d+))?$/.exec(text)) || (m = /^ω\^(\d+)(?:·(\d+))?$/.exec(text)) && Number(m[1]) > 17) {
              return rest === "10" ? MetaNum.fromCore(MetaNum.Core._atLevel(Number(m[2] || 1) * Math.pow(10, Number(m[1] || 1)), layer)) : MetaNum.NaN;
            }
            var level = [];
            if (layer > 0) return MetaNum.NaN;
            var fits = text.split("+").every(function(term) {
              var t = /^(?:(\d+)|ω(?:\^(\d+))?(?:[·*](\d+))?)$/.exec(term);
              if (!t) return false;
              var slot = t[1] !== void 0 ? 0 : Number(t[2] || 1);
              if (slot > 17 || level[slot]) return false;
              level[slot] = t[1] !== void 0 ? Number(t[1]) : Number(t[3] || 1);
              return true;
            });
            for (var i = 0; i < level.length; i++) level[i] = level[i] || 0;
            return fits ? applyLevel(level, parse(rest, parseOpts)) : MetaNum.NaN;
          }
          __name(readOrdinalLevel, "readOrdinalLevel");
          function splitSum(s) {
            if (/[ωΩψφε_[]|^M[01]:/.test(s)) return null;
            for (var terms = [], from = 0, depth = 0, i = 0; i < s.length; i++) {
              if (/[({]/.test(s[i])) depth++;
              else if (/[)}]/.test(s[i])) depth--;
              else if (s[i] === "+" && depth === 0 && /[\dA-Za-z)}!%⁰¹²³⁴⁵⁶⁷⁸⁹]\s*$/.test(s.slice(from, i)) && !/(?:\d|^\s*-?[eE-Z]*)[eE-Z]$/.test(s.slice(from, i).replace(/\d[F-Z]$/, "")) && /^\s*(?:[\d(A-Z]|\.\d|e+[\d.]|googol)/.test(s.slice(i + 1))) {
                terms.push(s.slice(from, i));
                from = i + 1;
              }
            }
            return terms.length ? terms.concat(s.slice(from)) : null;
          }
          __name(splitSum, "splitSum");
          function splitProduct(s) {
            if (/[ωΩψφε]|^\s*[+-]?\s*\(\s*10\s*(?:\^+|\{\s*\d+\s*\})\s*\)\s*\^\s*\d+\s*[*·×]/.test(s)) return null;
            for (var depth = 0, i = 0; i < s.length; i++) {
              if (/[({\[]/.test(s[i])) depth++;
              else if (/[)}\]]/.test(s[i])) depth--;
              else if (depth === 0 && /[×x*·]/.test(s[i]) && /[\d)}!%⁰¹²³⁴⁵⁶⁷⁸⁹]\s*$/.test(s.slice(0, i)) && /^\s*[+-]?\s*[\d(]/.test(s.slice(i + 1))) return [s.slice(0, i), s.slice(i + 1)];
            }
            return null;
          }
          __name(splitProduct, "splitProduct");
          function readHuman(s, parseOpts) {
            var m, value, i, inner = /* @__PURE__ */ __name(function(text) {
              return parse(text, parseOpts);
            }, "inner");
            if (!s || s.length > 5e3) return null;
            if (s[0] === "+" || s[0] === "-") {
              if (/^[+-]\s*[+-]/.test(s)) return null;
              value = inner(s.slice(1).trim());
              return s[0] === "-" ? value.neg() : value;
            }
            if (/^(?:inf|infinity|∞)$/i.test(s)) return MetaNum.POSITIVE_INFINITY;
            if (/^googol$/i.test(s)) return MetaNum.TEN.pow(100);
            if (/^googolplex$/i.test(s)) return MetaNum.TEN.pow(MetaNum.TEN.pow(100));
            if (m = /^(.*[⁰¹²³⁴⁵⁶⁷⁸⁹])(\s*[A-Za-z]+)$/.exec(s)) {
              value = readSuffixed("1" + m[2]);
              return value === null ? null : inner(m[1]).mul(value);
            }
            if (/[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(s)) return inner(s.replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function(run) {
              return "^" + run.replace(/./g, function(c) {
                return c === "\u207B" ? "-" : "\u2070\xB9\xB2\xB3\u2074\u2075\u2076\u2077\u2078\u2079".indexOf(c);
              });
            }));
            var parts = Words.readWords(s);
            if (parts !== null) return parts.reduce(function(sum, part) {
              return sum.add(MetaNum.fromMantissaExponent(part[0], part[1]));
            }, MetaNum.ZERO);
            if (/^\d{1,3}(?:[_ '’\u00a0\u202f]\d{3})+(?!\d)/.test(s)) return inner(s.replace(/(\d)[_ '’\u00a0\u202f](?=\d{3}(?!\d))/g, "$1"));
            if (m = /^\(\s*10\s*(\^+|\{\s*\d+\s*\})\s*\)\s*\^\s*(\d+)\s*(.*)$/.exec(s)) {
              var level = m[1][0] === "^" ? m[1].length : Number(m[1].replace(/\D/g, "")), count = Number(m[2]);
              value = m[3] ? inner(m[3].replace(/^[*·×]\s*/, "")) : MetaNum.ONE;
              if (!(level >= 1 && count <= 9e15) || value.isNaN()) return MetaNum.NaN;
              if (value.gte(1) && value.lte(10)) return MetaNum.TEN.arrow(level + 1)(count + Math.log10(value.toNumber()));
              for (i = 0; i < count; i++) {
                var next = MetaNum.TEN.arrow(level)(value);
                if (next.eq(value)) break;
                value = next;
                if (i > 2e3) return MetaNum.TEN.arrow(level + 1)(MetaNum.from(count - i - 1).add(heightAt(value, level + 1)));
              }
              return value;
            }
            if (s[0] === "(") {
              for (var depth = 0, at = 0; at < s.length; at++) if (s[at] === "(") depth++;
              else if (s[at] === ")" && --depth === 0) break;
              if (at === s.length - 1) return inner(s.slice(1, -1).trim());
              if (m = /^\s*\^\s*([^\s^].*)$/.exec(s.slice(at + 1))) return inner(s.slice(0, at + 1)).pow(inner(m[1]));
            }
            if (m = /^(.*\^\s*)(\d+(?:\.\d+)?)\s*%$/.exec(s)) return inner(m[1] + String(Number(m[2]) / 100));
            if (m = /^(.*\d)\s*%$/.exec(s)) return inner(m[1]).div(100);
            if (m = /^(\d+(?:\.\d+)?)\s*!$/.exec(s)) return MetaNum.from(m[1]).fact();
            if (m = /^(\d+)\s*(?:->|→)\s*(\d+)(?:\s*(?:->|→)\s*(\d+))?$/.exec(s)) return MetaNum.from(m[1]).arrow(Number(m[3] || 1))(MetaNum.from(m[2]));
            if (/\^\^\d{1,3}(?: \d{3})+$/.test(s)) return inner(s.replace(/ (?=\d{3})/g, ""));
            if (m = /^(\d+(?:\.\d+)?)\s*\^\s*(?:\{\s*(\d+)\s*\}|\^(\d+)\s)\s*([^\sa-z].*)$/.exec(s)) return MetaNum.from(m[1]).arrow(Number(m[2] || m[3]))(inner(m[4]));
            if ((m = /^(\d+(?:\.\d+)?)\s*(\^+)\s*([^\s^].*)$/.exec(s)) && !/^\d+(?:\.\d+)?$/.test(m[3])) {
              value = inner(m[3]);
              return value.isNaN() ? null : m[2].length === 1 ? MetaNum.from(m[1]).pow(value) : MetaNum.from(m[1]).arrow(m[2].length)(value);
            }
            if (m = /^(.*(?:[A-Za-zε^(]|\}))\s*(\d[\d,]*(?:\.\d+)?\s*[A-Za-z]+)$/.exec(s)) {
              value = readSuffixed(m[2].replace(/,/g, ""));
              if (value !== null && value.lt(9e15)) return inner(m[1] + String(value.toNumber()));
              var letter = /^([A-Z][a-z]*)$/.exec(m[1]);
              if (value !== null && letter) return letter[1] === "E" ? MetaNum.TEN.pow(value) : letter[1].length === 1 ? ARROW_LETTERS.indexOf(letter[1]) < 0 ? null : MetaNum.TEN.arrow(ARROW_LETTERS.indexOf(letter[1]) + 1)(value) : applyLevel(coefficients(letter[1]), value);
            }
            return null;
          }
          __name(readHuman, "readHuman");
          function heightAt(value, level) {
            var top = finiteTop(value.toCore());
            return top && top.level === level ? top.height : 1;
          }
          __name(heightAt, "heightAt");
          function readNested(text, parseOpts) {
            var m, depth = 0, i, Core = MetaNum.Core;
            if (!/(?:[a-z]|ε)\d[\d,]*\(.+\)|[^\dA-Za-z\s().,^/{}+|-]\(/.test(text)) return null;
            var parts = MetaNum.Parse.splitReciprocal(text), under = /^[eE]-/.test(parts.body), body = parts.body.replace(/^[eE]-/, "").replace(/^([^\dA-Za-z\s().,^/{}+|-])(?=\()/, function(all, symbol) {
              var symbols = letterEngine() && letterEngine().symbolName, n = 1;
              while (symbols && symbols(n) && symbols(n) !== symbol) n++;
              return symbols && symbols(n) ? "\u03B5" + (n + 1) : all;
            });
            m = /^(?:(?:ε|eps)(\d[\d,]*)|([A-Z][a-z]+)(\d[\d,]*))\((.+)\)$/.exec(body);
            if (!m) return null;
            for (i = 0; i < m[4].length; i++) if (m[4][i] === "(") depth++;
            else if (m[4][i] === ")" && --depth < 0) return null;
            var count = Number((m[1] || m[3]).replace(/,/g, "")), y = parse(m[4], parseOpts), value;
            if (depth !== 0 || y.isNaN() || !(count >= 1 && count <= 9e15) || !y.gte(1)) return MetaNum.NaN;
            if (m[1]) {
              value = y.toCore().clone();
              if (count > 1 && y.gte(MetaNum.TEN.arrow(10)(10))) {
                value.layer += count - 1;
                value.normalize();
              }
              value = MetaNum.fromCore(value);
            } else {
              var level = coefficients(m[2]).slice();
              if (level[0] < 1) return MetaNum.NaN;
              level[0]--;
              value = y;
              if (y.tier === 0 && y.eLayer === 0 && level.join() === "0,1") value = MetaNum.fromCore(new Core("Aa^" + count + " " + y.mag));
              else {
                var rows = y.toCore(), top = rows.array[rows.array.length - 1];
                if (rows.layer === 0 && rows.array.length === 1 && y.gte(1e15)) {
                  rows = rows.clone();
                  rows.array.push([count].concat(level));
                  rows.normalize();
                  value = MetaNum.fromCore(rows);
                } else if (rows.layer === 0 && rows.array.length > 1 && top.length === 3 && top.slice(1).join() === level.join()) {
                  rows = rows.clone();
                  rows.array[rows.array.length - 1] = [top[0] + count].concat(level);
                  rows.normalize();
                  value = MetaNum.fromCore(rows);
                } else for (i = 0; i < count; i++) {
                  var next = applyLevel(level, value);
                  if (next.eq(value) || next.isNaN()) {
                    value = next;
                    break;
                  }
                  value = next;
                  if (i === 60) {
                    rows = value.toCore().clone();
                    top = rows.array[rows.array.length - 1];
                    if (rows.layer === 0 && top.slice(1).join() === level.join()) {
                      top[0] += count - 61;
                      rows.normalize();
                      value = MetaNum.fromCore(rows);
                      break;
                    }
                    level[0]++;
                    value = applyLevel(level, MetaNum.from(count));
                    break;
                  }
                }
              }
            }
            if (parts.reciprocal !== under) value = value.rec();
            return parts.negative ? value.neg() : value;
          }
          __name(readNested, "readNested");
          function parse(str, parseOpts) {
            if (typeof str !== "string") return MetaNum.from(str);
            str = str.replace(/^\s*\+\s*(?![\s+−–-])/, "").replace(/([eE^]\s*)[−–](?=\s*\d)/g, "$1-");
            var bracketed = checking ? null : readNested(str.trim().replace(/^[−–]/, "-"), parseOpts);
            if (bracketed !== null) return bracketed;
            if (parseOpts && parseOpts.mode === "psicubed" || notation === "psicubed" && !(parseOpts && parseOpts.mode)) {
              var psi = readPsi(str.trim().replace(/^[−–]/, "-"), parseOpts);
              if (psi !== null) return psi;
              if (parseOpts && parseOpts.mode) parseOpts = void 0;
            }
            var text = str.trim().replace(/^[−–]/, "-"), auto = !checking && !(parseOpts && parseOpts.mode && parseOpts.mode !== "auto");
            if (auto && text.indexOf("\u2191") >= 0 && !/[HfgωψΩ]/.test(text)) text = text.replace(/↑/g, "^");
            if (/[ωΩψφ{]|w[*×^+}]/.test(text)) {
              if (times !== "\xB7" && times !== "\xD7") text = times.trim() === "x" ? text.replace(/g_|psi|ψ/.test(text) ? /([\dωwΩW)}]) ?x ?(?=[\dωwΩWψφ(])/g : /([\dωw)}]) ?x ?(?=[\dωw(])/g, "$1\xB7") : text.split(times).join("\xB7");
              text = text.replace(/ ?× ?/g, "\xB7");
            }
            if (auto && /0x/i.test(text) && readSuffixed(text) === null) {
              text = text.replace(/(^|[^\w.])0[xX]([\da-fA-F]+)(?![\w.])|(^|[^\w.])0[xX]([\da-fA-F]+)(?=x\d)/g, function(all, before, digits, front, more, at) {
                if (/^[,_ '’\u00a0\u202f](?:\d{3}(?!\d)|0x)/i.test(text.slice(at + all.length)) && !/[[{(]/.test(text)) return all;
                return (before || front || "") + (digits || more).replace(/^.+$/, function(hex) {
                  return hex.length > 13 ? BigInt("0x" + hex).toString() : parseInt(hex, 16);
                });
              });
              if (/(?:^|[^\w.])0x[\da-f]/i.test(text)) return MetaNum.NaN;
            }
            if (auto && /^[-+]?\d[\d.,]*$/.test(text) && /,/.test(text) && !/^[-+]?\d{1,3}(?:,\d{3})*(?:\.\d+)?$/.test(text) && !/^[-+]?\d+(?:\.\d+)?$/.test(text.replace(/,(?=\d{3}(?!\d))/g, ""))) return MetaNum.NaN;
            var sum = auto && text.indexOf("+") > 0 && readSuffixed(text) === null ? splitSum(text) : null;
            if (sum !== null) return sum.reduce(function(total, term) {
              return total.add(parse(term, parseOpts));
            }, MetaNum.ZERO);
            var product = auto && /[×x*·]/.test(text) && readSuffixed(text) === null ? splitProduct(text) : null;
            if (product !== null) return parse(product[0], parseOpts).mul(parse(product[1], parseOpts));
            var value = parseText(text, parseOpts);
            if (!auto || !value.isNaN() || text === "NaN" || !text) return value;
            var human = readHuman(text, parseOpts);
            return human === null ? value : human;
          }
          __name(parse, "parse");
          function parseText(str, parseOpts) {
            var s = fromAscii(str);
            var mode = parseOpts && parseOpts.mode || "auto";
            if (s === "NaN") return MetaNum.NaN;
            if (s === "Infinity") return MetaNum.POSITIVE_INFINITY;
            if (s === "-Infinity") return MetaNum.NEGATIVE_INFINITY;
            if (s === "0") return MetaNum.ZERO;
            if (MetaNum._hierarchy && /^-?(?:[Hf]_\{|\([\d.,eE…]*\).*\]$)/.test(s) && !(Parse && Parse.splitReciprocal(s).reciprocal)) {
              var named = MetaNum._hierarchy.read(s.replace(/^-/, ""), function(inner) {
                return parse(inner, parseOpts);
              });
              return named === null ? MetaNum.NaN : s[0] === "-" ? named.neg() : named;
            }
            if (MetaNum._slowGrowing && /^-?g_\{/.test(s) && !(Parse && Parse.splitReciprocal(s).reciprocal)) {
              var slow = MetaNum._slowGrowing.read(s.replace(/^-/, ""));
              return slow === null ? MetaNum.NaN : s[0] === "-" ? slow.neg() : slow;
            }
            if (mode === "canonical" || s.indexOf("M0:") === 0 || s.indexOf("M1:") === 0) {
              return Codec.fromCanonicalString(s);
            }
            if (!/^-?(?:1\s*\/\s*\(?)?\{|\[/.test(s) && !/\{\d+(?:\.\d+)?,\s?[\d{]/.test(s.replace(/10\{+\d{1,3}(?:,\d{3})+\}+/g, ""))) s = s.replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
            s = s.replace(/^(-?(?:1\/)?10\{)([\d.]*)[eE](\d+(?:\.\d+)?)\}/, function(all, front, m, e) {
              var level = (m ? Number(m) : 1) * Math.pow(10, Number(e));
              return level < 1e21 ? front + level.toFixed(0) + "}" : all;
            });
            if (mode === "auto" || mode === "suffix") {
              var suffixed = readSuffixed(s);
              if (suffixed) return suffixed;
              var count = mode === "auto" && /^(-?)([eE]+|F)(\d.*)$/.exec(s), inside = count ? readSuffixed(count[3]) : null;
              if (inside) {
                if (count[2] === "F") inside = MetaNum.TEN.tetrate(inside);
                else for (var es = count[2].length; es > 0; es--) inside = MetaNum.TEN.pow(inside);
                return count[1] ? inside.neg() : inside;
              }
            }
            if (inverseAround) {
              var minus = s[0] === "-" ? 1 : 0, shown = s.slice(minus), head = inverseAround[0].trim(), tail = inverseAround[1].trim();
              if (shown.length > head.length + tail.length && shown.slice(0, head.length) === head && shown.slice(shown.length - tail.length) === tail) {
                var below = parse(shown.slice(head.length, shown.length - tail.length), parseOpts).rec();
                if (!below.isNaN()) return minus ? below.neg() : below;
              }
            }
            if (Parse) {
              var recP = Parse.splitReciprocal(s);
              var inExponent = !/^-?[Hfg]_/.test(s) && /\^\s*-\s*1$/.test(s) && /[\d)}]\s*\^/.test(recP.body.replace(/\([^()]*\)|\{[^{}]*\}/g, "0"));
              if (!inExponent && recP.body && (recP.reciprocal || /^[-+]?\s*1\s*\//.test(s))) {
                var recInner = parse(recP.body, parseOpts);
                if (recP.reciprocal) recInner = recInner.rec();
                return recP.negative ? recInner.neg() : recInner;
              }
            } else {
              var recM = /^(-?)1 \/ \(?(.*?)\)?$/.exec(s);
              if (recM && recM[2]) {
                var recOld = parse(recM[2], parseOpts).rec();
                return recM[1] ? recOld.neg() : recOld;
              }
            }
            var minusPower = /^(-?)[eE]-([^\d-].*\d\.\d+)$/.exec(s);
            if (minusPower && mode === "auto") {
              var power = MetaNum.TEN.pow(parse(minusPower[2], parseOpts)).rec();
              return minusPower[1] ? power.neg() : power;
            }
            if (mode === "suffix") return orNaN(new MetaNum(s), s);
            if (notation === "hypere" || mode === "hypere") s = s.replace(/^(-?)E[eE](\d{1,2}(?:\.\d+)?)(?=#|$)/, function(all, sign, e) {
              return sign + "E" + Math.round(Math.pow(10, Number(e)));
            });
            if (mode === "hypere" || mode === "auto" && /^-?E+[\d.]+(?:[eE]\d+)?#/.test(s)) {
              s = s.replace(/(\d+(?:\.\d+)?)[eE](\d{1,2})(?=#|$)/g, function(count2) {
                return String(Number(count2));
              }).replace(/#[eE](\d{1,2}(?:\.\d+)?)$/, function(all, e) {
                return "#" + Math.round(Math.pow(10, Number(e)));
              });
              return MetaNum.fromHyperE(s);
            }
            if (mode === "beaf" && /^-?\{/.test(s) || mode === "auto" && (/^-?\{[\d.,\s{}]+\}(?:⁻¹)?$/.test(s) || /^-?\{10,[^":]*\}(?:⁻¹)?$/.test(s))) {
              var bNeg = s[0] === "-";
              var bBody = bNeg ? s.slice(1) : s;
              var bRec = bBody.slice(-2) === "\u207B\xB9";
              if (bRec) bBody = bBody.slice(0, -2);
              var bOut = readArray(bBody);
              if (bRec) bOut = bOut.rec();
              return bNeg ? bOut.neg() : bOut;
            }
            var deep = /^(-?)10(\{{1,4})(?!\d+\}|\{)(.+)10$/.exec(s), depth = 0;
            if (deep && deep[2].length === 1 && /^(?:[ωw]|[\d.]*\})/.test(deep[3])) deep = null;
            if (deep && deep[3].slice(-deep[2].length) === "}".repeat(deep[2].length)) {
              var content = deep[3].slice(0, -deep[2].length), balanced = true;
              for (var ci = 0; ci < content.length; ci++) if (content[ci] === "{") depth++;
              else if (content[ci] === "}" && --depth < 0) balanced = false;
              if (balanced && depth === 0) {
                var inside = applyCount(parse(content, parseOpts), deep[2].length);
                return deep[1] ? inside.neg() : inside;
              }
            }
            var up = /^(-?)10(\{+)([^{}]+)(\}+)(.+)$/.exec(s);
            if (up && up[2].length === up[4].length && (up[2].length > 1 || /[ωw]/.test(up[3]) || !/^[\d.]+$/.test(up[5]))) {
              var upCount = /^[eE]\d/.test(up[3]) ? Math.pow(10, Number(up[3].slice(1))) : /^\d/.test(up[3]) ? Number(up[3]) : NaN;
              var opValue = up[2].length > 1 ? upCount > Number.MAX_SAFE_INTEGER ? applyFar(MetaNum.from(up[3]), up[2].length, parse(up[5], parseOpts)) : isFinite(upCount) && upCount >= 0 && (upCount >= 1e9 || upCount % 1 === 0) ? applyLevel([Math.round(upCount), up[2].length - 1], parse(up[5], parseOpts)) : MetaNum.NaN : readOrdinalLevel(up[3].replace(/w/g, "\u03C9").replace(/\s/g, ""), up[5], parseOpts);
              return up[1] ? opValue.neg() : opValue;
            }
            var real = /^(-?[!@#$%&~<>?ε]?(?:[A-Z][a-z]*)*?)([A-Z][a-z]*)(\d+)(\.\d+)$/.exec(s);
            if (real && (real[2].length > 1 || /[^-A-Z]/.test(real[1]))) {
              s = real[1] + (/[a-z]a$|^[A-Z]a$/.test(real[2]) ? 2 * Math.pow(5, Number(real[4])) : Math.pow(10, Number(real[4]))).toFixed(14) + real[2] + real[3];
            }
            if (mode === "arrow" || mode === "beaf" || mode === "auto" && /^\d+(?:\.\d+)?\{\d+\}\d+(?:\.\d+)?$/.test(s)) {
              var am = /^(\d+(?:\.\d+)?)\{(\d+)\}(\d+(?:\.\d+)?)$/.exec(s);
              if (am) return MetaNum.from(Number(am[1])).arrow(Number(am[2]))(Number(am[3]));
            }
            if (mode === "psi" || mode === "auto" && /[EFGHIJKLMNOPQRSTUVWXYZe]\{\d+\}/.test(s)) {
              var neg = s[0] === "-";
              var body = neg ? s.slice(1) : s;
              var rleRe = /([EFGHIJKLMNOPQRSTUVWXYZe])(?:\{(\d+)\})?/g;
              var lastIdx = 0, lastLevel = 0, rises = false;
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
                if (lastLevel && lvl > lastLevel) rises = true;
                lastLevel = lvl;
                while (slots.length <= lvl) slots.push(0);
                slots[lvl] += cnt;
              }
              if (rises && Parse) {
                var written = Parse.readLetters(body.replace(/\{(\d+)\}/g, "^$1 "));
                if (written !== null) return neg ? MetaNum.fromCore(written).neg() : MetaNum.fromCore(written);
              }
              var tail = Number(body.slice(lastIdx));
              if (matchedAny && isFinite(tail) && body.slice(lastIdx).length > 0) {
                slots[0] = tail;
                var res = MetaNum.fromArray([slots], neg ? -1 : 1, 0);
                return res;
              }
            }
            if (mode === "psi" || mode === "auto") {
              var lm = /^(-?)(\d+(?:\.\d+)?)?([EFGHIJKLMNOPQRSTUVWXYZ])(\d+(?:\.\d+)?)$/.exec(s.replace(/(\d),(?=\d)/g, "$1"));
              if (lm && (lm[2] !== void 0 || lm[4].indexOf(".") !== -1) && lm[3] !== "E" && (lm[2] === void 0 || Number(lm[2]) >= 1 && Number(lm[2]) < 10)) {
                var lvlL = ARROW_LETTERS.indexOf(lm[3]) + 1;
                var argL = Number(lm[4]) + (lm[2] !== void 0 ? Math.log10(Number(lm[2])) : 0);
                var outL = lvlL === 2 ? MetaNum.TEN.tetrate(argL) : MetaNum.TEN.arrow(lvlL)(argL);
                return lm[1] === "-" ? outL.neg() : outL;
              }
            }
            if (Parse && (mode === "psi" || mode === "auto")) {
              var lettersValue = Parse.readLetters(s);
              if (lettersValue) return MetaNum.fromCore(lettersValue);
            }
            return orNaN(new MetaNum(s), s);
          }
          __name(parseText, "parseText");
          readSuffixes();
          var transform = cfg.transform, plain = exponentLetter === "e" ? format2 : function(x) {
            return exponentStyle(format2(x), "E");
          };
          var write = cfg.ascii !== true ? plain : function(x) {
            return toAscii(plain(x));
          };
          if (transform !== void 0 && typeof transform !== "function") throw new Error('transform must be a function of the text and the number, like (text, x) => x.gte("F10") ? "huge" : text');
          return {
            _levels: braceLevel,
            // for x.format()
            format: !transform ? write : function(x) {
              var value = MetaNum.from(x), text = write(value), changed = transform(text, value);
              return changed === void 0 || changed === null ? text : String(changed);
            },
            parse,
            config: cfg
          };
        }
        __name(createFormatter, "createFormatter");
        MetaNum.createFormatter = createFormatter;
        var formatterCache = typeof WeakMap === "function" ? /* @__PURE__ */ new WeakMap() : null;
        var defaultFormatter = null;
        var precisionConfigs = {};
        function formatterFor(config) {
          if (config === void 0 || config === null) {
            return defaultFormatter || (defaultFormatter = createFormatter());
          }
          if (typeof config === "number") config = precisionConfigs[config] || (precisionConfigs[config] = { precision: config });
          if (typeof config.format === "function" && typeof config.parse === "function") return config;
          var f = formatterCache && formatterCache.get(config);
          if (!f) {
            f = createFormatter(config);
            if (formatterCache) formatterCache.set(config, f);
          }
          return f;
        }
        __name(formatterFor, "formatterFor");
        MetaNum.format = function(x, config) {
          return formatterFor(config).format(x);
        };
        MetaNum.parseNotation = function(text, parseOpts, config) {
          return formatterFor(config).parse(text, parseOpts);
        };
        var readingLevel = false;
        Parse.levelText = function(text) {
          if (readingLevel) return MetaNum.NaN;
          readingLevel = true;
          try {
            return MetaNum.parseNotation(text);
          } finally {
            readingLevel = false;
          }
        };
        var legacyFormat = MetaNum.prototype.format, engineOptions = letterEngine() && letterEngine().FORMAT_OPTIONS;
        if (engineOptions && engineOptions.exponentLetter === void 0) {
          engineOptions.exponentLetter = "e";
          engineOptions.gradualPlain = engineOptions.gradualEpsilon = engineOptions.gradualLetters = true;
          var levelWriters = {};
          engineOptions.layerStyle = function(value, digits, letterDigits) {
            var way = engineOptions.rounding === "floor" || engineOptions.rounding === "ceil" ? engineOptions.rounding : "round";
            var commas = engineOptions.useCommas !== false, gradual = engineOptions.gradualDecimals !== false;
            var key = way + "|" + engineOptions.significantDigits + "|" + commas + "|" + gradual;
            var writer = levelWriters[key] || (levelWriters[key] = createFormatter({ rounding: way, significantDigits: engineOptions.significantDigits, useCommas: commas, gradualDecimals: gradual }));
            return writer._levels(value, digits, letterDigits);
          };
          engineOptions.epsilonDecimalPlaces = 3;
        }
        MetaNum.prototype.format = function(arg, small) {
          if (arg !== null && typeof arg === "object") return formatterFor(arg).format(this);
          return overLevel(exponentStyle(legacyFormat.call(this, arg, small), engineOptions ? engineOptions.exponentLetter : "e"));
        };
        var api = {
          createFormatter,
          format: MetaNum.format,
          parseNotation: MetaNum.parseNotation,
          DEFAULT_SUFFIXES
        };
        if (typeof module !== "undefined" && module.exports) {
          module.exports = api;
        } else {
          globalScope.MetaNumFormat = api;
        }
      })(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
    }
  });

  // metanum-ordinals.js
  var require_metanum_ordinals = __commonJS({
    "metanum-ordinals.js"(exports, module) {
      (function(globalScope) {
        "use strict";
        var MetaNum = typeof module !== "undefined" && module.exports ? require_metanum_plus() : globalScope.MetaNum;
        var Letter = null;
        if (typeof module !== "undefined" && module.exports) {
          try {
            Letter = require_format_metanum();
          } catch (e) {
            Letter = null;
          }
        }
        function letterEngine() {
          return Letter || (typeof leadingLevel === "function" ? { leadingLevel, ordinalPosition } : null);
        }
        __name(letterEngine, "letterEngine");
        var SUP_DIGITS = "\u2070\xB9\xB2\xB3\u2074\u2075\u2076\u2077\u2078\u2079";
        function toSuperscript(n) {
          var s = String(n);
          var out = "";
          for (var i = 0; i < s.length; i++) {
            var d = s.charCodeAt(i) - 48;
            out += d >= 0 && d <= 9 ? SUP_DIGITS[d] : s[i];
          }
          return out;
        }
        __name(toSuperscript, "toSuperscript");
        function syms(style) {
          if (style === "latex") {
            return {
              omega: "\\omega",
              eps0: "\\varepsilon_0",
              mul: "\\cdot ",
              pow: /* @__PURE__ */ __name(function(base, exp) {
                return base + "^{" + exp + "}";
              }, "pow"),
              sub: /* @__PURE__ */ __name(function(fn, idx) {
                return fn + "_{" + idx + "}";
              }, "sub")
            };
          }
          if (style === "ascii") {
            return {
              omega: "w",
              eps0: "e_0",
              mul: "*",
              pow: /* @__PURE__ */ __name(function(base, exp) {
                return base + "^" + (String(exp).length > 1 ? "(" + exp + ")" : exp);
              }, "pow"),
              sub: /* @__PURE__ */ __name(function(fn, idx) {
                return fn + "_{" + idx + "}";
              }, "sub")
            };
          }
          return {
            omega: "\u03C9",
            eps0: "\u03B5\u2080",
            mul: "\xB7",
            pow: /* @__PURE__ */ __name(function(base, exp) {
              if (/^\d+$/.test(String(exp))) return base + toSuperscript(exp);
              return base + "^" + (String(exp).length > 1 ? "(" + exp + ")" : exp);
            }, "pow"),
            sub: /* @__PURE__ */ __name(function(fn, idx) {
              return fn + "_{" + idx + "}";
            }, "sub")
          };
        }
        __name(syms, "syms");
        function formatOrdinalRow(row, S) {
          var deg = row.length - 1;
          var terms = [];
          for (var p = deg; p >= 1; p--) {
            var c = row[p] || 0;
            if (c <= 0) continue;
            if (p === 1) {
              terms.push(String(c));
            } else if (p === 2) {
              terms.push(c === 1 ? S.omega : S.omega + S.mul + c);
            } else {
              var wp = S.pow(S.omega, p - 1);
              terms.push(c === 1 ? wp : wp + S.mul + c);
            }
          }
          return terms.length > 0 ? terms.join("+") : "1";
        }
        __name(formatOrdinalRow, "formatOrdinalRow");
        function wrapTower(innerOrd, layer, S) {
          if (layer <= 0) return innerOrd;
          if (layer >= 10) {
            return S.eps0;
          }
          var cur = innerOrd;
          for (var i = 0; i < layer; i++) {
            cur = S.pow(S.omega, cur);
          }
          return cur;
        }
        __name(wrapTower, "wrapTower");
        function formatHierarchy(x, options) {
          var opts = options || {};
          var hierarchy = opts.hierarchy || "fgh";
          var style = opts.style || "unicode";
          var base = opts.base !== void 0 ? opts.base : 10;
          var S = syms(style);
          var m = MetaNum.fromValue_noAlloc(x);
          if (m.isNaN()) return "NaN";
          if (m.isInfinite()) return m.isNegative() ? "-Infinity" : "Infinity";
          if (!m.isZero() && m.abs().lt(1)) {
            return (m.isNegative() ? "-" : "") + "1/" + formatHierarchy(m.abs().rec(), options);
          }
          var fnSym = hierarchy === "hh" ? "H" : hierarchy === "sgh" ? "g" : "f";
          var core = m.toCore();
          var ordExpr;
          var argExpr = String(base);
          if (core.layer > 0) {
            if (core.layer >= 10) {
              ordExpr = S.eps0;
              argExpr = String(Math.floor(core.layer));
            } else {
              var place = letterEngine() ? letterEngine().ordinalPosition(core.abs()) : null, index = place ? Math.max(1, place.index) : 10;
              var power = Math.floor(index + 1e-9), times = Math.floor(Math.pow(10, Math.max(0, index - power)) + 1e-9);
              ordExpr = wrapTower(S.pow(S.omega, hereditaryOrdinal(power, 10, style)) + (times > 1 ? S.mul + times : ""), core.layer - 1, S);
              if (hierarchy === "hh" && ordExpr !== S.eps0) ordExpr = S.pow(S.omega, ordExpr);
            }
          } else if (core.array.length > 1) {
            var top = core.array[core.array.length - 1], lead = letterEngine() ? letterEngine().leadingLevel(core.abs()) : null;
            if (lead !== null) {
              var rest = core.array.length === 2 && core.array[0].length === 1 ? core.array[0][0] : Infinity;
              if (lead.x === 10 && top[0] === 1 && rest > 10 && top.slice(1).join() === lead.level.join()) {
                lead = rest < 1e15 ? { level: lead.level, x: rest } : { level: [lead.level[0] + 1].concat(lead.level.slice(1)), x: 2.0001 };
              }
              argExpr = String(lead.x < 3 && lead.x % 1 ? Number(lead.x.toFixed(4)) : Math.min(Math.round(lead.x), 9007199254740991));
              top = [1].concat(lead.level);
            } else if (top[0] > 1) {
              argExpr = String(Math.min(top[0], 9007199254740989) + 2);
              top = top.slice();
              top[1] += 1;
            }
            ordExpr = formatOrdinalRow(top, S);
            if (hierarchy === "hh") ordExpr = S.pow(S.omega, ordExpr);
          } else {
            var r0 = core.array[0];
            var highest = r0.length - 1;
            while (highest > 0 && !r0[highest]) highest--;
            if (highest === 0) {
              if (hierarchy === "fgh" && m.isZero()) return "0";
              ordExpr = "0";
              argExpr = String(Math.round(r0[0]) - (hierarchy === "fgh" ? 1 : 0));
            } else if (highest === 1 && r0[1] === 1) {
              ordExpr = hierarchy === "hh" ? S.pow(S.omega, 2) : "2";
              argExpr = String(Math.round(r0[0]));
            } else if (highest === 1 && r0[1] >= 2) {
              var ms = 0, cur = r0[0];
              if (cur > 1) {
                while (cur >= 10) {
                  cur = Math.log10(cur);
                  ms++;
                }
                ms += Math.log10(cur);
              }
              ordExpr = hierarchy === "hh" ? S.pow(S.omega, 3) : "3";
              argExpr = String(Math.round(r0[1] + ms));
            } else {
              var k = highest + 2;
              ordExpr = hierarchy === "hh" ? S.pow(S.omega, k) : String(k);
              argExpr = String(Math.round((r0[highest] || 0) + 2));
            }
          }
          var prefix = m.isNegative() ? "-" : "";
          return prefix + S.sub(fnSym, ordExpr) + "(" + argExpr + ")";
        }
        __name(formatHierarchy, "formatHierarchy");
        function maximize(ord, over, base) {
          var b = Math.max(2, Math.floor(base || 10));
          var o = Math.max(0, Math.floor(ord || 0));
          var ov = Math.max(0, Math.floor(over || 0));
          if (ov === 0 || !isFinite(o) || !isFinite(ov)) return { ord: o, over: ov, carried: false };
          var carried = false;
          if (o % b === b - 1 && ov >= 1) {
            o += 1;
            ov -= 1;
            carried = true;
          }
          if (ov >= b) {
            var full = Math.floor(ov / b);
            o += full * b;
            ov = ov % b;
            carried = true;
          }
          return { ord: o, over: ov, carried };
        }
        __name(maximize, "maximize");
        function hereditaryOrdinal(n, base, style) {
          var num = n && typeof n.toNumber === "function" ? n.toNumber() : Number(n);
          if (!isFinite(num)) return isNaN(num) ? "NaN" : num < 0 ? "-Infinity" : "Infinity";
          var b = Math.max(2, Math.floor(base || 10));
          var S = syms(style || "unicode");
          var val = Math.max(0, Math.floor(num));
          if (val === 0) return "0";
          var terms = [];
          var exp = 0;
          var tmp = val;
          while (tmp > 0) {
            var digit = tmp % b;
            if (digit > 0) {
              if (exp === 0) {
                terms.push(String(digit));
              } else if (exp === 1) {
                terms.push(digit === 1 ? S.omega : S.omega + S.mul + digit);
              } else {
                var expStr = exp >= b ? hereditaryOrdinal(exp, b, style) : String(exp);
                var wPow = S.pow(S.omega, expStr);
                terms.push(digit === 1 ? wPow : wPow + S.mul + digit);
              }
            }
            tmp = Math.floor(tmp / b);
            exp++;
          }
          terms.reverse();
          return terms.join("+");
        }
        __name(hereditaryOrdinal, "hereditaryOrdinal");
        function normalizeOrdinalInput(raw) {
          var s = String(raw || "").trim();
          s = s.replace(/\\varepsilon_?\{?0\}?|ε₀|ε_0|e_0/g, "e0");
          s = s.replace(/\\omega|ω/g, "w");
          s = s.replace(/\\cdot\s*|·/g, "*");
          s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function(m) {
            var digits = "";
            for (var i = 0; i < m.length; i++) {
              var idx = SUP_DIGITS.indexOf(m[i]);
              digits += idx >= 0 ? String(idx) : m[i];
            }
            return "^" + digits;
          });
          for (var braces = /\^\{([^{}]+)\}/g; s.search(braces) >= 0; ) s = s.replace(braces, "^($1)");
          s = s.replace(/\s+/g, "");
          return s;
        }
        __name(normalizeOrdinalInput, "normalizeOrdinalInput");
        function towerExponent(ord) {
          if (!/^w\^\(?w/.test(ord)) return null;
          for (var depth = 0, i = 2; i < ord.length; i++) {
            if (ord[i] === "(") depth++;
            else if (ord[i] === ")") {
              if (--depth === 0 && ord[2] === "(" && i < ord.length - 1) return null;
            } else if (depth === 0 && /[+*]/.test(ord[i])) return null;
          }
          return ord[2] === "(" ? ord.slice(3, -1) : ord.slice(2);
        }
        __name(towerExponent, "towerExponent");
        function termsOf(ord) {
          for (var terms = [], depth = 0, from = 0, i = 0; i <= ord.length; i++) {
            if (i === ord.length || ord[i] === "+" && depth === 0) {
              terms.push(ord.slice(from, i));
              from = i + 1;
            } else if (ord[i] === "(") depth++;
            else if (ord[i] === ")") depth--;
          }
          return terms;
        }
        __name(termsOf, "termsOf");
        function levelOf(ord) {
          for (var level = [], terms = termsOf(ord), i = 0; i < terms.length; i++) {
            var t = /^(?:(\d+)|w(?:\^\(?(\d+)\)?)?(?:\*(\d+))?)$/.exec(terms[i]), slot = t ? t[1] !== void 0 ? 0 : Number(t[2] || 1) : Infinity;
            if (slot + 1 >= MetaNum.Core.maxCols) return null;
            while (level.length <= slot) level.push(0);
            level[slot] += Number(t[1] !== void 0 ? t[1] : t[3] || 1);
          }
          while (level.length && !level[level.length - 1]) level.pop();
          return level.length > 1 ? level : null;
        }
        __name(levelOf, "levelOf");
        function applyLevel(level, n) {
          var Core = MetaNum.Core, x = n.toNumber();
          if (!(x % 1) || !isFinite(x)) return MetaNum.fromCore(Core._hyperopFromOrdinal(Core.TEN, n.toCore(), level));
          if (x < 1) return MetaNum.TEN.pow(n);
          level = level.slice();
          for (var k = 1; level[0] === 0; ) {
            for (k = 1; !level[k]; ) k++;
            level[k]--;
            level[k - 1] = Math.floor(x) + 1;
          }
          while (level.length > 1 && !level[level.length - 1]) level.pop();
          if (level.length === 1) return MetaNum.TEN.arrow(level[0])(n);
          if (!MetaNum.parseNotation) return applyLevel(level, MetaNum.from(Math.floor(x)));
          return MetaNum.parseNotation("10{" + level.map(function(c, e) {
            return !c ? "" : e ? "\u03C9" + (e > 1 ? "^" + e : "") + "\xB7" + c : String(c);
          }).filter(Boolean).reverse().join("+") + "}" + x);
        }
        __name(applyLevel, "applyLevel");
        function readHardySum(ord, n) {
          for (var terms = termsOf(ord), i = terms.length - 1; i >= 0; i--) {
            var t = /^(.+?)(?:\*(\d+))?$/.exec(terms[i]), c = t && t[2] ? Number(t[2]) : 1, e;
            if (!t || c < 1) return MetaNum.NaN;
            if (c === Infinity) return MetaNum.POSITIVE_INFINITY;
            if (/^\d+$/.test(t[1])) {
              n = n.add(Number(t[1]) * c);
              continue;
            }
            if (t[1] === "w" || t[1] === "w^1" || t[1] === "w^(1)") {
              n = n.mul(MetaNum.from(2).pow(c));
              continue;
            }
            if (e = /^w\^\(?(\d+)\)?$/.exec(t[1])) {
              e = Number(e[1]);
              if (e === 0) {
                n = n.add(c);
                continue;
              }
              for (; c > 0 && !n.gte(1e10); c--) {
                var then = MetaNum.TEN.arrow(e - 1)(n);
                if (then.eq(n) || then.isNaN()) return then;
                n = then;
              }
              if (c > 0) n = MetaNum.fromCore(MetaNum.Core._repeatArrow(n.toCore(), e - 1, c));
              continue;
            }
            if (towerExponent(t[1]) === null) return MetaNum.NaN;
            if (n.lt(1e15)) {
              n = parseHierarchy("H_{" + t[1] + "}(" + n.toNumber() + ")");
              c--;
            }
            var level = levelOf(towerExponent(t[1]));
            if (level !== null) {
              for (; c > 0 && !n.isNaN(); c--) {
                var core = applyLevel(level, n).toCore(), top = core.array[core.array.length - 1];
                if (n.eq(MetaNum.fromCore(core))) break;
                n = MetaNum.fromCore(core);
                if (c > 1 && core.layer === 0 && top.length === level.length + 1 && level.every(function(d, k) {
                  return d === top[k + 1];
                })) {
                  core = core.clone();
                  core.array[core.array.length - 1][0] += c - 1;
                  n = MetaNum.fromCore(core.normalize());
                  break;
                }
              }
              continue;
            }
            var least = parseHierarchy("H_{" + t[1] + "}(10)");
            if (!/w\^\(?w/.test(towerExponent(t[1]))) {
              if (least.isNaN() || n.lt(least)) n = least;
              continue;
            }
            if (c > 0 && n.lt(least)) {
              n = least;
              c--;
            }
            if (c > 0) n = MetaNum.hardy && MetaNum.createFormatter && !n.isNaN() ? MetaNum.createFormatter({ notation: "fgh" }).parse("f_{" + towerExponent(t[1]).replace(/w/g, "\u03C9").replace(/\*/g, "\xB7") + "}^" + c + "(" + n.toString() + ")") : MetaNum.NaN;
          }
          return n;
        }
        __name(readHardySum, "readHardySum");
        function readPosition(ord, base) {
          var inner = towerExponent(ord), at;
          if (inner !== null) {
            at = readPosition(inner, base);
            return { v: at.v, layers: at.layers + 1 };
          }
          var parts = termsOf(ord).map(function(term) {
            var p = /^(?:(\d+)|w(?:\^\(?(\d+)\)?)?(?:\*(\d+))?)$/.exec(term);
            if (p) return { v: p[1] !== void 0 ? Number(p[1]) : Math.pow(base, Number(p[2] || 1)) * Number(p[3] || 1), layers: 0 };
            var times = /^(.*)\*(\d+)$/.exec(term), front = times ? times[1] : term;
            if (towerExponent(front) === null) return { v: NaN, layers: 0 };
            var found = readPosition(front, base);
            return times && found.layers === 1 ? { v: found.v + Math.log10(Number(times[2])), layers: 1 } : found;
          }), first = parts[0];
          return parts.slice(1).reduce(function(sum, part) {
            if (isNaN(part.v) || part.layers > sum.layers) return { v: NaN, layers: sum.layers };
            if (sum.layers === 0) return { v: sum.v + part.v, layers: 0 };
            if (sum.layers > 1) return sum;
            return { v: sum.v + Math.log10(1 + (part.layers ? Math.pow(10, part.v - sum.v) : part.v / Math.pow(10, sum.v))), layers: 1 };
          }, first);
        }
        __name(readPosition, "readPosition");
        function parseHierarchy(str) {
          var raw = String(str || "").trim();
          var neg = false;
          if (raw.charAt(0) === "-") {
            neg = true;
            raw = raw.slice(1).trim();
          }
          if (raw === "NaN") return MetaNum.NaN;
          if (raw === "0") return MetaNum.ZERO;
          if (raw === "Infinity") return neg ? MetaNum.NEGATIVE_INFINITY : MetaNum.POSITIVE_INFINITY;
          if (/^1\s*\/\s*[fHg]_/.test(raw)) {
            var inverse = parseHierarchy(raw.replace(/^1\s*\/\s*/, "")).rec();
            return neg ? inverse.neg() : inverse;
          }
          var m = raw.match(/^([fHg])_\{?(.+?)\}?\(([^()]+)\)$/);
          if (!m) return MetaNum.NaN;
          var fnSym = m[1];
          var ordRaw = normalizeOrdinalInput(m[2]);
          var argVal = Number(m[3].trim());
          if (!isFinite(argVal)) return MetaNum.NaN;
          var res;
          if (ordRaw === "e0") {
            res = MetaNum.fromCore(new MetaNum.Core([[10]], 1, Math.max(1, Math.floor(argVal))));
          } else if (/^\d+$/.test(ordRaw)) {
            var k = parseInt(ordRaw, 10);
            if (fnSym === "H") {
              res = MetaNum.from(argVal).add(k);
            } else if (k === 0) {
              res = MetaNum.from(argVal).add(fnSym === "f" ? 1 : 0);
            } else if (k === 1) {
              res = MetaNum.from(argVal * 2);
            } else if (k === 2) {
              res = MetaNum.fromComponents(1, 1, argVal);
            } else if (k === 3) {
              res = MetaNum.TEN.tetr(argVal);
            } else {
              res = MetaNum.TEN.arrow(k - 1)(argVal);
            }
          } else {
            var hhMatch = fnSym === "H" ? ordRaw.match(/^w\^\(?(\d+)\)?$/) : null;
            if (hhMatch) {
              var hk = parseInt(hhMatch[1], 10);
              if (hk < 2) {
                res = hk ? MetaNum.from(argVal).mul(2) : MetaNum.from(argVal).add(1);
              } else if (hk === 3) {
                res = MetaNum.TEN.tetr(argVal);
              } else if (hk >= 4) {
                res = MetaNum.TEN.arrow(hk - 1)(argVal);
              } else {
                res = MetaNum.fromComponents(1, 1, argVal);
              }
            } else if (fnSym === "H" && towerExponent(ordRaw) !== null) {
              return parseHierarchy((neg ? "-" : "") + "f_{" + towerExponent(ordRaw) + "}(" + m[3] + ")");
            } else if (fnSym === "H") {
              res = readHardySum(ordRaw, MetaNum.from(argVal));
            } else if (/w\^\(?w/.test(ordRaw)) {
              if (argVal < 2) return MetaNum.NaN;
              var whole = Math.min(Math.ceil(argVal), 10);
              var at = readPosition(ordRaw, whole);
              if (!(at.v > 0) || !isFinite(at.v)) return MetaNum.NaN;
              for (; argVal < 10 && at.layers > 1 && Math.pow(whole, at.v) <= 1e10; at.layers--) at.v = Math.pow(whole, at.v);
              if (argVal < 10 && at.layers === 1 && at.v < MetaNum.Core.maxCols - 1) {
                for (var reduced = [], power = Math.floor(at.v + 1e-9); reduced.length < power; ) reduced.push(0);
                reduced.push(Math.max(1, Math.min(9, Math.floor(Math.pow(10, at.v - power) + 1e-9))));
                res = applyLevel(reduced, MetaNum.from(argVal));
              } else res = MetaNum.fromCore(MetaNum.Core._atLevel(at.v, at.layers));
            } else {
              var terms = ordRaw.split("+");
              var row = [1];
              for (var i = 0; i < terms.length; i++) {
                var term = terms[i];
                if (!term) continue;
                if (/^\d+$/.test(term)) {
                  row[1] = (row[1] || 0) + parseInt(term, 10);
                } else {
                  var wm = term.match(/^w(?:\^\(?(\d+)\)?)?(?:\*(\d+))?$/);
                  if (!wm) return MetaNum.NaN;
                  var deg = wm[1] ? parseInt(wm[1], 10) : 1;
                  var coeff = wm[2] ? parseInt(wm[2], 10) : 1;
                  var slot = deg + 1;
                  if (slot >= MetaNum.Core.maxCols) {
                    if (terms.length === 1 && coeff === 1 && isFinite(deg)) {
                      res = MetaNum.TEN.iterate(deg);
                      return neg ? res.neg() : res;
                    }
                    return MetaNum.NaN;
                  }
                  while (row.length <= slot) row.push(0);
                  row[slot] = (row[slot] || 0) + coeff;
                }
              }
              if (row.length <= 1) return MetaNum.NaN;
              res = applyLevel(row.slice(1).map(function(c) {
                return c || 0;
              }), MetaNum.from(argVal));
            }
          }
          return neg ? res.neg() : res;
        }
        __name(parseHierarchy, "parseHierarchy");
        var api = {
          formatHierarchy,
          parseHierarchy,
          maximize,
          hereditaryOrdinal
        };
        Object.defineProperty(MetaNum.prototype, "toHierarchy", { value: /* @__PURE__ */ __name(function(opts) {
          return formatHierarchy(this, opts);
        }, "value"), writable: true, configurable: true, enumerable: false });
        MetaNum.formatHierarchy = formatHierarchy;
        MetaNum.parseHierarchy = parseHierarchy;
        MetaNum.maximize = maximize;
        MetaNum.hereditaryOrdinal = hereditaryOrdinal;
        if (typeof module !== "undefined" && module.exports) {
          module.exports = api;
        } else {
          globalScope.MetaNumOrdinals = api;
        }
      })(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
    }
  });

  // metanum-hardy.js
  var require_metanum_hardy = __commonJS({
    "metanum-hardy.js"(exports, module) {
      (function(root, factory) {
        var node = typeof module === "object" && module.exports;
        var MetaNum = node ? require_metanum_plus() : root.MetaNum;
        var api = factory(MetaNum);
        MetaNum.readHardy = api.readHardy;
        MetaNum._hierarchy = api;
        if (node) module.exports = api;
      })(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : exports, function(MetaNum) {
        "use strict";
        const M = MetaNum;
        const MSI = Number.MAX_SAFE_INTEGER;
        const TWO53 = 9007199254740992;
        const num = /* @__PURE__ */ __name((x) => x instanceof M ? x : new M(x), "num");
        const N = /* @__PURE__ */ __name((v) => ({ k: "n", v }), "N");
        const roundNice = /* @__PURE__ */ __name((x, d = 4) => Number.isInteger(x) ? String(x) : String(+x.toPrecision(d)), "roundNice");
        function hereditaryInt(n, b, maxTerms) {
          if (n < b) return N(n);
          const digits = [];
          let k = 0, m = n;
          while (m > 0) {
            const d = m % b;
            if (d) digits.push([k, d]);
            m = Math.floor(m / b);
            k++;
          }
          digits.reverse();
          const terms2 = [];
          let trunc = false;
          for (const [e, d] of digits) {
            if (terms2.length >= maxTerms) {
              trunc = true;
              break;
            }
            terms2.push({ e: e === 0 ? null : hereditaryInt(e, b, maxTerms), c: d });
          }
          return { k: "sum", terms: terms2, trunc };
        }
        __name(hereditaryInt, "hereditaryInt");
        function hereditary(v, b, maxTerms = 8, depth = 0) {
          v = num(v);
          if (v.lt(TWO53)) {
            const n = v.toNumber();
            const i = Math.floor(n);
            const r = hereditaryInt(i, b, maxTerms);
            const f = n - i;
            if (f > 1e-9 && n < 1e12) {
              if (r.k === "n") return N(n);
              r.frac = f;
            }
            return r;
          }
          if (depth >= 5) {
            let h = null;
            try {
              h = v.slog(b);
            } catch (e) {
              h = null;
            }
            return { k: "tower", h: h ? h.lt(1e15) ? roundNice(h.lt(1e6) ? h.toNumber() : Math.floor(h.toNumber()), 6) : h.toString() : "?" };
          }
          const L = v.log10().div(Math.log10(b));
          if (L.lt(TWO53)) {
            const Ln = L.toNumber();
            const E = Math.floor(Ln);
            let m = Math.pow(b, Ln - E);
            const relErr = Math.max(Ln, 1) * 23e-17 * Math.log(b);
            const trust = Math.max(1, Math.floor(-Math.log(relErr) / Math.log(b)));
            const terms2 = [];
            for (let i = 0; i < trust && terms2.length < maxTerms && E - i >= 0; i++) {
              let d = Math.floor(m + 1e-9);
              if (d >= b) d = b - 1;
              m = (m - d) * b;
              if (d > 0) terms2.push({ e: E - i === 0 ? null : hereditary(E - i, b, maxTerms, depth + 1), c: d });
            }
            return { k: "sum", terms: terms2, trunc: E >= trust };
          }
          return { k: "sum", terms: [{ e: hereditary(L, b, maxTerms, depth + 1), c: null }], trunc: true };
        }
        __name(hereditary, "hereditary");
        function simple(o) {
          if (!o || o.k === "n") return true;
          if (o.k === "sum") return o.terms.length === 1 && !o.frac && !o.trunc && (o.terms[0].c === null || o.terms[0].c === 1) && o.terms[0].e !== null;
          return true;
        }
        __name(simple, "simple");
        function text(o) {
          if (!o) return "?";
          if (o.k === "n") return roundNice(o.v, 6);
          if (o.k === "tower") return "\u03C9\u2191\u2191" + o.h;
          if (o.k !== "sum") return "?";
          const parts = o.terms.map((t) => {
            if (t.e === null) return String(t.c);
            const base = t.e.k === "n" && t.e.v === 1 ? "\u03C9" : simple(t.e) ? "\u03C9^" + text(t.e) : "\u03C9^(" + text(t.e) + ")";
            if (t.c === null) return base;
            return t.c === 1 ? base : base + "\xB7" + t.c;
          });
          if (o.trunc) parts.push("\u2026");
          return parts.join("+") || "0";
        }
        __name(text, "text");
        const whole = /* @__PURE__ */ __name((c, unit) => Math.floor(c + Math.max(1e-9 * unit, 1e-4)), "whole");
        function constantText(c, places) {
          const unit = Math.pow(10, places);
          let cut = whole(c * unit, unit) / unit;
          if (c < 10 && cut >= 10) cut = (10 * unit - 1) / unit;
          return Number.isInteger(cut) ? String(cut) : cut.toFixed(places);
        }
        __name(constantText, "constantText");
        function split(beta) {
          if (beta.k === "n") return { terms: [], constant: beta.v, trunc: false };
          if (beta.k !== "sum") return { terms: [{ e: null, tower: beta }], constant: 0, trunc: false };
          let constant = 0;
          const terms2 = beta.terms.filter((t) => {
            if (t.e === null) constant = t.c;
            return t.e !== null;
          });
          return { terms: terms2, constant: constant + (beta.trunc ? 0 : beta.frac || 0), trunc: beta.trunc };
        }
        __name(split, "split");
        const power = /* @__PURE__ */ __name((e) => e.k === "n" && e.v === 1 ? "\u03C9" : simple(e) ? "\u03C9^" + text(e) : "\u03C9^(" + text(e) + ")", "power");
        const termText = /* @__PURE__ */ __name((t) => t.tower ? text(t.tower) : power(t.e) + (t.c === null || t.c === 1 ? "" : "\xB7" + t.c), "termText");
        function valueOf(o) {
          if (o.k === "n") return num(o.v);
          if (o.k === "tower") return towerOf(Number(o.h));
          return o.terms.reduce((sum, t) => sum.add(t.e === null ? t.c : new M(10).pow(valueOf(t.e)).mul(t.c === null ? 1 : t.c)), new M(o.frac || 0));
        }
        __name(valueOf, "valueOf");
        const repeated = /* @__PURE__ */ __name((f, c, from, join) => c === null || c === 1 ? f : c >= from ? f + "^" + c : Array(c).fill(f).join(join), "repeated");
        function entries(o, depth, out, length) {
          const terms2 = o.k === "sum" ? o.terms : o.k === "n" ? [{ e: null, c: Math.floor(o.v + 1e-9) }] : [];
          if (o.k === "tower") {
            for (let i = 0, h = Math.floor(Number(o.h)); i < h; i++) {
              if (out.length >= length) return false;
              out.push(depth + i);
            }
            return true;
          }
          for (const t of terms2) {
            for (let i = 0; i < (t.c === null ? 1 : t.c); i++) {
              if (out.length >= length) return false;
              out.push(depth);
              if (t.e !== null && !entries(t.e, depth + 1, out, length)) return false;
            }
          }
          return !o.trunc;
        }
        __name(entries, "entries");
        function towerEntries(h, options) {
          return "(0,1,2,\u2026," + (options.height ? options.height(options.fraction ? h - 1 : Math.floor(h - 1 + 1e-9)) : heightText(h - 1)).replace(/,/g, "") + ")[10]";
        }
        __name(towerEntries, "towerEntries");
        function writeSequence(reading, options) {
          const tower2 = options.tower === void 0 ? TOWER : options.tower;
          if (reading.height >= tower2 + 1 - 1e-9 || reading.beta.k === "tower") return towerEntries(reading.height, options);
          const s = split(reading.beta), out = [], zeros = options.form === "ordinal";
          const c = options.fraction && !zeros ? s.constant : s.constant < 10 ? Math.min(9, Math.floor(s.constant + 1e-7)) : Math.floor(s.constant + 1e-7);
          const terms2 = zeros && c > 0 && !s.trunc ? s.terms.concat({ e: null, c }) : s.terms;
          const all = entries({ k: "sum", terms: terms2, trunc: s.trunc }, 0, out, options.length === void 0 ? 40 : options.length);
          if (!all) return "(" + out.join(",") + (options.more === "" ? "" : "," + (options.more || "\u2026")) + ")[10]";
          return "(" + out.join(",") + ")[" + (zeros ? "10" : constantText(10 + c, options.fraction ? options.places : 0)) + "]";
        }
        __name(writeSequence, "writeSequence");
        function readHeight(t) {
          t = t.replace(/,/g, "");
          const m = /^(\d+(?:\.\d+)?)?(?:[eE]\+?(\d+(?:\.\d+)?))?$/.exec(t);
          return m && t ? Number(m[1] === void 0 ? 1 : m[1]) * Math.pow(10, Number(m[2] || 0)) : NaN;
        }
        __name(readHeight, "readHeight");
        function sequence(s) {
          let m = /^0(?:,1)?(?:,2)?,…,([\d.eE]+)$/.exec(s);
          if (m) {
            const h = readHeight(m[1]);
            return h <= 1e16 ? { y: towerOf(h + 1), terms: null } : null;
          }
          const list = s.replace(/(,|^)…$/, "");
          if (list === "") return { y: new M(0), terms: [] };
          if (!/^\d{1,4}(?:,\d{1,4})*$/.test(list)) return null;
          const row = list.split(",").map(Number);
          if (row[0] !== 0 || row.length > 5e3 || row.some((e, i) => i > 0 && e > row[i - 1] + 1)) return null;
          const value = /* @__PURE__ */ __name((from, to, depth) => {
            const terms2 = [];
            for (let i = from; i < to; ) {
              let end = i + 1;
              while (end < to && row[end] > depth) end++;
              const e = end > i + 1 ? value(i + 1, end, depth + 1) : new M(0);
              if (e === null || terms2.length && terms2[terms2.length - 1].lt(e)) return null;
              terms2.push(e);
              i = end;
            }
            if (depth === 0) tops = terms2;
            return terms2.reduceRight((sum, e) => sum.add(new M(10).pow(e)), new M(0));
          }, "value");
          let tops = [];
          const y = value(0, row.length, 0), joined = [];
          if (y === null) return null;
          for (const e of tops) if (joined.length && joined[joined.length - 1].e.eq(e)) joined[joined.length - 1].c++;
          else joined.push({ e, c: 1 });
          return { y, terms: joined };
        }
        __name(sequence, "sequence");
        function write(x, options) {
          const reading = readHardy(x, options.terms);
          if (reading === null) return null;
          if (options.hierarchy === "prss") return writeSequence(reading, options);
          const hh = options.hierarchy === "hh", more = options.more === void 0 ? "\u2026" : options.more;
          const from = options.powers === void 0 ? 2 : options.powers, tower2 = options.tower === void 0 ? TOWER : options.tower;
          if (reading.height >= tower2 + 1 - 1e-9 || reading.beta.k === "tower") {
            const h = reading.height - (hh ? 0 : 1), text2 = "\u03C9\u2191\u2191" + (options.height ? options.height(options.fraction ? h : Math.floor(h + 1e-9)) : heightText(h));
            return hh ? "H_{" + text2 + "}(10)" : "f_{" + text2 + "}(10)";
          }
          const s = split(reading.beta);
          const same = s.terms.findIndex((t, i) => i > 0 && text(t.e) === text(s.terms[i - 1].e));
          if (same > 0) {
            s.terms = s.terms.slice(0, same);
            s.constant = 0;
            s.trunc = true;
          }
          const cut = /* @__PURE__ */ __name((t) => more === "\u2026" ? t : withMore(t, more), "cut");
          const c = options.fraction ? s.constant : s.constant < 10 ? Math.min(9, Math.floor(s.constant + 1e-7)) : Math.floor(s.constant + 1e-7);
          const places = options.fraction ? options.places : 0;
          if (hh && options.form === "ordinal") {
            const parts = s.terms.map(termText);
            if (c > 0 || !parts.length) parts.push(constantText(c, places));
            if (s.trunc) parts.push("\u2026");
            return "H_{" + cut(parts.join("+")) + "}(10)";
          }
          let terms2 = s.terms, inner = constantText(10 + c, places);
          if (options.form === "one" && terms2.length > 1) {
            const rest = terms2.slice(1).reduce((sum, t) => sum.add(valueOf({ k: "sum", terms: [t] })), new M(c));
            inner = options.number(M.hardy(rest));
            terms2 = terms2.slice(0, 1);
          } else if (s.trunc) inner = more || "10";
          if (!terms2.length) return inner;
          if (hh) return terms2.map((t) => "H_{" + cut(termText(t)) + "}(").join("") + inner + ")".repeat(terms2.length);
          return terms2.map((t) => repeated("f_{" + cut(text(t.e)) + "}", t.c, from, "\u2218")).join("\u2218") + "(" + inner + ")";
        }
        __name(write, "write");
        const withMore = /* @__PURE__ */ __name((t, more) => more ? t.replace(/…/g, more) : t.replace(/\+…/g, "").replace(/\((ω(?:\^ω)*|\d+)\)/g, "$1").replace(/…/g, "0"), "withMore");
        function heightText(h) {
          const places = Math.min(3, Math.max(0, 14 - Math.ceil(Math.log10(h + 1))));
          const cut = Math.floor(h * Math.pow(10, places) + 1e-4) / Math.pow(10, places);
          return Number.isInteger(cut) ? String(cut) : cut.toFixed(places);
        }
        __name(heightText, "heightText");
        function read(s, number) {
          const at = index(s, number);
          return at === null ? null : valueAt(at);
        }
        __name(read, "read");
        function valueAt(at) {
          const v = at.v || (at.y.isNaN() ? null : M.hardy(at.y));
          return v === null || v.isNaN() ? null : v;
        }
        __name(valueAt, "valueAt");
        function compose(level, at) {
          if (at.v && !at.v.isFinite()) return at;
          const terms2 = level.terms, yOf = /* @__PURE__ */ __name((x) => x.y || readHardy(x.v).y, "yOf");
          if (!terms2) return { y: level.y.add(yOf(at)) };
          if (terms2.some((t) => t.c === Infinity)) return { v: M.POSITIVE_INFINITY };
          for (let i = terms2.length - 1; i >= 0; i--) {
            const { e, c } = terms2[i], y = at.v && at.v.gte(1e10) && e.lt(10) ? null : at.y || (e.gte(10) ? yOf(at) : null), front = terms2.slice(0, i + 1);
            const sum = /* @__PURE__ */ __name(() => front.reduceRight((s, t) => s.add(new M(10).pow(t.e).mul(t.c)), yOf(at)), "sum");
            if (y && front.every((t, k) => t.c < 10 && (k === 0 || t.e.lt(front[k - 1].e))) && y.lt(new M(10).pow(e).mul(10 - c))) return { y: sum() };
            if (!e.lt(1e10) || !Number.isInteger(e.toNumber())) {
              const found = indexOf(e, c, yOf(at));
              at = { y: found === null ? yOf(at).add(new M(10).pow(e).mul(c)) : found };
              continue;
            }
            const v = valueAt(at), applied = v === null ? null : applyTerm(e, c, v);
            if (applied === null) return { y: sum() };
            if (applied.isNaN()) return null;
            at = { v: applied };
          }
          return at;
        }
        __name(compose, "compose");
        function applyTerm(e, c, v) {
          if (e.eq(0)) return v.add(c);
          if (e.lt(10) && Number.isInteger(e.toNumber())) {
            const coeffs = Array(e.toNumber() + 1).fill(0);
            coeffs[e.toNumber()] = c;
            return M.fromCore(M.Core._hardyH(coeffs, v.toCore()));
          }
          const level = String(e.toNumber()).split("").reverse().map(Number);
          if (v.lt(1e10)) {
            v = M.min(M.hardy(new M(10).pow(e).add(readHardy(v).y)), M.fromCore(M.Core._hyperopFromOrdinal(M.Core.TEN, new M.Core(1e10), level)));
            if (--c < 1) return v;
          }
          const above = /* @__PURE__ */ __name((x) => {
            const a = x.array, top = a[a.length - 1];
            return x.layer === 0 && top.length === level.length + 1 && level.every((d, i) => d === top[i + 1]) ? top : null;
          }, "above");
          for (; c >= 1; c--) {
            let x = v.toCore();
            if (above(x)) {
              x = x.clone();
              above(x)[0] += c;
              return M.fromCore(x.normalize());
            }
            x = M.fromCore(M.Core._hyperopFromOrdinal(M.Core.TEN, x, level));
            if (x.eq(v)) break;
            v = x;
          }
          return v;
        }
        __name(applyTerm, "applyTerm");
        function indexOf(e, c, y) {
          const unit = new M(10).pow(e), next = new M(10).pow(e.add(1));
          if (y.gte(next)) return y;
          const before = Math.floor(y.div(unit).toNumber() * (1 + 1e-5)), count = before + c;
          if (!(count >= 10)) return null;
          return next.add(count - 10).max(y.add(unit.mul(9 - before)));
        }
        __name(indexOf, "indexOf");
        function index(s, number) {
          const row = /^((?:\([\d.,eE…]*\))+)\[(.*)\]$/.exec(s);
          if (row) {
            const list = row[1].replace(/\)\(/g, ",").slice(1, -1), level2 = sequence(list);
            let inner = number(row[2]);
            if (level2 === null || !inner.gte(10)) return null;
            if (/(?:^|,)…$/.test(list) && inner.eq(10)) {
              const end = level2.terms && level2.terms[level2.terms.length - 1], ones = end && end.e.eq(0) ? level2.terms.pop().c : 0;
              inner = new M(ones > 1 ? 10 + ones : 20);
            }
            return compose(level2, { y: inner.isFinite() ? readHardy(inner).y : null, v: inner });
          }
          const m = /^([Hf])_\{/.exec(s);
          if (!m) {
            if (s === "\u2026") return { y: new M(0) };
            const inner = number(s);
            if (inner.isNaN() || inner.lt(10)) return null;
            return { y: inner.isFinite() ? readHardy(inner).y : null, v: inner };
          }
          let depth = 1, i = 3;
          for (; i < s.length && depth > 0; i++) depth += s[i] === "{" ? 1 : s[i] === "}" ? -1 : 0;
          if (depth > 0) return null;
          const level = ordinal(s.slice(3, i - 1)), rest = /^(?:\^(\d+))?(∘|\()(.*)$/.exec(s.slice(i));
          if (level === null || !rest || m[1] === "H" && (rest[1] || rest[2] === "\u2218")) return null;
          if (rest[2] === "(" && rest[3].slice(-1) !== ")") return null;
          const below = index(rest[2] === "\u2218" ? rest[3] : rest[3].slice(0, -1), number);
          if (below === null) return null;
          if (m[1] === "H") return compose(level, below);
          const times = Number(rest[1] || 1);
          return compose({ y: new M(10).pow(level.y).mul(times), terms: times > 0 ? [{ e: level.y, c: times }] : [] }, below);
        }
        __name(index, "index");
        function ordinal(s) {
          let sum = new M(0), depth = 0, from = 0, terms2 = [];
          for (let i = 0; i <= s.length; i++) {
            if (s[i] === "(") depth++;
            else if (s[i] === ")") depth--;
            if (i < s.length && (s[i] !== "+" || depth > 0)) continue;
            const part = s.slice(from, i);
            from = i + 1;
            if (part === "\u2026") continue;
            let m, value;
            if (/^\d+(?:\.\d+)?$/.test(part)) {
              value = new M(Number(part));
              if (terms2 && Number(part) > 0) terms2.push({ e: new M(0), c: Number(part) });
            } else if (m = /^ω↑↑([\d.,eE+]+)$/.exec(part)) {
              const h = readHeight(m[1]);
              if (!(h >= 0 && h <= 1e16)) return null;
              value = towerOf(h);
              terms2 = null;
            } else {
              m = /^ω(?:\^(\(.*\)|[^·()]*(?:\(.*\))?))?(?:·(\d+))?$/.exec(part);
              if (!m || m[1] === "") return null;
              const e = m[1] === void 0 ? { y: new M(1) } : ordinal(m[1][0] === "(" ? m[1].slice(1, -1) : m[1]);
              if (e === null) return null;
              value = new M(10).pow(e.y).mul(Number(m[2] || 1));
              if (terms2 && m[2] !== "0") terms2.push({ e: e.y, c: Number(m[2] || 1) });
            }
            sum = sum.add(value);
          }
          return depth === 0 ? { y: sum, terms: terms2 } : null;
        }
        __name(ordinal, "ordinal");
        let last = null, lastX = null, lastCount = 0;
        function readHardy(x, count) {
          x = num(x);
          if (!(count >= 1)) count = 6;
          if (x.isNaN() || !x.isFinite() || x.lt(10)) return null;
          if (last === null || count !== lastCount || !x.eq(lastX)) {
            TERMS = Math.min(16, Math.floor(count));
            last = find(x);
            lastX = x;
            lastCount = count;
          }
          return last;
        }
        __name(readHardy, "readHardy");
        function find(x) {
          if (x.lt(20)) {
            const y = new M(x.toNumber() - 10), beta2 = N(y.toNumber());
            return { t: NaN, y, beta: beta2, height: 0, text: constantText(beta2.v, 6), exact: true, at: x };
          }
          const beta = terms(x);
          if (beta === null) {
            const found = search(x);
            if (found === null) return null;
            found.height = found.y.slog().toNumber();
            return withText(found, null);
          }
          let full = null;
          const later = /* @__PURE__ */ __name((key) => ({ enumerable: true, get: /* @__PURE__ */ __name(() => (full = full || search(x))[key], "get") }), "later");
          return Object.defineProperties(withText({ height: beta.height || 0 }, beta), { t: later("t"), y: later("y"), exact: later("exact"), at: later("at") });
        }
        __name(find, "find");
        function withText(found, beta) {
          found.beta = beta || hereditary(found.y, 10, TERMS);
          if (found.height >= TOWER + 1 - 1e-9) {
            found.text = "\u03C9\u2191\u2191" + heightText(found.height);
            return found;
          }
          const parts = split(found.beta), whole2 = parts.terms.map(termText);
          if (parts.constant > 0 || !whole2.length) whole2.push(constantText(parts.constant, 6));
          if (parts.trunc) whole2.push("\u2026");
          found.text = whole2.join("+");
          return found;
        }
        __name(withText, "withText");
        let TERMS = 6;
        const TOWER = 4, core = M.Core || M, TEN = new core(10);
        function terms(x) {
          let v = x.toCore ? x.toCore() : x;
          if (v.layer > 1e15) return null;
          const layers = v.layer;
          if (layers > 0) {
            v = v.clone();
            v.layer = 0;
          }
          const H = /* @__PURE__ */ __name((digits2, zeros) => core._hardyDigits(digits2, Infinity, zeros), "H");
          const below = /* @__PURE__ */ __name((h) => !h.gt(v), "below");
          const starts = /* @__PURE__ */ __name((e) => below(e < 1e6 ? H("1", e) : core._hardyLeading(e, 1, TEN.clone())), "starts");
          const row = v.array[v.array.length - 1];
          const guess = v.array.length > 1 ? row.slice(1).reduceRight((sum, digit) => sum * 10 + digit, 0) : row.length;
          let lo = layers > 0 ? 10 : 1, hi = 1e10;
          if (!starts(lo)) return null;
          for (let step = 1, e = Math.min(Math.max(lo + 1, guess), hi - 1); e > lo && e < hi; step *= 4) {
            if (starts(e)) {
              lo = e;
              e = lo + step;
            } else {
              hi = e;
              e = hi - step;
            }
          }
          while (hi - lo > 1) {
            const mid = Math.floor((lo + hi) / 2);
            if (starts(mid)) lo = mid;
            else hi = mid;
          }
          const E = lo;
          if (E >= 1e10 - 1) return null;
          if (E >= 1e6) {
            const f2 = fraction((f3) => core._hardyLeading(E + f3, 1, TEN.clone()), v, 1e-10);
            return tall(f2 < 0.999 ? E + f2 : E, layers + 1);
          }
          const small = E < 16;
          const all = small && layers > 0 && layers < 5, limit = all ? 16 : TERMS;
          const trust = small ? E + 1 : Math.max(1, Math.floor(-Math.log10(E * 53e-17)));
          let digits = "", count = 0, i = 0, done = false;
          for (; i < trust && count < limit && !done; i++) {
            let d = 0, top = 9;
            if (i === 0) d = 1;
            else if (!below(H(digits + "1", E - i))) top = 0;
            else d = 1;
            while (d < top) {
              const mid = d + top + 1 >> 1;
              if (below(H(digits + mid, E - i))) d = mid;
              else top = mid - 1;
            }
            digits += d;
            if (d > 0) {
              count++;
              done = H(digits, E - i).eq(v);
            }
          }
          let rest = E + 1 - i, f = 0;
          if (small && !done) {
            if (rest > 0 && !below(H(digits + "0".repeat(rest - 1) + "1", 0))) {
              digits += "0".repeat(rest);
              rest = 0;
            }
            if (rest === 0 && E < 12) f = fraction((f2) => {
              const s = digits + f2.toFixed(16).slice(1);
              return core._hardyDigits(s, Number(s), 0);
            }, v, Math.max(1e-9, 1e-15 * Math.pow(10, E)));
          }
          if (layers > 0) {
            if (small) return tall(Number(digits + "0".repeat(rest)) + f, layers);
            return tall(E + Math.log10(Number(digits[0] + "." + digits.slice(1) + (done ? "" : "5"))), layers + 1);
          }
          const list = [];
          for (let k = 0; k < digits.length; k++) if (digits[k] !== "0") list.push({ e: E === k ? null : hereditaryInt(E - k, 10, TERMS), c: Number(digits[k]) });
          const beta = { k: "sum", terms: list, trunc: small ? !done && rest > 0 : E >= trust };
          if (!beta.trunc && f > 1e-9) beta.frac = f;
          return beta;
        }
        __name(terms, "terms");
        function tall(w, layers) {
          const beta = hereditary(tower(w, layers), 10, TERMS);
          beta.height = layers + slog(w);
          return beta;
        }
        __name(tall, "tall");
        const slog = /* @__PURE__ */ __name((w) => w <= 1 ? 0 : w <= 10 ? Math.log10(w) : 1 + slog(Math.log10(w)), "slog");
        function towerOf(h) {
          if (h <= 2) return new M(10).tetr(h);
          const n = Math.floor(h), f = h - n;
          return tower(Math.pow(10, Math.pow(10, f)), n - 1);
        }
        __name(towerOf, "towerOf");
        const tower = /* @__PURE__ */ __name((w, height) => {
          const y = new core(10);
          y.array = [w < 1e10 ? [w, height] : [Math.log10(w), height + 1]];
          return M.fromCore ? M.fromCore(y) : y;
        }, "tower");
        function fraction(h, v, error) {
          const shape = JSON.stringify([v.layer, v.array[0].slice(1), v.array.slice(1)]), first = v.array[0][0];
          const distance = /* @__PURE__ */ __name((x) => {
            if (JSON.stringify([x.layer, x.array[0].slice(1), x.array.slice(1)]) === shape) return x.array[0][0] - first;
            return x.lt(v) ? -Infinity : Infinity;
          }, "distance");
          const top = 1 - 1e-6, d0 = distance(h(0));
          if (d0 >= 0) return 0;
          const d1 = distance(h(top));
          if (d1 < 0) return Math.abs(distance(h(1))) <= 1e-12 * Math.abs(first) ? 1 - 1e-9 : top;
          let a = top, fa = d1, b = 0, fb = d0, t = 0.5;
          for (let i = 0; i < 80; i++) {
            const x = a + t * (b - a), fx = distance(h(x));
            let c, fc;
            if (fx < 0 === fa < 0) {
              c = a;
              fc = fa;
            } else {
              c = b;
              fc = fb;
              b = a;
              fb = fa;
            }
            a = x;
            fa = fx;
            const edge = error / 2 / Math.abs(b - a);
            if (!(edge < 0.5)) break;
            const xi = (a - b) / (c - b), phi = (fa - fb) / (fc - fb);
            t = phi * phi < xi && (1 - phi) * (1 - phi) < 1 - xi ? fa / (fb - fa) * fc / (fb - fc) + (c - a) / (b - a) * fa / (fc - fa) * fb / (fc - fb) : 0.5;
            t = Math.min(1 - edge, Math.max(edge, t)) || 0.5;
          }
          const lo = fa < 0 ? a : b, hi = fa < 0 ? b : a;
          for (let d = 1; d <= 15; d++) {
            const c = Number(hi.toFixed(d));
            if (c > lo && c <= hi && h(c).eq(v)) return c;
          }
          return hi;
        }
        __name(fraction, "fraction");
        function search(x) {
          const H = /* @__PURE__ */ __name((t) => M.hardy(new M(10).tetr(t)), "H");
          let lo = 0, hi = 4;
          while (H(hi).lt(x)) {
            lo = hi;
            if (hi >= MSI) return null;
            hi = Math.min(hi * 8, MSI);
          }
          for (let i = 0; i < 64; i++) {
            const mid = (lo + hi) / 2;
            if (mid === lo || mid === hi) break;
            if (H(mid).lt(x)) lo = mid;
            else hi = mid;
          }
          let y = new M(10).tetr(hi);
          let exact = M.hardy(y).eq(x);
          if (y.lt(1e300) && !(exact && Number.isInteger(y.toNumber()))) {
            const ys = [y.toNumber(), new M(10).tetr(lo).toNumber()], slack = 1e-12 * ys[0];
            search: for (let d = 1; d <= 16; d++) for (const yy of ys) {
              const c = Number(yy.toPrecision(d));
              if (c < 10 || c < ys[1] - slack || !exact && c > ys[0] + slack) continue;
              if (M.hardy(c).eq(x)) {
                y = new M(c);
                exact = true;
                break search;
              }
            }
          }
          return { t: hi, y, exact, at: M.hardy(y) };
        }
        __name(search, "search");
        return { hereditary, hereditaryInt, text, readHardy, write, read };
      });
    }
  });

  // sgh/engine.js
  var require_engine = __commonJS({
    "sgh/engine.js"(exports, module) {
      (function(root, factory) {
        if (typeof module === "object" && module.exports) module.exports = factory;
        else root.makeSGHEngine = factory;
      })(typeof self !== "undefined" ? self : exports, /* @__PURE__ */ __name(function makeSGHEngine2(M) {
        "use strict";
        const TWO53 = 9007199254740992;
        const ZERO = Object.freeze([]);
        const nat = /* @__PURE__ */ __name((n) => n <= 0 ? ZERO : [{ lam: ZERO, arg: ZERO, c: n }], "nat");
        const isZero = /* @__PURE__ */ __name((a) => a.length === 0, "isZero");
        const isOneTerm = /* @__PURE__ */ __name((t) => isZero(t.lam) && isZero(t.arg), "isOneTerm");
        const asOrd = /* @__PURE__ */ __name((t) => [{ lam: t.lam, arg: t.arg, c: 1 }], "asOrd");
        const isNat = /* @__PURE__ */ __name((a) => a.length === 0 || a.length === 1 && isOneTerm(a[0]), "isNat");
        const natVal = /* @__PURE__ */ __name((a) => a.length ? a[0].c : 0, "natVal");
        function cmp(a, b) {
          if (a === b) return 0;
          const n = Math.min(a.length, b.length);
          for (let i = 0; i < n; i++) {
            const c = cmpTerm(a[i], b[i]);
            if (c) return c;
            if (a[i].c !== b[i].c) return a[i].c < b[i].c ? -1 : 1;
          }
          return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
        }
        __name(cmp, "cmp");
        function cmpTerm(s, t) {
          if (s === t) return 0;
          const c = cmp(s.lam, t.lam);
          if (c === 0) return cmp(s.arg, t.arg);
          if (c < 0) return cmp(s.arg, asOrd(t));
          return cmp(asOrd(s), t.arg);
        }
        __name(cmpTerm, "cmpTerm");
        function phiTerm(lam, arg) {
          if (arg.length === 1 && arg[0].c === 1 && cmp(arg[0].lam, lam) > 0) return arg[0];
          return { lam, arg, c: 1 };
        }
        __name(phiTerm, "phiTerm");
        const phi = /* @__PURE__ */ __name((lam, arg) => [phiTerm(lam, arg)], "phi");
        const omegaPow = /* @__PURE__ */ __name((e) => phi(ZERO, e), "omegaPow");
        const W = omegaPow(nat(1));
        function add(a, b) {
          if (!b.length) return a;
          if (!a.length) return b;
          const t0 = b[0];
          const out = [];
          for (const t of a) {
            const c = cmpTerm(t, t0);
            if (c > 0) out.push(t);
            else if (c === 0) {
              out.push({ lam: t0.lam, arg: t0.arg, c: t.c + t0.c });
              return out.concat(b.slice(1));
            } else break;
          }
          return out.concat(b);
        }
        __name(add, "add");
        const lexp = /* @__PURE__ */ __name((t) => isZero(t.lam) ? t.arg : asOrd(t), "lexp");
        function mulNat(a, n) {
          if (n <= 0 || !a.length) return ZERO;
          return [{ lam: a[0].lam, arg: a[0].arg, c: a[0].c * n }, ...a.slice(1)];
        }
        __name(mulNat, "mulNat");
        function mul(a, b) {
          if (!a.length || !b.length) return ZERO;
          let out = ZERO;
          for (const s of b) {
            if (isOneTerm(s)) out = add(out, mulNat(a, s.c));
            else out = add(out, mulNat(omegaPow(add(lexp(a[0]), lexp(s))), s.c));
          }
          return out;
        }
        __name(mul, "mul");
        function pow(a, b) {
          if (!b.length) return nat(1);
          if (!a.length) return ZERO;
          if (isNat(a) && natVal(a) === 1) return nat(1);
          let out = nat(1);
          for (const s of b) {
            let f;
            if (isOneTerm(s)) {
              if (isNat(a)) {
                const v = Math.pow(natVal(a), s.c);
                if (!(v < TWO53)) throw new Error("finite power too large");
                f = nat(v);
              } else {
                if (s.c > 64) throw new Error("exponent too large to expand");
                f = nat(1);
                for (let i = 0; i < s.c; i++) f = mul(f, a);
              }
            } else {
              const e = lexp(s);
              let x;
              if (isNat(a)) x = isNat(e) ? omegaPow(nat(natVal(e) - 1)) : omegaPow(e);
              else x = mul(lexp(a[0]), omegaPow(e));
              f = omegaPow(x);
              if (s.c > 1) f = omegaPow(mul(lexp(f[0]), nat(s.c)));
            }
            out = mul(out, f);
          }
          return out;
        }
        __name(pow, "pow");
        const isSucc = /* @__PURE__ */ __name((a) => a.length > 0 && isOneTerm(a[a.length - 1]), "isSucc");
        function pred(a) {
          const t = a[a.length - 1];
          return t.c > 1 ? [...a.slice(0, -1), __spreadProps(__spreadValues({}, t), { c: t.c - 1 })] : a.slice(0, -1);
        }
        __name(pred, "pred");
        function fs(a, n) {
          if (!a.length || isSucc(a)) throw new Error("not a limit ordinal");
          const t = a[a.length - 1];
          const rest = t.c > 1 ? [...a.slice(0, -1), __spreadProps(__spreadValues({}, t), { c: t.c - 1 })] : a.slice(0, -1);
          return add(rest, fsTerm(t, n));
        }
        __name(fs, "fs");
        function fsTerm(t, n) {
          const { lam, arg } = t;
          if (isZero(lam)) {
            if (isSucc(arg)) return mulNat(omegaPow(pred(arg)), n);
            return omegaPow(fs(arg, n));
          }
          if (isSucc(lam)) {
            const lp = pred(lam);
            if (isZero(arg)) {
              let x = ZERO;
              for (let i = 0; i <= n; i++) x = phi(lp, x);
              return x;
            }
            if (isSucc(arg)) {
              let x = add(phi(lam, pred(arg)), nat(1));
              for (let i = 0; i < n; i++) x = phi(lp, x);
              return x;
            }
            return phi(lam, fs(arg, n));
          }
          if (isZero(arg)) return phi(fs(lam, n), ZERO);
          if (isSucc(arg)) return phi(fs(lam, n), add(phi(lam, pred(arg)), nat(1)));
          return phi(lam, fs(arg, n));
        }
        __name(fsTerm, "fsTerm");
        const NAMES = ["", "\u03B5", "\u03B6", "\u03B7"];
        const texts = /* @__PURE__ */ new WeakMap();
        function text(a) {
          if (!a.length) return "0";
          if (a.length === 1) return termText(a[0]);
          return a.map(termText).join(" + ");
        }
        __name(text, "text");
        function termText(t) {
          let s = texts.get(t);
          if (s === void 0) texts.set(t, s = writeTerm(t));
          return s;
        }
        __name(termText, "termText");
        function writeTerm(t) {
          if (isOneTerm(t)) return String(t.c);
          let s;
          if (isZero(t.lam)) {
            if (isNat(t.arg) && natVal(t.arg) === 1) s = "\u03C9";
            else s = "\u03C9^" + wrap(t.arg);
          } else if (isNat(t.lam) && natVal(t.lam) <= 3) s = NAMES[natVal(t.lam)] + "_" + index(wrap(t.arg));
          else s = "\u03C6(" + text(t.lam) + ", " + text(t.arg) + ")";
          return t.c === 1 ? s : s + "\xB7" + t.c;
        }
        __name(writeTerm, "writeTerm");
        const index = /* @__PURE__ */ __name((s) => /\^/.test(s) && !/^(?:\(|φ\(.*\)$)/.test(s) ? "(" + s + ")" : s, "index");
        function wrap(a) {
          if (!a.length) return "0";
          const s = text(a);
          return a.length === 1 && (a[0].c === 1 || isOneTerm(a[0])) && !/ /.test(s) ? s : "(" + s + ")";
        }
        __name(wrap, "wrap");
        function html(a, depth = 0) {
          if (depth > 2) {
            const s = text(a);
            return '<span class="flat">' + esc(s.length > 60 ? s.slice(0, 58) + "\u2026" : s) + "</span>";
          }
          if (!a.length) return "0";
          return a.map((t) => {
            if (isOneTerm(t)) return String(t.c);
            let s;
            if (isZero(t.lam)) s = isNat(t.arg) && natVal(t.arg) === 1 ? "\u03C9" : "\u03C9<sup>" + html(t.arg, depth + 1) + "</sup>";
            else if (isNat(t.lam) && natVal(t.lam) <= 3) s = NAMES[natVal(t.lam)] + "<sub>" + html(t.arg, depth + 1) + "</sub>";
            else s = "\u03C6(" + html(t.lam, depth + 1) + ", " + html(t.arg, depth + 1) + ")";
            return t.c === 1 ? s : s + "\xB7" + t.c;
          }).join(" + ");
        }
        __name(html, "html");
        const esc = /* @__PURE__ */ __name((s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), "esc");
        function parse(src) {
          const sub = { "\u2080": "0", "\u2081": "1", "\u2082": "2", "\u2083": "3", "\u2084": "4", "\u2085": "5", "\u2086": "6", "\u2087": "7", "\u2088": "8", "\u2089": "9" };
          const s = String(src).replace(/[₀-₉]/g, (c) => "_" + sub[c]).replace(/_(?=_)/g, "").replace(/\s+/g, "").replace(/·/g, "*").replace(/×/g, "*");
          let p = 0;
          const peek = /* @__PURE__ */ __name(() => s[p], "peek");
          const expect = /* @__PURE__ */ __name((c) => {
            if (s[p] !== c) throw new Error('expected "' + c + '" at ' + p + " in " + s);
            p++;
          }, "expect");
          function sum() {
            let a = prod();
            while (peek() === "+") {
              p++;
              a = add(a, prod());
            }
            return a;
          }
          __name(sum, "sum");
          function prod() {
            let a = power();
            while (peek() === "*") {
              p++;
              a = mul(a, power());
            }
            return a;
          }
          __name(prod, "prod");
          function power() {
            const a = atom();
            if (peek() === "^") {
              p++;
              return pow(a, power());
            }
            return a;
          }
          __name(power, "power");
          function subscript() {
            if (peek() === "_") p++;
            if (peek() === "{") {
              p++;
              const a = sum();
              expect("}");
              return a;
            }
            if (peek() === "(") {
              p++;
              const a = sum();
              expect(")");
              return a;
            }
            const m = s.slice(p).match(/^\d+/);
            if (m) {
              p += m[0].length;
              return nat(+m[0]);
            }
            return atom();
          }
          __name(subscript, "subscript");
          function atom() {
            const rest = s.slice(p);
            let m;
            if (m = rest.match(/^\d+/)) {
              p += m[0].length;
              return nat(+m[0]);
            }
            if (peek() === "(") {
              p++;
              const a = sum();
              expect(")");
              return a;
            }
            if (rest[0] === "\u03C9" || rest[0] === "w") {
              p++;
              return W;
            }
            if (m = rest.match(/^(phi|φ)\(/)) {
              p += m[0].length;
              const a = sum();
              expect(",");
              const b = sum();
              expect(")");
              return phi(a, b);
            }
            if (m = rest.match(/^(eta|η)/)) {
              p += m[0].length;
              return phi(nat(3), subscript());
            }
            if (m = rest.match(/^(e|ε)/)) {
              p += m[0].length;
              return phi(nat(1), subscript());
            }
            if (m = rest.match(/^(z|ζ)/)) {
              p += m[0].length;
              return phi(nat(2), subscript());
            }
            throw new Error('cannot read "' + rest.slice(0, 12) + '"');
          }
          __name(atom, "atom");
          const r = sum();
          if (p !== s.length) throw new Error('unexpected "' + s.slice(p) + '"');
          return r;
        }
        __name(parse, "parse");
        const COLS = M.maxCols || 20;
        const num = /* @__PURE__ */ __name((x) => x instanceof M ? x : M(x), "num");
        const fields = /* @__PURE__ */ __name((v) => ({ sign: v.sign, layer: v.layer, array: v.array.map((r) => r.slice()) }), "fields");
        const mk = /* @__PURE__ */ __name((array) => M.fromObject({ sign: 1, layer: 0, array }), "mk");
        const isBig = /* @__PURE__ */ __name((v) => !v.lt(TWO53), "isBig");
        const small = /* @__PURE__ */ __name((x) => x instanceof M ? x.lt(TWO53) ? x.toNumber() : null : x < TWO53 ? x : null, "small");
        function top(v) {
          if (v.layer > 0) return { kind: "beyond" };
          const a = v.array;
          for (let i = a.length - 1; i >= 1; i--) {
            const row = a[i];
            if (row.length === 2) {
              if (row[0] > 0) return { kind: "finite", level: row[1], count: row[0], array: a };
              continue;
            }
            if (row.length === 3 && row[1] === 0 && row[2] === 1) return { kind: "omega", count: row[0], array: a };
            return { kind: "beyond" };
          }
          const r0 = a[0];
          for (let i = r0.length - 1; i >= 1; i--) if (r0[i] > 0) return { kind: "finite", level: i, count: r0[i], array: a };
          return { kind: "plain", array: a };
        }
        __name(top, "top");
        function applyLevel(v, k, n) {
          const t = top(v);
          if (t.kind === "beyond" || t.kind === "omega") return v;
          if (t.kind === "finite" && t.level > k) return v;
          const a = t.array.map((r) => r.slice());
          if (k < COLS) {
            const r0 = a[0];
            while (r0.length <= k) r0.push(0);
            r0[k] = Math.min(r0[k] + n, Number.MAX_SAFE_INTEGER);
          } else {
            const row = a.find((r, i) => i > 0 && r.length === 2 && r[1] === k);
            if (row) row[0] = Math.min(row[0] + n, Number.MAX_SAFE_INTEGER);
            else a.push([n, k]);
          }
          return mk(a);
        }
        __name(applyLevel, "applyLevel");
        function applyOmega(v) {
          const t = top(v);
          if (t.kind === "beyond") return v;
          const a = t.array.map((r) => r.slice());
          if (t.kind === "omega") a[a.length - 1][0] += 1;
          else a.push([1, 0, 1]);
          return mk(a);
        }
        __name(applyOmega, "applyOmega");
        function peel(v, k) {
          const t = top(v);
          if (t.kind !== "finite" || t.level !== k) return null;
          const a = t.array.map((r) => r.slice());
          if (k < COLS) {
            a[0][k] -= 1;
            while (a[0].length > 1 && !a[0][a[0].length - 1]) a[0].pop();
          } else {
            const i = a.findIndex((r, x) => x > 0 && r.length === 2 && r[1] === k);
            a[i][0] -= 1;
            if (a[i][0] <= 0) a.splice(i, 1);
          }
          return mk(a);
        }
        __name(peel, "peel");
        function floorOf(v) {
          const a = v.array;
          if (a.length < (M.maxRows || 20)) return 0;
          let lo = Infinity;
          for (let i = 1; i < a.length; i++) if (a[i].length === 2 && a[i][1] < lo) lo = a[i][1];
          return lo === Infinity || lo <= COLS ? 0 : lo;
        }
        __name(floorOf, "floorOf");
        function clip(x, floor) {
          if (!floor) return x;
          const a = x.array;
          if (a.length < 2 || !a.some((r, i) => i > 0 && r.length === 2 && r[1] < floor)) return x;
          return mk(a.filter((r, i) => i === 0 || r.length !== 2 || r[1] >= floor).map((r) => r.slice()));
        }
        __name(clip, "clip");
        function forBase(b, opts = {}) {
          if (!(Number.isInteger(b) && b >= 2)) throw new Error("base must be a whole number \u2265 2");
          const B = M(b);
          const EXACT_LEVELS = 2;
          let approx = false;
          function arrow(k, h) {
            if (h instanceof M) {
              const s = small(h);
              if (s === null) return arrowBig(k, h);
              h = s;
            }
            if (k === 1) return B.pow(h);
            if (k === 2) return B.tetr(h);
            if (b === 2 && h === 2) return M(4);
            if (k <= COLS || h === Math.floor(h)) return B.arrow(k)(h);
            return arrowFractional(k, h);
          }
          __name(arrow, "arrow");
          function arrowBig(k, h) {
            if (k === 1) return B.pow(h);
            if (k === 2) return B.tetr(h);
            return applyLevel(h, k, 1);
          }
          __name(arrowBig, "arrowBig");
          function arrowFractional(k, h) {
            if (h < 1) return B.pow(h);
            const rows = [];
            let lvl = k, z = h, budget2 = (M.maxRows || 20) - 2, res = null;
            while (lvl > COLS) {
              const n = Math.floor(z), f = Number((z - n).toPrecision(15));
              if (f === 0 || f === 1) {
                z = n + f;
                break;
              }
              if (n - 1 > 0) rows.push([n - 1, lvl - 1]);
              if (budget2 === 0) {
                res = M(10);
                break;
              }
              z = Math.pow(b, f);
              lvl -= 1;
              budget2--;
            }
            if (res === null) res = B.arrow(lvl)(z);
            if (!rows.length) return res;
            const a = fields(res).array.map((r) => r.slice());
            for (let i = rows.length - 1; i >= 0; i--) a.push(rows[i]);
            return mk(a);
          }
          __name(arrowFractional, "arrowFractional");
          const vkey = /* @__PURE__ */ __name((v) => v.sign + "," + v.layer + ";" + v.array.join(";"), "vkey");
          const hMemo = /* @__PURE__ */ new Map();
          function height(k, v) {
            if (k === 1) {
              const l = v.log(b);
              const s = small(l);
              return s === null ? l : s;
            }
            const key2 = k + "|" + vkey(v);
            if (hMemo.has(key2)) return hMemo.get(key2);
            let r;
            const t = top(v);
            if (t.kind === "beyond" || t.kind === "omega" || t.kind === "finite" && t.level > k) r = v;
            else if (t.kind === "finite" && t.level === k) r = peel(v, k);
            else if (v.lte(1)) r = v.toNumber() - 1;
            else if (b === 10 && M._hyperArgument && v.gte(10) && M._hyperArgument(v, k) !== null) r = M._hyperArgument(v, k);
            else {
              let hi = 1;
              while (hi < TWO53 && arrow(k, hi).lt(v)) hi *= 2;
              let lo = hi / 2 >= 1 ? hi / 2 : 0;
              for (let i = 0; i < 64; i++) {
                const mid = (lo + hi) / 2;
                if (mid === lo || mid === hi) break;
                if (arrow(k, mid).lt(v)) lo = mid;
                else hi = mid;
              }
              r = hi;
            }
            if (r instanceof M) {
              const s = small(r);
              if (s !== null) r = s;
            }
            if (hMemo.size > 5e3) hMemo.clear();
            hMemo.set(key2, r);
            return r;
          }
          __name(height, "height");
          const plus = /* @__PURE__ */ __name((h, n) => {
            if (!(h instanceof M) && !(n instanceof M) && h + n < TWO53) return h + n;
            return num(h).add(num(n));
          }, "plus");
          const gMemo = /* @__PURE__ */ new Map(), baseMemo = /* @__PURE__ */ new Map(), dMemo = /* @__PURE__ */ new Map();
          const key = /* @__PURE__ */ __name((a) => text(a), "key");
          function g(a) {
            let s = M(0);
            for (const t of a) s = s.add(gTerm(t).mul(t.c));
            return s;
          }
          __name(g, "g");
          function level(lam) {
            const L = g(lam);
            const n = small(L);
            return n === null ? { huge: L } : n;
          }
          __name(level, "level");
          function fixedBelow(x, lam) {
            if (!x.length) return null;
            const t = x[0];
            if (cmp(t.lam, lam) > 0) return t;
            return fixedBelow(t.arg, lam);
          }
          __name(fixedBelow, "fixedBelow");
          function diff(x, Z) {
            if (cmpTerm(x[0], Z) === 0) return gTerm(Z).mul(x[0].c - 1).add(g(x.slice(1)));
            return g(x).sub(gTerm(Z));
          }
          __name(diff, "diff");
          const gSeen = /* @__PURE__ */ new WeakMap();
          function gTerm(t) {
            if (isOneTerm(t)) return M(1);
            let r = gSeen.get(t);
            if (r === void 0) gSeen.set(t, r = gFound(t));
            return r;
          }
          __name(gTerm, "gTerm");
          function gFound(t) {
            const k = key(t.c === 1 ? [t] : asOrd(t));
            if (gMemo.has(k)) return gMemo.get(k);
            const L = level(t.lam);
            let r;
            if (typeof L !== "number") {
              const V = applyOmega(L.huge);
              const A = g(t.arg);
              r = A.gt(V) ? A : V;
            } else {
              const Z = fixedBelow(t.arg, t.lam);
              r = Z ? stepN(L, gTerm(Z), diff(t.arg, Z)) : stepN(L, base(L), g(t.arg));
            }
            if (gMemo.size > 5e3) gMemo.clear();
            gMemo.set(k, r);
            return r;
          }
          __name(gFound, "gFound");
          function base(L) {
            if (L === 0) return M(1);
            if (baseMemo.has(L)) return baseMemo.get(L);
            let y;
            if (L === 1) y = B.tetr(b);
            else if (L <= EXACT_LEVELS) {
              y = M(0);
              const b0 = base(L - 1);
              for (let i = 0; i <= b; i++) y = stepN(L - 1, b0, y);
            } else if (L <= 64) {
              y = applyLevel(base(L - 1), L, b);
            } else {
              const a = [fields(base(COLS - 1)).array[0].slice()];
              const keep = (M.maxRows || 20) - 1;
              for (let i = keep - 1; i >= 0; i--) a.push([b, L - i]);
              y = mk(a);
            }
            baseMemo.set(L, y);
            return y;
          }
          __name(base, "base");
          const sMemo = /* @__PURE__ */ new Map();
          function step1(L, E) {
            if (L === 0) return E.mul(b);
            if (L === 1 && b === 10 && E.layer === 0 && (E.array.length > 1 || E.array[0].length > 2 || E.array[0][1] >= 5)) {
              const t = top(E);
              return t.kind === "finite" && t.level > 1 && E.array[0][1] === 0 && E.array[0][0] < TWO53 ? stepOf(L, E) : applyPowers(E, b - 1);
            }
            return stepOf(L, E);
          }
          __name(step1, "step1");
          function applyPowers(E, n) {
            const t = top(E);
            if (t.kind !== "finite" || t.level > 1) return E;
            return applyLevel(E, 1, n);
          }
          __name(applyPowers, "applyPowers");
          function stepOf(L, E) {
            const key2 = L + "|" + vkey(E);
            let r = sMemo.get(key2);
            if (!r) {
              r = stepFull(L, E);
              if (sMemo.size > 3e3) sMemo.clear();
              sMemo.set(key2, r);
            }
            return r;
          }
          __name(stepOf, "stepOf");
          function stepFull(L, E) {
            let N = M(1), y = E;
            for (let k = 0; k < b; k++) {
              y = stepN(L - 1, E, N);
              N = L - 1 === 0 ? E.mul(B.pow(N).sub(1)) : y.sub(E);
              if (N.lte(0)) N = y;
            }
            return y;
          }
          __name(stepFull, "stepFull");
          function dStep(L) {
            if (L > EXACT_LEVELS) return b - 1;
            if (dMemo.has(L)) return dMemo.get(L);
            let e = base(L), h0 = height(L + 1, e), d = NaN;
            for (let i = 0; i < 3; i++) {
              const e2 = step1(L, e), h1 = height(L + 1, e2);
              if (typeof h0 === "number" && typeof h1 === "number" && h1 > h0) d = h1 - h0;
              e = e2;
              h0 = h1;
            }
            if (!(d > 0)) d = b - 1;
            dMemo.set(L, d);
            return d;
          }
          __name(dStep, "dStep");
          const EXACT_STEPS = 32;
          function stepN(L, E, N) {
            N = num(N);
            if (N.lte(0)) return E;
            if (L === 0) return E.mul(B.pow(N));
            const n = small(N);
            if (L <= EXACT_LEVELS) {
              if (n !== null && n <= EXACT_STEPS) {
                let e = E;
                for (let i = 0; i < n; i++) e = step1(L, e);
                return e;
              }
              approx = true;
              const h = height(L + 1, E);
              return arrow(L + 1, plus(h, N.mul(dStep(L))));
            }
            const t = top(E);
            const more = n !== null && n * (b - 1) < TWO53 ? n * (b - 1) : null;
            if (more !== null && isBig(E) && (t.kind === "plain" || t.kind === "finite" && t.level <= L)) return applyLevel(E, L, more);
            return arrow(L + 1, plus(height(L + 1, E), more !== null ? more : N.mul(b - 1)));
          }
          __name(stepN, "stepN");
          function maxN(L, E, v, cl) {
            cl = cl || ((x) => x);
            if (cl(E).gt(v)) return null;
            if (L === 0) {
              let n = v.div(E).log(b).floor();
              if (n.lt(0)) n = M(0);
              if (n.lt(TWO53)) {
                let k = n.toNumber();
                for (let i = 0; i < 3 && k > 0 && E.mul(B.pow(k)).gt(v); i++) k--;
                for (let i = 0; i < 3; i++) {
                  const a1 = E.mul(B.pow(k + 1));
                  if (a1.lte(v) && !a1.eq(E.mul(B.pow(k)))) k++;
                  else break;
                }
                return M(k);
              }
              return n;
            }
            if (L <= EXACT_LEVELS) {
              let e = E, i = 0;
              for (; i < EXACT_STEPS; i++) {
                const e2 = step1(L, e);
                if (e2.gt(v)) return M(i);
                if (e2.eq(e)) break;
                e = e2;
              }
              approx = true;
              const hv2 = height(L + 1, v), hE2 = height(L + 1, E);
              let n;
              if (typeof hE2 === "number") n = num(hv2).sub(hE2).div(dStep(L)).floor();
              else if (num(hv2).gt(num(hE2))) n = num(hv2).div(dStep(L)).floor();
              else n = M(i);
              return n.lt(i) ? M(i) : n;
            }
            const hv = height(L + 1, v), hE = height(L + 1, E);
            if (typeof hv === "number" && typeof hE === "number") {
              let n = Math.max(0, Math.floor((hv - hE) / (b - 1) + 1e-9));
              for (let i = 0; i < 4 && n > 0 && cl(stepN(L, E, n)).gt(v); i++) n--;
              for (let i = 0; i < 4 && cl(stepN(L, E, n + 1)).lte(v) && !stepN(L, E, n + 1).eq(stepN(L, E, n)); i++) n++;
              return M(n);
            }
            if (typeof hE === "number") return num(hv).div(b - 1).floor();
            return num(hv).gt(cl(num(hE))) ? num(hv).div(b - 1).floor() : M(0);
          }
          __name(maxN, "maxN");
          function maxOrdInt(n) {
            n = Math.floor(n);
            if (n < b) return nat(n);
            let k = Math.floor(Math.log(n) / Math.log(b));
            while (Math.pow(b, k) > n) k--;
            while (Math.pow(b, k + 1) <= n) k++;
            const pk = Math.pow(b, k);
            const c = Math.floor(n / pk);
            return add(mulNat(omegaPow(maxOrdInt(k)), c), maxOrdInt(n - c * pk));
          }
          __name(maxOrdInt, "maxOrdInt");
          const MAX_DEPTH = 200;
          let budget = 0, deadline = 0, lastTrunc = false, cuts = 0;
          let floor = 0;
          const ordMemo = /* @__PURE__ */ new Map();
          let limitValue = null;
          function limit() {
            if (limitValue) return limitValue;
            let x = ZERO;
            for (let i = 0; i <= b; i++) x = phi(x, ZERO);
            return limitValue = g(x);
          }
          __name(limit, "limit");
          function maxOrd(v, opt = {}) {
            v = num(v).floor();
            const depth = opt.depth || 0, trace = opt.trace || null;
            const maxTerms = opt.maxTerms || (depth === 0 ? 6 : depth === 1 ? 3 : depth === 2 ? 2 : 1);
            if (v.lt(1)) return { ord: ZERO, trunc: false };
            if (v.lt(TWO53) && v.lt(base(1))) return { ord: maxOrdInt(v.toNumber()), trunc: false };
            if (depth > MAX_DEPTH || budget <= 0) {
              cuts++;
              return { ord: ZERO, trunc: true };
            }
            const mkey = vkey(v) + "|" + maxTerms;
            if (!trace && ordMemo.has(mkey)) return ordMemo.get(mkey);
            const cuts0 = cuts;
            const res = maxOrdBody(v, depth, maxTerms, trace);
            if (ordMemo.size > 5e3) ordMemo.clear();
            if (!trace && cuts === cuts0) ordMemo.set(mkey, res);
            return res;
          }
          __name(maxOrd, "maxOrd");
          function maxOrdBody(v, depth, maxTerms, trace) {
            let out = ZERO, rem = v, trunc = false;
            for (let termNo = 0; termNo < maxTerms && rem.gte(1); termNo++) {
              if (rem.lt(TWO53) && rem.lt(base(1))) {
                out = add(out, maxOrdInt(rem.toNumber()));
                rem = M(0);
                break;
              }
              lastTrunc = false;
              const t = bestTerm(rem, depth, trace);
              if (lastTrunc) {
                out = add(out, asOrd(t));
                trunc = true;
                rem = M(0);
                if (trace && depth === 0) trace.push({ term: text(asOrd(t)), html: html(asOrd(t)), coef: 1, g: gTerm(t), remainder: null });
                break;
              }
              const G = gTerm(t);
              let c = rem.div(G).floor();
              if (c.lt(1)) c = M(1);
              const cn = c.lt(TWO53) ? c.toNumber() : 1;
              const used = G.mul(cn);
              const r2 = rem.sub(used);
              out = add(out, mulNat(asOrd(t), cn));
              if (trace && depth === 0) trace.push({ term: text(asOrd(t)), html: html(asOrd(t)), coef: cn, g: G, remainder: r2.gt(0) ? r2 : M(0) });
              if (r2.lte(0) || v.gt(TWO53) && r2.div(v).lt(1e-14)) {
                trunc = v.gt(TWO53) && !r2.eq(0);
                rem = M(0);
                break;
              }
              rem = r2;
            }
            if (rem.gte(1)) trunc = true;
            return { ord: out, trunc };
          }
          __name(maxOrdBody, "maxOrdBody");
          function bestTerm(v, depth, trace) {
            budget--;
            if (Date.now() > deadline) budget = 0;
            const t = top(v);
            if (t.kind === "beyond" || !(v.lt(base(1)) || v.lt(limit()))) throw new Error("value is at or above g(\u0393\u2080) at base " + b + ": past the binary Veblen notation");
            if (t.kind === "omega") {
              const a = t.array.map((r) => r.slice());
              if (t.count > 1) a[a.length - 1][0] -= 1;
              else a.pop();
              const sub = maxOrd(mk(a), { depth: depth + 1 });
              lastTrunc = true;
              return phiTerm(sub.ord, ZERO);
            }
            const fl = floor && t.kind === "finite" && t.level >= floor ? floor : 0;
            const cl = /* @__PURE__ */ __name((x) => clip(x, fl), "cl");
            let Lmax = t.kind === "finite" ? t.level + 1 : 1;
            while (Lmax > 0 && cl(base(Lmax)).gt(v)) Lmax--;
            let Z = null;
            const lowest = Math.min(Lmax, Math.max(0, fl, Lmax - (M.maxRows || 20) - 2));
            for (let L = Lmax; L >= lowest; L--) {
              if (Z && Date.now() > deadline) {
                lastTrunc = true;
                budget = 0;
                cuts++;
                return Z;
              }
              const lam = maxOrdInt(L);
              const N = Z ? maxN(L, gTerm(Z), v, cl) : maxN(L, base(L), v, cl);
              let sub = { ord: ZERO, trunc: false };
              if (N && N.gt(0)) sub = maxOrd(N, { depth: depth + 1 });
              const arg = Z ? add(asOrd(Z), sub.ord) : sub.ord;
              Z = phiTerm(lam, arg);
              if (sub.trunc) {
                lastTrunc = true;
                return Z;
              }
            }
            lastTrunc = lowest > 0;
            return Z;
          }
          __name(bestTerm, "bestTerm");
          function walk(a, steps = 12) {
            const out = [];
            let x = a;
            for (let i = 0; i < steps && x.length; i++) {
              out.push({ ord: text(x), kind: isSucc(x) ? "successor: \u22121" : "limit: take [" + b + "]" });
              x = isSucc(x) ? pred(x) : fs(x, b);
            }
            if (!x.length) out.push({ ord: "0", kind: "done" });
            return out;
          }
          __name(walk, "walk");
          function explain(a) {
            const lines = [];
            for (const t of a) {
              if (isOneTerm(t)) {
                lines.push(t.c + " contributes " + t.c);
                continue;
              }
              const L = level(t.lam), name = text(asOrd(t));
              const times = t.c > 1 ? ", times " + t.c : "";
              if (typeof L !== "number") {
                lines.push(name + ": the level g(" + text(t.lam) + ") is beyond 2^53, so the value is the \u03C9-level row on it, 10{\u03C9}(level)" + times);
                continue;
              }
              const Z = fixedBelow(t.arg, t.lam);
              const how = L > EXACT_LEVELS ? " (each step = " + (b - 1) + " more applications of " + b + "{" + L + "})" : "";
              if (Z) lines.push(name + ": level L = g(" + text(t.lam) + ") = " + L + "; largest fixed point below the argument Z = " + text(asOrd(Z)) + "; N = g(" + text(t.arg) + ") \u2212 g(Z); value = S_" + L + "^N(g(Z))" + how + times);
              else lines.push(name + ": level L = " + L + "; no fixed point below " + text(t.arg) + "; N = g(" + text(t.arg) + "); value = S_" + L + "^N(base(" + L + "))" + how + times);
            }
            return lines;
          }
          __name(explain, "explain");
          return {
            b,
            g: /* @__PURE__ */ __name((a) => {
              approx = false;
              const r = g(a);
              return { value: r, approx };
            }, "g"),
            gTerm,
            base,
            stepN,
            maxN,
            arrow,
            height,
            level,
            limit,
            maxOrd: /* @__PURE__ */ __name((v, opt) => {
              approx = false;
              budget = opt && opt.budget || 300;
              deadline = Date.now() + (opt && opt.ms || 1200);
              floor = floorOf(num(v));
              const r = maxOrd(v, opt);
              r.approx = approx;
              r.budgetHit = budget <= 0;
              return r;
            }, "maxOrd"),
            maxOrdInt,
            walk,
            explain
          };
        }
        __name(forBase, "forBase");
        return { ZERO, nat, W, phi, omegaPow, add, mul, pow, cmp, fs, isSucc, pred, text, html, parse, forBase, top, fields, applyLevel, applyOmega };
      }, "makeSGHEngine"));
    }
  });

  // sgh/veblen.js
  var require_veblen = __commonJS({
    "sgh/veblen.js"(exports, module) {
      (function(root, factory) {
        if (typeof module === "object" && module.exports) module.exports = factory;
        else root.makeSGHVeblen = factory;
      })(typeof self !== "undefined" ? self : exports, /* @__PURE__ */ __name(function makeSGHVeblen2(M, engineFactory) {
        "use strict";
        const makeEngine = engineFactory || (typeof module === "object" && module.exports ? require_engine() : makeSGHEngine);
        const E = makeEngine(M);
        const TWO53 = 9007199254740992;
        const ZERO = Object.freeze([]);
        const nat = /* @__PURE__ */ __name((n) => n <= 0 ? ZERO : [{ lam: ZERO, arg: ZERO, c: n }], "nat");
        const isZero = /* @__PURE__ */ __name((a) => a.length === 0, "isZero");
        const hasHi = /* @__PURE__ */ __name((t) => !!(t.hi && t.hi.length), "hasHi");
        const hasTf = /* @__PURE__ */ __name((t) => !!(t.tf && t.tf.length), "hasTf");
        const isOneTerm = /* @__PURE__ */ __name((t) => isZero(t.lam) && !hasHi(t) && !hasTf(t) && isZero(t.arg), "isOneTerm");
        const asOrd = /* @__PURE__ */ __name((t) => [Object.assign({}, t, { c: 1 })], "asOrd");
        const isNat = /* @__PURE__ */ __name((a) => a.length === 0 || a.length === 1 && isOneTerm(a[0]), "isNat");
        const natVal = /* @__PURE__ */ __name((a) => a.length ? a[0].c : 0, "natVal");
        const width = /* @__PURE__ */ __name((t) => 1 + (t.hi ? t.hi.length : 0), "width");
        const at = /* @__PURE__ */ __name((t, i) => i === 0 ? t.lam : t.hi && t.hi[i - 1] || ZERO, "at");
        const levelArgs = /* @__PURE__ */ __name((t) => {
          const out = [];
          for (let i = 0; i < width(t); i++) out.push(at(t, i));
          return out;
        }, "levelArgs");
        function cmp(a, b) {
          if (a === b) return 0;
          const n = Math.min(a.length, b.length);
          for (let i = 0; i < n; i++) {
            const c = cmpTerm(a[i], b[i]);
            if (c) return c;
            if (a[i].c !== b[i].c) return a[i].c < b[i].c ? -1 : 1;
          }
          return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
        }
        __name(cmp, "cmp");
        const keyCmp = /* @__PURE__ */ __name((x, y) => {
          const nx = typeof x === "number", ny = typeof y === "number";
          if (nx && ny) return x < y ? -1 : x > y ? 1 : 0;
          if (nx) return -1;
          if (ny) return 1;
          return cmp(x, y);
        }, "keyCmp");
        function slots(t) {
          const out = [];
          if (t.tf) for (const s of t.tf) out.push([s.p, s.a]);
          for (let i = width(t) - 1; i >= 0; i--) {
            const a = at(t, i);
            if (!isZero(a)) out.push([i, a]);
          }
          return out;
        }
        __name(slots, "slots");
        function firstDiff(s, t) {
          const S = slots(s), T = slots(t);
          let i = 0, j = 0;
          while (i < S.length || j < T.length) {
            const k = i >= S.length ? -1 : j >= T.length ? 1 : keyCmp(S[i][0], T[j][0]);
            if (k > 0) return { key: S[i][0], c: 1 };
            if (k < 0) return { key: T[j][0], c: -1 };
            const c = cmp(S[i][1], T[j][1]);
            if (c) return { key: S[i][0], c };
            i++;
            j++;
          }
          return null;
        }
        __name(firstDiff, "firstDiff");
        function cmpTerm(s, t) {
          if (s === t) return 0;
          const d = firstDiff(s, t);
          if (!d) return cmp(s.arg, t.arg);
          return d.c < 0 ? belowAll(s, d.key, t) : -belowAll(t, d.key, s);
        }
        __name(cmpTerm, "cmpTerm");
        function belowAll(s, key, t) {
          const T = asOrd(t);
          const lower = slots(s).filter((x) => keyCmp(x[0], key) < 0).map((x) => x[1]);
          lower.push(s.arg);
          for (let k = 0; k < lower.length; k++) {
            const c = cmp(lower[k], T);
            if (c > 0) return 1;
            if (c === 0) {
              for (let m = k + 1; m < lower.length; m++) if (!isZero(lower[m])) return 1;
              return 0;
            }
          }
          return -1;
        }
        __name(belowAll, "belowAll");
        function levelAbove(u, v) {
          const d = firstDiff(u, v);
          return d && d.c > 0 ? d.key : null;
        }
        __name(levelAbove, "levelAbove");
        function isFixedOf(z, t) {
          const K = levelAbove(z, t);
          if (K === null) return false;
          const Z = asOrd(z);
          for (const [k, a] of slots(t)) if (keyCmp(k, K) < 0 && cmp(a, Z) >= 0) return false;
          return true;
        }
        __name(isFixedOf, "isFixedOf");
        function phiTerm(args, arg, tf) {
          args = args.slice();
          const high = [];
          for (const s of tf || []) {
            if (isZero(s.a)) continue;
            if (isNat(s.p)) {
              const q = natVal(s.p);
              if (q < 1) throw new Error("position 0 is the last argument");
              if (args[q - 1] && !isZero(args[q - 1])) throw new Error("position " + q + " is given twice");
              args[q - 1] = s.a;
            } else high.push({ p: s.p, a: s.a });
          }
          for (let i = 0; i < args.length; i++) if (!args[i]) args[i] = ZERO;
          high.sort((x, y) => cmp(y.p, x.p));
          for (let i = 1; i < high.length; i++) if (cmp(high[i - 1].p, high[i].p) === 0) throw new Error("position " + text(high[i].p) + " is given twice");
          let n = args.length;
          while (n > 1 && isZero(args[n - 1])) n--;
          const t = { lam: args[0] || ZERO, hi: n > 1 ? args.slice(1, n) : void 0, arg: arg || ZERO, c: 1 };
          if (high.length) t.tf = high;
          if (t.arg.length === 1 && t.arg[0].c === 1 && isFixedOf(t.arg[0], t)) return t.arg[0];
          if (isZero(t.arg)) {
            const S = slots(t);
            if (S.length) {
              const [j, a] = S[S.length - 1];
              if (a.length === 1 && a[0].c === 1 && !isOneTerm(a[0])) {
                const z = a[0], K = levelAbove(z, t);
                if (K !== null && keyCmp(K, j) > 0) {
                  let ok = true;
                  for (const [m, x] of S) if (keyCmp(m, j) > 0 && keyCmp(m, K) < 0 && cmp(x, asOrd(z)) >= 0) ok = false;
                  if (ok) return z;
                }
              }
            }
          }
          return t;
        }
        __name(phiTerm, "phiTerm");
        const phi = /* @__PURE__ */ __name((...xs) => [phiTerm(xs.slice(0, -1).reverse(), xs[xs.length - 1])], "phi");
        const omegaPow = /* @__PURE__ */ __name((e) => [phiTerm([ZERO], e)], "omegaPow");
        const W = omegaPow(nat(1));
        function add(a, b) {
          if (!b.length) return a;
          if (!a.length) return b;
          const t0 = b[0], out = [];
          for (const t of a) {
            const c = cmpTerm(t, t0);
            if (c > 0) out.push(t);
            else if (c === 0) {
              out.push(Object.assign({}, t0, { c: t.c + t0.c }));
              return out.concat(b.slice(1));
            } else break;
          }
          return out.concat(b);
        }
        __name(add, "add");
        const isOmegaPower = /* @__PURE__ */ __name((t) => isZero(t.lam) && !hasHi(t) && !hasTf(t), "isOmegaPower");
        const lexp = /* @__PURE__ */ __name((t) => isOmegaPower(t) ? t.arg : asOrd(t), "lexp");
        function mulNat(a, n) {
          if (n <= 0 || !a.length) return ZERO;
          return [Object.assign({}, a[0], { c: a[0].c * n }), ...a.slice(1)];
        }
        __name(mulNat, "mulNat");
        function mul(a, b) {
          if (!a.length || !b.length) return ZERO;
          let out = ZERO;
          for (const s of b) {
            if (isOneTerm(s)) out = add(out, mulNat(a, s.c));
            else out = add(out, mulNat(omegaPow(add(lexp(a[0]), lexp(s))), s.c));
          }
          return out;
        }
        __name(mul, "mul");
        function pow(a, b) {
          if (!b.length) return nat(1);
          if (!a.length) return ZERO;
          if (isNat(a) && natVal(a) === 1) return nat(1);
          let out = nat(1);
          for (const s of b) {
            let f;
            if (isOneTerm(s)) {
              if (isNat(a)) {
                const v = Math.pow(natVal(a), s.c);
                if (!(v < TWO53)) throw new Error("finite power too large");
                f = nat(v);
              } else {
                if (s.c > 64) throw new Error("exponent too large to expand");
                f = nat(1);
                for (let i = 0; i < s.c; i++) f = mul(f, a);
              }
            } else {
              const e = lexp(s);
              let x;
              if (isNat(a)) x = isNat(e) ? omegaPow(nat(natVal(e) - 1)) : omegaPow(e);
              else x = mul(lexp(a[0]), omegaPow(e));
              f = omegaPow(x);
              if (s.c > 1) f = omegaPow(mul(lexp(f[0]), nat(s.c)));
            }
            out = mul(out, f);
          }
          return out;
        }
        __name(pow, "pow");
        const isSucc = /* @__PURE__ */ __name((a) => a.length > 0 && isOneTerm(a[a.length - 1]), "isSucc");
        function isBinary(a) {
          for (const t of a) {
            if (hasHi(t) || hasTf(t)) return false;
            if (!isBinary(t.lam) || !isBinary(t.arg)) return false;
          }
          return true;
        }
        __name(isBinary, "isBinary");
        const NAMES = ["", "\u03B5", "\u03B6", "\u03B7"];
        const isGamma = /* @__PURE__ */ __name((t) => !hasTf(t) && hasHi(t) && t.hi.length === 1 && isNat(t.hi[0]) && natVal(t.hi[0]) === 1 && isZero(t.lam), "isGamma");
        function text(a) {
          if (!a.length) return "0";
          return a.map((t) => {
            if (isOneTerm(t)) return String(t.c);
            let s;
            if (isGamma(t)) s = "\u0393_" + index(wrap(t.arg));
            else if (atForm(t)) s = "\u03C6(" + atParts(t, wrap).join(", ") + ")";
            else if (hasHi(t)) s = "\u03C6(" + levelArgs(t).reverse().map(text).join(", ") + ", " + text(t.arg) + ")";
            else if (isZero(t.lam)) s = isNat(t.arg) && natVal(t.arg) === 1 ? "\u03C9" : "\u03C9^" + wrap(t.arg);
            else if (isNat(t.lam) && natVal(t.lam) <= 3) s = NAMES[natVal(t.lam)] + "_" + index(wrap(t.arg));
            else s = "\u03C6(" + text(t.lam) + ", " + text(t.arg) + ")";
            return t.c === 1 ? s : s + "\xB7" + t.c;
          }).join(" + ");
        }
        __name(text, "text");
        const atForm = /* @__PURE__ */ __name((t) => hasTf(t) || width(t) >= 7 && slots(t).length <= 2, "atForm");
        function atParts(t, w) {
          const parts = slots(t).map(([k, a]) => w(a) + "@" + (typeof k === "number" ? String(k + 1) : w(k)));
          if (!isZero(t.arg)) parts.push(w(t.arg) + "@0");
          return parts;
        }
        __name(atParts, "atParts");
        const index = /* @__PURE__ */ __name((s) => /\^/.test(s) && !/^(?:\(|φ\(.*\)$)/.test(s) ? "(" + s + ")" : s, "index");
        function wrap(a) {
          if (!a.length) return "0";
          const s = text(a);
          return a.length === 1 && (a[0].c === 1 || isOneTerm(a[0])) && !/[ ,]/.test(s) ? s : "(" + s + ")";
        }
        __name(wrap, "wrap");
        function largestFixed(t) {
          let best = null;
          const look = /* @__PURE__ */ __name((a) => a.forEach((u) => {
            if (isOneTerm(u)) return;
            if (levelAbove(u, t) !== null && (best === null || cmpTerm(u, best) > 0)) best = u;
            look(u.arg);
            for (const s of slots(u)) look(s[1]);
          }), "look");
          look(t.arg);
          for (const s of slots(t)) look(s[1]);
          return best;
        }
        __name(largestFixed, "largestFixed");
        function psiArgument(t) {
          const level = slots(t), Z = largestFixed(t);
          let big = [], count = t.arg;
          if (Z !== null) {
            big = psiArgument(Z).big;
            const first = count[0], start = cmpTerm(phiTerm(levelArgs(t), ZERO, t.tf), Z);
            if (start > 0) count = add(nat(1), count);
            else if (start < 0 && first && cmpTerm(first, Z) === 0) count = first.c > 1 ? [Object.assign({}, first, { c: first.c - 1 }), ...count.slice(1)] : count.slice(1);
          } else if (level.length) count = add(nat(1), count);
          if (!level.length) return { big, rest: count };
          return { big: count.length ? big.concat([{ level, c: count }]) : big, rest: ZERO };
        }
        __name(psiArgument, "psiArgument");
        function fromPsi(A) {
          let Z = null;
          for (const b of A.big) {
            if (b.e.big.some((x) => x.e.big.length)) throw Object.assign(new Error("\u03C8 of this argument is past the large Veblen ordinal"), { psi: A });
            const tf = b.e.big.map((x) => ({ p: x.e.rest.length && !isNat(x.e.rest) ? x.e.rest : add(x.e.rest, nat(1)), a: x.c }));
            if (b.e.rest.length) tf.push({ p: nat(1), a: b.e.rest });
            const start = Z === null ? 1 : cmpTerm(phiTerm([], ZERO, tf), Z);
            Z = phiTerm([], start > 0 ? isNat(b.c) ? nat(natVal(b.c) - 1) : b.c : start < 0 ? add(asOrd(Z), b.c) : b.c, tf);
          }
          return Z !== null && !A.rest.length ? Z : phiTerm([ZERO], Z === null ? A.rest : add(asOrd(Z), A.rest));
        }
        __name(fromPsi, "fromPsi");
        const bigOf = /* @__PURE__ */ __name((rest) => ({ big: [], rest }), "bigOf");
        function cmpBig(A, B) {
          for (let i = 0; i < Math.max(A.big.length, B.big.length); i++) {
            if (!A.big[i] || !B.big[i]) return A.big[i] ? 1 : -1;
            const c = cmpBig(A.big[i].e, B.big[i].e) || cmp(A.big[i].c, B.big[i].c);
            if (c) return c;
          }
          return cmp(A.rest, B.rest);
        }
        __name(cmpBig, "cmpBig");
        function addBig(A, B) {
          if (!B.big.length) return { big: A.big, rest: add(A.rest, B.rest) };
          const e = B.big[0].e, same = A.big.find((x) => cmpBig(x.e, e) === 0), over = A.big.filter((x) => cmpBig(x.e, e) > 0);
          return { big: over.concat([{ e, c: same ? add(same.c, B.big[0].c) : B.big[0].c }], B.big.slice(1)), rest: B.rest };
        }
        __name(addBig, "addBig");
        const PLAIN = { "\u03C6": "phi", "\u03C8": "psi", "\u03C9": "w", "\u03A9": "W", "\u03B5": "e", "\u03B6": "z", "\u03B7": "eta", "\u0393": "G", "\xB7": "*", "\u2026": "...", "\u221E": "Infinity", "\u2080": "_0" };
        const plain = /* @__PURE__ */ __name((s) => String(s).replace(/[φψωΩεζηΓ·…∞₀]/g, (c) => PLAIN[c]), "plain");
        function cmpLevel(s, t) {
          for (let i = 0; i < Math.max(s.length, t.length); i++) {
            if (!s[i] || !t[i]) return s[i] ? 1 : -1;
            const c = keyCmp(s[i][0], t[i][0]) || cmp(s[i][1], t[i][1]);
            if (c) return c;
          }
          return 0;
        }
        __name(cmpLevel, "cmpLevel");
        function cmpPsi(A, B) {
          for (let i = 0; i < Math.max(A.big.length, B.big.length); i++) {
            if (!A.big[i] || !B.big[i]) return A.big[i] ? 1 : -1;
            const c = cmpLevel(A.big[i].level, B.big[i].level) || cmp(A.big[i].c, B.big[i].c);
            if (c) return c;
          }
          return cmp(A.rest, B.rest);
        }
        __name(cmpPsi, "cmpPsi");
        const plainOmega = /* @__PURE__ */ __name((a) => a.every((t) => !slots(t).length && plainOmega(t.arg)), "plainOmega");
        function psiText(a, outer, room = 1500) {
          if (!a.length) return "0";
          if (room <= 0) return "\u2026";
          if (!outer && plainOmega(a)) return text(a);
          return a.map((t) => {
            if (isOneTerm(t)) return String(t.c);
            const s = !outer && plainOmega([t]) ? text(asOrd(t)) : "\u03C8(" + psiArgumentText(psiArgument(t), room - 3) + ")";
            return t.c === 1 ? s : s + "\xB7" + t.c;
          }).join(" + ");
        }
        __name(psiText, "psiText");
        const psiWrap = /* @__PURE__ */ __name((s) => /^(?:[^ +·^,@()]+|ψ\([^()]*\))$/.test(s) ? s : "(" + s + ")", "psiWrap");
        function psiArgumentText(A, room) {
          const parts = [], left = /* @__PURE__ */ __name(() => room - parts.reduce((n, s) => n + s.length, 0), "left");
          for (const b of A.big) {
            const level = b.level.map(([k, d]) => {
              const digit = psiText(d, false, left()), key = typeof k === "number" ? String(k) : psiText(k, false, left());
              if (key === "0") return digit;
              const base2 = key === "1" ? "\u03A9" : "\u03A9^" + psiWrap(key);
              return digit === "1" ? base2 : base2 + "\xB7" + psiWrap(digit);
            }).join(" + ");
            const c = psiText(b.c, false, left()), base = level === "1" ? "\u03A9" : "\u03A9^" + psiWrap(level);
            parts.push(c === "1" ? base : base + "\xB7" + psiWrap(c));
          }
          if (A.rest.length || !parts.length) parts.push(psiText(A.rest, false, left()));
          return parts.join(" + ");
        }
        __name(psiArgumentText, "psiArgumentText");
        const esc = /* @__PURE__ */ __name((s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), "esc");
        function html(a, depth = 0) {
          if (depth > 2) {
            const s = text(a);
            return '<span class="flat">' + esc(s.length > 60 ? s.slice(0, 58) + "\u2026" : s) + "</span>";
          }
          if (!a.length) return "0";
          return a.map((t) => {
            if (isOneTerm(t)) return String(t.c);
            let s;
            if (isGamma(t)) s = "\u0393<sub>" + html(t.arg, depth + 1) + "</sub>";
            else if (atForm(t)) s = "\u03C6(" + atParts(t, (x) => /[ ,]/.test(text(x)) ? "(" + html(x, depth + 1) + ")" : html(x, depth + 1)).join(", ") + ")";
            else if (hasHi(t)) s = "\u03C6(" + levelArgs(t).reverse().map((x) => html(x, depth + 1)).join(", ") + ", " + html(t.arg, depth + 1) + ")";
            else if (isZero(t.lam)) s = isNat(t.arg) && natVal(t.arg) === 1 ? "\u03C9" : "\u03C9<sup>" + html(t.arg, depth + 1) + "</sup>";
            else if (isNat(t.lam) && natVal(t.lam) <= 3) s = NAMES[natVal(t.lam)] + "<sub>" + html(t.arg, depth + 1) + "</sub>";
            else s = "\u03C6(" + html(t.lam, depth + 1) + ", " + html(t.arg, depth + 1) + ")";
            return t.c === 1 ? s : s + "\xB7" + t.c;
          }).join(" + ");
        }
        __name(html, "html");
        function parse(src) {
          const sub = { "\u2080": "0", "\u2081": "1", "\u2082": "2", "\u2083": "3", "\u2084": "4", "\u2085": "5", "\u2086": "6", "\u2087": "7", "\u2088": "8", "\u2089": "9" };
          const s = String(src).replace(/[₀-₉]/g, (c) => "_" + sub[c]).replace(/_(?=_)/g, "").replace(/\s+/g, "").replace(/·/g, "*").replace(/×/g, "*");
          let p = 0;
          const peek = /* @__PURE__ */ __name(() => s[p], "peek");
          const expect = /* @__PURE__ */ __name((c) => {
            if (s[p] !== c) throw new Error('expected "' + c + '" at ' + p + " in " + s);
            p++;
          }, "expect");
          function sum() {
            let a = prod();
            while (peek() === "+") {
              p++;
              a = add(a, prod());
            }
            return a;
          }
          __name(sum, "sum");
          function prod() {
            let a = power();
            while (peek() === "*") {
              p++;
              a = mul(a, power());
            }
            return a;
          }
          __name(prod, "prod");
          function power() {
            const a = atom();
            if (peek() === "^") {
              p++;
              return pow(a, power());
            }
            return a;
          }
          __name(power, "power");
          function subscript() {
            if (peek() === "_") p++;
            if (peek() === "{") {
              p++;
              const a = sum();
              expect("}");
              return a;
            }
            if (peek() === "(") {
              p++;
              const a = sum();
              expect(")");
              return a;
            }
            const m = s.slice(p).match(/^\d+/);
            if (m) {
              p += m[0].length;
              return nat(+m[0]);
            }
            return atom();
          }
          __name(subscript, "subscript");
          function position() {
            if (peek() === "(") {
              let d = 0;
              for (let q = p; q < s.length; q++) {
                if (s[q] === "(") d++;
                else if (s[q] === ")") {
                  if (--d === 0) break;
                } else if (d === 1 && (s[q] === "," || s[q] === "@")) throw new Error("a position such as (1,0) is the large Veblen ordinal or more; this notation stops below it (sgh/inverse.js names those levels)");
              }
            }
            return sum();
          }
          __name(position, "position");
          function bigSum() {
            let a = bigProduct();
            while (peek() === "+") {
              p++;
              a = addBig(a, bigProduct());
            }
            return a;
          }
          __name(bigSum, "bigSum");
          function bigProduct() {
            let a = bigPower();
            while (peek() === "*") {
              p++;
              const b = bigPower();
              if (!a.big.length && !b.big.length) {
                a = bigOf(mul(a.rest, b.rest));
                continue;
              }
              if (b.big.length || a.big.length !== 1 || a.rest.length) throw new Error("inside \u03C8, write a product as \u03A9^a\xB7c with c below \u03A9");
              a = b.rest.length ? { big: [{ e: a.big[0].e, c: mul(a.big[0].c, b.rest) }], rest: ZERO } : bigOf(ZERO);
            }
            return a;
          }
          __name(bigProduct, "bigProduct");
          function bigPower() {
            const m = s.slice(p).match(/^\((?:Ω|W|Omega)\^\)\^(\d+)/);
            if (m) {
              p += m[0].length;
              let a2 = bigAtom(), n = Number(m[1]);
              if (n > 64) throw Object.assign(new Error("\u03C8 of this argument is past the large Veblen ordinal"), { psi: { big: [{ e: a2, c: nat(1) }], rest: ZERO, more: n - 1 } });
              for (; n > 0; n--) a2 = { big: [{ e: a2, c: nat(1) }], rest: ZERO };
              return a2;
            }
            const a = bigAtom();
            if (peek() !== "^") return a;
            p++;
            const e = bigPower();
            if (!a.big.length && !e.big.length) return bigOf(pow(a.rest, e.rest));
            if (a.big.length !== 1 || a.rest.length || cmp(a.big[0].c, nat(1)) !== 0 || cmpBig(a.big[0].e, bigOf(nat(1))) !== 0) throw new Error("inside \u03C8 only \u03A9 itself takes a power: \u03A9^a");
            return e.big.length || e.rest.length ? { big: [{ e, c: nat(1) }], rest: ZERO } : bigOf(nat(1));
          }
          __name(bigPower, "bigPower");
          function bigAtom() {
            const m = s.slice(p).match(/^(Ω|W|Omega)/);
            if (m) {
              p += m[0].length;
              return { big: [{ e: bigOf(nat(1)), c: nat(1) }], rest: ZERO };
            }
            if (peek() === "(") {
              p++;
              const a = bigSum();
              expect(")");
              return a;
            }
            return bigOf(atom());
          }
          __name(bigAtom, "bigAtom");
          function atom() {
            const rest = s.slice(p);
            let m;
            if (m = rest.match(/^\d+/)) {
              p += m[0].length;
              return nat(+m[0]);
            }
            if (peek() === "(") {
              p++;
              const a = sum();
              expect(")");
              return a;
            }
            if (rest[0] === "\u03C9" || rest[0] === "w") {
              p++;
              return W;
            }
            if (m = rest.match(/^(psi|ψ)(_?0)?\(/)) {
              p += m[0].length;
              const A = bigSum();
              expect(")");
              return [fromPsi(A)];
            }
            if (m = rest.match(/^(phi|φ)\(/)) {
              p += m[0].length;
              const items = [];
              for (; ; ) {
                const a = sum();
                let pos = null;
                if (peek() === "@") {
                  p++;
                  pos = position();
                }
                items.push([a, pos]);
                if (peek() !== ",") break;
                p++;
              }
              expect(")");
              if (items.some((x) => x[1] !== null)) {
                const args = [], tf = [];
                let arg = ZERO;
                items.forEach(([a, pos], i) => {
                  if (pos === null) {
                    if (i !== items.length - 1) throw new Error("in the @ form every argument needs a position (a bare last argument is position 0)");
                    arg = a;
                  } else if (isNat(pos) && natVal(pos) === 0) arg = a;
                  else tf.push({ p: pos, a });
                });
                return [phiTerm(args, arg, tf)];
              }
              const xs = items.map((x) => x[0]);
              if (xs.length < 2) throw new Error("phi needs at least two arguments");
              return phi(...xs);
            }
            if (rest.startsWith("SVO")) {
              p += 3;
              return [phiTerm([], ZERO, [{ p: W, a: nat(1) }])];
            }
            if (m = rest.match(/^(eta|η)/)) {
              p += m[0].length;
              return phi(nat(3), subscript());
            }
            if (m = rest.match(/^(G|Γ)/)) {
              p += m[0].length;
              return phi(nat(1), ZERO, subscript());
            }
            if (m = rest.match(/^(e|ε)/)) {
              p += m[0].length;
              return phi(nat(1), subscript());
            }
            if (m = rest.match(/^(z|ζ)/)) {
              p += m[0].length;
              return phi(nat(2), subscript());
            }
            throw new Error('cannot read "' + rest.slice(0, 12) + '"');
          }
          __name(atom, "atom");
          const r = sum();
          if (p !== s.length) throw new Error('unexpected "' + s.slice(p) + '"');
          return r;
        }
        __name(parse, "parse");
        const COLS = M.maxCols || 20, ROWS = M.maxRows || 20;
        const num = /* @__PURE__ */ __name((x) => x instanceof M ? x : M(x), "num");
        const mk = /* @__PURE__ */ __name((array) => M.fromObject({ sign: 1, layer: 0, array }), "mk");
        const small = /* @__PURE__ */ __name((x) => x instanceof M ? x.lt(TWO53) ? x.toNumber() : null : x < TWO53 ? x : null, "small");
        const trim = /* @__PURE__ */ __name((lv) => {
          let n = lv.length;
          while (n > 0 && !lv[n - 1]) n--;
          return n === lv.length ? lv : lv.slice(0, n);
        }, "trim");
        function cmpLv(a, b) {
          if (a.length !== b.length) return a.length < b.length ? -1 : 1;
          for (let i = a.length - 1; i >= 0; i--) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
          return 0;
        }
        __name(cmpLv, "cmpLv");
        const succLv = /* @__PURE__ */ __name((lv) => {
          const o = lv.slice();
          o[0] = (o[0] || 0) + 1;
          return o;
        }, "succLv");
        const lvText = /* @__PURE__ */ __name((lv) => {
          if (!lv.length) return "0";
          const parts = [];
          for (let i = lv.length - 1; i >= 0; i--) if (lv[i]) parts.push(i === 0 ? String(lv[i]) : (i === 1 ? "\u03C9" : "\u03C9^" + i) + (lv[i] > 1 ? "\xB7" + lv[i] : ""));
          return parts.join("+");
        }, "lvText");
        const rowLevel = /* @__PURE__ */ __name((row) => row.length === 2 ? [row[1]] : trim(row.slice(1)), "rowLevel");
        const levelRow = /* @__PURE__ */ __name((lv, count) => lv.length <= 1 ? [count, lv[0] || 0] : [count].concat(lv), "levelRow");
        function top(v) {
          const j = E.fields(v), a = j.array;
          const last = a.length > 1 ? a[a.length - 1] : null;
          if (j.layer > 0) return { kind: "layer", layer: j.layer, lv: last ? rowLevel(last) : [], count: last ? last[0] : 0, array: a };
          if (last) return { kind: "level", lv: rowLevel(last), count: last[0], array: a };
          const r0 = a[0];
          for (let i = r0.length - 1; i >= 1; i--) if (r0[i] > 0) return { kind: "level", lv: [i], count: r0[i], array: a };
          return { kind: "plain", lv: [], count: 0, array: a };
        }
        __name(top, "top");
        function applyLevel(v, lv, n) {
          const t = top(v);
          if (t.kind === "layer") return v;
          if (cmpLv(t.lv, lv) > 0) return v;
          const a = t.array.map((r) => r.slice());
          if (lv.length === 1 && lv[0] < COLS) {
            const r0 = a[0], k = lv[0];
            while (r0.length <= k) r0.push(0);
            r0[k] = Math.min(r0[k] + n, Number.MAX_SAFE_INTEGER);
          } else {
            const row = a.find((r, i) => i > 0 && cmpLv(rowLevel(r), lv) === 0);
            if (row) row[0] = Math.min(row[0] + n, Number.MAX_SAFE_INTEGER);
            else a.push(levelRow(lv, n));
          }
          return mk(a);
        }
        __name(applyLevel, "applyLevel");
        function peel(v, lv, n = 1) {
          const t = top(v);
          if (t.kind !== "level" || cmpLv(t.lv, lv) !== 0) return null;
          const a = t.array.map((r) => r.slice());
          if (a.length === 1) {
            a[0][lv[0]] -= n;
            while (a[0].length > 1 && !a[0][a[0].length - 1]) a[0].pop();
          } else {
            a[a.length - 1][0] -= n;
            if (a[a.length - 1][0] <= 0) a.pop();
          }
          return mk(a);
        }
        __name(peel, "peel");
        function floorOf(v) {
          const a = E.fields(v).array;
          if (a.length < ROWS) return null;
          let lo = null;
          for (let i = 1; i < a.length; i++) {
            const lv = rowLevel(a[i]);
            if (!lo || cmpLv(lv, lo) < 0) lo = lv;
          }
          return lo;
        }
        __name(floorOf, "floorOf");
        function clip(x, floor) {
          if (!floor) return x;
          const j = E.fields(x);
          if (j.layer > 0 || j.array.length < 2) return x;
          const keep = j.array.filter((r, i) => i === 0 || cmpLv(rowLevel(r), floor) >= 0);
          return keep.length === j.array.length ? x : mk(keep.map((r) => r.slice()));
        }
        __name(clip, "clip");
        const MARKER_NOTE = "above level \u03C9^18 MetaNum has no exact form: this is its marker for the level, a lower bound for the value";
        function forBase(b) {
          const eng = E.forBase(b);
          const gMemo = /* @__PURE__ */ new Map(), baseMemo = /* @__PURE__ */ new Map();
          const max = /* @__PURE__ */ __name((x, y) => x.gte(y) ? x : y, "max");
          const MAXIDX = COLS - 2;
          let usedMarker = false;
          const layered = /* @__PURE__ */ __name((array) => M.fromObject({ sign: 1, layer: 1, array }), "layered");
          const levelMarker = /* @__PURE__ */ __name((e, d) => layered([[10], [Math.max(1, Math.min(d, Number.MAX_SAFE_INTEGER)), e]]), "levelMarker");
          function iterMarker(X) {
            const j = E.fields(X);
            return j.layer === 0 ? layered([j.array[0].slice(), [1, 0, 1]]) : X;
          }
          __name(iterMarker, "iterMarker");
          function lower(lv) {
            const o = lv.slice();
            let j = 0;
            while (!o[j]) j++;
            o[j] -= 1;
            return trim(o);
          }
          __name(lower, "lower");
          const isLimit = /* @__PURE__ */ __name((lv) => lv.length > 1 && !lv[0], "isLimit");
          const unit = /* @__PURE__ */ __name((lv) => isLimit(lv) ? b : b - 1, "unit");
          function base(lv) {
            if (lv.length <= 1) return eng.base(lv[0] || 0);
            const key = lv.join(",");
            if (baseMemo.has(key)) return baseMemo.get(key);
            const chain = [];
            let cur = lv, bottom = null;
            while (bottom === null) {
              if (cur.length <= 1) {
                bottom = eng.base(cur[0] || 0);
                break;
              }
              if (chain.length >= ROWS + 4) {
                bottom = eng.base(COLS - 1);
                break;
              }
              const down = lower(cur);
              if (isLimit(cur) && down.length === 0) {
                const j = cur.length - 1;
                let x = 1, val = null;
                for (let round = 0; round < b; round++) {
                  if (val === null) {
                    const digit = [];
                    digit[j - 1] = x;
                    for (let i = 0; i < j - 1; i++) digit[i] = 0;
                    const bv = base(trim(digit)), s = small(bv);
                    if (s === null) val = bv;
                    else x = s;
                  } else val = applyLevel(val, cur, 1);
                }
                bottom = val === null ? M(x) : val;
                break;
              }
              chain.push(cur);
              cur = down;
            }
            let v = bottom;
            for (let i = chain.length - 1; i >= 0; i--) v = applyLevel(v, chain[i], b);
            baseMemo.set(key, v);
            return v;
          }
          __name(base, "base");
          function stepN(lv, Eval, N) {
            if (lv.length <= 1) return eng.stepN(lv[0] || 0, Eval, N);
            N = num(N);
            if (N.lte(0)) return Eval;
            const n = small(N), t = top(Eval);
            const above = t.kind === "layer" || cmpLv(t.lv, lv) > 0;
            if (n !== null && n * unit(lv) < TWO53) return above ? Eval : applyLevel(Eval, lv, n * unit(lv));
            return max(applyLevel(N, succLv(lv), 1), Eval);
          }
          __name(stepN, "stepN");
          function g(a) {
            let s = M(0);
            for (const t of a) s = s.add(gTerm(t).mul(t.c));
            return s;
          }
          __name(g, "g");
          function fixedBelow(x, t) {
            if (!x.length) return null;
            const u = x[0];
            if (isFixedOf(u, t)) return u;
            let best = null;
            for (const a of [u.arg].concat(levelArgs(u))) {
              const z = fixedBelow(a, t);
              if (z && (!best || cmpTerm(z, best) > 0)) best = z;
            }
            return best;
          }
          __name(fixedBelow, "fixedBelow");
          function gTerm(t) {
            if (isOneTerm(t)) return M(1);
            const key = text(asOrd(t));
            if (gMemo.has(key)) {
              const hit = gMemo.get(key);
              if (hit.mk) usedMarker = true;
              return hit.r;
            }
            let r;
            let mk2 = false;
            if (isBinary(asOrd(t))) r = eng.gTerm(t);
            else {
              const args = levelArgs(t), digits = [], others = [t.arg].concat(args);
              for (let i = 0; i < args.length; i++) {
                const d = g(args[i]), s = small(d);
                digits[i] = s === null ? d : s;
              }
              let marker = null;
              for (const sl of t.tf || []) {
                const gp = g(sl.p), q = small(gp), d = g(sl.a), sd = small(d);
                others.push(sl.p, sl.a);
                if (q === null) {
                  marker = iterMarker(gp);
                  break;
                }
                if (q - 1 > MAXIDX) {
                  marker = levelMarker(q - 1, sd === null ? 1 : sd);
                  break;
                }
                const cur = digits[q - 1];
                digits[q - 1] = !cur ? sd === null ? d : sd : typeof cur === "number" && sd !== null ? cur + sd : num(cur).add(d);
              }
              for (let i = 0; i < digits.length; i++) if (digits[i] === void 0) digits[i] = 0;
              if (!marker && digits.length - 1 > MAXIDX) marker = levelMarker(digits.length - 1, typeof digits[digits.length - 1] === "number" ? digits[digits.length - 1] : 1);
              let hugeAt = -1;
              for (let i = 0; i < digits.length; i++) if (digits[i] instanceof M) hugeAt = i;
              if (!marker && hugeAt >= 0) {
                const up = [];
                for (let i = 0; i <= hugeAt; i++) up.push(0);
                for (let i = hugeAt + 1; i < digits.length; i++) up.push(digits[i]);
                up[hugeAt + 1] = (up[hugeAt + 1] || 0) + 1;
                if (up.length - 1 > MAXIDX) marker = levelMarker(up.length - 1, 1);
                else if (top(digits[hugeAt]).kind === "layer") marker = digits[hugeAt];
                else r = applyLevel(digits[hugeAt], trim(up), 1);
              }
              if (marker) {
                r = marker;
                mk2 = true;
              }
              if (marker || hugeAt >= 0) {
                for (const a of others) r = max(r, g(a));
              } else {
                const lv = trim(digits);
                const Z = fixedBelow(t.arg, t);
                if (!Z) r = stepN(lv, base(lv), g(t.arg));
                else {
                  const u = t.arg[0];
                  const N = cmpTerm(u, Z) === 0 ? g((u.c > 1 ? [Object.assign({}, u, { c: u.c - 1 })] : []).concat(t.arg.slice(1))) : g(t.arg).sub(gTerm(Z));
                  r = stepN(lv, gTerm(Z), N);
                }
              }
            }
            if (mk2 || top(r).kind === "layer") {
              usedMarker = true;
              mk2 = true;
            }
            gMemo.set(key, { r, mk: mk2 });
            return r;
          }
          __name(gTerm, "gTerm");
          function gOut(a) {
            usedMarker = false;
            const value = g(a);
            return usedMarker ? { value, marker: true, note: MARKER_NOTE } : { value };
          }
          __name(gOut, "gOut");
          return { b, eng, g: gOut, gTerm, base, stepN, lower, isLimit, unit, fixedBelow, maxIndex: MAXIDX };
        }
        __name(forBase, "forBase");
        return {
          psiText,
          psiArgument,
          cmpPsi,
          fromPsi,
          plain,
          ZERO,
          nat,
          W,
          phi,
          phiTerm,
          omegaPow,
          add,
          mul,
          mulNat,
          pow,
          cmp,
          cmpTerm,
          isSucc,
          isBinary,
          asOrd,
          isOneTerm,
          isFixedOf,
          levelArgs,
          text,
          html,
          parse,
          forBase,
          engine: E,
          slots,
          keyCmp,
          top,
          fields: E.fields,
          applyLevel,
          peel,
          floorOf,
          clip,
          cmpLv,
          succLv,
          lvText,
          rowLevel,
          trim,
          small
        };
      }, "makeSGHVeblen"));
    }
  });

  // sgh/inverse.js
  var require_inverse = __commonJS({
    "sgh/inverse.js"(exports, module) {
      (function(root, factory) {
        if (typeof module === "object" && module.exports) module.exports = factory;
        else root.makeSGHInverse = factory;
      })(typeof self !== "undefined" ? self : exports, /* @__PURE__ */ __name(function makeSGHInverse(M, veblenFactory) {
        "use strict";
        const makeVeblen = veblenFactory || (typeof module === "object" && module.exports ? require_veblen() : makeSGHVeblen);
        const V = typeof makeVeblen.forBase === "function" ? makeVeblen : makeVeblen(M);
        const TWO53 = 9007199254740992;
        const num = /* @__PURE__ */ __name((x) => x instanceof M ? x : M(x), "num");
        const NAT = /* @__PURE__ */ __name((n) => n > 0 ? [{ e: [], c: n }] : [], "NAT");
        const digitsTree = /* @__PURE__ */ __name((lv) => {
          const out = [];
          for (let i = lv.length - 1; i >= 0; i--) if (lv[i]) out.push({ e: NAT(i), c: lv[i] });
          return out;
        }, "digitsTree");
        const isNatTree = /* @__PURE__ */ __name((t) => t.length === 0 || t.length === 1 && t[0].e.length === 0 && typeof t[0].c === "number", "isNatTree");
        const natOf = /* @__PURE__ */ __name((t) => t.length ? t[0].c : 0, "natOf");
        const wrapped = /* @__PURE__ */ __name((s) => {
          if (s[0] !== "(") return false;
          for (let i = 0, d = 0; i < s.length; i++) {
            if (s[i] === "(") d++;
            else if (s[i] === ")" && --d === 0) return i === s.length - 1;
          }
          return false;
        }, "wrapped");
        const paren = /* @__PURE__ */ __name((s) => /^[^ +·^,@]+$/.test(s) || wrapped(s) ? s : "(" + s + ")", "paren");
        function treeText(t, O, nf = String) {
          if (!t.length) return "0";
          return t.map((x) => {
            const c = typeof x.c === "number" ? x.c === 1 ? "" : paren(nf(x.c)) : paren(x.c);
            if (!x.e.length) return typeof x.c === "number" ? nf(x.c) : x.c;
            const base = isNatTree(x.e) && natOf(x.e) === 1 ? O : O + "^" + paren(treeText(x.e, O, nf));
            return c ? base + "\xB7" + c : base;
          }).join(" + ");
        }
        __name(treeText, "treeText");
        function slotTree(t, xi) {
          if (!t.length) return null;
          const last = t[t.length - 1], head = t.slice(0, -1);
          if (!last.e.length) return null;
          if (typeof last.c === "number" && last.c > 1) head.push({ e: last.e, c: last.c - 1 });
          const e = last.e, low = e[e.length - 1];
          if (!low.e.length && typeof low.c === "number") {
            const g = e.slice(0, -1);
            if (low.c > 1) g.push({ e: [], c: low.c - 1 });
            head.push({ e: g, c: xi });
          } else head.push({ e: slotTree(e, xi), c: 1 });
          return head;
        }
        __name(slotTree, "slotTree");
        const coefText = /* @__PURE__ */ __name((c, nf) => typeof c === "number" ? paren(nf(c)) : paren(c), "coefText");
        function listPos(e, nf) {
          if (e.every((x) => isNatTree(x.e)) && natOf(e[0].e) <= 8) {
            const n = natOf(e[0].e), cells = [];
            for (let i = 0; i <= n; i++) cells.push("0");
            for (const x of e) cells[n - natOf(x.e)] = coefText(x.c, nf);
            return "(" + cells.join(",") + ")";
          }
          return "(" + e.map((x) => coefText(x.c, nf) + "@" + (isNatTree(x.e) ? paren(nf(natOf(x.e))) : innerPos(x.e, nf))).join(", ") + ")";
        }
        __name(listPos, "listPos");
        const isCountable = /* @__PURE__ */ __name((e) => e.length === 1 && e[0].e.length === 0, "isCountable");
        const innerPos = /* @__PURE__ */ __name((e, nf) => isCountable(e) ? coefText(e[0].c, nf) : listPos(e, nf), "innerPos");
        function veblenText(tree, nf = String) {
          return "\u03C6(" + tree.map((x) => {
            let pos;
            if (!x.e.length) pos = "1";
            else if (isCountable(x.e)) pos = typeof x.e[0].c === "number" ? paren(nf(x.e[0].c + 1)) : paren(x.e[0].c);
            else pos = listPos(x.e, nf);
            return coefText(x.c, nf) + "@" + pos;
          }).join(", ") + ")";
        }
        __name(veblenText, "veblenText");
        function forBase(b) {
          const e = V.forBase(b), eng = e.eng;
          const limit = /* @__PURE__ */ __name(() => eng.limit(), "limit");
          let floor = null, budget = 0;
          function readOrd(x, depth) {
            if (!(x instanceof M)) return { ord: eng.maxOrdInt(Math.max(0, Math.floor(x))), trunc: false };
            const s = V.small(x);
            if (s !== null && x.lt(eng.base(1))) return { ord: eng.maxOrdInt(Math.floor(s)), trunc: false };
            if (x.lt(eng.base(1)) || x.lt(limit())) {
              const r = eng.maxOrd(x, { ms: 400, budget: 200 });
              return { ord: r.ord, trunc: r.trunc };
            }
            return high(x, depth + 1);
          }
          __name(readOrd, "readOrd");
          const digitOrd = /* @__PURE__ */ __name((d) => eng.maxOrdInt(d), "digitOrd");
          function termFrom(ords, eta) {
            const args = [], tf = [];
            ords.forEach((a, i) => {
              if (!a || !a.length) return;
              if (i + 1 < b) args[i] = a;
              else tf.push({ p: eng.maxOrdInt(i + 1), a });
            });
            for (let i = 0; i < args.length; i++) if (!args[i]) args[i] = V.ZERO;
            return V.phiTerm(args, eta, tf);
          }
          __name(termFrom, "termFrom");
          const termOf = /* @__PURE__ */ __name((lv, eta) => termFrom(lv.map(digitOrd), eta), "termOf");
          function high(v, depth) {
            const t = V.top(v);
            if (t.kind === "layer") return null;
            budget--;
            const lv = t.lv, cl = /* @__PURE__ */ __name((x) => V.clip(x, floor && V.cmpLv(lv, floor) >= 0 ? floor : null), "cl");
            if (depth > 12 || budget <= 0) return { ord: [termOf(lv, V.ZERO)], trunc: true };
            const B = e.base(lv);
            if (cl(B).lte(v)) {
              const u = e.unit(lv);
              const cB = V.top(B).count;
              let N = Math.max(0, Math.floor((t.count - cB) / u));
              while (N > 0 && cl(e.stepN(lv, B, N)).gt(v)) N--;
              while (cl(e.stepN(lv, B, N + 1)).lte(v) && N < TWO53) N++;
              let Z = termOf(lv, readOrd(N, depth).ord);
              let left = t.count - V.top(e.stepN(lv, B, N)).count;
              for (; left > 0 && left < b; left--) {
                const zOrd = V.asOrd(Z);
                let next;
                if (e.isLimit(lv)) next = slotTerm(lv, V.add(zOrd, V.nat(1)));
                else next = termOf(e.lower(lv), V.mulNat(zOrd, 2));
                if (cl(e.gTerm(next)).gt(v)) break;
                Z = next;
              }
              const exact = e.gTerm(Z).cmp(v) === 0;
              return { ord: [Z], trunc: !exact };
            }
            const X = V.peel(v, lv);
            const inner = readOrd(X, depth).ord;
            let term;
            if (e.isLimit(lv)) {
              term = slotTerm(lv, inner);
              if (V.cmp(V.asOrd(term), inner) <= 0) term = slotTerm(lv, V.add(inner, V.nat(1)));
            } else {
              const down = e.lower(lv);
              term = termOf(down, inner);
              if (e.fixedBelow(inner, term) || V.cmp(V.asOrd(term), inner) <= 0) term = termOf(down, V.mulNat(inner, 2));
            }
            let ord = [term];
            if (cl(e.gTerm(term)).gt(v)) ord = inner;
            return { ord, trunc: e.g(ord).value.cmp(v) !== 0 };
          }
          __name(high, "high");
          function slotTerm(lv, xi) {
            const o = lv.slice();
            let j = 0;
            while (!o[j]) j++;
            o[j] -= 1;
            const args = o.map(digitOrd);
            args[j - 1] = xi;
            return termFrom(args, V.ZERO);
          }
          __name(slotTerm, "slotTerm");
          function layerTree(v) {
            const j = V.fields(v), a = j.array;
            const whole = wholeLevel(v, j.layer);
            if (whole) return { tree: [{ e: whole, c: 1 }], wraps: j.layer - 1, arg: M(10) };
            let tree = [], arg = M(10);
            if (a.length > 1) {
              for (let i = a.length - 1; i >= 1; i--) tree.push({ e: digitsTree(V.rowLevel(a[i])), c: a[i][0] });
              arg = M.fromObject({ sign: 1, layer: 0, array: [a[0].slice()] });
            } else {
              const r0 = a[0];
              for (let i = r0.length - 1; i >= 1; i--) if (r0[i]) tree.push({ e: NAT(i), c: r0[i] });
              if (r0[0] >= 1) tree.push({ e: [], c: Math.floor(r0[0]) });
            }
            return { tree, wraps: j.layer - 1, arg };
          }
          __name(layerTree, "layerTree");
          function wholeLevel(v, layer) {
            if (typeof M._atLevel !== "function") return null;
            const lv = V.top(M.fromObject({ sign: 1, layer: 0, array: V.fields(v).array })).lv;
            if (!lv.length || lv.length > 15 || lv.some((d) => !(d >= 0 && d <= 9))) return null;
            const n = lv.reduceRight((sum, d) => sum * 10 + d, 0) + 1;
            if (n < 10 || M._atLevel(n, layer).cmp(v) !== 0) return null;
            return digitsTree(String(n).split("").reverse().map(Number));
          }
          __name(wholeLevel, "wholeLevel");
          function unwrap(tree, wraps) {
            while (tree.length === 1 && tree[0].c === 1 && tree[0].e.length) {
              tree = tree[0].e;
              wraps++;
            }
            return { tree, wraps };
          }
          __name(unwrap, "unwrap");
          const WRITTEN = 8;
          function wrapTree(tree, n) {
            for (; n > 0; n--) tree = [{ e: tree, c: 1 }];
            return tree;
          }
          __name(wrapTree, "wrapTree");
          function towerText(tree, wraps, O, nf) {
            if (wraps <= WRITTEN) return treeText(wrapTree(tree, wraps), O, nf);
            const u = unwrap(tree, wraps);
            return "(" + O + "^)^" + u.wraps + " " + paren(treeText(u.tree, O, nf));
          }
          __name(towerText, "towerText");
          function readLayer(v) {
            const L = layerTree(v);
            let xi = V.text(eng.maxOrdInt(b));
            if (L.arg.gt(b)) {
              const r = readOrd(L.arg, 0);
              xi = V.text(r.ord) + (r.trunc ? " + \u2026" : "");
            } else xi = V.text(eng.maxOrdInt(Math.floor(L.arg.toNumber())));
            const level = towerText(L.tree, L.wraps, "\u03C9");
            let tree = L.tree, wraps = L.wraps, slotted = slotTree(tree, xi);
            if (!slotted && wraps > 0) slotted = slotTree(wrapTree(tree, 1), xi), wraps--;
            tree = slotted || tree;
            const nf = /* @__PURE__ */ __name((n) => V.text(eng.maxOrdInt(n)), "nf");
            const tall = wraps > WRITTEN;
            const psi = tall ? "\u03C8(" + towerText(tree, wraps + 1, "\u03A9", nf) + ")" : "\u03C8(\u03A9^" + paren(treeText(wrapTree(tree, wraps), "\u03A9", nf)) + ")";
            const text = tall ? psi : veblenText(wrapTree(tree, wraps), nf);
            return {
              ord: null,
              text,
              psi,
              html: text.replace(/</g, "&lt;"),
              trunc: true,
              kind: "level",
              level,
              tree: unwrap(tree, wraps),
              // Λ[ξ] as { tree, wraps }, a coefficient being a number or the text of an ordinal
              note: "above level \u03C9^\u03C9 MetaNum stores a marker: this names the level " + level + " it stands for (" + psi + ")"
            };
          }
          __name(readLayer, "readLayer");
          function read(v, opts = {}) {
            v = num(v);
            if (v.isNaN()) throw new Error("not a number");
            if (!v.isFinite()) return { ord: null, text: "\u221E", html: "\u221E", trunc: true, kind: "level", note: "past MetaNum's ceiling" };
            if (v.lt(TWO53)) v = v.floor();
            budget = opts.budget || 200;
            let r, kind;
            if (V.top(v).kind === "layer") return finish(readLayer(v), v);
            if (v.lt(eng.base(1)) || v.lt(limit())) {
              const m = eng.maxOrd(v, opts);
              r = { ord: m.ord, trunc: m.trunc, approx: m.approx };
              kind = "exact";
            } else {
              floor = V.floorOf(v);
              r = high(v, 0);
              kind = "counts";
            }
            r.kind = kind;
            lazy(r, "text", () => V.text(r.ord) + (r.trunc ? " + \u2026" : ""));
            lazy(r, "html", () => V.html(r.ord) + (r.trunc ? ' <span class="dim">+ \u2026</span>' : ""));
            return finish(r, v);
          }
          __name(read, "read");
          function lazy(r, name, make) {
            let made = null;
            Object.defineProperty(r, name, { enumerable: true, configurable: true, get: /* @__PURE__ */ __name(() => made === null ? made = make() : made, "get"), set: /* @__PURE__ */ __name((v) => {
              made = v;
            }, "set") });
          }
          __name(lazy, "lazy");
          function finish(r, v) {
            r.fgh = fgh(v);
            if (r.ord) {
              let made = null;
              Object.defineProperty(r, "psi", { enumerable: true, configurable: true, get: /* @__PURE__ */ __name(() => made || (made = (V.cmp(r.ord, V.nat(1)) === 0 ? "\u03C8(0)" : V.psiText(r.ord, true)) + (r.trunc ? " + \u2026" : "")), "get") });
            }
            return r;
          }
          __name(finish, "finish");
          function near(v, how) {
            v = num(v);
            const most = how && how.terms || 3, decimals = how && how.places !== void 0 ? how.places : null, first = decimals === null ? 3 : decimals;
            if (b !== 10 || typeof M._atLevel !== "function" || !v.isFinite() || v.lt(1)) return null;
            const t = V.top(v);
            if (t.kind !== "layer" && v.lt(eng.base(1))) {
              let a = v.log10(), n = 1;
              while (a.gte(1e10)) {
                a = a.log10();
                n++;
              }
              a = a.toNumber();
              if (a >= 10) {
                a = Math.log10(a);
                n++;
              }
              return "\u03C8(".repeat(n) + digits(a, first) + ")".repeat(n);
            }
            const layer = t.kind === "layer" ? V.fields(v).layer : 0;
            if (layer) {
              const whole2 = readLayer(v).psi;
              if (whole2.length < 60 && !/ \+ /.test(whole2)) return whole2;
            }
            const k = levelNumber(layer ? M.fromObject({ sign: 1, layer: 0, array: V.fields(v).array }) : v) - (layer ? 0 : 1);
            if (!(k >= 0 && k < 1e15)) return null;
            const whole = Math.floor(k + 1e-6), size = String(whole), tree = [];
            for (let i = 0; i < size.length - 1; i++) if (size[i] !== "0") tree.push({ e: NAT(size.length - 1 - i), c: Number(size[i]) });
            const places = Math.max(0, decimals === null ? 4 - size.length : Math.min(decimals, 6 - size.length)), last = digits(Math.max(0, k - whole) + Number(size[size.length - 1]), places);
            if (Number(last) > 0 || !tree.length) tree.push({ e: [], c: last });
            if (tree.length > most) tree.splice(most, tree.length, { e: [], c: "\u2026" });
            return "\u03C8(" + (layer < WRITTEN ? "\u03A9^" + paren(towerText(tree, layer, "\u03A9")) : towerText(tree, layer + 1, "\u03A9")).replace(/^Ω\^1$/, "\u03A9") + ")";
          }
          __name(near, "near");
          function psiLevel(A) {
            if (b !== 10 || typeof M._atLevel !== "function") throw new Error("\u03C8 past the large Veblen ordinal is read at base 10 only");
            const count = /* @__PURE__ */ __name((a) => a.length ? V.cmp(a, V.nat(10)) < 0 ? num(e.g(a).value) : M(10) : M(0), "count");
            const at = /* @__PURE__ */ __name((E) => E.big.reduce((sum, t) => sum.add(M(10).pow(at(t.e)).mul(count(t.c))), count(E.rest)), "at");
            let level = at(A.big[0].e), layer = A.more || 0;
            for (; layer > 0 && level.lt(10); layer--) level = M(10).pow(level);
            if (!layer) level = level.add(1);
            for (; level.gte(1e10); layer++) level = level.log10();
            level = level.toNumber();
            return M._atLevel(Math.abs(level - Math.round(level)) < 1e-9 * level ? Math.round(level) : level, layer);
          }
          __name(psiLevel, "psiLevel");
          function digits(x, places) {
            const s = Math.pow(10, places), n = Math.floor(x * s + 1e-3);
            return n % s === 0 ? String(n / s) : (n / s).toFixed(places);
          }
          __name(digits, "digits");
          function levelNumber(v) {
            const lv = V.top(v).lv, at = /* @__PURE__ */ __name((l) => M._atLevel(l, 0), "at");
            let low = Math.max(1, lv.reduceRight((sum, d) => sum * 10 + d, 0)), step = 1;
            if (low >= 1e4 && lv.every((d) => d < 10)) return low + 1;
            while (low > 1 && at(low).gt(v)) low = Math.max(1, low - step), step *= 2;
            let high2 = low + 1;
            for (step = 1; high2 < 1e10 && at(high2).lte(v); step *= 2) {
              low = high2;
              high2 = Math.min(1e10, high2 + step);
            }
            while (high2 - low > low * 2e-6) {
              const middle = (low + high2) / 2;
              if (at(middle).lte(v)) low = middle;
              else high2 = middle;
            }
            return at(high2).lte(v) ? high2 : Math.abs(high2 - Math.round(high2)) < 4e-6 * high2 && at(Math.round(high2)).lte(v) ? Math.round(high2) : low;
          }
          __name(levelNumber, "levelNumber");
          function fgh(v) {
            v = num(v);
            if (!v.isFinite()) return "\u2014";
            const t = V.top(v);
            const n = /* @__PURE__ */ __name((x) => x >= 1e6 ? x.toExponential(2).replace("+", "") : String(Math.round(x * 100) / 100), "n");
            const lg2 = 3.321928094887362;
            if (t.kind === "plain") return v.lt(1024) ? "\u2014" : "f_2(" + n(v.log10().toNumber() * lg2) + ")";
            if (t.kind === "layer") {
              const L = layerTree(v);
              return "f_{" + towerText(L.tree, L.wraps, "\u03C9") + "}(" + (L.arg.lt(1e6) ? n(L.arg.toNumber()) : L.arg.toString().length <= 14 ? L.arg.toString() : "X") + ")";
            }
            if (t.lv.length === 1) {
              const k = t.lv[0];
              if (k === 1 && t.count <= 2) {
                const a0 = t.array[0][0] * lg2;
                return t.count === 1 ? "f_2(" + n(a0) + ")" : "f_2(f_2(" + n(a0) + "))";
              }
              return "f_" + (k + 2) + "(" + n(t.count + 2) + ")";
            }
            return "f_{" + V.lvText(V.succLv(t.lv)) + "}(" + n(t.count + 2) + ")";
          }
          __name(fgh, "fgh");
          return { b, read, near, psiLevel, fgh, limit, veblen: e };
        }
        __name(forBase, "forBase");
        return { forBase, veblen: V };
      }, "makeSGHInverse"));
    }
  });

  // metanum-sgh.js
  var require_metanum_sgh = __commonJS({
    "metanum-sgh.js"(exports, module) {
      (function(root, factory) {
        const node = typeof module === "object" && module.exports;
        const MetaNum = node ? require_metanum_plus() : root.MetaNum;
        let made = null;
        const get = /* @__PURE__ */ __name(() => made || (made = factory(MetaNum, node ? require_inverse() : root.makeSGHInverse)), "get");
        Object.defineProperty(MetaNum, "sgh", { configurable: true, enumerable: false, get });
        MetaNum._slowGrowing = { write: /* @__PURE__ */ __name((x, options) => get().write(x, options), "write"), read: /* @__PURE__ */ __name((s) => get().readText(s), "read") };
        if (node) Object.defineProperty(module, "exports", { configurable: true, enumerable: true, get });
      })(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : exports, function(MetaNum, makeInverse) {
        "use strict";
        const Core = MetaNum.Core || MetaNum;
        const I = makeInverse(Core);
        const V = I.veblen, E = V.engine;
        const toCore = /* @__PURE__ */ __name((x) => {
          if (x instanceof Core) return x;
          if (x && typeof x.toCore === "function") return x.toCore();
          if (x instanceof MetaNum) return new Core(x.toString());
          const m = new MetaNum(x);
          return typeof m.toCore === "function" ? m.toCore() : new Core(m);
        }, "toCore");
        const fromCore = /* @__PURE__ */ __name((c) => typeof MetaNum.fromCore === "function" ? MetaNum.fromCore(c) : c, "fromCore");
        const ord = /* @__PURE__ */ __name((a) => typeof a === "string" ? V.parse(a) : a, "ord");
        const cache = /* @__PURE__ */ new Map();
        function forBase(b) {
          b = Math.floor(b);
          if (!(b >= 2)) throw new Error("SGH: base must be an integer \u2265 2");
          if (cache.has(b)) return cache.get(b);
          const inv = I.forBase(b), ve = inv.veblen, eng = ve.eng;
          const api = {
            b,
            // g_α(b). Two-argument terms (below Γ₀) go to the exact engine, which also reports `approx`
            // (a level-1/2 count past 32 steps was extrapolated); others go to the several-argument one,
            // which may return { marker: true, note } when only MetaNum's marker for the level fits.
            g(a) {
              try {
                a = ord(a);
              } catch (error) {
                if (!error.psi) throw error;
                return { value: fromCore(inv.psiLevel(error.psi)), marker: true, approx: true, note: "past the large Veblen ordinal MetaNum stores the level only: this is the marker of the level of the first term, and a lower bound" };
              }
              const r = V.isBinary(a) ? eng.g(a) : Object.assign({ approx: false }, ve.g(a));
              return Object.assign({}, r, { value: fromCore(r.value) });
            },
            // the largest ordinal α with g_α(b) ≤ x, up to MetaNum's ceiling. `opts.trace` (an array) is
            // filled with the greedy steps below Γ₀. Result: { ord, text, psi, kind, fgh, trunc, note? }: `psi` is the ordinal with Buchholz's ψ.
            read(x, opts) {
              const trace = opts && opts.trace, from = trace ? trace.length : 0, r = inv.read(toCore(x), opts);
              if (trace) for (const t of trace.slice(from)) {
                if (t.g) t.g = fromCore(t.g);
                if (t.remainder) t.remainder = fromCore(t.remainder);
              }
              return r;
            },
            // about where x stands as one ψ with a fraction: 'ψ(2.500)' for 316, 'ψ(Ω^(Ω + 4.50))'. Null below 1 and in bases other than 10
            near: /* @__PURE__ */ __name((x, how) => inv.near(toCore(x), how), "near"),
            // a rough fast-growing-hierarchy level for x ("f_{ω+1}(11)")
            fgh: /* @__PURE__ */ __name((x) => inv.fgh(toCore(x)), "fgh"),
            explain: /* @__PURE__ */ __name((a) => V.isBinary(ord(a)) ? eng.explain(ord(a)) : [], "explain"),
            walk: /* @__PURE__ */ __name((a, n) => V.isBinary(ord(a)) ? eng.walk(ord(a), n) : [], "walk"),
            base: /* @__PURE__ */ __name((L) => fromCore(eng.base(L)), "base"),
            levelBase: /* @__PURE__ */ __name((lv) => fromCore(ve.base(lv)), "levelBase"),
            levelUnit: /* @__PURE__ */ __name((lv) => ve.unit(lv), "levelUnit"),
            maxOrdInt: /* @__PURE__ */ __name((n) => eng.maxOrdInt(n), "maxOrdInt"),
            limit: /* @__PURE__ */ __name(() => fromCore(eng.limit()), "limit"),
            raw: { eng, veblen: ve, inv }
          };
          cache.set(b, api);
          return api;
        }
        __name(forBase, "forBase");
        function shorten(text, { terms = Infinity, depth = Infinity, powers = 4, more = "\u2026" }) {
          const close = [], open = [];
          for (let i = 0; i < text.length; i++) {
            if (text[i] === "(") open.push(i);
            else if (text[i] === ")" && open.length) close[open.pop()] = i;
          }
          const parts = /* @__PURE__ */ __name((from, to, sep) => {
            const out2 = [];
            for (let i = from; i < to; i++) {
              if (text[i] === "(" && close[i] < to) i = close[i];
              else if (text.startsWith(sep, i)) {
                out2.push([from, i]);
                from = i + sep.length;
              }
            }
            out2.push([from, to]);
            return out2;
          }, "parts");
          const dots = more || "\u2026";
          const sum = /* @__PURE__ */ __name((from, to, level) => {
            while (from < to && text[from] === " ") from++;
            while (to > from && text[to - 1] === " ") to--;
            const list = parts(from, to, " + "), last = list[list.length - 1], rest = last[1] - last[0] === 1 && text[last[0]] === "\u2026";
            if (rest) list.pop();
            const kept = list.slice(0, terms).map((t) => term(t[0], t[1], level));
            if (more && (rest || list.length > terms)) kept.push(more);
            return kept.join(" + ") || dots;
          }, "sum");
          const term = /* @__PURE__ */ __name((from, to, level) => {
            let out2 = "";
            for (let i = from; i < to; i++) {
              if (text[i] !== "(" || !(close[i] < to)) continue;
              const end = close[i];
              out2 += text.slice(from, i + 1) + (level >= depth && /[(+,]/.test(text.slice(i + 1, end)) ? dots : parts(i + 1, end, ",").map((x) => (text[x[0]] === " " ? " " : "") + sum(x[0], x[1], level + 1)).join(","));
              from = i = end;
            }
            return out2 + text.slice(from, to);
          }, "term");
          let out = terms === Infinity && depth === Infinity && more === "\u2026" ? text : sum(0, text.length, 0);
          if (powers < Infinity) out = out.replace(/(?:ψ\(){2,}/g, (run, at) => {
            let n = run.length / 2, d = 0, i = at, ends = 0;
            for (; i < out.length; i++) {
              if (out[i] === "(") d++;
              else if (out[i] === ")") {
                d--;
                if (d < n) {
                  ends = 1;
                  while (out[i + ends] === ")" && ends < n) ends++;
                  break;
                }
              }
            }
            if (ends < n || n < powers) return run;
            return "\u03C8^" + n + "(" + "".repeat(n - 1);
          }).replace(/\u0001+/g, (run) => "" + run.length + ";");
          for (let m; m = /\u0002(\d+);/.exec(out); ) {
            let d = 1, i = m.index + m[0].length;
            for (; i < out.length; i++) {
              if (out[i] === "(") d++;
              else if (out[i] === ")" && --d === 0) break;
            }
            out = out.slice(0, m.index) + out.slice(m.index + m[0].length, i) + out.slice(i + Number(m[1]));
          }
          return out;
        }
        __name(shorten, "shorten");
        let lastRead = null;
        function write(x, options) {
          if (x.lt(1) || !x.isFinite()) return null;
          let text;
          if (options.form === "one") text = forBase(10).near(x, { places: options.places, terms: options.terms });
          else {
            const key = JSON.stringify(toCore(x));
            if (lastRead === null || lastRead.key !== key) lastRead = { key, found: forBase(10).read(x) };
            const found = lastRead.found;
            text = options.form === "psi" ? found.psi : found.text;
          }
          return text === null ? null : "g_{" + shorten(text, Object.assign({}, options, options.form === "one" ? { terms: void 0 } : null)) + "}(10)";
        }
        __name(write, "write");
        function readText(s) {
          const m = /^g_\{(.*)\}\(10\)$/.exec(s);
          if (!m) return null;
          let t = m[1].replace(/\s+/g, "");
          for (let p; p = /ψ\^(\d+)\(/.exec(t); ) {
            if (!(Number(p[1]) >= 1 && Number(p[1]) <= 1e4)) return null;
            let d = 1, i = p.index + p[0].length;
            for (; i < t.length && d > 0; i++) d += t[i] === "(" ? 1 : t[i] === ")" ? -1 : 0;
            t = t.slice(0, p.index) + "\u03C8(".repeat(Number(p[1])) + t.slice(p.index + p[0].length, i) + ")".repeat(Number(p[1]) - 1) + t.slice(i);
          }
          if (/\d\.\d/.test(t)) return readOne(t);
          if (/^ψ\(\(Ω\^\)/.test(t)) {
            const v = readOne(t);
            if (v !== null) return v;
          }
          t = t.replace(/\+…/g, "").replace(/φ\(…\)/g, "0").replace(/…/g, "0");
          try {
            return forBase(10).g(t).value;
          } catch (e) {
            return null;
          }
        }
        __name(readText, "readText");
        function readOne(t) {
          let n = 0;
          t = t.replace(/\+…/g, "");
          while (t.startsWith("\u03C8(") && t.endsWith(")")) {
            t = t.slice(2, -1);
            n++;
          }
          if (/^\d+(?:\.\d+)?$/.test(t)) {
            let v2 = new MetaNum(Number(t));
            if (n > 1e3) return null;
            for (; n > 0; n--) v2 = new MetaNum(10).pow(v2);
            return v2;
          }
          if (n !== 1) return null;
          let more = 0;
          const tall = /^\(Ω\^\)\^(\d+)(\(.*\)|Ω.*|[\d.]+)$/.exec(t);
          if (tall) {
            more = Number(tall[1]);
            t = tall[2];
          }
          const strip = /* @__PURE__ */ __name((s) => {
            while (s[0] === "(" && s[s.length - 1] === ")") {
              let d = 0, i = 0;
              for (; i < s.length; i++) {
                d += s[i] === "(" ? 1 : s[i] === ")" ? -1 : 0;
                if (d === 0) break;
              }
              if (i < s.length - 1) break;
              s = s.slice(1, -1);
            }
            return s;
          }, "strip");
          const value = /* @__PURE__ */ __name((s) => {
            let d = 0, from = 0, top = null;
            s = strip(s);
            for (let i = 0; i <= s.length; i++) {
              if (s[i] === "(") d++;
              else if (s[i] === ")") d--;
              if (i < s.length && (s[i] !== "+" || d > 0)) continue;
              const m = /^(?:(\d+(?:\.\d+)?)|(?:Ω|ω)(?:\^(\(.*\)|[^·]+))?(?:·(\d+(?:\.\d+)?))?)$/.exec(s.slice(from, i));
              from = i + 1;
              if (!m) return null;
              let v2;
              if (m[1] !== void 0) v2 = { k: Number(m[1]), layer: 0 };
              else {
                const e = m[2] === void 0 ? { k: 1, layer: 0 } : value(m[2]);
                if (e === null) return null;
                v2 = e.layer > 0 || e.k >= 10 ? { k: e.k, layer: e.layer + 1 } : { k: Math.pow(10, e.k) * Number(m[3] || 1), layer: 0 };
              }
              if (top === null) top = v2;
              else if (top.layer === 0 && v2.layer === 0) top.k += v2.k;
            }
            return top;
          }, "value");
          let v = value(t);
          if (v === null) return null;
          v.layer += more;
          if (v.layer > 0) v.layer--;
          else v.k = Math.log10(v.k);
          if (v.layer === 0) return fromCore(Core._atLevel(v.k + 1, 0));
          while (v.k < 10 && v.layer > 0) {
            v.k = Math.pow(10, v.k);
            v.layer--;
          }
          return fromCore(Core._atLevel(v.layer === 0 ? v.k + 1 : v.k, v.layer));
        }
        __name(readOne, "readOne");
        return {
          write,
          readText,
          shorten,
          forBase,
          g: /* @__PURE__ */ __name((a, b) => forBase(b === void 0 ? 10 : b).g(a), "g"),
          read: /* @__PURE__ */ __name((x, b, opts) => forBase(b === void 0 ? 10 : b).read(x, opts), "read"),
          near: /* @__PURE__ */ __name((x, how) => forBase(10).near(x, how), "near"),
          parse: V.parse,
          plain: V.plain,
          // 'ψ(Ω^2·3)' as 'psi(W^2*3)', which parse() reads too
          psi: /* @__PURE__ */ __name((a) => V.psiText(ord(a), true), "psi"),
          text: V.text,
          html: V.html,
          cmp: V.cmp,
          isBinary: V.isBinary,
          isSucc: V.isSucc,
          lvText: V.lvText,
          // fundamental sequences, two-argument terms only
          fs(a, n) {
            a = ord(a);
            if (!V.isBinary(a)) throw new Error("fundamental sequences are shown for two-argument terms only");
            return E.fs(a, n);
          },
          toCore,
          fromCore,
          engines: { engine: E, veblen: V, inverse: I }
        };
      });
    }
  });

  // index.js
  var require_index = __commonJS({
    "index.js"(exports, module) {
      var MetaNum = require_metanum_plus();
      require_metanum_scorer();
      require_metanum_format();
      require_metanum_ordinals();
      require_metanum_hardy();
      require_metanum_sgh();
      module.exports = MetaNum;
    }
  });
  return require_index();
})();
if(typeof module!=='undefined'&&module.exports){module.exports=MetaNum;}if(typeof globalThis!=='undefined'){globalThis.MetaNum=MetaNum;}else if(typeof window!=='undefined'){window.MetaNum=MetaNum;}
