// PHYS1101 Physics generators. Verified by tests/py/verify_physics.py (ODE integration / sympy).
import { L, fmt, u, deg, rad } from './util.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });
const g = 9.81;
const G = L`Take $g = 9.81\,\mathrm{m/s^2}$ and ignore air resistance.`;

const projectile = {
  id: 'phys.kinematics.projectile', course: 'phys', topic: 'kinematics', title: 'Projectile launched from a height',
  scenario(rng) {
    const v = rng.pick([12, 15, 18, 20, 25, 30]), th = rng.pick([20, 30, 37, 45, 53, 60]), h = rng.pick([0, 5, 10, 15, 20]);
    const vx = v * Math.cos(rad(th)), vy = v * Math.sin(rad(th));
    const t = (vy + Math.sqrt(vy * vy + 2 * g * h)) / g, R = vx * t, H = h + (vy * vy) / (2 * g), vi = Math.sqrt(v * v + 2 * g * h);
    const s0 = L`v_x = ${v}\cos ${th}^\circ = ${u(vx, 'm/s', 4)},\quad v_y = ${v}\sin ${th}^\circ = ${u(vy, 'm/s', 4)}`;
    const sT = L`${h} + ${fmt(vy, 4)}t - 4.905t^2 = 0 \Rightarrow t = \dfrac{${fmt(vy, 4)} + \sqrt{${fmt(vy, 4)}^2 + 2(9.81)(${h})}}{9.81} = ${u(t, 's', 4)}`;
    return {
      params: { v, th, h },
      intro: L`A ball is launched at $${v}\,\mathrm{m/s}$ at $${th}^\circ$ above the horizontal from ${h ? `a point $${h}\\,\\mathrm{m}$ above level ground` : 'level ground'}. ${G}`,
      concept: 'Projectile motion: horizontal velocity is constant; vertical motion has constant acceleration −g. Treat the two directions independently, linked by time.',
      quantities: {
        t: Q('the time of flight until the ball hits the ground', t, 's', {
          method: L`Resolve the velocity, then solve $y(t) = h + v_y t - \tfrac12 g t^2 = 0$ for the positive root.`, working: `$${s0}$`,
          steps: [`$${s0}$`, `$${sT}$`], distractors: [(2 * vy) / g, Math.sqrt((2 * h) / g), vy / g, (2 * v) / g],
        }),
        R: Q('the horizontal distance travelled before landing', R, 'm', {
          method: L`Find the time of flight, then $R = v_x t$.`, working: `$${s0}$; $${sT}$`,
          steps: [`$${s0}$`, `$${sT}$`, L`$R = v_x t = ${fmt(vx, 4)}\times${fmt(t, 4)} = ${u(R, 'm', 4)}$`],
          distractors: [(v * v * Math.sin(rad(2 * th))) / g, v * t, vx * ((2 * vy) / g), vy * t],
        }),
        H: Q('the maximum height above the ground', H, 'm', {
          method: L`At the top $v_y = 0$: rise $= v_y^2/(2g)$ above the launch point.`, working: `$${s0}$`,
          steps: [`$${s0}$`, L`$H = h + \dfrac{v_y^2}{2g} = ${h} + \dfrac{${fmt(vy, 4)}^2}{19.62} = ${u(H, 'm', 4)}$`],
          distractors: [(vy * vy) / (2 * g), h + (v * v) / (2 * g), h + (vy * vy) / g],
        }),
        vi: Q('the speed just before impact', vi, 'm/s', {
          method: L`Energy conservation (or combine $v_x$ with $v_y$ at impact): $v^2 = v_0^2 + 2gh$.`, working: L`$v = \sqrt{${v}^2 + 2(9.81)(${h})}$`,
          steps: [L`$\tfrac12 m v^2 = \tfrac12 m v_0^2 + mgh \Rightarrow v = \sqrt{${v}^2 + 2(9.81)(${h})} = ${u(vi, 'm/s', 4)}$`],
          distractors: [v, Math.sqrt(2 * g * h) || v * 0.5, v + Math.sqrt(2 * g * h)],
        }),
      },
      mcq: 'H', short: 'R', long: ['t', 'R', 'H', 'vi'],
    };
  },
};

const tablePulley = {
  id: 'phys.dynamics.table-pulley', course: 'phys', topic: 'dynamics', title: 'Block on a rough table pulled by a hanging mass',
  scenario(rng) {
    let m1, m2, mu;
    do { m1 = rng.pick([2, 3, 4, 5, 6, 8]); m2 = rng.pick([1, 1.5, 2, 2.5, 3, 4]); mu = rng.pick([0.1, 0.15, 0.2, 0.25, 0.3]); } while (m2 < mu * m1 + 0.3);
    const a = ((m2 - mu * m1) * g) / (m1 + m2), T = m2 * (g - a), d = rng.pick([0.5, 1, 1.5, 2]), tt = Math.sqrt((2 * d) / a), vd = Math.sqrt(2 * a * d);
    const eqs = L`\text{Block: } T - \mu m_1 g = m_1 a,\qquad \text{Hanging mass: } m_2 g - T = m_2 a`;
    const sA = L`a = \dfrac{(m_2 - \mu m_1)g}{m_1 + m_2} = \dfrac{(${m2} - ${mu}\times${m1})(9.81)}{${m1 + m2}} = ${u(a, 'm/s^2', 4)}`;
    return {
      params: { m1, m2, mu, d },
      intro: L`A $${m1}\,\mathrm{kg}$ block on a horizontal table is connected by a light inextensible string over a light frictionless pulley to a hanging $${m2}\,\mathrm{kg}$ mass. The coefficient of kinetic friction between block and table is $${mu}$. The system is released from rest. Take $g = 9.81\,\mathrm{m/s^2}$.`,
      concept: "Draw a free-body diagram for each mass, apply Newton's second law along the direction of motion, and use the string constraint (same |a| and tension throughout).",
      quantities: {
        a: Q('the acceleration of the system', a, 'm/s²', { method: 'Write Newton\'s 2nd law for each mass and add the equations to eliminate T.', working: `$${eqs}$`, steps: [`$${eqs}$`, `$${sA}$`], distractors: [(m2 * g) / (m1 + m2), ((m2 - mu * m1) * g) / m2, ((m2 + mu * m1) * g) / (m1 + m2), g - mu * g] }),
        T: Q('the tension in the string', T, 'N', { method: L`Find $a$, then use the hanging mass: $T = m_2(g - a)$.`, working: `$${sA}$`, steps: [`$${eqs}$`, `$${sA}$`, L`$T = m_2(g - a) = ${m2}(9.81 - ${fmt(a, 4)}) = ${u(T, 'N', 4)}$`], distractors: [m2 * g, mu * m1 * g, m1 * a] }),
        tt: Q(L`the time for the hanging mass to fall $${d}\,\mathrm{m}$`, tt, 's', { method: L`Constant acceleration from rest: $d = \tfrac12 a t^2$.`, working: `$${sA}$`, steps: [`$${sA}$`, L`$t = \sqrt{2d/a} = \sqrt{2(${d})/${fmt(a, 4)}} = ${u(tt, 's', 4)}$`], distractors: [Math.sqrt((2 * d) / g), d / a, Math.sqrt(d / a)] }),
        vd: Q(L`the speed after the hanging mass has fallen $${d}\,\mathrm{m}$`, vd, 'm/s', { method: L`$v^2 = 2ad$ (or work–energy including friction).`, working: `$${sA}$`, steps: [`$${sA}$`, L`$v = \sqrt{2ad} = ${u(vd, 'm/s', 4)}$`], distractors: [Math.sqrt(2 * g * d), a * d, Math.sqrt(a * d)] }),
      },
      mcq: 'a', short: 'T', long: ['a', 'T', 'tt', 'vd'],
      written: { prompt: 'Explain why the tension is less than the weight of the hanging mass while the system accelerates.', model: L`The hanging mass accelerates downwards, so the net force on it ($m_2g - T = m_2a$) must be downward and non-zero: $T = m_2(g-a) < m_2 g$. Only if $a = 0$ would $T$ equal its weight.`, rubric: ['Applies Newton\'s 2nd law to the hanging mass', 'Net force must be downward since it accelerates downward', 'Concludes T = m₂(g − a) < m₂g'] },
    };
  },
};

const collision = {
  id: 'phys.energy-momentum.collision', course: 'phys', topic: 'energy-momentum', title: 'One-dimensional collisions',
  scenario(rng) {
    let m1, m2; do { m1 = rng.pick([1, 2, 3, 4, 5]); m2 = rng.pick([1, 2, 3, 4, 6]); } while (m1 === m2);
    const v1 = rng.pick([2, 3, 4, 5, 6, 8]);
    const vf = (m1 * v1) / (m1 + m2), lost = 0.5 * m1 * v1 * v1 - 0.5 * (m1 + m2) * vf * vf;
    const v1e = ((m1 - m2) / (m1 + m2)) * v1, v2e = ((2 * m1) / (m1 + m2)) * v1;
    const sP = L`m_1v_1 = (m_1 + m_2)v_f \Rightarrow v_f = \dfrac{${m1}\times${v1}}{${m1 + m2}} = ${u(vf, 'm/s', 4)}`;
    return {
      params: { m1, m2, v1 },
      intro: L`A $${m1}\,\mathrm{kg}$ cart moving at $${v1}\,\mathrm{m/s}$ along a frictionless straight track collides with a stationary $${m2}\,\mathrm{kg}$ cart.`,
      concept: 'Momentum is conserved in every collision (no external horizontal force). Kinetic energy is conserved only in an elastic collision; in a perfectly inelastic collision the bodies move off together.',
      quantities: {
        vf: Q('the common velocity if the carts stick together', vf, 'm/s', { method: 'Conservation of momentum with a single final velocity.', working: L`$m_1v_1 = (m_1+m_2)v_f$`, steps: [`$${sP}$`], distractors: [v1 / 2, (m2 * v1) / (m1 + m2), (m1 * v1) / m2] }),
        lost: Q('the kinetic energy lost if the carts stick together', lost, 'J', { method: 'Find the common velocity by momentum conservation, then compare kinetic energies before and after.', working: `$${sP}$`, steps: [`$${sP}$`, L`$\Delta KE = \tfrac12(${m1})(${v1})^2 - \tfrac12(${m1 + m2})(${fmt(vf, 4)})^2 = ${u(lost, 'J', 4)}$`], distractors: [0.5 * m1 * v1 * v1, 0.5 * (m1 + m2) * vf * vf, 0.5 * m2 * vf * vf] }),
        v1e: Q('the velocity of the first cart after the collision if it is perfectly elastic (positive in the original direction of motion)', v1e, 'm/s', { absTol: 1e-6, prompt: 'if instead the collision is perfectly elastic, find the velocity of the first cart afterwards (positive in its original direction)', method: 'Conserve both momentum and kinetic energy (or use the relative-velocity result for elastic collisions).', working: L`$v_1' = \dfrac{m_1 - m_2}{m_1 + m_2}v_1$`, steps: [L`Momentum: $m_1v_1 = m_1v_1' + m_2v_2'$; elastic: $v_2' - v_1' = v_1$`, L`$v_1' = \dfrac{${m1} - ${m2}}{${m1 + m2}}(${v1}) = ${u(v1e, 'm/s', 4)}$`], distractors: [-v1e, vf, v1] }),
        v2e: Q('the velocity of the second cart after an elastic collision', v2e, 'm/s', { prompt: 'for the elastic case, find the velocity of the second cart afterwards', method: 'Conserve momentum and kinetic energy.', working: L`$v_2' = \dfrac{2m_1}{m_1 + m_2}v_1$`, steps: [L`$v_2' = \dfrac{2(${m1})}{${m1 + m2}}(${v1}) = ${u(v2e, 'm/s', 4)}$`], distractors: [vf, v1, (m1 * v1) / m2] }),
      },
      mcq: 'v2e', short: 'lost', long: ['vf', 'lost', 'v1e', 'v2e'],
    };
  },
};

const SHAPES = [
  { name: 'solid sphere', k: 2 / 5, kt: '\\tfrac25' }, { name: 'solid cylinder', k: 1 / 2, kt: '\\tfrac12' },
  { name: 'thin hoop', k: 1, kt: '1' }, { name: 'thin spherical shell', k: 2 / 3, kt: '\\tfrac23' },
];
const rolling = {
  id: 'phys.rotation.rolling', course: 'phys', topic: 'rotation', title: 'Rolling without slipping down an incline',
  scenario(rng) {
    const S = rng.pick(SHAPES), h = rng.pick([0.5, 1, 1.5, 2, 3]), r = rng.pick([0.05, 0.1, 0.15, 0.2]), th = rng.pick([15, 20, 25, 30]);
    const v = Math.sqrt((2 * g * h) / (1 + S.k)), w = v / r, frac = S.k / (1 + S.k), a = (g * Math.sin(rad(th))) / (1 + S.k);
    const sE = L`mgh = \tfrac12 mv^2 + \tfrac12 I\omega^2 = \tfrac12 mv^2\left(1 + ${S.kt}\right) \Rightarrow v = \sqrt{\dfrac{2gh}{1 + ${S.kt}}}`;
    return {
      params: { k: S.k, h, r, th },
      intro: L`A ${S.name} ($I = ${S.kt}\,mr^2$) of radius $${fmt(r * 100, 6)}\,\mathrm{cm}$ is released from rest and rolls without slipping down a $${th}^\circ$ incline, descending a vertical height of $${h}\,\mathrm{m}$. Take $g = 9.81\,\mathrm{m/s^2}$.`,
      concept: 'Rolling without slipping: v = ωr, and total KE = ½mv² + ½Iω². Static friction does no work, so mechanical energy is conserved.',
      quantities: {
        v: Q('the speed of the centre of mass at the bottom', v, 'm/s', { method: 'Energy conservation including rotational KE, with ω = v/r.', working: `$${sE}$`, steps: [`$${sE}$`, L`$v = \sqrt{\dfrac{2(9.81)(${h})}{${fmt(1 + S.k, 4)}}} = ${u(v, 'm/s', 4)}$`], distractors: [Math.sqrt(2 * g * h), Math.sqrt(g * h), Math.sqrt((2 * g * h) / (1 + 1 / S.k))] }),
        w: Q('the angular speed at the bottom', w, 'rad/s', { method: L`Find $v$ by energy conservation, then $\omega = v/r$.`, working: `$${sE}$`, steps: [`$${sE}$`, L`$\omega = v/r = ${fmt(v, 4)}/${r} = ${u(w, 'rad/s', 4)}$`], distractors: [Math.sqrt(2 * g * h) / r, v * r, v / (2 * Math.PI * r)] }),
        frac: Q('the fraction of the total kinetic energy that is rotational', frac, '', { method: L`$KE_{rot}/KE_{tot} = \dfrac{\tfrac12 I\omega^2}{\tfrac12 mv^2 + \tfrac12 I\omega^2}$`, working: L`$= \dfrac{k}{1+k}$ with $k = ${S.kt}$`, steps: [L`$\dfrac{KE_{rot}}{KE} = \dfrac{${S.kt}}{1 + ${S.kt}} = ${fmt(frac, 4)}$`], distractors: [S.k, 1 / (1 + S.k), 0.5] }),
        a: Q('the acceleration of the centre of mass along the incline', a, 'm/s²', { method: L`Newton's 2nd law along the slope plus torque from friction: $a = \dfrac{g\sin\theta}{1 + I/(mr^2)}$.`, working: L`$a = \dfrac{9.81\sin ${th}^\circ}{1 + ${S.kt}}$`, steps: [L`$mg\sin\theta - f = ma$, $fr = I\alpha = I a/r$ $\Rightarrow a = \dfrac{g\sin\theta}{1 + ${S.kt}} = ${u(a, 'm/s^2', 4)}$`], distractors: [g * Math.sin(rad(th)), g * Math.sin(rad(th)) * S.k, (g * Math.cos(rad(th))) / (1 + S.k)] }),
      },
      mcq: 'v', short: 'a', long: ['v', 'w', 'frac', 'a'],
      written: { prompt: 'A solid sphere and a hoop are released together from the same height. Which reaches the bottom first? Explain.', model: 'The solid sphere. Both convert mgh into kinetic energy, but the hoop (k = 1) puts a larger share into rotation than the sphere (k = 2/5), so the sphere has a larger translational speed at every height (v = √(2gh/(1+k))) and a larger acceleration. The result is independent of mass and radius.', rubric: ['States the solid sphere arrives first', 'Explains via the rotational share of KE / moment of inertia factor k', 'Notes the result is independent of mass and radius'] },
    };
  },
};

const spring = {
  id: 'phys.oscillations.spring-mass', course: 'phys', topic: 'oscillations', title: 'Simple harmonic motion of a mass–spring system',
  scenario(rng) {
    const m = rng.pick([0.2, 0.25, 0.5, 0.8, 1, 2]), k = rng.pick([20, 40, 50, 80, 100, 200]), A = rng.pick([0.02, 0.05, 0.08, 0.1, 0.15]);
    const w = Math.sqrt(k / m), T = (2 * Math.PI) / w, vmax = A * w, E = 0.5 * k * A * A, vhalf = w * Math.sqrt(A * A - (A / 2) ** 2);
    const sW = L`\omega = \sqrt{k/m} = \sqrt{${k}/${m}} = ${u(w, 'rad/s', 4)}`;
    return {
      params: { m, k, A },
      intro: L`A $${m}\,\mathrm{kg}$ mass on a frictionless horizontal surface is attached to a spring of stiffness $${k}\,\mathrm{N/m}$. It is pulled $${fmt(A * 100, 6)}\,\mathrm{cm}$ from equilibrium and released from rest.`,
      concept: 'Simple harmonic motion: x(t) = A cos(ωt) with ω = √(k/m). Speed is greatest at equilibrium (Aω); total mechanical energy ½kA² is constant.',
      quantities: {
        T: Q('the period of oscillation', T, 's', { method: L`$T = 2\pi/\omega$ with $\omega = \sqrt{k/m}$.`, working: `$${sW}$`, steps: [`$${sW}$`, L`$T = 2\pi/\omega = ${u(T, 's', 4)}$`], distractors: [1 / w, 2 * Math.PI * Math.sqrt(k / m), w / (2 * Math.PI)] }),
        vmax: Q('the maximum speed of the mass', vmax, 'm/s', { method: L`$v_{max} = A\omega$ (or equate $\tfrac12kA^2 = \tfrac12mv_{max}^2$).`, working: `$${sW}$`, steps: [`$${sW}$`, L`$v_{max} = A\omega = ${A}\times${fmt(w, 4)} = ${u(vmax, 'm/s', 4)}$`], distractors: [A * w * w, A / w, Math.sqrt(k * A / m)] }),
        E: Q('the total mechanical energy', E, 'J', { method: L`$E = \tfrac12 kA^2$.`, working: L`$E = \tfrac12(${k})(${A})^2$`, steps: [L`$E = \tfrac12kA^2 = ${u(E, 'J', 4)}$`], distractors: [k * A * A, 0.5 * k * A, 0.5 * m * A * A] }),
        vhalf: Q('the speed when the displacement is half the amplitude', vhalf, 'm/s', { method: L`Energy: $\tfrac12kA^2 = \tfrac12kx^2 + \tfrac12mv^2 \Rightarrow v = \omega\sqrt{A^2 - x^2}$.`, working: `$${sW}$`, steps: [`$${sW}$`, L`$v = \omega\sqrt{A^2 - (A/2)^2} = ${fmt(w, 4)}\sqrt{${A}^2 - ${A / 2}^2} = ${u(vhalf, 'm/s', 4)}$`], distractors: [vmax / 2, vmax / Math.SQRT2, vmax * 0.75] }),
      },
      mcq: 'T', short: 'vhalf', long: ['T', 'vmax', 'E', 'vhalf'],
    };
  },
};

const string = {
  id: 'phys.waves.string', course: 'phys', topic: 'waves', title: 'Standing waves on a stretched string',
  scenario(rng) {
    const Tn = rng.pick([40, 60, 80, 100, 150, 200]), mu = rng.pick([2, 4, 5, 8, 10]) * 1e-3, Ls = rng.pick([0.5, 0.65, 0.8, 1, 1.2]), n = rng.int(2, 5);
    const v = Math.sqrt(Tn / mu), f1 = v / (2 * Ls), fn = n * f1, lam = (2 * Ls) / n, T4 = Tn * 4;
    const sV = L`v = \sqrt{T/\mu} = \sqrt{${Tn}/${fmt(mu)}} = ${u(v, 'm/s', 4)}`;
    return {
      params: { T: Tn, mu, L: Ls, n },
      intro: L`A string of length $${Ls}\,\mathrm{m}$ and linear density $${fmt(mu * 1e3, 6)}\,\mathrm{g/m}$ is fixed at both ends and held at a tension of $${Tn}\,\mathrm{N}$.`,
      concept: 'Wave speed on a string v = √(T/μ). With both ends fixed, standing waves fit a whole number of half-wavelengths: λₙ = 2L/n and fₙ = nv/(2L).',
      quantities: {
        v: Q('the wave speed on the string', v, 'm/s', { method: L`$v = \sqrt{T/\mu}$ with $\mu$ in kg/m.`, working: `$${sV}$`, steps: [`$${sV}$`], distractors: [Math.sqrt(Tn / (mu * 1e3)), Tn / mu / 1e3, Math.sqrt(Tn * mu)] }),
        f1: Q('the fundamental frequency', f1, 'Hz', { method: L`$f_1 = v/(2L)$.`, working: `$${sV}$`, steps: [`$${sV}$`, L`$f_1 = \dfrac{v}{2L} = \dfrac{${fmt(v, 4)}}{2(${Ls})} = ${u(f1, 'Hz', 4)}$`], distractors: [v / Ls, v / (4 * Ls), (2 * Ls) / v] }),
        fn: Q(`the frequency of harmonic n = ${n}`, fn, 'Hz', { method: L`$f_n = n f_1$.`, working: `$${sV}$`, steps: [`$${sV}$`, L`$f_${n} = ${n}\dfrac{v}{2L} = ${u(fn, 'Hz', 4)}$`], distractors: [f1, (n * v) / Ls, f1 * (n + 1)] }),
        lam: Q(`the wavelength of harmonic n = ${n}`, lam, 'm', { method: L`$\lambda_n = 2L/n$.`, working: L`$\lambda_${n} = 2(${Ls})/${n}$`, steps: [L`$\lambda_${n} = \dfrac{2L}{${n}} = ${u(lam, 'm', 4)}$`], distractors: [Ls / n, 2 * Ls, (4 * Ls) / n] }),
        f4: Q('the fundamental frequency if the tension is quadrupled', Math.sqrt(T4 / mu) / (2 * Ls), 'Hz', { method: L`$f \propto v \propto \sqrt{T}$.`, working: 'Quadrupling T doubles v and f.', steps: [L`$f_1' = f_1\sqrt{4} = 2f_1 = ${u(2 * f1, 'Hz', 4)}$`], distractors: [4 * f1, f1 * Math.SQRT2, f1] }),
      },
      mcq: 'f1', short: 'fn', long: ['v', 'f1', 'lam', 'f4'],
    };
  },
};

const c = 299792458;
const relativity = {
  id: 'phys.relativity.dilation', course: 'phys', topic: 'relativity', title: 'Time dilation, length contraction and relativistic energy',
  scenario(rng) {
    const beta = rng.pick([0.5, 0.6, 0.8, 0.9, 0.95, 0.99]), tau = rng.pick([2.2, 10, 26, 50]), L0 = rng.pick([50, 100, 200, 500]);
    const P = rng.pick([{ n: 'electron', mc2: 0.511 }, { n: 'proton', mc2: 938.3 }]);
    const gam = 1 / Math.sqrt(1 - beta * beta), t = gam * tau, Lc = L0 / gam, KE = (gam - 1) * P.mc2, dist = beta * c * t * 1e-6;
    const sG = L`\gamma = \dfrac{1}{\sqrt{1 - ${beta}^2}} = ${fmt(gam, 5)}`;
    return {
      params: { beta, tau, L0, mc2: P.mc2 },
      intro: L`A particle travels at $v = ${beta}c$ relative to the laboratory. Its proper lifetime is $${tau}\,\mu\mathrm{s}$. Take $c = 2.998\times10^8\,\mathrm{m/s}$.`,
      concept: 'Moving clocks run slow (Δt = γΔτ) and moving lengths contract along the motion (L = L₀/γ), with γ = 1/√(1 − v²/c²). Relativistic kinetic energy is (γ − 1)mc².',
      quantities: {
        gam: Q('the Lorentz factor γ', gam, '', { method: L`$\gamma = 1/\sqrt{1 - \beta^2}$.`, working: `$${sG}$`, steps: [`$${sG}$`], distractors: [Math.sqrt(1 - beta * beta), 1 / (1 - beta * beta), 1 + beta] }),
        t: Q('its lifetime measured in the laboratory', t, 'μs', { method: L`Time dilation: $\Delta t = \gamma\,\Delta\tau$.`, working: `$${sG}$`, steps: [`$${sG}$`, L`$\Delta t = \gamma\tau = ${fmt(gam, 5)}\times${tau} = ${u(t, '\\mu s', 4)}$`], distractors: [tau / gam, tau, tau * (1 - beta * beta)] }),
        dist: Q('the distance it travels in the laboratory during its lifetime', dist, 'm', { method: L`Distance $= v\,\Delta t$ using the dilated lifetime.`, working: `$${sG}$`, steps: [`$${sG}$`, L`$d = v\gamma\tau = ${beta}(2.998\times10^8)(${fmt(t, 5)}\times10^{-6}) = ${u(dist, 'm', 4)}$`], distractors: [beta * c * tau * 1e-6, dist / (gam * gam), c * t * 1e-6] }),
        Lc: Q(L`the length, measured in the laboratory, of a rod with proper length $${L0}\,\mathrm{m}$ moving with the particle along its direction of motion`, Lc, 'm', { prompt: L`find the laboratory length of a rod of proper length $${L0}\,\mathrm{m}$ that moves with the particle (aligned with its velocity)`, method: L`Length contraction: $L = L_0/\gamma$.`, working: `$${sG}$`, steps: [`$${sG}$`, L`$L = L_0/\gamma = ${L0}/${fmt(gam, 5)} = ${u(Lc, 'm', 4)}$`], distractors: [L0 * gam, L0, L0 * (1 - beta)] }),
        KE: Q(L`the kinetic energy if the particle is a${P.n === 'electron' ? 'n' : ''} ${P.n} ($mc^2 = ${P.mc2}\,\mathrm{MeV}$)`, KE, 'MeV', { method: L`$KE = (\gamma - 1)mc^2$.`, working: `$${sG}$`, steps: [`$${sG}$`, L`$KE = (\gamma - 1)mc^2 = (${fmt(gam, 5)} - 1)(${P.mc2}) = ${u(KE, 'MeV', 4)}$`], distractors: [0.5 * P.mc2 * beta * beta, gam * P.mc2, (gam - 1) * P.mc2 * beta] }),
      },
      mcq: 'gam', short: 't', long: ['gam', 't', 'dist', 'KE'],
    };
  },
};

export const PHYSICS_GENERATORS = [projectile, tablePulley, collision, rolling, spring, string, relativity];
