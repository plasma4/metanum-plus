// Static explanatory notes for the workbench (plain HTML string).
window.NOTES_HTML = `
<h3>1. Letter notations side by side</h3>
<p>Both systems share the same continuous rule: <code>Γx = (previous letter)<sup>int(x)</sup>(10<sup>frac(x)</sup>)</code>, so <code>F2.5 = E(E(10^0.5))</code>. "Diagonal" letters use <code>Γx = Γ-level (int(x)+1) applied to 2·5<sup>frac(x)</sup></code>, because 10{n}10 = 10{n+1}2. What differs is how fast they hand over to the next letter.</p>
<table>
<tr><th>level</th><th>PsiCubed2 (original; ExpantaNum's J)</th><th>dlsdl (metanum's <code>format</code>)</th><th>BEAF / arrows</th><th>≈ FGH</th></tr>
<tr><td>10↑x</td><td>E</td><td>E</td><td>{10,x}</td><td>f₂-ish</td></tr>
<tr><td>10↑↑x</td><td>F</td><td>F</td><td>{10,x,2}</td><td>f₃</td></tr>
<tr><td>10↑↑↑x, 10↑↑↑↑x</td><td>G, H</td><td>G, H</td><td>{10,x,3}, {10,x,4}</td><td>f₄, f₅</td></tr>
<tr><td>10{5…22}x</td><td>none: written as <b>J</b> (J5 = 10{5}10) or chains</td><td>I … Z (one letter per arrow count; letter n = n−4 arrows)</td><td>{10,x,n}</td><td>f_{n+1}</td></tr>
<tr><td>10{x}10 (diagonal over arrows)</td><td><b>J</b>x</td><td><b>Aa</b>x (same definition)</td><td>{10,10,x}</td><td>f_ω</td></tr>
<tr><td>iterate J</td><td>K ({10,x,1,2})</td><td>Ab (10{ω+1}x)</td><td>{10,x,1,2} = 10→10→x→2</td><td>f_{ω+1}</td></tr>
<tr><td>iterate K</td><td>L ({10,x,2,2})</td><td>Ac (10{ω+2}x)</td><td>{10,x,2,2}</td><td>f_{ω+2}</td></tr>
<tr><td>ω+3 … ω+25</td><td>none (L-chains, or M with a fractional argument)</td><td>Ad … Az</td><td>{10,x,c,2}</td><td>f_{ω+c}</td></tr>
<tr><td>10{ω+x}10</td><td><b>M</b>x ({10,10,x,2})</td><td><b>Ba</b>x</td><td>{10,10,x,2}</td><td>f_{ω·2}</td></tr>
<tr><td>ω·2+1 … ω·26+25</td><td>none</td><td>Bb … Zz</td><td>{10,x,c,d}</td><td></td></tr>
<tr><td>10{ω·x}10</td><td><b>N</b>x ({10,10,10,x})</td><td><b>Aaa</b>x</td><td>{10,10,10,x}</td><td>f_{ω²}</td></tr>
<tr><td>ω^ω, ω^ω^ω, …</td><td>P … R (formal definition stops at R)</td><td><b>!</b>Aa, <b>@</b>Aa, #Aa, $Aa, %Aa … (each symbol adds one ω^)</td><td>{10,10(1)2}, X^X … arrays</td><td>f_{ω^ω} …</td></tr>
<tr><td>ω-towers toward ε₀</td><td>none</td><td><b>ε</b>: αεβ ≈ 10{ω^ω^…(β ω's)}10; metanum's ceiling is ε9.007e15</td><td>X↑↑X &amp; 10</td><td>f_{ε₀}</td></tr>
</table>
<p><b>Key differences.</b> (1) PsiCubed jumps to the diagonal letter J after only four arrows, while dlsdl spends I…Z on 5–22 arrows. So 10{10}10 is <code>J10 = K2</code> in PsiCubed but <code>N10</code> in dlsdl. (2) dlsdl has a letter for every ω+c and ω·d+c up to ω·26+25, which PsiCubed lacks. (3) dlsdl adds the symbol prefixes and ε, reaching metanum's ε₀-level ceiling. (4) metanum's <i>engine</i> uses the limit rule <code>n{λ}b = n{λ[b]}b</code>, so <code>10{ω}y = 10{y}y</code>, while PsiCubed's J is <code>10{y}10</code>. They agree on growth but differ slightly in low digits.</p>
<p><b>ExpantaNum.</b> Its own <code>toString</code> doesn't use letters F…N. It prints <code>J^n</code> layers (J = PsiCubed's J) in front of <code>(10{k})^c</code> groups and <code>e…</code> prefixes; its stored form is <code>J^layer (10↑^a)^b … b₀</code>. Its ceiling is {10,9e15,1,2} ≈ J<sup>9e15</sup>, which is f_{ω+1}. The "ExpantaNum-style" row reproduces that algorithm from metanum's array (exact below the ω level; ≈ when metanum's ω rows stand in for J).</p>

<h3>2. How metanum stores a number</h3>
<p>Layer 0: <code>array = [[r₀, r₁, …, rₙ], [c, a₁, a₂, …], …]</code> means <code>(10{α_m})^c_m … (10{α₁})^c₁ ((10{n})^rₙ … (10↑↑)^r₂ (10↑)^r₁ r₀)</code>. The first row is OmegaNum's flat array (counts of 10↑, 10↑↑, …). Every later row is <code>[count, a₁, …, a_p]</code> for the level <code>α = ω^(p−1)·a_p + … + ω·a₂ + a₁</code>. A two-element row is a plain finite level stored as a row, used past 19 arrows. Rows are sorted with the smallest inside, so the <b>last row is the outermost operator</b>.</p>
<p>Layer L ≥ 1: the rows and r₀ together form one ordinal polynomial <code>P</code>, and the value is <code>10{ω^ω^…^P}10</code> with L−1 extra ω^ on top. That is how metanum reaches ε₀.</p>
<p><b>Precision budget.</b> At most 20 entries in r₀ (maxCols) and 19 ordinal rows (maxRows). Anything smaller is dropped and the bottom collapses into "+1 application", so a stored value really means "these leading operators, about this many times". Integers are exact below 2⁵³. Above that only the top mantissa keeps about 16 digits: <code>10↑↑10·2 == 10↑↑10</code> and <code>10^(10↑↑10) == 10↑↑11</code> are both true.</p>

<h3>3. Reducers: getting from a huge number back to something discrete</h3>
<table>
<tr><th>reducer</th><th>inverts</th><th>what you get</th><th>where it is useful / breaks</th></tr>
<tr><td>log₁₀, ln</td><td>10^x, e^x</td><td>a real number; its floor is the E-canonical integer</td><td>Below about F5. Above that it barely changes the top mantissa (a log of a tower is the same tower one level down).</td></tr>
<tr><td>slog₁₀ (super-log)</td><td>10↑↑x</td><td>the tower height; floor = the number of 10^ applications</td><td>F-range. metanum's <code>slog</code> is a closed-form approximation; <code>hyper_log(10)(2)</code> is the linear-branch inverse that matches the F letter exactly.</td></tr>
<tr><td>hyper_log₁₀ at k arrows</td><td>10{k}x</td><td>the Γ-canonical argument of the k-th letter (F, G, H, …)</td><td>Works while the top operator is a finite arrow level. Returns — on ordinal rows.</td></tr>
<tr><td><b>peel</b> (structural)</td><td>one application of the <i>outermost</i> operator</td><td>exact: the x with 10{α}x = v at the stored top level</td><td>Every level, including ordinal rows. This is the reducer that always works on metanum's own form.</td></tr>
<tr><td><b>strip</b></td><td>all c applications of the top operator</td><td>the value underneath, plus the count c (a discrete coordinate)</td><td>Use it to walk the array top-down.</td></tr>
<tr><td>inv_aperiote … inv_epsilonate</td><td>10{ω}y, 10{ω+1}y, 10{ω·2}y, 10{ω²}y, 10{ω^ω}y, 10{ε₀}y</td><td>y (real)</td><td>Only when the value really is that operator applied to a moderate y; otherwise —.</td></tr>
<tr><td>ordinal readings (FGH / Hardy / SGH)</td><td>f_α(10), H_α(10), g_α(b)</td><td>an ordinal: the most discrete description there is</td><td>See section 4. Cantor normal form readings lose lower terms once the value passes 2⁵³.</td></tr>
</table>
<p><b>The discrete "coordinates" of a number</b> are its letter plus the integer part of the argument (for example <code>G</code> and 9 in <code>10.0G9</code>), equivalently the counts in metanum's array and the layer. The fraction is the continuous part, and it has a fixed convention: linear on each step for E…H, geometric 2·5^f on diagonal letters.</p>

<h3>4. Hierarchies</h3>
<p><b>Hardy</b>: H₀(n)=n, H_{α+1}(n)=H_α(n+1), H_λ(n)=H_{λ[n]}(n). <b>FGH</b>: f_{α+1}(n)=f_α^n(n). They are linked by <code>H_{ω^α} = f_α</code> and, for Cantor normal form, <code>H_{ω^α₁·c₁+…} = f_{α₁}^{c₁} ∘ …</code>; that is how the FGH chain in the panel is built. metanum's <code>hardy(y)</code> reads y's <i>decimal digits</i> as the ordinal (1234 → ω³+ω²·2+ω·3+4), always at argument 10. The workbench bisects y = 10↑↑t to invert it.</p>
<p><b>Slow-growing</b>: g₀=0, g_{α+1}=g_α+1, g_λ(b)=g_{λ[b]}(b). Below ε₀ it is exactly "replace ω by b", so its max-ordinal inverse is the hereditary base-b expansion (exact below 2⁵³). From ε₀ to Γ₀ the panel uses <code>sgh-engine.tmp.js</code>: two-argument Veblen φ(λ, η), where the value of λ is the arrow count and η counts applications of that operator; every stored digit is read. From Γ₀ to level ω^ω (the small Veblen ordinal) it uses <code>sgh-veblen.tmp.js</code>: φ with several arguments, whose values are the digits of the level a0 + a1·ω + a2·ω² + …, exactly the coefficients MetaNum stores in a row. Above level ω^ω MetaNum stores a marker, and <code>sgh-inverse.tmp.js</code> names the level it stands for with ψ and Ω, up to the ceiling (the Bachmann–Howard ordinal). The tag next to a reading says which of the three applies.</p>
<p><b>Why SGH is harder than FGH/Hardy to invert.</b> f and H grow so fast that each ordinal level is a new operator, so "which level am I on" is answered by the top operator alone. g grows so slowly that whole stretches of ordinals land on the same operator level and differ only in lower-order structure (ε₀·2 and ω^(ε₀+1) both give 10↑↑10-ish values at b=10). Reading an ordinal back means solving S<sub>L</sub><sup>N</sup>(E) ≤ v level by level and reading N recursively, and that recursion is where ε_ε_ε_… nestings come from.</p>
<p><b>Exact values at b = 10:</b> ε₀ = 10↑↑10, ε₁ = 10↑↑19, ε₂ = 10↑↑28, ε_ω = 10↑↑100, ζ₀ = 10↑↑↑12 (the old model said 10↑↑↑11), η₀ ≈ 1.014·10↑⁴12, φ(4,0) ≈ 10↑⁵12, φ(ω,0) ≈ 10↑¹¹12, φ(ω+1,0) ≈ 10↑¹²12. The three usual ladders to ε₁ give 10↑↑19 to 10↑↑20; fundamental-sequence choices only start to diverge sharply much higher up.</p>

<h3>5. Library ceilings</h3>
<table>
<tr><th>library</th><th>max</th><th>≈ FGH</th></tr>
<tr><td>JS double</td><td>1.8e308</td><td>f₂</td></tr>
<tr><td>break_infinity.js</td><td>e9e15</td><td>f₂</td></tr>
<tr><td>break_eternity.js</td><td>10↑↑1.8e308</td><td>f₃</td></tr>
<tr><td>OmegaNum.js</td><td>10{1000}9e15 (flat array, up to 1000 arrows)</td><td>f_ω-region</td></tr>
<tr><td>ExpantaNum.js</td><td>{10,9e15,1,2} = J<sup>9e15</sup> 10</td><td>f_{ω+1}</td></tr>
<tr><td>MetaNum.js</td><td>10{ω↑↑9e15}10 ≈ ε9.007e15</td><td>f_{ε₀}</td></tr>
</table>

<h3>6. MetaNum 2.2.0 audit, and where MetaNum+ stands</h3>
<p>The first version of this page was written against MetaNum 2.2.0 and carried corrected versions of several functions. MetaNum+ gets those right now (rechecked 2026-12-14), so the calculator calls the library directly.</p>
<table>
<tr><th>2.2.0 problem</th><th>repro</th><th>MetaNum+ now</th></tr>
<tr><td>log10 / ln / sqrt / pow / 10^x on tall towers acted on the inner r₀</td><td>log10(10↑↑1e54), 10^(10↑↑1e17)</td><td>fixed: one exponential at the top is all that changes</td></tr>
<tr><td>log10 at ↑↑↑ and above lost a level</td><td>log10(G10)</td><td>fixed: returns G10 at display precision</td></tr>
<tr><td>factorial / gamma returned x for x ≥ 1e16</td><td>fact(1e100), fact(F10)</td><td>fixed: fact(F10) = F11</td></tr>
<tr><td>slog negative just above 10</td><td>slog(10.01)</td><td>fixed: ≈ 1.0002</td></tr>
<tr><td>hardy non-monotone at digit boundaries</td><td>hardy(9e10), hardy(9.99e10), hardy(1e11)</td><td>fixed: increasing</td></tr>
<tr><td>fractional heights from 31 arrows</td><td>10{31}3.5</td><td>fixed: increasing in the height</td></tr>
<tr><td>fromString on format()'s prefix forms</td><td>"F4.202F5", "AaAa1.000N10", "2.000Aaaa10ε96"</td><td>still 0 (and parseNotation too): the page uses its own letter reader, tools/merge-candidates/letter-string-parse.tmp.js</td></tr>
<tr><td>fromString on words</td><td>"junk"</td><td>still a number: the page refuses words</td></tr>
<tr><td>precision (by design)</td><td>F10·2, (F10+1) − F10</td><td>expected: F10·2 == F10; compare in log/slog space</td></tr>
</table>

<h3>7. Balancing with functions and their inverses</h3>
<p><b>Absorption (the effect you were naming).</b> A reducer at level k (log is level 1, slog level 2, hyper-log at k arrows level k) only changes the top of a number whose top operator is about level k+1. Above that, r(v) and v have the same leading structure, and the reducer becomes the identity at display precision: log10(G10) "=" G10. Googology calls the ordinal version absorption (1+ω = ω, ω^ε₀ = ε₀). In incremental games it shows up as "the formula stops doing anything" or "log-softcap breakdown". No single standard term exists; "level absorption" or "reducer saturation" describe it accurately. Rule of thumb: a reducer is useful while (reducer level) ≥ (top operator level) − 1.</p>
<ul>
<li><b>Match reducers to levels.</b> log10 for e-numbers, slog10 for F, hyper_log at k arrows for 10↑ᵏ, peel/strip for anything metanum stores structurally, ordinal readings for everything. A prestige formula like log10(points)^0.5 is a level-1 reducer and saturates at ee-scale. Make the formula's level follow the stage: slog(points) once F is reached, and so on.</li>
<li><b>Softcaps in the right space.</b> A softcap x → c·(x/c)^p is a level-1 operation and does nothing once x is at F. Apply softcaps to the coordinate that is still moving: the exponent at E, the tower height at F (slog(x) → s·(slog(x)/s)^p, then back with 10↑↑), the arrow height at 10↑ᵏ. This works like a log-space softcap one level up.</li>
<li><b>Discrete coordinates as currencies.</b> (top operator level, integer part of the height, count of applications) are natural rebirth currencies. They move slowly, they are exact in metanum's array, and peel/strip give them directly.</li>
<li><b>Level-agnostic reducers.</b> The SGH or Hardy inverse maps any number to an ordinal, and "the largest ordinal ≤ v" makes a rebirth currency that keeps growing at every level. Goodstein-style rebase (read in base b, evaluate in base b+1) is a level-agnostic <i>grower</i>: it only ever moves a number up its current level. Both avoid absorption because they act on structure, not magnitude.</li>
<li><b>Paired growth and reduction.</b> If production is f(x) at level k, give the rebirth reward at level k−1 of x (for example 10↑↑h production and log-of-height rewards). The reward then grows polynomially in the visible coordinate, which is what keeps choices interesting.</li>
<li><b>Guard the edges.</b> Never compare values through toString, and treat any NaN or flat output from hyper_log/inv_* as "wrong level", not as zero.</li>
</ul>

<h3>8. Displaying numbers smoothly</h3>
<p>The "game display" rows use one level plus a continuous height, with digits truncated (never rounded up):</p>
<ul>
<li>below 1e6: commas (12,345); then short-scale suffixes M B T q Q s S O N at 4–5 significant digits (1.234 M, 12.34 B, 123.45 T)</li>
<li>from 1e33: 1.234e33 … 1.000e999,999, then e1.234e6, ee1.234e100 (at most three e's)</li>
<li>10↑↑ tier, in three styles: 10↑↑5.5000, F5.5000 (prefix: F x = 10↑↑x), or 3.1622F5 (mantissa: aFn = 10↑↑(n + log₁₀a), format-metanum's convention). Heights: 1.2345 / 12.345 / 123.45 / 12,345 / 1.2345e20</li>
<li>10↑³ … 10↑¹⁹ the same way (G, H, I, … W). From 20 arrows only integer heights are shown, because metanum's fractional heights are unreliable there.</li>
<li>ordinal levels below ω^ω are written as BEAF linear arrays, which stay numeric: 10{ω+1}9.5 = {10, 9.5000, 1, 2}, 10{ω·2}4 = {10, 4.0000, 4, 2}, 10{ω²}3 = {10, 3.0000, 3, 3}. Limit levels use the diagonal: 10{ω²}y = 10{ω·y}y.</li>
<li>beyond that (layers, ε-level): metanum's own format.</li>
</ul>
<p>The tier changes once the current height would need more than a couple of e's (10↑↑ee7 shows as 10↑³ 2.4540), so the readout never jumps by more than one notch. The letter parser still accepts metanum's own strings (F4.202F5, Aaa1.000Ac222, AaaAcAbAaE^6 222) for input.</p>
`;
