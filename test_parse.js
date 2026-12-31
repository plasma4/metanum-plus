"use strict";

// Lenient readers (MetaNum.Parse, in metanum-plus.js) behind MetaNum.fromHyperE, MetaNum.fromBeaf
// and MetaNum.parseNotation.

const assert = require("assert");
const MetaNum = require("./index.js");
const Core = require("./metanum.js");
const Parse = require("./metanum-plus.js").Parse;

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failed++;
    console.error("FAIL |", name, "|", err.message);
  }
}

const tower = MetaNum.TEN.tetrate(100);          // 10^^100
const towerRec = tower.rec();

check("reciprocal spellings: 1/X, 1/(X), X⁻¹, X^-1, in Hyper-E and BEAF", () => {
  ["1/E1#100", "1/(E1#100)", "1 / E1#100", "1 / (E1#100)", "E1#100⁻¹", "E1#100^-1", "(E1#100)^-1"].forEach((s) => {
    assert.ok(MetaNum.fromHyperE(s).eq(towerRec), "fromHyperE " + s);
    assert.ok(MetaNum.parseNotation(s).eq(towerRec), "parseNotation " + s);
  });
  ["1/{10,100,2}", "1/({10,100,2})", "{10,100,2}⁻¹", "{10,100,2}^-1", "1 / {10, 100, 2}"].forEach((s) => {
    assert.ok(MetaNum.fromBeaf(s).eq(towerRec), "fromBeaf " + s);
    assert.ok(MetaNum.parseNotation(s).eq(towerRec), "parseNotation " + s);
  });
  assert.ok(MetaNum.fromHyperE("-1/E1#100").eq(towerRec.neg()));
  assert.ok(MetaNum.fromBeaf("-1/{10,{10,100},2}").eq(new MetaNum("FE100").rec().neg()));
  // a parenthesis that belongs to the expression is not stripped
  assert.ok(MetaNum.fromHyperE("1/E1#(E100)").eq(new MetaNum("FE100").rec()));
  assert.ok(MetaNum.parseNotation("1 / E1#(E100)").eq(new MetaNum("FE100").rec()));
  // prefix and suffix together cancel
  assert.ok(MetaNum.fromHyperE("1/E1#100⁻¹").eq(tower));
  assert.ok(MetaNum.parseNotation("1/4").eq(0.25));
});

check("splitReciprocal reports sign, reciprocal and body", () => {
  assert.deepStrictEqual(Parse.splitReciprocal("-1/(E1#100)"), { negative: true, reciprocal: true, body: "E1#100" });
  assert.deepStrictEqual(Parse.splitReciprocal("{10,5}⁻¹"), { negative: false, reciprocal: true, body: "{10,5}" });
  assert.deepStrictEqual(Parse.splitReciprocal("E1#(E100)"), { negative: false, reciprocal: false, body: "E1#(E100)" });
});

check("fromHyperE: NaN, not 0, for text that is not Hyper-E", () => {
  ["hello", "E10##3", "E1#x", "E#", "", "{10,5}", "1/"].forEach((s) => {
    assert.ok(MetaNum.fromHyperE(s).isNaN(), JSON.stringify(s) + " -> " + MetaNum.fromHyperE(s).toString());
  });
  assert.ok(MetaNum.fromHyperE("0").eq(0));
  assert.ok(MetaNum.fromHyperE("12345").eq(12345));
  assert.ok(MetaNum.fromHyperE("E1#1#(E1#1#3)#2").eq(new MetaNum("GGFF10")));
  // what toHyperE() writes for values Hyper-E cannot spell still reads back
  const k3 = MetaNum.TEN.expande(3);
  assert.ok(MetaNum.fromHyperE(k3.toHyperE()).eq(k3));
  // letter text is accepted as before
  assert.ok(MetaNum.fromHyperE("F100").eq(tower));
});

check("fromBeaf: {0}, and NaN for malformed arrays", () => {
  assert.ok(MetaNum.fromBeaf("{0}").eq(0));
  assert.ok(MetaNum.fromBeaf(new MetaNum(0).toBeaf()).eq(0));
  ["{}", "{10,,2}", "{10,0}", "{10,2}}", "10,2", "1/{0}"].forEach((s) => {
    assert.ok(MetaNum.fromBeaf(s).isNaN(), s);
  });
});

check("letters are applied in the order written", () => {
  // the core parser sorts letters by level: "FG10" became G(F10)
  assert.ok(MetaNum.parseNotation("FG10").eq(MetaNum.TEN.arrow(3)(11)), "FG10 = F(G10) = G11");
  assert.ok(MetaNum.parseNotation("EF100").eq(MetaNum.TEN.tetrate(101)), "EF100 = 10^(F100) = F101");
  assert.ok(MetaNum.parseNotation("EEF100").eq(MetaNum.TEN.tetrate(102)));
  assert.ok(MetaNum.parseNotation("FG10").lt(MetaNum.parseNotation("GF10")));
  assert.ok(MetaNum.parseNotation("-FG10").eq(MetaNum.TEN.arrow(3)(11).neg()));
  // descending order is unchanged
  ["GF10", "GGFF10", "F E^7 3117.1779252", "GGFE^8 10000000000", "F^104 E^38 10303.78", "HG10"].forEach((s) => {
    assert.ok(MetaNum.parseNotation(s).eq(new MetaNum(s)), s);
    assert.ok(MetaNum.fromCore(Parse.readLetters(s)).eq(new MetaNum(s)), "readLetters " + s);
  });
});

check("a mantissa before a letter adds log10 to that letter's height", () => {
  // format() prints FF10 as "F1.000F10", which read as 0
  const ff = new MetaNum("FF10");
  assert.strictEqual(ff.format({ oneLevel: false }), "F1.000F10");
  assert.strictEqual(ff.format(), "1.000G3"); // 10^^10^^10 = 10^^^3
  assert.ok(MetaNum.parseNotation("1.000G3").eq(ff));
  assert.ok(MetaNum.parseNotation("F1.000F10").eq(ff));
  assert.ok(MetaNum.parseNotation("3.162G5").eq(MetaNum.TEN.arrow(3)(5 + Math.log10(3.162))));
  const g = MetaNum.TEN.arrow(3)(5 + Math.log10(3.3));
  assert.ok(MetaNum.parseNotation("N3.3G5").eq(g.arrow(10)(g)) || MetaNum.parseNotation("N3.3G5").eq(MetaNum.TEN.arrow(10)(g)));
  assert.ok(MetaNum.parseNotation("Z3").eq(MetaNum.TEN.arrow(22)(3)));
});

check("readLetters declines text that is not letter text", () => {
  ["1.5E10", "1e10", "12345", "AaFFF E^7 3117", "E-320", "12 34", "F", "", "{10,5}", "1.235M"].forEach((s) => {
    assert.strictEqual(Parse.readLetters(s), null, s);
  });
});

check("toString() of core values reads the same through readLetters as through the core", () => {
  const values = [new Core("EE100"), new Core("F100"), new Core("FE100"), new Core("GGFF10"), new Core("H10"),
    Core.arrow(10, 3, 2.5), Core.arrow(10, 4, 3.3), Core.arrow(10, 7, 4.75), Core.BEAF(3, 3, 3), Core.fromArray([123456, 5, 3, 2, 1])];
  values.forEach((v) => {
    const text = v.toString();
    const back = Parse.readLetters(text);
    // toString() keeps a limited number of digits of r0[0], so the reference
    // is the core's own reading of the text, not v
    assert.ok(back !== null && back.eq(new Core(text)), text + " -> " + (back === null ? "null" : back.toString()));
  });
});

console.log("Parse suite: " + passed + " passed, " + failed + " failed");
if (failed) process.exitCode = 1;
