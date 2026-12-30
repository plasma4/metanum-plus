"use strict";
// format() from score 0 to 100 (metanum-scorer.js), read back by the README's letter rules alone: the text of a
// larger value never stands for a smaller one, and names stay short. This is what caught the invented mantissas
// above Aa ("2.511Ab7" before "2.223Ab7") and the levels that all printed "!1.000I10".
//   node test_display.js [from] [to] [step]     lists every text with --list
const M = require("./index.js"), bands = M.createBandScorer();

// ── the reader ──
const SY="!@#$%&~<>?";
function lev(tok){ // token -> ordinal coefficients, little-endian
  if(/^[A-Z]$/.test(tok))return [tok.charCodeAt(0)-68];
  const up=tok.charCodeAt(0)-64,low=[...tok.slice(1)].map(c=>c.charCodeAt(0)-97).reverse();return low.concat(up)}
// key: [layer, [level...]] comparable description of token applied to x, as a real "level index" list
function parse(t){let layer=0,s=t;const e=/ε([\d,]+)$/.exec(s);if(e){layer=+e[1].replace(/,/g,"")+ (0);s=s.slice(0,e.index)}
  while(SY.includes(s[0])){layer+=SY.indexOf(s[0])+1;s=s.slice(1)}
  const m=/^((?:[A-Z][a-z]*)*?)([\d,]+(?:\.\d+)?)(?:([A-Z][a-z]*)([\d,]+)(?:E([\d,]+))?)?$/.exec(s);if(!m)return null;
  const n=x=>Number(x.replace(/,/g,""));return {layer,pre:m[1].match(/[A-Z][a-z]*/g)||[],a:n(m[2]),tok:m[3],b:m[4]?n(m[4]):0,ee:m[5]}}
// key of a text: [level coefficients B, h] with text = 10{B+1}h, 2 <= h < 10 (README rules), from the text alone
const cmpL=(a,b)=>{const n=Math.max(a.length,b.length);for(let i=n-1;i>=0;i--){const d=(a[i]||0)-(b[i]||0);if(d)return d}return 0};
const inc=a=>[(a[0]||0)+1,...a.slice(1)];
const slog=h=>h<=10?Math.log10(h):1+slog(Math.log10(h));
function norm(B,h){if(h>10+1e-9){let z=1;if(B.length===1){z=slog(h);for(let i=3;i<=B[0]+2;i++)z=1+Math.log10(z)}h=1+z+1e-6;B=inc(B)}return [B,h]}
// argument at letter level A of a value given by key k (k below 10{A}10)
function argAt(A,k){ // successor A: x = 1 + log10(arg at A-1); limit A: digits of the level
  if(typeof k==="number")return k<=10?Math.log10(k):1;                 // plain number: 10{A}x = 10^x up to 10, then flat
  const [B,h]=k;
  if(cmpL(B,A)>=0)throw Error("above");
  if(A[0]>0){const P=[A[0]-1,...A.slice(1)];return cmpL(B,P)===0?h:1+Math.log10(Math.min(10,Math.max(1,argAt(P,k))))}
  const z=A.findIndex(c=>c>0),D=A.slice();D[z]--;                        // D + w^z, digits below z
  if(z<1)return 1;for(let i=A.length-1;i>=z;i--)if((B[i]||0)!==(D[i]||0))return 1;
  let y=0;for(let i=z-1;i>=0;i--)y+=((B[i]||0)+(i===0?Math.log(h/2)/Math.log(5):0))/Math.pow(10,z-1-i);return Math.max(1,y)}
function value(p){const seq=p.pre.concat(p.tok?[p.tok]:[]);let k;
  if(!p.tok)k=p.a;else{const x=/a$/.test(p.tok)&&p.tok.length>1?p.b+Math.log(p.a/2)/Math.log(5):p.b+Math.log10(p.a);const A=lev(p.tok);k=apply(A,x)}
  for(const t of p.pre.slice().reverse())k=apply2(lev(t),k);return k}
function apply(A,x){ if(A.length===1&&A[0]===1)return x<=10?Math.pow(10,x):norm([0],x); // 10^x = 10{1}x
  if(A[0]>0){if(x>=2)return norm([A[0]-1,...A.slice(1)],x);if(x<=1)return Math.pow(10,x);return apply([A[0]-1,...A.slice(1)],Math.pow(10,x-1))}
  const z=A.findIndex(c=>c>0),D=A.slice();D[z]--;let y=x;const B=D.slice();for(let i=z-1;i>=0;i--){const d=Math.floor(y+1e-9);B[i]=(B[i]||0)+d;y=(y-d)*(i?10:1)}while(B.length>1&&!B[B.length-1])B.pop();return [B,2*Math.pow(5,Math.max(0,y))]}
function apply2(A,k){ // 10{A}(k)
  if(typeof k==="number")return apply(A,k);const N=inc(A);
  if(cmpL(k[0],A)>0)return k;return norm(A,1+argAt(N,cmpL(k[0],A)===0?k:k))}
const lt=(a,b)=>{if(typeof a==="number"&&typeof b==="number")return a<b*(1-2e-3);if(typeof a==="number")return true;if(typeof b==="number")return false;const c=cmpL(a[0],b[0]);return c?c<0:a[1]<b[1]-2e-3*a[1]};

const from = +process.argv[2] || 0, to = +process.argv[3] || 100, step = +process.argv[4] || 0.02;
let count = 0, down = 0, unread = 0, long = 0, last = null;
const fail = (what) => { if (down + unread + long <= 12) console.log("FAIL | " + what); };
for (let i = 0; from + i * step <= to + 1e-9; i++) {
  const score = +(from + i * step).toFixed(4), text = bands.fromScore(score).format(), read = parse(text);
  if (process.argv.includes("--list")) console.log(score + "  " + text);
  count++;
  if (text.replace(/[\d.,]/g, "").length > 16) { long++; fail("long name at " + score + ": " + text); }
  if (read === null) { unread++; fail("cannot read " + text + " at " + score); continue; }
  // a letter with an exponent ("E1E3,162"): 10^ on the number behind it
  if (read.ee) { read.pre.push(read.tok); read.a = read.b === 0 ? read.a : read.b; read.tok = "E"; read.b = Number(read.ee.replace(/,/g, "")); }
  // !Aa2 and !Aa3 are 10{ω²}10 and 10{ω³}10, which also have names without "!"
  const short = read.layer === 1 && read.tok === "Aa" && read.a === 2 && read.pre.length === 0 && read.b < 4;
  if (short) read.layer = 0;
  const at = short ? [Array(read.b).fill(0).concat(1), 2] : value(read);
  if (last && (read.layer < last.layer || read.layer === last.layer && lt(at, last.at))) { down++; fail("goes down at " + score + ": " + last.text + " -> " + text); }
  last = { layer: read.layer, at: at, text: text };
}
console.log("DISPLAY | texts=" + count + " down=" + down + " unread=" + unread + " long=" + long);
process.exit(down + unread + long > 0 ? 1 : 0);
