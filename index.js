"use strict";

/**
 * MetaNum+ Unified Entrypoint (`index.js`)
 *
 * Loads the unified 2-tier `MetaNum` class and attaches all MetaNum+ modules:
 *   - Scorer    (`createScorer`, `createDefaultScorer`)
 *   - Codec     (`toCanonicalString`, `fromCanonicalString`, `toBinary`, `fromBinary`, `toBase64`, `fromBase64`)
 *   - Formatter (`createFormatter`, `format`, `parseNotation`, and `x.format(options)`)
 *   - Ordinals  (`formatHierarchy`, `parseHierarchy`, `maximize`, `hereditaryOrdinal`)
 *   - Inverse   (`toRank`, `megaLog`, `megaRoot`, `megaLevel`)
 */
var MetaNum = require("./metanum-plus.js");
require("./metanum-scorer.js");
require("./metanum-codec.js");
require("./metanum-format.js");
require("./metanum-ordinals.js");
require("./metanum-inverse.js");

module.exports = MetaNum;
