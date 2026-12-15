// Browser smoke test: node test-browser.mjs [screenshot.png]   (CHROME=/path/to/chrome to override)
// Loads dist/notation-viewer.html in headless Chromium, presses every calculator button from several start values,
// and reports page exceptions and unexpected errors.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
const file = new URL('./dist/notation-viewer.html', import.meta.url).pathname; const shot = process.argv[2]; const CHROME = process.env.CHROME || '/Applications/Chromium.app/Contents/MacOS/Chromium';
const dir = mkdtempSync('/tmp/chr-');
const port = 9300 + Math.floor(Math.random() * 500);
const chr = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + dir, '--window-size=1500,1100', '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await wait(200); } }
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else if (d.method === 'Runtime.consoleAPICalled') console.log(d.params.type + ': ' + d.params.args.map((a) => a.value ?? a.description).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC: ' + JSON.stringify(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1100, deviceScaleFactor: 1, mobile: false });
const SWEEP = "(async () => { const w = (ms) => new Promise(r => setTimeout(r, ms)); const out = []; const errs = [];\n window.addEventListener('error', e => errs.push(e.message));\n const groups = ['opsGrow','opsReduce','opsHier'];\n for (const start of ['5', '1e100', '10^^10', '10^^1e54', 'G10', 'F4.202F5', 'Aa100', '10{ω+1}10', 'eps(100)']) {\n   for (const g of groups) for (const btn of document.querySelectorAll('#' + g + ' button')) {\n     document.getElementById('expr').value = start; document.getElementById('exprForm').requestSubmit(); await w(5);\n     const t = performance.now(); btn.click(); const dt = performance.now() - t; await w(5);\n     const e = document.getElementById('err').textContent;\n     if ((e && !/nothing to remove|NaN \\(operation undefined here\\)|past metanum's ceiling|only Cantor-normal-form/.test(e)) || dt > 1500) out.push(start + ' :: ' + btn.textContent + ' :: ' + Math.round(dt) + 'ms :: ' + (e || document.getElementById('curFmt').textContent));\n   }\n }\n const q = (id) => document.getElementById(id); const sghErr = () => { const e = q('sghOut').querySelector('.err'); return e ? e.textContent : ''; };\n for (const o of ['w^w', 'e_0', 'z_0', 'e_{z_0+1}', 'phi(w,1)', 'phi(w*2,0)']) { q('sghOrd').value = o; const t = performance.now(); q('sghGo').click(); const dt = performance.now() - t; const e = sghErr(); out.push('sgh ' + o + ' ' + Math.round(dt) + 'ms ' + (e ? 'err ' + e : q('sghOut').querySelector('td.v') ? 'ok' : 'empty')); if (dt > 1500) out.push(' :: slow sgh ' + o); }\n for (const v of ['10^^^10.5', '10{6}12', '1e30']) { q('expr').value = v; q('exprForm').requestSubmit(); await w(5); const t = performance.now(); q('sghInv').click(); const dt = performance.now() - t; out.push('inv ' + v + ' ' + Math.round(dt) + 'ms ' + (sghErr() || q('sghOrd').value.slice(0, 60))); if (dt > 2500 || sghErr()) out.push(' :: inv ' + v); }\n q('sghRef').click(); await w(4000); out.push('ref pending cells: ' + [...q('sghOut').querySelectorAll('td.v')].filter(c => c.textContent === '…').length + ' / ' + q('sghOut').querySelectorAll('td.v').length);\n q('sghLev').click(); out.push('levels rows ' + q('sghOut').querySelectorAll('tr').length + ' ' + sghErr());\n document.getElementById('base').value = 3; document.getElementById('base').dispatchEvent(new Event('change')); document.getElementById('base').dispatchEvent(new Event('input')); await w(1500);\n out.push('base3: ' + document.getElementById('err').textContent + ' | ' + [...document.querySelectorAll('#hier tr')].map(r => r.innerText.replace(/\\s+/g,' ')).slice(-1)[0]);\n document.getElementById('letterMode').value = 'psicubed'; document.getElementById('letterMode').dispatchEvent(new Event('change'));\n for (const e of ['J5', 'K3', 'L2.5', 'M2', 'N2']) { document.getElementById('expr').value = e; document.getElementById('exprForm').requestSubmit(); await w(50); out.push(e + ' -> ' + document.getElementById('curFmt').textContent + ' ' + document.getElementById('err').textContent); }\n return { out, errs }; })()\n";
const t0 = Date.now();
await send('Page.navigate', { url: 'file://' + file });
await wait(1500);
const r = await send('Runtime.evaluate', { expression: SWEEP, awaitPromise: true, returnByValue: true });
console.log(logs.join('\n'));
const res = r.result?.result?.value;
console.log(JSON.stringify(res ?? r.result, null, 1));
const failed = !res || res.errs.length || res.out.some((l) => / :: /.test(l) || /base3: \S/.test(l));
console.log(failed ? 'BROWSER TEST FAILED' : 'browser test passed');
process.exitCode = failed ? 1 : 0;
if (shot) {
  const s = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!process.env.FULL, clip: process.env.CLIP ? { ...JSON.parse(process.env.CLIP), scale: 1 } : undefined });
  writeFileSync(shot, Buffer.from(s.result.data, 'base64'));
}
ws.close(); chr.kill(); await wait(300); rmSync(dir, { recursive: true, force: true });
