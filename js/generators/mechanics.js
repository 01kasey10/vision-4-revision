// ENGN1217/2217 Mechanics generators. Verified by tests/py/verify_mechanics.py.
import { L, fmt, u, deg, rad } from './util.js';
import * as F from '../figures/circuit.js';
import { beamFigure, pin, roller, arrowDown } from '../figures/structures.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });
const g = 9.81;

// ---------------------------------------------------------------- Equilibrium: beam reactions
const beamReactions = {
  id: 'mech.equilibrium.beam-reactions', course: 'mech', topic: 'equilibrium', title: 'Support reactions of a simply supported beam',
  scenario(rng) {
    const Ls = rng.pick([4, 5, 6, 8, 10]), a = rng.int(1, 2 * Ls - 1) / 2, P = rng.pick([5, 8, 10, 12, 15, 20]), w = rng.pick([1, 2, 3, 4, 5]);
    const RB = (P * a + (w * Ls * Ls) / 2) / Ls, RA = P + w * Ls - RB, MA = P * a + (w * Ls * Ls) / 2;
    const figure = beamFigure(Ls, [{ type: 'udl', a: 0, b: Ls, label: `w = ${w} kN/m` }, { type: 'point', a, label: `P = ${P} kN` }], [[0, a, `${a} m`], [0, Ls, `L = ${Ls} m`]]);
    const sM = L`\sum M_A = 0:\ R_B(${Ls}) - ${P}(${a}) - ${w}(${Ls})\left(\tfrac{${Ls}}{2}\right) = 0 \Rightarrow R_B = ${u(RB, 'kN', 4)}`;
    const sF = L`\sum F_y = 0:\ R_A + R_B = ${P} + ${w}(${Ls}) \Rightarrow R_A = ${u(RA, 'kN', 4)}`;
    return {
      params: { L: Ls, a, P, w },
      intro: L`The simply supported beam AB (pin at A, roller at B) has span $${Ls}\,\mathrm{m}$. It carries a uniformly distributed load of $${w}\,\mathrm{kN/m}$ over its full length and a point load of $${P}\,\mathrm{kN}$ located $${a}\,\mathrm{m}$ from A. Neglect the beam's self-weight.`,
      figure,
      concept: 'Static equilibrium in 2D: ΣFx = 0, ΣFy = 0, ΣM = 0 about any point. Replace a UDL by its resultant (w × length) acting at its centroid. Taking moments about one support eliminates its reaction.',
      quantities: {
        RB: Q('the vertical reaction at B', RB, 'kN', { method: L`Take moments about A (the UDL resultant $${w * Ls}\,\mathrm{kN}$ acts at midspan).`, working: `$${sM.split('\\Rightarrow')[0]}$`, steps: [`$${sM}$`], distractors: [RA, (P * a) / Ls + w * Ls, (P * (Ls - a)) / Ls + (w * Ls) / 2, P / 2 + (w * Ls) / 2 === RB ? RB * 1.2 : P / 2 + (w * Ls) / 2] }),
        RA: Q('the vertical reaction at A', RA, 'kN', { method: L`Find $R_B$ from moments about A, then use $\sum F_y = 0$ (or take moments about B).`, working: `$${sM}$`, steps: [`$${sM}$`, `$${sF}$`], distractors: [RB, (P * a) / Ls + (w * Ls) / 2, P + w * Ls] }),
        MA: Q('the total moment of the applied loads about A', MA, 'kN·m', { method: 'Each load times its perpendicular distance from A; the UDL acts through its centroid.', working: L`$${P}(${a}) + (${w}\times${Ls})(${Ls / 2})$`, steps: [L`$M_A = ${P}(${a}) + ${w * Ls}(${Ls / 2}) = ${u(MA, 'kN\\cdot m', 4)}$`], distractors: [P * a + w * Ls * Ls, P * a, P * Ls + (w * Ls * Ls) / 2] }),
      },
      mcq: 'RB', short: 'RA', long: ['MA', 'RB', 'RA'],
      written: { prompt: 'Explain why the roller at B can only provide a vertical reaction, and state how many unknown reactions the beam has in total. Is it statically determinate?', model: 'A roller allows free horizontal movement, so it can only push perpendicular to its surface (vertically here). The pin at A provides horizontal and vertical reactions, so there are 3 unknowns in total, matching the 3 equilibrium equations in 2D: the beam is statically determinate (A_x = 0 because there are no horizontal loads).', rubric: ['Roller permits horizontal motion so gives only a normal (vertical) force', 'Counts 3 unknown reactions (A_x, A_y, B_y)', '3 unknowns = 3 equations ⇒ statically determinate'] },
    };
  },
};

// ---------------------------------------------------------------- Shear & moment
const ssBeamSFBM = {
  id: 'mech.shear-moment.ss-beam', course: 'mech', topic: 'shear-moment', title: 'Shear force and bending moment in a simply supported beam',
  scenario(rng) {
    const Ls = rng.pick([4, 5, 6, 8]);
    if (rng.chance(0.5)) {
      const a = rng.int(1, 2 * Ls - 1) / 2, b = Ls - a, P = rng.pick([10, 12, 15, 20, 24, 30]);
      if (a === b) return ssBeamSFBM.scenario(rng);
      const RA = (P * b) / Ls, RB = (P * a) / Ls, Mmax = (P * a * b) / Ls, xq = a / 2, Mq = RA * xq;
      const sR = L`R_A = \dfrac{Pb}{L} = \dfrac{${P}(${b})}{${Ls}} = ${u(RA, 'kN', 4)},\quad R_B = \dfrac{Pa}{L} = ${u(RB, 'kN', 4)}`;
      return {
        params: { variant: 'point', L: Ls, a, P },
        intro: L`A simply supported beam of span $${Ls}\,\mathrm{m}$ carries a single point load $P = ${P}\,\mathrm{kN}$ at $${a}\,\mathrm{m}$ from the left support A. Neglect self-weight.`,
        figure: beamFigure(Ls, [{ type: 'point', a, label: `${P} kN` }], [[0, a, `a = ${a} m`], [a, Ls, `b = ${b} m`]]),
        concept: 'Shear force V(x) = sum of vertical forces to the left of a section; bending moment M(x) = sum of their moments about the section. With only point loads V is piecewise constant and M is piecewise linear, peaking where V changes sign.',
        quantities: {
          Mmax: Q('the maximum bending moment', Mmax, 'kN·m', { method: 'Find the reactions, then M under the load = R_A × a (V changes sign there).', working: `$${sR}$`, steps: [`$${sR}$`, L`$M_{max} = R_A a = ${fmt(RA, 4)}(${a}) = \dfrac{Pab}{L} = ${u(Mmax, 'kN\\cdot m', 4)}$`], distractors: [(P * Ls) / 4, P * a, (P * a * b) / (2 * Ls), RB * b * 1.5] }),
          VL: Q('the shear force just to the left of the load', RA, 'kN', { method: 'V(x) to the left of the load equals R_A.', working: `$${sR}$`, steps: [`$${sR}$`, L`$V = R_A = ${u(RA, 'kN', 4)}$ for $0 < x < ${a}$`], distractors: [RB, P / 2, P] }),
          VR: Q('the shear force just to the right of the load (sign convention: upward force on the left segment positive)', RA - P, 'kN', { prompt: 'find the shear force just to the right of the load (upward forces on the left-hand segment positive)', method: 'V jumps down by P at the load.', working: `$${sR}$`, steps: [`$${sR}$`, L`$V = R_A - P = ${fmt(RA, 4)} - ${P} = ${u(RA - P, 'kN', 4)} = -R_B$`], distractors: [RB, P - RA === RB ? -RA : P - RA, -P] }),
          Mq: Q(L`the bending moment at $x = ${xq}\,\mathrm{m}$ from A`, Mq, 'kN·m', { method: L`Moment of the forces left of the section: $M = R_A x$ for $x < a$.`, working: `$${sR}$`, steps: [`$${sR}$`, L`$M(${xq}) = R_A(${xq}) = ${u(Mq, 'kN\\cdot m', 4)}$`], distractors: [Mmax / 2 === Mq ? Mmax : Mmax / 2, RB * xq, P * xq] }),
        },
        mcq: 'Mmax', short: 'Mq', long: ['VL', 'VR', 'Mmax'],
        written: { prompt: 'Sketch (describe) the shear force and bending moment diagrams, giving key values.', model: L`SFD: constant $+${fmt(RA, 3)}$ kN from A to the load, then a step down of $${P}$ kN to $${fmt(RA - P, 3)}$ kN until B. BMD: zero at A, rising linearly to $${fmt(Mmax, 3)}$ kN·m under the load, then falling linearly to zero at B (triangle).`, rubric: ['SFD two constant segments with correct values', 'Step of magnitude P at the load', 'BMD triangular: zero at supports, peak Pab/L under the load'] },
      };
    }
    const w = rng.pick([2, 4, 5, 6, 8, 10]), xq = rng.pick([0.25, 0.75]) * Ls;
    const R = (w * Ls) / 2, Mmax = (w * Ls * Ls) / 8, Mq = R * xq - (w * xq * xq) / 2, Vq = R - w * xq;
    return {
      params: { variant: 'udl', L: Ls, w, xq },
      intro: L`A simply supported beam of span $${Ls}\,\mathrm{m}$ carries a uniformly distributed load of $${w}\,\mathrm{kN/m}$ over its whole length.`,
      figure: beamFigure(Ls, [{ type: 'udl', a: 0, b: Ls, label: `${w} kN/m` }], [[0, Ls, `${Ls} m`]]),
      concept: 'For a UDL, V(x) is linear (dV/dx = −w) and M(x) is parabolic (dM/dx = V); M is maximum where V = 0.',
      quantities: {
        Mmax: Q('the maximum bending moment', Mmax, 'kN·m', { method: L`By symmetry $R_A = R_B = wL/2$; $V = 0$ at midspan.`, working: L`$M(x) = \tfrac{wL}{2}x - \tfrac{w x^2}{2}$`, steps: [L`$R_A = wL/2 = ${u(R, 'kN', 4)}$`, L`$M_{max} = M(L/2) = \dfrac{wL^2}{8} = \dfrac{${w}(${Ls})^2}{8} = ${u(Mmax, 'kN\\cdot m', 4)}$`], distractors: [(w * Ls * Ls) / 4, (w * Ls * Ls) / 2, (w * Ls) / 4] }),
        Mq: Q(L`the bending moment at $x = ${xq}\,\mathrm{m}$ from A`, Mq, 'kN·m', { method: L`$M(x) = R_A x - wx^2/2$.`, working: L`$M(${xq}) = ${fmt(R)}(${xq}) - ${w}(${xq})^2/2$`, steps: [L`$M(${xq}) = ${fmt(R)}(${xq}) - \tfrac{${w}(${xq})^2}{2} = ${u(Mq, 'kN\\cdot m', 4)}$`], distractors: [R * xq, Mmax / 2, Mmax * (xq / Ls)] }),
        Vq: Q(L`the shear force at $x = ${xq}\,\mathrm{m}$ from A (upward on the left segment positive)`, Vq, 'kN', { prompt: L`find the shear force at $x = ${xq}\,\mathrm{m}$ (upward forces on the left-hand segment positive)`, method: L`$V(x) = R_A - wx$.`, working: L`$V = ${fmt(R)} - ${w}(${xq})$`, steps: [L`$V(${xq}) = ${fmt(R)} - ${w}(${xq}) = ${u(Vq, 'kN', 4)}$`], distractors: [-Vq, R, (w * xq) / 2] }),
        R: Q('the reaction at each support', R, 'kN', { method: 'Symmetry: each support carries half the total load.', working: L`Total load $= ${w}\times${Ls}$`, steps: [L`$R_A = R_B = \dfrac{wL}{2} = ${u(R, 'kN', 4)}$`], distractors: [w * Ls, (w * Ls) / 4, w] }),
      },
      mcq: 'Mmax', short: 'Mq', long: ['R', 'Vq', 'Mq', 'Mmax'],
    };
  },
};

// ---------------------------------------------------------------- Trusses
const triangleTruss = {
  id: 'mech.trusses.triangle', course: 'mech', topic: 'trusses', title: 'Method of joints for a triangular truss',
  scenario(rng) {
    const Ls = rng.pick([4, 6, 8]), a = rng.int(1, Ls - 1), h = rng.pick([2, 3, 4]), P = rng.pick([10, 12, 15, 20, 24]);
    const LAC = Math.hypot(a, h), LBC = Math.hypot(Ls - a, h);
    const Ay = (P * (Ls - a)) / Ls, By = (P * a) / Ls;
    const FAC = (-Ay * LAC) / h, FBC = (-By * LBC) / h, FAB = (Ay * a) / h;
    const sc = 320 / Ls, X = (m) => 60 + m * sc, Y = (m) => 170 - m * sc * 0.9;
    const C = [X(a), Y(h)];
    const body = `<polyline fill="none" stroke-width="2.5" points="${X(0)},${Y(0)} ${C[0]},${C[1]} ${X(Ls)},${Y(0)} ${X(0)},${Y(0)}"/>` +
      F.dot(X(0), Y(0)) + F.dot(X(Ls), Y(0)) + F.dot(...C) + pin(X(0), Y(0) + 4) + roller(X(Ls), Y(0) + 4) +
      arrowDown(C[0], C[1] - 50, C[1] - 4, `P = ${P} kN`) + F.text(X(0) - 14, Y(0) - 10, 'A') + F.text(X(Ls) + 14, Y(0) - 10, 'B') + F.text(C[0] + 16, C[1] + 4, 'C') +
      `<line x1="${X(0)}" y1="${Y(0) + 38}" x2="${X(Ls)}" y2="${Y(0) + 38}" stroke-width="1"/>` + F.text((X(0) + X(Ls)) / 2, Y(0) + 50, `${Ls} m (C is ${a} m from A horizontally, ${h} m above AB)`);
    const figure = F.svg(440, 240, body, 'Triangular truss ABC with load P at apex C');
    const sR = L`\sum M_A = 0:\ B_y(${Ls}) = ${P}(${a}) \Rightarrow B_y = ${u(By, 'kN', 4)};\quad A_y = ${P} - B_y = ${u(Ay, 'kN', 4)}`;
    const jA = L`\text{Joint A: } A_y + F_{AC}\tfrac{${h}}{${fmt(LAC, 4)}} = 0 \Rightarrow F_{AC} = ${u(FAC, 'kN', 4)};\quad F_{AB} + F_{AC}\tfrac{${a}}{${fmt(LAC, 4)}} = 0 \Rightarrow F_{AB} = ${u(FAB, 'kN', 4)}`;
    const jB = L`\text{Joint B: } B_y + F_{BC}\tfrac{${h}}{${fmt(LBC, 4)}} = 0 \Rightarrow F_{BC} = ${u(FBC, 'kN', 4)}`;
    const conv = '(tension positive, compression negative)';
    return {
      params: { L: Ls, a, h, P },
      intro: L`The pin-jointed truss ABC is pinned at A and on a roller at B, with AB horizontal and $${Ls}\,\mathrm{m}$ long. Joint C is $${a}\,\mathrm{m}$ horizontally from A and $${h}\,\mathrm{m}$ above AB, and carries a vertical load of $${P}\,\mathrm{kN}$. Use tension positive.`,
      figure,
      concept: 'Method of joints: find support reactions from whole-truss equilibrium, then at each joint apply ΣFx = 0 and ΣFy = 0, assuming every member is in tension (a negative result means compression).',
      quantities: {
        FAC: Q(`the force in member AC ${conv}`, FAC, 'kN', { method: 'Find the reactions, then equilibrium of joint A in the vertical direction.', working: `$${sR}$`, steps: [`$${sR}$`, `$${jA}$`, `Negative ⇒ AC is in compression.`], distractors: [-FAC, -Ay, (-Ay * h) / LAC] }),
        FAB: Q(`the force in member AB ${conv}`, FAB, 'kN', { method: 'Joint A horizontal equilibrium after finding F_AC.', working: `$${sR}$`, steps: [`$${sR}$`, `$${jA}$`, 'Positive ⇒ AB (the tie) is in tension.'], distractors: [-FAB, (Ay * h) / a, Ay] }),
        FBC: Q(`the force in member BC ${conv}`, FBC, 'kN', { method: 'Equilibrium of joint B in the vertical direction.', working: `$${sR}$`, steps: [`$${sR}$`, `$${jB}$`], distractors: [-FBC, -By, FAC] }),
        By: Q('the vertical reaction at B', By, 'kN', { method: 'Moments about A for the whole truss.', working: `$${sR}$`, steps: [`$${sR}$`], distractors: [Ay, P / 2 === By ? P : P / 2, (P * (Ls - a)) / a] }),
      },
      mcq: 'FAB', short: 'FAC', long: ['By', 'FAC', 'FAB', 'FBC'],
    };
  },
};

// ---------------------------------------------------------------- Friction
const inclineFriction = {
  id: 'mech.friction.incline', course: 'mech', topic: 'friction', title: 'Block on a rough incline',
  scenario(rng) {
    const m = rng.pick([5, 10, 15, 20, 25]), th = rng.pick([15, 20, 25, 30, 35]), ms = rng.pick([0.3, 0.4, 0.5, 0.6]), mk = Number((ms - rng.pick([0.05, 0.1])).toFixed(2));
    const W = m * g, N = W * Math.cos(rad(th)), slides = Math.tan(rad(th)) > ms;
    const fr = slides ? mk * N : W * Math.sin(rad(th));
    const Pup = W * Math.sin(rad(th)) + mk * N, Pstart = W * Math.sin(rad(th)) + ms * N;
    const aDown = slides ? g * (Math.sin(rad(th)) - mk * Math.cos(rad(th))) : 0;
    const sN = L`N = mg\cos\theta = ${m}(9.81)\cos${th}^\circ = ${u(N, 'N', 4)}`;
    return {
      params: { m, th, ms, mk },
      intro: L`A $${m}\,\mathrm{kg}$ block rests on a plane inclined at $${th}^\circ$. The coefficients of friction are $\mu_s = ${ms}$ and $\mu_k = ${fmt(mk)}$. Take $g = 9.81\,\mathrm{m/s^2}$.`,
      concept: 'Static friction adjusts up to μ_s N to prevent motion; once sliding, kinetic friction μ_k N opposes the relative motion. On an incline N = mg cos θ, and the block slides on its own if tan θ > μ_s.',
      quantities: {
        slide: { kind: 'choice', label: 'what happens when the block is released from rest', question: 'What happens when the block is released from rest?', options: ['It stays at rest (static friction holds it)', 'It slides down the plane at constant speed', 'It slides down the plane with increasing speed', 'It moves up the plane'], correct: slides ? 2 : 0,
          method: L`Compare $\tan\theta$ with $\mu_s$ (equivalently the driving force $mg\sin\theta$ with $\mu_s N$).`, working: L`$\tan${th}^\circ = ${fmt(Math.tan(rad(th)), 4)}$ vs $\mu_s = ${ms}$`,
          steps: [L`$\tan${th}^\circ = ${fmt(Math.tan(rad(th)), 4)}$ ${slides ? '>' : '\\le'} $\mu_s = ${ms}$, so the block ${slides ? 'slides down' : 'stays at rest'}.`, ...(slides ? [L`Once moving, $\mu_k = ${fmt(mk)} < \tan\theta$, so the net force down the slope is positive and it accelerates.`] : [])] },
        fr: Q('the friction force on the block after it is released from rest', fr, 'N', { method: 'First decide whether it slides. If not, friction equals mg sin θ (not μ_s N); if it slides, friction is μ_k N.', working: `$${sN}$`, steps: [`$${sN}$`, slides ? L`Slides ($\tan\theta > \mu_s$): $f = \mu_k N = ${u(fr, 'N', 4)}$` : L`At rest ($\tan\theta \le \mu_s$): $f = mg\sin\theta = ${u(fr, 'N', 4)}$ (less than $\mu_s N = ${fmt(ms * N, 4)}$)`], distractors: [ms * N, slides ? W * Math.sin(rad(th)) : mk * N, mk * W] }),
        Pup: Q('the force parallel to the plane needed to push the block up the plane at constant speed', Pup, 'N', { method: L`Sliding up: friction acts down the slope with magnitude $\mu_k N$.`, working: `$${sN}$`, steps: [`$${sN}$`, L`$P = mg\sin\theta + \mu_k N = ${fmt(W * Math.sin(rad(th)), 4)} + ${fmt(mk * N, 4)} = ${u(Pup, 'N', 4)}$`], distractors: [W * Math.sin(rad(th)) - mk * N, Pstart, W * Math.sin(rad(th))] }),
        Pstart: Q('the force parallel to the plane needed to start the block moving up the plane', Pstart, 'N', { method: L`Impending motion up the slope: friction $= \mu_s N$ acting down the slope.`, working: `$${sN}$`, steps: [`$${sN}$`, L`$P = mg\sin\theta + \mu_s N = ${u(Pstart, 'N', 4)}$`], distractors: [Pup, W * Math.sin(rad(th)) - ms * N, ms * W] }),
        aDown: Q('the acceleration of the block down the plane after release (0 if it does not move)', aDown, 'm/s²', { absTol: 0.01, method: 'Decide if it slides; if so, Newton\'s 2nd law along the slope with kinetic friction.', working: L`$a = g(\sin\theta - \mu_k\cos\theta)$ if it slides`, steps: [slides ? L`$a = 9.81(\sin${th}^\circ - ${fmt(mk)}\cos${th}^\circ) = ${u(aDown, 'm/s^2', 4)}$` : 'The block does not slide, so a = 0.'], distractors: [g * Math.sin(rad(th)), g * (Math.sin(rad(th)) - ms * Math.cos(rad(th))) + 0.5, 1.5] }),
      },
      mcq: 'slide', short: 'Pup', long: ['fr', 'Pstart', 'Pup', 'aDown'],
    };
  },
};

// ---------------------------------------------------------------- Kinematics (rectilinear)
const rectilinear = {
  id: 'mech.kinematics.rectilinear', course: 'mech', topic: 'kinematics', title: 'Rectilinear motion from a position function',
  scenario(rng) {
    const r1 = rng.int(1, 3), r2 = r1 + rng.int(1, 3), k = rng.pick([1, 2]), t2 = r2 + rng.int(1, 2);
    const x = (t) => k * (t ** 3 - 1.5 * (r1 + r2) * t * t + 3 * r1 * r2 * t);
    const v = (t) => 3 * k * (t - r1) * (t - r2), a = (t) => 3 * k * (2 * t - r1 - r2);
    const t1 = rng.pick([0, r1 + 0.5, t2]);
    const disp = x(t2), dist = Math.abs(x(r1)) + Math.abs(x(r2) - x(r1)) + Math.abs(x(t2) - x(r2));
    const b = -1.5 * (r1 + r2) * k, c = 3 * r1 * r2 * k;
    const xt = L`x(t) = ${k === 1 ? '' : k}t^3 - ${fmt(-b)}t^2 + ${c}t`;
    const vt = L`v(t) = \dot x = ${3 * k}t^2 - ${fmt(-2 * b)}t + ${c} = ${3 * k}(t - ${r1})(t - ${r2})`;
    return {
      params: { k, r1, r2, t1, t2 },
      intro: L`A particle moves along a straight line with position $${xt}$ (metres, $t$ in seconds, $t \ge 0$).`,
      concept: 'Velocity is the derivative of position and acceleration the derivative of velocity. Distance travelled differs from displacement whenever the particle reverses direction (v = 0), so split the interval at those times.',
      quantities: {
        v1: Q(L`the velocity at $t = ${t1}\,\mathrm{s}$`, v(t1), 'm/s', { absTol: 1e-6, method: 'Differentiate x(t).', working: `$${vt}$`, steps: [`$${vt}$`, L`$v(${t1}) = ${fmt(v(t1), 4)}\,\mathrm{m/s}$`], distractors: [x(t1) / (t1 || 1), -v(t1), a(t1)] }),
        a1: Q(L`the acceleration at $t = ${t1}\,\mathrm{s}$`, a(t1), 'm/s²', { absTol: 1e-6, method: 'Differentiate twice.', working: L`$a(t) = ${6 * k}t - ${fmt(-2 * b)}$`, steps: [L`$a(t) = \ddot x = ${6 * k}t - ${fmt(-2 * b)}$`, L`$a(${t1}) = ${fmt(a(t1), 4)}\,\mathrm{m/s^2}$`], distractors: [v(t1), -a(t1), 6 * k * t1] }),
        tr: Q('the later time at which the particle is momentarily at rest', r2, 's', { method: 'Solve v(t) = 0.', working: `$${vt}$`, steps: [`$${vt}$`, L`$v = 0$ at $t = ${r1}\,\mathrm{s}$ and $t = ${r2}\,\mathrm{s}$; the later is $${r2}\,\mathrm{s}$.`], distractors: [r1, (r1 + r2) / 2, r1 + r2] }),
        disp: Q(L`the displacement between $t = 0$ and $t = ${t2}\,\mathrm{s}$`, disp, 'm', { absTol: 1e-6, method: L`$\Delta x = x(${t2}) - x(0)$.`, working: `$${xt}$`, steps: [L`$x(${t2}) - x(0) = ${fmt(disp, 4)}\,\mathrm{m}$`], distractors: [dist, -disp, x(r2)] }),
        dist: Q(L`the total distance travelled between $t = 0$ and $t = ${t2}\,\mathrm{s}$`, dist, 'm', { method: 'Split the interval where v = 0 and add the absolute displacements of each piece.', working: L`Reversals at $t = ${r1}$ and $${r2}$ s.`, steps: [L`$x(0) = 0$, $x(${r1}) = ${fmt(x(r1), 4)}$, $x(${r2}) = ${fmt(x(r2), 4)}$, $x(${t2}) = ${fmt(x(t2), 4)}$`, L`Distance $= |${fmt(x(r1), 4)}| + |${fmt(x(r2) - x(r1), 4)}| + |${fmt(x(t2) - x(r2), 4)}| = ${u(dist, 'm', 4)}$`], distractors: [Math.abs(disp), Math.abs(x(r1)) + Math.abs(x(t2)), dist + Math.abs(x(r1))] }),
      },
      mcq: 'tr', short: 'dist', long: ['v1', 'a1', 'disp', 'dist'],
    };
  },
};

// ---------------------------------------------------------------- Newton's laws: incline + pulley
const inclinePulley = {
  id: 'mech.newton.incline-pulley', course: 'mech', topic: 'newton', title: 'Connected bodies on an incline',
  scenario(rng) {
    let m1, m2, th, mu, drive;
    do {
      m1 = rng.pick([4, 5, 6, 8, 10]); m2 = rng.pick([3, 4, 5, 6, 8]); th = rng.pick([20, 25, 30, 35, 40]); mu = rng.pick([0.1, 0.15, 0.2, 0.25]);
      drive = m2 * g - m1 * g * Math.sin(rad(th)) - mu * m1 * g * Math.cos(rad(th));
    } while (drive < 3);
    const a = drive / (m1 + m2), T = m2 * (g - a), N = m1 * g * Math.cos(rad(th));
    const eqs = L`m_1:\ T - m_1g\sin\theta - \mu m_1 g\cos\theta = m_1 a;\qquad m_2:\ m_2 g - T = m_2 a`;
    const sA = L`a = \dfrac{m_2 g - m_1 g\sin\theta - \mu m_1 g\cos\theta}{m_1 + m_2} = \dfrac{${fmt(m2 * g, 4)} - ${fmt(m1 * g * Math.sin(rad(th)), 4)} - ${fmt(mu * N, 4)}}{${m1 + m2}} = ${u(a, 'm/s^2', 4)}`;
    return {
      params: { m1, m2, th, mu },
      intro: L`Block 1 ($${m1}\,\mathrm{kg}$) sits on a plane inclined at $${th}^\circ$ with kinetic friction coefficient $${mu}$. It is connected by a light string over a frictionless pulley at the top of the incline to block 2 ($${m2}\,\mathrm{kg}$), which hangs vertically. When released, block 2 descends. Take $g = 9.81\,\mathrm{m/s^2}$.`,
      concept: "Draw separate free-body diagrams; resolve along the incline for block 1 (gravity component mg sin θ, friction μN with N = mg cos θ) and vertically for block 2. Both share the same acceleration magnitude and string tension.",
      quantities: {
        a: Q('the acceleration of the blocks', a, 'm/s²', { method: 'Newton\'s 2nd law for each block, then add to eliminate T.', working: `$${eqs}$`, steps: [`$${eqs}$`, `$${sA}$`], distractors: [(m2 * g) / (m1 + m2), (m2 * g - m1 * g * Math.sin(rad(th))) / (m1 + m2), drive / m2, (m2 * g - m1 * g * Math.sin(rad(th)) + mu * N) / (m1 + m2)] }),
        T: Q('the tension in the string', T, 'N', { method: L`From block 2: $T = m_2(g - a)$.`, working: `$${sA}$`, steps: [`$${eqs}$`, `$${sA}$`, L`$T = m_2(g - a) = ${u(T, 'N', 4)}$`], distractors: [m2 * g, m1 * g * Math.sin(rad(th)), m2 * (g + a)] }),
        N: Q('the normal force on block 1', N, 'N', { method: L`Perpendicular to the incline there is no acceleration: $N = m_1 g\cos\theta$.`, working: L`$N = ${m1}(9.81)\cos${th}^\circ$`, steps: [L`$N = m_1 g\cos\theta = ${u(N, 'N', 4)}$`], distractors: [m1 * g, m1 * g * Math.sin(rad(th)), m1 * g / Math.cos(rad(th))] }),
      },
      mcq: 'a', short: 'T', long: ['N', 'a', 'T'],
      written: { prompt: 'Draw (describe) the free-body diagram of block 1, naming every force and its direction.', model: 'Weight m₁g vertically down (components m₁g sin θ down the slope and m₁g cos θ into the slope); normal force N perpendicular to the incline, away from it; tension T up the slope along the string; kinetic friction μN down the slope (opposing the upward motion of block 1).', rubric: ['Weight vertical, resolved into slope components', 'Normal force perpendicular to surface', 'Tension along the string up the slope', 'Friction down the slope (opposing motion)'] },
    };
  },
};

// ---------------------------------------------------------------- Work–energy
const springLaunch = {
  id: 'mech.work-energy.spring-launch', course: 'mech', topic: 'work-energy', title: 'Spring launch onto a rough surface',
  scenario(rng) {
    const m = rng.pick([0.5, 1, 2, 2.5]), k = rng.pick([200, 400, 500, 800, 1000]), dl = rng.pick([0.05, 0.1, 0.15, 0.2]), mu = rng.pick([0.2, 0.25, 0.3, 0.4]);
    const v0 = dl * Math.sqrt(k / m), dstop = (v0 * v0) / (2 * mu * g), s = Number((dstop * rng.pick([0.3, 0.5])).toPrecision(2)), vs = Math.sqrt(v0 * v0 - 2 * mu * g * s);
    const E = 0.5 * k * dl * dl;
    const sv = L`\tfrac12 k\delta^2 = \tfrac12 m v_0^2 \Rightarrow v_0 = \delta\sqrt{k/m} = ${dl}\sqrt{${k}/${m}} = ${u(v0, 'm/s', 4)}`;
    return {
      params: { m, k, dl, mu, s },
      intro: L`A $${m}\,\mathrm{kg}$ block is pressed against a spring ($k = ${k}\,\mathrm{N/m}$), compressing it by $${fmt(dl * 100, 6)}\,\mathrm{cm}$, on a smooth horizontal surface. When released, the block leaves the spring and slides onto a rough horizontal section with $\mu_k = ${mu}$. Take $g = 9.81\,\mathrm{m/s^2}$.`,
      concept: 'Work–energy principle: T₁ + ΣU₁→₂ = T₂. Spring work = ½kδ² (released), friction work = −μ_k N s.',
      quantities: {
        E: Q('the elastic energy stored in the spring', E, 'J', { method: L`$U = \tfrac12 k\delta^2$.`, working: L`$\tfrac12(${k})(${dl})^2$`, steps: [L`$U = \tfrac12 k\delta^2 = ${u(E, 'J', 4)}$`], distractors: [k * dl * dl, 0.5 * k * dl, k * dl] }),
        v0: Q('the speed of the block when it leaves the spring', v0, 'm/s', { method: 'Spring energy converts to kinetic energy on the smooth section.', working: `$${sv}$`, steps: [`$${sv}$`], distractors: [Math.sqrt((k * dl) / m), (dl * k) / m, Math.sqrt((2 * k) / m) * dl] }),
        dstop: Q('the distance the block slides on the rough section before stopping', dstop, 'm', { method: L`Kinetic energy is removed by friction: $\tfrac12 m v_0^2 = \mu_k m g\,d$.`, working: `$${sv}$`, steps: [`$${sv}$`, L`$d = \dfrac{v_0^2}{2\mu_k g} = \dfrac{${fmt(v0, 4)}^2}{2(${mu})(9.81)} = ${u(dstop, 'm', 4)}$`], distractors: [(v0 * v0) / (mu * g), (v0 * v0) / (2 * g), E / (mu * g)] }),
        vs: Q(L`the speed after sliding $${s}\,\mathrm{m}$ on the rough section`, vs, 'm/s', { method: L`$\tfrac12 mv^2 = \tfrac12 m v_0^2 - \mu_k m g s$.`, working: `$${sv}$`, steps: [`$${sv}$`, L`$v = \sqrt{v_0^2 - 2\mu_k g s} = \sqrt{${fmt(v0 * v0, 4)} - 2(${mu})(9.81)(${s})} = ${u(vs, 'm/s', 4)}$`], distractors: [v0 - mu * g * s, Math.sqrt(v0 * v0 - mu * g * s), v0 / 2] }),
      },
      mcq: 'v0', short: 'dstop', long: ['E', 'v0', 'dstop', 'vs'],
    };
  },
};

// ---------------------------------------------------------------- Impulse–momentum
const impulse = {
  id: 'mech.impulse.pulse-bounce', course: 'mech', topic: 'impulse-momentum', title: 'Impulse from a force pulse and a bouncing ball',
  scenario(rng) {
    if (rng.chance(0.5)) {
      const m = rng.pick([2, 4, 5, 8, 10]), v0 = rng.pick([0, 1, 2, 3]), Fm = rng.pick([100, 200, 300, 400, 500]), dt = rng.pick([0.05, 0.1, 0.2]);
      const J = 0.5 * Fm * dt, v1 = v0 + J / m, Favg = J / dt;
      return {
        params: { variant: 'pulse', m, v0, Fm, dt },
        intro: L`A $${m}\,\mathrm{kg}$ body moving at $${v0}\,\mathrm{m/s}$ on a frictionless surface is struck by a force in its direction of motion. The force rises linearly from 0 to $${Fm}\,\mathrm{N}$ and falls linearly back to 0, lasting $${fmt(dt * 1000, 6)}\,\mathrm{ms}$ in total (a triangular pulse).`,
        concept: 'Impulse J = ∫F dt = area under the force–time graph = change in momentum mΔv.',
        quantities: {
          J: Q('the impulse delivered', J, 'N·s', { method: 'Area of the triangular force–time graph.', working: L`$J = \tfrac12 F_{max}\Delta t$`, steps: [L`$J = \tfrac12(${Fm})(${dt}) = ${u(J, 'N\\cdot s', 4)}$`], distractors: [Fm * dt, J / 2, Fm * dt * 2] }),
          v1: Q('the speed of the body after the pulse', v1, 'm/s', { method: L`$m v_1 = m v_0 + J$.`, working: L`$J = ${fmt(J)}\,\mathrm{N\cdot s}$`, steps: [L`$J = \tfrac12 F_{max}\Delta t = ${fmt(J, 4)}\,\mathrm{N\cdot s}$`, L`$v_1 = v_0 + J/m = ${v0} + ${fmt(J, 4)}/${m} = ${u(v1, 'm/s', 4)}$`], distractors: [v0 + (Fm * dt) / m, J / m, v0 + J / (2 * m)] }),
          Favg: Q('the average force during the pulse', Favg, 'N', { method: L`$F_{avg} = J/\Delta t$.`, working: L`$J/\Delta t$`, steps: [L`$F_{avg} = J/\Delta t = ${u(Favg, 'N', 4)}$`], distractors: [Fm, Fm / 4, m * v1] }),
        },
        mcq: 'J', short: 'v1', long: ['J', 'v1', 'Favg'],
      };
    }
    const m = rng.pick([0.05, 0.1, 0.2, 0.5]), h1 = rng.pick([1, 1.5, 2, 2.5, 3]), h2 = Number((h1 * rng.pick([0.36, 0.49, 0.64])).toPrecision(3)), dt = rng.pick([0.005, 0.01, 0.02]);
    const va = Math.sqrt(2 * g * h1), vb = Math.sqrt(2 * g * h2), e = vb / va, J = m * (va + vb), Favg = J / dt;
    return {
      params: { variant: 'bounce', m, h1, h2, dt },
      intro: L`A $${fmt(m * 1000, 6)}\,\mathrm{g}$ ball is dropped from rest from a height of $${h1}\,\mathrm{m}$ onto a rigid floor and rebounds to a height of $${h2}\,\mathrm{m}$. Contact lasts $${fmt(dt * 1000, 6)}\,\mathrm{ms}$. Take $g = 9.81\,\mathrm{m/s^2}$ and ignore air resistance.`,
      concept: 'Impulse = change in momentum (a vector — the velocity reverses). The coefficient of restitution e = (speed of separation)/(speed of approach).',
      quantities: {
        e: Q('the coefficient of restitution', e, '', { method: L`$v = \sqrt{2gh}$ before and after impact; $e = v_{after}/v_{before} = \sqrt{h_2/h_1}$.`, working: L`$e = \sqrt{${h2}/${h1}}$`, steps: [L`$v_1 = \sqrt{2g(${h1})} = ${fmt(va, 4)}$, $v_2 = \sqrt{2g(${h2})} = ${fmt(vb, 4)}$ m/s`, L`$e = v_2/v_1 = ${fmt(e, 4)}$`], distractors: [h2 / h1, 1 - h2 / h1, Math.sqrt(h1 / h2) / 2] }),
        J: Q('the magnitude of the impulse from the floor', J, 'N·s', { method: 'Momentum change with the direction reversal: J = m(v_before + v_after).', working: L`$v_1 = ${fmt(va, 4)}$ m/s down, $v_2 = ${fmt(vb, 4)}$ m/s up`, steps: [L`$J = m(v_1 + v_2) = ${m}(${fmt(va, 4)} + ${fmt(vb, 4)}) = ${u(J, 'N\\cdot s', 4)}$`], distractors: [m * (va - vb), m * va, 2 * m * va] }),
        Favg: Q('the average force exerted by the floor during contact (ignore gravity during the impact)', Favg, 'N', { method: L`$F_{avg} = J/\Delta t$.`, working: L`$J = m(v_1 + v_2)$`, steps: [L`$F_{avg} = J/\Delta t = ${fmt(J, 4)}/${dt} = ${u(Favg, 'N', 4)}$`], distractors: [(m * (va - vb)) / dt, (m * va) / dt, J * dt] }),
      },
      mcq: 'e', short: 'J', long: ['e', 'J', 'Favg'],
    };
  },
};

// ---------------------------------------------------------------- Rotational dynamics
const pulleyMass = {
  id: 'mech.rot-dynamics.pulley-mass', course: 'mech', topic: 'rot-dynamics', title: 'Mass hanging from a pulley with inertia',
  scenario(rng) {
    const M = rng.pick([2, 4, 5, 6, 10]), R = rng.pick([0.1, 0.15, 0.2, 0.25]), m = rng.pick([1, 2, 3, 4, 5]), h = rng.pick([0.5, 1, 2]);
    const a = (m * g) / (m + M / 2), alpha = a / R, T = m * (g - a), v = Math.sqrt(2 * a * h);
    const eqs = L`m g - T = m a,\qquad TR = I\alpha = \tfrac12 MR^2\cdot\dfrac{a}{R}\ \Rightarrow\ T = \tfrac12 M a`;
    const sA = L`a = \dfrac{mg}{m + M/2} = \dfrac{${m}(9.81)}{${m} + ${M / 2}} = ${u(a, 'm/s^2', 4)}`;
    return {
      params: { M, R, m, h },
      intro: L`A light cord is wrapped around a uniform solid disc pulley (mass $${M}\,\mathrm{kg}$, radius $${fmt(R * 100, 6)}\,\mathrm{cm}$) that rotates on a frictionless fixed axle. A $${m}\,\mathrm{kg}$ mass hangs from the free end of the cord and is released from rest. Take $g = 9.81\,\mathrm{m/s^2}$.`,
      concept: 'Combine Newton\'s 2nd law for the hanging mass with ΣM = Iα for the pulley, linked by the no-slip condition a = αR. For a solid disc I = ½MR².',
      quantities: {
        a: Q('the acceleration of the hanging mass', a, 'm/s²', { method: 'Write F = ma for the mass and τ = Iα for the pulley, then eliminate T using a = αR.', working: `$${eqs}$`, steps: [`$${eqs}$`, `$${sA}$`], distractors: [g, (m * g) / (m + M), (m * g) / (m + 2 * M)] }),
        alpha: Q('the angular acceleration of the pulley', alpha, 'rad/s²', { method: L`$\alpha = a/R$.`, working: `$${sA}$`, steps: [`$${sA}$`, L`$\alpha = a/R = ${u(alpha, 'rad/s^2', 4)}$`], distractors: [a * R, g / R, alpha / 2] }),
        T: Q('the tension in the cord', T, 'N', { method: L`$T = m(g - a)$ or $T = \tfrac12 Ma$.`, working: `$${sA}$`, steps: [`$${sA}$`, L`$T = m(g - a) = ${u(T, 'N', 4)}$`], distractors: [m * g, M * a, m * a] }),
        v: Q(L`the speed of the mass after it has fallen $${h}\,\mathrm{m}$`, v, 'm/s', { method: 'Constant acceleration from rest (or energy conservation including the pulley KE).', working: L`$v^2 = 2ah$`, steps: [`$${sA}$`, L`$v = \sqrt{2ah} = ${u(v, 'm/s', 4)}$`], distractors: [Math.sqrt(2 * g * h), Math.sqrt(a * h), a * h] }),
      },
      mcq: 'a', short: 'T', long: ['a', 'alpha', 'T', 'v'],
    };
  },
};

// ---------------------------------------------------------------- Stress–strain: stepped bar
const steppedBar = {
  id: 'mech.stress-strain.stepped-bar', course: 'mech', topic: 'stress-strain', title: 'Axially loaded stepped bar',
  scenario(rng) {
    const P = rng.pick([20, 30, 40, 50, 60, 80]), d1 = rng.pick([20, 25, 30]), d2 = d1 + rng.pick([10, 15, 20]);
    const L1 = rng.pick([0.5, 0.8, 1]), L2 = rng.pick([0.4, 0.6, 1.2]);
    const mat = rng.pick([{ n: 'steel', E: 200 }, { n: 'aluminium', E: 70 }, { n: 'brass', E: 100 }]);
    const A1 = (Math.PI * d1 * d1) / 4, A2 = (Math.PI * d2 * d2) / 4; // mm²
    const s1 = (P * 1e3) / A1, s2 = (P * 1e3) / A2; // MPa
    const del = ((P * 1e3 * L1 * 1e3) / (A1 * mat.E * 1e3) + (P * 1e3 * L2 * 1e3) / (A2 * mat.E * 1e3)); // mm
    const eps1 = s1 / (mat.E * 1e3);
    const sA = L`A_1 = \tfrac{\pi}{4}(${d1})^2 = ${fmt(A1, 4)}\,\mathrm{mm^2},\quad A_2 = \tfrac{\pi}{4}(${d2})^2 = ${fmt(A2, 4)}\,\mathrm{mm^2}`;
    return {
      params: { P, d1, d2, L1, L2, E: mat.E },
      intro: L`A ${mat.n} bar ($E = ${mat.E}\,\mathrm{GPa}$) consists of two solid circular segments: segment 1 has diameter $${d1}\,\mathrm{mm}$ and length $${L1}\,\mathrm{m}$; segment 2 has diameter $${d2}\,\mathrm{mm}$ and length $${L2}\,\mathrm{m}$. It carries an axial tensile load of $${P}\,\mathrm{kN}$ at its ends. Assume linear-elastic behaviour.`,
      concept: 'Normal stress σ = P/A; strain ε = σ/E; elongation δ = PL/(AE). Segments in series carry the same force, so elongations add.',
      quantities: {
        s1: Q('the normal stress in segment 1', s1, 'MPa', { method: L`$\sigma = P/A$ (N/mm² = MPa).`, working: `$${sA}$`, steps: [`$${sA}$`, L`$\sigma_1 = \dfrac{${P}\times10^3}{${fmt(A1, 4)}} = ${u(s1, 'MPa', 4)}$`], distractors: [s2, (P * 1e3) / (Math.PI * d1 * d1), (P * 1e3) / (Math.PI * d1)] }),
        s2: Q('the normal stress in segment 2', s2, 'MPa', { method: L`$\sigma = P/A$.`, working: `$${sA}$`, steps: [`$${sA}$`, L`$\sigma_2 = \dfrac{${P}\times10^3}{${fmt(A2, 4)}} = ${u(s2, 'MPa', 4)}$`], distractors: [s1, (P * 1e3) / (Math.PI * d2 * d2), s1 * (d1 / d2)] }),
        eps1: Q('the axial strain in segment 1 (in microstrain, με)', eps1 * 1e6, 'με', { prompt: 'find the axial strain in segment 1, in microstrain', method: L`$\varepsilon = \sigma/E$.`, working: L`$\varepsilon_1 = ${fmt(s1, 4)}/(${mat.E}\times10^3)$`, steps: [L`$\varepsilon_1 = \sigma_1/E = ${fmt(s1, 4)}\,\mathrm{MPa}/${fmt(mat.E * 1000, 6)}\,\mathrm{MPa} = ${fmt(eps1 * 1e6, 4)}\times10^{-6}$`], distractors: [s1 / mat.E, (s2 / (mat.E * 1e3)) * 1e6, eps1 * 1e3] }),
        del: Q('the total elongation of the bar', del, 'mm', { method: L`$\delta = \sum \dfrac{P L_i}{A_i E}$ (consistent units: N, mm, MPa).`, working: `$${sA}$`, steps: [`$${sA}$`, L`$\delta = \dfrac{${P}\times10^3}{${mat.E}\times10^3}\left(\dfrac{${fmt(L1 * 1000, 6)}}{${fmt(A1, 4)}} + \dfrac{${fmt(L2 * 1000, 6)}}{${fmt(A2, 4)}}\right) = ${u(del, 'mm', 4)}$`], distractors: [(P * 1e3 * (L1 + L2) * 1e3) / (A1 * mat.E * 1e3), (P * 1e3 * (L1 + L2) * 1e3) / (A2 * mat.E * 1e3), del * 1000] }),
      },
      mcq: 's1', short: 'del', long: ['s1', 's2', 'eps1', 'del'],
    };
  },
};

// ---------------------------------------------------------------- Beam bending
const bendingStress = {
  id: 'mech.beam-bending.rect-section', course: 'mech', topic: 'beam-bending', title: 'Bending stress in a rectangular beam',
  scenario(rng) {
    const Ls = rng.pick([2, 3, 4, 5, 6]), b = rng.pick([50, 75, 100, 150]), h = rng.pick([150, 200, 250, 300]);
    const central = rng.chance(0.5), P = rng.pick([5, 10, 15, 20, 30]), w = rng.pick([2, 4, 5, 8, 10]);
    const M = central ? (P * Ls) / 4 : (w * Ls * Ls) / 8; // kN·m
    const I = (b * h ** 3) / 12; // mm^4
    const c = h / 2, sig = (M * 1e6 * c) / I, sallow = rng.pick([8, 10, 12, 165]);
    const S = (b * h * h) / 6;
    const yq = h / 4, sq = (M * 1e6 * yq) / I;
    const loadTxt = central ? L`a central point load of $${P}\,\mathrm{kN}$` : L`a uniformly distributed load of $${w}\,\mathrm{kN/m}$ over the full span`;
    const sM = central ? L`M_{max} = \dfrac{PL}{4} = \dfrac{${P}(${Ls})}{4} = ${u(M, 'kN\\cdot m', 4)}` : L`M_{max} = \dfrac{wL^2}{8} = \dfrac{${w}(${Ls})^2}{8} = ${u(M, 'kN\\cdot m', 4)}`;
    const sI = L`I = \dfrac{bh^3}{12} = \dfrac{${b}(${h})^3}{12} = ${fmt(I, 4)}\,\mathrm{mm^4}`;
    return {
      params: { L: Ls, b, h, central, P, w },
      intro: L`A simply supported beam of span $${Ls}\,\mathrm{m}$ with a solid rectangular cross-section $${b}\,\mathrm{mm}$ wide and $${h}\,\mathrm{mm}$ deep carries ${loadTxt}. Neglect self-weight.`,
      concept: 'Flexure formula: σ = My/I, maximum at the extreme fibre y = c = h/2. For a rectangle I = bh³/12 about the centroidal axis; the section modulus S = I/c = bh²/6.',
      quantities: {
        M: Q('the maximum bending moment', M, 'kN·m', { method: central ? 'Point load at midspan: M_max = PL/4.' : 'UDL: M_max = wL²/8 at midspan.', working: `$${sM}$`, steps: [`$${sM}$`], distractors: central ? [(P * Ls) / 2, (P * Ls) / 8, P * Ls] : [(w * Ls * Ls) / 2, (w * Ls * Ls) / 4, (w * Ls) / 8] }),
        I: Q('the second moment of area about the neutral axis (in 10⁶ mm⁴)', I / 1e6, '×10⁶ mm⁴', { prompt: 'find the second moment of area I about the neutral axis, in units of 10⁶ mm⁴', method: L`$I = bh^3/12$ about the centroidal axis parallel to the width.`, working: `$${sI}$`, steps: [`$${sI}$`], distractors: [(h * b ** 3) / 12 / 1e6, (b * h ** 3) / 3 / 1e6, (b * h * h) / 6 / 1e6] }),
        sig: Q('the maximum bending stress', sig, 'MPa', { method: L`$\sigma_{max} = M c/I$ with $c = h/2$ (use N·mm and mm).`, working: `$${sM}$; $${sI}$`, steps: [`$${sM}$`, `$${sI}$`, L`$\sigma_{max} = \dfrac{Mc}{I} = \dfrac{${fmt(M * 1e6, 4)}\times${c}}{${fmt(I, 4)}} = ${u(sig, 'MPa', 4)}$`], distractors: [(M * 1e6 * h) / I, (M * 1e3 * c) / I, (M * 1e6) / (b * h * h) * 12] }),
        sq: Q(L`the bending stress at $${yq}\,\mathrm{mm}$ from the neutral axis at the section of maximum moment`, sq, 'MPa', { method: 'Stress varies linearly with distance from the neutral axis: σ = My/I.', working: `$${sM}$; $${sI}$`, steps: [`$${sM}$`, `$${sI}$`, L`$\sigma = \dfrac{M y}{I} = \dfrac{${fmt(M * 1e6, 4)}\times${yq}}{${fmt(I, 4)}} = ${u(sq, 'MPa', 4)}$`], distractors: [sig, sig / 4, sig * 0.75] }),
      },
      mcq: 'I', short: 'sig', long: ['M', 'I', 'sig', 'sq'],
      written: { prompt: `If the same beam were laid flat (${h} mm wide and ${b} mm deep), how would the maximum bending stress change? Explain.`, model: L`Laid flat, $I' = hb^3/12$ and $c' = b/2$, so $\sigma' = M/S'$ with $S' = hb^2/6$ instead of $S = bh^2/6$. The stress increases by the factor $S/S' = h/b = ${fmt(h / b, 3)}$, because depth is much more effective than width at resisting bending (I ∝ depth³).`, rubric: ['Uses I = (new b)(new h)³/12 or section modulus', `Stress increases by factor h/b = ${fmt(h / b, 3)}`, 'Explains depth contributes cubically to I'] },
    };
  },
};

// ---------------------------------------------------------------- Torsion
const shaftTorsion = {
  id: 'mech.torsion.shaft', course: 'mech', topic: 'torsion', title: 'Power transmission by a circular shaft',
  scenario(rng) {
    const Pk = rng.pick([5, 10, 15, 20, 30, 50]), N = rng.pick([600, 900, 1200, 1500, 1800, 3000]), d = rng.pick([30, 40, 50, 60]), Ls = rng.pick([0.5, 1, 1.5, 2]);
    const hollow = rng.chance(0.4), di = hollow ? d * rng.pick([0.5, 0.6, 0.75]) : 0, G = 80;
    const w = (2 * Math.PI * N) / 60, T = (Pk * 1e3) / w; // N·m
    const J = (Math.PI * (d ** 4 - di ** 4)) / 32; // mm^4
    const tau = (T * 1e3 * (d / 2)) / J, phi = deg((T * 1e3 * Ls * 1e3) / (G * 1e3 * J)), taui = hollow ? (tau * di) / d : 0;
    const sT = L`\omega = \dfrac{2\pi(${N})}{60} = ${fmt(w, 4)}\,\mathrm{rad/s},\quad T = \dfrac{P}{\omega} = \dfrac{${Pk}\times10^3}{${fmt(w, 4)}} = ${u(T, 'N\\cdot m', 4)}`;
    const sJ = hollow ? L`J = \dfrac{\pi(d_o^4 - d_i^4)}{32} = \dfrac{\pi(${d}^4 - ${di}^4)}{32} = ${fmt(J, 4)}\,\mathrm{mm^4}` : L`J = \dfrac{\pi d^4}{32} = \dfrac{\pi(${d})^4}{32} = ${fmt(J, 4)}\,\mathrm{mm^4}`;
    return {
      params: { P: Pk, N, d, di, L: Ls, G },
      intro: L`A ${hollow ? `hollow circular steel shaft (outer diameter $${d}\\,\\mathrm{mm}$, inner diameter $${di}\\,\\mathrm{mm}$)` : `solid circular steel shaft of diameter $${d}\\,\\mathrm{mm}$`} and length $${Ls}\,\mathrm{m}$ transmits $${Pk}\,\mathrm{kW}$ at $${N}\,\mathrm{rpm}$. Take $G = ${G}\,\mathrm{GPa}$.`,
      concept: 'Power P = Tω. Elastic torsion of circular shafts: τ = Tr/J (maximum at the outer surface) and angle of twist φ = TL/(GJ), with polar moment J = πd⁴/32 (solid) or π(d_o⁴ − d_i⁴)/32 (hollow).',
      quantities: {
        T: Q('the torque transmitted', T, 'N·m', { method: L`$T = P/\omega$ with $\omega = 2\pi N/60$.`, working: `$${sT}$`, steps: [`$${sT}$`], distractors: [(Pk * 1e3) / N, (Pk * 1e3 * 60) / N, (Pk * 1e3) / (2 * Math.PI * N)] }),
        tau: Q('the maximum shear stress in the shaft', tau, 'MPa', { method: L`$\tau_{max} = T c/J$ with $c = d_o/2$.`, working: `$${sT}$; $${sJ}$`, steps: [`$${sT}$`, `$${sJ}$`, L`$\tau_{max} = \dfrac{T c}{J} = \dfrac{${fmt(T * 1e3, 4)}\times${d / 2}}{${fmt(J, 4)}} = ${u(tau, 'MPa', 4)}$`], distractors: [(T * 1e3 * d) / J, (16 * T * 1e3) / (Math.PI * d ** 3) * (hollow ? 1 : 2), tau / 2] }),
        phi: Q('the angle of twist over the shaft length', phi, '°', { method: L`$\phi = \dfrac{TL}{GJ}$ in radians, then convert to degrees.`, working: `$${sT}$; $${sJ}$`, steps: [`$${sT}$`, `$${sJ}$`, L`$\phi = \dfrac{${fmt(T * 1e3, 4)}\times${fmt(Ls * 1000, 6)}}{${fmt(G * 1000, 6)}\times${fmt(J, 4)}} = ${fmt(rad(phi), 4)}\,\mathrm{rad} = ${fmt(phi, 4)}^\circ$`], distractors: [rad(phi), phi * 2, phi / (2 * Math.PI)] }),
        J: Q('the polar second moment of area J (in 10³ mm⁴)', J / 1e3, '×10³ mm⁴', { prompt: 'find the polar second moment of area J, in units of 10³ mm⁴', method: hollow ? L`$J = \pi(d_o^4 - d_i^4)/32$.` : L`$J = \pi d^4/32$.`, working: `$${sJ}$`, steps: [`$${sJ}$`], distractors: [(Math.PI * (d ** 4 - di ** 4)) / 64 / 1e3, (Math.PI * d ** 4) / 16 / 1e3, (Math.PI * (d - di) ** 4) / 32 / 1e3] }),
      },
      mcq: 'T', short: 'tau', long: ['T', 'J', 'tau', 'phi'],
    };
  },
};

export const MECHANICS_GENERATORS = [beamReactions, ssBeamSFBM, triangleTruss, inclineFriction, rectilinear, inclinePulley, springLaunch, impulse, pulleyMass, steppedBar, bendingStress, shaftTorsion];
