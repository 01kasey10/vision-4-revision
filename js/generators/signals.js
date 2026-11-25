// ENGN2228 Signals generators. Verified by tests/py/verify_signals.py (sympy / scipy.signal / numpy FFT).
import { L, fmt, u, deg } from './util.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const seq = (a) => `\\{${a.join(',\\ ')}\\}`;
const p = (x) => (x < 0 ? `(${x})` : `${x}`); // parenthesise negatives in formulas

// ---------------------------------------------------------------- Signal properties
const properties = {
  id: 'sig.properties.period-power-energy', course: 'sig', topic: 'properties', title: 'Period, power and energy of signals',
  scenario(rng) {
    let a, b; do { a = rng.int(1, 8); b = rng.int(1, 8); } while (a === b);
    const A1 = rng.int(1, 5), A2 = rng.int(1, 5), B = rng.int(1, 6), al = rng.pick([0.5, 1, 2, 3, 4]);
    const T = 2 / gcd(a, b), P = (A1 * A1) / 2 + (A2 * A2) / 2, E = (B * B) / (2 * al);
    return {
      params: { a, b, A1, A2, B, al },
      intro: L`Let $x(t) = ${A1}\cos(${a}\pi t) + ${A2}\sin(${b}\pi t)$ and $y(t) = ${B}e^{-${al}t}u(t)$.`,
      concept: 'A sum of periodic signals is periodic with period = LCM of the individual periods (if their ratio is rational). Average power of A cos(ωt + φ) is A²/2, and powers of different-frequency sinusoids add. Energy E = ∫|x|² dt; energy signals have zero average power.',
      quantities: {
        T: Q(L`the fundamental period of $x(t)$`, T, 's', { method: 'Find each period 2π/ω, then their least common multiple.', working: L`$T_1 = 2/${a}$, $T_2 = 2/${b}$`, steps: [L`$T_1 = \dfrac{2\pi}{${a}\pi} = \tfrac{2}{${a}}$, $T_2 = \tfrac{2}{${b}}$`, L`$T = \mathrm{lcm}(T_1, T_2) = \dfrac{2}{\gcd(${a}, ${b})} = ${fmt(T, 4)}\,\mathrm{s}$`], distractors: [2 / (a * b), 2 / a + 2 / b, 2 / Math.max(a, b), 2 * (a * b) / gcd(a, b) / 4] }),
        P: Q(L`the average power of $x(t)$`, P, '', { method: 'Different-frequency sinusoids are orthogonal: their powers add, each A²/2.', working: L`$\tfrac{${A1}^2}{2} + \tfrac{${A2}^2}{2}$`, steps: [L`$P = \dfrac{${A1}^2}{2} + \dfrac{${A2}^2}{2} = ${fmt(P, 4)}$`], distractors: [A1 * A1 + A2 * A2, ((A1 + A2) ** 2) / 2, (A1 + A2) / 2] }),
        E: Q(L`the energy of $y(t)$`, E, '', { method: L`$E = \int_0^\infty B^2 e^{-2\alpha t}dt$.`, working: L`$${B}^2\int_0^\infty e^{-${2 * al}t}dt$`, steps: [L`$E = ${B * B}\int_0^\infty e^{-${2 * al}t}\,dt = \dfrac{${B * B}}{${2 * al}} = ${fmt(E, 4)}$`], distractors: [(B * B) / al, B / (2 * al), (B * B) / (4 * al)] }),
      },
      mcq: 'T', short: 'P', long: ['T', 'P', 'E'],
      written: { prompt: 'Classify x(t) and y(t) as energy or power signals, with justification.', model: 'x(t) is periodic and does not decay, so its energy over all time is infinite but its average power is finite (non-zero): a power signal. y(t) decays exponentially, so its total energy is finite and its average power is zero: an energy signal.', rubric: ['x(t): power signal (finite non-zero power, infinite energy)', 'y(t): energy signal (finite energy)', 'Notes y has zero average power / x has infinite energy'] },
    };
  },
};

// ---------------------------------------------------------------- Convolution
const convolution = {
  id: 'sig.convolution.discrete', course: 'sig', topic: 'convolution', title: 'Discrete-time convolution of finite sequences',
  scenario(rng) {
    const x = [rng.nz(-3, 3), rng.int(-3, 3), rng.nz(-3, 3)], h = [rng.nz(-2, 3), rng.int(-2, 3), rng.nz(-2, 3)];
    const y = [0, 0, 0, 0, 0];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) y[i + j] += x[i] * h[j];
    const k = rng.int(1, 3);
    const terms = [];
    for (let i = 0; i <= k; i++) if (k - i < 3 && i < 3) terms.push(`x[${i}]h[${k - i}] = (${x[i]})(${h[k - i]})`);
    const sx = x.reduce((a, b) => a + b, 0), sh = h.reduce((a, b) => a + b, 0);
    return {
      params: { x, h, k },
      intro: L`Let $x[n] = ${seq(x)}$ and $h[n] = ${seq(h)}$, both starting at $n = 0$ (zero elsewhere). Let $y[n] = x[n] * h[n]$.`,
      concept: 'y[n] = Σₖ x[k] h[n − k]: flip h, slide it across x, multiply overlapping samples and add. If x has length N and h length M, y has length N + M − 1.',
      quantities: {
        yk: Q(`$y[${k}]$`, y[k], '', { absTol: 1e-9, method: `Sum x[i]h[${k} − i] over all overlapping i.`, working: terms.join('; '), steps: [`$y[${k}] = \\sum_i x[i]h[${k}-i]$: ${terms.join(', ')}`, `$y[${k}] = ${y[k]}$`, `Full result: $y[n] = ${seq(y)}$`], distractors: [x[k] * h[k] || y[k] + 3, y[k] + x[0] * h[0], -y[k] || 4, y[(k + 1) % 5]] }),
        y0: Q('$y[0]$', y[0], '', { absTol: 1e-9, method: 'Only x[0]h[0] overlaps at n = 0.', working: 'x[0]h[0]', steps: [`$y[0] = x[0]h[0] = ${y[0]}$`], distractors: [x[0] + h[0], y[1], -y[0]] }),
        y4: Q('$y[4]$', y[4], '', { absTol: 1e-9, method: 'Only x[2]h[2] overlaps at n = 4.', working: 'x[2]h[2]', steps: [`$y[4] = x[2]h[2] = ${y[4]}$`], distractors: [x[2] + h[2], y[3], -y[4]] }),
        sum: Q('$\\sum_n y[n]$', sx * sh, '', { absTol: 1e-9, method: 'Sum of a convolution = (sum of x)(sum of h).', working: `Σx = ${sx}, Σh = ${sh}`, steps: [`$\\sum y = \\left(\\sum x\\right)\\left(\\sum h\\right) = (${sx})(${sh}) = ${sx * sh}$`, `Check: $${seq(y)}$ sums to $${y.reduce((a, b) => a + b, 0)}$`], distractors: [sx + sh, y[2], sx * sh + 1] }),
        len: Q('the number of samples in y[n] (its length)', 5, '', { absTol: 1e-9, method: 'Length N + M − 1.', working: '3 + 3 − 1', steps: ['Length = 3 + 3 − 1 = 5'], distractors: [6, 3, 9] }),
      },
      mcq: 'yk', short: 'y0', long: ['y0', 'yk', 'y4', 'sum'],
    };
  },
};

// ---------------------------------------------------------------- LTI systems: difference equations
const lti = {
  id: 'sig.lti.difference-equation', course: 'sig', topic: 'lti', title: 'Impulse response and DC gain of a first-order LTI system',
  scenario(rng) {
    const a = rng.pick([0.5, -0.5, 0.25, 0.8, -0.8, 0.9]), b = rng.nz(-3, 3), c = rng.int(-2, 2), n = rng.int(2, 4);
    const h = (k) => (k === 0 ? b : b * a ** k + c * a ** (k - 1));
    const dc = (b + c) / (1 - a);
    const eq = L`y[n] = ${a}\,y[n-1] ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}\,x[n]${c ? ` ${c < 0 ? '-' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}\\,x[n-1]` : ''}`;
    return {
      params: { a, b, c, n },
      intro: L`A causal LTI system is described by $${eq}$, initially at rest.`,
      concept: 'For an LTI system initially at rest, the impulse response h[n] is the output when x[n] = δ[n]; iterate the difference equation. H(z) = (b + c z⁻¹)/(1 − a z⁻¹); the DC (zero-frequency) gain is H(1). The system is BIBO stable if all poles lie inside the unit circle.',
      quantities: {
        h1: Q('$h[1]$', h(1), '', { absTol: 1e-9, method: 'Set x[n] = δ[n] and iterate from n = 0 with y[−1] = 0.', working: L`$h[0] = ${b}$, $h[1] = ${a}h[0] + ${c}$`, steps: [L`$h[0] = ${b}$`, L`$h[1] = ${a}(${b}) + ${c} = ${fmt(h(1), 4)}$`], distractors: [a * b, b + c, a + c] }),
        hn: Q(`$h[${n}]$`, h(n), '', { absTol: 1e-9, method: 'Iterate, or use h[n] = b aⁿ + c aⁿ⁻¹ for n ≥ 1.', working: L`$h[n] = ${b}(${a})^n + ${c}(${a})^{n-1}$`, steps: [...[...Array(n + 1).keys()].map((k) => L`$h[${k}] = ${fmt(h(k), 5)}$`)], distractors: [b * a ** n, h(n - 1), h(n) * a, -h(n)] }),
        dc: Q('the DC gain H(1) (steady-state output for a unit step input)', dc, '', { absTol: 1e-9, method: L`$H(z) = \dfrac{${b} + ${p(c)}z^{-1}}{1 - ${p(a)}z^{-1}}$; evaluate at $z = 1$.`, working: L`$(${b} + ${p(c)})/(1 - ${p(a)})$`, steps: [L`$H(1) = \dfrac{${b} + (${c})}{1 - (${a})} = ${fmt(dc, 4)}$`], distractors: [b / (1 - a), (b + c) / (1 + a), b + c] }),
        stable: { kind: 'choice', label: 'whether the system is BIBO stable', question: 'Is the system BIBO stable?', options: ['Stable: the pole is inside the unit circle', 'Unstable: the pole is outside the unit circle', 'Marginally stable: the pole is on the unit circle', 'Cannot be determined without the input'], correct: 0, method: 'Find the pole of H(z).', working: L`Pole at $z = ${a}$`, steps: [L`Pole at $z = ${a}$, $|${a}| < 1$ ⇒ stable (h[n] decays geometrically).`] },
      },
      mcq: 'h1', short: 'dc', long: ['h1', 'hn', 'dc'],
      written: { prompt: 'Explain why this system is BIBO stable, relating the pole location to the impulse response.', model: L`The only pole is at $z = ${a}$ with $|${a}| < 1$, so h[n] decays like $(${a})^n$ and $\sum_n|h[n]|$ converges (geometric series). An absolutely summable impulse response is the necessary and sufficient condition for BIBO stability.`, rubric: ['Pole at z = a, inside the unit circle', 'h[n] decays geometrically', 'Σ|h[n]| < ∞ ⇔ BIBO stable'] },
    };
  },
};

// ---------------------------------------------------------------- Fourier series
const fourierSeries = {
  id: 'sig.fourier-series.square-sawtooth', course: 'sig', topic: 'fourier-series', title: 'Fourier series coefficients of standard waveforms',
  scenario(rng) {
    const kind = rng.pick(['square', 'sawtooth']), A = rng.int(1, 5), T = rng.pick([0.001, 0.002, 0.01, 0.02]), n = kind === 'square' ? rng.pick([3, 5, 7]) : rng.int(2, 5);
    const f0 = 1 / T;
    const bn = kind === 'square' ? (4 * A) / (n * Math.PI) : ((2 * A) / (n * Math.PI)) * (-1) ** (n + 1);
    const b1 = kind === 'square' ? (4 * A) / Math.PI : (2 * A) / Math.PI;
    const Ptot = kind === 'square' ? A * A : (A * A) / 3, frac = (b1 * b1) / 2 / Ptot;
    const desc = kind === 'square'
      ? L`an odd square wave of period $T = ${fmt(T * 1000, 6)}\,\mathrm{ms}$ with $x(t) = ${A}$ for $0 < t < T/2$ and $x(t) = -${A}$ for $-T/2 < t < 0$`
      : L`a sawtooth wave of period $T = ${fmt(T * 1000, 6)}\,\mathrm{ms}$ with $x(t) = \dfrac{2\cdot${A}}{T}t$ for $-T/2 < t < T/2$ (rising from $-${A}$ to $${A}$), repeated periodically`;
    const formula = kind === 'square' ? L`b_n = \dfrac{2}{T}\int_{-T/2}^{T/2}x(t)\sin(n\omega_0 t)\,dt = \begin{cases}\dfrac{4A}{n\pi} & n\text{ odd}\\ 0 & n\text{ even}\end{cases}` : L`b_n = \dfrac{2}{T}\int_{-T/2}^{T/2}\dfrac{2A}{T}t\sin(n\omega_0 t)\,dt = \dfrac{2A}{n\pi}(-1)^{n+1}`;
    return {
      params: { kind, A, T, n },
      intro: `Let $x(t)$ be ${desc}. Write $x(t) = \\sum_{n\\ge1} b_n\\sin(n\\omega_0 t)$ (the wave is odd, so $a_n = 0$).`,
      concept: 'Trigonometric Fourier series: aₙ, bₙ = (2/T)∫x(t)cos/sin(nω₀t)dt over one period, ω₀ = 2π/T. Odd functions have only sine terms. Parseval: average power = a₀² + ½Σ(aₙ² + bₙ²).',
      quantities: {
        f0: Q('the fundamental frequency', f0, 'Hz', { method: 'f₀ = 1/T.', working: L`$1/${T}$`, steps: [L`$f_0 = 1/T = ${u(f0, 'Hz', 4)}$`], distractors: [(2 * Math.PI) / T, 1 / (2 * T), T * 1000] }),
        bn: Q(`the coefficient $b_{${n}}$`, bn, '', { absTol: 1e-9, method: 'Evaluate the b_n integral (use the odd symmetry).', working: `$${formula}$`, steps: [`$${formula}$`, `$b_{${n}} = ${fmt(bn, 5)}$`], distractors: [(4 * A) / (n * n * Math.PI), (2 * A) / (n * Math.PI) * (kind === 'square' ? 1 : -((-1) ** (n + 1))), -bn, A / n] }),
        b1: Q('the amplitude of the fundamental component, |b₁|', Math.abs(b1), '', { method: 'Set n = 1 in the b_n formula.', working: `$${formula}$`, steps: [`$${formula}$`, `$b_1 = ${fmt(b1, 5)}$`], distractors: [A, 2 * A, (A * 2) / Math.PI === Math.abs(b1) ? (4 * A) / Math.PI : (2 * A) / Math.PI] }),
        frac: Q('the fraction of the total average power carried by the fundamental', frac, '', { method: 'Power in the fundamental = b₁²/2; total power = (1/T)∫x² dt.', working: L`$P_{tot} = ${kind === 'square' ? `${A}^2` : `${A}^2/3`}$`, steps: [L`$P_1 = b_1^2/2 = ${fmt((b1 * b1) / 2, 5)}$`, L`$P_{tot} = \tfrac1T\int x^2\,dt = ${fmt(Ptot, 5)}$`, L`Fraction $= ${fmt(frac, 4)}$`], distractors: [b1 / A / 2, (b1 * b1) / Ptot, frac / 2] }),
      },
      mcq: 'bn', short: 'b1', long: ['f0', 'b1', 'bn', 'frac'],
    };
  },
};

// ---------------------------------------------------------------- Fourier transform
const fourierTransform = {
  id: 'sig.fourier-transform.exp-rect', course: 'sig', topic: 'fourier-transform', title: 'Fourier transforms of a decaying exponential and a rectangular pulse',
  scenario(rng) {
    if (rng.chance(0.5)) {
      const A = rng.int(1, 6), a = rng.pick([2, 5, 10, 20, 100]), w0 = a * rng.pick([0.5, 1, 2, 3]);
      const mag = A / Math.hypot(a, w0), ph = -deg(Math.atan2(w0, a)), E = (A * A) / (2 * a);
      const X = L`X(\omega) = \int_0^\infty ${A}e^{-${a}t}e^{-j\omega t}dt = \dfrac{${A}}{${a} + j\omega}`;
      return {
        params: { variant: 'exp', A, a, w0 },
        intro: L`Let $x(t) = ${A}e^{-${a}t}u(t)$.`,
        concept: 'X(ω) = ∫x(t)e^{−jωt}dt. For Ae^{−at}u(t) (a > 0) this gives A/(a + jω): a low-pass shape with |X| down by √2 at ω = a. Parseval: E = (1/2π)∫|X|²dω = ∫|x|²dt.',
        quantities: {
          mag: Q(L`$|X(\omega)|$ at $\omega = ${w0}\,\mathrm{rad/s}$`, mag, '', { method: 'Compute the transform, then its magnitude.', working: `$${X}$`, steps: [`$${X}$`, L`$|X(${w0})| = \dfrac{${A}}{\sqrt{${a}^2 + ${w0}^2}} = ${fmt(mag, 4)}$`], distractors: [A / (a + w0), A / a, A / Math.sqrt(a * a - w0 * w0 + 2 * a * a)] }),
          ph: Q(L`the phase of $X(\omega)$ at $\omega = ${w0}\,\mathrm{rad/s}$ (degrees)`, ph, '°', { absTol: 0.5, method: L`$\angle X = -\tan^{-1}(\omega/a)$.`, working: `$${X}$`, steps: [L`$\angle X(${w0}) = -\tan^{-1}(${w0}/${a}) = ${fmt(ph, 4)}^\circ$`], distractors: [-ph, -deg(Math.atan2(a, w0)), -45] }),
          E: Q('the energy of x(t)', E, '', { method: L`$E = \int_0^\infty A^2e^{-2at}dt$ (or Parseval).`, working: L`$${A * A}/(2\cdot${a})$`, steps: [L`$E = \dfrac{A^2}{2a} = \dfrac{${A * A}}{${2 * a}} = ${fmt(E, 4)}$`], distractors: [(A * A) / a, A / (2 * a), (A * A) / (4 * a)] }),
          X0: Q('$X(0)$', A / a, '', { method: 'X(0) = ∫x(t)dt.', working: `$${X}$`, steps: [L`$X(0) = ${A}/${a} = ${fmt(A / a, 4)}$`], distractors: [A, A * a, A / (2 * a)] }),
        },
        mcq: 'mag', short: 'E', long: ['X0', 'mag', 'ph', 'E'],
      };
    }
    const A = rng.int(1, 5), tau = rng.pick([0.001, 0.002, 0.005, 0.01]), f1 = rng.pick([0.25, 0.5, 1.5]) / tau;
    const w1 = 2 * Math.PI * f1, X0 = A * tau, sincv = Math.sin((w1 * tau) / 2) / ((w1 * tau) / 2), mag = Math.abs(A * tau * sincv), fz = 1 / tau;
    return {
      params: { variant: 'rect', A, tau, f1 },
      intro: L`Let $x(t)$ be a rectangular pulse of height $${A}$ and total width $\tau = ${fmt(tau * 1000, 6)}\,\mathrm{ms}$, centred at $t = 0$.`,
      concept: 'The rectangular pulse A·rect(t/τ) has transform X(ω) = Aτ·sin(ωτ/2)/(ωτ/2): a sinc whose first zero is at ω = 2π/τ (f = 1/τ). Narrower pulses have wider spectra.',
      quantities: {
        X0: Q('$X(0)$', X0, '', { method: 'X(0) = area under x(t).', working: L`$A\tau$`, steps: [L`$X(0) = A\tau = ${A}\times${tau} = ${fmt(X0, 4)}$`], distractors: [A, A / tau, (A * tau) / 2] }),
        fz: Q('the lowest positive frequency (in Hz) at which X = 0', fz, 'Hz', { method: L`Zeros where $\sin(\omega\tau/2) = 0$, $\omega \ne 0$.`, working: L`$\omega\tau/2 = \pi$`, steps: [L`$\omega = 2\pi/\tau \Rightarrow f = 1/\tau = ${u(fz, 'Hz', 4)}$`], distractors: [1 / (2 * tau), (2 * Math.PI) / tau, 2 / tau] }),
        mag: Q(L`$|X|$ at $f = ${fmt(f1)}\,\mathrm{Hz}$`, mag, '', { method: L`$X(\omega) = A\tau\,\dfrac{\sin(\omega\tau/2)}{\omega\tau/2}$ with $\omega = 2\pi f$.`, working: L`$\omega\tau/2 = \pi f\tau = ${fmt(Math.PI * f1 * tau, 4)}$`, steps: [L`$\omega\tau/2 = \pi(${fmt(f1)})(${tau}) = ${fmt((w1 * tau) / 2, 4)}$`, L`$|X| = ${fmt(X0, 4)}\left|\dfrac{\sin ${fmt((w1 * tau) / 2, 4)}}{${fmt((w1 * tau) / 2, 4)}}\right| = ${fmt(mag, 4)}$`], distractors: [X0, Math.abs(A * tau * Math.sin(w1 * tau) / (w1 * tau)), X0 / 2] }),
      },
      mcq: 'fz', short: 'mag', long: ['X0', 'fz', 'mag'],
      written: { prompt: 'Explain how the spectrum changes if the pulse width τ is halved, and why.', model: 'X(0) = Aτ halves and the first zero moves from 1/τ to 2/τ: the main lobe doubles in width. Time and frequency scale inversely (scaling property): a shorter pulse contains faster changes, so it needs more bandwidth.', rubric: ['Peak/X(0) halves', 'First zero (bandwidth) doubles', 'Cites the time–frequency scaling property'] },
    };
  },
};

// ---------------------------------------------------------------- Laplace transform
const laplace = {
  id: 'sig.laplace.partial-fractions', course: 'sig', topic: 'laplace', title: 'Inverse Laplace transform by partial fractions',
  scenario(rng) {
    let p1, p2; do { p1 = rng.int(1, 5); p2 = rng.int(1, 6); } while (p1 === p2);
    const b1 = rng.int(0, 4), b0 = rng.int(1, 12), t1 = rng.pick([0.2, 0.5, 1]);
    // F(s) = (b1 s + b0) / (s (s+p1)(s+p2)) = A0/s + A1/(s+p1) + A2/(s+p2)
    const A0 = b0 / (p1 * p2), A1 = (-b1 * p1 + b0) / (-p1 * (p2 - p1)), A2 = (-b1 * p2 + b0) / (-p2 * (p1 - p2));
    const f = (t) => A0 + A1 * Math.exp(-p1 * t) + A2 * Math.exp(-p2 * t);
    const num = b1 ? `${b1 === 1 ? '' : b1}s + ${b0}` : `${b0}`;
    const Fs = L`F(s) = \dfrac{${num}}{s(s + ${p1})(s + ${p2})}`;
    const pf = L`F(s) = \dfrac{${fmt(A0, 5)}}{s} ${A1 < 0 ? '-' : '+'} \dfrac{${fmt(Math.abs(A1), 5)}}{s + ${p1}} ${A2 < 0 ? '-' : '+'} \dfrac{${fmt(Math.abs(A2), 5)}}{s + ${p2}}`;
    return {
      params: { p1, p2, b1, b0, t1 },
      intro: `Let $${Fs}$ be the Laplace transform of $f(t)$, $t \\ge 0$.`,
      concept: 'Expand F(s) in partial fractions; each A/(s + p) inverts to Ae^{−pt}. Residues by cover-up: A = [(s + p)F(s)] at s = −p. Final value theorem: f(∞) = lim_{s→0} sF(s), valid when all poles of sF(s) are in the left half-plane.',
      quantities: {
        fin: Q('$\\lim_{t\\to\\infty} f(t)$', A0, '', { method: 'Final value theorem: lim sF(s) as s → 0.', working: L`$sF(s) = \dfrac{${num}}{(s+${p1})(s+${p2})}$`, steps: [L`$\lim_{s\to0}sF(s) = \dfrac{${b0}}{${p1}\times${p2}} = ${fmt(A0, 4)}$`], distractors: [b0, b0 / (p1 + p2), 0] }),
        A1: Q(L`the coefficient of $e^{-${p1}t}$ in $f(t)$`, A1, '', { absTol: 1e-9, method: L`Cover-up: $A_1 = \left[(s+${p1})F(s)\right]_{s=-${p1}}$.`, working: L`$\dfrac{${b1}(-${p1}) + ${b0}}{(-${p1})(-${p1} + ${p2})}$`, steps: [L`$A_1 = \dfrac{${b1}(-${p1}) + ${b0}}{(-${p1})(${p2 - p1})} = ${fmt(A1, 5)}$`, `$${pf}$`], distractors: [-A1, A2, (b0 - b1 * p1) / (p1 * (p2 - p1))] }),
        ft: Q(`$f(${t1})$`, f(t1), '', { absTol: 1e-9, method: 'Partial fractions, invert term by term, evaluate.', working: `$${pf}$`, steps: [`$${pf}$`, L`$f(t) = ${fmt(A0, 5)} ${A1 < 0 ? '-' : '+'} ${fmt(Math.abs(A1), 5)}e^{-${p1}t} ${A2 < 0 ? '-' : '+'} ${fmt(Math.abs(A2), 5)}e^{-${p2}t}$`, L`$f(${t1}) = ${fmt(f(t1), 5)}$`], distractors: [A0, A1 * Math.exp(-p1 * t1) + A2 * Math.exp(-p2 * t1), f(t1 * 2), A0 * (1 - Math.exp(-t1))] }),
      },
      mcq: 'fin', short: 'A1', long: ['A1', 'ft', 'fin'],
      written: { prompt: 'Explain why the final value theorem is valid here, and give an example of F(s) for which it would not be.', model: L`sF(s) has poles at $-${p1}$ and $-${p2}$, both in the open left half-plane, so f(t) converges and the theorem applies. It fails e.g. for $F(s) = 1/(s - 1)$ (f grows like $e^t$) or $F(s) = 1/(s^2 + 1)$ (sin t oscillates forever), where lim sF(s) gives a misleading finite answer.`, rubric: ['All poles of sF(s) in the open LHP ⇒ valid', 'Example with RHP pole or poles on the imaginary axis', 'Explains f(t) does not converge in that example'] },
    };
  },
};

// ---------------------------------------------------------------- z-transform
const zTransform = {
  id: 'sig.z-transform.second-order', course: 'sig', topic: 'z-transform', title: 'Inverse z-transform of a two-pole system',
  scenario(rng) {
    let a, b; do { a = rng.pick([0.5, -0.5, 0.25, 0.8, 0.2, -0.4]); b = rng.pick([0.5, -0.5, 0.25, 0.4, -0.2, 0.75]); } while (a === b);
    const unstable = rng.chance(0.25);
    if (unstable) a = rng.pick([1.25, -1.5, 2]);
    const h = (n) => (a ** (n + 1) - b ** (n + 1)) / (a - b), n = rng.int(2, 4);
    const H = L`H(z) = \dfrac{1}{(1 - ${p(a)}z^{-1})(1 - ${p(b)}z^{-1})}`;
    const pf = L`H(z) = \dfrac{A}{1 - ${p(a)}z^{-1}} + \dfrac{B}{1 - ${p(b)}z^{-1}},\ A = \dfrac{${a}}{${a} - (${b})} = ${fmt(a / (a - b), 5)},\ B = \dfrac{${b}}{${b} - (${a})} = ${fmt(b / (b - a), 5)}`;
    return {
      params: { a, b, n },
      intro: `A causal LTI system has transfer function $${H}$.`,
      concept: 'Partial fractions in z⁻¹: each A/(1 − pz⁻¹) with a causal ROC (|z| > |p|) inverts to A pⁿ u[n]. A causal system is stable iff all poles are inside the unit circle. H(1) is the DC gain.',
      quantities: {
        h1: Q('$h[1]$', h(1), '', { absTol: 1e-9, method: 'Expand, or use the difference equation y[n] = (a+b)y[n−1] − ab y[n−2] + x[n].', working: L`$y[n] = ${fmt(a + b, 4)}y[n-1] - (${fmt(a * b, 4)})y[n-2] + x[n]$`, steps: [L`$h[0] = 1$, $h[1] = ${fmt(a + b, 4)}$`], distractors: [a * b, a, 1] }),
        hn: Q(`$h[${n}]$`, h(n), '', { absTol: 1e-9, method: 'Partial fractions: h[n] = A aⁿ + B bⁿ.', working: `$${pf}$`, steps: [`$${pf}$`, L`$h[${n}] = ${fmt(a / (a - b), 5)}(${a})^{${n}} + ${fmt(b / (b - a), 5)}(${b})^{${n}} = ${fmt(h(n), 5)}$`], distractors: [a ** n + b ** n, h(n - 1), a ** n * b ** n, -h(n)] }),
        dc: Q('the DC gain $H(1)$', 1 / ((1 - a) * (1 - b)), '', { absTol: 1e-9, method: 'Substitute z = 1.', working: L`$1/((1 - ${p(a)})(1 - ${p(b)}))$`, steps: [L`$H(1) = \dfrac{1}{(1 - ${p(a)})(1 - ${p(b)})} = ${fmt(1 / ((1 - a) * (1 - b)), 5)}$`], distractors: [1 / ((1 + a) * (1 + b)), (1 - a) * (1 - b), 1 / (1 - a * b)] }),
        stable: { kind: 'choice', label: 'whether the system is stable', question: 'Is the system stable?', options: ['Stable', 'Unstable', 'Marginally stable', 'Stability depends on the input'], correct: unstable ? 1 : 0, method: 'Check whether both poles lie inside the unit circle.', working: L`Poles at $z = ${a}$ and $z = ${b}$`, steps: [L`Poles: $${a}$, $${b}$. ${unstable ? `$|${a}| > 1$ ⇒ unstable.` : 'Both have magnitude < 1 ⇒ stable.'}`] },
      },
      mcq: 'stable', short: 'hn', long: ['h1', 'hn', 'dc'],
    };
  },
};

// ---------------------------------------------------------------- Sampling & aliasing
const sampling = {
  id: 'sig.sampling.aliasing', course: 'sig', topic: 'sampling', title: 'Sampling rate and aliasing',
  scenario(rng) {
    const fs = rng.pick([100, 200, 500, 1000, 8000]);
    let f0; do { f0 = Math.round(fs * (0.3 + 2 * rng.next())); } while (f0 % (fs / 2) === 0 || Math.abs(f0 - fs * Math.round(f0 / fs)) < fs * 0.05);
    const alias = Math.abs(f0 - fs * Math.round(f0 / fs));
    const f2 = Math.round(fs * rng.pick([0.1, 0.2, 0.3]));
    const nyq = 2 * Math.max(f0, f2);
    return {
      params: { fs, f0, f2 },
      intro: L`The signal $x(t) = \cos(2\pi\cdot${f0}\,t) + \cos(2\pi\cdot${f2}\,t)$ is sampled at $f_s = ${fs}\,\mathrm{Hz}$ (no anti-alias filter) and reconstructed with an ideal low-pass filter of cutoff $f_s/2$.`,
      concept: 'Sampling replicates the spectrum at multiples of f_s. A component at f₀ appears at |f₀ − k f_s| for the integer k that brings it into [0, f_s/2]. To avoid aliasing f_s must exceed 2f_max (the Nyquist rate).',
      quantities: {
        alias: Q(L`the apparent (reconstructed) frequency of the $${f0}\,\mathrm{Hz}$ component`, alias, 'Hz', { method: 'Subtract the nearest integer multiple of f_s and take the absolute value.', working: L`$k = \mathrm{round}(${f0}/${fs}) = ${Math.round(f0 / fs)}$`, steps: [L`$f_a = |${f0} - ${Math.round(f0 / fs)}\times${fs}| = ${alias}\,\mathrm{Hz}$`, f0 > fs / 2 ? L`Since $${f0} > f_s/2 = ${fs / 2}$, this component is aliased.` : 'Below f_s/2, so it is not aliased.'], distractors: [f0 % fs === alias ? fs - alias : f0 % fs, fs - alias, f0 - fs / 2 > 0 ? f0 - fs / 2 : fs / 2 - f0, f0] }),
        nyq: Q('the minimum sampling rate that would avoid aliasing (Nyquist rate)', nyq, 'Hz', { method: 'Twice the highest frequency present.', working: L`$f_{max} = ${Math.max(f0, f2)}$`, steps: [L`$f_N = 2f_{max} = 2\times${Math.max(f0, f2)} = ${nyq}\,\mathrm{Hz}$`], distractors: [Math.max(f0, f2), 2 * (f0 + f2), 4 * Math.max(f0, f2)] }),
        f2a: Q(L`the apparent frequency of the $${f2}\,\mathrm{Hz}$ component`, f2, 'Hz', { method: 'Check it against f_s/2.', working: L`$${f2} < ${fs / 2}$`, steps: [L`$${f2} < f_s/2 = ${fs / 2}$, so it is reproduced at $${f2}\,\mathrm{Hz}$.`], distractors: [fs - f2, fs / 2 - f2, 2 * f2] }),
      },
      mcq: 'alias', short: 'nyq', long: ['f2a', 'alias', 'nyq'],
      written: { prompt: 'Describe what an anti-aliasing filter does and where its cutoff should be set for this system.', model: L`It is an analogue low-pass filter placed before the sampler to remove components above $f_s/2 = ${fs / 2}\,\mathrm{Hz}$, so they cannot fold back into the band of interest. Its cutoff should be at or a little below $f_s/2$ (real filters need a transition band), which here removes the $${f0}\,\mathrm{Hz}$ tone instead of letting it alias to $${alias}\,\mathrm{Hz}$.`, rubric: ['Analogue low-pass filter BEFORE sampling', `Cutoff at/below f_s/2 = ${fs / 2} Hz`, 'Prevents high frequencies folding into the baseband (mentions this example)'] },
    };
  },
};

// ---------------------------------------------------------------- Butterworth filter design
const butterworth = {
  id: 'sig.filter-design.butterworth', course: 'sig', topic: 'filter-design', title: 'Butterworth low-pass filter order',
  scenario(rng) {
    const fp = rng.pick([1, 2, 5, 10]) * 1000, ratio = rng.pick([1.5, 2, 2.5, 3, 4]), fsb = fp * ratio, Ap = rng.pick([0.5, 1, 2, 3]), As = rng.pick([20, 30, 40, 50, 60]);
    const D = (10 ** (As / 10) - 1) / (10 ** (Ap / 10) - 1);
    const Nexact = Math.log10(D) / (2 * Math.log10(ratio)), N = Math.ceil(Nexact - 1e-9);
    const fc = fp / (10 ** (Ap / 10) - 1) ** (1 / (2 * N));
    const Aact = 10 * Math.log10(1 + (fsb / fc) ** (2 * N));
    const sN = L`N \ge \dfrac{\log_{10}\left[(10^{A_s/10} - 1)/(10^{A_p/10} - 1)\right]}{2\log_{10}(f_s/f_p)} = \dfrac{\log_{10}(${fmt(D, 5)})}{2\log_{10}(${ratio})} = ${fmt(Nexact, 4)}`;
    return {
      params: { fp, ratio, Ap, As },
      intro: L`A low-pass Butterworth filter must have at most $${Ap}\,\mathrm{dB}$ attenuation for $f \le ${fmt(fp / 1000, 6)}\,\mathrm{kHz}$ and at least $${As}\,\mathrm{dB}$ attenuation for $f \ge ${fmt(fsb / 1000, 6)}\,\mathrm{kHz}$.`,
      concept: 'Butterworth magnitude: |H|² = 1/(1 + (f/f_c)^{2N}), attenuation A(f) = 10 log₁₀(1 + (f/f_c)^{2N}). Apply the spec at both band edges, eliminate f_c, solve for N, and round up.',
      quantities: {
        N: Q('the minimum filter order', N, '', { tol: 0, absTol: 0.1, method: 'Write the attenuation at f_p and f_s, divide to eliminate f_c, solve for N and round up.', working: `$${sN}$`, steps: [`$${sN}$`, `Round up: $N = ${N}$`], distractors: [Math.floor(Nexact) || N + 1, N + 1, Math.ceil(As / 20)] }),
        fc: Q('the −3 dB cutoff frequency if the passband spec is met exactly', fc / 1000, 'kHz', { method: L`From $A_p = 10\log_{10}(1 + (f_p/f_c)^{2N})$: $f_c = f_p/(10^{A_p/10} - 1)^{1/(2N)}$.`, working: `$${sN}$`, steps: [`$N = ${N}$`, L`$f_c = \dfrac{${fp}}{(10^{${Ap}/10} - 1)^{1/${2 * N}}} = ${fmt(fc, 5)}\,\mathrm{Hz}$`], distractors: [fp / 1000, fsb / 1000, ((fp + fsb) / 2) / 1000] }),
        Aact: Q('the actual stopband attenuation at the stopband edge with that design', Aact, 'dB', { method: 'Evaluate the attenuation formula at the stopband edge using N and f_c.', working: L`$A(f_s) = 10\log_{10}(1 + (f_s/f_c)^{2N})$`, steps: [L`$A = 10\log_{10}\left(1 + (${fsb}/${fmt(fc, 5)})^{${2 * N}}\right) = ${fmt(Aact, 4)}\,\mathrm{dB}$ (≥ ${As} dB ✓)`], distractors: [As, 20 * N * Math.log10(ratio), Aact / 2] }),
      },
      mcq: 'N', short: 'fc', long: ['N', 'fc', 'Aact'],
    };
  },
};

// ---------------------------------------------------------------- DFT / FFT
const dft = {
  id: 'sig.dft-fft.four-point', course: 'sig', topic: 'dft-fft', title: '4-point DFT and FFT operation counts',
  scenario(rng) {
    const x = [rng.int(-3, 4), rng.int(-3, 4), rng.int(-3, 4), rng.int(-3, 4)];
    const X0 = x[0] + x[1] + x[2] + x[3], X2 = x[0] - x[1] + x[2] - x[3];
    const X1 = { re: x[0] - x[2], im: -(x[1] - x[3]) }, mag1 = Math.hypot(X1.re, X1.im);
    const m = rng.pick([8, 10, 12]), Nn = 2 ** m, ratio = (Nn * Nn) / ((Nn / 2) * m);
    const energy = x.reduce((s, v) => s + v * v, 0);
    return {
      params: { x, m },
      intro: L`Let $x[n] = ${seq(x)}$ for $n = 0, 1, 2, 3$, and let $X[k]$ be its 4-point DFT, $X[k] = \sum_{n=0}^{3}x[n]e^{-j2\pi kn/4}$.`,
      concept: 'DFT: X[k] = Σx[n]W^{kn} with W = e^{−j2π/N}; for N = 4, W = −j. X[0] is the sum of samples. Parseval: Σ|x|² = (1/N)Σ|X|². A radix-2 FFT needs about (N/2)log₂N complex multiplications vs N² for a direct DFT.',
      quantities: {
        X0: Q('$X[0]$', X0, '', { absTol: 1e-9, method: 'X[0] = sum of the samples.', working: 'W⁰ = 1 for all n', steps: [`$X[0] = ${x.join(' + ')} = ${X0}$`], distractors: [X2, X0 / 4, x[0]] }),
        X2: Q('$X[2]$', X2, '', { absTol: 1e-9, method: 'W² = (−j)² = −1, so the signs alternate.', working: 'X[2] = x[0] − x[1] + x[2] − x[3]', steps: [`$X[2] = ${x[0]} - (${x[1]}) + ${x[2]} - (${x[3]}) = ${X2}$`], distractors: [X0, -X2, x[0] + x[2]] }),
        mag1: Q('$|X[1]|$', mag1, '', { absTol: 1e-9, method: 'W = −j: X[1] = x[0] − j x[1] − x[2] + j x[3].', working: 'Re = x[0] − x[2], Im = x[3] − x[1]', steps: [`$X[1] = (${x[0]} - ${x[2] < 0 ? `(${x[2]})` : x[2]}) + j(${x[3]} - ${x[1] < 0 ? `(${x[1]})` : x[1]}) = ${X1.re} ${X1.im < 0 ? '-' : '+'} ${Math.abs(X1.im)}j$`, `$|X[1]| = \\sqrt{${X1.re}^2 + ${X1.im}^2} = ${fmt(mag1, 4)}$`], distractors: [Math.abs(X1.re) + Math.abs(X1.im), Math.hypot(x[0] + x[2], x[1] + x[3]), mag1 * 2 || 1] }),
        par: Q('$\\sum_k |X[k]|^2$', 4 * energy, '', { absTol: 1e-9, method: 'Parseval for the DFT: Σ|X|² = N Σ|x|².', working: `Σ|x|² = ${energy}`, steps: [`$\\sum|X[k]|^2 = 4\\sum|x[n]|^2 = 4(${energy}) = ${4 * energy}$`], distractors: [energy, energy / 4, 2 * energy] }),
        ratio: Q(L`the ratio (direct DFT complex multiplications)/(radix-2 FFT complex multiplications) for $N = 2^{${m}}$`, ratio, '', { method: 'Direct: N²; radix-2 FFT: (N/2)log₂N.', working: L`$N = ${Nn}$`, steps: [L`$\dfrac{N^2}{(N/2)\log_2 N} = \dfrac{2N}{\log_2 N} = \dfrac{2(${Nn})}{${m}} = ${fmt(ratio, 4)}$`], distractors: [Nn / m, Nn, (Nn * Nn) / (Nn * m)] }),
      },
      mcq: 'X2', short: 'mag1', long: ['X0', 'X2', 'mag1', 'par'],
    };
  },
};

export const SIGNALS_GENERATORS = [properties, convolution, lti, fourierSeries, fourierTransform, laplace, zTransform, sampling, butterworth, dft];
