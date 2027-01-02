// metanum-words.js: names of the powers of 1000, written and read.
//
//   illion(1)  "million"      illion(10) "decillion"      illion(100) "centillion"      illion(1000) "millinillion"
//   exponentOf("quadrillion")  15        exponentOf("Qa")  15       exponentOf("Q")  18
//
// Long names follow Conway and Wechsler, with the dictionary's forms for 15, 16 and 19 (quindecillion, sexdecillion,
// novemdecillion). Every n has a name: a group of three digits each, "million" + "nillion" is 10^3003, millinillion.
// Short scale only: a billion is 10^9.
(function (root, factory) {
  var node = typeof module === "object" && module.exports, api = factory();
  if (node) module.exports = api; else root.MetaNumWords = api;
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var SMALL = ["n", "m", "b", "tr", "quadr", "quint", "sext", "sept", "oct", "non"];
  var UNITS = ["", "un", "duo", "tre", "quattuor", "quin", "se", "septe", "octo", "nove"];
  // each with the letters that decide what the unit in front ends in: septen-, novem-, tres-, sex-
  var TENS = [["", ""], ["deci", "N"], ["viginti", "MS"], ["triginta", "NS"], ["quadraginta", "NS"], ["quinquaginta", "NS"], ["sexaginta", "N"], ["septuaginta", "N"], ["octoginta", "MX"], ["nonaginta", ""]];
  var HUNDREDS = [["", ""], ["centi", "NX"], ["ducenti", "N"], ["trecenti", "NS"], ["quadringenti", "NS"], ["quingenti", "NS"], ["sescenti", "N"], ["septingenti", "N"], ["octingenti", "MX"], ["nongenti", ""]];

  // the part in front of "illion" for 0 to 999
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
  // the n-th -illion, 10^(3n + 3), for a whole n from 1 to 9e15
  function illion(n) {
    var text = "";
    for (; n >= 1; n = Math.floor(n / 1000)) text = group(n % 1000) + "illi" + text;
    return text + "on";
  }

  // What people write for a unit in front of a ten: quindec and quinquadec, sexdec and sedec, novemdec and novendec
  var READ_UNITS = [[""], ["un"], ["duo", "do"], ["tre", "tres"], ["quattuor", "quatuor"], ["quin", "quinqua", "quinque"], ["se", "ses", "sex"], ["septe", "septem", "septen"], ["octo"], ["nove", "novem", "noven"]];
  var groups = null;
  function readGroups() {
    groups = Object.create(null);
    SMALL.forEach(function (name, n) { groups[name] = n; });
    for (var n = 10; n < 1000; n++) READ_UNITS[n % 10].forEach(function (unit) {
      groups[(unit + TENS[Math.floor(n / 10) % 10][0] + HUNDREDS[Math.floor(n / 100)][0]).replace(/[ai]$/, "")] = n;
    });
  }
  // the n of a name in lower case, or 0
  function readIllion(name) {
    if (!/^(?:[a-z]+?illi)+ons?$/.test(name)) return 0;
    if (groups === null) readGroups();
    var n = 0, part = /([a-z]+?)illi/g, m;
    while ((m = part.exec(name))) { if (groups[m[1]] === undefined) return 0; n = n * 1000 + groups[m[1]]; }
    return n <= 3e15 ? n : 0;
  }

  // ── Short names ───────────────────────────────────────────────────────────
  // STANDARD: K M B T Qa Qi Sx Sp Oc No Dc, UDc, DDc … up to Ce. HYPER: the list of hyper-number, one or two characters each.
  var U = ["", "U", "D", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No"], T = ["", "Dc", "Vg", "Tg", "Qag", "Qig", "Sxg", "Spg", "Ocg", "Nog"];
  var STANDARD = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No"], i;
  for (i = 10; i < 100; i++) STANDARD.push(U[i % 10] + T[Math.floor(i / 10)]);
  STANDARD.push("Ce");
  var HYPER = ("|K|M|B|T|q|Q|s|S|O|N|D|Ud|Dd|Td|qd|Qd|sd|Sd|Od|Nd|V|Uv|Dv|Tv|qv|Qv|sv|Sv|Ov|Nv|t|Ut|Dt|Tt|qt|Qt|st|St|Ot|Nt|qr|Uq|Dq|Tq|qq|Qq|sq|Sq|Oq|Nq|" +
    "Qu|UQ|DQ|TQ|qQ|QQ|sQ|SQ|OQ|NQ|Sg|Us|Ds|Ts|qs|Qs|ss|Ss|Os|Ns|Sp|US|DS|TS|qS|QS|sS|SS|OS|NS|Og|Uo|Do|To|qo|Qo|so|So|Oo|No|Na|Un|Dn|Tn|qn|Qn|sn|Sn|On|Nn|C").split("|");

  // Reading: the standard names first, then the ones of hyper-number that are still free ("Sp" and "No" stay septillion and
  // nonillion), each as written; then in any case where only one name has that spelling. Q is a quintillion and q a quadrillion.
  var exact = Object.create(null), loose = Object.create(null);
  function put(names) {
    names.forEach(function (name, i) { if (name && exact[name] === undefined) exact[name] = 3 * i; });
  }
  function relax(names) {
    var seen = Object.create(null);
    names.forEach(function (name, i) {
      var low = name.toLowerCase();
      if (name && exact[name] === 3 * i && loose[low] === undefined) seen[low] = seen[low] === undefined ? 3 * i : null;
    });
    for (var low in seen) loose[low] = seen[low];
  }
  put(STANDARD); put(HYPER);
  [["Qd", 15], ["Qt", 18], ["O", 27], ["N", 30], ["De", 33], ["mil", 6], ["mill", 6], ["mio", 6], ["bil", 9], ["bn", 9], ["bln", 9], ["tn", 12], ["tril", 12], ["quad", 15], ["quint", 18]].forEach(function (p) {
    if (exact[p[0]] === undefined) exact[p[0]] = p[1];
    if (p[0].length > 1 && p[0] === p[0].toLowerCase()) loose[p[0]] = p[1];
  });
  relax(STANDARD); relax(["", "", "", "", "", "", "", "", "", "O", "N", "D"]);
  delete exact.t; // a small t is a trillion, as k, m and b are

  function shortExponent(name) {
    if (exact[name] !== undefined) return exact[name];
    var e = loose[name.toLowerCase()];
    return e === undefined || e === null ? null : e;
  }
  // 10^e for a long name, in any case: "thousand", "Million", "quadrillions"; null for other text
  function longExponent(name) {
    name = name.toLowerCase();
    if (name === "thousand" || name === "thousands") return 3;
    var n = readIllion(name);
    return n ? 3 * n + 3 : null;
  }
  function exponentOf(name) { var e = longExponent(name); return e === null ? shortExponent(name) : e; }

  var ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  var TIES = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  // "one hundred twenty-three million four hundred", "1.5 million", "a million", "2 million 500 thousand" as
  // [[123, 6], [400, 0]]: numbers with the exponents they are to be multiplied by. null for other text.
  function readWords(text) {
    var words = text.toLowerCase().replace(/(\d)(?=[a-z]{3})/g, "$1 ").replace(/(\de)-(?=\d)/g, "$1~").split(/[\s-]+/), out = [], now = null, power = 0, last = Infinity, step = 0;
    if (text.length > 2000) return null;
    for (var i = 0; i < words.length; i++) {
      var w = words[i], e;
      if (w === "and" && i > 0 && i < words.length - 1) continue;
      if (/^\d+(?:\.\d+)?(?:e[+~]?\d+)?$/.test(w)) { if (now !== null) return null; w = w.replace("~", "-").split("e"); now = Number(w[0]); power = Number(w[1] || 0); step = 1;
        if (power > -300 && now * Math.pow(10, power) < 1e15) { now *= Math.pow(10, power); power = 0; } // (1e400 is no double)
        continue;
      }
      if ((w === "a" || w === "an") && i === 0 && words.length > 1) { now = 1; step = 1; continue; }
      if (power && (ONES.indexOf(w) >= 0 || TIES.indexOf(w) >= 0 || w === "hundred")) return null;
      if (ONES.indexOf(w) >= 0) {
        e = ONES.indexOf(w);
        if (now !== null && !(step === 100 || step === 10 && e > 0 && e < 10)) return null; // "one two"
        now = (now || 0) + e; step = 1; continue;
      }
      if (TIES.indexOf(w) >= 0) { if (now !== null && step !== 100) return null; now = (now || 0) + 10 * (TIES.indexOf(w) + 2); step = 10; continue; }
      if (w === "hundred") { if (now === null || step === 100 || now >= 100) return null; now *= 100; step = 100; continue; }
      e = longExponent(w);
      if (e === null || now === null || e >= last) return null;
      out.push([now, e + power]); last = e; now = null; power = step = 0;
    }
    if (now !== null) { if (out.length && (now >= Math.pow(10, last) || Math.log10(now) + power >= last)) return null; out.push([now, power]); }
    return out.length ? out : null;
  }

  return { illion: illion, readIllion: readIllion, exponentOf: exponentOf, longExponent: longExponent, shortExponent: shortExponent, readWords: readWords, STANDARD: STANDARD, HYPER: HYPER };
});
