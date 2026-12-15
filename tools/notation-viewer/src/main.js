// Bundle entry (build.mjs): loads MetaNum+ through the package entry point, the merge candidates the
// page needs, then the page itself. Everything the viewer uses from the library goes through the
// MetaNum class (index.js), format-metanum.js and metanum-notation.js.
'use strict';
const MetaNum = require('../../../index.js');
const Letter = require('../../../format-metanum.js');
const Notation = require('../../../metanum-notation.js');
const SGH = require('../../merge-candidates/sgh.tmp.js')(MetaNum);
const HR = require('../../merge-candidates/hardy-read.tmp.js')(MetaNum);
const LP = require('../../merge-candidates/letter-string-parse.tmp.js')(MetaNum, (v) => Letter.format(v.toCore ? v.toCore() : v));
const makeCore = require('./core.js');

window.MetaNum = MetaNum;
window.__WB_CORE = makeCore(MetaNum, Letter, { SGH, HR, LP, Notation });
require('./notes.js');
require('./app.js');
