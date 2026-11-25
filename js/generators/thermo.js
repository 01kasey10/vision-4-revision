// ENGN2222 Thermodynamics generators. Ideal-gas questions use air with R = 0.287 kJ/kg·K, cp = 1.005, cv = 0.718,
// k = 1.4 (stated in each question). Steam and R134a data come from js/data/properties.js (generated with CoolProp
// and re-verified against CoolProp in tests/py/verify_thermo.py).
import { L, fmt, u } from './util.js';
import { STEAM_SAT, STEAM_SUPERHEATED, R134A_CYCLE } from '../data/properties.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });
const R = 0.287, cp = 1.005, cv = 0.718, k = 1.4;
const AIR = L`Treat air as an ideal gas with $R = 0.287\,\mathrm{kJ/kg\,K}$, $c_p = 1.005\,\mathrm{kJ/kg\,K}$, $c_v = 0.718\,\mathrm{kJ/kg\,K}$${''}`;
const K = (c) => c + 273.15;

// ---------------------------------------------------------------- Ideal gas
const idealGas = {
  id: 'thermo.ideal-gas.tank', course: 'thermo', topic: 'ideal-gas', title: 'Ideal gas in a rigid tank',
  scenario(rng) {
    const V = rng.pick([0.1, 0.2, 0.5, 1, 2]), P1 = rng.pick([200, 300, 500, 800, 1000]), T1 = rng.pick([20, 25, 27, 30]), T2 = rng.pick([80, 100, 150, 200]);
    const P3 = Math.round(P1 * rng.pick([0.5, 0.6, 0.75])), T3 = T1;
    const m1 = (P1 * V) / (R * K(T1)), P2 = (P1 * K(T2)) / K(T1), m3 = (P3 * V) / (R * K(T3)), dm = m1 - m3, rho = m1 / V;
    const sM = L`m = \dfrac{PV}{RT} = \dfrac{${P1}\times${V}}{0.287\times${fmt(K(T1), 5)}} = ${u(m1, 'kg', 4)}`;
    return {
      params: { V, P1, T1, T2, P3 },
      intro: L`A rigid $${V}\,\mathrm{m^3}$ tank contains air at $${P1}\,\mathrm{kPa}$ and $${T1}^\circ\mathrm{C}$. Treat air as an ideal gas with $R = 0.287\,\mathrm{kJ/kg\,K}$.`,
      concept: 'Ideal-gas equation PV = mRT with absolute temperature (K) and consistent units (kPa·m³ = kJ). In a rigid closed tank V and m are fixed, so P/T is constant.',
      quantities: {
        m1: Q('the mass of air in the tank', m1, 'kg', { method: L`$m = PV/(RT)$ with $T$ in kelvin.`, working: `$${sM}$`, steps: [`$${sM}$`], distractors: [(P1 * V) / (R * T1), (P1 * V) / (8.314 * K(T1)), m1 * 1000 / 1000 * 2] }),
        P2: Q(L`the pressure after the air is heated to $${T2}^\circ\mathrm{C}$ (tank sealed)`, P2, 'kPa', { method: L`Constant $m$ and $V$: $P_2/T_2 = P_1/T_1$ (absolute temperatures).`, working: L`$P_2 = ${P1}\times\dfrac{${fmt(K(T2), 5)}}{${fmt(K(T1), 5)}}$`, steps: [L`$P_2 = P_1\dfrac{T_2}{T_1} = ${P1}\times\dfrac{${fmt(K(T2), 5)}}{${fmt(K(T1), 5)}} = ${u(P2, 'kPa', 4)}$`], distractors: [(P1 * T2) / T1, P1, (P1 * K(T1)) / K(T2)] }),
        dm: Q(L`the mass of air that must be released (back at $${T3}^\circ\mathrm{C}$) to reduce the pressure to $${P3}\,\mathrm{kPa}$`, dm, 'kg', { method: 'Find the mass at each state with PV = mRT and subtract.', working: `$${sM}$`, steps: [`$${sM}$`, L`$m_3 = \dfrac{${P3}\times${V}}{0.287\times${fmt(K(T3), 5)}} = ${fmt(m3, 4)}\,\mathrm{kg}$`, L`$\Delta m = ${fmt(m1, 4)} - ${fmt(m3, 4)} = ${u(dm, 'kg', 4)}$`], distractors: [m3, ((P1 - P3) * V) / (R * T3), dm * 2] }),
        rho: Q('the initial density of the air', rho, 'kg/m³', { method: L`$\rho = P/(RT)$.`, working: L`$${P1}/(0.287\times${fmt(K(T1), 5)})$`, steps: [L`$\rho = \dfrac{P}{RT} = ${u(rho, 'kg/m^3', 4)}$`], distractors: [P1 / (R * T1), (R * K(T1)) / P1, rho * V] }),
      },
      mcq: 'P2', short: 'm1', long: ['m1', 'rho', 'P2', 'dm'],
    };
  },
};

// ---------------------------------------------------------------- First law: closed (polytropic)
const polytropic = {
  id: 'thermo.first-law-closed.polytropic', course: 'thermo', topic: 'first-law-closed', title: 'Polytropic compression in a piston–cylinder',
  scenario(rng) {
    const m = rng.pick([0.5, 1, 1.5, 2]), P1 = rng.pick([100, 120, 150]), T1 = rng.pick([20, 27, 30]), n = rng.pick([1.2, 1.25, 1.3, 1.35]), r = rng.pick([5, 6, 8, 10]);
    const P2 = P1 * r, T2 = K(T1) * r ** ((n - 1) / n);
    const W = (m * R * (T2 - K(T1))) / (1 - n); // by the gas (negative)
    const dU = m * cv * (T2 - K(T1)), Qh = dU + W;
    const sT = L`T_2 = T_1\left(\dfrac{P_2}{P_1}\right)^{(n-1)/n} = ${fmt(K(T1), 5)}(${r})^{${fmt((n - 1) / n, 4)}} = ${u(T2, 'K', 5)}`;
    const sW = L`W_b = \dfrac{mR(T_2 - T_1)}{1 - n} = \dfrac{${m}(0.287)(${fmt(T2 - K(T1), 5)})}{1 - ${n}} = ${u(W, 'kJ', 4)}`;
    return {
      params: { m, P1, T1, n, r },
      intro: L`$${m}\,\mathrm{kg}$ of air in a piston–cylinder device at $${P1}\,\mathrm{kPa}$ and $${T1}^\circ\mathrm{C}$ is compressed in a quasi-equilibrium polytropic process ($PV^{${n}} = $ const) to $${P2}\,\mathrm{kPa}$. ${AIR}.`,
      concept: 'Closed-system first law: Q − W_b = ΔU, with ΔU = m c_v ΔT for an ideal gas. For a polytropic process PVⁿ = C, the boundary work done by the gas is W_b = (P₂V₂ − P₁V₁)/(1 − n) = mR(T₂ − T₁)/(1 − n).',
      quantities: {
        T2: Q('the final temperature', T2 - 273.15, '°C', { method: L`Combine $PV^n = C$ with $PV = mRT$: $T_2/T_1 = (P_2/P_1)^{(n-1)/n}$.`, working: `$${sT}$`, steps: [`$${sT}$`, L`$= ${fmt(T2 - 273.15, 4)}^\circ\mathrm{C}$`], distractors: [K(T1) * r ** ((k - 1) / k) - 273.15, T1 * r ** ((n - 1) / n), K(T1) * r ** (1 / n) - 273.15] }),
        W: Q('the boundary work done BY the air (negative for compression)', W, 'kJ', { method: L`$W_b = mR(T_2 - T_1)/(1 - n)$.`, working: `$${sT}$`, steps: [`$${sT}$`, `$${sW}$`], distractors: [-W, (m * R * (T2 - K(T1))) / (1 - k), m * cv * (T2 - K(T1))] }),
        dU: Q('the change in internal energy', dU, 'kJ', { method: L`$\Delta U = m c_v (T_2 - T_1)$.`, working: `$${sT}$`, steps: [`$${sT}$`, L`$\Delta U = ${m}(0.718)(${fmt(T2 - K(T1), 5)}) = ${u(dU, 'kJ', 4)}$`], distractors: [m * cp * (T2 - K(T1)), -dU, W] }),
        Qh: Q('the heat transfer TO the air (negative if heat is lost)', Qh, 'kJ', { method: L`First law: $Q = \Delta U + W_b$.`, working: `$${sW}$`, steps: [`$${sT}$`, `$${sW}$`, L`$\Delta U = ${fmt(dU, 4)}\,\mathrm{kJ}$`, L`$Q = \Delta U + W_b = ${fmt(dU, 4)} + (${fmt(W, 4)}) = ${u(Qh, 'kJ', 4)}$`], distractors: [dU - W, -Qh, dU] }),
      },
      mcq: 'W', short: 'T2', long: ['T2', 'W', 'dU', 'Qh'],
    };
  },
};

// ---------------------------------------------------------------- First law: open systems
const openSystems = {
  id: 'thermo.first-law-open.nozzle-turbine', course: 'thermo', topic: 'first-law-open', title: 'Steady-flow energy equation: nozzles and turbines',
  scenario(rng) {
    if (rng.chance(0.5)) {
      const T1 = rng.pick([200, 250, 300, 400]), V1 = rng.pick([10, 20, 30, 40]), T2 = T1 - rng.pick([40, 60, 80, 100]), A2 = rng.pick([20, 30, 50, 80]), P2 = rng.pick([100, 150, 200]);
      const V2 = Math.sqrt(V1 * V1 + 2 * cp * 1000 * (T1 - T2)), rho2 = P2 / (R * K(T2)), mdot = rho2 * A2 * 1e-4 * V2;
      const sV = L`h_1 + \tfrac{V_1^2}{2} = h_2 + \tfrac{V_2^2}{2} \Rightarrow V_2 = \sqrt{V_1^2 + 2c_p(T_1 - T_2)} = \sqrt{${V1}^2 + 2(1005)(${T1 - T2})} = ${u(V2, 'm/s', 4)}`;
      return {
        params: { variant: 'nozzle', T1, V1, T2, A2, P2 },
        intro: L`Air enters an adiabatic nozzle at $${T1}^\circ\mathrm{C}$ with velocity $${V1}\,\mathrm{m/s}$ and leaves at $${T2}^\circ\mathrm{C}$ and $${P2}\,\mathrm{kPa}$ through an exit area of $${A2}\,\mathrm{cm^2}$. Steady flow, no work, negligible change in potential energy. ${AIR}.`,
        concept: 'Steady-flow energy equation per unit mass: q − w = Δh + ΔV²/2 + gΔz. In a nozzle q = w = 0, so the enthalpy drop becomes kinetic energy (remember 1 kJ/kg = 1000 m²/s²). Mass flow = ρAV.',
        quantities: {
          V2: Q('the exit velocity', V2, 'm/s', { method: 'Energy balance with q = w = 0 and Δh = c_p ΔT (convert kJ/kg to J/kg).', working: `$${sV}$`, steps: [`$${sV}$`], distractors: [Math.sqrt(2 * cp * (T1 - T2)) + V1, Math.sqrt(V1 * V1 + 2 * cp * (T1 - T2)), Math.sqrt(V1 * V1 + cp * 1000 * (T1 - T2))] }),
          rho2: Q('the density at the exit', rho2, 'kg/m³', { method: L`$\rho = P/(RT)$ at the exit.`, working: L`$${P2}/(0.287\times${fmt(K(T2), 5)})$`, steps: [L`$\rho_2 = \dfrac{${P2}}{0.287\times${fmt(K(T2), 5)}} = ${u(rho2, 'kg/m^3', 4)}$`], distractors: [P2 / (R * T2), (R * K(T2)) / P2, P2 / (cp * K(T2))] }),
          mdot: Q('the mass flow rate', mdot, 'kg/s', { method: L`$\dot m = \rho_2 A_2 V_2$ (area in m²).`, working: `$${sV}$`, steps: [`$${sV}$`, L`$\rho_2 = ${fmt(rho2, 4)}\,\mathrm{kg/m^3}$`, L`$\dot m = ${fmt(rho2, 4)}\times${A2}\times10^{-4}\times${fmt(V2, 4)} = ${u(mdot, 'kg/s', 4)}$`], distractors: [rho2 * A2 * V2, rho2 * A2 * 1e-4 * V1, mdot * 100] }),
        },
        mcq: 'V2', short: 'mdot', long: ['V2', 'rho2', 'mdot'],
      };
    }
    const md = rng.pick([1, 2, 5, 10]), T1 = rng.pick([800, 900, 1000, 1100]), T2 = T1 - rng.pick([300, 350, 400, 450]), Ql = rng.pick([0, 10, 20, 50]);
    const Wdot = md * cp * (T1 - T2) - Ql;
    return {
      params: { variant: 'turbine', md, T1, T2, Ql },
      intro: L`Hot air flows steadily through a gas turbine at $${md}\,\mathrm{kg/s}$, entering at $${T1}\,\mathrm{K}$ and leaving at $${T2}\,\mathrm{K}$. Heat is lost to the surroundings at $${Ql}\,\mathrm{kW}$. Neglect kinetic and potential energy changes. ${AIR}.`,
      concept: 'Steady-flow energy equation for a device: Q̇ − Ẇ = ṁ(h₂ − h₁) (neglecting KE and PE), with Δh = c_p ΔT for an ideal gas with constant specific heats.',
      quantities: {
        W: Q('the power output of the turbine', Wdot, 'kW', { method: L`$\dot W = \dot Q + \dot m c_p(T_1 - T_2)$ with $\dot Q = -${Ql}\,\mathrm{kW}$.`, working: L`$\dot m c_p (T_1 - T_2) = ${md}(1.005)(${T1 - T2})$`, steps: [L`$\dot Q - \dot W = \dot m c_p(T_2 - T_1)$`, L`$\dot W = -${Ql} + ${md}(1.005)(${T1 - T2}) = ${u(Wdot, 'kW', 5)}$`], distractors: [md * cp * (T1 - T2) + Ql, md * cv * (T1 - T2) - Ql, md * cp * (T1 - T2)] }),
        dh: Q('the specific enthalpy drop across the turbine', cp * (T1 - T2), 'kJ/kg', { method: L`$\Delta h = c_p\Delta T$.`, working: L`$1.005\times${T1 - T2}$`, steps: [L`$h_1 - h_2 = 1.005\times${T1 - T2} = ${u(cp * (T1 - T2), 'kJ/kg', 4)}$`], distractors: [cv * (T1 - T2), R * (T1 - T2), cp * T1] }),
        w: Q('the work output per unit mass', Wdot / md, 'kJ/kg', { method: 'Power ÷ mass flow rate.', working: L`$\dot W/\dot m$`, steps: [L`$w = ${fmt(Wdot, 5)}/${md} = ${u(Wdot / md, 'kJ/kg', 4)}$`], distractors: [cp * (T1 - T2), Wdot, (Wdot + Ql) / md + 1] }),
      },
      mcq: 'dh', short: 'W', long: ['dh', 'W', 'w'],
    };
  },
};

// ---------------------------------------------------------------- Second law (Clausius inequality)
const secondLaw = {
  id: 'thermo.second-law.claimed-engine', course: 'thermo', topic: 'second-law', title: 'Testing a claimed heat engine against the second law',
  scenario(rng) {
    const TH = rng.pick([500, 600, 700, 800, 1000]), TL = rng.pick([290, 300, 310]), QH = rng.pick([100, 200, 500, 1000]);
    const etaC = 1 - TL / TH, kind = rng.pick(['irr', 'imp', 'rev']);
    const W = kind === 'rev' ? QH * etaC : Math.round(QH * etaC * (kind === 'irr' ? rng.pick([0.6, 0.75, 0.85]) : rng.pick([1.1, 1.2])));
    const QL = QH - W, cyc = QH / TH - QL / TL, Sgen = -cyc;
    const opts = ['Possible and irreversible', 'Possible and reversible', 'Impossible (violates the second law)', 'Impossible (violates the first law)'];
    const correct = Math.abs(cyc) < 1e-9 ? 1 : cyc < 0 ? 0 : 2;
    return {
      params: { TH, TL, QH, W },
      intro: L`An inventor claims a cyclic heat engine that receives $${QH}\,\mathrm{kJ}$ from a reservoir at $${TH}\,\mathrm{K}$, produces $${fmt(W, 5)}\,\mathrm{kJ}$ of work and rejects the rest to a reservoir at $${TL}\,\mathrm{K}$.`,
      concept: 'Clausius inequality: ∮δQ/T ≤ 0 for any cycle (= 0 if reversible). Equivalently the efficiency cannot exceed the Carnot value 1 − T_L/T_H. The entropy generated in the reservoirs per cycle is S_gen = −∮δQ/T.',
      quantities: {
        verdict: { kind: 'choice', label: 'the correct assessment of the claim', question: 'Which is the correct assessment of the claim?', options: opts, correct,
          method: 'Compare the claimed efficiency with the Carnot limit, or evaluate ∮δQ/T.', working: L`$\eta_{claim} = ${fmt(W, 5)}/${QH}$, $\eta_{Carnot} = 1 - ${TL}/${TH}$`,
          steps: [L`$\eta_{claim} = ${fmt(W / QH, 4)}$, $\eta_{Carnot} = ${fmt(etaC, 4)}$`, L`$\oint\delta Q/T = \dfrac{${QH}}{${TH}} - \dfrac{${fmt(QL, 5)}}{${TL}} = ${fmt(cyc, 4)}\,\mathrm{kJ/K}$ → ${opts[correct].toLowerCase()}.`] },
        QL: Q('the heat rejected per cycle', QL, 'kJ', { method: 'First law for a cycle: Q_L = Q_H − W.', working: L`$${QH} - ${fmt(W, 5)}$`, steps: [L`$Q_L = Q_H - W = ${u(QL, 'kJ', 5)}$`], distractors: [W, QH * (TL / TH), QH + W] }),
        cyc: Q(L`the cyclic integral $\oint \delta Q/T$`, cyc, 'kJ/K', { absTol: 1e-6, method: 'Sum Q/T for heat received (+) and rejected (−) at the reservoir temperatures.', working: L`$Q_H/T_H - Q_L/T_L$`, steps: [L`$\oint\dfrac{\delta Q}{T} = \dfrac{${QH}}{${TH}} - \dfrac{${fmt(QL, 5)}}{${TL}} = ${fmt(cyc, 4)}\,\mathrm{kJ/K}$`], distractors: [-cyc, QH / TH, QL / TL] }),
        etaC: Q('the maximum possible (Carnot) efficiency between these reservoirs', etaC, '', { method: L`$\eta_{max} = 1 - T_L/T_H$.`, working: L`$1 - ${TL}/${TH}$`, steps: [L`$\eta_{Carnot} = 1 - ${TL}/${TH} = ${fmt(etaC, 4)}$`], distractors: [TL / TH, 1 - (TL - 273) / (TH - 273), W / QH === etaC ? etaC * 0.8 : W / QH] }),
      },
      mcq: 'verdict', short: 'cyc', long: ['QL', 'etaC', 'cyc'],
      written: { prompt: 'State your verdict on the claim and justify it with the second law.', model: correct === 2 ? L`Impossible: $\oint\delta Q/T = ${fmt(cyc, 3)} > 0$ (claimed efficiency ${fmt(W / QH, 3)} exceeds the Carnot limit ${fmt(etaC, 3)}), violating the Clausius inequality / Kelvin–Planck statement. The first law is satisfied, so it is the second law that rules it out.` : correct === 1 ? L`Possible but reversible (ideal): $\oint\delta Q/T = 0$ and the efficiency equals the Carnot limit ${fmt(etaC, 3)}. No real engine can achieve this.` : L`Possible (irreversible): $\oint\delta Q/T = ${fmt(cyc, 3)} < 0$; the efficiency ${fmt(W / QH, 3)} is below the Carnot limit ${fmt(etaC, 3)}. Entropy generated $= ${fmt(Sgen, 3)}\,\mathrm{kJ/K}$ per cycle.`,
        rubric: ['Computes Carnot efficiency or the cyclic integral correctly', `Correct verdict: ${opts[correct]}`, 'Justifies via Clausius inequality / Kelvin–Planck (second law, not first)'] },
    };
  },
};

// ---------------------------------------------------------------- Carnot
const carnot = {
  id: 'thermo.carnot.engine-fridge-hp', course: 'thermo', topic: 'carnot', title: 'Carnot engines, refrigerators and heat pumps',
  scenario(rng) {
    const TH = rng.pick([20, 22, 25, 35, 40]), TL = rng.pick([-20, -10, -5, 0, 5]), Wdot = rng.pick([1, 2, 3, 5]), Th2 = rng.pick([400, 500, 600]), Tl2 = rng.pick([20, 25, 30]);
    const COPR = K(TL) / (K(TH) - K(TL)), COPHP = K(TH) / (K(TH) - K(TL)), QL = COPR * Wdot, eta = 1 - K(Tl2) / K(Th2);
    return {
      params: { TH, TL, Wdot, Th2, Tl2 },
      intro: L`A reversible (Carnot) device operates between a cold space at $${TL}^\circ\mathrm{C}$ and a warm space at $${TH}^\circ\mathrm{C}$, with a power input of $${Wdot}\,\mathrm{kW}$.`,
      concept: 'Carnot limits use absolute temperatures: η = 1 − T_L/T_H; COP_R = T_L/(T_H − T_L); COP_HP = T_H/(T_H − T_L) = COP_R + 1.',
      quantities: {
        COPR: Q('the coefficient of performance when operating as a refrigerator', COPR, '', { method: L`$COP_R = T_L/(T_H - T_L)$ in kelvin.`, working: L`$${fmt(K(TL), 5)}/(${fmt(K(TH), 5)} - ${fmt(K(TL), 5)})$`, steps: [L`$COP_R = \dfrac{${fmt(K(TL), 5)}}{${K(TH) - K(TL)}} = ${fmt(COPR, 4)}$`], distractors: [COPHP, TL / (TH - TL) || COPR * 2, (K(TH) - K(TL)) / K(TL)] }),
        COPHP: Q('the coefficient of performance when operating as a heat pump', COPHP, '', { method: L`$COP_{HP} = T_H/(T_H - T_L)$.`, working: L`$${fmt(K(TH), 5)}/${K(TH) - K(TL)}$`, steps: [L`$COP_{HP} = \dfrac{${fmt(K(TH), 5)}}{${K(TH) - K(TL)}} = ${fmt(COPHP, 4)}$`], distractors: [COPR, TH / (TH - TL), 1 - K(TL) / K(TH)] }),
        QL: Q('the maximum rate of heat removal from the cold space', QL, 'kW', { method: L`$\dot Q_L = COP_R\,\dot W$.`, working: L`$COP_R = ${fmt(COPR, 4)}$`, steps: [L`$COP_R = ${fmt(COPR, 4)}$`, L`$\dot Q_L = ${fmt(COPR, 4)}\times${Wdot} = ${u(QL, 'kW', 4)}$`], distractors: [COPHP * Wdot, Wdot / COPR, QL + Wdot] }),
        eta: Q(L`the efficiency of a Carnot heat engine between $${Th2}^\circ\mathrm{C}$ and $${Tl2}^\circ\mathrm{C}$`, eta, '', { method: L`$\eta = 1 - T_L/T_H$ with kelvin.`, working: L`$1 - ${fmt(K(Tl2), 5)}/${fmt(K(Th2), 5)}$`, steps: [L`$\eta = 1 - \dfrac{${fmt(K(Tl2), 5)}}{${fmt(K(Th2), 5)}} = ${fmt(eta, 4)}$`], distractors: [1 - Tl2 / Th2, K(Tl2) / K(Th2), (Th2 - Tl2) / Th2 / 2] }),
      },
      mcq: 'COPR', short: 'QL', long: ['COPR', 'COPHP', 'QL', 'eta'],
    };
  },
};

// ---------------------------------------------------------------- Entropy
const entropy = {
  id: 'thermo.entropy.compressor', course: 'thermo', topic: 'entropy', title: 'Entropy change and isentropic efficiency of an air compressor',
  scenario(rng) {
    const P1 = 100, T1 = rng.pick([290, 295, 300]), r = rng.pick([4, 5, 6, 8]), etc = rng.pick([0.8, 0.82, 0.85, 0.88]);
    const P2 = P1 * r, T2s = T1 * r ** ((k - 1) / k), T2 = T1 + (T2s - T1) / etc;
    const ds = cp * Math.log(T2 / T1) - R * Math.log(P2 / P1), w = cp * (T2 - T1);
    const sT = L`T_{2s} = T_1 r^{(k-1)/k} = ${T1}(${r})^{0.2857} = ${u(T2s, 'K', 5)}`;
    return {
      params: { P1, T1, r, etc },
      intro: L`Air is compressed adiabatically in a steady-flow compressor from $${P1}\,\mathrm{kPa}$, $${T1}\,\mathrm{K}$ to $${P2}\,\mathrm{kPa}$. The isentropic efficiency is $${etc}$. ${AIR} and $k = 1.4$.`,
      concept: 'Ideal-gas entropy change: Δs = c_p ln(T₂/T₁) − R ln(P₂/P₁). Isentropic compression: T₂s/T₁ = (P₂/P₁)^((k−1)/k). Compressor isentropic efficiency η = (h₂s − h₁)/(h₂ − h₁).',
      quantities: {
        T2s: Q('the isentropic exit temperature', T2s, 'K', { method: L`$T_{2s} = T_1 (P_2/P_1)^{(k-1)/k}$.`, working: `$${sT}$`, steps: [`$${sT}$`], distractors: [T1 * r, T1 * r ** (1 / k), T1 * r ** ((k - 1) / k) * etc] }),
        T2: Q('the actual exit temperature', T2, 'K', { method: L`$T_2 = T_1 + (T_{2s} - T_1)/\eta_c$.`, working: `$${sT}$`, steps: [`$${sT}$`, L`$T_2 = ${T1} + \dfrac{${fmt(T2s - T1, 5)}}{${etc}} = ${u(T2, 'K', 5)}$`], distractors: [T1 + (T2s - T1) * etc, T2s / etc, T2s] }),
        w: Q('the actual work input per kg of air', w, 'kJ/kg', { method: L`$w = c_p (T_2 - T_1)$.`, working: L`$1.005\times(T_2 - ${T1})$`, steps: [`$${sT}$`, L`$T_2 = ${fmt(T2, 5)}\,\mathrm{K}$`, L`$w = 1.005(${fmt(T2 - T1, 5)}) = ${u(w, 'kJ/kg', 4)}$`], distractors: [cp * (T2s - T1), cv * (T2 - T1), cp * (T2s - T1) * etc] }),
        ds: Q('the specific entropy change of the air', ds, 'kJ/kg·K', { absTol: 1e-5, method: L`$\Delta s = c_p\ln(T_2/T_1) - R\ln(P_2/P_1)$ using the actual $T_2$.`, working: L`$T_2 = ${fmt(T2, 5)}\,\mathrm{K}$`, steps: [L`$\Delta s = 1.005\ln\dfrac{${fmt(T2, 5)}}{${T1}} - 0.287\ln ${r} = ${fmt(ds, 4)}\,\mathrm{kJ/kg\,K}$`, 'Positive, as required for an adiabatic irreversible process.'], distractors: [cp * Math.log(T2 / T1), cp * Math.log(T2 / T1) + R * Math.log(r), -ds] }),
      },
      mcq: 'T2s', short: 'T2', long: ['T2s', 'T2', 'w', 'ds'],
      written: { prompt: 'Why must Δs be positive here, and what would Δs be for an ideal (isentropic) compressor?', model: 'The compressor is adiabatic, so no entropy is transferred with heat; the entropy balance gives Δs = s_gen ≥ 0, with s_gen > 0 for a real (irreversible: friction, turbulence) process. An ideal compressor is reversible and adiabatic, so Δs = 0.', rubric: ['Adiabatic ⇒ no entropy transfer by heat', 'Irreversibilities generate entropy ⇒ Δs > 0', 'Isentropic ideal case Δs = 0'] },
    };
  },
};

// ---------------------------------------------------------------- Brayton
const brayton = {
  id: 'thermo.brayton.air-standard', course: 'thermo', topic: 'brayton', title: 'Ideal air-standard Brayton cycle',
  scenario(rng) {
    const rp = rng.pick([6, 8, 10, 12, 15]), T1 = rng.pick([290, 300]), T3 = rng.pick([1100, 1200, 1300, 1400]), md = rng.pick([5, 10, 20]);
    const f = rp ** ((k - 1) / k), T2 = T1 * f, T4 = T3 / f;
    const wc = cp * (T2 - T1), wt = cp * (T3 - T4), wn = wt - wc, qin = cp * (T3 - T2), eta = 1 - 1 / f, bwr = wc / wt;
    const sT = L`T_2 = T_1 r_p^{(k-1)/k} = ${T1}(${rp})^{0.2857} = ${fmt(T2, 5)}\,\mathrm{K},\quad T_4 = T_3/r_p^{(k-1)/k} = ${fmt(T4, 5)}\,\mathrm{K}`;
    return {
      params: { rp, T1, T3, md },
      intro: L`An ideal air-standard Brayton cycle has a pressure ratio of $${rp}$. Air enters the compressor at $${T1}\,\mathrm{K}$ and the turbine at $${T3}\,\mathrm{K}$; the mass flow is $${md}\,\mathrm{kg/s}$. Use constant specific heats: $c_p = 1.005\,\mathrm{kJ/kg\,K}$, $k = 1.4$.`,
      concept: 'Ideal Brayton: isentropic compression 1→2, constant-pressure heat addition 2→3, isentropic expansion 3→4, constant-pressure heat rejection. η = 1 − 1/r_p^((k−1)/k); back-work ratio = w_comp / w_turb.',
      quantities: {
        eta: Q('the thermal efficiency', eta, '', { method: L`$\eta = 1 - r_p^{-(k-1)/k}$ (or $w_{net}/q_{in}$).`, working: L`$r_p^{0.2857} = ${fmt(f, 5)}$`, steps: [L`$\eta = 1 - \dfrac{1}{${rp}^{0.2857}} = 1 - \dfrac{1}{${fmt(f, 5)}} = ${fmt(eta, 4)}$`], distractors: [1 - T1 / T3, 1 - 1 / rp, 1 - rp ** (-1 / k)] }),
        wn: Q('the net work per kg of air', wn, 'kJ/kg', { method: 'Find T₂ and T₄ isentropically, then w_net = c_p[(T₃ − T₄) − (T₂ − T₁)].', working: `$${sT}$`, steps: [`$${sT}$`, L`$w_t = 1.005(${T3} - ${fmt(T4, 5)}) = ${fmt(wt, 4)}$, $w_c = 1.005(${fmt(T2, 5)} - ${T1}) = ${fmt(wc, 4)}$`, L`$w_{net} = ${u(wn, 'kJ/kg', 4)}$`], distractors: [wt, wt + wc, qin] }),
        bwr: Q('the back-work ratio', bwr, '', { method: L`$r_{bw} = w_c/w_t$.`, working: `$${sT}$`, steps: [`$${sT}$`, L`$r_{bw} = ${fmt(wc, 4)}/${fmt(wt, 4)} = ${fmt(bwr, 4)}$`], distractors: [wt / wc, wn / wt, wc / qin] }),
        P: Q('the net power output', wn * md / 1000, 'MW', { method: 'Net specific work × mass flow.', working: `$${sT}$`, steps: [`$${sT}$`, L`$\dot W = ${md}\times${fmt(wn, 4)} = ${fmt(wn * md, 5)}\,\mathrm{kW} = ${u((wn * md) / 1000, 'MW', 4)}$`], distractors: [(wt * md) / 1000, (qin * md) / 1000, (wn * md) / 1e6 * 100] }),
      },
      mcq: 'eta', short: 'wn', long: ['eta', 'wn', 'bwr', 'P'],
    };
  },
};

// ---------------------------------------------------------------- Rankine (steam data from CoolProp)
const rankine = {
  id: 'thermo.rankine.ideal', course: 'thermo', topic: 'rankine', title: 'Ideal Rankine cycle with steam-table data',
  scenario(rng) {
    const Pb = rng.pick([4, 6, 8, 10]), Tb = rng.pick([400, 500, 600]), Pc = rng.pick([10, 15, 20]), Pnet = rng.pick([50, 100, 200, 300]);
    const S = STEAM_SAT[Pc], H = STEAM_SUPERHEATED[`${Pb}_${Tb}`];
    const hfg = S.hg - S.hf, sfg = S.sg - S.sf;
    const wp = S.vf * (Pb * 1000 - Pc), h2 = S.hf + wp, x4 = (H.s - S.sf) / sfg, h4 = S.hf + x4 * hfg;
    const wt = H.h - h4, wn = wt - wp, qin = H.h - h2, eta = wn / qin, md = (Pnet * 1000) / wn;
    const data = L`Steam data — at $${Pc}\,\mathrm{kPa}$ (saturated): $v_f = ${fmt(S.vf, 5)}\,\mathrm{m^3/kg}$, $h_f = ${S.hf.toFixed(2)}$, $h_{fg} = ${hfg.toFixed(1)}\,\mathrm{kJ/kg}$, $s_f = ${S.sf.toFixed(4)}$, $s_{fg} = ${sfg.toFixed(4)}\,\mathrm{kJ/kg\,K}$. At $${Pb}\,\mathrm{MPa}$, $${Tb}^\circ\mathrm{C}$: $h = ${H.h.toFixed(1)}\,\mathrm{kJ/kg}$, $s = ${H.s.toFixed(4)}\,\mathrm{kJ/kg\,K}$.`;
    const s1 = L`w_p = v_f(P_2 - P_1) = ${fmt(S.vf, 5)}(${fmt(Pb * 1000, 6)} - ${Pc}) = ${fmt(wp, 4)}\,\mathrm{kJ/kg}`;
    const s2 = L`x_4 = \dfrac{s_3 - s_f}{s_{fg}} = \dfrac{${H.s.toFixed(4)} - ${S.sf.toFixed(4)}}{${sfg.toFixed(4)}} = ${fmt(x4, 4)},\quad h_4 = h_f + x_4 h_{fg} = ${fmt(h4, 5)}\,\mathrm{kJ/kg}`;
    return {
      params: { Pb, Tb, Pc, Pnet },
      intro: L`A steam power plant operates on the ideal Rankine cycle. Steam enters the turbine at $${Pb}\,\mathrm{MPa}$ and $${Tb}^\circ\mathrm{C}$ and is condensed at $${Pc}\,\mathrm{kPa}$; saturated liquid leaves the condenser. Approximate the pump work as $v_f\Delta P$. ${data}`,
      concept: 'Ideal Rankine: 1→2 isentropic pumping (w_p ≈ vΔP), 2→3 constant-pressure heating in the boiler, 3→4 isentropic expansion (find x₄ from s₄ = s₃), 4→1 condensation. η = (w_t − w_p)/q_in.',
      quantities: {
        x4: Q('the quality of the steam at the turbine exit', x4, '', { method: L`Isentropic expansion: $s_4 = s_3$; then $x_4 = (s_4 - s_f)/s_{fg}$ at the condenser pressure.`, working: `$${s2}$`, steps: [`$${s2}$`], distractors: [(H.h - S.hf) / hfg, 1 - x4 + 0.5 > 1 ? x4 * 0.9 : 1 - x4 + 0.5, H.s / S.sg] }),
        wt: Q('the turbine work per kg of steam', wt, 'kJ/kg', { method: 'Find h₄ from the quality, then w_t = h₃ − h₄.', working: `$${s2}$`, steps: [`$${s2}$`, L`$w_t = h_3 - h_4 = ${H.h.toFixed(1)} - ${fmt(h4, 5)} = ${u(wt, 'kJ/kg', 4)}$`], distractors: [H.h - S.hg, H.h - S.hf, wt * x4] }),
        eta: Q('the thermal efficiency of the cycle', eta, '', { method: L`$\eta = (w_t - w_p)/q_{in}$ with $q_{in} = h_3 - h_2$, $h_2 = h_1 + w_p$.`, working: `$${s1}$; $${s2}$`, steps: [`$${s1}$`, L`$h_2 = ${S.hf.toFixed(2)} + ${fmt(wp, 4)} = ${fmt(h2, 5)}$`, `$${s2}$`, L`$\eta = \dfrac{${fmt(wt, 5)} - ${fmt(wp, 4)}}{${H.h.toFixed(1)} - ${fmt(h2, 5)}} = ${fmt(eta, 4)}$`], distractors: [wt / H.h, 1 - (K(S.T) / K(Tb)), wt / (H.h - S.hf) * 1.1] }),
        md: Q(L`the steam mass flow rate for a net output of $${Pnet}\,\mathrm{MW}$`, md, 'kg/s', { method: L`$\dot m = \dot W_{net}/w_{net}$.`, working: `$${s1}$; $${s2}$`, steps: [`$${s1}$`, `$${s2}$`, L`$w_{net} = ${fmt(wt, 5)} - ${fmt(wp, 4)} = ${fmt(wn, 5)}\,\mathrm{kJ/kg}$`, L`$\dot m = ${Pnet}\times10^3/${fmt(wn, 5)} = ${u(md, 'kg/s', 4)}$`], distractors: [(Pnet * 1000) / wt * 1.15, (Pnet * 1000) / qin, Pnet / wn] }),
        wp: Q('the pump work per kg', wp, 'kJ/kg', { method: L`$w_p = v_f\,\Delta P$ (kPa × m³/kg = kJ/kg).`, working: `$${s1}$`, steps: [`$${s1}$`], distractors: [S.vf * Pb, wp * 1000, S.vf * Pb * 1e6] }),
      },
      mcq: 'x4', short: 'eta', long: ['wp', 'x4', 'wt', 'eta', 'md'],
    };
  },
};

// ---------------------------------------------------------------- Property tables: wet steam
const tables = {
  id: 'thermo.tables.wet-steam', course: 'thermo', topic: 'tables', title: 'Using saturation tables for a liquid–vapour mixture',
  scenario(rng) {
    const P = rng.pick([100, 200, 300, 500, 1000, 2000]), S = STEAM_SAT[P], x = rng.pick([0.1, 0.2, 0.3, 0.5, 0.7, 0.85]), Vt = rng.pick([0.5, 1, 2, 5]);
    const v = Number((S.vf + x * (S.vg - S.vf)).toPrecision(4));
    const xr = (v - S.vf) / (S.vg - S.vf), h = S.hf + xr * (S.hg - S.hf), m = Vt / v, mg = xr * m;
    const data = L`Saturated water at $${P}\,\mathrm{kPa}$: $T_{sat} = ${S.T.toFixed(2)}^\circ\mathrm{C}$, $v_f = ${fmt(S.vf, 5)}$, $v_g = ${fmt(S.vg, 5)}\,\mathrm{m^3/kg}$, $h_f = ${S.hf.toFixed(2)}$, $h_g = ${S.hg.toFixed(1)}\,\mathrm{kJ/kg}$.`;
    const sx = L`x = \dfrac{v - v_f}{v_g - v_f} = \dfrac{${v} - ${fmt(S.vf, 5)}}{${fmt(S.vg, 5)} - ${fmt(S.vf, 5)}} = ${fmt(xr, 4)}`;
    return {
      params: { P, v, Vt },
      intro: L`A rigid $${Vt}\,\mathrm{m^3}$ tank contains water at $${P}\,\mathrm{kPa}$ with a specific volume of $${v}\,\mathrm{m^3/kg}$. ${data}`,
      concept: 'If v_f < v < v_g at the given pressure, the state is a saturated mixture at T_sat. Quality x = (v − v_f)/(v_g − v_f); any mixture property y = y_f + x(y_g − y_f).',
      quantities: {
        state: { kind: 'choice', label: 'the phase of the water', options: ['Saturated liquid–vapour mixture', 'Compressed liquid', 'Superheated vapour', 'Saturated vapour'], correct: 0, method: 'Compare v with v_f and v_g at the given pressure.', working: L`$v_f = ${fmt(S.vf, 5)} < ${v} < v_g = ${fmt(S.vg, 5)}$`, steps: [L`$v_f < v < v_g$ ⇒ saturated mixture at $T_{sat} = ${S.T.toFixed(2)}^\circ\mathrm{C}$.`] },
        x: Q('the quality', xr, '', { method: L`$x = (v - v_f)/(v_g - v_f)$.`, working: `$${sx}$`, steps: [`$${sx}$`], distractors: [v / S.vg, 1 - xr, (S.vg - v) / S.vg] }),
        h: Q('the specific enthalpy', h, 'kJ/kg', { method: L`$h = h_f + x(h_g - h_f)$.`, working: `$${sx}$`, steps: [`$${sx}$`, L`$h = ${S.hf.toFixed(2)} + ${fmt(xr, 4)}(${(S.hg - S.hf).toFixed(1)}) = ${u(h, 'kJ/kg', 5)}$`], distractors: [xr * S.hg, S.hf + (1 - xr) * (S.hg - S.hf), S.hg] }),
        mg: Q('the mass of vapour in the tank', mg, 'kg', { method: 'Total mass m = V/v; vapour mass = x m.', working: `$${sx}$`, steps: [L`$m = V/v = ${Vt}/${v} = ${fmt(m, 4)}\,\mathrm{kg}$`, `$${sx}$`, L`$m_g = x m = ${u(mg, 'kg', 4)}$`], distractors: [m, (1 - xr) * m, Vt / S.vg] }),
      },
      mcq: 'state', short: 'x', long: ['x', 'h', 'mg'],
    };
  },
};

// ---------------------------------------------------------------- Refrigeration (R134a from CoolProp)
const refrigeration = {
  id: 'thermo.refrigeration.vapour-compression', course: 'thermo', topic: 'refrigeration', title: 'Ideal vapour-compression refrigeration cycle (R134a)',
  scenario(rng) {
    const Te = rng.pick([-20, -10, 0]), Pc = rng.pick([0.8, 1.0, 1.2]), Qcap = rng.pick([2, 5, 10, 20]);
    const D = R134A_CYCLE[`${Te}_${Pc.toFixed(1)}`];
    const qL = D.h1 - D.h3, win = D.h2 - D.h1, COP = qL / win, md = Qcap / qL, Win = md * win, qH = D.h2 - D.h3;
    const data = L`R134a data (IIR reference): evaporator saturated vapour at $${Te}^\circ\mathrm{C}$: $h_1 = ${D.h1.toFixed(2)}\,\mathrm{kJ/kg}$, $s_1 = ${D.s1.toFixed(4)}\,\mathrm{kJ/kg\,K}$. At $${Pc}\,\mathrm{MPa}$ with $s = s_1$: $h_2 = ${D.h2.toFixed(2)}\,\mathrm{kJ/kg}$. Saturated liquid at $${Pc}\,\mathrm{MPa}$: $h_3 = ${D.h3.toFixed(2)}\,\mathrm{kJ/kg}$.`;
    return {
      params: { Te, Pc, Qcap },
      intro: L`An ideal vapour-compression refrigeration cycle uses R134a with an evaporator temperature of $${Te}^\circ\mathrm{C}$ and a condenser pressure of $${Pc}\,\mathrm{MPa}$. Refrigerant leaves the evaporator as saturated vapour and the condenser as saturated liquid; the compressor is isentropic and the expansion valve is throttling. The cooling capacity is $${Qcap}\,\mathrm{kW}$. ${data}`,
      concept: 'Ideal vapour compression: 1→2 isentropic compression, 2→3 condensation, 3→4 throttling (h₄ = h₃), 4→1 evaporation. q_L = h₁ − h₄, w_in = h₂ − h₁, COP_R = q_L/w_in.',
      quantities: {
        qL: Q('the refrigerating effect per kg', qL, 'kJ/kg', { method: 'Throttling: h₄ = h₃; q_L = h₁ − h₄.', working: L`$h_4 = h_3 = ${D.h3.toFixed(2)}$`, steps: [L`$h_4 = h_3 = ${D.h3.toFixed(2)}\,\mathrm{kJ/kg}$ (throttling)`, L`$q_L = h_1 - h_4 = ${u(qL, 'kJ/kg', 4)}$`], distractors: [qH, D.h1 - 200, win] }),
        COP: Q('the coefficient of performance', COP, '', { method: L`$COP_R = (h_1 - h_4)/(h_2 - h_1)$.`, working: L`$q_L = ${fmt(qL, 4)}$, $w = ${fmt(win, 4)}$ kJ/kg`, steps: [L`$q_L = ${fmt(qL, 4)}$, $w_{in} = h_2 - h_1 = ${fmt(win, 4)}\,\mathrm{kJ/kg}$`, L`$COP_R = ${fmt(qL, 4)}/${fmt(win, 4)} = ${fmt(COP, 4)}$`], distractors: [qH / win, K(Te) / (K(D.Tc) - K(Te)), win / qL] }),
        md: Q('the refrigerant mass flow rate', md, 'kg/s', { method: 'Capacity ÷ refrigerating effect.', working: L`$\dot m = \dot Q_L/q_L$`, steps: [L`$\dot m = ${Qcap}/${fmt(qL, 4)} = ${u(md, 'kg/s', 4)}$`], distractors: [Qcap / qH, Qcap / win, md * 1000] }),
        Win: Q('the compressor power', Win, 'kW', { method: 'Mass flow × specific work, or capacity ÷ COP.', working: L`$\dot W = \dot Q_L/COP_R$`, steps: [L`$\dot W = \dot Q_L/COP_R = ${Qcap}/${fmt(COP, 4)} = ${u(Win, 'kW', 4)}$`], distractors: [Qcap * COP, Qcap / (COP + 1), (Qcap / qH) * win] }),
      },
      mcq: 'COP', short: 'Win', long: ['qL', 'COP', 'md', 'Win'],
      written: { prompt: 'Why is the expansion process modelled as h₄ = h₃, and why is it irreversible?', model: 'The expansion valve is a throttling device: adiabatic, no work, negligible KE/PE change, so the steady-flow energy equation gives h₄ = h₃. It is irreversible because the pressure drop occurs through uncontrolled, turbulent flow with no work extracted — entropy is generated (s₄ > s₃).', rubric: ['Throttling: q = 0, w = 0, ΔKE ≈ 0 ⇒ h constant', 'Unrestrained expansion / turbulence is irreversible', 'Entropy increases across the valve'] },
    };
  },
};

// ---------------------------------------------------------------- Heat transfer
const wallHeat = {
  id: 'thermo.heat-transfer.composite-wall', course: 'thermo', topic: 'heat-transfer', title: 'Conduction and convection through a composite wall',
  scenario(rng) {
    const A = rng.pick([5, 10, 12, 20]), L1 = rng.pick([0.1, 0.15, 0.2]), k1 = rng.pick([0.7, 1.0, 1.4]), L2 = rng.pick([0.05, 0.08, 0.1]), k2 = rng.pick([0.03, 0.04, 0.05]);
    const hi = rng.pick([8, 10]), ho = rng.pick([20, 25, 30]), Ti = rng.pick([20, 22, 24]), To = rng.pick([-5, 0, 5, 10]);
    const Ri = 1 / (hi * A), R1 = L1 / (k1 * A), R2 = L2 / (k2 * A), Ro = 1 / (ho * A), Rt = Ri + R1 + R2 + Ro;
    const q = (Ti - To) / Rt, Tsi = Ti - q * Ri, T12 = Tsi - q * R1, U = 1 / (Rt * A);
    const sR = L`R_{tot} = \dfrac{1}{h_iA} + \dfrac{L_1}{k_1A} + \dfrac{L_2}{k_2A} + \dfrac{1}{h_oA} = ${fmt(Ri, 4)} + ${fmt(R1, 4)} + ${fmt(R2, 4)} + ${fmt(Ro, 4)} = ${fmt(Rt, 4)}\,\mathrm{K/W}`;
    return {
      params: { A, L1, k1, L2, k2, hi, ho, Ti, To },
      intro: L`A $${A}\,\mathrm{m^2}$ wall consists of a $${fmt(L1 * 100, 6)}\,\mathrm{cm}$ layer of brick ($k = ${k1}\,\mathrm{W/m\,K}$) on the inside and a $${fmt(L2 * 100, 6)}\,\mathrm{cm}$ layer of insulation ($k = ${k2}\,\mathrm{W/m\,K}$) on the outside. Inside air is at $${Ti}^\circ\mathrm{C}$ ($h_i = ${hi}\,\mathrm{W/m^2K}$) and outside air at $${To}^\circ\mathrm{C}$ ($h_o = ${ho}\,\mathrm{W/m^2K}$). Assume steady one-dimensional conduction.`,
      concept: 'Thermal resistance network: conduction R = L/(kA), convection R = 1/(hA); resistances in series add, and q = ΔT_overall/R_total. Temperature drop across each layer = q × its resistance.',
      quantities: {
        q: Q('the rate of heat loss through the wall', q, 'W', { method: 'Add the four series resistances; q = (T_i − T_o)/R_tot.', working: `$${sR}$`, steps: [`$${sR}$`, L`$q = \dfrac{${Ti} - (${To})}{${fmt(Rt, 4)}} = ${u(q, 'W', 4)}$`], distractors: [(Ti - To) / (R1 + R2), (Ti - To) / Rt / A, (Ti - To) * (1 / Ri + 1 / R1 + 1 / R2 + 1 / Ro) / 100] }),
        Tsi: Q('the inner surface temperature of the brick', Tsi, '°C', { method: L`$T_{s,i} = T_i - qR_i$.`, working: `$${sR}$`, steps: [`$${sR}$`, L`$q = ${fmt(q, 4)}\,\mathrm{W}$`, L`$T_{s,i} = ${Ti} - ${fmt(q, 4)}\times${fmt(Ri, 4)} = ${u(Tsi, '^\\circ C', 4)}$`], distractors: [Ti, T12, Ti - q * Ro] }),
        T12: Q('the temperature at the brick–insulation interface', T12, '°C', { method: 'Subtract the drops across the inside film and the brick.', working: `$${sR}$`, steps: [`$${sR}$`, L`$T_{12} = T_i - q(R_i + R_1) = ${Ti} - ${fmt(q, 4)}(${fmt(Ri + R1, 4)}) = ${u(T12, '^\\circ C', 4)}$`], distractors: [Tsi, To + q * R2, (Ti + To) / 2] }),
        U: Q('the overall heat transfer coefficient U', U, 'W/m²K', { method: L`$U = 1/(R_{tot}A)$.`, working: `$${sR}$`, steps: [`$${sR}$`, L`$U = \dfrac{1}{${fmt(Rt, 4)}\times${A}} = ${u(U, 'W/m^2K', 4)}$`], distractors: [1 / Rt, U * A * A, k2 / L2] }),
      },
      mcq: 'U', short: 'q', long: ['q', 'Tsi', 'T12', 'U'],
    };
  },
};

export const THERMO_GENERATORS = [idealGas, polytropic, openSystems, secondLaw, carnot, entropy, brayton, rankine, tables, refrigeration, wallHeat];
