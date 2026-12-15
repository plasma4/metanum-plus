"use strict";

/**
 * MetaNum+ entry point (`index.js`).
 *
 * `metanum-plus.js` is the two-tier `MetaNum` class with its lenient readers
 * (`MetaNum.Parse`), lossless codec (`toCanonicalString`, `toBinary`,
 * `toBase64`, ...) and mega-inverses (`toRank`, `megaLog`, `megaRoot`,
 * `megaLevel`). This file adds the optional feature modules:
 *   - Scorer    (`createScorer`, `createDefaultScorer`)
 *   - Formatter (`createFormatter`, `format`, `parseNotation`, and `x.format(options)`)
 *   - Ordinals  (`formatHierarchy`, `parseHierarchy`, `maximize`, `hereditaryOrdinal`)
 */
var MetaNum = require("./metanum-plus.js");
require("./metanum-scorer.js");
require("./metanum-format.js");
require("./metanum-ordinals.js");

module.exports = MetaNum;
