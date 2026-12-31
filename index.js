"use strict";

/**
 * MetaNum+ entry point (`index.js`).
 *
 * `metanum-plus.js` is the two-tier `MetaNum` class with its lenient readers
 * (`MetaNum.Parse`), lossless codec (`toCanonicalString`, `toBinary`,
 * `toBase64`, ...) and mega-inverses (`toRank`, `megaLog`, `megaRoot`,
 * `megaLevel`). This file adds the optional feature modules:
 *   - Scorer    (`createScorer`, `createBandScorer`)
 *   - Formatter (`createFormatter`, `format`, `parseNotation`, and `x.format(options)`)
 *   - Hardy     (`readHardy`, and the notations "hh" and "fgh" of the formatter)
 *   - Slow-growing (`MetaNum.sgh`, and the notation "sgh" of the formatter)
 *   - Ordinals  (`formatHierarchy`, `parseHierarchy`, `maximize`, `hereditaryOrdinal`)
 */
var MetaNum = require("./metanum-plus.js");
require("./metanum-scorer.js");
require("./metanum-format.js");
require("./metanum-ordinals.js");
require("./metanum-hardy.js");
require("./metanum-sgh.js");

module.exports = MetaNum;
