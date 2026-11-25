// ENGN1218/2218 Electronics generators. Every numeric answer is computed here from the
// randomised params; tests/py/verify_electronics.py recomputes them independently (MNA / ODE / complex).
import { L, fmt, eng, u, ue, par, e12, sig, deg } from './util.js';
import * as F from '../figures/circuit.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });
const kOhm = (r) => r / 1e3;

// ---------------------------------------------------------------- KVL/KCL
const seriesParallel = {
  id: 'elec.kvl.series-parallel', course: 'elec', topic: 'kvl-kcl', title: 'Series–parallel resistor network',
  scenario(rng) {
    const Vs = rng.pick([5, 9, 10, 12, 15, 24]);
    const R1 = e12(rng, [1e3]), R2 = e12(rng, [1e3, 1e4]), R3 = e12(rng, [1e3, 1e4]);
    const Rp = par(R2, R3), Req = R1 + Rp, I = Vs / Req, Vp = I * Rp, I2 = Vp / R2, I3 = Vp / R3, P = Vs * I;
    const figure = F.svg(500, 200,
      F.vsource(40, 160, 40, 40, `V_s = ${Vs} V`, -1) + F.wire([40, 40], [110, 40]) + F.resistor(110, 40, 210, 40, `R_1 = ${eng(R1, 'Ω')}`) +
      F.wire([210, 40], [420, 40]) + F.resistor(270, 40, 270, 160, `R_2 = ${eng(R2, 'Ω')}`) + F.resistor(420, 40, 420, 160, `R_3 = ${eng(R3, 'Ω')}`) +
      F.wire([40, 160], [420, 160]) + F.dot(270, 40) + F.dot(270, 160) + F.text(270, 22, 'node a'), 'Source Vs in series with R1, feeding R2 parallel with R3');
    const s = {
      Req: L`R_{eq} = R_1 + R_2\parallel R_3 = ${u(kOhm(R1), 'k\\Omega')} + ${u(kOhm(Rp), 'k\\Omega')} = ${u(kOhm(Req), 'k\\Omega')}`,
      I: L`I = \dfrac{V_s}{R_{eq}} = \dfrac{${Vs}}{${fmt(Req, 4)}} = ${u(I * 1e3, 'mA')}`,
      Vp: L`V_a = I\,(R_2\parallel R_3) = (${fmt(I * 1e3, 4)}\,\mathrm{mA})(${fmt(kOhm(Rp), 4)}\,\mathrm{k\Omega}) = ${u(Vp, 'V')}`,
    };
    return {
      params: { Vs, R1, R2, R3 },
      intro: L`In the circuit shown, $V_s = ${Vs}\,\mathrm{V}$, $R_1 = ${u(kOhm(R1), 'k\\Omega')}$, $R_2 = ${u(kOhm(R2), 'k\\Omega')}$ and $R_3 = ${u(kOhm(R3), 'k\\Omega')}$.`,
      figure,
      concept: 'KVL: voltages around any closed loop sum to zero. KCL: currents into a node equal currents out. Resistors in parallel share the same voltage; resistors in series carry the same current.',
      quantities: {
        Req: Q('the equivalent resistance seen by the source', kOhm(Req), 'kΩ', {
          method: L`Combine $R_2$ and $R_3$ in parallel first, then add $R_1$ in series.`,
          working: L`$R_2\parallel R_3 = ${u(kOhm(Rp), 'k\\Omega', 4)}$, so $R_{eq} = R_1 + ${fmt(kOhm(Rp), 4)}\,\mathrm{k\Omega}$.`,
          steps: [`$${L`R_2 \parallel R_3 = \frac{R_2R_3}{R_2+R_3} = ${u(kOhm(Rp), 'k\\Omega', 4)}`}$`, `$${s.Req}$`],
          distractors: [kOhm(R1 + R2 + R3), kOhm(par(R1, R2, R3)), kOhm(R1 + R2), kOhm(Rp)],
        }),
        I: Q('the current supplied by the source', I * 1e3, 'mA', {
          method: 'Find the equivalent resistance seen by the source, then apply Ohm\'s law.',
          working: L`$R_{eq} = ${u(kOhm(Req), 'k\\Omega', 4)}$, so $I = V_s/R_{eq}$.`,
          steps: [`$${s.Req}$`, `$${s.I}$`],
          distractors: [Vs / (R1 + R2 + R3) * 1e3, Vs / R1 * 1e3, I2 * 1e3, I3 * 1e3],
        }),
        Vp: Q(L`the voltage across $R_2$`, Vp, 'V', {
          method: L`Find the source current, then the voltage across the parallel pair $R_2\parallel R_3$ (or use a voltage divider between $R_1$ and $R_2\parallel R_3$).`,
          working: L`Voltage divider: $V_a = V_s\dfrac{R_2\parallel R_3}{R_1 + R_2\parallel R_3} = ${Vs}\times\dfrac{${fmt(kOhm(Rp), 4)}}{${fmt(kOhm(Req), 4)}}$.`,
          steps: [`$${s.Req}$`, `$${s.I}$`, `$${s.Vp}$`],
          distractors: [Vs * R2 / (R1 + R2), Vs - Vp, I * R2, Vs / 2],
        }),
        I2: Q(L`the current through $R_2$`, I2 * 1e3, 'mA', {
          method: L`Find the voltage across the parallel pair, then $I_2 = V_a/R_2$ (or use a current divider).`,
          working: L`$V_a = ${u(Vp, 'V', 4)}$, so $I_2 = V_a / R_2 = ${fmt(Vp, 4)}/${fmt(kOhm(R2))}\,\mathrm{k\Omega}$.`,
          steps: [`$${s.Req}$`, `$${s.I}$`, `$${s.Vp}$`, L`$I_2 = V_a/R_2 = ${u(I2 * 1e3, 'mA')}$`],
          distractors: [I * 1e3, I3 * 1e3, Vs / R2 * 1e3, I * 1e3 / 2],
        }),
        I3: Q(L`the current through $R_3$`, I3 * 1e3, 'mA', {
          method: L`Use the current divider: $I_3 = I\,\dfrac{R_2}{R_2+R_3}$.`,
          working: L`$I_3 = ${fmt(I * 1e3, 4)}\times\dfrac{${fmt(kOhm(R2))}}{${fmt(kOhm(R2))}+${fmt(kOhm(R3))}}\,\mathrm{mA}$.`,
          steps: [L`$I_3 = I\,\dfrac{R_2}{R_2+R_3} = ${fmt(I * 1e3, 4)}\times\dfrac{${fmt(kOhm(R2))}}{${fmt(kOhm(R2 + R3))}} = ${u(I3 * 1e3, 'mA')}$`],
          distractors: [I2 * 1e3, I * 1e3, Vs / R3 * 1e3],
        }),
        P: Q('the power delivered by the source', P * 1e3, 'mW', {
          method: L`$P = V_s I$.`,
          working: L`$P = ${Vs}\times ${fmt(I * 1e3, 4)}\,\mathrm{mA}$.`,
          steps: [L`$P = V_s I = ${Vs}\,\mathrm{V}\times${fmt(I * 1e3, 4)}\,\mathrm{mA} = ${u(P * 1e3, 'mW')}$`],
          distractors: [I * I * R1 * 1e3, Vs * Vs / R1 * 1e3, Vs * I2 * 1e3],
        }),
      },
      mcq: 'I2', short: 'Vp', long: ['Req', 'I', 'I3', 'P'],
      written: {
        prompt: 'Show that your currents satisfy KCL at node a, and that the voltages around the loop containing the source, R₁ and R₂ satisfy KVL.',
        hint: 'Write I = I₂ + I₃ at node a, and V_s − V_{R1} − V_a = 0 around the loop.',
        model: L`KCL at node a: current in $= I = ${u(I * 1e3, 'mA', 4)}$; currents out $= I_2 + I_3 = ${fmt(I2 * 1e3, 4)} + ${fmt(I3 * 1e3, 4)} = ${u((I2 + I3) * 1e3, 'mA', 4)}$ ✓. ` +
          L`KVL: $V_s - IR_1 - V_a = ${Vs} - ${fmt(I * R1, 4)} - ${fmt(Vp, 4)} = 0$ ✓.`,
        rubric: ['States KCL at node a as I = I₂ + I₃', 'Substitutes values and shows they agree (to rounding)', 'Writes KVL for the loop V_s − IR₁ − V_a = 0', 'Substitutes values and shows the sum is zero'],
      },
    };
  },
};

// ---------------------------------------------------------------- Nodal analysis
const twoNode = {
  id: 'elec.nodal.two-node', course: 'elec', topic: 'nodal-mesh', title: 'Two-node nodal analysis',
  scenario(rng) {
    const Vs = rng.pick([6, 9, 10, 12, 15, 20]);
    const Is = rng.pick([1, 2, 3, 4, 5]) * 1e-3;
    const R1 = e12(rng, [1e3]), R2 = e12(rng, [1e3]), R3 = e12(rng, [1e3]), R4 = e12(rng, [1e3]);
    const G1 = 1 / R1, G2 = 1 / R2, G3 = 1 / R3, G4 = 1 / R4;
    // [G1+G2+G3, -G3; -G3, G3+G4] [Va; Vb] = [G1 Vs; Is]
    const a11 = G1 + G2 + G3, a12 = -G3, a22 = G3 + G4, b1 = G1 * Vs, b2 = Is;
    const det = a11 * a22 - a12 * a12;
    const Va = (b1 * a22 - a12 * b2) / det, Vb = (a11 * b2 - a12 * b1) / det;
    const I3 = (Va - Vb) / R3, P2 = (Va * Va) / R2;
    const k = (r) => `${eng(r, 'Ω')}`;
    const figure = F.svg(600, 210,
      F.vsource(40, 170, 40, 40, `V_s = ${Vs} V`, -1) + F.wire([40, 40], [80, 40]) + F.resistor(80, 40, 180, 40, `R_1 = ${k(R1)}`) +
      F.wire([180, 40], [220, 40]) + F.resistor(220, 40, 320, 40, `R_3 = ${k(R3)}`) + F.wire([320, 40], [530, 40]) +
      F.resistor(200, 40, 200, 170, `R_2 = ${k(R2)}`, -1) + F.resistor(360, 40, 360, 170, `R_4 = ${k(R4)}`, 1) +
      F.isource(530, 170, 530, 40, `I_s = ${fmt(Is * 1e3, 6)} mA`, 1) + F.wire([40, 170], [530, 170]) +
      F.dot(200, 40) + F.dot(360, 40) + F.dot(200, 170) + F.dot(360, 170) + F.text(200, 22, 'a') + F.text(360, 22, 'b') + F.ground(255, 170),
      'Two-node circuit with voltage source, four resistors and a current source');
    const eqA = L`\frac{V_a - ${Vs}}{${fmt(kOhm(R1))}} + \frac{V_a}{${fmt(kOhm(R2))}} + \frac{V_a - V_b}{${fmt(kOhm(R3))}} = 0`;
    const eqB = L`\frac{V_b - V_a}{${fmt(kOhm(R3))}} + \frac{V_b}{${fmt(kOhm(R4))}} = ${fmt(Is * 1e3)}`;
    const solveSteps = [
      L`Take the bottom node as ground and write KCL (currents leaving positive, resistances in k$\Omega$, currents in mA):`,
      `$${eqA}$`, `$${eqB}$`,
      L`In matrix form: $\begin{bmatrix} ${fmt(a11 * 1e3, 4)} & ${fmt(a12 * 1e3, 4)} \\ ${fmt(a12 * 1e3, 4)} & ${fmt(a22 * 1e3, 4)}\end{bmatrix}\begin{bmatrix}V_a\\V_b\end{bmatrix} = \begin{bmatrix}${fmt(b1 * 1e3, 4)}\\${fmt(b2 * 1e3, 4)}\end{bmatrix}$`,
      L`Solving: $V_a = ${u(Va, 'V', 4)}$, $V_b = ${u(Vb, 'V', 4)}$.`,
    ];
    return {
      params: { Vs, Is, R1, R2, R3, R4 },
      intro: L`In the circuit shown, $V_s = ${Vs}\,\mathrm{V}$, $I_s = ${u(Is * 1e3, 'mA')}$ (flowing up into node b), $R_1 = ${u(kOhm(R1), 'k\\Omega')}$, $R_2 = ${u(kOhm(R2), 'k\\Omega')}$, $R_3 = ${u(kOhm(R3), 'k\\Omega')}$ and $R_4 = ${u(kOhm(R4), 'k\\Omega')}$. Node voltages are measured relative to the bottom (ground) node.`,
      figure,
      concept: 'Nodal analysis: choose a ground node, label the unknown node voltages, and write KCL at each non-ground node with every branch current expressed via Ohm\'s law in terms of node voltages.',
      quantities: {
        Va: Q('the node voltage $V_a$', Va, 'V', {
          method: 'Write KCL at nodes a and b (two equations, two unknowns) and solve simultaneously.',
          working: `$${eqA}$ and $${eqB}$ (k$\\Omega$, mA). Solve the 2×2 system.`,
          steps: solveSteps,
          distractors: [Vs * R2 / (R1 + R2), Vb, Vs * par(R2, R3 + R4) / (R1 + par(R2, R3 + R4)), Va + Is * R2],
        }),
        Vb: Q('the node voltage $V_b$', Vb, 'V', {
          method: 'Write KCL at nodes a and b and solve the two simultaneous equations.',
          working: `$${eqA}$ and $${eqB}$ (k$\\Omega$, mA).`,
          steps: solveSteps,
          distractors: [Va, Is * R4, Va * R4 / (R3 + R4), Vb - Is * R4],
        }),
        I3: Q(L`the current through $R_3$ from a to b (negative if it actually flows from b to a)`, I3 * 1e3, 'mA', {
          absTol: 0.01,
          prompt: L`find the current in $R_3$, taking the direction from a to b as positive`,
          method: L`Once $V_a$ and $V_b$ are known, $I_{ab} = (V_a - V_b)/R_3$.`,
          working: L`$V_a = ${u(Va, 'V', 4)}$, $V_b = ${u(Vb, 'V', 4)}$, so $I_{ab} = (${fmt(Va, 4)} - ${fmt(Vb, 4)})/${fmt(kOhm(R3))}\,\mathrm{k\Omega}$.`,
          steps: [...solveSteps, L`$I_{ab} = \dfrac{V_a - V_b}{R_3} = \dfrac{${fmt(Va, 4)} - ${fmt(Vb, 4)}}{${fmt(kOhm(R3))}} = ${u(I3 * 1e3, 'mA')}$`],
          distractors: [-I3 * 1e3, Va / R3 * 1e3, Is * 1e3, (Va + Vb) / R3 * 1e3],
        }),
        P2: Q(L`the power absorbed by $R_2$`, P2 * 1e3, 'mW', {
          method: L`$P = V_a^2/R_2$ once $V_a$ is known.`,
          working: L`$P = ${fmt(Va, 4)}^2/${fmt(R2)}\,\Omega$.`,
          steps: [L`$V_a = ${u(Va, 'V', 4)}$ (from the nodal solution).`, L`$P_{R_2} = V_a^2/R_2 = ${fmt(Va, 4)}^2/${fmt(R2)} = ${u(P2 * 1e3, 'mW')}$`],
          distractors: [Va * Va / R1 * 1e3, Vs * Vs / R2 * 1e3],
        }),
      },
      mcq: 'Va', short: 'Vb', long: ['Va', 'Vb', 'I3', 'P2'],
    };
  },
};

// ---------------------------------------------------------------- Thévenin/Norton
const thevenin = {
  id: 'elec.thevenin.divider', course: 'elec', topic: 'thevenin', title: 'Thévenin equivalent of a divider network',
  scenario(rng) {
    const Vs = rng.pick([10, 12, 15, 20, 24, 30]);
    const R1 = e12(rng, [1e3]), R2 = e12(rng, [1e3]), R3 = e12(rng, [1e3]), RL = e12(rng, [1e3]);
    const Vth = (Vs * R2) / (R1 + R2), Rth = par(R1, R2) + R3, IN = Vth / Rth, IL = Vth / (Rth + RL), Pmax = (Vth * Vth) / (4 * Rth);
    const figure = F.svg(500, 200,
      F.vsource(40, 160, 40, 40, `V_s = ${Vs} V`, -1) + F.wire([40, 40], [80, 40]) + F.resistor(80, 40, 180, 40, `R_1 = ${eng(R1, 'Ω')}`) +
      F.wire([180, 40], [250, 40]) + F.resistor(220, 40, 220, 160, `R_2 = ${eng(R2, 'Ω')}`, -1) + F.resistor(250, 40, 360, 40, `R_3 = ${eng(R3, 'Ω')}`) +
      F.wire([360, 40], [420, 40]) + F.wire([40, 160], [420, 160]) + F.terminal(420, 40) + F.terminal(420, 160) +
      F.dot(220, 40) + F.dot(220, 160) + F.text(440, 40, 'x', 'start') + F.text(440, 160, 'y', 'start'),
      'Source with R1, shunt R2 and series R3 feeding output terminals x–y');
    const sV = L`V_{th} = V_s\dfrac{R_2}{R_1+R_2} = ${Vs}\times\dfrac{${fmt(kOhm(R2))}}{${fmt(kOhm(R1))}+${fmt(kOhm(R2))}} = ${u(Vth, 'V', 4)}`;
    const sR = L`R_{th} = (R_1\parallel R_2) + R_3 = ${fmt(kOhm(par(R1, R2)), 4)} + ${fmt(kOhm(R3))} = ${u(kOhm(Rth), 'k\\Omega', 4)}`;
    return {
      params: { Vs, R1, R2, R3, RL },
      intro: L`For the network shown, $V_s = ${Vs}\,\mathrm{V}$, $R_1 = ${u(kOhm(R1), 'k\\Omega')}$, $R_2 = ${u(kOhm(R2), 'k\\Omega')}$ and $R_3 = ${u(kOhm(R3), 'k\\Omega')}$. A load $R_L = ${u(kOhm(RL), 'k\\Omega')}$ may be connected across terminals x–y.`,
      figure,
      concept: 'Any linear two-terminal network can be replaced by a voltage source V_th (the open-circuit voltage) in series with R_th (the resistance seen at the terminals with independent sources turned off). Norton: I_N = V_th/R_th in parallel with R_th.',
      quantities: {
        Vth: Q('the Thévenin (open-circuit) voltage at x–y', Vth, 'V', {
          method: L`With x–y open, no current flows in $R_3$, so $V_{xy}$ equals the voltage across $R_2$ (a voltage divider).`,
          working: `$${sV.replace(/ = [^=]*$/, '')}$`,
          steps: ['With x–y open, no current flows in R₃, so there is no voltage drop across it.', `$${sV}$`],
          distractors: [Vs * R1 / (R1 + R2), Vs, Vs * R2 / (R1 + R2 + R3), Vs * (R2 + R3) / (R1 + R2 + R3)],
        }),
        Rth: Q('the Thévenin resistance seen at x–y', kOhm(Rth), 'kΩ', {
          method: 'Replace the voltage source by a short circuit and find the resistance looking into x–y.',
          working: L`With $V_s$ shorted, $R_1$ and $R_2$ are in parallel, and this combination is in series with $R_3$.`,
          steps: [L`Short the voltage source: $R_1\parallel R_2 = \dfrac{R_1R_2}{R_1+R_2} = ${u(kOhm(par(R1, R2)), 'k\\Omega', 4)}$`, `$${sR}$`],
          distractors: [kOhm(R1 + R2 + R3), kOhm(par(R1 + R3, R2)), kOhm(par(R1, R2, R3)), kOhm(R3)],
        }),
        IN: Q('the Norton current (short-circuit current at x–y)', IN * 1e3, 'mA', {
          method: L`$I_N = V_{th}/R_{th}$.`,
          working: L`$I_N = ${fmt(Vth, 4)}/${fmt(kOhm(Rth), 4)}\,\mathrm{k\Omega}$.`,
          steps: [`$${sV}$`, `$${sR}$`, L`$I_N = V_{th}/R_{th} = ${u(IN * 1e3, 'mA')}$`],
          distractors: [Vs / R1 * 1e3, Vth / R3 * 1e3, Vs / Rth * 1e3],
        }),
        IL: Q(L`the current through the load $R_L$`, IL * 1e3, 'mA', {
          method: L`Find $V_{th}$ and $R_{th}$, then $I_L = V_{th}/(R_{th}+R_L)$.`,
          working: L`$V_{th} = ${u(Vth, 'V', 4)}$, $R_{th} = ${u(kOhm(Rth), 'k\\Omega', 4)}$, so $I_L = ${fmt(Vth, 4)}/(${fmt(kOhm(Rth), 4)} + ${fmt(kOhm(RL))})\,\mathrm{mA}$.`,
          steps: [`$${sV}$`, `$${sR}$`, L`$I_L = \dfrac{V_{th}}{R_{th}+R_L} = \dfrac{${fmt(Vth, 4)}}{${fmt(kOhm(Rth), 4)}+${fmt(kOhm(RL))}} = ${u(IL * 1e3, 'mA')}$`],
          distractors: [Vth / RL * 1e3, Vs / (R1 + R3 + RL) * 1e3, IN * 1e3, Vth / (R3 + RL) * 1e3],
        }),
        Pmax: Q('the maximum power that can be delivered to a load at x–y (with the load chosen for maximum power transfer)', Pmax * 1e3, 'mW', {
          prompt: 'find the maximum power that can be delivered to a load across x–y, if the load resistance is chosen for maximum power transfer',
          method: L`Maximum power transfer occurs when $R_L = R_{th}$; then $P_{max} = V_{th}^2/(4R_{th})$.`,
          working: L`$P_{max} = ${fmt(Vth, 4)}^2/(4\times${fmt(Rth, 4)}\,\Omega)$.`,
          steps: [L`Set $R_L = R_{th} = ${u(kOhm(Rth), 'k\\Omega', 4)}$.`, L`$P_{max} = \dfrac{V_{th}^2}{4R_{th}} = \dfrac{${fmt(Vth, 4)}^2}{4\times ${fmt(Rth, 4)}} = ${u(Pmax * 1e3, 'mW')}$`],
          distractors: [Vth * Vth / Rth * 1e3, Vth * Vth / (2 * Rth) * 1e3],
        }),
      },
      mcq: 'Rth', short: 'IL', long: ['Vth', 'Rth', 'IL', 'Pmax'],
    };
  },
};

// ---------------------------------------------------------------- RC / RL transients
const transients = {
  id: 'elec.transients.first-order', course: 'elec', topic: 'transients', title: 'First-order RC/RL step response',
  scenario(rng) {
    const Vs = rng.pick([5, 9, 10, 12, 15, 20]);
    const R = e12(rng, [1e3]);
    if (rng.chance(0.5)) {
      // RC charging from V0
      const C = rng.pick([1, 2.2, 4.7, 10, 22, 47]) * 1e-6;
      const V0 = rng.chance(0.5) ? 0 : sig(Vs * rng.pick([0.2, 0.25, 0.4]), 2);
      const tau = R * C;
      const t1 = sig(tau * rng.pick([0.5, 1, 1.5, 2, 3]), 2);
      const vC1 = Vs + (V0 - Vs) * Math.exp(-t1 / tau);
      const i0 = (Vs - V0) / R;
      const Vx = sig(V0 + (Vs - V0) * rng.pick([0.5, 0.6, 0.75, 0.8, 0.9]), 3);
      const tx = tau * Math.log((Vs - V0) / (Vs - Vx));
      const figure = F.svg(420, 190,
        F.vsource(40, 150, 40, 40, `V_s = ${Vs} V`, -1) + F.wire([40, 40], [70, 40]) + F.switchClose(70, 40, 140, 40) +
        F.wire([140, 40], [170, 40]) + F.resistor(170, 40, 270, 40, `R = ${eng(R, 'Ω')}`) + F.wire([270, 40], [330, 40]) +
        F.capacitor(330, 40, 330, 150, `C = ${eng(C, 'F')}`) + F.wire([40, 150], [330, 150]) + F.text(355, 72, 'v_C', 'start'),
        'Voltage source, switch closing at t = 0, series resistor and capacitor');
      const vExpr = L`v_C(t) = V_s + (V_0 - V_s)e^{-t/\tau} = ${Vs} ${V0 - Vs < 0 ? '-' : '+'} ${fmt(Math.abs(V0 - Vs))}e^{-t/${fmt(tau * 1e3, 4)}\,\mathrm{ms}}`;
      const sTau = L`\tau = RC = ${fmt(R)}\,\Omega \times ${fmt(C * 1e6)}\,\mu\mathrm{F} = ${u(tau * 1e3, 'ms', 4)}`;
      return {
        params: { variant: 'RC', Vs, R, C, V0, t1, Vx },
        intro: L`In the circuit shown, $V_s = ${Vs}\,\mathrm{V}$, $R = ${u(kOhm(R), 'k\\Omega')}$ and $C = ${u(C * 1e6, '\\mu F')}$. The capacitor voltage is $v_C(0^-) = ${V0}\,\mathrm{V}$ just before the switch closes at $t = 0$.`,
        figure,
        concept: 'A first-order circuit relaxes exponentially from its initial value to its final value: x(t) = x(∞) + [x(0⁺) − x(∞)]e^{−t/τ}. For an RC circuit τ = RC, and the capacitor voltage cannot change instantaneously.',
        quantities: {
          tau: Q('the time constant τ', tau * 1e3, 'ms', {
            method: L`For a series RC circuit, $\tau = RC$.`, working: `$${sTau}$`, steps: [`$${sTau}$`],
            distractors: [R * C * 1e6, 1e3 / (R * C) / 1e3, R * C * 1e3 * 2 * Math.PI],
          }),
          vC1: Q(L`the capacitor voltage at $t = ${u(t1 * 1e3, 'ms')}$`, vC1, 'V', {
            method: L`Use $v_C(t) = v_C(\infty) + [v_C(0^+) - v_C(\infty)]e^{-t/\tau}$ with $v_C(0^+) = ${V0}\,\mathrm{V}$ and $v_C(\infty) = V_s$.`,
            working: `$${vExpr}$, evaluate at $t = ${fmt(t1 * 1e3)}$ ms.`,
            steps: [`$${sTau}$`, L`$v_C(0^+) = v_C(0^-) = ${V0}\,\mathrm{V}$, $v_C(\infty) = ${Vs}\,\mathrm{V}$`, `$${vExpr}$`,
              L`$v_C(${fmt(t1 * 1e3)}\,\mathrm{ms}) = ${Vs} ${V0 - Vs < 0 ? '-' : '+'} ${fmt(Math.abs(V0 - Vs))}e^{-${fmt(t1 / tau, 4)}} = ${u(vC1, 'V')}$`],
            distractors: [Vs * Math.exp(-t1 / tau), Vs * (1 - Math.exp(-t1 / tau)), V0 + (Vs - V0) * Math.exp(-t1 / tau), Vs * (1 - Math.exp(-tau / t1))],
          }),
          i0: Q(L`the current $i(0^+)$ just after the switch closes`, i0 * 1e3, 'mA', {
            method: L`At $t = 0^+$ the capacitor voltage is still $v_C(0^-)$, so the resistor sees $V_s - v_C(0^+)$.`,
            working: L`$i(0^+) = (${Vs} - ${V0})/${fmt(kOhm(R))}\,\mathrm{k\Omega}$.`,
            steps: [L`$i(0^+) = \dfrac{V_s - v_C(0^+)}{R} = \dfrac{${Vs} - ${V0}}{${fmt(kOhm(R))}\,\mathrm{k\Omega}} = ${u(i0 * 1e3, 'mA')}$`],
            distractors: [Vs / R * 1e3 * (V0 ? 1 : 0.5), 0.632 * i0 * 1e3, (Vs + V0) / R * 1e3],
          }),
          tx: Q(L`the time at which $v_C$ reaches $${Vx}\,\mathrm{V}$`, tx * 1e3, 'ms', {
            method: L`Set $v_C(t) = ${Vx}$ in the exponential response and solve for $t$ with a natural log.`,
            working: L`$${Vx} = ${Vs} + (${V0} - ${Vs})e^{-t/\tau} \Rightarrow t = \tau\ln\dfrac{V_s - V_0}{V_s - ${Vx}}$.`,
            steps: [`$${sTau}$`, L`$t = \tau\ln\dfrac{V_s - V_0}{V_s - ${Vx}} = ${fmt(tau * 1e3, 4)}\ln\dfrac{${fmt(Vs - V0)}}{${fmt(Vs - Vx)}} = ${u(tx * 1e3, 'ms')}$`],
            distractors: [tau * 1e3 * Math.log(Vs / Vx), tau * 1e3 * (Vx - V0) / (Vs - V0), tau * 1e3 * Math.log((Vs - V0) / (Vs - Vx)) / Math.LN10],
          }),
        },
        mcq: 'vC1', short: 'tx', long: ['tau', 'i0', 'vC1', 'tx'],
      };
    }
    // RL energising from zero current
    const Lh = rng.pick([10, 22, 47, 100, 220, 470]) * 1e-3;
    const Rl = sig(R / 10, 2); // 100 Ω – 820 Ω for sensible time constants
    const tau = Lh / Rl;
    const t1 = sig(tau * rng.pick([0.5, 1, 1.5, 2, 3]), 2);
    const iinf = Vs / Rl, i1 = iinf * (1 - Math.exp(-t1 / tau)), vL1 = Vs * Math.exp(-t1 / tau);
    const ix = sig(iinf * rng.pick([0.5, 0.6, 0.75, 0.8, 0.9]), 3);
    const tx = tau * Math.log(iinf / (iinf - ix));
    const figure = F.svg(420, 190,
      F.vsource(40, 150, 40, 40, `V_s = ${Vs} V`, -1) + F.wire([40, 40], [70, 40]) + F.switchClose(70, 40, 140, 40) +
      F.wire([140, 40], [170, 40]) + F.resistor(170, 40, 270, 40, `R = ${eng(Rl, 'Ω')}`) + F.wire([270, 40], [330, 40]) +
      F.inductor(330, 40, 330, 150, `L = ${eng(Lh, 'H')}`) + F.wire([40, 150], [330, 150]),
      'Voltage source, switch closing at t = 0, series resistor and inductor');
    const sTau = L`\tau = L/R = ${fmt(Lh * 1e3)}\,\mathrm{mH}/${fmt(Rl)}\,\Omega = ${u(tau * 1e3, 'ms', 4)}`;
    const iExpr = L`i(t) = \dfrac{V_s}{R}\left(1 - e^{-t/\tau}\right) = ${fmt(iinf * 1e3, 4)}\left(1 - e^{-t/${fmt(tau * 1e3, 4)}\,\mathrm{ms}}\right)\,\mathrm{mA}`;
    return {
      params: { variant: 'RL', Vs, R: Rl, L: Lh, t1, ix },
      intro: L`In the circuit shown, $V_s = ${Vs}\,\mathrm{V}$, $R = ${u(Rl, '\\Omega')}$ and $L = ${u(Lh * 1e3, 'mH')}$. The inductor carries no current before the switch closes at $t = 0$.`,
      figure,
      concept: 'A first-order circuit relaxes exponentially from its initial value to its final value: x(t) = x(∞) + [x(0⁺) − x(∞)]e^{−t/τ}. For an RL circuit τ = L/R, and the inductor current cannot change instantaneously.',
      quantities: {
        tau: Q('the time constant τ', tau * 1e3, 'ms', {
          method: L`For a series RL circuit, $\tau = L/R$.`, working: `$${sTau}$`, steps: [`$${sTau}$`],
          distractors: [Rl * Lh * 1e3, Rl / Lh, (Lh / Rl) * 1e3 * 2 * Math.PI],
        }),
        iinf: Q('the final (steady-state) current', iinf * 1e3, 'mA', {
          method: 'In DC steady state the inductor behaves as a short circuit.', working: L`$i(\infty) = V_s/R = ${Vs}/${fmt(Rl)}$.`,
          steps: [L`$i(\infty) = V_s/R = ${Vs}/${fmt(Rl)} = ${u(iinf * 1e3, 'mA')}$`], distractors: [0.632 * iinf * 1e3, Vs / Lh, iinf * 1e3 / 2],
        }),
        i1: Q(L`the inductor current at $t = ${u(t1 * 1e3, 'ms')}$`, i1 * 1e3, 'mA', {
          method: L`Use $i(t) = i(\infty)\left(1 - e^{-t/\tau}\right)$ since $i(0^+) = 0$.`,
          working: `$${iExpr}$, evaluate at $t = ${fmt(t1 * 1e3)}$ ms.`,
          steps: [`$${sTau}$`, `$${iExpr}$`, L`$i(${fmt(t1 * 1e3)}\,\mathrm{ms}) = ${fmt(iinf * 1e3, 4)}(1 - e^{-${fmt(t1 / tau, 4)}}) = ${u(i1 * 1e3, 'mA')}$`],
          distractors: [iinf * Math.exp(-t1 / tau) * 1e3, iinf * 1e3, iinf * (1 - Math.exp(-tau / t1)) * 1e3],
        }),
        vL1: Q(L`the inductor voltage at $t = ${u(t1 * 1e3, 'ms')}$`, vL1, 'V', {
          method: L`$v_L = V_s - iR$, or equivalently $v_L(t) = V_s e^{-t/\tau}$.`,
          working: L`$v_L = ${Vs}e^{-${fmt(t1 / tau, 4)}}$.`,
          steps: [`$${sTau}$`, L`$v_L(t) = V_s e^{-t/\tau} \Rightarrow v_L(${fmt(t1 * 1e3)}\,\mathrm{ms}) = ${Vs}e^{-${fmt(t1 / tau, 4)}} = ${u(vL1, 'V')}$`],
          distractors: [Vs * (1 - Math.exp(-t1 / tau)), Vs, Vs * Math.exp(-tau / t1)],
        }),
        tx: Q(L`the time at which the current reaches $${fmt(ix * 1e3)}\,\mathrm{mA}$`, tx * 1e3, 'ms', {
          method: L`Set $i(t) = ${fmt(ix * 1e3)}\,\mathrm{mA}$ and solve $1 - e^{-t/\tau} = i/i(\infty)$ for $t$.`,
          working: L`$t = \tau\ln\dfrac{i(\infty)}{i(\infty) - i} = ${fmt(tau * 1e3, 4)}\ln\dfrac{${fmt(iinf * 1e3, 4)}}{${fmt((iinf - ix) * 1e3, 4)}}$.`,
          steps: [`$${sTau}$`, L`$i(\infty) = ${u(iinf * 1e3, 'mA', 4)}$`, L`$t = \tau\ln\dfrac{i(\infty)}{i(\infty) - i} = ${u(tx * 1e3, 'ms')}$`],
          distractors: [tau * 1e3 * Math.log(iinf / ix), tau * 1e3 * ix / iinf, tau * 1e3 * Math.log(iinf / (iinf - ix)) / Math.LN10],
        }),
      },
      mcq: 'i1', short: 'tx', long: ['tau', 'iinf', 'i1', 'vL1'],
    };
  },
};

// ---------------------------------------------------------------- AC phasors
const seriesRLC = {
  id: 'elec.phasors.series-rlc', course: 'elec', topic: 'phasors', title: 'Series RLC impedance and phasor current',
  scenario(rng) {
    const f = rng.pick([50, 60, 100, 200, 500, 1000]);
    const w = 2 * Math.PI * f;
    const Vm = rng.pick([10, 12, 20, 24, 50, 100]);
    const R = rng.pick([10, 15, 22, 33, 47, 68, 100]);
    // pick L and C so that XL and XC are each in roughly [0.3R, 3R] and not equal
    let Lh, C, XL, XC;
    do {
      XL = R * rng.pick([0.4, 0.6, 0.8, 1.2, 1.5, 2, 2.5]);
      XC = R * rng.pick([0.4, 0.6, 0.8, 1.2, 1.5, 2, 2.5]);
      Lh = sig(XL / w, 2); C = sig(1 / (w * XC), 2);
      XL = w * Lh; XC = 1 / (w * C);
    } while (Math.abs(XL - XC) < 0.15 * R);
    const X = XL - XC, Zm = Math.hypot(R, X), th = deg(Math.atan2(X, R)), Im = Vm / Zm, VCm = Im * XC, f0 = 1 / (2 * Math.PI * Math.sqrt(Lh * C));
    const inductive = X > 0;
    const Lstr = Lh >= 1 ? u(Lh, 'H') : u(Lh * 1e3, 'mH');
    const Cstr = C >= 1e-6 ? u(C * 1e6, '\\mu F') : u(C * 1e9, 'nF');
    const figure = F.svg(460, 190,
      F.vsource(40, 150, 40, 40, 'v_s(t)', -1, true) + F.wire([40, 40], [70, 40]) + F.resistor(70, 40, 170, 40, `R = ${R} Ω`) +
      F.wire([170, 40], [210, 40]) + F.inductor(210, 40, 310, 40, `L = ${eng(Lh, 'H')}`) + F.wire([310, 40], [380, 40]) +
      F.capacitor(380, 40, 380, 150, `C = ${eng(C, 'F')}`) + F.wire([40, 150], [380, 150]), 'Series RLC circuit driven by an AC source');
    const sX = L`X_L = \omega L = ${fmt(XL, 4)}\,\Omega,\quad X_C = \dfrac{1}{\omega C} = ${fmt(XC, 4)}\,\Omega`;
    const sZ = L`Z = R + j(X_L - X_C) = ${R} ${X < 0 ? '-' : '+'} j${fmt(Math.abs(X), 4)}\,\Omega,\quad |Z| = \sqrt{${R}^2 + ${fmt(X, 4)}^2} = ${u(Zm, '\\Omega', 4)}`;
    const sW = L`\omega = 2\pi f = 2\pi(${f}) = ${fmt(w, 5)}\,\mathrm{rad/s}`;
    return {
      params: { f, Vm, R, L: Lh, C },
      intro: L`A series RLC circuit with $R = ${R}\,\Omega$, $L = ${Lstr}$ and $C = ${Cstr}$ is driven by $v_s(t) = ${Vm}\cos(2\pi\cdot ${f}\,t)\,\mathrm{V}$.`,
      figure,
      concept: 'In the phasor domain, Z_R = R, Z_L = jωL, Z_C = 1/(jωC) = −j/(ωC). Series impedances add as complex numbers; the current phasor is I = V/Z.',
      quantities: {
        Zm: Q('the magnitude of the total impedance |Z|', Zm, 'Ω', {
          method: L`Compute $X_L = \omega L$ and $X_C = 1/(\omega C)$, then $|Z| = \sqrt{R^2 + (X_L - X_C)^2}$.`,
          working: `$${sW}$; $${sX}$.`,
          steps: [`$${sW}$`, `$${sX}$`, `$${sZ}$`],
          distractors: [R + XL + XC, Math.sqrt(R * R + XL * XL + XC * XC), Math.hypot(R, XL + XC), R + Math.abs(X)],
        }),
        th: Q('the phase angle of the impedance (degrees, positive if inductive)', th, '°', {
          absTol: 0.5,
          method: L`$\theta = \tan^{-1}\!\left(\dfrac{X_L - X_C}{R}\right)$.`,
          working: L`$\theta = \tan^{-1}(${fmt(X, 4)}/${R})$.`,
          steps: [`$${sX}$`, L`$\theta = \tan^{-1}\dfrac{X_L - X_C}{R} = \tan^{-1}\dfrac{${fmt(X, 4)}}{${R}} = ${fmt(th, 4)}^\circ$`],
          distractors: [-th, deg(Math.atan2(R, X)), deg(Math.atan2(XL + XC, R))],
        }),
        Im: Q('the amplitude of the current', Im, 'A', {
          method: L`$I_m = V_m/|Z|$.`,
          working: L`$|Z| = ${u(Zm, '\\Omega', 4)}$, so $I_m = ${Vm}/${fmt(Zm, 4)}$.`,
          steps: [`$${sW}$`, `$${sX}$`, `$${sZ}$`, L`$I_m = V_m/|Z| = ${Vm}/${fmt(Zm, 4)} = ${u(Im, 'A')}$`],
          distractors: [Vm / R, Vm / (R + XL + XC), Vm / Math.hypot(R, XL + XC), Im / Math.SQRT2],
        }),
        VCm: Q('the amplitude of the capacitor voltage', VCm, 'V', {
          method: L`$|V_C| = I_m X_C$.`,
          working: L`$I_m = ${u(Im, 'A', 4)}$ and $X_C = ${u(XC, '\\Omega', 4)}$.`,
          steps: [`$${sX}$`, `$${sZ}$`, L`$I_m = ${u(Im, 'A', 4)}$`, L`$|V_C| = I_m X_C = ${fmt(Im, 4)}\times${fmt(XC, 4)} = ${u(VCm, 'V')}$`],
          distractors: [Vm * XC / (R + XC), Im * XL, Vm - Im * R],
        }),
        f0: Q('the resonant frequency of the circuit', f0, 'Hz', {
          method: L`Resonance occurs when $X_L = X_C$: $f_0 = \dfrac{1}{2\pi\sqrt{LC}}$.`,
          working: L`$f_0 = 1/(2\pi\sqrt{${fmt(Lh)}\times ${fmt(C)}})$.`,
          steps: [L`$f_0 = \dfrac{1}{2\pi\sqrt{LC}} = ${u(f0, 'Hz', 4)}$`], distractors: [f0 * 2 * Math.PI, 1 / Math.sqrt(Lh * C)],
        }),
      },
      mcq: 'Zm', short: 'Im', long: ['Zm', 'th', 'Im', 'VCm'],
      written: {
        prompt: 'Is the circuit inductive or capacitive at this frequency? Does the current lead or lag the source voltage? Justify briefly.',
        hint: 'Look at the sign of X_L − X_C.',
        model: inductive
          ? L`$X_L > X_C$, so the net reactance is positive: the circuit is <b>inductive</b> and the current <b>lags</b> the voltage by $${fmt(th, 3)}^\circ$. The source frequency ${f} Hz is above resonance ($f_0 \approx ${fmt(f0, 3)}$ Hz).`
          : L`$X_C > X_L$, so the net reactance is negative: the circuit is <b>capacitive</b> and the current <b>leads</b> the voltage by $${fmt(-th, 3)}^\circ$. The source frequency ${f} Hz is below resonance ($f_0 \approx ${fmt(f0, 3)}$ Hz).`,
        rubric: [`Identifies the circuit as ${inductive ? 'inductive' : 'capacitive'}`, `States the current ${inductive ? 'lags' : 'leads'} the voltage`, 'Justifies using the sign of X_L − X_C or the phase angle'],
      },
    };
  },
};

// ---------------------------------------------------------------- AC power & power factor
const acPower = {
  id: 'elec.ac-power.pf-correction', course: 'elec', topic: 'ac-power', title: 'Complex power and power-factor correction',
  scenario(rng) {
    const V = rng.pick([230, 240]), f = 50, w = 2 * Math.PI * f;
    const R = rng.pick([6, 8, 10, 12, 15, 20, 24, 30]);
    const X = R * rng.pick([0.75, 0.9, 1, 1.2, 1.5]);
    const target = 0.95;
    const Zm = Math.hypot(R, X), I = V / Zm, P = I * I * R, Qv = I * I * X, S = V * I, pf = R / Zm;
    const th1 = Math.atan(X / R), th2 = Math.acos(target);
    const Qc = P * (Math.tan(th1) - Math.tan(th2)), C = Qc / (w * V * V);
    const sI = L`|Z| = \sqrt{${R}^2 + ${fmt(X, 4)}^2} = ${u(Zm, '\\Omega', 4)},\quad I = \dfrac{V}{|Z|} = \dfrac{${V}}{${fmt(Zm, 4)}} = ${u(I, 'A', 4)}`;
    const sP = L`P = I^2R = ${fmt(I, 4)}^2\times ${R} = ${u(P, 'W', 4)}`;
    const sQ = L`Q = I^2X = ${fmt(I, 4)}^2\times ${fmt(X, 4)} = ${u(Qv, 'var', 4)}`;
    const sC = [
      L`$\theta_1 = \tan^{-1}(X/R) = ${fmt(deg(th1), 4)}^\circ$, $\theta_2 = \cos^{-1}(${target}) = ${fmt(deg(th2), 4)}^\circ$`,
      L`$Q_C = P(\tan\theta_1 - \tan\theta_2) = ${fmt(P, 4)}(${fmt(Math.tan(th1), 4)} - ${fmt(Math.tan(th2), 4)}) = ${u(Qc, 'var', 4)}$`,
      L`$C = \dfrac{Q_C}{\omega V^2} = \dfrac{${fmt(Qc, 4)}}{(2\pi\cdot 50)(${V})^2} = ${u(C * 1e6, '\\mu F')}$`,
    ];
    return {
      params: { V, f, R, X, target },
      intro: L`A single-phase load with impedance $Z = ${R} + j${fmt(X)}\,\Omega$ is supplied from a $${V}\,\mathrm{V}$ (rms), $50\,\mathrm{Hz}$ supply.`,
      concept: 'Complex power S = P + jQ = V·I*. Power factor = P/|S| = cos θ, where θ is the impedance angle. A shunt capacitor supplies reactive power locally, reducing Q drawn from the supply without changing P.',
      quantities: {
        I: Q('the rms load current', I, 'A', { method: L`$I = V/|Z|$.`, working: `$${sI}$`, steps: [`$${sI}$`], distractors: [V / R, V / (R + X), V / X] }),
        P: Q('the real power absorbed by the load', P, 'W', {
          method: L`Only the resistance absorbs real power: $P = I^2R$ (or $P = VI\cos\theta$).`,
          working: `$${sI}$, then $P = I^2R$.`, steps: [`$${sI}$`, `$${sP}$`],
          distractors: [S, V * V / R, I * I * Zm, Qv],
        }),
        Q: Q('the reactive power absorbed by the load', Qv, 'var', {
          method: L`$Q = I^2X$ (or $VI\sin\theta$).`, working: `$${sI}$, then $Q = I^2X$.`, steps: [`$${sI}$`, `$${sQ}$`], distractors: [P, S, V * V / X],
        }),
        pf: Q('the power factor of the load', pf, '', {
          method: L`$\mathrm{pf} = \cos\theta = R/|Z|$.`, working: L`$\mathrm{pf} = ${R}/${fmt(Zm, 4)}$.`,
          steps: [L`$\mathrm{pf} = \cos\theta = \dfrac{R}{|Z|} = \dfrac{${R}}{${fmt(Zm, 4)}} = ${fmt(pf, 4)}$ lagging`],
          distractors: [X / Zm, R / X > 1 ? X / R : R / X, Math.cos(Math.atan(R / X)) * 0.9],
        }),
        C: Q(L`the shunt capacitance needed to raise the power factor to $${target}$ lagging`, C * 1e6, 'μF', {
          method: L`Find $P$ and the old/new angles; the capacitor must supply $Q_C = P(\tan\theta_1 - \tan\theta_2)$, and $Q_C = \omega C V^2$.`,
          working: sC.slice(0, 2).join(' '),
          steps: [`$${sI}$`, `$${sP}$`, ...sC],
          distractors: [Qv / (w * V * V) * 1e6, P * Math.tan(th1) / (w * V * V) * 1e6, Qc / (2 * Math.PI * V * V) * 1e6],
        }),
      },
      mcq: 'P', short: 'C', long: ['I', 'P', 'pf', 'C'],
      written: {
        prompt: 'Explain why electricity networks want large loads to operate at a high power factor.',
        model: 'For the same real power P, a lower power factor means a larger current I = P/(V·pf). This raises I²R losses in lines and transformers, increases voltage drop along feeders, and requires equipment (generators, transformers, cables) rated for higher apparent power (kVA). Correcting pf locally frees up network capacity.',
        rubric: ['Lower pf means higher current for the same real power', 'Higher I²R losses in lines/transformers', 'Larger kVA rating of equipment needed (or reduced capacity)', 'Mentions increased voltage drop (or other valid consequence)'],
      },
    };
  },
};

// ---------------------------------------------------------------- Op-amps
const opamps = {
  id: 'elec.opamps.ideal', course: 'elec', topic: 'opamps', title: 'Ideal op-amp amplifiers',
  scenario(rng) {
    const variant = rng.pick(['inv', 'noninv', 'sum']);
    const ideal = 'Assume an ideal op-amp (infinite open-loop gain, no input current) operating in its linear region.';
    if (variant === 'inv' || variant === 'noninv') {
      let Rin, Rf, Vin, gain, Vout;
      do {
        Rin = e12(rng, [1e3, 1e4]); Rf = e12(rng, [1e4]);
        Vin = rng.pick([0.2, 0.25, 0.5, 0.8, 1, 1.5, -0.5, -0.3]);
        gain = variant === 'inv' ? -Rf / Rin : 1 + Rf / Rin;
        Vout = gain * Vin;
      } while (Math.abs(Vout) > 12 || Math.abs(gain) < 1.5);
      // Current in R_f, positive from the inverting node towards the output.
      // Inverting: v_in/R_in flows in through R_in and on through R_f → +v_in/R_in.
      // Non-inverting: v_in/R_1 flows down through R_1 to ground, supplied from the output via R_f → −v_in/R_1.
      const If = variant === 'inv' ? Vin / Rin : -Vin / Rin;
      let body;
      if (variant === 'inv') {
        const oa = F.opamp(200, 120, true);
        body = F.terminal(40, 105) + F.text(30, 105, 'v_{in}', 'end') + F.wire([40, 105], [60, 105]) + F.resistor(60, 105, 160, 105, `R_{in} = ${eng(Rin, 'Ω')}`, -1) +
          F.wire([160, 105], [200, 105]) + F.dot(175, 105) + F.wire([175, 105], [175, 45]) + F.resistor(175, 45, 295, 45, `R_f = ${eng(Rf, 'Ω')}`) +
          F.wire([295, 45], [295, 120]) + oa.svg + F.wire([270, 120], [340, 120]) + F.dot(295, 120) + F.terminal(340, 120) + F.text(350, 120, 'v_{out}', 'start') +
          F.wire([200, 135], [185, 135], [185, 160]) + F.ground(185, 160);
      } else {
        const oa = F.opamp(200, 120, false);
        body = F.terminal(40, 105) + F.text(30, 105, 'v_{in}', 'end') + F.wire([40, 105], [200, 105]) + oa.svg +
          F.wire([200, 135], [140, 135]) + F.dot(180, 135) + F.resistor(140, 135, 140, 225, `R_1 = ${eng(Rin, 'Ω')}`, -1) + F.ground(140, 225) +
          F.wire([180, 135], [180, 180]) + F.resistor(180, 180, 295, 180, `R_f = ${eng(Rf, 'Ω')}`, -1) + F.wire([295, 180], [295, 120]) +
          F.wire([270, 120], [340, 120]) + F.dot(295, 120) + F.terminal(340, 120) + F.text(350, 120, 'v_{out}', 'start');
      }
      const figure = F.svg(420, variant === 'inv' ? 190 : 250, body, variant === 'inv' ? 'Inverting amplifier' : 'Non-inverting amplifier');
      const name = variant === 'inv' ? 'inverting' : 'non-inverting';
      const Rname = variant === 'inv' ? 'R_{in}' : 'R_1';
      const sG = variant === 'inv'
        ? L`A_v = -\dfrac{R_f}{R_{in}} = -\dfrac{${fmt(kOhm(Rf))}}{${fmt(kOhm(Rin))}} = ${fmt(gain, 4)}`
        : L`A_v = 1 + \dfrac{R_f}{R_1} = 1 + \dfrac{${fmt(kOhm(Rf))}}{${fmt(kOhm(Rin))}} = ${fmt(gain, 4)}`;
      const sIf = variant === 'inv'
        ? L`\text{Virtual ground: } v_- = 0,\; i = \dfrac{v_{in} - 0}{R_{in}} = \dfrac{${Vin}}{${fmt(kOhm(Rin))}\,\mathrm{k\Omega}} = ${u(If * 1e3, 'mA', 4)}`
        : L`v_- = v_+ = v_{in} = ${Vin}\,\mathrm{V},\; i_{R_1} = \dfrac{v_-}{R_1} = \dfrac{${Vin}}{${fmt(kOhm(Rin))}\,\mathrm{k\Omega}} = ${u(Vin / Rin * 1e3, 'mA', 4)}\text{ down through } R_1.\text{ This current comes from the output through } R_f\text{, so from the node towards the output } i_f = -\dfrac{v_{in}}{R_1} = ${u(If * 1e3, 'mA', 4)}`;
      return {
        params: { variant, Rin, Rf, Vin },
        intro: L`In the ${name} amplifier shown, $${Rname} = ${u(kOhm(Rin), 'k\\Omega')}$, $R_f = ${u(kOhm(Rf), 'k\\Omega')}$ and $v_{in} = ${Vin}\,\mathrm{V}$ (DC). ${ideal}`,
        figure,
        concept: 'Ideal op-amp with negative feedback: (1) no current flows into either input; (2) the output drives the inputs to equal voltage, v₊ = v₋. Apply KCL at the inverting input.',
        quantities: {
          gain: Q('the closed-loop voltage gain v_out/v_in', gain, 'V/V', {
            method: variant === 'inv' ? L`KCL at the inverting input (a virtual ground) gives $v_{out}/v_{in} = -R_f/R_{in}$.` : L`$v_- = v_{in}$ and $R_f$, $R_1$ form a divider from $v_{out}$: $v_{in} = v_{out}R_1/(R_1+R_f)$.`,
            working: `$${sG}$`, steps: [`$${sG}$`],
            distractors: variant === 'inv' ? [Rf / Rin, -(1 + Rf / Rin), -Rin / Rf] : [Rf / Rin, -Rf / Rin, 1 + Rin / Rf],
          }),
          Vout: Q('the output voltage v_out', Vout, 'V', {
            method: 'Find the closed-loop gain, then multiply by v_in.', working: `$${sG}$, then $v_{out} = A_v v_{in}$.`,
            steps: [`$${sG}$`, L`$v_{out} = A_v v_{in} = ${fmt(gain, 4)}\times ${Vin} = ${u(Vout, 'V', 4)}$`],
            distractors: variant === 'inv' ? [-Vout, -(1 + Rf / Rin) * Vin, (Rin / Rf) * -Vin] : [-Vout, (Rf / Rin) * Vin, (1 + Rin / Rf) * Vin],
          }),
          If: Q(L`the current through $R_f$ (positive flowing from the inverting input towards the output)`, If * 1e3, 'mA', {
            prompt: L`find the current through $R_f$, positive when flowing from the inverting-input node towards the output`,
            absTol: 1e-4,
            method: L`No current enters the op-amp input, so the current in $${Rname}$ continues through $R_f$.`,
            working: `$${sIf}$`, steps: [`$${sIf}$`, L`All of this current flows on through $R_f$ (no current enters the op-amp).`],
            distractors: [-If * 1e3, Vin / Rf * 1e3, Vout / Rf * 1e3],
          }),
        },
        mcq: 'Vout', short: 'gain', long: ['gain', 'Vout', 'If'],
        written: {
          prompt: variant === 'inv'
            ? 'State the two ideal op-amp rules you used and explain why the inverting input is called a "virtual ground".'
            : 'State the two ideal op-amp rules you used and explain why the input resistance of this amplifier is (ideally) infinite.',
          model: variant === 'inv'
            ? 'Rule 1: no current flows into the op-amp inputs (infinite input impedance). Rule 2: with negative feedback and very high open-loop gain, the output adjusts so that v₊ = v₋. Since v₊ is grounded, v₋ is held at 0 V without being physically connected to ground — a "virtual ground".'
            : 'Rule 1: no current flows into the op-amp inputs. Rule 2: with negative feedback, v₊ = v₋. The source connects directly to the non-inverting input, which draws no current, so the source sees an (ideally) infinite input resistance.',
          rubric: ['No current into the inputs', 'v₊ = v₋ under negative feedback (high open-loop gain)', variant === 'inv' ? 'v₋ held at 0 V because v₊ is grounded, without a physical connection' : 'Source drives the + input which draws no current ⇒ infinite input resistance'],
        },
      };
    }
    // summing amplifier
    let R1, R2, Rf, V1, V2, Vout;
    do {
      R1 = e12(rng, [1e4]); R2 = e12(rng, [1e4]); Rf = e12(rng, [1e4]);
      V1 = rng.pick([0.5, 1, 1.5, 2, -1, -0.5]); V2 = rng.pick([0.2, 0.5, 1, -0.5, -1.5, 2]);
      Vout = -Rf * (V1 / R1 + V2 / R2);
    } while (Math.abs(Vout) > 12 || Math.abs(Vout) < 0.5);
    const I1 = V1 / R1, I2 = V2 / R2, If = I1 + I2;
    const oa = F.opamp(200, 150, true);
    const figure = F.svg(430, 220,
      F.terminal(30, 90) + F.text(20, 90, 'v_1', 'end') + F.resistor(30, 90, 140, 90, `R_1 = ${eng(R1, 'Ω')}`) + F.wire([140, 90], [170, 90], [170, 135], [200, 135]) +
      F.terminal(30, 135) + F.text(20, 135, 'v_2', 'end') + F.resistor(30, 135, 140, 135, `R_2 = ${eng(R2, 'Ω')}`, -1) + F.wire([140, 135], [170, 135]) +
      F.dot(170, 135) + F.dot(170, 90) + F.wire([170, 90], [170, 40]) + F.resistor(170, 40, 295, 40, `R_f = ${eng(Rf, 'Ω')}`) + F.wire([295, 40], [295, 150]) +
      oa.svg + F.wire([270, 150], [340, 150]) + F.dot(295, 150) + F.terminal(340, 150) + F.text(350, 150, 'v_{out}', 'start') +
      F.wire([200, 165], [185, 165], [185, 185]) + F.ground(185, 185), 'Inverting summing amplifier with two inputs');
    const sV = L`v_{out} = -R_f\left(\dfrac{v_1}{R_1} + \dfrac{v_2}{R_2}\right) = -${fmt(kOhm(Rf))}\left(\dfrac{${V1}}{${fmt(kOhm(R1))}} + \dfrac{${V2}}{${fmt(kOhm(R2))}}\right) = ${u(Vout, 'V', 4)}`;
    const sI = L`i_1 = v_1/R_1 = ${u(I1 * 1e3, 'mA', 4)},\; i_2 = v_2/R_2 = ${u(I2 * 1e3, 'mA', 4)},\; i_f = i_1 + i_2 = ${u(If * 1e3, 'mA', 4)}`;
    return {
      params: { variant, R1, R2, Rf, V1, V2 },
      intro: L`In the summing amplifier shown, $R_1 = ${u(kOhm(R1), 'k\\Omega')}$, $R_2 = ${u(kOhm(R2), 'k\\Omega')}$, $R_f = ${u(kOhm(Rf), 'k\\Omega')}$, $v_1 = ${V1}\,\mathrm{V}$ and $v_2 = ${V2}\,\mathrm{V}$ (DC). ${ideal}`,
      figure,
      concept: 'Ideal op-amp with negative feedback: no input current, and v₋ = v₊ = 0 here (virtual ground). The input currents add at the inverting node and all flow through R_f.',
      quantities: {
        Vout: Q('the output voltage v_out', Vout, 'V', {
          method: 'KCL at the virtual-ground node: v₁/R₁ + v₂/R₂ + v_out/R_f = 0.', working: `$${sV.replace(/ = [^=]*$/, '')}$`,
          steps: [`$${sI}$`, `$${sV}$`], distractors: [-Vout, -Rf * (V1 + V2) / (R1 + R2), -(V1 + V2), -Rf * V1 / R1],
        }),
        If: Q(L`the current through $R_f$ (positive flowing from the inverting input towards the output)`, If * 1e3, 'mA', {
          prompt: L`find the current through $R_f$, positive when flowing from the inverting-input node towards the output`, absTol: 1e-4,
          method: 'The currents from both inputs meet at the virtual-ground node; none enters the op-amp, so they sum into R_f.',
          working: `$${sI}$`, steps: [`$${sI}$`], distractors: [-If * 1e3, I1 * 1e3, (V1 + V2) / (R1 + R2) * 1e3],
        }),
        I1: Q(L`the current through $R_1$`, I1 * 1e3, 'mA', {
          absTol: 1e-4, method: L`The inverting input is at 0 V, so $i_1 = v_1/R_1$.`, working: L`$i_1 = ${V1}/${fmt(kOhm(R1))}\,\mathrm{k\Omega}$.`,
          steps: [L`$i_1 = \dfrac{v_1 - 0}{R_1} = ${u(I1 * 1e3, 'mA', 4)}$`], distractors: [-I1 * 1e3, If * 1e3, V1 / Rf * 1e3],
        }),
      },
      mcq: 'Vout', short: 'If', long: ['I1', 'If', 'Vout'],
      written: {
        prompt: L`Suggest a change to one resistor so that $v_{out} = -(v_1 + v_2)$ exactly, and explain why this works.`,
        model: L`Make $R_1 = R_2 = R_f$ (e.g. set all three to $${fmt(kOhm(Rf))}\,\mathrm{k\Omega}$). Then $v_{out} = -R_f(v_1/R_f + v_2/R_f) = -(v_1+v_2)$: each input's gain is $-R_f/R_k$, so equal resistors give unity weighting.`,
        rubric: ['Chooses resistor values giving R_f/R₁ = R_f/R₂ = 1', 'Explains that each input has gain −R_f/R_k', 'Shows the resulting expression v_out = −(v₁ + v₂)'],
      },
    };
  },
};

// ---------------------------------------------------------------- Diodes
const diodes = {
  id: 'elec.diodes.cvd-zener', course: 'elec', topic: 'diodes', title: 'Diode circuits (constant-drop model, Zener regulator)',
  scenario(rng) {
    if (rng.chance(0.5)) {
      const Vs = rng.pick([5, 6, 9, 12, 15]);
      const R1 = e12(rng, [1e3]), R2 = e12(rng, [1e3]), VD = 0.7;
      const I = (Vs - VD) / (R1 + R2), V2 = I * R2, PD = VD * I;
      const figure = F.svg(430, 190,
        F.vsource(40, 150, 40, 40, `V_s = ${Vs} V`, -1) + F.wire([40, 40], [70, 40]) + F.resistor(70, 40, 170, 40, `R_1 = ${eng(R1, 'Ω')}`) +
        F.wire([170, 40], [210, 40]) + F.diode(210, 40, 290, 40, 'D') + F.wire([290, 40], [350, 40]) + F.resistor(350, 40, 350, 150, `R_2 = ${eng(R2, 'Ω')}`) +
        F.wire([40, 150], [350, 150]), 'Source, resistor, forward-biased diode and load resistor in series');
      const sI = L`I = \dfrac{V_s - V_D}{R_1 + R_2} = \dfrac{${Vs} - 0.7}{${fmt(kOhm(R1))} + ${fmt(kOhm(R2))}} = ${u(I * 1e3, 'mA', 4)}`;
      return {
        params: { variant: 'cvd', Vs, R1, R2, VD },
        intro: L`In the circuit shown, $V_s = ${Vs}\,\mathrm{V}$, $R_1 = ${u(kOhm(R1), 'k\\Omega')}$ and $R_2 = ${u(kOhm(R2), 'k\\Omega')}$. Model the silicon diode with the constant-voltage-drop model, $V_D = 0.7\,\mathrm{V}$ when conducting.`,
        figure,
        concept: 'Constant-voltage-drop model: a forward-biased diode is replaced by a 0.7 V source (no current if reverse-biased). Assume a state, solve the linear circuit, then check the assumption (I > 0).',
        quantities: {
          I: Q('the current in the circuit', I * 1e3, 'mA', {
            method: 'The diode is forward biased (anode towards the positive source terminal). Replace it with 0.7 V and apply KVL around the loop.',
            working: `$${sI}$`, steps: [L`Assume the diode conducts: KVL gives $V_s - IR_1 - 0.7 - IR_2 = 0$.`, `$${sI}$`, L`$I > 0$, so the assumption holds.`],
            distractors: [Vs / (R1 + R2) * 1e3, (Vs - VD) / R1 * 1e3, (Vs + VD) / (R1 + R2) * 1e3],
          }),
          V2: Q(L`the voltage across $R_2$`, V2, 'V', {
            method: L`Find the loop current first, then $V_{R_2} = IR_2$.`, working: `$${sI}$`,
            steps: [`$${sI}$`, L`$V_{R_2} = IR_2 = ${u(V2, 'V', 4)}$`], distractors: [Vs * R2 / (R1 + R2), V2 + VD, (Vs + VD) * R2 / (R1 + R2)],
          }),
          PD: Q('the power dissipated in the diode', PD * 1e3, 'mW', {
            method: L`$P_D = V_D I$.`, working: `$${sI}$, then $P_D = 0.7I$.`,
            steps: [`$${sI}$`, L`$P_D = V_D I = 0.7\times ${fmt(I * 1e3, 4)} = ${u(PD * 1e3, 'mW')}$`], distractors: [Vs * I * 1e3, VD * Vs / (R1 + R2) * 1e3],
          }),
        },
        mcq: 'I', short: 'V2', long: ['I', 'V2', 'PD'],
        written: {
          prompt: 'If the diode were reversed, what would the current be and what voltage would appear across the diode? Explain.',
          model: L`Reversed, the diode is reverse-biased and (ideally) conducts no current, so $I = 0$ and $V_{R_1} = V_{R_2} = 0$. By KVL the full source voltage, $${Vs}\,\mathrm{V}$, appears across the diode (well below a typical breakdown voltage).`,
          rubric: ['States the diode is reverse-biased', 'Current is zero (negligible leakage)', `The full ${Vs} V appears across the diode, from KVL`],
        },
      };
    }
    // Zener shunt regulator
    let Vs, Vz, Rs, RL, Is, IL, Iz;
    do {
      Vs = rng.pick([12, 15, 18, 20, 24]); Vz = rng.pick([5.1, 6.2, 6.8, 8.2, 9.1]);
      Rs = rng.pick([100, 150, 220, 270, 330, 470]); RL = rng.pick([470, 680, 1000, 1500, 2200]);
      Is = (Vs - Vz) / Rs; IL = Vz / RL; Iz = Is - IL;
    } while (Iz < 2e-3 || Vs - Vz < 3);
    const Pz = Vz * Iz, RLmin = Vz / Is;
    const figure = F.svg(430, 190,
      F.vsource(40, 150, 40, 40, `V_s = ${Vs} V`, -1) + F.wire([40, 40], [70, 40]) + F.resistor(70, 40, 170, 40, `R_s = ${eng(Rs, 'Ω')}`) +
      F.wire([170, 40], [340, 40]) + F.diode(230, 150, 230, 40, `V_Z = ${Vz} V`, 1, true) + F.resistor(340, 40, 340, 150, `R_L = ${eng(RL, 'Ω')}`) +
      F.wire([40, 150], [340, 150]) + F.dot(230, 40) + F.dot(230, 150), 'Zener shunt regulator with series resistor and load');
    const sIs = L`I_s = \dfrac{V_s - V_Z}{R_s} = \dfrac{${Vs} - ${Vz}}{${Rs}} = ${u(Is * 1e3, 'mA', 4)}`;
    const sIL = L`I_L = \dfrac{V_Z}{R_L} = \dfrac{${Vz}}{${RL}} = ${u(IL * 1e3, 'mA', 4)}`;
    const sIz = L`I_Z = I_s - I_L = ${u(Iz * 1e3, 'mA', 4)}`;
    return {
      params: { variant: 'zener', Vs, Vz, Rs, RL },
      intro: L`In the Zener regulator shown, $V_s = ${Vs}\,\mathrm{V}$, $R_s = ${Rs}\,\Omega$, $R_L = ${u(RL, '\\Omega')}$ and the Zener diode has $V_Z = ${Vz}\,\mathrm{V}$ (assume an ideal Zener: constant $V_Z$ in breakdown, zero Zener resistance).`,
      figure,
      concept: 'A Zener diode in reverse breakdown holds a near-constant voltage V_Z. The series resistor drops V_s − V_Z; its current splits between the Zener and the load (KCL). The Zener must carry positive current to regulate.',
      quantities: {
        Is: Q(L`the current through $R_s$`, Is * 1e3, 'mA', { method: L`The load voltage is clamped at $V_Z$, so $R_s$ drops $V_s - V_Z$.`, working: `$${sIs}$`, steps: [`$${sIs}$`], distractors: [Vs / Rs * 1e3, IL * 1e3, Vs / (Rs + RL) * 1e3] }),
        Iz: Q('the Zener current', Iz * 1e3, 'mA', {
          method: L`KCL at the top node: $I_Z = I_s - I_L$, with $I_s = (V_s - V_Z)/R_s$ and $I_L = V_Z/R_L$.`, working: `$${sIs}$, $${sIL}$.`,
          steps: [`$${sIs}$`, `$${sIL}$`, `$${sIz}$`, L`$I_Z > 0$, so the Zener is in breakdown and regulating.`], distractors: [Is * 1e3, (Is + IL) * 1e3, IL * 1e3, Vs / Rs * 1e3 - IL * 1e3],
        }),
        Pz: Q('the power dissipated in the Zener diode', Pz * 1e3, 'mW', {
          method: L`$P_Z = V_Z I_Z$.`, working: `$${sIz}$`, steps: [`$${sIs}$`, `$${sIL}$`, `$${sIz}$`, L`$P_Z = V_Z I_Z = ${Vz}\times ${fmt(Iz * 1e3, 4)} = ${u(Pz * 1e3, 'mW')}$`],
          distractors: [Vz * Is * 1e3, Vs * Iz * 1e3],
        }),
        RLmin: Q('the minimum load resistance for which the Zener still regulates', RLmin, 'Ω', {
          method: L`Regulation is lost when $I_Z \to 0$, i.e. all of $I_s$ flows into the load: $R_{L,min} = V_Z/I_s$.`, working: `$${sIs}$`,
          steps: [`$${sIs}$`, L`$R_{L,min} = V_Z/I_s = ${Vz}/${fmt(Is, 4)} = ${u(RLmin, '\\Omega')}$`], distractors: [Vs / Is, Rs, Vz / IL],
        }),
      },
      mcq: 'Iz', short: 'Is', long: ['Is', 'Iz', 'Pz', 'RLmin'],
      written: {
        prompt: 'Explain what happens to the Zener current if the load resistance is decreased, and why regulation fails below the minimum load resistance.',
        model: L`$I_s$ is fixed by $V_s$, $V_Z$ and $R_s$. Decreasing $R_L$ increases $I_L = V_Z/R_L$, so $I_Z = I_s - I_L$ falls. Below $R_{L,min}$, $I_Z$ would have to be negative, so the Zener leaves breakdown and the output becomes a plain voltage divider $V_s R_L/(R_s+R_L) < V_Z$.`,
        rubric: ['I_s stays constant while V_Z is held', 'I_L rises so I_Z falls (KCL)', 'Below R_L,min the Zener leaves breakdown; the output falls below V_Z (divider)'],
      },
    };
  },
};

// ---------------------------------------------------------------- BJT / MOSFET bias
const transistors = {
  id: 'elec.transistors.bias', course: 'elec', topic: 'transistors', title: 'BJT divider bias / MOSFET saturation',
  scenario(rng) {
    if (rng.chance(0.5)) {
      let VCC, R1, R2, RC, RE, beta, VBB, RBB, IB, IC, IE, VCE;
      do {
        VCC = rng.pick([9, 12, 15]); R1 = e12(rng, [1e4]); R2 = e12(rng, [1e3, 1e4]); RC = e12(rng, [1e3]); RE = e12(rng, [100, 1e3]);
        beta = rng.pick([80, 100, 120, 150, 200]);
        VBB = (VCC * R2) / (R1 + R2); RBB = par(R1, R2);
        IB = (VBB - 0.7) / (RBB + (beta + 1) * RE); IC = beta * IB; IE = (beta + 1) * IB; VCE = VCC - IC * RC - IE * RE;
      } while (VBB < 1.2 || VCE < 1 || IC < 0.2e-3);
      const VE = IE * RE;
      const b = F.npn(150, 140);
      const figure = F.svg(360, 290,
        F.wire([90, 30], [b.c[0], 30]) + F.text(130, 14, `V_{CC} = ${VCC} V`) +
        F.resistor(90, 30, 90, 140, `R_1 = ${eng(R1, 'Ω')}`, -1) + F.resistor(90, 140, 90, 255, `R_2 = ${eng(R2, 'Ω')}`, -1) +
        F.wire([90, 140], [150, 140]) + F.dot(90, 140) + b.svg + F.resistor(b.c[0], 30, b.c[0], b.c[1], `R_C = ${eng(RC, 'Ω')}`) +
        F.resistor(b.e[0], b.e[1], b.e[0], 255, `R_E = ${eng(RE, 'Ω')}`) + F.wire([90, 255], [b.e[0], 255]) + F.ground(130, 255),
        'NPN transistor with voltage-divider bias, collector resistor and emitter resistor');
      const s1 = L`V_{BB} = V_{CC}\dfrac{R_2}{R_1+R_2} = ${u(VBB, 'V', 4)},\quad R_{BB} = R_1\parallel R_2 = ${u(kOhm(RBB), 'k\\Omega', 4)}`;
      const s2 = L`I_B = \dfrac{V_{BB} - 0.7}{R_{BB} + (\beta+1)R_E} = \dfrac{${fmt(VBB, 4)} - 0.7}{${fmt(RBB, 4)} + ${beta + 1}\times${RE}} = ${u(IB * 1e6, '\\mu A', 4)}`;
      const s3 = L`I_C = \beta I_B = ${u(IC * 1e3, 'mA', 4)},\quad I_E = (\beta+1)I_B = ${u(IE * 1e3, 'mA', 4)}`;
      const s4 = L`V_{CE} = V_{CC} - I_C R_C - I_E R_E = ${VCC} - ${fmt(IC * RC, 4)} - ${fmt(IE * RE, 4)} = ${u(VCE, 'V', 4)}`;
      return {
        params: { variant: 'bjt', VCC, R1, R2, RC, RE, beta },
        intro: L`The NPN transistor shown has $\beta = ${beta}$ and $V_{BE} = 0.7\,\mathrm{V}$ in the active region. $V_{CC} = ${VCC}\,\mathrm{V}$, $R_1 = ${u(kOhm(R1), 'k\\Omega')}$, $R_2 = ${u(kOhm(R2), 'k\\Omega')}$, $R_C = ${u(kOhm(RC), 'k\\Omega')}$, $R_E = ${ue(RE, '\\Omega')}$. Do <i>not</i> neglect the base current.`,
        figure,
        concept: 'For divider bias, replace R₁, R₂ and V_CC by their Thévenin equivalent (V_BB, R_BB) at the base. In the active region I_C = βI_B, I_E = (β+1)I_B and V_BE ≈ 0.7 V. Check V_CE > V_CE(sat) ≈ 0.2 V afterwards.',
        quantities: {
          IB: Q('the base current', IB * 1e6, 'μA', {
            method: L`Thévenin-ise the base divider, then KVL around the base–emitter loop: $V_{BB} = I_B R_{BB} + 0.7 + (\beta+1)I_B R_E$.`,
            working: `$${s1}$`, steps: [`$${s1}$`, `$${s2}$`], distractors: [(VBB - 0.7) / (beta * RE) * 1e6, (VBB - 0.7) / RBB * 1e6, (VCC - 0.7) / (R1 + (beta + 1) * RE) * 1e6],
          }),
          IC: Q('the collector current', IC * 1e3, 'mA', {
            method: L`Find $I_B$ from the base–emitter loop (with the Thévenin base circuit), then $I_C = \beta I_B$.`,
            working: `$${s1}$; $${s2}$.`, steps: [`$${s1}$`, `$${s2}$`, `$${s3}$`],
            distractors: [(VBB - 0.7) / RE * 1e3, beta * (VBB - 0.7) / RBB * 1e3, (VBB / RE) * 1e3, (VBB - 0.7) / RE * 1e3 * beta / (beta + 1) * 0.8],
          }),
          VE: Q('the emitter voltage', VE, 'V', {
            method: L`$V_E = I_E R_E$.`, working: `$${s2}$, then $I_E = (\\beta+1)I_B$.`,
            steps: [`$${s1}$`, `$${s2}$`, `$${s3}$`, L`$V_E = I_E R_E = ${u(VE, 'V', 4)}$`], distractors: [VBB - 0.7, VBB, IC * RC],
          }),
          VCE: Q('the collector–emitter voltage', VCE, 'V', {
            method: L`KVL around the collector–emitter loop: $V_{CE} = V_{CC} - I_C R_C - I_E R_E$.`, working: `$${s2}$; $${s3}$.`,
            steps: [`$${s1}$`, `$${s2}$`, `$${s3}$`, `$${s4}$`, L`$V_{CE} > 0.2\,\mathrm{V}$, so the transistor is in the active region (assumption valid).`],
            distractors: [VCC - IC * RC, VCC - IC * RC - VBB, VCC - (VBB - 0.7) / RE * (RC + RE) - 0.7],
          }),
        },
        mcq: 'IC', short: 'VCE', long: ['IB', 'IC', 'VE', 'VCE'],
        written: {
          prompt: 'Explain why including the emitter resistor R_E makes the bias point less sensitive to variations in β.',
          model: L`With $(\beta+1)R_E \gg R_{BB}$, $I_E \approx (V_{BB}-0.7)/R_E$, which does not depend on $\beta$. Physically, if $I_C$ rises, $V_E = I_E R_E$ rises, reducing $V_{BE}$ and hence $I_B$ — negative feedback that stabilises $I_C$. Here $(\beta+1)R_E = ${u(kOhm((beta + 1) * RE), 'k\\Omega', 3)}$ vs $R_{BB} = ${u(kOhm(RBB), 'k\\Omega', 3)}$.`,
          rubric: ['I_E ≈ (V_BB − 0.7)/R_E when (β+1)R_E ≫ R_BB', 'Describes the negative-feedback mechanism via V_E', 'Concludes I_C is largely independent of β'],
        },
      };
    }
    // NMOS with gate divider, source grounded
    let VDD, R1, R2, RD, Vt, kn, VG, ID, VDS;
    do {
      VDD = rng.pick([10, 12, 15]); R1 = e12(rng, [1e5]); R2 = e12(rng, [1e5]); RD = e12(rng, [1e3]);
      Vt = rng.pick([1, 1.5, 2]); kn = rng.pick([0.5, 1, 2, 4]) * 1e-3;
      VG = (VDD * R2) / (R1 + R2); ID = 0.5 * kn * (VG - Vt) ** 2; VDS = VDD - ID * RD;
    } while (VG - Vt < 0.5 || VDS < VG - Vt + 0.3);
    const gm = kn * (VG - Vt);
    const m = F.nmos(140, 140);
    const figure = F.svg(360, 290,
      F.wire([90, 30], [m.d[0], 30]) + F.text(130, 14, `V_{DD} = ${VDD} V`) +
      F.resistor(90, 30, 90, 140, `R_1 = ${eng(R1, 'Ω')}`, -1) + F.resistor(90, 140, 90, 255, `R_2 = ${eng(R2, 'Ω')}`, -1) +
      F.wire([90, 140], [140, 140]) + F.dot(90, 140) + m.svg + F.resistor(m.d[0], 30, m.d[0], m.d[1], `R_D = ${eng(RD, 'Ω')}`) +
      F.wire(m.s, [m.s[0], 255], [90, 255]) + F.ground(130, 255), 'NMOS transistor with gate divider and drain resistor, source grounded');
    const sG = L`V_{GS} = V_G = V_{DD}\dfrac{R_2}{R_1+R_2} = ${u(VG, 'V', 4)}`;
    const sI = L`I_D = \tfrac12 k_n (V_{GS} - V_t)^2 = \tfrac12(${fmt(kn * 1e3)}\,\mathrm{mA/V^2})(${fmt(VG - Vt, 4)})^2 = ${u(ID * 1e3, 'mA', 4)}`;
    const sV = L`V_{DS} = V_{DD} - I_D R_D = ${VDD} - ${fmt(ID * 1e3, 4)}\times${fmt(kOhm(RD))} = ${u(VDS, 'V', 4)}`;
    return {
      params: { variant: 'nmos', VDD, R1, R2, RD, Vt, kn },
      intro: L`The enhancement NMOS shown has $V_t = ${Vt}\,\mathrm{V}$ and $k_n = ${u(kn * 1e3, 'mA/V^2')}$, with $I_D = \tfrac12 k_n(V_{GS}-V_t)^2$ in saturation (ignore channel-length modulation). $V_{DD} = ${VDD}\,\mathrm{V}$, $R_1 = ${u(kOhm(R1), 'k\\Omega')}$, $R_2 = ${u(kOhm(R2), 'k\\Omega')}$, $R_D = ${u(kOhm(RD), 'k\\Omega')}$. The gate draws no current.`,
      figure,
      concept: 'MOSFET regions: cutoff if V_GS < V_t; saturation if V_DS ≥ V_GS − V_t (I_D = ½k_n(V_GS − V_t)²); otherwise triode. Assume saturation, solve, then verify the condition.',
      quantities: {
        ID: Q('the drain current', ID * 1e3, 'mA', {
          method: 'The gate draws no current, so V_G comes from an unloaded divider. With the source grounded, V_GS = V_G. Assume saturation.',
          working: `$${sG}$`, steps: [`$${sG}$`, `$${sI}$`], distractors: [kn * (VG - Vt) ** 2 * 1e3, 0.5 * kn * VG * VG * 1e3, 0.5 * kn * (VG - Vt) * 1e3],
        }),
        VDS: Q('the drain–source voltage', VDS, 'V', {
          method: L`Find $I_D$ (saturation), then KVL: $V_{DS} = V_{DD} - I_D R_D$.`, working: `$${sG}$; $${sI}$.`,
          steps: [`$${sG}$`, `$${sI}$`, `$${sV}$`], distractors: [VDD - kn * (VG - Vt) ** 2 * RD, VDD - VG, VG - Vt],
        }),
        gm: Q('the small-signal transconductance g_m at this operating point', gm * 1e3, 'mA/V', {
          method: L`$g_m = \partial I_D/\partial V_{GS} = k_n(V_{GS} - V_t)$ (equivalently $2I_D/(V_{GS}-V_t)$).`, working: `$${sG}$`,
          steps: [`$${sG}$`, L`$g_m = k_n(V_{GS}-V_t) = ${fmt(kn * 1e3)}\times${fmt(VG - Vt, 4)} = ${u(gm * 1e3, 'mA/V')}$`], distractors: [0.5 * kn * (VG - Vt) * 1e3, kn * VG * 1e3, ID / (VG - Vt) * 1e3],
        }),
        region: {
          kind: 'choice', label: 'the operating region of the MOSFET', options: ['Saturation', 'Triode (linear)', 'Cutoff', 'Breakdown'], correct: 0,
          method: L`Compare $V_{DS}$ with $V_{GS} - V_t$ (and $V_{GS}$ with $V_t$).`, working: `$${sG}$; $${sV}$.`,
          steps: [`$${sG}$`, `$${sI}$`, `$${sV}$`, L`$V_{GS} - V_t = ${fmt(VG - Vt, 4)}\,\mathrm{V}$; since $V_{DS} = ${fmt(VDS, 4)} \ge ${fmt(VG - Vt, 4)}$ the MOSFET is in <b>saturation</b>.`],
        },
      },
      mcq: 'region', short: 'ID', long: ['ID', 'VDS', 'gm'],
      written: {
        prompt: 'Verify the saturation assumption, and state what you would do if the check failed.',
        model: L`Saturation requires $V_{GS} > V_t$ ($${fmt(VG, 3)} > ${Vt}$ ✓) and $V_{DS} \ge V_{GS} - V_t$ ($${fmt(VDS, 3)} \ge ${fmt(VG - Vt, 3)}$ ✓). If it failed, re-solve with the triode equation $I_D = k_n[(V_{GS}-V_t)V_{DS} - \tfrac12 V_{DS}^2]$ together with $V_{DS} = V_{DD} - I_D R_D$.`,
        rubric: ['Checks V_GS > V_t', 'Checks V_DS ≥ V_GS − V_t with numbers', 'States the triode equation would be used if the check failed'],
      },
    };
  },
};

// ---------------------------------------------------------------- Filters & Bode
const rcFilter = {
  id: 'elec.filters.first-order-rc', course: 'elec', topic: 'filters-bode', title: 'First-order RC filter response',
  scenario(rng) {
    const type = rng.pick(['low', 'high']);
    const R = e12(rng, [1e3, 1e4]);
    const C = rng.pick([1, 2.2, 4.7, 10, 22, 47, 100]) * 1e-9;
    const fc = 1 / (2 * Math.PI * R * C);
    const ratio = rng.pick([0.1, 0.2, 0.5, 2, 5, 10]);
    const f = sig(fc * ratio, 2);
    const x = f / fc;
    const mag = type === 'low' ? 1 / Math.sqrt(1 + x * x) : x / Math.sqrt(1 + x * x);
    const dB = 20 * Math.log10(mag);
    const ph = type === 'low' ? -deg(Math.atan(x)) : 90 - deg(Math.atan(x));
    const low = type === 'low';
    const figure = F.svg(400, 170,
      F.terminal(40, 40) + F.text(30, 40, 'v_{in}', 'end') + (low ? F.resistor(40, 40, 170, 40, `R = ${eng(R, 'Ω')}`) : F.capacitor(40, 40, 170, 40, `C = ${eng(C, 'F')}`)) +
      F.wire([170, 40], [320, 40]) + (low ? F.capacitor(230, 40, 230, 130, `C = ${eng(C, 'F')}`) : F.resistor(230, 40, 230, 130, `R = ${eng(R, 'Ω')}`)) +
      F.terminal(320, 40) + F.text(330, 40, 'v_{out}', 'start') + F.terminal(40, 130) + F.wire([40, 130], [320, 130]) + F.terminal(320, 130) + F.dot(230, 40) + F.dot(230, 130),
      `First-order RC ${type}-pass filter`);
    const Hs = low ? L`H(j\omega) = \dfrac{1}{1 + j\omega RC} = \dfrac{1}{1 + j f/f_c}` : L`H(j\omega) = \dfrac{j\omega RC}{1 + j\omega RC} = \dfrac{j f/f_c}{1 + j f/f_c}`;
    const sfc = L`f_c = \dfrac{1}{2\pi RC} = \dfrac{1}{2\pi(${fmt(R)})(${fmt(C)})} = ${u(fc, 'Hz', 4)}`;
    const sMag = low ? L`|H| = \dfrac{1}{\sqrt{1 + (f/f_c)^2}} = \dfrac{1}{\sqrt{1 + ${fmt(x, 4)}^2}} = ${fmt(mag, 4)}` : L`|H| = \dfrac{f/f_c}{\sqrt{1 + (f/f_c)^2}} = \dfrac{${fmt(x, 4)}}{\sqrt{1 + ${fmt(x, 4)}^2}} = ${fmt(mag, 4)}`;
    const sdB = L`20\log_{10}|H| = 20\log_{10}(${fmt(mag, 4)}) = ${fmt(dB, 4)}\,\mathrm{dB}`;
    const sPh = low ? L`\angle H = -\tan^{-1}(f/f_c) = -\tan^{-1}(${fmt(x, 4)}) = ${fmt(ph, 4)}^\circ` : L`\angle H = 90^\circ - \tan^{-1}(f/f_c) = 90^\circ - \tan^{-1}(${fmt(x, 4)}) = ${fmt(ph, 4)}^\circ`;
    return {
      params: { type, R, C, f },
      intro: L`The first-order RC ${type}-pass filter shown has $R = ${u(kOhm(R), 'k\\Omega')}$ and $C = ${u(C * 1e9, 'nF')}$. The output is unloaded.`,
      figure,
      concept: `A first-order RC filter has a single pole at ω_c = 1/(RC). Its Bode magnitude is flat in the passband and changes at ${low ? '−' : '+'}20 dB/decade on the other side of the corner frequency, where the actual gain is −3 dB.`,
      quantities: {
        fc: Q('the cutoff (−3 dB) frequency', fc, 'Hz', {
          method: L`$f_c = 1/(2\pi RC)$ (in hertz; $\omega_c = 1/(RC)$ in rad/s).`, working: `$${sfc}$`, steps: [`$${sfc}$`],
          distractors: [1 / (R * C), 2 * Math.PI / (R * C), 1 / (2 * Math.PI * R * C * 1e3), Math.sqrt(1 / (R * C))],
        }),
        dB: Q(L`the gain in dB at $f = ${u(f, 'Hz')}$`, dB, 'dB', {
          absTol: 0.1,
          method: L`Use the voltage divider: $${Hs}$, then $|H|_{dB} = 20\log_{10}|H|$.`, working: `$${sfc}$, so $f/f_c = ${fmt(x, 4)}$.`,
          steps: [`$${Hs}$`, `$${sfc}$`, `$${sMag}$`, `$${sdB}$`], distractors: [10 * Math.log10(mag), low ? -20 * Math.log10(x) : 20 * Math.log10(x), -dB, low ? -3 * x : -3 / x],
        }),
        mag: Q(L`the magnitude $|H|$ (as a ratio) at $f = ${u(f, 'Hz')}$`, mag, '', {
          method: L`$${Hs}$`, working: `$${sfc}$, so $f/f_c = ${fmt(x, 4)}$.`, steps: [`$${sfc}$`, `$${sMag}$`], distractors: [low ? 1 / (1 + x) : x / (1 + x), low ? x / Math.sqrt(1 + x * x) : 1 / Math.sqrt(1 + x * x), mag * mag],
        }),
        ph: Q(L`the phase of $H$ at $f = ${u(f, 'Hz')}$`, ph, '°', {
          absTol: 0.5, method: `Take the angle of $${Hs}$.`, working: L`$f/f_c = ${fmt(x, 4)}$.`,
          steps: [`$${Hs}$`, `$${sPh}$`], distractors: [-ph, low ? -deg(Math.atan(1 / x)) : deg(Math.atan(x)), low ? -45 : 45],
        }),
      },
      mcq: 'fc', short: 'dB', long: ['fc', 'mag', 'dB', 'ph'],
      written: {
        prompt: 'Describe the straight-line (asymptotic) Bode magnitude plot of this filter, including slopes and the corner.',
        model: low
          ? L`Below $f_c$ the asymptote is flat at $0\,\mathrm{dB}$; above $f_c \approx ${fmt(fc, 3)}\,\mathrm{Hz}$ it falls at $-20\,\mathrm{dB/decade}$ ($-6$ dB/octave). The two asymptotes meet at $f_c$, where the true response is $-3\,\mathrm{dB}$ below the asymptote.`
          : L`Below $f_c$ the asymptote rises at $+20\,\mathrm{dB/decade}$; above $f_c \approx ${fmt(fc, 3)}\,\mathrm{Hz}$ it is flat at $0\,\mathrm{dB}$. The asymptotes meet at $f_c$, where the true response is $-3\,\mathrm{dB}$.`,
        rubric: [low ? 'Flat 0 dB passband below f_c' : '+20 dB/decade slope below f_c', low ? '−20 dB/decade roll-off above f_c' : 'Flat 0 dB passband above f_c', 'Corner at f_c with actual response −3 dB there'],
      },
    };
  },
};

export const ELECTRONICS_GENERATORS = [seriesParallel, twoNode, thevenin, transients, seriesRLC, acPower, opamps, diodes, transistors, rcFilter];
