// Googology workbench UI. Depends on window.MetaNum, window.__WB_CORE (core.js, built in main.js) and window.NOTES_HTML.
(function () {
  'use strict';
  const M = window.MetaNum;
  const core = window.__WB_CORE;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const state = { cur: null, hist: [], idx: -1, b: 10, letterMode: 'dlsdl' };
  const libMax = core.LIBS.map((l) => ({ name: l.name, max: core.safe(l.max) }));

  // ───────────── evaluation & history ─────────────
  function showErr(msg) { $('err').textContent = msg || ''; }
  function setValue(v, label, push = true) {
    if (!(v instanceof M)) v = new M(v);
    if (v.isNaN()) throw new Error('result is NaN (operation undefined here)');
    if (!v.isFinite()) throw new Error('result is past metanum\'s ceiling (Infinity)');
    state.cur = v;
    if (push) {
      state.hist = state.hist.slice(0, state.idx + 1);
      state.hist.push({ v, label });
      state.idx = state.hist.length - 1;
    }
    renderAll();
  }
  function evaluate(src) {
    showErr('');
    try { setValue(core.parse(src, { letterMode: state.letterMode }), src); } catch (e) { showErr(e.message); }
  }
  function Y() { return core.parse($('ypar').value || '2', { letterMode: state.letterMode }); }
  function Yn() { const y = Y(); if (!y.lt(core.TWO53)) throw new Error('y must be below 2^53 here'); return y.toNumber(); }

  // ───────────── operations ─────────────
  function opNote(msg) { $('opnote').textContent = msg || ''; }
  const OPS = {
    opsGrow: [
      ['+1', (x) => x.add(1), 'x + 1 (lost once x > 2^53)'], ['+y', (x) => x.add(Y())], ['×y', (x) => x.mul(Y())], ['x²', (x) => x.pow(2)],
      ['x^y', (x) => x.pow(Y())], ['10^x', (x) => new M(10).pow(x)], ['e^x', (x) => x.exp()],
      ['x^x', (x) => x.pow(x)], ['x!', (x) => x.fact(), 'factorial (gamma(x + 1)); at ↑↑ and above it is one exponential up, which is all that changes there'],
      ['10↑↑x', (x) => new M(10).tetr(x), 'tetration; fractional heights are linear: 10↑↑(n+f) = (10^)^n 10^f'], ['x↑↑y', (x) => x.tetr(Y())],
      ['10↑↑↑x', (x) => new M(10).arrow(3)(x)], ['10↑^y x', (x) => new M(10).arrow(Yn())(x), 'y arrows'],
      ['10{ω}x', (x) => new M(10).aperiote(arg(x)), 'metanum: 10{ω}x = 10{x}x'], ['10{ω+1}x', (x) => new M(10).expande(arg(x))], ['10{ω·2}x', (x) => new M(10).aperioexpande(arg(x))],
      ['10{ω²}x', (x) => new M(10).aperionate(arg(x))], ['10{ω^ω}x', (x) => new M(10).iterate(arg(x))], ['10{ε₀}x', (x) => M.epsilonate(10, arg(x)), 'ε₀ level: x is the ω-tower height'],
    ],
    opsReduce: [
      ['−1', (x) => x.sub(1)], ['÷y', (x) => x.div(Y())], ['√x', (x) => x.sqrt()], ['log₁₀', (x) => x.log10()], ['ln', (x) => x.ln()],
      ['log_y', (x) => x.log10().div(Y().log10())], ['slog₁₀', (x) => x.slog(10), 'super-logarithm: the tower height h with 10↑↑h = x'], ['slog_y', (x) => x.slog(Yn())],
      ['ssrt', (x) => x.ssrt(), 'super-square-root: s with s^s = x'], ['hyper_log₁₀(y)', (x) => x.hyper_log(10)(Yn()), 'x such that 10{y}x = v (y arrows)'],
      ['peel', (x) => need(core.peel(x)), 'undo ONE application of the outermost stored operator (exact)'], ['strip', (x) => need(core.stripTop(x)), 'remove all applications of the outermost operator'],
      ['inv 10{ω}', (x) => x.inv_aperiote(10)], ['inv 10{ω+1}', (x) => x.inv_expande(10)], ['inv 10{ω·2}', (x) => x.inv_aperioexpande(10)],
      ['inv 10{ω²}', (x) => x.inv_aperionate(10)], ['inv 10{ω^ω}', (x) => x.inv_iterate(10)], ['inv 10{ε₀}', (x) => x.inv_epsilonate(10)], ['floor', (x) => x.floor()],
    ],
    opsHier: [
      ['H_x(10)', (x) => M.hardy(x), 'Hardy: ordinal read from x\'s decimal digits (1234 → ω³+ω²·2+ω·3+4)'],
      ['f_x(10)', (x) => core.fgh(x), 'FGH: f_α(10) = H_{ω^α}(10), α read from x\'s digits'],
      ['g: rebase 10→b', (x) => core.rebase(x, 10, state.b), 'read x hereditarily in base 10 (an ordinal below ε₀), evaluate g at base b (Goodstein base change)'],
      ['rebase b→10', (x) => core.rebase(x, state.b, 10)],
      ['PsiCubed Jx', (x) => core.PC.apply('J', x), 'Jx = 10{x}10'], ['Kx', (x) => core.PC.apply('K', x)], ['Lx', (x) => core.PC.apply('L', x)],
      ['Mx', (x) => core.PC.apply('M', x)], ['Nx', (x) => core.PC.apply('N', x)],
    ],
  };
  const arg = (x) => (x.lt(core.TWO53) ? x.toNumber() : x);
  function need(v) { if (!v) throw new Error('nothing to remove (plain number or layered value)'); return v; }
  for (const [id, list] of Object.entries(OPS)) {
    const box = $(id);
    for (const [label, fn, title] of list) {
      const btn = document.createElement('button');
      btn.textContent = label;
      if (title) btn.title = title;
      btn.addEventListener('click', () => {
        showErr(''); opNote('');
        try { setValue(fn(state.cur), label); } catch (e) { showErr(label + ': ' + e.message); }
      });
      box.appendChild(btn);
    }
  }

  // ───────────── renderers ─────────────
  function row(k, v, extra = '', cls = '') { return '<tr><td class="k">' + k + '</td><td class="v ' + cls + '">' + v + '</td>' + (extra !== null ? '<td class="n">' + extra + '</td>' : '') + '</tr>'; }
  function renderCurrent() {
    const v = state.cur;
    $('curFmt').textContent = core.fmt(v);
    const exact = v.lt(core.TWO53) && v.isint() ? ' · exact integer ' + v.toNumber().toLocaleString('en-US') : v.lt(core.TWO53) ? ' · ' + v.toNumber() : ' · past 2⁵³: only the top mantissa is exact';
    $('curFull').textContent = core.safe(() => core.F.formatFull(v), '') + exact;
    $('curLibs').innerHTML = libMax.map((l) => '<span class="lib ' + (l.max && v.lte(l.max) ? 'yes' : 'no') + '" title="max ' + esc(l.max ? core.fmt(l.max) : '?') + '">' + l.name + '</span>').join('');
  }
  function renderInternals() {
    const d = core.decode(state.cur);
    let h = '<div class="small">sign ' + d.sign + ' · layer ' + d.layer + ' · ' + d.json.array.length + ' row(s) · budget maxRows ' + M.maxRows + ', maxCols ' + M.maxCols + '</div>';
    h += '<table><tr><th>row</th><th>raw</th><th>meaning</th></tr>';
    d.rows.forEach((r) => { h += '<tr><td class="k">' + (r.idx === 0 ? 'array[0] (r-row)' : 'array[' + r.idx + ']' + (r.idx === d.rows.length - 1 ? ' ← outermost' : '')) + '</td><td class="v">' + esc(r.raw) + '</td><td class="v">' + esc(r.meaning) + '</td></tr>'; });
    h += '</table><div class="formula">' + esc(d.formula) + '</div>';
    h += '<div class="hint">JSON: <span class="mono">' + esc(JSON.stringify(d.json)) + '</span></div>';
    $('internals').innerHTML = h;
  }
  function renderNotations() {
    const list = core.notations(state.cur);
    const gd = (style) => esc(core.safe(() => core.gameDisplay(state.cur, { style }), '—'));
    $('notations').innerHTML = '<table>'
      + row('game display (arrows)', gd('arrow'), '12,345 → 1.234 M → 1.234e33 → e1.234e100 → 10↑↑1.2345 → 10↑³ 2.4567 → {10, 9.8765, 1, 2}', 'sugg')
      + row('game display (F prefix)', gd('letter'), 'F1.2345 = 10↑↑1.2345, G = 10↑↑↑, … Z = 22 arrows', 'sugg')
      + row('game display (F mantissa)', gd('mantissa'), '1.2345F5 = 10↑↑(5 + log₁₀1.2345), format-metanum\'s convention', 'sugg')
      + list.map((r) => row(r.name, esc(r.value), r.note ? esc(r.note) : '', r.cls || '')).join('') + '</table>';
  }
  let lastSGH = null, lastHH = null;
  function renderHier() {
    const v = state.cur, b = state.b;
    let h = '<table>';
    const hr = core.safe(() => core.hardyRead(v));
    lastHH = hr ? hr.beta : null;
    if (hr) {
      h += row('Hardy', 'H<sub>' + core.ordHTML(hr.beta) + '</sub>(10) ' + (hr.exact ? '= v <span class="tag exact">metanum.hardy(y) = v</span>' : '≈ v'), 'y = ' + esc(core.fmt(hr.y)) + ' read as an ordinal from its digits (hereditary base 10); H(y) = ' + esc(core.fmt(hr.at)));
      h += row('FGH', core.fghChainHTML(hr.chain, hr.beta.trunc), 'H<sub>ω^α·c + …</sub> = f<sub>α</sub><sup>c</sup> ∘ …');
    } else h += row('Hardy / FGH', '—', 'v < 10 = H₀(10)');
    const dom = core.safe(() => core.dominant(v));
    if (dom && (dom.kind === 'finite' || dom.kind === 'ordinal')) {
      const lvl = dom.kind === 'finite' ? String(dom.level) : dom.levelText;
      h += row('top operator', '10{' + esc(lvl) + '}' + core.roundNice(dom.x, 8), dom.kind === 'finite' ? 'about f<sub>' + (dom.level + 1) + '</sub>(' + core.roundNice(dom.x, 4) + ')' : 'about f<sub>' + esc(lvl) + '</sub>(' + core.roundNice(dom.x, 4) + ') for levels ≥ ω');
    }
    const sr = core.sghRead(v, b);
    lastSGH = sr.ord;
    const KIND = { exact: ['exact', 'exact rules'], counts: ['rules', 'row counts'], level: ['model', 'level name'] };
    const tag = sr.exact ? ['exact', 'exact'] : KIND[sr.kind] || ['model', 'model'];
    h += row('SGH, b = ' + b, 'g<sub>' + core.ordHTML(sr.ord) + '</sub>(' + b + ') ≈ v <span class="tag ' + tag[0] + '">' + tag[1] + (sr.trunc && sr.kind !== 'level' ? ' · leading terms' : '') + '</span>', esc(sr.note || ''));
    if (sr.fgh && sr.fgh !== '—') h += row('FGH level', esc(sr.fgh), 'k arrows is about f<sub>k+1</sub>; a level β ≥ ω is about f<sub>β</sub>; the argument is the count on top');
    h += '</table>';
    $('hier').innerHTML = h;
  }
  function renderReducers() {
    const list = core.reducers(state.cur);
    const token = (renderReducers.token = (renderReducers.token || 0) + 1);
    let h = '<table><tr><th>reducer</th><th>result</th><th>meaning</th></tr>' + list.map((r, i) => '<tr><td class="k">' + esc(r.name) + '</td><td class="v" id="red' + i + '">' + esc(r.value) + '</td><td class="n">' + esc(r.what) + '</td></tr>').join('') + '</table>';
    list.forEach((r, i) => { if (r.lazy) setTimeout(() => { if (renderReducers.token !== token) return; const cell = $('red' + i); if (cell) cell.textContent = r.lazy(); }, 30 + i); });
    h += '<div class="opg-title" style="margin-top:10px">discrete readouts (straight from the array)</div><table>' + core.discrete(state.cur).map(([k, val]) => row(esc(k), esc(val), null)).join('') + '</table>';
    $('reducers').innerHTML = h;
  }
  function renderPsi() {
    const p = core.psiCubed(state.cur);
    let h = '<div class="small">preferred: <b class="mono">' + esc(p.best || '—') + '</b> ' + esc(p.note || '') + '</div><table><tr><th>letter</th><th>canonical argument x (v = Γx)</th></tr>';
    for (const f of p.forms) h += row(f.letter, f.huge ? esc(core.fmt(f.x)) : core.roundNice(f.x, 12), null);
    h += '</table><div class="hint">The binary form αΓβ means Γ(β + log α) for E–H, K and L; for the diagonal letters J and M, α = 2·5<sup>frac</sup>.</div>';
    $('psicubed').innerHTML = h;
  }
  function renderHistory() {
    $('history').innerHTML = state.hist.map((hh, i) => '<li data-i="' + i + '" class="' + (i === state.idx ? 'active' : '') + '"><span class="op">' + esc(hh.label) + '</span> → ' + esc(core.fmt(hh.v)) + '</li>').join('');
  }
  function renderAll() {
    renderCurrent(); renderInternals(); renderNotations(); renderHier(); renderReducers(); renderPsi(); renderHistory();
    ladder.markHere();
  }
  $('history').addEventListener('click', (e) => { const li = e.target.closest('li'); if (!li) return; state.idx = +li.dataset.i; setValue(state.hist[state.idx].v, state.hist[state.idx].label, false); });
  $('clearHist').addEventListener('click', () => { state.hist = [{ v: state.cur, label: 'start' }]; state.idx = 0; renderHistory(); });

  // ───────────── SGH engine card ─────────────
  const SG = core.SGH;
  const clip = (t, n = 140) => (t.length > n ? t.slice(0, n) + ' …' : t);
  const sghOut = (h) => { $('sghOut').innerHTML = h; };
  const gTag = (r) => (r.marker
    ? ' <span class="tag model" title="' + esc(r.note || '') + '">level marker: a lower bound</span>'
    : r.approx
    ? ' <span class="tag model" title="some level needed more than 32 successor steps: the count is extrapolated from the per-step hyper-log increment d_L">≈ extrapolated</span>'
    : ' <span class="tag exact">exact by the rules</span>');
  const sghFail = (e) => sghOut('<div class="err">' + esc(e.message) + '</div>');
  function sghEval() {
    const b = state.b, eng = core.sghEngine(b);
    const a = SG.parse($('sghOrd').value);
    const r = eng.g(a);
    let h = '<table>' + row('α', SG.html(a), esc(clip(SG.text(a))));
    h += row('g<sub>α</sub>(' + b + ')', esc(core.fmt(r.value)) + gTag(r), esc(core.safe(() => core.gameDisplay(r.value), '')));
    h += row('FGH level', esc(eng.fgh(r.value)), 'how fast a function must grow to reach this number');
    const binary = SG.isBinary(a);
    const ex = eng.explain(a);
    if (r.marker) h += row('marker', esc(r.note), 'MetaNum stores levels below ω^19 exactly; past that a value is one operator applied once');
    if (ex.length && !(a.length === 1 && !a[0].lam.length && !a[0].arg.length)) h += row('how', ex.map((x) => esc(clip(x, 220))).join('<br>'), 'S<sub>L</sub>: one successor step at level L; see "levels" and the rules below');
    if (!binary) h += row('how', 'several-argument term: the level is the list of its arguments\' values, and the value is a count of that level\'s operator', 'see the rules below');
    if (a.length && !SG.isSucc(a) && binary) h += row('α[n]', [0, 1, 2, 3].map((n) => 'α[' + n + '] = ' + esc(clip(SG.text(SG.fs(a, n)), 90))).join('<br>'), 'fundamental sequence (φ(λ+1,0)[n] applies φ(λ,·) n+1 times, so ε₀[n] = ω↑↑n)');
    else if (a.length && SG.isSucc(a)) h += row('α', 'successor', 'g(α) = g(α−1) + 1');
    h += '</table>';
    if (binary) h += '<div class="opg-title">walk from α at b = ' + b + ' (limit → α[' + b + '], successor → α−1); g counts the −1 steps</div><ol class="walk">'
      + eng.walk(a, 16).map((w) => '<li title="' + esc(clip(w.ord, 600)) + '">' + esc(clip(w.ord, 70)) + ' <span class="dim">' + esc(w.kind) + '</span></li>').join('') + '</ol>';
    sghOut(h);
    return { a, r };
  }
  function sghInvert() {
    const b = state.b, eng = core.sghEngine(b), v = state.cur;
    const tr = [];
    const t0 = performance.now();
    const r = eng.read(v, { trace: tr });
    const ms = Math.round(performance.now() - t0);
    const back = r.ord ? core.safe(() => eng.g(r.ord).value) : null;
    const WHAT = {
      exact: 'below Γ₀: at each step the biggest φ(λ, η) whose g fits, then its multiple, then the remainder. Inside a term the same search runs on the argument.',
      counts: 'Γ₀ or above: the top row of the stored array gives the level (the arguments of φ) and its count gives the last argument; the rows below it are read the same way.',
      level: 'above level ω^ω MetaNum stores a marker, so this is the name of the level it stands for, not a digit-by-digit reading.',
    };
    let h = '<div class="small">Largest-ordinal reading of the current value at b = ' + b + '. ' + WHAT[r.kind] + '</div>';
    if (tr.length) {
      h += '<table><tr><th>#</th><th>term</th><th>× c</th><th>g(term)</th><th>remainder</th></tr>';
      tr.forEach((t, i) => { h += '<tr><td class="k">' + (i + 1) + '</td><td class="v">' + esc(clip(t.term, 110)) + '</td><td class="v">' + t.coef + '</td><td class="v">' + esc(core.fmt(t.g)) + '</td><td class="v">' + (t.remainder ? esc(core.fmt(t.remainder)) : '—') + '</td></tr>'; });
      h += '</table>';
    }
    h += '<table>' + row('α', esc(clip(r.text, 400)), r.kind === 'level' ? esc(r.note || '') : r.trunc ? 'lower terms are below MetaNum\'s precision' + (r.budgetHit ? ', or the work cap was hit: a lower bound' : '') : 'every visible term read');
    h += row('FGH level', esc(r.fgh || '—'), '');
    if (back) h += row('g<sub>α</sub>(' + b + ') back', esc(core.fmt(back)), 'vs v = ' + esc(core.fmt(v)) + ' · ' + ms + ' ms');
    h += '</table>';
    sghOut(h);
    if (r.ord) $('sghOrd').value = SG.text(r.ord);
  }
  const REF = [
    ['ω', 'w'], ['ω^ω', 'w^w'], ['ε₀', 'e_0'], ['ε₀+1', 'e_0+1'], ['ε₀·2', 'e_0*2'], ['ω^(ε₀+1)', 'w^(e_0+1)'], ['ε₀²', 'e_0^2'], ['ε₀^ω', 'e_0^w'],
    ['ε₀^ε₀', 'e_0^e_0'], ['ε₁', 'e_1'], ['ε₂', 'e_2'], ['ε_ω', 'e_w'], ['ε_ε₀', 'e_{e_0}'], ['ζ₀ = φ(2,0)', 'z_0'], ['ε_(ζ₀+1)', 'e_{z_0+1}'],
    ['ζ₁', 'z_1'], ['η₀ = φ(3,0)', 'eta_0'], ['φ(4,0)', 'phi(4,0)'], ['φ(ω,0)', 'phi(w,0)'], ['φ(ω,1)', 'phi(w,1)'], ['φ(ω+1,0)', 'phi(w+1,0)'],
    ['φ(ω²,0)', 'phi(w^2,0)'], ['φ(ε₀,0)', 'phi(e_0,0)'], ['Γ₀ = φ(1,0,0)', 'G_0'], ['Γ₁', 'G_1'], ['Γ_ω', 'G_w'], ['φ(1,1,0)', 'phi(1,1,0)'], ['φ(2,0,0)', 'phi(2,0,0)'], ['φ(ω,0,0)', 'phi(w,0,0)'],
    ['φ(1,0,0,0) Ackermann', 'phi(1,0,0,0)'], ['φ(1,0,0,0,0)', 'phi(1,0,0,0,0)'], ['φ(1@ω) small Veblen', 'phi(1@w)'], ['φ(1@ω, 1)', 'phi(1@w,1)'], ['φ(2@ω)', 'phi(2@w)'], ['φ(1@(ω+1))', 'phi(1@w+1)'],
    ['φ(1@ω·2) marker', 'phi(1@w*2)'], ['φ(1@ε₀) marker', 'phi(1@e_0)'],
  ];
  function sghRef() {
    const bases = [...new Set([2, 3, 10, state.b])];
    const token = (sghRef.token = (sghRef.token || 0) + 1);
    let h = '<div class="small">g<sub>α</sub>(b) from the exact rules, computed cell by cell. Click an ordinal to load it above.</div><table><tr><th>α</th>' + bases.map((b) => '<th>b = ' + b + '</th>').join('') + '</tr>';
    REF.forEach(([name, src], i) => { h += '<tr><td class="k"><a href="#" data-ord="' + esc(src) + '">' + esc(name) + '</a></td>' + bases.map((b, j) => '<td class="v" id="ref' + i + '_' + j + '">…</td>').join('') + '</tr>'; });
    h += '</table>';
    sghOut(h);
    const jobs = [];
    REF.forEach(([, src], i) => bases.forEach((b, j) => jobs.push([i, j, b, src])));
    (function next() {
      if (sghRef.token !== token || !jobs.length) return;
      const [i, j, b, src] = jobs.shift();
      const cell = $('ref' + i + '_' + j);
      if (cell) {
        try { const r = core.sghEngine(b).g(SG.parse(src)); cell.innerHTML = esc(core.safe(() => core.gameDisplay(r.value), '') || core.fmt(r.value)) + (r.approx ? ' <span class="dim" title="extrapolated past 32 steps">≈</span>' : ''); }
        catch (e) { cell.innerHTML = '<span class="dim" title="' + esc(e.message) + '">—</span>'; }
      }
      setTimeout(next, 0);
    })();
  }
  function sghLevels() {
    const b = state.b, eng = core.sghEngine(b);
    let h = '<div class="small">A term φ(…, η) is a level and a count. The level is the list of the values of its arguments; the value is "apply that level\'s operator so many times". base = g(φ(level; 0)); each step of η adds the number of applications in the last column.</div>';
    h += '<table><tr><th>level</th><th>first φ at this level</th><th>base = g(φ(…, 0))</th><th>per step of η</th></tr>';
    const names = ['1 = φ(0,0)', 'ε₀ = φ(1,0)', 'ζ₀ = φ(2,0)', 'η₀ = φ(3,0)'];
    const line = (lvl, name, v, step) => '<tr><td class="k">' + lvl + '</td><td class="v">' + name + '</td><td class="v">' + (v ? esc(core.fmt(v)) : '—') + '</td><td class="v">' + step + '</td></tr>';
    for (let L = 0; L <= 12; L++) h += line(L, names[L] || 'φ(' + esc(SG.text(eng.maxOrdInt(L))) + ', 0)', core.safe(() => eng.base(L)), L === 0 ? '× ' + b : L <= 2 ? 'about ' + (b - 1) + ' more ' + (L === 1 ? 'exponentials' : 'applications of ' + b + '↑↑') : (b - 1) + ' more applications of ' + b + '{' + L + '}');
    for (const [lv, name] of [[[0, 1], 'Γ₀ = φ(1,0,0)'], [[1, 1], 'φ(1,1,0)'], [[2, 1], 'φ(1,2,0)'], [[0, 2], 'φ(2,0,0)'], [[0, 3], 'φ(3,0,0)'], [[0, 0, 1], 'φ(1,0,0,0)'], [[0, 0, 0, 1], 'φ(1,0,0,0,0)']]) {
      h += line(esc(SG.lvText(lv)), name, core.safe(() => eng.levelBase(lv)), eng.levelUnit(lv) + ' more applications of 10{' + esc(SG.lvText(lv)) + '}');
    }
    h += '</table><div class="hint">Finite levels have no cap: level L is L arrows, at any L. A level whose number passes 2⁵³ becomes "10{ω} applied to that number". The notation ends at level ω^ω, the small Veblen ordinal; above it the inverse names the level MetaNum stores.</div>';
    sghOut(h);
  }
  $('sghRules').innerHTML = `
<p><b>Definition.</b> g₀(b) = 0, g<sub>α+1</sub>(b) = g<sub>α</sub>(b) + 1, g<sub>λ</sub>(b) = g<sub>λ[b]</sub>(b). So g<sub>α</sub>(b) is the number of successor steps on the walk from α down to 0, taking λ → λ[b] at each limit.</p>
<p><b>Fundamental sequences</b> (your convention, Veblen φ, CNF sums and products in the usual way):</p>
<ul>
<li>ω^(α+1)[n] = ω^α·n, ω^λ[n] = ω^(λ[n]), (α + λ)[n] = α + λ[n]</li>
<li>φ(λ+1, 0)[n] = φ(λ, ·) applied n+1 times to 0, so ε₀[n] = ω↑↑n and ζ₀[n] = ε_ε_…_0</li>
<li>φ(λ+1, η+1)[n] = the same n-fold iteration, started from φ(λ+1, η) + 1</li>
<li>limit λ: φ(λ, 0)[n] = φ(λ[n], 0), φ(λ, η+1)[n] = φ(λ[n], φ(λ, η) + 1); limit η: φ(λ, η)[n] = φ(λ, η[n])</li>
</ul>
<p><b>Why it can be computed exactly.</b> g is additive over CNF sums and turns ω into b, so below ε₀ it is "replace ω by b": the inverse is hereditary base b. For a term φ(λ, η), let L = g(λ) and let Z be the largest fixed point ≤ η, i.e. a φ(μ, …) with μ &gt; λ. Then the walk passes through Z, Z+1, …, and every step η → η+1 is one operation S<sub>L</sub>:</p>
<ul>
<li>g(φ(λ, η)) = S<sub>L</sub><sup>N</sup>(start), with N = g(η) − g(Z) and start = g(Z), or base(L) if there is no Z</li>
<li>S₀(E) = b·E (from ω^(α+1)[b] = ω^α·b)</li>
<li>S<sub>L</sub>(E) = y<sub>b</sub>, where y₀ = E + 1 and y<sub>k+1</sub> = S<sub>L−1</sub><sup>y<sub>k</sub> − E</sup>(E) (the n-fold iteration in the FS, one level down)</li>
<li>base(L) = y<sub>b+1</sub>, where y₀ = 0 and y<sub>k+1</sub> = S<sub>L−1</sub><sup>y<sub>k</sub></sup>(base(L−1))</li>
</ul>
<p><b>From level 3 the rules are counting.</b> In S<sub>L</sub>(E) every y after the first is so large that y − E is y, so S<sub>L</sub>(E) is "apply b{L} (b−1) more times to E", and base(L) is "apply b{L} b times to base(L−1)". A MetaNum array stores exactly that, one count per level, so level 10¹⁵ costs the same as level 5. Levels 1 and 2 use the literal recurrences; past 32 steps there they are extrapolated and marked ≈.</p>
<p><b>Past Γ₀.</b> With more arguments the level is a list: φ(a<sub>k</sub>, …, a<sub>0</sub>, η) counts the operator 10{ω<sup>k</sup>·g(a<sub>k</sub>) + … + g(a<sub>0</sub>)}. A successor level adds b−1 applications per step of η, a limit level b. An argument too large to be a level digit rounds the level up: g(φ(1, λ, 0)) = 10{ω·2}(g(λ)). </p>
<p><b>Positions with @.</b> φ(a@p) puts a at position p, counted from the right with the last argument at position 0, so φ(1@2) = φ(1,0,0) = Γ₀. A position may be an ordinal: φ(1@ω) is the small Veblen ordinal, the limit of adding arguments. At base b a position p is the level digit ω<sup>g(p)−1</sup>, because φ(1@ω)[b] = φ(1@b). The limit of φ(1@φ(1@…)) is the large Veblen ordinal, where this notation ends. MetaNum stores levels below ω<sup>19</sup> exactly; above that a value is a marker (one operator applied once), the evaluator returns the marker as a lower bound, and the inverse names the marker's level twice: as φ with positions (a position past the countable ones is a list, (1,0) for Ω) and with ψ and Ω.</p>
<p><b>Inverse.</b> The greedy reading takes the largest L with base(L) ≤ v. It then works down the levels L, L−1, …, 0, solving each time for the largest N with S<sub>L</sub><sup>N</sup>(start) ≤ v and reading N recursively as an ordinal (that recursion is the nesting in ε_ε_ε_…). Any ordinal it returns has g ≤ v. Different ordinals often share the same g, so the reading is "the largest ordinal on this path", not "the" ordinal.</p>
<p><b>Values at b = 10.</b> ε₀ = 10↑↑10, ε₁ = 10↑↑19, ε_ω = 10↑↑100, ζ₀ = 10↑↑↑12, η₀ ≈ 10↑⁴12, φ(ω,0) ≈ 10↑¹¹12, φ(ω+1,0) ≈ 10↑¹²12. A rule of thumb: one more Veblen level is one more arrow, and the argument adds about b−1 to the height per step.</p>`;
  const sghTry = (f) => () => { try { f(); } catch (e) { sghFail(e); } };
  $('sghGo').addEventListener('click', sghTry(sghEval));
  $('sghOrd').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sghTry(sghEval)(); } });
  $('sghLoad').addEventListener('click', sghTry(() => { const { a, r } = sghEval(); setValue(r.value, 'g_' + clip(SG.text(a), 40) + '(' + state.b + ')'); }));
  $('sghInv').addEventListener('click', sghTry(sghInvert));
  $('sghRef').addEventListener('click', sghTry(sghRef));
  $('sghLev').addEventListener('click', sghTry(sghLevels));
  $('sghOut').addEventListener('click', (e) => { const a = e.target.closest('a[data-ord]'); if (!a) return; e.preventDefault(); $('sghOrd').value = a.dataset.ord; sghTry(sghEval)(); });

  // ───────────── scale ladder ─────────────
  const ladder = (function () {
    let cacheB = null, info = [], fixed = null, token = 0, busy = false;
    const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 500 }) : setTimeout(fn, 30));
    // Landmark readings are slow (a Hardy and an SGH reading each), so they are filled in one landmark
    // per idle slice instead of in one block that froze the page for seconds at load.
    function start() {
      const my = ++token, b = state.b;
      busy = true;
      if (!fixed) fixed = core.LANDMARKS.map((L) => ({ L, v: core.safe(L.make) })).filter((it) => it.v).sort((p, q) => (p.v.lt(q.v) ? -1 : p.v.gt(q.v) ? 1 : 0));
      info = fixed.map((it) => Object.assign({ fmt: null, psi: '…', hh: '…', sgh: '…' }, it));
      cacheB = b;
      let i = 0;
      (function step() {
        if (my !== token) return;
        if (i >= info.length) { busy = false; markHere(); return; }
        const it = info[i++];
        if (it.fmtDone === undefined) {
          const f = fixed[i - 1];
          if (!f.fmt) { f.fmt = core.fmt(f.v); const hh = core.safe(() => core.hardyRead(f.v)); f.hh = hh ? core.ordHTML(hh.beta) : '—'; f.psi = core.safe(() => core.psiCubed(f.v).best, '—'); }
          it.fmt = f.fmt; it.hh = f.hh; it.psi = f.psi;
        }
        const sg = core.safe(() => core.sghRead(it.v, b));
        it.sgh = sg ? core.ordHTML(sg.ord) : '—';
        if (i % 4 === 0) markHere();
        idle(step);
      })();
    }
    function cardHTML(it, here) {
      return '<div class="lcard' + (here ? ' here' : '') + '"' + (here ? '' : ' data-name="' + esc(it.L.name) + '"') + '>' +
        '<div class="nm">' + (here ? '▶ current value' : esc(it.L.name)) + '</div>' +
        '<div class="ln">' + esc(it.fmt || core.fmt(it.v)) + '</div>' +
        '<div><span class="lk">PsiCubed</span> <span class="ln">' + esc(it.psi || '—') + '</span></div>' +
        '<div><span class="lk">Hardy</span> H<sub>' + it.hh + '</sub></div>' +
        '<div><span class="lk">SGH b=' + state.b + '</span> g<sub>' + it.sgh + '</sub></div>' +
        (it.L && it.L.note ? '<div class="lk">' + esc(it.L.note) + '</div>' : '') + '</div>';
    }
    function markHere() {
      if (cacheB !== state.b || !info.length) {
        $('ladder').innerHTML = '<div class="dim small">computing landmark readings…</div>';
        if (!busy || cacheB !== state.b) idle(start);
        return;
      }
      const v = state.cur;
      const hereInfo = { L: { note: '' }, v, fmt: core.fmt(v), psi: core.safe(() => core.psiCubed(v).best, '—'), sgh: lastSGH ? core.ordHTML(lastSGH) : '—', hh: lastHH ? core.ordHTML(lastHH) : '—' };
      let html = '', placed = false, hereIdx = 0;
      info.forEach((it, i) => {
        if (!placed && v.lt(it.v)) { html += cardHTML(hereInfo, true); placed = true; hereIdx = i; }
        html += cardHTML(it, false);
      });
      if (!placed) { html += cardHTML(hereInfo, true); hereIdx = info.length; }
      const box = $('ladder');
      box.innerHTML = html;
      const el = box.querySelector('.here');
      if (el) box.scrollLeft = Math.max(0, el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2);
    }
    $('ladder').addEventListener('click', (e) => {
      const c = e.target.closest('.lcard');
      if (!c || !c.dataset.name) return;
      const it = info.find((x) => x.L.name === c.dataset.name);
      if (it) { showErr(''); setValue(it.v, it.L.name); if (it.L.expr) $('expr').value = it.L.expr; }
    });
    return { markHere, reset: () => { cacheB = null; token++; busy = false; } };
  })();

  // ───────────── wiring ─────────────
  $('notes').innerHTML = window.NOTES_HTML || '';
  const preset = $('preset');
  const extraPresets = [
    ['ω·2 at b=100 → 200', '200'], ['ω^ω+5 at b=100 → 100^100+5', '100^100+5'], ['ε₀+5 at b=100 → 100↑↑100+5', '100^^100+5'],
    ['tritri 3↑↑↑3', '3^^^3'], ['Graham-ish g₁ = 3↑↑↑↑3', '3^^^^3'], ['10{ω+1}10 = {10,10,1,2}', '{10,10,1,2}'], ['ordinal arrow 10{ω²+ω·3+4}10', '10{w^2+w*3+4}10'],
  ];
  for (const L of core.LANDMARKS) if (L.expr) { const o = document.createElement('option'); o.value = L.expr; o.textContent = L.name + '   ' + L.expr; preset.appendChild(o); }
  for (const [n, e] of extraPresets) { const o = document.createElement('option'); o.value = e; o.textContent = n + '   ' + e; preset.appendChild(o); }
  preset.addEventListener('change', () => { if (preset.value) { $('expr').value = preset.value; evaluate(preset.value); preset.value = ''; } });
  $('exprForm').addEventListener('submit', (e) => { e.preventDefault(); evaluate($('expr').value); });
  $('base').addEventListener('change', () => { state.b = Math.min(100, Math.max(2, Math.round(+$('base').value || 10))); $('base').value = state.b; ladder.reset(); if (state.cur) renderAll(); });
  $('letterMode').addEventListener('change', () => { state.letterMode = $('letterMode').value; });

  const start = decodeURIComponent((location.hash.match(/expr=([^&]+)/) || [])[1] || '1e100');
  $('expr').value = start;
  evaluate(start);
})();
