// MATH1013/1014 Calculus generators. Each scenario records sympy-parsable expressions in `params`
// so tests/py/verify_calculus.py can recompute every answer symbolically.
import { L, fmt, coef, deg } from './util.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** LaTeX fraction p/q reduced; integer if q divides p. */
export function frac(p, q) {
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q) || 1; p /= g; q /= g;
  if (q === 1) return `${p}`;
  return `${p < 0 ? '-' : ''}\\tfrac{${Math.abs(p)}}{${q}}`;
}
const sgn = (c) => (c < 0 ? '-' : '+');
/** "x + 3" / "x - 2" */
const xpm = (c, v = 'x') => (c === 0 ? v : `${v} ${sgn(c)} ${Math.abs(c)}`);
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const distinctTemplates = (rng, list, n) => rng.shuffle(list).slice(0, n);

// ---------------------------------------------------------------- Limits
const LIMIT_TEMPLATES = [
  (rng) => {
    const a = rng.int(2, 9), b = rng.int(2, 9);
    return { tex: L`\lim_{x\to 0}\dfrac{\sin(${a}x)}{${b}x}`, py: `sin(${a}*x)/(${b}*x)`, at: '0', value: a / b,
      method: L`Use the standard limit $\lim_{u\to0}\frac{\sin u}{u} = 1$ with $u = ${a}x$ (or L'Hôpital).`,
      working: L`$\dfrac{\sin(${a}x)}{${b}x} = \dfrac{${a}}{${b}}\cdot\dfrac{\sin(${a}x)}{${a}x}$.`,
      steps: [L`$\dfrac{\sin(${a}x)}{${b}x} = \dfrac{${a}}{${b}}\cdot\dfrac{\sin(${a}x)}{${a}x} \to \dfrac{${a}}{${b}}\cdot 1 = ${frac(a, b)} \approx ${fmt(a / b, 4)}$`],
      wrong: [b / a, a, 1] };
  },
  (rng) => {
    const c = rng.nz(-4, 4), n = rng.pick([2, 3]);
    const value = n * c ** (n - 1);
    const c2 = c * c;
    return { tex: L`\lim_{x\to ${c}}\dfrac{x^{${n}} - ${n === 2 ? c2 : c ** 3 < 0 ? `(${c ** 3})` : c ** 3}}{${xpm(-c)}}`, py: `(x**${n} - (${c ** n}))/(x - (${c}))`, at: `${c}`, value,
      method: 'Direct substitution gives 0/0. Factor the numerator (difference of powers) and cancel the common factor, or use L\'Hôpital.',
      working: n === 2 ? L`$x^2 - ${c2} = (${xpm(-c)})(${xpm(c)})$` : L`$x^3 - c^3 = (x - c)(x^2 + cx + c^2)$ with $c = ${c}$.`,
      steps: n === 2
        ? [L`$\dfrac{x^2 - ${c2}}{${xpm(-c)}} = \dfrac{(${xpm(-c)})(${xpm(c)})}{${xpm(-c)}} = ${xpm(c)}$ for $x \ne ${c}$`, L`$\to ${c} ${sgn(c)} ${Math.abs(c)} = ${value}$`]
        : [L`$\dfrac{x^3 - c^3}{x - c} = x^2 + cx + c^2$ for $x\ne c$ (here $c = ${c}$)`, L`$\to 3c^2 = 3(${c})^2 = ${value}$`],
      wrong: [c ** (n - 1), n * c, 0, value * 2] };
  },
  (rng) => {
    const a = rng.int(1, 9), b = rng.nz(-6, 6), c = rng.int(2, 9), d = rng.int(1, 9);
    return { tex: L`\lim_{x\to \infty}\dfrac{${coef(a, 'x^2')} ${sgn(b)} ${coef(Math.abs(b), 'x')} + 1}{${c}x^2 + ${d}}`, py: `(${a}*x**2 + (${b})*x + 1)/(${c}*x**2 + ${d})`, at: 'oo', value: a / c,
      method: 'Divide numerator and denominator by the highest power of x in the denominator, x².',
      working: L`$\dfrac{${a} ${sgn(b)} ${Math.abs(b)}/x + 1/x^2}{${c} + ${d}/x^2}$`,
      steps: [L`Divide through by $x^2$: $\dfrac{${a} ${sgn(b)} ${Math.abs(b)}/x + 1/x^2}{${c} + ${d}/x^2}$`, L`As $x\to\infty$ the $1/x$ terms vanish: limit $= ${frac(a, c)} \approx ${fmt(a / c, 4)}$`],
      wrong: [c / a, b / d, 0, 1 / d] };
  },
  (rng) => {
    const a = rng.int(2, 6);
    return { tex: L`\lim_{x\to 0}\dfrac{1 - \cos(${a}x)}{x^2}`, py: `(1 - cos(${a}*x))/x**2`, at: '0', value: (a * a) / 2,
      method: L`Use $1 - \cos\theta = 2\sin^2(\theta/2)$, or the Taylor series $\cos u = 1 - u^2/2 + \dots$, or apply L'Hôpital twice.`,
      working: L`$1 - \cos(${a}x) \approx \dfrac{(${a}x)^2}{2}$ for small $x$.`,
      steps: [L`$\cos(${a}x) = 1 - \dfrac{(${a}x)^2}{2} + O(x^4)$`, L`$\dfrac{1-\cos(${a}x)}{x^2} = \dfrac{${a * a}}{2} + O(x^2) \to ${frac(a * a, 2)} = ${fmt((a * a) / 2)}$`],
      wrong: [a * a, a / 2, 0, 1 / 2] };
  },
  (rng) => {
    const a = rng.pick([1, 2, 3, -1, -2]), b = rng.pick([1, 2, 3]);
    return { tex: L`\lim_{x\to\infty}\left(1 ${sgn(a)} \dfrac{${Math.abs(a)}}{x}\right)^{${b === 1 ? '' : b}x}`, py: `(1 + (${a})/x)**(${b}*x)`, at: 'oo', value: Math.exp(a * b),
      method: L`Take logs: $\ln y = ${b}x\ln(1 ${sgn(a)} ${Math.abs(a)}/x)$ and use $\ln(1+u)\approx u$ (or recall $\lim(1 + k/x)^x = e^k$).`,
      working: L`$\ln y = ${b}x\ln\!\left(1 ${sgn(a)} \tfrac{${Math.abs(a)}}{x}\right) \to ${b}\times(${a}) = ${a * b}$.`,
      steps: [L`$\ln y = ${b}x\ln\!\left(1 ${sgn(a)} \tfrac{${Math.abs(a)}}{x}\right) = ${b}\dfrac{\ln(1 ${sgn(a)} ${Math.abs(a)}/x)}{1/x} \to ${b}\cdot(${a}) = ${a * b}$`, L`So the limit is $e^{${a * b}} \approx ${fmt(Math.exp(a * b), 4)}$`],
      wrong: [1, Math.exp(a), Math.exp(b), a * b] };
  },
];

const limits = {
  id: 'calc.limits.standard', course: 'calc', topic: 'limits', title: 'Evaluating limits',
  scenario(rng) {
    const ts = distinctTemplates(rng, LIMIT_TEMPLATES, 3).map((t) => t(rng));
    const qs = {};
    ts.forEach((t, i) => {
      qs[`L${i + 1}`] = Q(`$${t.tex}$`, t.value, '', { prompt: `evaluate $${t.tex}$`, method: t.method, working: t.working, steps: t.steps, distractors: t.wrong });
    });
    return {
      params: { items: ts.map((t) => ({ py: t.py, at: t.at })) },
      intro: { mcq: '', short: '', long: 'Evaluate the following limits exactly, then give decimal values.' },
      ask: { mcq: `Evaluate $${ts[0].tex}$.`, short: `Evaluate $${ts[1].tex}$ (a decimal or exact value such as 3/2 is fine).` },
      concept: 'If direct substitution gives an indeterminate form (0/0, ∞/∞, 1^∞), simplify first: factor and cancel, divide by the dominant power, use standard limits such as sin(u)/u → 1, or apply L\'Hôpital\'s rule.',
      quantities: qs, mcq: 'L1', short: 'L2', long: ['L1', 'L2', 'L3'],
    };
  },
};

// ---------------------------------------------------------------- Differentiation
const DIFF_TEMPLATES = [
  (rng) => {
    const n = rng.pick([2, 3]), a = rng.pick([-2, -1, 1, 2, 3]), x0 = rng.pick([0.5, 1]);
    const E = Math.exp(a * x0), val = E * (n * x0 ** (n - 1) + a * x0 ** n);
    return { tex: L`x^{${n}}e^{${a === 1 ? '' : a === -1 ? '-' : a}x}`, py: `x**${n}*exp(${a}*x)`, x0, value: val, rule: 'product rule (and chain rule for the exponential)',
      d: L`f'(x) = ${n}x^{${n - 1}}e^{${a}x} + ${a}x^{${n}}e^{${a}x} = e^{${a}x}\left(${n}x^{${n - 1}} ${sgn(a)} ${Math.abs(a)}x^{${n}}\right)`,
      wrong: [n * x0 ** (n - 1) * a * E, E * (n * x0 ** (n - 1) + x0 ** n), n * x0 ** (n - 1) * E] };
  },
  (rng) => {
    const a = rng.int(1, 5), b = rng.int(1, 6), x0 = rng.pick([1, 2]);
    const val = (2 * a * x0) / (a * x0 * x0 + b);
    return { tex: L`\ln\!\left(${coef(a, 'x^2')} + ${b}\right)`, py: `log(${a}*x**2 + ${b})`, x0, value: val, rule: 'chain rule',
      d: L`f'(x) = \dfrac{${2 * a}x}{${coef(a, 'x^2')} + ${b}}`, wrong: [1 / (a * x0 * x0 + b), 2 * a * x0, (a * x0) / (a * x0 * x0 + b)] };
  },
  (rng) => {
    let a, b, c, d, x0;
    do { a = rng.nz(-4, 5); b = rng.nz(-5, 5); c = rng.int(1, 4); d = rng.nz(-4, 5); x0 = rng.pick([0, 1, 2]); } while (a * d - b * c === 0 || c * x0 + d === 0);
    const val = (a * d - b * c) / (c * x0 + d) ** 2;
    return { tex: L`\dfrac{${coef(a, 'x')} ${sgn(b)} ${Math.abs(b)}}{${coef(c, 'x')} ${sgn(d)} ${Math.abs(d)}}`, py: `(${a}*x + (${b}))/(${c}*x + (${d}))`, x0, value: val, rule: 'quotient rule',
      d: L`f'(x) = \dfrac{${a}(${coef(c, 'x')} ${sgn(d)} ${Math.abs(d)}) - ${c}(${coef(a, 'x')} ${sgn(b)} ${Math.abs(b)})}{(${coef(c, 'x')} ${sgn(d)} ${Math.abs(d)})^2} = \dfrac{${a * d - b * c}}{(${coef(c, 'x')} ${sgn(d)} ${Math.abs(d)})^2}`,
      wrong: [-val, a / c, (a * d - b * c) / (c * x0 + d)] };
  },
  (rng) => {
    const a = rng.pick([-1, 1, 2]), b = rng.pick([1, 2, 3]), x0 = rng.pick([0.5, 1]);
    const E = Math.exp(a * x0), val = E * (a * Math.sin(b * x0) + b * Math.cos(b * x0));
    return { tex: L`e^{${a === 1 ? '' : a === -1 ? '-' : a}x}\sin(${b === 1 ? '' : b}x)`, py: `exp(${a}*x)*sin(${b}*x)`, x0, value: val, rule: 'product rule with the chain rule (x in radians)',
      d: L`f'(x) = e^{${a}x}\left(${a}\sin(${b}x) + ${b}\cos(${b}x)\right)`,
      wrong: [a * b * E * Math.cos(b * x0), E * (a * Math.sin(b * x0) + Math.cos(b * x0)), E * (a * Math.sin(b * x0) - b * Math.cos(b * x0))] };
  },
  (rng) => {
    const a = rng.int(1, 5), b = rng.int(1, 9), x0 = rng.pick([1, 2]);
    const val = (a * x0) / Math.sqrt(a * x0 * x0 + b);
    return { tex: L`\sqrt{${coef(a, 'x^2')} + ${b}}`, py: `sqrt(${a}*x**2 + ${b})`, x0, value: val, rule: 'chain rule',
      d: L`f'(x) = \dfrac{${2 * a}x}{2\sqrt{${coef(a, 'x^2')} + ${b}}} = \dfrac{${coef(a, 'x')}}{\sqrt{${coef(a, 'x^2')} + ${b}}}`,
      wrong: [1 / (2 * Math.sqrt(a * x0 * x0 + b)), (2 * a * x0) / Math.sqrt(a * x0 * x0 + b), a * x0] };
  },
  (rng) => {
    const n = rng.pick([2, 3]), x0 = rng.pick([2, 3]);
    const val = x0 ** (n - 1) * (n * Math.log(x0) + 1);
    return { tex: L`x^{${n}}\ln x`, py: `x**${n}*log(x)`, x0, value: val, rule: 'product rule',
      d: L`f'(x) = ${n}x^{${n - 1}}\ln x + x^{${n}}\cdot\dfrac1x = x^{${n - 1}}(${n}\ln x + 1)`,
      wrong: [n * x0 ** (n - 1) * Math.log(x0), n * x0 ** (n - 2), x0 ** (n - 1)] };
  },
  (rng) => {
    const a = rng.pick([2, 3, 4]), x0 = rng.pick([0.3, 0.5, 1]);
    const val = a * Math.sin(2 * a * x0);
    return { tex: L`\sin^2(${a}x)`, py: `sin(${a}*x)**2`, x0, value: val, rule: 'chain rule (x in radians)',
      d: L`f'(x) = 2\sin(${a}x)\cdot ${a}\cos(${a}x) = ${a}\sin(${2 * a}x)`,
      wrong: [2 * Math.sin(a * x0) * Math.cos(a * x0), 2 * a * Math.sin(a * x0), 2 * a * Math.cos(a * x0)] };
  },
];

const differentiation = {
  id: 'calc.diff.rules', course: 'calc', topic: 'differentiation', title: 'Product, quotient and chain rules',
  scenario(rng) {
    const ts = distinctTemplates(rng, DIFF_TEMPLATES, 3).map((t) => t(rng));
    const qs = {};
    ts.forEach((t, i) => {
      qs[`d${i + 1}`] = Q(L`$f'(${t.x0})$ for $f(x) = ${t.tex}$`, t.value, '', {
        prompt: L`for $f(x) = ${t.tex}$, find $f'(${t.x0})$`,
        method: `Use the ${t.rule}.`, working: `$${t.d}$`,
        steps: [`$${t.d}$`, L`$f'(${t.x0}) = ${fmt(t.value, 5)}$`], distractors: t.wrong,
      });
    });
    return {
      params: { items: ts.map((t) => ({ py: t.py, x0: t.x0 })) },
      intro: { mcq: '', short: '', long: 'Differentiate each function and evaluate the derivative at the given point (angles in radians).' },
      ask: {
        mcq: L`Let $f(x) = ${ts[0].tex}$. What is $f'(${ts[0].x0})$?`,
        short: L`Let $f(x) = ${ts[1].tex}$. Find $f'(${ts[1].x0})$${/sin|cos/.test(ts[1].tex) ? ' (angles in radians)' : ''}.`,
      },
      concept: "Product rule (uv)' = u'v + uv'; quotient rule (u/v)' = (u'v − uv')/v²; chain rule (f(g(x)))' = f'(g(x))·g'(x).",
      quantities: qs, mcq: 'd1', short: 'd2', long: ['d1', 'd2', 'd3'],
    };
  },
};

// ---------------------------------------------------------------- Integration techniques
const INT_TEMPLATES = [
  (rng) => {
    const a = rng.pick([1, 2, 3, -1]), b = rng.pick([1, 2]);
    const F = (x) => Math.exp(a * x) * (x / a - 1 / (a * a));
    const val = F(b) - F(0);
    return { tex: L`\int_0^{${b}} x\,e^{${a === 1 ? '' : a === -1 ? '-' : a}x}\,dx`, py: `x*exp(${a}*x)`, lo: '0', hi: `${b}`, value: val, technique: 'integration by parts',
      method: L`Integration by parts with $u = x$, $dv = e^{${a}x}dx$.`,
      anti: L`\int x e^{${a}x}dx = \dfrac{x e^{${a}x}}{${a}} - \dfrac{e^{${a}x}}{${a * a}} + C`,
      wrong: [Math.exp(a * b) * b / a, F(b), (Math.exp(a * b) - 1) / a] };
  },
  (rng) => {
    const a = rng.pick([1, 2, 3]), half = rng.chance(0.5);
    const b = half ? Math.PI / 2 : Math.PI;
    const F = (x) => -x * Math.cos(a * x) / a + Math.sin(a * x) / (a * a);
    const val = F(b) - F(0);
    return { tex: L`\int_0^{${half ? '\\pi/2' : '\\pi'}} x\sin(${a === 1 ? '' : a}x)\,dx`, py: `x*sin(${a}*x)`, lo: '0', hi: half ? 'pi/2' : 'pi', value: val, technique: 'integration by parts',
      method: L`Integration by parts with $u = x$, $dv = \sin(${a}x)dx$.`,
      anti: L`\int x\sin(${a}x)dx = -\dfrac{x\cos(${a}x)}{${a}} + \dfrac{\sin(${a}x)}{${a * a}} + C`,
      wrong: [-val, (-b * Math.cos(a * b)) / a, b * b / 2] };
  },
  (rng) => {
    const c = rng.int(1, 4), n = rng.pick([2, 3]), b = rng.pick([1, 2]);
    const val = ((b * b + c) ** (n + 1) - c ** (n + 1)) / (2 * (n + 1));
    return { tex: L`\int_0^{${b}} x\,(x^2 + ${c})^{${n}}\,dx`, py: `x*(x**2 + ${c})**${n}`, lo: '0', hi: `${b}`, value: val, technique: 'substitution',
      method: L`Substitute $u = x^2 + ${c}$, so $du = 2x\,dx$.`,
      anti: L`\int x(x^2+${c})^{${n}}dx = \dfrac{(x^2 + ${c})^{${n + 1}}}{${2 * (n + 1)}} + C`,
      wrong: [val * 2, ((b * b + c) ** (n + 1) - c ** (n + 1)) / (n + 1) / 4, (b * b + c) ** (n + 1) / (2 * (n + 1))] };
  },
  (rng) => {
    let a, b; do { a = rng.int(1, 4); b = rng.int(1, 5); } while (a === b);
    const q = rng.pick([1, 2, 3]);
    const val = (1 / (b - a)) * Math.log(((q + a) * b) / ((q + b) * a));
    return { tex: L`\int_0^{${q}} \dfrac{dx}{(x + ${a})(x + ${b})}`, py: `1/((x + ${a})*(x + ${b}))`, lo: '0', hi: `${q}`, value: val, technique: 'partial fractions',
      method: L`Write $\dfrac{1}{(x+${a})(x+${b})} = \dfrac{A}{x+${a}} + \dfrac{B}{x+${b}}$ and find $A$, $B$ by cover-up.`,
      anti: L`\dfrac{1}{(x+${a})(x+${b})} = \dfrac{1}{${b - a}}\left(\dfrac{1}{x+${a}} - \dfrac{1}{x+${b}}\right) \Rightarrow \int = \dfrac{1}{${b - a}}\ln\left|\dfrac{x+${a}}{x+${b}}\right| + C`,
      wrong: [-val, Math.log(((q + a) * b) / ((q + b) * a)), val * (b - a) * (b - a)] };
  },
  (rng) => {
    const b = rng.pick([2, 3, 4]);
    const val = (b * b * Math.log(b)) / 2 - (b * b) / 4 + 1 / 4;
    return { tex: L`\int_1^{${b}} x\ln x\,dx`, py: 'x*log(x)', lo: '1', hi: `${b}`, value: val, technique: 'integration by parts',
      method: L`Integration by parts with $u = \ln x$, $dv = x\,dx$.`,
      anti: L`\int x\ln x\,dx = \dfrac{x^2\ln x}{2} - \dfrac{x^2}{4} + C`,
      wrong: [(b * b * Math.log(b)) / 2, (b * b * Math.log(b)) / 2 - (b * b) / 4, Math.log(b) * (b * b - 1) / 2] };
  },
];

const integration = {
  id: 'calc.int.techniques', course: 'calc', topic: 'integration', title: 'Definite integrals by parts, substitution and partial fractions',
  scenario(rng) {
    const ts = distinctTemplates(rng, INT_TEMPLATES, 3).map((t) => t(rng));
    const qs = {};
    ts.forEach((t, i) => {
      qs[`I${i + 1}`] = Q(`$${t.tex}$`, t.value, '', {
        prompt: `evaluate $${t.tex}$`, method: `${t.method} (Technique: ${t.technique}.)`, working: `$${t.anti}$`,
        steps: [t.method, `$${t.anti}$`, L`Evaluate between the limits: $${t.tex} = ${fmt(t.value, 5)}$`], distractors: t.wrong,
      });
    });
    return {
      params: { items: ts.map((t) => ({ py: t.py, lo: t.lo, hi: t.hi })) },
      intro: { mcq: '', short: '', long: 'Evaluate the following definite integrals. Give decimal answers to at least 3 significant figures.' },
      ask: { mcq: `Evaluate $${ts[0].tex}$.`, short: `Evaluate $${ts[1].tex}$ to at least 3 significant figures.` },
      concept: 'Match the integrand to a technique: a product of a polynomial with exp/trig/log → integration by parts (∫u dv = uv − ∫v du); a function times (a multiple of) its inner derivative → substitution; a rational function with factored denominator → partial fractions.',
      quantities: qs, mcq: 'I1', short: 'I2', long: ['I1', 'I2', 'I3'],
    };
  },
};

// ---------------------------------------------------------------- Applications
const applications = {
  id: 'calc.apps.optimise-rates-area', course: 'calc', topic: 'applications', title: 'Optimisation, related rates, areas and volumes',
  scenario(rng) {
    const v = rng.pick(['box', 'balloon', 'area']);
    if (v === 'box') {
      let Lc, W;
      do { Lc = rng.pick([20, 24, 30, 36, 40]); W = rng.pick([12, 15, 16, 20, 24]); } while (W >= Lc); // W is the shorter side
      const x = (Lc + W - Math.sqrt(Lc * Lc - Lc * W + W * W)) / 6;
      const V = x * (Lc - 2 * x) * (W - 2 * x), A = (Lc - 2 * x) * (W - 2 * x);
      const sV = L`V(x) = x(${Lc} - 2x)(${W} - 2x) = 4x^3 - ${2 * (Lc + W)}x^2 + ${Lc * W}x`;
      const sD = L`V'(x) = 12x^2 - ${4 * (Lc + W)}x + ${Lc * W} = 0 \Rightarrow x = \dfrac{${4 * (Lc + W)} \pm\sqrt{${(4 * (Lc + W)) ** 2} - ${48 * Lc * W}}}{24}`;
      return {
        params: { variant: v, L: Lc, W },
        intro: L`An open-top box is made from a $${Lc}\,\mathrm{cm}\times${W}\,\mathrm{cm}$ sheet of metal by cutting equal squares of side $x$ from each corner and folding up the sides.`,
        concept: 'Optimisation: write the quantity to optimise as a function of one variable, find where its derivative is zero, check the endpoints/second derivative, and confirm the physical domain (0 < x < W/2).',
        quantities: {
          x: Q('the value of x that maximises the volume', x, 'cm', {
            method: 'Write V(x), differentiate, and solve V′(x) = 0; keep the root inside 0 < x < W/2.', working: `$${sV}$; $${sD}$`,
            steps: [`$${sV}$`, `$${sD}$`, L`The smaller root $x = ${fmt(x, 4)}\,\mathrm{cm}$ lies in $(0, ${W / 2})$; $V''(x) = 24x - ${4 * (Lc + W)} < 0$ there, so it is a maximum.`],
            distractors: [W / 4, W / 6, (Lc + W + Math.sqrt(Lc * Lc - Lc * W + W * W)) / 6, Lc / 6],
          }),
          V: Q('the maximum volume', V, 'cm³', {
            method: 'Find the optimal x from V′(x) = 0, then substitute back into V(x).', working: `$${sD}$`,
            steps: [`$${sV}$`, `$${sD}$`, L`$x^* = ${fmt(x, 4)}$, $V(x^*) = ${fmt(x, 4)}(${fmt(Lc - 2 * x, 4)})(${fmt(W - 2 * x, 4)}) = ${fmt(V, 4)}\,\mathrm{cm^3}$`],
            distractors: [(W / 4) * (Lc - W / 2) * (W / 2), (Lc * W * W) / 27, V * 1.5],
          }),
          A: Q('the base area of the optimal box', A, 'cm²', {
            method: 'Base dimensions are (L − 2x) by (W − 2x) at the optimal x.', working: `$${sD}$`,
            steps: [L`$x^* = ${fmt(x, 4)}\,\mathrm{cm}$`, L`$A = (${Lc} - 2x^*)(${W} - 2x^*) = ${fmt(A, 4)}\,\mathrm{cm^2}$`], distractors: [Lc * W, (Lc - x) * (W - x)],
          }),
        },
        mcq: 'x', short: 'V', long: ['x', 'V', 'A'],
        written: {
          prompt: 'Justify that your critical point gives a maximum (not a minimum), and explain why the other root of V′(x) = 0 is rejected.',
          model: L`$V''(x) = 24x - ${4 * (Lc + W)}$, which is negative at $x^* \approx ${fmt(x, 3)}$, so it is a local maximum. The other root $\approx ${fmt((Lc + W + Math.sqrt(Lc * Lc - Lc * W + W * W)) / 6, 3)}$ exceeds $W/2 = ${W / 2}$, which would give a negative side length, so it is outside the physical domain. V = 0 at both endpoints, confirming the interior maximum.`,
          rubric: ['Second-derivative (or sign-change) test showing a maximum', 'Rejects the other root because x must be < W/2', 'Mentions V = 0 at the endpoints of the domain (or equivalent)'],
        },
      };
    }
    if (v === 'balloon') {
      const q = rng.pick([50, 100, 150, 200, 250]), r0 = rng.pick([5, 8, 10, 12, 15]), T = rng.pick([10, 20, 30, 60]);
      const drdt = q / (4 * Math.PI * r0 * r0), dSdt = (2 * q) / r0, rT = Math.cbrt((3 * q * T) / (4 * Math.PI));
      const s1 = L`V = \tfrac43\pi r^3 \Rightarrow \dfrac{dV}{dt} = 4\pi r^2\dfrac{dr}{dt}`;
      return {
        params: { variant: v, q, r0, T },
        intro: L`A spherical balloon is inflated so that its volume increases at a constant rate of $${q}\,\mathrm{cm^3/s}$, starting from zero volume at $t = 0$.`,
        concept: 'Related rates: write a relation between the quantities, differentiate it with respect to time (chain rule), then substitute the known values at the instant of interest.',
        quantities: {
          drdt: Q(L`the rate at which the radius increases when $r = ${r0}\,\mathrm{cm}$`, drdt, 'cm/s', {
            method: L`Differentiate $V = \tfrac43\pi r^3$ with respect to $t$.`, working: `$${s1}$`,
            steps: [`$${s1}$`, L`$\dfrac{dr}{dt} = \dfrac{${q}}{4\pi(${r0})^2} = ${fmt(drdt, 4)}\,\mathrm{cm/s}$`], distractors: [q / (Math.PI * r0 * r0), q / (4 * Math.PI * r0 ** 3), (3 * q) / (4 * Math.PI * r0 * r0)],
          }),
          dSdt: Q(L`the rate at which the surface area increases when $r = ${r0}\,\mathrm{cm}$`, dSdt, 'cm²/s', {
            method: L`$S = 4\pi r^2 \Rightarrow dS/dt = 8\pi r\,dr/dt$; find $dr/dt$ first.`, working: `$${s1}$`,
            steps: [`$${s1}$`, L`$\dfrac{dr}{dt} = ${fmt(drdt, 4)}$`, L`$\dfrac{dS}{dt} = 8\pi r\dfrac{dr}{dt} = 8\pi(${r0})(${fmt(drdt, 4)}) = \dfrac{2(${q})}{${r0}} = ${fmt(dSdt, 4)}\,\mathrm{cm^2/s}$`],
            distractors: [q / r0, 4 * Math.PI * r0 * drdt, 8 * Math.PI * r0],
          }),
          rT: Q(L`the radius at $t = ${T}\,\mathrm{s}$`, rT, 'cm', {
            method: L`$V(t) = ${q}t$; set $\tfrac43\pi r^3 = V$ and solve for $r$.`, working: L`$\tfrac43\pi r^3 = ${q * T}$`,
            steps: [L`$V(${T}) = ${q}\times${T} = ${q * T}\,\mathrm{cm^3}$`, L`$r = \left(\dfrac{3V}{4\pi}\right)^{1/3} = \left(\dfrac{3(${q * T})}{4\pi}\right)^{1/3} = ${fmt(rT, 4)}\,\mathrm{cm}$`],
            distractors: [Math.sqrt((q * T) / (4 * Math.PI)), Math.cbrt(q * T), Math.cbrt((q * T) / (4 * Math.PI))],
          }),
        },
        mcq: 'drdt', short: 'dSdt', long: ['drdt', 'dSdt', 'rT'],
      };
    }
    const k = rng.pick([1, 2, 3, 4]);
    const A = k ** 3 / 6, Vx = (2 * Math.PI * k ** 5) / 15, xbar = k / 2;
    const s1 = L`x^2 = ${coef(k, 'x')} \Rightarrow x = 0,\ x = ${k}`;
    return {
      params: { variant: v, k },
      intro: L`Let $R$ be the region enclosed by the curves $y = x^2$ and $y = ${coef(k, 'x')}$.`,
      concept: 'Area between curves: ∫(top − bottom)dx between intersection points. Volume of revolution about the x-axis (washer method): π∫(R_outer² − R_inner²)dx.',
      quantities: {
        A: Q('the area of R', A, '', {
          method: L`Find the intersections, then integrate $(\text{top} - \text{bottom}) = ${coef(k, 'x')} - x^2$.`, working: `$${s1}$`,
          steps: [`$${s1}$`, L`$A = \int_0^{${k}} (${coef(k, 'x')} - x^2)\,dx = \left[\tfrac{${k}x^2}{2} - \tfrac{x^3}{3}\right]_0^{${k}} = \tfrac{${k ** 3}}{6} = ${fmt(A, 4)}$`],
          distractors: [k ** 3 / 3, k ** 3 / 2, k ** 2 / 6],
        }),
        V: Q('the volume generated when R is rotated about the x-axis', Vx, '', {
          method: L`Washer method: outer radius $${coef(k, 'x')}$, inner radius $x^2$.`, working: `$${s1}$`,
          steps: [`$${s1}$`, L`$V = \pi\int_0^{${k}}\left((${coef(k, 'x')})^2 - (x^2)^2\right)dx = \pi\left[\tfrac{${k * k}x^3}{3} - \tfrac{x^5}{5}\right]_0^{${k}} = \tfrac{2\pi(${k ** 5})}{15} = ${fmt(Vx, 4)}$`],
          distractors: [Math.PI * A * A, Math.PI * k ** 5 / 15, (2 * Math.PI * k ** 5) / 5],
        }),
        xbar: Q(L`the $x$-coordinate of the centroid of R`, xbar, '', {
          method: L`$\bar x = \dfrac{1}{A}\int x\,(\text{top} - \text{bottom})\,dx$.`, working: `$${s1}$`,
          steps: [L`$A = ${frac(k ** 3, 6)}$`, L`$\int_0^{${k}} x(${coef(k, 'x')} - x^2)dx = \tfrac{${k ** 4}}{12}$`, L`$\bar x = \dfrac{${k ** 4}/12}{${k ** 3}/6} = ${frac(k, 2)}$`],
          distractors: [k / 3, (2 * k) / 3, k],
        }),
      },
      mcq: 'A', short: 'V', long: ['A', 'V', 'xbar'],
    };
  },
};

// ---------------------------------------------------------------- Sequences & series
const series = {
  id: 'calc.series.sums-convergence', course: 'calc', topic: 'series', title: 'Series sums, convergence and radius of convergence',
  scenario(rng) {
    // geometric
    const p = rng.int(1, 4), qd = rng.int(p + 1, 6), a = rng.int(1, 5), m = rng.pick([0, 1, 2]);
    const r = p / qd, S = (a * r ** m) / (1 - r);
    // telescoping 1/(n(n+k))
    const k = rng.pick([1, 2, 3]);
    let H = 0; for (let i = 1; i <= k; i++) H += 1 / i;
    const T = H / k;
    // radius of convergence of sum (x - c)^n / (n b^n)
    const b = rng.pick([2, 3, 4, 5]), c = rng.nz(-3, 3);
    // convergence choice
    const pc = rng.pick([2, 3, 1.5]), pd = rng.pick([0.5, 1]);
    const j = rng.int(2, 4);
    const options = [
      { tex: L`\sum_{n=1}^{\infty} \dfrac{1}{n^{${pc}}}`, py: `1/n**${pc === 1.5 ? 'Rational(3,2)' : pc}`, conv: true },
      { tex: pd === 1 ? L`\sum_{n=1}^{\infty} \dfrac{1}{n}` : L`\sum_{n=1}^{\infty} \dfrac{1}{\sqrt n}`, py: pd === 1 ? '1/n' : '1/sqrt(n)', conv: false },
      { tex: L`\sum_{n=1}^{\infty} \dfrac{n}{n + ${j}}`, py: `n/(n + ${j})`, conv: false },
      { tex: L`\sum_{n=1}^{\infty} \left(\dfrac{${j + 1}}{${j}}\right)^n`, py: `(Rational(${j + 1},${j}))**n`, conv: false },
    ];
    const sumTex = L`\sum_{n=${m}}^{\infty} ${a === 1 ? '' : a}\left(\dfrac{${p}}{${qd}}\right)^{n}`;
    const telTex = L`\sum_{n=1}^{\infty} \dfrac{1}{n(n+${k})}`;
    const rocTex = L`\sum_{n=1}^{\infty} \dfrac{(${xpm(-c)})^n}{n\cdot ${b}^n}`;
    return {
      params: { a, p, q: qd, m, k, b, c, options: options.map((o) => o.py), correct: 0 },
      intro: { mcq: '', short: '', long: 'Answer the following.' },
      ask: { mcq: 'Which of the following series converges?', short: `Find the sum of the series $${sumTex}$.` },
      concept: 'Geometric series Σarⁿ converges iff |r| < 1, with sum (first term)/(1 − r). Telescoping series collapse after partial fractions. p-series Σ1/nᵖ converges iff p > 1; if the terms do not tend to 0 the series diverges. The ratio test gives the radius of convergence of a power series.',
      quantities: {
        conv: {
          kind: 'choice', label: 'the convergent series', options: options.map((o) => `$${o.tex}$`), correct: 0,
          method: 'Check each: divergence test (do terms → 0?), p-series test, geometric ratio.',
          working: L`$\sum 1/n^p$ converges only for $p > 1$; $n/(n+${j}) \to 1 \ne 0$; $|${j + 1}/${j}| > 1$.`,
          steps: [L`p-series with $p = ${pc} > 1$: converges.`, pd === 1 ? 'Harmonic series (p = 1): diverges.' : L`p-series with $p = 1/2 \le 1$: diverges.`,
            L`$n/(n+${j}) \to 1 \neq 0$: diverges by the divergence (n-th term) test.`, L`Geometric with ratio $${j + 1}/${j} > 1$: diverges.`],
        },
        S: Q(`the sum $${sumTex}$`, S, '', {
          prompt: `find the sum $${sumTex}$`,
          method: L`Geometric series with ratio $r = ${p}/${qd}$; sum $= \dfrac{\text{first term}}{1 - r}$.`,
          working: L`First term (at $n = ${m}$) $= ${a}(${p}/${qd})^{${m}}$; $1 - r = ${frac(qd - p, qd)}$.`,
          steps: [L`$|r| = ${p}/${qd} < 1$ so the series converges.`, L`$S = \dfrac{${a}(${p}/${qd})^{${m}}}{1 - ${p}/${qd}} = ${fmt(S, 5)}$`],
          distractors: [a / (1 - r), (a * r ** (m + 1)) / (1 - r), a * r ** m / (1 + r)],
        }),
        T: Q(`the sum $${telTex}$`, T, '', {
          prompt: `find the sum $${telTex}$`,
          method: L`Partial fractions: $\dfrac{1}{n(n+${k})} = \dfrac{1}{${k}}\left(\dfrac1n - \dfrac1{n+${k}}\right)$, then telescope.`,
          working: L`Partial sums collapse to $\dfrac1{${k}}\left(1 ${k >= 2 ? '+ \\tfrac12' : ''}${k >= 3 ? ' + \\tfrac13' : ''} - (\text{terms}\to 0)\right)$.`,
          steps: [L`$\dfrac{1}{n(n+${k})} = \dfrac{1}{${k}}\left(\dfrac1n - \dfrac1{n+${k}}\right)$`, L`All terms cancel except the first ${k} positive ones: $\sum = \dfrac{1}{${k}}\sum_{i=1}^{${k}}\dfrac1i = ${fmt(T, 5)}$`],
          distractors: [1, 1 / k, H],
        }),
        R: Q(`the radius of convergence of $${rocTex}$`, b, '', {
          prompt: `find the radius of convergence of $${rocTex}$`,
          method: L`Ratio test: $\lim\left|\dfrac{a_{n+1}}{a_n}\right| = \dfrac{|x ${sgn(-c)} ${Math.abs(c)}|}{${b}} < 1$.`,
          working: L`$\left|\dfrac{a_{n+1}}{a_n}\right| = \dfrac{n}{n+1}\cdot\dfrac{|x ${sgn(-c)} ${Math.abs(c)}|}{${b}} \to \dfrac{|x ${sgn(-c)} ${Math.abs(c)}|}{${b}}$`,
          steps: [L`$\left|\dfrac{a_{n+1}}{a_n}\right| \to \dfrac{|x ${sgn(-c)} ${Math.abs(c)}|}{${b}}$`, L`Convergence requires $|x ${sgn(-c)} ${Math.abs(c)}| < ${b}$, so $R = ${b}$ (centred at $x = ${c}$).`],
          distractors: [1 / b, Math.abs(c), b + Math.abs(c)],
        }),
      },
      mcq: 'conv', short: 'S', long: ['S', 'T', 'R'],
    };
  },
};

// ---------------------------------------------------------------- Taylor series
const ax = (a) => (a === 1 ? 'x' : `${a}x`); // 'x' rather than '1x'
const TAYLOR_FUNCS = [
  { name: 'exp', tex: (a) => L`e^{${ax(a)}}`, py: (a) => `exp(${a}*x)`, f: (a, x) => Math.exp(a * x), c: (a, k) => a ** k / fact(k), parity: null,
    series: (a) => L`e^{${ax(a)}} = \sum_{k\ge0}\dfrac{(${ax(a)})^k}{k!}` },
  { name: 'sin', tex: (a) => L`\sin(${ax(a)})`, py: (a) => `sin(${a}*x)`, f: (a, x) => Math.sin(a * x), c: (a, k) => (k % 2 ? ((-1) ** ((k - 1) / 2) * a ** k) / fact(k) : 0), parity: 1,
    series: (a) => L`\sin(${ax(a)}) = (${ax(a)}) - \dfrac{(${ax(a)})^3}{3!} + \dfrac{(${ax(a)})^5}{5!} - \cdots` },
  { name: 'cos', tex: (a) => L`\cos(${ax(a)})`, py: (a) => `cos(${a}*x)`, f: (a, x) => Math.cos(a * x), c: (a, k) => (k % 2 ? 0 : ((-1) ** (k / 2) * a ** k) / fact(k)), parity: 0,
    series: (a) => L`\cos(${ax(a)}) = 1 - \dfrac{(${ax(a)})^2}{2!} + \dfrac{(${ax(a)})^4}{4!} - \cdots` },
  { name: 'log', tex: (a) => L`\ln(1 + ${ax(a)})`, py: (a) => `log(1 + ${a}*x)`, f: (a, x) => Math.log(1 + a * x), c: (a, k) => (k === 0 ? 0 : ((-1) ** (k + 1) * a ** k) / k), parity: null, minK: 1,
    series: (a) => L`\ln(1 + u) = u - \dfrac{u^2}{2} + \dfrac{u^3}{3} - \cdots,\ u = ${ax(a)}` },
  { name: 'geom', tex: (a) => L`\dfrac{1}{1 - ${ax(a)}}`, py: (a) => `1/(1 - ${a}*x)`, f: (a, x) => 1 / (1 - a * x), c: (a, k) => a ** k, parity: null,
    series: (a) => L`\dfrac{1}{1-u} = 1 + u + u^2 + \cdots,\ u = ${ax(a)}` },
];

const taylor = {
  id: 'calc.taylor.maclaurin', course: 'calc', topic: 'taylor', title: 'Maclaurin coefficients and polynomial approximations',
  scenario(rng) {
    const F = rng.pick(TAYLOR_FUNCS);
    const a = F.name === 'log' || F.name === 'geom' ? rng.pick([1, 2]) : rng.pick([1, 2, 3]);
    let k = rng.int(F.minK || 2, 5);
    if (F.parity !== null && k % 2 !== F.parity) k += 1;
    const ck = F.c(a, k);
    const n = rng.pick([2, 3]);
    const x0 = F.name === 'log' || F.name === 'geom' ? rng.pick([0.1, 0.2]) / a : rng.pick([0.1, 0.2, 0.3]);
    const x0r = Number(x0.toPrecision(3));
    let Pn = 0; for (let i = 0; i <= n; i++) Pn += F.c(a, i) * x0r ** i;
    const exact = F.f(a, x0r), err = Math.abs(exact - Pn);
    const ftex = F.tex(a);
    const terms = []; for (let i = 0; i <= n; i++) { const c = F.c(a, i); if (c !== 0) terms.push(`${i === 0 ? fmt(c, 5) : `(${fmt(c, 5)})x^{${i}}`}`); }
    const pTex = terms.join(' + ') || '0';
    return {
      params: { fn: F.py(a), k, n, x0: x0r },
      intro: L`Let $f(x) = ${ftex}$.`,
      concept: 'The Maclaurin series is f(x) = Σ f⁽ᵏ⁾(0)xᵏ/k!. It is usually fastest to substitute into a known series (eˣ, sin x, cos x, ln(1+x), 1/(1−x)) rather than differentiate repeatedly.',
      quantities: {
        ck: Q(L`the coefficient of $${k === 1 ? 'x' : `x^{${k}}`}$ in the Maclaurin series of $f$`, ck, '', {
          method: 'Substitute into the known series for the basic function.', working: `$${F.series(a)}$`,
          steps: [`$${F.series(a)}$`, L`Coefficient of $x^{${k}}$: $${fmt(ck, 6)}$`], distractors: [Math.abs(ck) * (ck < 0 ? 1 : -1), a ** k, ck * fact(k), 1 / fact(k)],
          absTol: 1e-9,
        }),
        Pn: Q(L`the value of the degree-${n} Maclaurin polynomial $P_{${n}}(x)$ at $x = ${x0r}$`, Pn, '', {
          prompt: L`use the degree-${n} Maclaurin polynomial $P_{${n}}$ to approximate $f(${x0r})$`,
          method: `Write down the series up to the x^${n} term, then substitute x = ${x0r}.`, working: L`$P_{${n}}(x) = ${pTex}$`,
          steps: [`$${F.series(a)}$`, L`$P_{${n}}(x) = ${pTex}$`, L`$P_{${n}}(${x0r}) = ${fmt(Pn, 6)}$`], distractors: [exact * 1.1, F.c(a, 0) + F.c(a, 1) * x0r, Pn + F.c(a, n + 1) * x0r ** (n + 1) * 10],

        }),
        err: Q(L`the actual error $|f(${x0r}) - P_{${n}}(${x0r})|$`, err, '', {
          method: L`Compute $f(${x0r})$ directly (calculator) and subtract your polynomial value.`, working: L`$f(${x0r}) = ${fmt(exact, 7)}$, $P_{${n}}(${x0r}) = ${fmt(Pn, 7)}$`,
          steps: [L`$f(${x0r}) = ${fmt(exact, 7)}$`, L`$P_{${n}}(${x0r}) = ${fmt(Pn, 7)}$`, L`$|f - P_{${n}}| = ${fmt(err, 4)}$ — comparable to the first omitted term.`], distractors: [], tol: 0.05,
        }),
      },
      mcq: 'ck', short: 'Pn', long: ['ck', 'Pn', 'err'],
      written: {
        prompt: 'Explain why the error you found is roughly the size of the first omitted term of the series.',
        model: L`For a convergent series, the remainder after $P_{${n}}$ is the sum of the omitted terms; for small $|x|$ these decrease rapidly, so the first non-zero omitted term dominates (for alternating series it is also an upper bound on the error, by the alternating series estimate; Taylor's remainder $R_n = f^{(n+1)}(\xi)x^{n+1}/(n+1)!$ gives the same order).`,
        rubric: ['Error equals the sum of omitted terms (remainder)', 'Small |x| makes higher powers much smaller, so the first omitted term dominates', 'Cites the alternating-series bound or Lagrange remainder'],
      },
    };
  },
};

// ---------------------------------------------------------------- ODEs
const odes = {
  id: 'calc.odes.first-second-order', course: 'calc', topic: 'odes', title: 'First-order linear and second-order constant-coefficient ODEs',
  scenario(rng) {
    if (rng.chance(0.45)) {
      const a = rng.pick([0.5, 1, 2, 3]), b = rng.int(1, 10) * rng.pick([1, -1]), y0 = rng.int(-5, 8);
      const yinf = b / a;
      if (y0 === yinf) return odes.scenario(rng);
      const t1 = rng.pick([0.5, 1, 2]);
      const yT = yinf + (y0 - yinf) * Math.exp(-a * t1), th = Math.log(2) / a;
      const sol = L`y(t) = ${fmt(yinf, 4)} ${sgn(y0 - yinf)} ${fmt(Math.abs(y0 - yinf), 4)}e^{-${a}t}`;
      return {
        params: { variant: 'first', a, b, y0, t1 },
        intro: L`Consider $\dfrac{dy}{dt} + ${a === 1 ? '' : a}y = ${b}$ with $y(0) = ${y0}$.`,
        concept: 'A first-order linear ODE y′ + ay = b (constant a, b) can be solved with an integrating factor e^{at} or by separation; the solution is y = b/a + (y₀ − b/a)e^{−at}.',
        quantities: {
          yinf: Q(L`the limiting value $\lim_{t\to\infty} y(t)$`, yinf, '', {
            method: L`Set $dy/dt = 0$ for the equilibrium (valid because $a > 0$, so the transient decays).`, working: L`$${a}y = ${b}$`,
            steps: [L`Steady state: $0 + ${a}y = ${b} \Rightarrow y_\infty = ${fmt(yinf, 4)}$`], distractors: [b, a / b, y0], absTol: 1e-6,
          }),
          yT: Q(L`$y(${t1})$`, yT, '', {
            method: L`Integrating factor $e^{${a}t}$: $(ye^{${a}t})' = ${b}e^{${a}t}$.`, working: `$${sol}$`,
            steps: [L`$\left(ye^{${a}t}\right)' = ${b}e^{${a}t} \Rightarrow ye^{${a}t} = \dfrac{${b}}{${a}}e^{${a}t} + C$`, L`$y(0) = ${y0} \Rightarrow C = ${fmt(y0 - yinf, 4)}$`, `$${sol}$`, L`$y(${t1}) = ${fmt(yT, 5)}$`],
            distractors: [y0 * Math.exp(-a * t1), yinf * (1 - Math.exp(-a * t1)), yinf + (y0 - yinf) * Math.exp(a * t1 * -0.5)], absTol: 1e-6,
          }),
          th: Q(L`the time at which $y$ has moved halfway from $y(0)$ to its limiting value`, th, '', {
            method: L`Halfway means $e^{-${a}t} = \tfrac12$.`, working: L`$e^{-${a}t} = 1/2 \Rightarrow t = \ln 2/${a}$`,
            steps: [`$${sol}$`, L`$y - y_\infty = (y_0 - y_\infty)e^{-${a}t}$; halfway: $e^{-${a}t} = \tfrac12 \Rightarrow t = \dfrac{\ln 2}{${a}} = ${fmt(th, 4)}$`], distractors: [1 / a, 0.5 / a, Math.log(2) * a],
          }),
        },
        mcq: 'yT', short: 'th', long: ['yinf', 'yT', 'th'],
      };
    }
    // second order y'' + p y' + q y = 0, y(0)=y0, y'(0)=v0
    const kind = rng.pick(['over', 'critical', 'under']);
    let p, q, r1, r2, al, be;
    if (kind === 'over') { r1 = -rng.int(1, 3); do { r2 = -rng.int(2, 5); } while (r2 === r1); p = -(r1 + r2); q = r1 * r2; }
    else if (kind === 'critical') { r1 = r2 = -rng.int(1, 4); p = -2 * r1; q = r1 * r1; }
    else { al = -rng.int(1, 3); be = rng.int(1, 4); p = -2 * al; q = al * al + be * be; }
    const y0 = rng.int(1, 4), v0 = rng.int(-4, 4), t1 = rng.pick([0.5, 1]);
    let y, yp, solTex, cTex;
    if (kind === 'over') {
      const B = (v0 - r1 * y0) / (r2 - r1), A = y0 - B;
      y = (t) => A * Math.exp(r1 * t) + B * Math.exp(r2 * t);
      yp = (t) => A * r1 * Math.exp(r1 * t) + B * r2 * Math.exp(r2 * t);
      solTex = L`y = ${fmt(A, 4)}e^{${r1}t} ${sgn(B)} ${fmt(Math.abs(B), 4)}e^{${r2}t}`;
      cTex = L`r^2 + ${p}r + ${q} = (r ${sgn(-r1)} ${Math.abs(r1)})(r ${sgn(-r2)} ${Math.abs(r2)}) = 0 \Rightarrow r = ${r1},\ ${r2}`;
    } else if (kind === 'critical') {
      const A = y0, B = v0 - r1 * y0;
      y = (t) => (A + B * t) * Math.exp(r1 * t);
      yp = (t) => (B + r1 * (A + B * t)) * Math.exp(r1 * t);
      solTex = L`y = (${A} ${sgn(B)} ${Math.abs(B)}t)e^{${r1}t}`;
      cTex = L`r^2 + ${p}r + ${q} = (r ${sgn(-r1)} ${Math.abs(r1)})^2 = 0 \Rightarrow r = ${r1}\ \text{(repeated)}`;
    } else {
      const A = y0, B = (v0 - al * y0) / be;
      y = (t) => Math.exp(al * t) * (A * Math.cos(be * t) + B * Math.sin(be * t));
      yp = (t) => Math.exp(al * t) * ((al * A + be * B) * Math.cos(be * t) + (al * B - be * A) * Math.sin(be * t));
      solTex = L`y = e^{${al}t}\left(${A}\cos ${be}t ${sgn(B)} ${fmt(Math.abs(B), 4)}\sin ${be}t\right)`;
      cTex = L`r^2 + ${p}r + ${q} = 0 \Rightarrow r = \dfrac{-${p} \pm\sqrt{${p * p} - ${4 * q}}}{2} = ${al} \pm ${be}j`;
    }
    const yT = y(t1), ypT = yp(t1);
    const opts = ['Overdamped (two distinct real roots)', 'Critically damped (repeated real root)', 'Underdamped (complex conjugate roots)', 'Undamped (purely imaginary roots)'];
    const correct = { over: 0, critical: 1, under: 2 }[kind];
    const ptxt = p === 0 ? '' : `+ ${p}y'`;
    return {
      params: { variant: 'second', p, q, y0, v0, t1, kind },
      intro: L`Consider $y'' ${ptxt} + ${q === 1 ? '' : q}y = 0$ with $y(0) = ${y0}$, $y'(0) = ${v0}$.`,
      concept: "For ay'' + by' + cy = 0, try y = e^{rt}: the characteristic equation ar² + br + c = 0 gives real distinct roots (overdamped), a repeated root (critically damped) or complex roots α ± jβ (underdamped: e^{αt}(A cos βt + B sin βt)).",
      quantities: {
        kind: { kind: 'choice', label: 'the type of response', question: 'How is the response classified?', options: opts, correct,
          method: 'Form the characteristic equation and look at its discriminant b² − 4ac.', working: `$${cTex}$`,
          steps: [`$${cTex}$`, L`Discriminant $= ${p * p - 4 * q}$ → ${opts[correct].toLowerCase()}.`] },
        yT: Q(L`$y(${t1})$`, yT, '', {
          method: 'Solve the characteristic equation, write the general solution, then use both initial conditions to find the constants.', working: `$${cTex}$; then $${solTex}$`,
          steps: [`$${cTex}$`, 'Apply y(0) and y′(0) to find the two constants:', `$${solTex}$`, L`$y(${t1}) = ${fmt(yT, 5)}$`],
          distractors: [y0 * Math.exp(-p * t1 / 2), -yT, yT + v0 * t1 * 0.5 + 0.3], absTol: 1e-4,
        }),
        ypT: Q(L`$y'(${t1})$`, ypT, '', {
          method: 'Differentiate your particular solution and evaluate.', working: `$${solTex}$`,
          steps: [`$${solTex}$`, L`$y'(${t1}) = ${fmt(ypT, 5)}$`], distractors: [-ypT, yT], absTol: 1e-4,
        }),
      },
      mcq: 'kind', short: 'yT', long: ['yT', 'ypT'],
      written: {
        prompt: 'Classify the response (over/critically/under-damped) and justify using the characteristic equation. Describe how y(t) behaves for large t.',
        model: L`$${cTex}$. ${opts[correct]}. All roots have negative real part, so $y(t) \to 0$ as $t\to\infty$${kind === 'under' ? ', oscillating with angular frequency ' + be + ' rad/s inside a decaying envelope e^{' + al + 't}' : ' without oscillating'}.`,
        rubric: ['Forms the correct characteristic equation', 'Uses the discriminant / roots to classify correctly', `Describes decay to zero${kind === 'under' ? ' with oscillation' : ' without oscillation'}`],
      },
    };
  },
};

// ---------------------------------------------------------------- Partial derivatives
const partial = {
  id: 'calc.partial.gradient', course: 'calc', topic: 'partial', title: 'Partial derivatives, gradient and critical points',
  scenario(rng) {
    const a = rng.nz(-3, 4), b = rng.nz(-3, 3), c = rng.pick([1, 2]);
    const x0 = rng.nz(-2, 2), y0 = rng.nz(-2, 2);
    // f = a x^2 y + b y^3 + c e^{xy}
    const E = Math.exp(x0 * y0);
    const fx = 2 * a * x0 * y0 + c * y0 * E, fy = a * x0 * x0 + 3 * b * y0 * y0 + c * x0 * E;
    const fxy = 2 * a * x0 + c * E * (1 + x0 * y0);
    const ux = rng.pick([3, 1, 5]), uy = { 3: 4, 1: 1, 5: 12 }[ux] * rng.pick([1, -1]);
    const un = Math.hypot(ux, uy), Du = (fx * ux + fy * uy) / un, grad = Math.hypot(fx, fy);
    const fTex = L`f(x,y) = ${coef(a, 'x^2y')} ${sgn(b)} ${coef(Math.abs(b), 'y^3')} + ${c === 1 ? '' : c}e^{xy}`;
    const sP = L`f_x = ${2 * a}xy + ${c === 1 ? '' : c}ye^{xy},\qquad f_y = ${coef(a, 'x^2')} ${sgn(b)} ${3 * Math.abs(b)}y^2 + ${c === 1 ? '' : c}xe^{xy}`;
    const atP = L`f_x(${x0},${y0}) = ${fmt(fx, 5)},\quad f_y(${x0},${y0}) = ${fmt(fy, 5)}`;
    // critical point classification of g = x^3 - 3 m^2 x + s y^2
    const mm = rng.int(1, 3), s = rng.pick([1, 2, -1, -2]), xc = rng.pick([mm, -mm]);
    const gxx = 6 * xc, gyy = 2 * s, D = gxx * gyy;
    const cls = D < 0 ? 2 : gxx > 0 ? 0 : 1;
    const opts = ['Local minimum', 'Local maximum', 'Saddle point', 'Test is inconclusive'];
    const gTex = L`g(x,y) = x^3 - ${3 * mm * mm}x ${sgn(s)} ${coef(Math.abs(s), 'y^2')}`;
    return {
      params: { a, b, c, x0, y0, ux, uy, m: mm, s, xc, cls },
      intro: { mcq: L`Let $${gTex}$, which has a critical point at $(${xc}, 0)$.`, short: L`Let $${fTex}$.`, long: L`Let $${fTex}$ and consider the point $P = (${x0}, ${y0})$.` },
      ask: { mcq: L`How is the critical point $(${xc}, 0)$ classified?`, short: L`Find $f_x(${x0}, ${y0})$.` },
      concept: 'A partial derivative differentiates with respect to one variable holding the others constant. ∇f = (f_x, f_y) points in the direction of steepest ascent; the directional derivative along a unit vector û is ∇f·û. Second-derivative test: D = f_xx f_yy − f_xy².',
      quantities: {
        cls: { kind: 'choice', label: 'the classification', options: opts, correct: cls,
          method: L`Compute $g_{xx}$, $g_{yy}$, $g_{xy}$ at the point and $D = g_{xx}g_{yy} - g_{xy}^2$.`, working: L`$g_{xx} = 6x$, $g_{yy} = ${2 * s}$, $g_{xy} = 0$.`,
          steps: [L`$g_x = 3x^2 - ${3 * mm * mm} = 0$ at $x = \pm ${mm}$; $g_y = ${2 * s}y = 0$ at $y = 0$.`, L`At $(${xc},0)$: $g_{xx} = ${gxx}$, $g_{yy} = ${gyy}$, $g_{xy} = 0$, so $D = ${D}$.`,
            D < 0 ? 'D < 0 ⇒ saddle point.' : gxx > 0 ? 'D > 0 and g_xx > 0 ⇒ local minimum.' : 'D > 0 and g_xx < 0 ⇒ local maximum.'] },
        fx: Q(L`$f_x(${x0}, ${y0})$`, fx, '', {
          method: 'Differentiate with respect to x treating y as a constant (chain rule on e^{xy}).', working: `$${sP}$`,
          steps: [`$${sP}$`, `$${atP}$`], distractors: [fy, 2 * a * x0 * y0 + c * E, 2 * a * x0 * y0], absTol: 1e-6,
        }),
        grad: Q(L`the magnitude of $\nabla f$ at $P$`, grad, '', {
          method: L`$|\nabla f| = \sqrt{f_x^2 + f_y^2}$.`, working: `$${sP}$`,
          steps: [`$${sP}$`, `$${atP}$`, L`$|\nabla f| = \sqrt{${fmt(fx, 5)}^2 + ${fmt(fy, 5)}^2} = ${fmt(grad, 5)}$`], distractors: [Math.abs(fx) + Math.abs(fy), fx * fx + fy * fy],
        }),
        Du: Q(L`the directional derivative of $f$ at $P$ in the direction of $\mathbf{v} = (${ux}, ${uy})$`, Du, '', {
          method: L`Normalise $\mathbf v$ (length ${un}), then $D_{\hat u}f = \nabla f\cdot\hat u$.`, working: L`$\hat u = (${ux}, ${uy})/${un}$`,
          steps: [`$${atP}$`, L`$D_{\hat u}f = \dfrac{${fmt(fx, 5)}(${ux}) + ${fmt(fy, 5)}(${uy})}{${un}} = ${fmt(Du, 5)}$`], distractors: [fx * ux + fy * uy, -Du, grad], absTol: 1e-6,
        }),
        fxy: Q(L`the mixed partial $f_{xy}$ at $P$`, fxy, '', {
          method: L`Differentiate $f_x$ with respect to $y$ (product rule on $ye^{xy}$).`, working: L`$f_{xy} = ${2 * a}x + ${c === 1 ? '' : c}e^{xy}(1 + xy)$`,
          steps: [L`$f_{xy} = \dfrac{\partial}{\partial y}\left(${2 * a}xy + ${c === 1 ? '' : c}ye^{xy}\right) = ${2 * a}x + ${c === 1 ? '' : c}e^{xy}(1 + xy)$`, L`At $P$: $f_{xy} = ${fmt(fxy, 5)}$`],
          distractors: [2 * a * x0 + c * E, 2 * a * x0 + c * x0 * y0 * E], absTol: 1e-6,
        }),
      },
      mcq: 'cls', short: 'fx', long: ['fx', 'grad', 'Du', 'fxy'],
    };
  },
};

// ---------------------------------------------------------------- Complex numbers
const complex = {
  id: 'calc.complex.arithmetic-polar', course: 'calc', topic: 'complex', title: 'Complex arithmetic, polar form and De Moivre',
  scenario(rng) {
    const a = rng.nz(-4, 4), b = rng.nz(-4, 4), c = rng.nz(-4, 4), d = rng.nz(-4, 4), n = rng.int(3, 6);
    const mod = Math.hypot(a, b), arg = deg(Math.atan2(b, a));
    const den = c * c + d * d, reQ = (a * c + b * d) / den, imQ = (b * c - a * d) / den;
    const imP = a * d + b * c;
    const reN = mod ** n * Math.cos(n * Math.atan2(b, a));
    const z1 = L`${a} ${sgn(b)} ${Math.abs(b) === 1 ? '' : Math.abs(b)}j`, z2 = L`${c} ${sgn(d)} ${Math.abs(d) === 1 ? '' : Math.abs(d)}j`;
    const quad = a > 0 ? (b > 0 ? 'first' : 'fourth') : b > 0 ? 'second' : 'third';
    const sPol = L`|z_1| = \sqrt{${a}^2 + ${b}^2} = \sqrt{${a * a + b * b}} = ${fmt(mod, 4)},\quad \arg z_1 = ${fmt(arg, 4)}^\circ\ (\text{${quad} quadrant})`;
    return {
      params: { a, b, c, d, n },
      intro: L`Let $z_1 = ${z1}$ and $z_2 = ${z2}$ (where $j^2 = -1$).`,
      concept: 'Multiply/divide in Cartesian form by expanding / multiplying top and bottom by the conjugate. In polar form z = r∠θ: moduli multiply, arguments add, and (r∠θ)ⁿ = rⁿ∠nθ (De Moivre). Find the argument with atan2, minding the quadrant.',
      quantities: {
        arg: Q(L`the principal argument of $z_1$ in degrees, in $(-180^\circ, 180^\circ]$`, arg, '°', {
          absTol: 0.5,
          method: L`$\tan\theta = b/a$, but place the angle in the correct quadrant (here the ${quad}).`, working: L`$\tan^{-1}(${b}/${a}) = ${fmt(deg(Math.atan(b / a)), 4)}^\circ$, then adjust for the quadrant.`,
          steps: [`$${sPol}$`], distractors: [deg(Math.atan(b / a)), deg(Math.atan(a / b)), -arg, arg + (arg > 0 ? -90 : 90)],
        }),
        mod: Q(L`$|z_1|$`, mod, '', { method: L`$|a + bj| = \sqrt{a^2 + b^2}$.`, working: L`$\sqrt{${a}^2 + ${b}^2}$`, steps: [`$${sPol}$`], distractors: [Math.abs(a) + Math.abs(b), a * a + b * b] }),
        reQ: Q(L`$\mathrm{Re}(z_1/z_2)$`, reQ, '', {
          absTol: 1e-6,
          method: L`Multiply numerator and denominator by $\overline{z_2} = ${c} ${sgn(-d)} ${Math.abs(d)}j$.`,
          working: L`$\dfrac{z_1}{z_2} = \dfrac{(${z1})(${c} ${sgn(-d)} ${Math.abs(d)}j)}{${c}^2 + ${d}^2}$`,
          steps: [L`$\dfrac{z_1}{z_2} = \dfrac{(${z1})(${c} ${sgn(-d)} ${Math.abs(d)}j)}{${den}} = \dfrac{${a * c + b * d} ${sgn(b * c - a * d)} ${Math.abs(b * c - a * d)}j}{${den}}$`, L`$\mathrm{Re}(z_1/z_2) = ${frac(a * c + b * d, den)} \approx ${fmt(reQ, 4)}$`],
          distractors: [a / c, (a * c - b * d) / den, imQ],
        }),
        imP: Q(L`$\mathrm{Im}(z_1 z_2)$`, imP, '', {
          absTol: 1e-9,
          method: L`Expand $(a + bj)(c + dj) = (ac - bd) + (ad + bc)j$.`, working: L`$(${z1})(${z2})$`,
          steps: [L`$z_1z_2 = (${a})(${c}) - (${b})(${d}) + \left[(${a})(${d}) + (${b})(${c})\right]j = ${a * c - b * d} ${sgn(imP)} ${Math.abs(imP)}j$`, L`$\mathrm{Im}(z_1z_2) = ${imP}$`],
          distractors: [b * d, a * c - b * d, a * d - b * c],
        }),
        reN: Q(L`$\mathrm{Re}(z_1^{${n}})$`, reN, '', {
          absTol: 1e-6,
          method: L`Use De Moivre: $z_1^{${n}} = |z_1|^{${n}}\left(\cos ${n}\theta + j\sin ${n}\theta\right)$.`, working: `$${sPol}$`,
          steps: [`$${sPol}$`, L`$\mathrm{Re}(z_1^{${n}}) = ${fmt(mod, 4)}^{${n}}\cos(${n}\times${fmt(arg, 4)}^\circ) = ${fmt(mod ** n, 5)}\cos(${fmt(n * arg, 5)}^\circ) = ${fmt(reN, 5)}$`],
          distractors: [a ** n, mod ** n, -reN],
        }),
      },
      mcq: 'arg', short: 'reQ', long: ['mod', 'arg', 'reN', 'imP'],
    };
  },
};

export const CALCULUS_GENERATORS = [limits, differentiation, integration, applications, series, taylor, odes, partial, complex];
