// node tools/notation-viewer/test-ui.mjs — runs the bundled scripts against a stub DOM
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const html = readFileSync(new URL('./dist/notation-viewer.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const els = new Map();
function el(id) {
  if (!els.has(id)) {
    const listeners = {};
    els.set(id, { id, innerHTML: '', textContent: '', value: { expr: '', base: '10', letterMode: 'dlsdl', ypar: '2', preset: '' }[id] ?? '', dataset: {}, children: [],
      clientWidth: 900, scrollLeft: 0, offsetLeft: 0, width: 0, height: 230, listeners,
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); }, appendChild(c) { this.children.push(c); },
      getBoundingClientRect: () => ({ left: 0, top: 0 }), querySelector: () => null, closest: () => null });
  }
  return els.get(id);
}
const timers = [];
const sandbox = { console,
  document: { getElementById: el, createElement: () => el('tmp' + Math.random()) }, location: { hash: '' }, devicePixelRatio: 1,
  addEventListener: () => {}, setTimeout: (fn) => timers.push(fn) };
const flush = () => { while (timers.length) timers.shift()(); };
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const t0 = Date.now();
for (const s of scripts) vm.runInContext(s, sandbox, { filename: 'bundle.js' });
flush();
console.log('initial render', Date.now() - t0, 'ms; err:', JSON.stringify(el('err').textContent), '| current:', el('curFmt').textContent);
const press = (group, label) => { const b = el(group).children.find((c) => c.textContent === label); b.listeners.click[0](); return el('err').textContent; };
const submit = (expr) => { el('expr').value = expr; el('exprForm').listeners.submit[0]({ preventDefault() {} }); return el('err').textContent; };
let bad = 0;
for (const e of ['10^^10', '3^^^3', '10{ω+1}10', '{10,10,1,2}', 'hardy(1e11)', 'E100#2', 'Aa100', '!Aa3', 'eps(100)', 'eps(MSI)', '100^^100+5', '10{w^2+w*3+4}10', '2^53']) {
  const t = Date.now(); const err = submit(e); flush(); if (err) bad++;
  console.log('expr', e.padEnd(18), (Date.now() - t + 'ms').padEnd(7), err ? 'ERR ' + err : el('curFmt').textContent, '| SGH:', (el('hier').innerHTML.match(/SGH, b = 10<\/td><td class="v ">(.*?) ≈/) || [])[1]?.replace(/<[^>]+>/g, '').slice(0, 60));
}
submit('1e100');
for (const [g, labels] of [['opsGrow', ['+1', '10^x', '10↑↑x', '10{ω}x', '10{ε₀}x']], ['opsReduce', ['peel', 'strip', 'log₁₀', 'slog₁₀']], ['opsHier', ['H_x(10)']]]) {
  for (const l of labels) { submit('5'); const err = press(g, l); flush(); if (err && !/nothing to remove/.test(err)) { bad++; } console.log('op', l.padEnd(10), err ? 'ERR ' + err : el('curFmt').textContent); }
}
el('base').value = '3'; el('base').listeners.change[0](); console.log('base 3 render err:', JSON.stringify(el('err').textContent));
console.log('ladder cards:', (el('ladder').innerHTML.match(/class="lcard/g) || []).length, '| notes length', el('notes').innerHTML.length);
console.log(bad ? bad + ' UI errors' : 'UI smoke test passed');
process.exitCode = bad ? 1 : 0;
