// Intro-level "preview" generators for upcoming courses (course ids match js/data/upcoming.js).
// Verified by tests/py/verify_preview.py.
import { L, fmt, u } from './util.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });
const g = 9.81;

// ================================================================ ENGN3224 Fluid Mechanics
const hydrostatics = {
  id: 'fluids.hydrostatics.gate', course: 'fluids', topic: 'hydrostatics', title: 'Hydrostatic pressure and force on a vertical gate',
  scenario(rng) {
    const F = rng.pick([{ n: 'water', rho: 1000 }, { n: 'oil (SG 0.85)', rho: 850 }, { n: 'seawater', rho: 1025 }]);
    const H = rng.pick([2, 3, 4, 5, 6]), b = rng.pick([1, 1.5, 2, 3]);
    const pg = (F.rho * g * H) / 1000, pa = pg + 101.3, Fr = (F.rho * g * (H / 2) * b * H) / 1000, ycp = (2 * H) / 3;
    return {
      params: { rho: F.rho, H, b },
      intro: L`A tank holds ${F.n} ($\rho = ${F.rho}\,\mathrm{kg/m^3}$) to a depth of $${H}\,\mathrm{m}$. One wall contains a vertical rectangular gate $${b}\,\mathrm{m}$ wide that spans the full depth (its top edge is at the free surface). Take $g = 9.81\,\mathrm{m/s^2}$ and $p_{atm} = 101.3\,\mathrm{kPa}$.`,
      concept: 'Pressure in a static fluid increases linearly with depth: p = p_atm + ρgh. The resultant force on a plane surface equals the pressure at its centroid times its area, acting at the centre of pressure (below the centroid).',
      quantities: {
        pg: Q('the gauge pressure at the bottom of the tank', pg, 'kPa', { method: L`$p_g = \rho g h$.`, working: L`$${F.rho}\times9.81\times${H}$ Pa`, steps: [L`$p_g = \rho g h = ${F.rho}(9.81)(${H}) = ${u(pg, 'kPa', 4)}$`], distractors: [pg + 101.3, (F.rho * H) / 1000, pg / 2] }),
        pa: Q('the absolute pressure at the bottom of the tank', pa, 'kPa', { method: L`$p_{abs} = p_{atm} + \rho g h$.`, working: L`$101.3 + ${fmt(pg, 4)}$`, steps: [L`$p_{abs} = 101.3 + ${fmt(pg, 4)} = ${u(pa, 'kPa', 4)}$`], distractors: [pg, 101.3 - pg, pa * 1.5] }),
        Fr: Q('the resultant hydrostatic force on the gate (gauge pressure)', Fr, 'kN', { method: L`$F = \rho g h_c A$ with centroid depth $h_c = H/2$.`, working: L`$h_c = ${H / 2}$ m, $A = ${b}\times${H}$`, steps: [L`$F = \rho g h_c A = ${F.rho}(9.81)(${H / 2})(${b}\times${H}) = ${u(Fr, 'kN', 4)}$`], distractors: [pg * b * H, Fr / 2, (F.rho * g * H * b) / 1000] }),
        ycp: Q('the depth of the centre of pressure below the free surface', ycp, 'm', { method: L`For a rectangle with its top at the surface, $y_{cp} = h_c + \dfrac{I_{xc}}{h_c A} = \tfrac23 H$.`, working: L`$I_{xc} = bH^3/12$`, steps: [L`$y_{cp} = \dfrac{H}{2} + \dfrac{bH^3/12}{(H/2)(bH)} = \tfrac{2}{3}H = ${u(ycp, 'm', 4)}$`], distractors: [H / 2, H / 3, H] }),
      },
      mcq: 'ycp', short: 'pg', long: ['pg', 'pa', 'Fr', 'ycp'],
    };
  },
};

const bernoulli = {
  id: 'fluids.bernoulli.contraction', course: 'fluids', topic: 'bernoulli', title: 'Continuity and Bernoulli in a pipe contraction',
  scenario(rng) {
    const D1 = rng.pick([100, 150, 200]), D2 = Math.round(D1 * rng.pick([0.5, 0.6, 0.75])), Qf = rng.pick([10, 15, 20, 30, 40]) / 1000;
    const A1 = (Math.PI * (D1 / 1000) ** 2) / 4, A2 = (Math.PI * (D2 / 1000) ** 2) / 4, V1 = Qf / A1, V2 = Qf / A2, dp = (0.5 * 1000 * (V2 ** 2 - V1 ** 2)) / 1000;
    const sV = L`V = \dfrac{Q}{A}:\ V_1 = \dfrac{${Qf}}{${fmt(A1, 4)}} = ${u(V1, 'm/s', 4)},\ V_2 = \dfrac{${Qf}}{${fmt(A2, 4)}} = ${u(V2, 'm/s', 4)}`;
    return {
      params: { D1, D2, Q: Qf },
      intro: L`Water ($\rho = 1000\,\mathrm{kg/m^3}$) flows at $${fmt(Qf * 1000, 6)}\,\mathrm{L/s}$ through a horizontal pipe that contracts from $${D1}\,\mathrm{mm}$ to $${fmt(D2)}\,\mathrm{mm}$ diameter. Assume steady, incompressible, frictionless flow.`,
      concept: 'Continuity: Q = A₁V₁ = A₂V₂ for incompressible flow. Bernoulli along a streamline (steady, inviscid, incompressible): p + ½ρV² + ρgz = constant, so pressure falls where velocity rises.',
      quantities: {
        V1: Q('the velocity in the larger pipe', V1, 'm/s', { method: L`$V = Q/A$ with $A = \pi D^2/4$.`, working: `$${sV}$`, steps: [`$${sV}$`], distractors: [Qf / (Math.PI * (D1 / 1000) ** 2), V2, V1 * 1000] }),
        V2: Q('the velocity in the smaller pipe', V2, 'm/s', { method: L`Continuity: $V_2 = V_1(D_1/D_2)^2$.`, working: `$${sV}$`, steps: [`$${sV}$`], distractors: [V1 * (D1 / D2), V1, V1 * (D1 / D2) ** 3] }),
        dp: Q('the pressure drop p₁ − p₂ between the two sections', dp, 'kPa', { method: L`Bernoulli (horizontal): $p_1 - p_2 = \tfrac12\rho(V_2^2 - V_1^2)$.`, working: `$${sV}$`, steps: [`$${sV}$`, L`$p_1 - p_2 = \tfrac12(1000)(${fmt(V2, 4)}^2 - ${fmt(V1, 4)}^2) = ${u(dp, 'kPa', 4)}$`], distractors: [(0.5 * 1000 * (V2 - V1) ** 2) / 1000, (1000 * (V2 ** 2 - V1 ** 2)) / 1000, (0.5 * 1000 * V2 ** 2) / 1000] }),
      },
      mcq: 'V2', short: 'dp', long: ['V1', 'V2', 'dp'],
      written: { prompt: 'Explain why the pressure is lower in the narrow section, and name one device that uses this effect.', model: 'Continuity forces the fluid to speed up in the smaller area; by Bernoulli, the increase in kinetic energy per unit volume (½ρV²) must come from a decrease in pressure. A Venturi meter uses this to measure flow rate (also carburettors, aspirators).', rubric: ['Velocity increases (continuity)', 'Energy trade-off: higher ½ρV² ⇒ lower p (Bernoulli)', 'Names a device (Venturi meter, carburettor, …)'] },
    };
  },
};

const reynolds = {
  id: 'fluids.pipe-flow.reynolds', course: 'fluids', topic: 'pipe-flow', title: 'Reynolds number and laminar pipe flow',
  scenario(rng) {
    const F = rng.pick([{ n: 'water at 20 °C', nu: 1.0e-6 }, { n: 'light oil', nu: 1.0e-4 }, { n: 'glycerine solution', nu: 5.0e-4 }]);
    const D = rng.pick([10, 20, 25, 50]) / 1000, V = rng.pick([0.05, 0.1, 0.5, 1, 2]), Ls = rng.pick([5, 10, 20]);
    const Re = (V * D) / F.nu, regime = Re < 2300 ? 0 : Re > 4000 ? 2 : 1, Vmax = (2300 * F.nu) / D, Qf = (V * Math.PI * D * D) / 4;
    const hf = Re < 2300 ? (64 / Re) * (Ls / D) * (V * V) / (2 * g) : null;
    const qs = {
      Re: Q('the Reynolds number', Re, '', { method: L`$Re = VD/\nu$.`, working: L`$${V}\times${D}/${fmt(F.nu)}$`, steps: [L`$Re = \dfrac{VD}{\nu} = \dfrac{${V}\times${D}}{${fmt(F.nu)}} = ${fmt(Re, 4)}$`], distractors: [(V * D) / (F.nu * 1000), Re * 2, (V * D * 1000) / F.nu] }),
      regime: { kind: 'choice', label: 'the flow regime', question: 'What is the flow regime (using 2300 and 4000 as the limits)?', options: ['Laminar', 'Transitional', 'Turbulent', 'Supersonic'], correct: regime,
        method: 'Compare Re with ~2300 (laminar below) and ~4000 (turbulent above).', working: L`$Re = ${fmt(Re, 4)}$`, steps: [L`$Re = ${fmt(Re, 4)}$ ⇒ ${['laminar', 'transitional', 'turbulent'][regime]}.`] },
      Vmax: Q('the largest mean velocity for which the flow would remain laminar (Re = 2300)', Vmax, 'm/s', { method: L`Set $Re = 2300$ and solve for $V$.`, working: L`$V = 2300\nu/D$`, steps: [L`$V = \dfrac{2300\times${fmt(F.nu)}}{${D}} = ${u(Vmax, 'm/s', 4)}$`], distractors: [(4000 * F.nu) / D, (2300 * F.nu) / (D * D), Vmax * 10] }),
      Q: Q('the volumetric flow rate', Qf * 1000, 'L/s', { method: L`$Q = VA$.`, working: L`$A = \pi D^2/4$`, steps: [L`$Q = ${V}\times\tfrac{\pi}{4}(${D})^2 = ${fmt(Qf, 4)}\,\mathrm{m^3/s} = ${u(Qf * 1000, 'L/s', 4)}$`], distractors: [V * Math.PI * D * D * 1000, Qf, (Qf * 1000) / 4] }),
    };
    if (hf !== null) qs.hf = Q(L`the head loss over $${Ls}\,\mathrm{m}$ of pipe`, hf, 'm', { method: L`Laminar: $f = 64/Re$; Darcy–Weisbach $h_f = f\dfrac{L}{D}\dfrac{V^2}{2g}$.`, working: L`$f = 64/${fmt(Re, 4)} = ${fmt(64 / Re, 4)}$`, steps: [L`$f = 64/Re = ${fmt(64 / Re, 4)}$`, L`$h_f = ${fmt(64 / Re, 4)}\times\dfrac{${Ls}}{${D}}\times\dfrac{${V}^2}{2(9.81)} = ${u(hf, 'm', 4)}$`], distractors: [hf * 4, (64 / Re) * (V * V) / (2 * g), hf / 2] });
    return {
      params: { nu: F.nu, D, V, L: Ls },
      intro: L`${F.n.charAt(0).toUpperCase() + F.n.slice(1)} (kinematic viscosity $\nu = ${fmt(F.nu)}\,\mathrm{m^2/s}$) flows with mean velocity $${V}\,\mathrm{m/s}$ in a pipe of diameter $${fmt(D * 1000, 6)}\,\mathrm{mm}$. Take $g = 9.81\,\mathrm{m/s^2}$.`,
      concept: 'The Reynolds number Re = VD/ν compares inertial to viscous effects. In pipes, flow is laminar for Re ≲ 2300 and turbulent for Re ≳ 4000. For laminar flow the Darcy friction factor is f = 64/Re.',
      quantities: qs,
      mcq: 'regime', short: 'Re', long: hf !== null ? ['Re', 'Q', 'hf'] : ['Re', 'Q', 'Vmax'],
    };
  },
};

// ================================================================ ENGN4548 Wind Energy
const windPower = {
  id: 'wind.resource.power-density', course: 'wind', topic: 'resource', title: 'Wind power density',
  scenario(rng) {
    const rho = rng.pick([1.225, 1.2, 1.15]), v = rng.pick([5, 6, 7, 8, 9, 10]), k = rng.pick([1.1, 1.2, 1.3, 1.5]), D = rng.pick([80, 100, 120]);
    const pd = 0.5 * rho * v ** 3, ratio = k ** 3, P = (pd * Math.PI * D * D) / 4 / 1e6;
    return {
      params: { rho, v, k, D },
      intro: L`At a site the air density is $${rho}\,\mathrm{kg/m^3}$ and the wind speed is a steady $${v}\,\mathrm{m/s}$.`,
      concept: 'Kinetic power per unit swept area P/A = ½ρv³. Because of the cube, small differences in wind speed make large differences in available power.',
      quantities: {
        pd: Q('the wind power density', pd, 'W/m²', { method: L`$P/A = \tfrac12\rho v^3$.`, working: L`$\tfrac12(${rho})(${v})^3$`, steps: [L`$P/A = \tfrac12(${rho})(${v})^3 = ${u(pd, 'W/m^2', 4)}$`], distractors: [0.5 * rho * v * v, rho * v ** 3, 0.5 * v ** 3] }),
        ratio: Q(`the factor by which the power density increases if the wind speed is ${k} times higher`, ratio, '', { method: L`$P \propto v^3$.`, working: L`$${k}^3$`, steps: [L`Factor $= ${k}^3 = ${fmt(ratio, 4)}$`], distractors: [k, k * k, 3 * k] }),
        P: Q(L`the wind power passing through a rotor of diameter $${D}\,\mathrm{m}$`, P, 'MW', { method: L`Multiply the power density by $A = \pi D^2/4$.`, working: L`$A = \pi(${D})^2/4$`, steps: [L`$P = ${fmt(pd, 4)}\times\tfrac{\pi}{4}(${D})^2 = ${u(P, 'MW', 4)}$`], distractors: [(pd * Math.PI * D * D) / 1e6, P * 0.593, (pd * D * D) / 1e6] }),
      },
      mcq: 'ratio', short: 'pd', long: ['pd', 'ratio', 'P'],
    };
  },
};

const windShear = {
  id: 'wind.shear.power-law', course: 'wind', topic: 'shear', title: 'Wind shear: the power law',
  scenario(rng) {
    const h1 = rng.pick([10, 20, 30]), v1 = rng.pick([5, 6, 6.5, 7]), h2 = rng.pick([80, 100, 120]), a = rng.pick([0.1, 0.14, 0.2, 0.25]), v2m = Number((v1 * (h2 / h1) ** rng.pick([0.12, 0.18, 0.22])).toFixed(2));
    const v2 = v1 * (h2 / h1) ** a, pr = (h2 / h1) ** (3 * a), aest = Math.log(v2m / v1) / Math.log(h2 / h1);
    return {
      params: { h1, v1, h2, a, v2m },
      intro: L`An anemometer at $${h1}\,\mathrm{m}$ measures a mean wind speed of $${v1}\,\mathrm{m/s}$. Use the power law $v_2/v_1 = (h_2/h_1)^{\alpha}$.`,
      concept: 'Wind speed increases with height because of surface friction. The power-law profile v ∝ h^α (α ≈ 0.1 over water to 0.3+ over rough terrain) extrapolates measurements to hub height; power scales with v³, so with (h₂/h₁)^{3α}.',
      quantities: {
        v2: Q(L`the wind speed at a hub height of $${h2}\,\mathrm{m}$ if $\alpha = ${a}$`, v2, 'm/s', { method: L`$v_2 = v_1(h_2/h_1)^\alpha$.`, working: L`$${v1}(${h2}/${h1})^{${a}}$`, steps: [L`$v_2 = ${v1}\left(\dfrac{${h2}}{${h1}}\right)^{${a}} = ${u(v2, 'm/s', 4)}$`], distractors: [v1 * (h2 / h1), v1 * a * (h2 / h1), v1 * (h2 / h1) ** (1 / a) > 50 ? v1 * 1.5 : v1 * (h2 / h1) ** (1 / a)] }),
        pr: Q(`the ratio of power density at ${h2} m to that at ${h1} m (α = ${a})`, pr, '', { method: L`$P \propto v^3 \Rightarrow (h_2/h_1)^{3\alpha}$.`, working: L`$(${h2}/${h1})^{${fmt(3 * a, 3)}}$`, steps: [L`$\dfrac{P_2}{P_1} = \left(\dfrac{${h2}}{${h1}}\right)^{3\times${a}} = ${fmt(pr, 4)}$`], distractors: [(h2 / h1) ** a, 3 * (h2 / h1) ** a, (h2 / h1) ** (2 * a)] }),
        aest: Q(L`the shear exponent $\alpha$ if a second anemometer at $${h2}\,\mathrm{m}$ reads $${v2m}\,\mathrm{m/s}$`, aest, '', { method: 'Take logs of the power law and solve for α.', working: L`$\alpha = \dfrac{\ln(v_2/v_1)}{\ln(h_2/h_1)}$`, steps: [L`$\alpha = \dfrac{\ln(${v2m}/${v1})}{\ln(${h2}/${h1})} = ${fmt(aest, 4)}$`], distractors: [(v2m / v1 - 1) / (h2 / h1 - 1), Math.log10(v2m / v1), v2m / v1 / (h2 / h1)] }),
      },
      mcq: 'pr', short: 'v2', long: ['v2', 'pr', 'aest'],
    };
  },
};

const tipSpeed = {
  id: 'wind.control.tip-speed-ratio', course: 'wind', topic: 'control', title: 'Tip-speed ratio and rotor speed',
  scenario(rng) {
    const R = rng.pick([40, 50, 60, 68]), v = rng.pick([6, 8, 10, 12]), lam = rng.pick([6, 7, 7.5, 8]), Cp = rng.pick([0.42, 0.45, 0.48]);
    const w = (lam * v) / R, N = (w * 60) / (2 * Math.PI), tip = w * R, P = (0.5 * 1.225 * Math.PI * R * R * v ** 3 * Cp) / 1e6;
    return {
      params: { R, v, lam, Cp },
      intro: L`A wind turbine with rotor radius $${R}\,\mathrm{m}$ operates in a $${v}\,\mathrm{m/s}$ wind at a tip-speed ratio $\lambda = ${lam}$ with power coefficient $C_p = ${Cp}$. Take $\rho = 1.225\,\mathrm{kg/m^3}$.`,
      concept: 'Tip-speed ratio λ = ωR/v (blade-tip speed ÷ wind speed). Variable-speed turbines hold λ near its optimum below rated wind speed to maximise C_p, so rotor speed rises in proportion to wind speed.',
      quantities: {
        w: Q('the rotor angular speed', w, 'rad/s', { method: L`$\omega = \lambda v/R$.`, working: L`$${lam}\times${v}/${R}$`, steps: [L`$\omega = \dfrac{${lam}\times${v}}{${R}} = ${u(w, 'rad/s', 4)}$`], distractors: [lam * v * R, (lam * R) / v, w * 2 * Math.PI] }),
        N: Q('the rotor speed in revolutions per minute', N, 'rpm', { method: L`$N = 60\omega/(2\pi)$.`, working: L`$\omega = ${fmt(w, 4)}$ rad/s`, steps: [L`$\omega = ${fmt(w, 4)}$ rad/s`, L`$N = \dfrac{60\times${fmt(w, 4)}}{2\pi} = ${u(N, 'rpm', 4)}$`], distractors: [w * 60, w, (w * 60) / Math.PI] }),
        tip: Q('the blade-tip speed', tip, 'm/s', { method: L`$v_{tip} = \omega R = \lambda v$.`, working: L`$${lam}\times${v}$`, steps: [L`$v_{tip} = \lambda v = ${u(tip, 'm/s', 4)}$`], distractors: [v, R * lam, tip / 2] }),
        P: Q('the mechanical power extracted', P, 'MW', { method: L`$P = C_p\cdot\tfrac12\rho\pi R^2 v^3$.`, working: L`$A = \pi(${R})^2$`, steps: [L`$P = ${Cp}\times\tfrac12(1.225)\pi(${R})^2(${v})^3 = ${u(P, 'MW', 4)}$`], distractors: [P / Cp, P * 4, (P * lam) / 7] }),
      },
      mcq: 'N', short: 'w', long: ['w', 'N', 'tip', 'P'],
    };
  },
};

// ================================================================ ENGN4625 Power Systems & Power Electronics
const threePhase = {
  id: 'powersys.three-phase.balanced-load', course: 'powersys', topic: 'three-phase', title: 'Balanced three-phase load',
  scenario(rng) {
    const VL = rng.pick([400, 415, 11000]), P = VL > 1000 ? rng.pick([500, 1000, 2000]) * 1000 : rng.pick([10, 20, 30, 50]) * 1000, pf = rng.pick([0.8, 0.85, 0.9, 0.95]);
    const IL = P / (Math.sqrt(3) * VL * pf), Vph = VL / Math.sqrt(3), Qv = P * Math.tan(Math.acos(pf)), Zph = Vph / IL;
    const sI = L`I_L = \dfrac{P}{\sqrt3 V_L\,\mathrm{pf}} = \dfrac{${fmt(P)}}{\sqrt3(${VL})(${pf})} = ${u(IL, 'A', 4)}`;
    return {
      params: { VL, P, pf },
      intro: L`A balanced star (Y)-connected load absorbs $${fmt(P / 1000)}\,\mathrm{kW}$ at a lagging power factor of $${pf}$ from a three-phase supply with line voltage $${VL}\,\mathrm{V}$.`,
      concept: 'Balanced three-phase: P = √3 V_L I_L cos φ. In star connection, I_phase = I_L and V_phase = V_L/√3. Reactive power Q = P tan φ.',
      quantities: {
        IL: Q('the line current', IL, 'A', { method: L`$P = \sqrt3 V_L I_L\cos\varphi$.`, working: `$${sI}$`, steps: [`$${sI}$`], distractors: [P / (VL * pf), P / (3 * VL * pf), (P * Math.sqrt(3)) / (VL * pf)] }),
        Vph: Q('the phase voltage across each load impedance', Vph, 'V', { method: L`Star: $V_{ph} = V_L/\sqrt3$.`, working: L`$${VL}/\sqrt3$`, steps: [L`$V_{ph} = ${VL}/\sqrt3 = ${u(Vph, 'V', 4)}$`], distractors: [VL, VL * Math.sqrt(3), VL / 3] }),
        Q: Q('the total reactive power', Qv / 1000, 'kvar', { method: L`$Q = P\tan\varphi$, $\varphi = \cos^{-1}(\mathrm{pf})$.`, working: L`$\varphi = \cos^{-1}${pf}$`, steps: [L`$Q = ${fmt(P / 1000)}\tan(\cos^{-1}${pf}) = ${u(Qv / 1000, 'kvar', 4)}$`], distractors: [(P * Math.sqrt(1 - pf * pf)) / 1000, (P / pf) / 1000, (Qv / 3) / 1000] }),
        Zph: Q('the magnitude of each phase impedance', Zph, 'Ω', { method: L`$|Z| = V_{ph}/I_{ph}$, with $I_{ph} = I_L$ in star.`, working: `$${sI}$`, steps: [`$${sI}$`, L`$|Z| = ${fmt(Vph, 4)}/${fmt(IL, 4)} = ${u(Zph, '\\Omega', 4)}$`], distractors: [VL / IL, Zph * 3, Zph / Math.sqrt(3)] }),
      },
      mcq: 'IL', short: 'Q', long: ['IL', 'Vph', 'Q', 'Zph'],
    };
  },
};

const perUnit = {
  id: 'powersys.per-unit.base-change', course: 'powersys', topic: 'per-unit', title: 'Per-unit quantities and change of base',
  scenario(rng) {
    const Sb = rng.pick([10, 50, 100]), Vb = rng.pick([11, 33, 66, 132]), Z = rng.pick([2, 5, 8, 12, 20]);
    const Zb = (Vb * Vb) / Sb, Ib = (Sb * 1e6) / (Math.sqrt(3) * Vb * 1e3), zpu = Z / Zb;
    const S2 = rng.pick([25, 200]), V2 = Vb, zx = rng.pick([0.05, 0.08, 0.1, 0.12]), znew = zx * (S2 / Sb) * (Vb / V2) ** 2; // z_new = z_old (S_new/S_old)(V_old/V_new)^2
    return {
      params: { Sb, Vb, Z, S2, zx },
      intro: L`A three-phase system uses base values $S_b = ${Sb}\,\mathrm{MVA}$ (three-phase) and $V_b = ${Vb}\,\mathrm{kV}$ (line-to-line).`,
      concept: 'Per-unit = actual ÷ base. With three-phase S_b and line V_b: Z_b = V_b²/S_b and I_b = S_b/(√3 V_b). Changing base: z_new = z_old (S_new/S_old)(V_old/V_new)².',
      quantities: {
        Zb: Q('the base impedance', Zb, 'Ω', { method: L`$Z_b = V_b^2/S_b$ (kV² / MVA gives Ω).`, working: L`$${Vb}^2/${Sb}$`, steps: [L`$Z_b = \dfrac{${Vb}^2}{${Sb}} = ${u(Zb, '\\Omega', 4)}$`], distractors: [Sb / (Vb * Vb), (Vb * Vb) / (3 * Sb), Zb * 1000] }),
        Ib: Q('the base current', Ib, 'A', { method: L`$I_b = S_b/(\sqrt3 V_b)$.`, working: L`$${Sb}\times10^6/(\sqrt3\times${Vb}\times10^3)$`, steps: [L`$I_b = \dfrac{${Sb}\times10^6}{\sqrt3\times${Vb}\times10^3} = ${u(Ib, 'A', 4)}$`], distractors: [(Sb * 1e6) / (Vb * 1e3), Ib * 3, (Sb * 1e6) / (3 * Vb * 1e3)] }),
        zpu: Q(L`the per-unit value of a $${Z}\,\Omega$ line impedance`, zpu, 'pu', { method: L`$z = Z/Z_b$.`, working: L`$Z_b = ${fmt(Zb, 4)}\,\Omega$`, steps: [L`$Z_b = ${fmt(Zb, 4)}\,\Omega$`, L`$z = ${Z}/${fmt(Zb, 4)} = ${fmt(zpu, 4)}\,\mathrm{pu}$`], distractors: [Z * Zb, zpu * 1000, zpu * Math.sqrt(3)] }),
        znew: Q(L`the per-unit reactance on a $${S2}\,\mathrm{MVA}$ base of a transformer whose nameplate reactance is $${zx}\,\mathrm{pu}$ on a $${Sb}\,\mathrm{MVA}$, $${Vb}\,\mathrm{kV}$ base`, znew, 'pu', { method: L`$z_{new} = z_{old}\dfrac{S_{new}}{S_{old}}\left(\dfrac{V_{old}}{V_{new}}\right)^2$.`, working: L`Same voltage base`, steps: [L`$z_{new} = ${zx}\times\dfrac{${S2}}{${Sb}} = ${fmt(znew, 4)}\,\mathrm{pu}$`], distractors: [zx * (Sb / S2), zx, zx * (S2 / Sb) ** 2] }),
      },
      mcq: 'Zb', short: 'zpu', long: ['Zb', 'Ib', 'zpu', 'znew'],
    };
  },
};

const buck = {
  id: 'powersys.dcdc.buck', course: 'powersys', topic: 'dcdc', title: 'Ideal buck converter in continuous conduction',
  scenario(rng) {
    const Vin = rng.pick([12, 24, 48]), Vout = rng.pick([3.3, 5, 9]), fs = rng.pick([50, 100, 200]) * 1e3, Lh = rng.pick([10, 22, 47, 100]) * 1e-6, Io = rng.pick([1, 2, 3, 5]);
    const D = Vout / Vin, dI = ((Vin - Vout) * D) / (fs * Lh), Imax = Io + dI / 2, Iin = Io * D;
    return {
      params: { Vin, Vout, fs, L: Lh, Io },
      intro: L`An ideal (lossless) buck converter steps $${Vin}\,\mathrm{V}$ down to $${Vout}\,\mathrm{V}$ at a switching frequency of $${fmt(fs / 1000, 6)}\,\mathrm{kHz}$ with inductor $L = ${fmt(Lh * 1e6, 6)}\,\mu\mathrm{H}$, supplying a $${Io}\,\mathrm{A}$ load in continuous conduction.`,
      concept: 'Buck converter in CCM: V_out = D V_in. While the switch is on, v_L = V_in − V_out for DT_s, so the inductor ripple ΔI = (V_in − V_out)D/(f_s L). The average inductor current equals the load current; lossless ⇒ P_in = P_out.',
      quantities: {
        D: Q('the duty cycle', D, '', { method: L`$D = V_{out}/V_{in}$.`, working: L`$${Vout}/${Vin}$`, steps: [L`$D = ${Vout}/${Vin} = ${fmt(D, 4)}$`], distractors: [1 - D, Vin / Vout / 10, 1 / (1 - D) / 10] }),
        dI: Q('the peak-to-peak inductor current ripple', dI, 'A', { method: L`Volt-seconds in the on-state: $\Delta I = \dfrac{(V_{in} - V_{out})D}{f_s L}$.`, working: L`$D = ${fmt(D, 4)}$`, steps: [L`$\Delta I = \dfrac{(${Vin} - ${Vout})(${fmt(D, 4)})}{${fmt(fs)}\times${fmt(Lh)}} = ${u(dI, 'A', 4)}$`], distractors: [(Vin * D) / (fs * Lh), dI / 2, (Vout * D) / (fs * Lh)] }),
        Imax: Q('the peak inductor current', Imax, 'A', { method: L`$I_{max} = I_{out} + \Delta I/2$.`, working: L`$\Delta I = ${fmt(dI, 4)}$ A`, steps: [L`$I_{max} = ${Io} + ${fmt(dI, 4)}/2 = ${u(Imax, 'A', 4)}$`], distractors: [Io + dI, Io, Io * D + dI / 2] }),
        Iin: Q('the average input current', Iin, 'A', { method: L`Lossless: $V_{in}I_{in} = V_{out}I_{out}$.`, working: L`$I_{in} = D I_{out}$`, steps: [L`$I_{in} = \dfrac{${Vout}\times${Io}}{${Vin}} = ${u(Iin, 'A', 4)}$`], distractors: [Io, Io / D, Io * (1 - D)] }),
      },
      mcq: 'D', short: 'dI', long: ['D', 'dI', 'Imax', 'Iin'],
    };
  },
};

// ================================================================ ENGN4524 Photovoltaics
const bandgap = {
  id: 'pv.bandgap.cutoff', course: 'pv', topic: 'bandgap', title: 'Band gap, cut-off wavelength and thermalisation',
  scenario(rng) {
    const M = rng.pick([{ n: 'crystalline silicon', Eg: 1.12 }, { n: 'gallium arsenide', Eg: 1.42 }, { n: 'cadmium telluride', Eg: 1.5 }, { n: 'a perovskite absorber', Eg: 1.6 }]);
    const lam = rng.pick([400, 500, 600, 700]);
    const hc = 1239.84; // eV·nm
    const cut = hc / M.Eg, Eph = hc / lam, excess = Eph - M.Eg, frac = excess / Eph;
    return {
      params: { Eg: M.Eg, lam },
      intro: L`A solar cell is made of ${M.n} with band gap $E_g = ${M.Eg}\,\mathrm{eV}$. Use $hc = 1239.84\,\mathrm{eV\,nm}$.`,
      concept: 'A photon can create an electron–hole pair only if E_ph = hc/λ ≥ E_g, so wavelengths longer than λ_c = hc/E_g pass unabsorbed. Energy above the gap is lost as heat (thermalisation) — together these two losses underlie the Shockley–Queisser limit.',
      quantities: {
        cut: Q('the longest wavelength the cell can absorb', cut, 'nm', { method: L`$\lambda_c = hc/E_g$.`, working: L`$1239.84/${M.Eg}$`, steps: [L`$\lambda_c = \dfrac{1239.84}{${M.Eg}} = ${u(cut, 'nm', 4)}$`], distractors: [M.Eg * hc / 1000, hc / (2 * M.Eg), cut * 1.5] }),
        Eph: Q(L`the energy of a $${lam}\,\mathrm{nm}$ photon`, Eph, 'eV', { method: L`$E = hc/\lambda$.`, working: L`$1239.84/${lam}$`, steps: [L`$E = 1239.84/${lam} = ${u(Eph, 'eV', 4)}$`], distractors: [lam / hc, Eph - M.Eg, Eph * 2] }),
        frac: Q(L`the fraction of that photon's energy lost to thermalisation`, frac, '', { method: L`Excess $E_{ph} - E_g$ is lost as heat; divide by $E_{ph}$.`, working: L`$E_{ph} = ${fmt(Eph, 4)}$ eV`, steps: [L`$E_{ph} - E_g = ${fmt(Eph, 4)} - ${M.Eg} = ${fmt(excess, 4)}\,\mathrm{eV}$`, L`Fraction $= ${fmt(excess, 4)}/${fmt(Eph, 4)} = ${fmt(frac, 4)}$`], distractors: [M.Eg / Eph, excess / M.Eg, 1 - frac] }),
      },
      mcq: 'cut', short: 'Eph', long: ['cut', 'Eph', 'frac'],
    };
  },
};

const ivCurve = {
  id: 'pv.iv-curve.fill-factor', course: 'pv', topic: 'iv-curve', title: 'Fill factor and efficiency from I–V parameters',
  scenario(rng) {
    const Voc = rng.pick([0.62, 0.65, 0.68, 0.7]), Isc = rng.pick([8.5, 9, 9.5, 10]), vr = rng.pick([0.8, 0.82, 0.84]), ir = rng.pick([0.93, 0.94, 0.95]), A = rng.pick([0.0244, 0.0274]);
    const Vmp = Number((Voc * vr).toFixed(3)), Imp = Number((Isc * ir).toFixed(2)), Pmp = Vmp * Imp, FF = Pmp / (Voc * Isc), eta = Pmp / (1000 * A);
    return {
      params: { Voc, Isc, Vmp, Imp, A },
      intro: L`Under standard test conditions ($1000\,\mathrm{W/m^2}$, 25 °C) a solar cell of area $${fmt(A * 1e4, 6)}\,\mathrm{cm^2}$ has $V_{oc} = ${Voc}\,\mathrm{V}$, $I_{sc} = ${Isc}\,\mathrm{A}$, and its maximum power point is at $V_{mp} = ${Vmp}\,\mathrm{V}$, $I_{mp} = ${Imp}\,\mathrm{A}$.`,
      concept: 'Maximum power P_mp = V_mp I_mp. Fill factor FF = P_mp/(V_oc I_sc) measures how "square" the I–V curve is. Efficiency η = P_mp/(G × A).',
      quantities: {
        Pmp: Q('the maximum power', Pmp, 'W', { method: L`$P_{mp} = V_{mp}I_{mp}$.`, working: L`$${Vmp}\times${Imp}$`, steps: [L`$P_{mp} = ${Vmp}\times${Imp} = ${u(Pmp, 'W', 4)}$`], distractors: [Voc * Isc, Pmp / 2, Vmp * Isc] }),
        FF: Q('the fill factor', FF, '', { method: L`$FF = \dfrac{V_{mp}I_{mp}}{V_{oc}I_{sc}}$.`, working: L`$P_{mp} = ${fmt(Pmp, 4)}$ W`, steps: [L`$FF = \dfrac{${fmt(Pmp, 4)}}{${Voc}\times${Isc}} = ${fmt(FF, 4)}$`], distractors: [vr, ir, (Voc * Isc) / Pmp / 2] }),
        eta: Q('the cell efficiency', eta * 100, '%', { method: L`$\eta = P_{mp}/(GA)$.`, working: L`$GA = 1000\times${A}$ W`, steps: [L`$\eta = \dfrac{${fmt(Pmp, 4)}}{1000\times${A}} = ${fmt(eta * 100, 4)}\%$`], distractors: [((Voc * Isc) / (1000 * A)) * 100, eta * 10, FF * 100] }),
      },
      mcq: 'FF', short: 'eta', long: ['Pmp', 'FF', 'eta'],
    };
  },
};

const arrays = {
  id: 'pv.arrays.string-sizing', course: 'pv', topic: 'arrays', title: 'String sizing with temperature-corrected Voc',
  scenario(rng) {
    const Voc = rng.pick([37.5, 40.2, 45.6, 49.5]), beta = rng.pick([-0.27, -0.29, -0.3, -0.32]), Tmin = rng.pick([-10, -5, 0, 5]), Vmax = rng.pick([600, 1000, 1500]), Pm = rng.pick([350, 400, 450]), Tcell = rng.pick([45, 55, 65]), gam = rng.pick([-0.34, -0.37, -0.4]);
    const VocCold = Voc * (1 + (beta / 100) * (Tmin - 25)), N = Math.floor(VocCold > 0 ? Vmax / VocCold + 1e-9 : 0), Phot = Pm * (1 + (gam / 100) * (Tcell - 25));
    return {
      params: { Voc, beta, Tmin, Vmax, Pm, Tcell, gam },
      intro: L`A PV module has $V_{oc} = ${Voc}\,\mathrm{V}$ and rated power $${Pm}\,\mathrm{W}$ at STC (25 °C). Its $V_{oc}$ temperature coefficient is $${beta}\,\%/^\circ\mathrm{C}$ and its power temperature coefficient is $${gam}\,\%/^\circ\mathrm{C}$. The inverter's maximum DC input voltage is $${Vmax}\,\mathrm{V}$ and the lowest expected cell temperature is $${Tmin}^\circ\mathrm{C}$.`,
      concept: 'Cell voltage rises as temperature falls, so the worst-case string voltage occurs at the coldest cell temperature: V_oc(T) = V_oc,STC[1 + β(T − 25)]. Modules in series add voltage; power falls at high cell temperature.',
      quantities: {
        VocCold: Q(`the module open-circuit voltage at ${Tmin} °C`, VocCold, 'V', { method: L`$V_{oc}(T) = V_{oc,STC}[1 + \beta(T - 25)]$ with β as a fraction.`, working: L`$${Voc}[1 + (${fmt(beta / 100, 6)})(${Tmin} - 25)]$`, steps: [L`$V_{oc} = ${Voc}[1 + (${fmt(beta / 100)})(${Tmin - 25})] = ${u(VocCold, 'V', 4)}$`], distractors: [Voc * (1 - (beta / 100) * (Tmin - 25)), Voc, Voc * (1 + beta * (Tmin - 25) / 1000)] }),
        N: Q('the maximum number of modules in series', N, 'modules', { tol: 0, absTol: 0.5, method: 'Divide the inverter limit by the cold-weather V_oc and round DOWN.', working: L`$${Vmax}/V_{oc,cold}$`, steps: [L`$${Vmax}/${fmt(VocCold, 4)} = ${fmt(Vmax / VocCold, 4)}$ → ${N} modules`], distractors: [Math.floor(Vmax / Voc), N + 1, Math.ceil(Vmax / VocCold)] }),
        Phot: Q(`the module power at a cell temperature of ${Tcell} °C (STC irradiance)`, Phot, 'W', { method: L`$P(T) = P_{STC}[1 + \gamma(T - 25)]$.`, working: L`$${Pm}[1 + (${fmt(gam / 100, 6)})(${Tcell - 25})]$`, steps: [L`$P = ${Pm}[1 + (${fmt(gam / 100)})(${Tcell - 25})] = ${u(Phot, 'W', 4)}$`], distractors: [Pm, Pm * (1 - (gam / 100) * (Tcell - 25)), Pm * (1 + (gam / 100) * Tcell)] }),
      },
      mcq: 'N', short: 'VocCold', long: ['VocCold', 'N', 'Phot'],
    };
  },
};

// ================================================================ ENGN4547 Grid Integration
const droop = {
  id: 'grid.frequency.droop', course: 'grid', topic: 'frequency', title: 'Governor droop and frequency deviation',
  scenario(rng) {
    const f0 = 50, P1 = rng.pick([200, 300, 500]), R1 = rng.pick([0.04, 0.05]), P2 = rng.pick([400, 600, 800]), R2 = rng.pick([0.04, 0.05, 0.06]), dPL = rng.pick([20, 30, 50, 60]);
    const beta = P1 / (R1 * f0) + P2 / (R2 * f0); // MW/Hz
    const df = -dPL / beta, dP1 = -(P1 / (R1 * f0)) * df, dP2 = -(P2 / (R2 * f0)) * df;
    return {
      params: { P1, R1, P2, R2, dPL },
      intro: L`Two generators share a ${f0} Hz system (ignore load frequency-dependence): unit 1 rated $${P1}\,\mathrm{MW}$ with $${fmt(R1 * 100, 6)}\%$ droop, unit 2 rated $${P2}\,\mathrm{MW}$ with $${fmt(R2 * 100, 6)}\%$ droop. The load suddenly increases by $${dPL}\,\mathrm{MW}$. Find the new steady state after primary (droop) control acts.`,
      concept: 'Droop R (per unit on the unit rating): a frequency change Δf/f₀ produces ΔP/P_rated = −(Δf/f₀)/R. In steady state, the units together pick up the load change: Σ (P_i/(R_i f₀)) Δf = −ΔP_load.',
      quantities: {
        df: Q('the steady-state frequency change', df, 'Hz', { method: 'Each unit contributes P_rated/(R f₀) MW per Hz; sum them and divide the load change.', working: L`$\beta = \dfrac{${P1}}{${R1}\times50} + \dfrac{${P2}}{${R2}\times50}$ MW/Hz`, steps: [L`$\beta = ${fmt(P1 / (R1 * f0), 4)} + ${fmt(P2 / (R2 * f0), 4)} = ${fmt(beta, 4)}\,\mathrm{MW/Hz}$`, L`$\Delta f = -${dPL}/${fmt(beta, 4)} = ${u(df, 'Hz', 4)}$`], distractors: [-df, -dPL / (P1 + P2), (-dPL / beta) * f0] }),
        dP1: Q('the increase in output of unit 1', dP1, 'MW', { method: L`$\Delta P_1 = -\dfrac{P_1}{R_1 f_0}\Delta f$.`, working: L`$\Delta f = ${fmt(df, 4)}$ Hz`, steps: [L`$\Delta P_1 = ${fmt(P1 / (R1 * f0), 4)}\times${fmt(-df, 4)} = ${u(dP1, 'MW', 4)}$`], distractors: [(dPL * P1) / (P1 + P2) === dP1 ? dPL / 2 : (dPL * P1) / (P1 + P2), dPL / 2, dP2] }),
        dP2: Q('the increase in output of unit 2', dP2, 'MW', { method: L`$\Delta P_2 = -\dfrac{P_2}{R_2 f_0}\Delta f$ (or $\Delta P_{load} - \Delta P_1$).`, working: L`$\Delta f = ${fmt(df, 4)}$ Hz`, steps: [L`$\Delta P_2 = ${fmt(P2 / (R2 * f0), 4)}\times${fmt(-df, 4)} = ${u(dP2, 'MW', 4)}$`], distractors: [dP1, dPL / 2, dPL] }),
      },
      mcq: 'df', short: 'dP1', long: ['df', 'dP1', 'dP2'],
      written: { prompt: 'Why does primary (droop) control leave a steady-state frequency error, and what restores nominal frequency?', model: 'Droop control is proportional: extra output is only produced while the frequency is below nominal, so a permanent error remains in proportion to the load change. Secondary control (automatic generation control, an integral action) then adjusts the governor set-points to return frequency to 50 Hz.', rubric: ['Droop is proportional control ⇒ steady-state error', 'Error proportional to ΔP / total stiffness', 'Secondary control / AGC (integral action) restores nominal frequency'] },
    };
  },
};

const rocof = {
  id: 'grid.inertia.rocof', course: 'grid', topic: 'inertia', title: 'Inertia and rate of change of frequency',
  scenario(rng) {
    const f0 = 50, S = rng.pick([10, 20, 30]) * 1000, H = rng.pick([2, 3, 4, 5]), dP = rng.pick([500, 750, 1000]), flim = 49.5;
    const Ek = H * S, rocofv = (dP * f0) / (2 * H * S), t = (f0 - flim) / rocofv;
    return {
      params: { S, H, dP, flim },
      intro: L`A $${f0}\,\mathrm{Hz}$ power system has $${fmt(S / 1000, 6)}\,\mathrm{GVA}$ of synchronous generation online with an average inertia constant $H = ${H}\,\mathrm{s}$. A $${dP}\,\mathrm{MW}$ generator suddenly trips.`,
      concept: 'Stored kinetic energy = H × S (MW·s). Immediately after a power imbalance ΔP, the swing equation gives RoCoF = ΔP f₀/(2HS). Less synchronous inertia (more inverter-based generation) ⇒ faster frequency fall.',
      quantities: {
        Ek: Q('the kinetic energy stored in the rotating machines', Ek / 1000, 'GW·s', { method: L`$E_k = HS$.`, working: L`$${H}\times${S}$ MW·s`, steps: [L`$E_k = ${H}\times${S} = ${fmt(Ek)}\,\mathrm{MW\,s} = ${u(Ek / 1000, 'GW\\cdot s', 4)}$`], distractors: [(H * S) / 2000, (2 * H * S) / 1000, S / H / 1000] }),
        rocof: Q('the initial rate of change of frequency (magnitude)', rocofv, 'Hz/s', { method: L`$\mathrm{RoCoF} = \dfrac{\Delta P f_0}{2HS}$.`, working: L`$\dfrac{${dP}\times50}{2\times${H}\times${S}}$`, steps: [L`$\mathrm{RoCoF} = \dfrac{${dP}\times50}{2(${H})(${S})} = ${u(rocofv, 'Hz/s', 4)}$`], distractors: [(dP * f0) / (H * S), dP / (2 * H * S), rocofv * f0] }),
        t: Q(`the time to reach ${flim} Hz if the initial RoCoF persisted`, t, 's', { method: 'Δf ÷ RoCoF (a worst-case estimate ignoring governor response).', working: L`$(50 - ${flim})/\mathrm{RoCoF}$`, steps: [L`$t = ${fmt(f0 - flim)}/${fmt(rocofv, 4)} = ${u(t, 's', 4)}$`], distractors: [t / 2, (f0 - flim) * rocofv, t * f0] }),
      },
      mcq: 'rocof', short: 't', long: ['Ek', 'rocof', 't'],
    };
  },
};

const voltageRise = {
  id: 'grid.voltage.rise', course: 'grid', topic: 'voltage', title: 'Voltage rise from distributed generation',
  scenario(rng) {
    const V = rng.pick([11, 22]) * 1000, R = rng.pick([1, 1.5, 2, 3]), X = rng.pick([1, 2, 3]), P = rng.pick([1, 2, 3, 4]) * 1e6;
    const dV = (P * R) / V, pct = (dV / V) * 100, Qabs = (P * R) / X; // per-phase-equivalent approximation on line-voltage base
    return {
      params: { V, R, X, P },
      intro: L`A generator exporting $${fmt(P / 1e6, 6)}\,\mathrm{MW}$ at unity power factor is connected at the end of a $${fmt(V / 1000, 6)}\,\mathrm{kV}$ feeder with series impedance $Z = ${R} + j${X}\,\Omega$. Use the approximation $\Delta V \approx \dfrac{PR + QX}{V}$ (P, Q exported, V the nominal voltage).`,
      concept: 'Power export through a feeder raises the voltage at the generator: ΔV ≈ (PR + QX)/V. On distribution feeders R/X is relatively high, so real-power export causes significant voltage rise; absorbing reactive power (Q < 0) can offset it.',
      quantities: {
        dV: Q('the approximate voltage rise', dV, 'V', { method: L`$\Delta V \approx (PR + QX)/V$ with $Q = 0$.`, working: L`$${fmt(P / 1e6, 6)}\times10^6\times${R}/${V}$`, steps: [L`$\Delta V \approx \dfrac{${fmt(P / 1e6, 6)}\times10^6\times${R}}{${V}} = ${u(dV, 'V', 4)}$`], distractors: [(P * X) / V, (P * (R + X)) / V, (P * R) / (V * V)] }),
        pct: Q('the voltage rise as a percentage of nominal voltage', pct, '%', { method: 'ΔV/V × 100.', working: L`$\Delta V = ${fmt(dV, 4)}$ V`, steps: [L`$${fmt(dV, 4)}/${V}\times100 = ${fmt(pct, 4)}\%$`], distractors: [pct * 10, (P * X) / V / V * 100, pct / 2] }),
        Qabs: Q('the reactive power the generator must absorb to cancel the voltage rise', Qabs / 1e6, 'Mvar', { method: L`Set $PR + QX = 0$: $Q = -PR/X$.`, working: L`$|Q| = P R/X$`, steps: [L`$|Q| = \dfrac{${fmt(P / 1e6, 6)}\times${R}}{${X}} = ${u(Qabs / 1e6, 'Mvar', 4)}$`], distractors: [(P * X) / R / 1e6, P / 1e6, (P * R) / (X * 2) / 1e6] }),
      },
      mcq: 'dV', short: 'Qabs', long: ['dV', 'pct', 'Qabs'],
    };
  },
};

export const PREVIEW_GENERATORS = [hydrostatics, bernoulli, reynolds, windPower, windShear, tipSpeed, threePhase, perUnit, buck, bandgap, ivCurve, arrays, droop, rocof, voltageRise];
