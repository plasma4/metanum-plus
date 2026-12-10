/**
 * MetaNum+ Lossless Serialization Codec (`metanum-codec.js`).
 *
 * Provides 100% bit-exact, non-lossy round-trip encodings for `MetaNum`:
 *   1. Canonical string (`toCanonicalString` / `fromCanonicalString`)
 *   2. Compact binary (`toBinary` / `fromBinary`)
 *   3. URL-safe Base64 (`toBase64` / `fromBase64`)
 */
(function (globalScope) {
  "use strict";

  var MetaNum =
    typeof module !== "undefined" && module.exports
      ? require("./metanum-plus.js")
      : globalScope.MetaNum;

  var CoreMetaNum = MetaNum.Core;

  // ── 1. Lossless Canonical String ────────────────────────────────────────
  // Format:
  //   Specials : "NaN", "Infinity", "-Infinity", "0"
  //   Tier 0   : "M0:<sign>:<eLayer>:<mag>" (full IEEE-754 shortest round-trip)
  //   Tier 1   : "M1:<sign>:<layer>:<r0c0,r0c1,...>;<r1c0,...>;..."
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
    // A Tier-0 plain value is written as its decimal: read it as that double.
    // (Going through the core parser stores the reciprocal of a sub-unit
    // number and changed about 7% of them by one ulp.)
    var plain = Number(s);
    if (s !== "" && isFinite(plain) && (plain !== 0 || !/[1-9]/.test(s.replace(/[eE].*$/, "")))) return MetaNum.from(plain);
    return new MetaNum(s);
  }

  // ── 2. Compact Bit-Exact Binary Codec ───────────────────────────────────
  // Sign codes (3 bits): 0=zero, 1=+1, 2=-1, 3=+2, 4=-2, 5=NaN, 6=+Inf, 7=-Inf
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

  function decodeSignCode(code) {
    if (code === 0) return 0;
    if (code === 1) return 1;
    if (code === 2) return -1;
    if (code === 3) return 2;
    if (code === 4) return -2;
    return NaN;
  }

  function writeVarint(out, n) {
    var v = Math.floor(n);
    while (v >= 0x80) {
      out.push((v & 0x7f) | 0x80);
      v = Math.floor(v / 128);
    }
    out.push(v & 0x7f);
  }

  function readVarint(bytes, state) {
    var result = 0;
    var mul = 1;
    while (state.pos < bytes.length) {
      var b = bytes[state.pos++];
      result += (b & 0x7f) * mul;
      if ((b & 0x80) === 0) return result;
      mul *= 128;
    }
    throw new Error("[MetaNum+ Codec] Truncated varint");
  }

  var f64Buf = new ArrayBuffer(8);
  var f64View = new DataView(f64Buf);
  var f64Bytes = new Uint8Array(f64Buf);

  function writeF64(out, val) {
    f64View.setFloat64(0, val, true);
    for (var i = 0; i < 8; i++) out.push(f64Bytes[i]);
  }

  function readF64(bytes, state) {
    for (var i = 0; i < 8; i++) f64Bytes[i] = bytes[state.pos++];
    return f64View.getFloat64(0, true);
  }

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
      out.push(code << 1); // bit 0 = 0 (Tier 0)
      writeVarint(out, m.eLayer);
      writeF64(out, m.mag);
      return new Uint8Array(out);
    }
    var c = m.inner;
    var cCode = encodeSignCode(c.sign, false, false, false);
    out.push((cCode << 1) | 1); // bit 0 = 1 (Tier 1)
    writeVarint(out, c.layer);
    writeVarint(out, c.array.length);
    for (var i = 0; i < c.array.length; i++) {
      var row = c.array[i];
      writeVarint(out, row.length);
      for (var j = 0; j < row.length; j++) writeF64(out, row[j]);
    }
    return new Uint8Array(out);
  }

  function fromBinary(bytes) {
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (u8.length === 0) return MetaNum.ZERO;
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

  // ── 3. URL-Safe Base64 (No Padding) ─────────────────────────────────────
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  var B64_REV = new Int16Array(128).fill(-1);
  for (var bi = 0; bi < B64.length; bi++) B64_REV[B64.charCodeAt(bi)] = bi;

  function toBase64(x) {
    var u8 = toBinary(x);
    var out = "";
    var i = 0;
    for (; i + 2 < u8.length; i += 3) {
      var n = (u8[i] << 16) | (u8[i + 1] << 8) | u8[i + 2];
      out += B64[(n >>> 18) & 63] + B64[(n >>> 12) & 63] + B64[(n >>> 6) & 63] + B64[n & 63];
    }
    if (i < u8.length) {
      var a = u8[i];
      var b = i + 1 < u8.length ? u8[i + 1] : 0;
      var n2 = (a << 16) | (b << 8);
      out += B64[(n2 >>> 18) & 63] + B64[(n2 >>> 12) & 63];
      if (i + 1 < u8.length) out += B64[(n2 >>> 6) & 63];
    }
    return out;
  }

  function fromBase64(str) {
    var s = str.replace(/=+$/, "");
    var len = s.length;
    var outLen = Math.floor((len * 3) / 4);
    var u8 = new Uint8Array(outLen);
    var p = 0;
    for (var i = 0; i < len; i += 4) {
      var c0 = B64_REV[s.charCodeAt(i)];
      var c1 = B64_REV[s.charCodeAt(i + 1)];
      var c2 = i + 2 < len ? B64_REV[s.charCodeAt(i + 2)] : 0;
      var c3 = i + 3 < len ? B64_REV[s.charCodeAt(i + 3)] : 0;
      var n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
      u8[p++] = (n >>> 16) & 255;
      if (p < outLen) u8[p++] = (n >>> 8) & 255;
      if (p < outLen) u8[p++] = n & 255;
    }
    return fromBinary(u8);
  }

  var codec = {
    toCanonicalString: toCanonicalString,
    fromCanonicalString: fromCanonicalString,
    toBinary: toBinary,
    fromBinary: fromBinary,
    toBase64: toBase64,
    fromBase64: fromBase64
  };

  MetaNum.prototype.toCanonicalString = function () { return toCanonicalString(this); };
  MetaNum.prototype.toBinary = function () { return toBinary(this); };
  MetaNum.prototype.toBase64 = function () { return toBase64(this); };
  MetaNum.toCanonicalString = toCanonicalString;
  MetaNum.fromCanonicalString = fromCanonicalString;
  MetaNum.toBinary = toBinary;
  MetaNum.fromBinary = fromBinary;
  MetaNum.toBase64 = toBase64;
  MetaNum.fromBase64 = fromBase64;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = codec;
  } else {
    globalScope.MetaNumCodec = codec;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : global);
