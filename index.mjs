/**
 * ES module entry point (`import MetaNum from "metanum-plus"`).
 *
 * It re-exports index.js, so the class here is the same object that `require("metanum-plus")`
 * and the subpaths (`metanum-plus/compat`, `metanum-plus/metanum-format.js`, ...) use. A
 * bundled copy would be a second class, whose values the others do not recognise.
 * `dist/metanum-plus.mjs` is built from this file, for browsers without a bundler.
 */
import MetaNum from "./index.js";

export default MetaNum;
export { MetaNum };
export const Core = MetaNum.Core;
export const createScorer = MetaNum.createScorer;
export const createBandScorer = MetaNum.createBandScorer;
export const createFormatter = MetaNum.createFormatter;
export const format = MetaNum.format;
export const parseNotation = MetaNum.parseNotation;
export const toCanonicalString = MetaNum.toCanonicalString;
export const fromCanonicalString = MetaNum.fromCanonicalString;
export const toBinary = MetaNum.toBinary;
export const fromBinary = MetaNum.fromBinary;
export const toBase64 = MetaNum.toBase64;
export const fromBase64 = MetaNum.fromBase64;
export const readHardy = MetaNum.readHardy;
export const formatHierarchy = MetaNum.formatHierarchy;
export const parseHierarchy = MetaNum.parseHierarchy;
export const maximize = MetaNum.maximize;
export const hereditaryOrdinal = MetaNum.hereditaryOrdinal;
export const toRank = MetaNum.toRank;
export const megaLog = MetaNum.megaLog;
export const megaRoot = MetaNum.megaRoot;
export const megaLevel = MetaNum.megaLevel;
