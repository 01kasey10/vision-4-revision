// ENGN3516 Energy generators. Verified by tests/py/verify_energy.py.
import { L, fmt, u } from './util.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });
const H8760 = 8760;

// ---------------------------------------------------------------- Conversion efficiencies
const chain = {
  id: 'energy.efficiency.chain', course: 'energy', topic: 'efficiency', title: 'Efficiency of a conversion chain',
  scenario(rng) {
    const eb = rng.pick([0.85, 0.88, 0.9, 0.92]), et = rng.pick([0.38, 0.4, 0.42, 0.45]), eg = rng.pick([0.97, 0.98, 0.985]), etr = rng.pick([0.92, 0.94, 0.95]), em = rng.pick([0.85, 0.9, 0.93]);
    const eta = eb * et * eg * etr * em, Wout = rng.pick([10, 20, 50, 100]); // MWh useful
    const Ein = (Wout * 3.6) / eta; // GJ
    const lossT = (Wout / (etr * em)) * (1 - etr); // MWh lost in transmission
    const ePlant = eb * et * eg;
    const sE = L`\eta = \eta_b\eta_t\eta_g\eta_{tr}\eta_m = ${eb}\times${et}\times${eg}\times${etr}\times${em} = ${fmt(eta, 4)}`;
    return {
      params: { eb, et, eg, etr, em, Wout },
      intro: L`Electricity from a coal plant drives an electric motor. Stage efficiencies: boiler $${eb}$, turbine (thermal-to-mechanical) $${et}$, generator $${eg}$, transmission and distribution $${etr}$, motor $${em}$. The motor delivers $${Wout}\,\mathrm{MWh}$ of mechanical work.`,
      concept: 'For energy conversions in series, the overall efficiency is the product of the stage efficiencies; energy into a stage = energy out of it ÷ its efficiency.',
      quantities: {
        eta: Q('the overall efficiency from fuel chemical energy to motor shaft work (as a fraction)', eta, '', { method: 'Multiply the efficiencies of all stages in series.', working: `$${sE}$`, steps: [`$${sE}$`], distractors: [(eb + et + eg + etr + em) / 5, et * em, eb * et * eg] }),
        Ein: Q('the fuel chemical energy required', Ein, 'GJ', { method: 'Fuel energy = useful output ÷ overall efficiency (1 MWh = 3.6 GJ).', working: `$${sE}$`, steps: [`$${sE}$`, L`$E_{in} = \dfrac{${Wout}\times3.6}{${fmt(eta, 4)}} = ${u(Ein, 'GJ', 4)}$`], distractors: [Wout * 3.6 * eta, Wout / eta, (Wout * 3.6) / et] }),
        ePlant: Q('the power-station efficiency (fuel to electricity at the generator terminals)', ePlant, '', { method: 'Product of boiler, turbine and generator efficiencies.', working: L`$${eb}\times${et}\times${eg}$`, steps: [L`$\eta_{plant} = ${eb}\times${et}\times${eg} = ${fmt(ePlant, 4)}$`], distractors: [et, eta, eb * et] }),
        lossT: Q('the energy lost in transmission and distribution', lossT, 'MWh', { method: 'Work backwards: energy entering the motor = W/η_m; energy entering T&D = that ÷ η_tr; loss = difference.', working: L`$E_{motor,in} = ${Wout}/${em}$`, steps: [L`$E_{motor,in} = ${Wout}/${em} = ${fmt(Wout / em, 4)}\,\mathrm{MWh}$`, L`$E_{T\&D,in} = ${fmt(Wout / em, 4)}/${etr} = ${fmt(Wout / (em * etr), 4)}\,\mathrm{MWh}$`, L`Loss $= ${u(lossT, 'MWh', 4)}$`], distractors: [Wout * (1 - etr), (Wout / em) * (1 - etr), lossT * em] }),
      },
      mcq: 'eta', short: 'Ein', long: ['ePlant', 'eta', 'Ein', 'lossT'],
      written: { prompt: 'Which stage dominates the losses, and why is this efficiency limited by physics rather than engineering quality?', model: 'The thermal-to-mechanical (turbine/heat-engine) stage, at roughly 40%. A heat engine is bounded by the Carnot limit 1 − T_C/T_H set by the steam and cooling temperatures (second law), so most of the fuel energy must be rejected as heat; the other stages are electrical/mechanical conversions that can approach 90–99%.', rubric: ['Identifies the turbine / heat-engine stage', 'Cites the second law / Carnot limit', 'Contrasts with high-efficiency electrical stages'] },
    };
  },
};

// ---------------------------------------------------------------- Thermal power plants
const FUELS = [{ n: 'black coal', hv: 25 }, { n: 'brown coal', hv: 10 }, { n: 'natural gas', hv: 50 }];
const heatRate = {
  id: 'energy.thermal.heat-rate', course: 'energy', topic: 'thermal-plants', title: 'Heat rate and fuel use of a thermal plant',
  scenario(rng) {
    const P = rng.pick([300, 500, 660, 700, 1000]), eta = rng.pick([0.3, 0.33, 0.36, 0.4, 0.45]), Fu = rng.pick(FUELS), cf = rng.pick([0.6, 0.7, 0.8, 0.85]);
    const HR = 3600 / eta, mdot = P / (eta * Fu.hv), annual = (mdot * 3600 * H8760 * cf) / 1e9, Qrej = P * (1 / eta - 1);
    const sM = L`\dot m = \dfrac{P}{\eta\,HV} = \dfrac{${P}\,\mathrm{MW}}{${eta}\times${Fu.hv}\,\mathrm{MJ/kg}} = ${u(mdot, 'kg/s', 4)}`;
    return {
      params: { P, eta, hv: Fu.hv, cf },
      intro: L`A ${Fu.n}-fired power station has a net electrical output of $${P}\,\mathrm{MW}$ and a net efficiency of $${fmt(eta * 100, 6)}\%$. The fuel's heating value is $${Fu.hv}\,\mathrm{MJ/kg}$.`,
      concept: 'Heat rate = fuel energy input per unit electrical output = 3600/η kJ/kWh. Fuel mass flow = fuel power ÷ heating value. Energy not converted to electricity is rejected as heat (mostly to the cooling system).',
      quantities: {
        HR: Q('the heat rate', HR, 'kJ/kWh', { method: L`$HR = 3600/\eta$ (1 kWh = 3600 kJ).`, working: L`$3600/${eta}$`, steps: [L`$HR = \dfrac{3600\,\mathrm{kJ/kWh}}{${eta}} = ${u(HR, 'kJ/kWh', 5)}$`], distractors: [3600 * eta, 1 / eta, 3600 / (1 - eta)] }),
        mdot: Q('the fuel mass flow rate', mdot, 'kg/s', { method: 'Fuel power = P/η; divide by heating value.', working: `$${sM}$`, steps: [`$${sM}$`], distractors: [(P * eta) / Fu.hv, P / Fu.hv, (P / eta) / Fu.hv / 3.6] }),
        annual: Q(L`the annual fuel consumption at a capacity factor of $${cf}$`, annual, 'Mt', { prompt: L`find the annual fuel consumption (in megatonnes) at a capacity factor of $${cf}$`, method: 'Multiply the full-load fuel flow by the hours of equivalent full-load operation (8760 × CF).', working: `$${sM}$`, steps: [`$${sM}$`, L`$m = ${fmt(mdot, 4)}\times3600\times8760\times${cf} = ${fmt(annual * 1e9, 4)}\,\mathrm{kg} = ${u(annual, 'Mt', 4)}$`], distractors: [annual / cf, annual * 1000, annual * 24] }),
        Qrej: Q('the rate of heat rejected (assume all losses are rejected as heat)', Qrej, 'MW', { method: L`$\dot Q_{rej} = \dot Q_{in} - P = P(1/\eta - 1)$.`, working: L`$\dot Q_{in} = ${P}/${eta}$`, steps: [L`$\dot Q_{in} = ${P}/${eta} = ${fmt(P / eta, 4)}\,\mathrm{MW}$`, L`$\dot Q_{rej} = ${fmt(P / eta, 4)} - ${P} = ${u(Qrej, 'MW', 4)}$`], distractors: [P / eta, P * (1 - eta), P * eta] }),
      },
      mcq: 'HR', short: 'mdot', long: ['HR', 'mdot', 'annual', 'Qrej'],
    };
  },
};

// ---------------------------------------------------------------- Solar / wind / hydro
const renewables = {
  id: 'energy.renewables.wind-solar-hydro', course: 'energy', topic: 'renewables', title: 'Wind, solar PV and hydro power output',
  scenario(rng) {
    const v = rng.pick(['wind', 'pv', 'hydro']);
    if (v === 'wind') {
      const D = rng.pick([80, 100, 120, 136, 150]), ws = rng.pick([6, 7, 8, 9, 10]), Cp = rng.pick([0.4, 0.42, 0.45]), eta = rng.pick([0.9, 0.92, 0.95]), rho = 1.225;
      const A = (Math.PI * D * D) / 4, Pw = 0.5 * rho * A * ws ** 3 / 1e6, Pe = Pw * Cp * eta, P12 = Pe * 1.2 ** 3;
      const sP = L`P_{wind} = \tfrac12\rho A v^3 = \tfrac12(1.225)\left(\tfrac{\pi}{4}${D}^2\right)(${ws})^3 = ${u(Pw, 'MW', 4)}`;
      return {
        params: { variant: v, D, ws, Cp, eta },
        intro: L`A wind turbine has rotor diameter $${D}\,\mathrm{m}$, power coefficient $C_p = ${Cp}$ and drivetrain/generator efficiency $${eta}$. Take air density $\rho = 1.225\,\mathrm{kg/m^3}$ and a steady wind of $${ws}\,\mathrm{m/s}$ (below rated speed).`,
        concept: 'Wind power through the rotor disc P = ½ρAv³; the turbine extracts a fraction C_p (Betz limit 16/27 ≈ 0.593). Power scales with the cube of wind speed and the square of diameter.',
        quantities: {
          Pw: Q('the power in the wind passing through the rotor area', Pw, 'MW', { method: L`$P = \tfrac12\rho A v^3$ with $A = \pi D^2/4$.`, working: `$${sP}$`, steps: [`$${sP}$`], distractors: [0.5 * rho * (Math.PI * D * D) * ws ** 3 / 1e6, 0.5 * rho * A * ws ** 2 / 1e6 * 10, rho * A * ws ** 3 / 1e6] }),
          Pe: Q('the electrical output', Pe, 'MW', { method: L`$P_e = C_p\,\eta\,P_{wind}$.`, working: `$${sP}$`, steps: [`$${sP}$`, L`$P_e = ${Cp}\times${eta}\times${fmt(Pw, 4)} = ${u(Pe, 'MW', 4)}$`], distractors: [Pw * Cp, Pw * eta, Pw * 0.593] }),
          P12: Q('the electrical output if the wind speed rises by 20% (still below rated)', P12, 'MW', { method: L`$P \propto v^3$.`, working: L`Factor $1.2^3 = 1.728$`, steps: [L`$P_e' = ${fmt(Pe, 4)}\times1.2^3 = ${u(P12, 'MW', 4)}$`], distractors: [Pe * 1.2, Pe * 1.44, Pe * 1.2 ** 2.5] }),
        },
        mcq: 'Pe', short: 'Pw', long: ['Pw', 'Pe', 'P12'],
        written: { prompt: 'Explain why C_p cannot exceed the Betz limit.', model: 'To extract energy the turbine must slow the air, but the air must still flow away downstream. Extracting all kinetic energy would stop the flow; momentum/energy analysis of an actuator disc gives maximum extraction when the downstream speed is 1/3 of upstream, giving C_p,max = 16/27 ≈ 0.593.', rubric: ['Air must keep moving to pass through the rotor', 'Actuator-disc analysis: optimum downstream speed v/3', 'Limit 16/27 ≈ 59.3%'] },
      };
    }
    if (v === 'pv') {
      const A = rng.pick([1.7, 1.8, 2.0, 2.2]), eta = rng.pick([0.18, 0.2, 0.21, 0.22]), psh = rng.pick([4, 4.5, 5, 5.5, 6]), pr = rng.pick([0.75, 0.8, 0.85]), target = rng.pick([10, 15, 20, 30]);
      const Pr = 1000 * A * eta, Ed = (Pr * psh * pr) / 1000, N = Math.ceil(target / Ed - 1e-9);
      return {
        params: { variant: v, A, eta, psh, pr, target },
        intro: L`A PV module has area $${A}\,\mathrm{m^2}$ and efficiency $${fmt(eta * 100, 6)}\%$ at standard test conditions ($1000\,\mathrm{W/m^2}$). A site receives $${psh}$ peak sun hours per day, and the system performance ratio (all losses) is $${pr}$.`,
        concept: 'Rated (STC) power = 1000 W/m² × area × efficiency. Peak sun hours = daily insolation in kWh/m² (hours at 1000 W/m²). Daily energy = rated power × PSH × performance ratio.',
        quantities: {
          Pr: Q('the module rated power at STC', Pr, 'W', { method: L`$P = G_{STC} A \eta$.`, working: L`$1000\times${A}\times${eta}$`, steps: [L`$P = 1000\times${A}\times${eta} = ${u(Pr, 'W', 4)}$`], distractors: [1000 * A, Pr * pr, Pr / eta] }),
          Ed: Q('the daily energy from one module', Ed, 'kWh', { method: 'Rated power × peak sun hours × performance ratio.', working: L`$${fmt(Pr)}\,\mathrm{W}\times${psh}\,\mathrm{h}\times${pr}$`, steps: [L`$E = ${fmt(Pr)}\times${psh}\times${pr}/1000 = ${u(Ed, 'kWh', 4)}$`], distractors: [(Pr * psh) / 1000, (Pr * 24 * pr) / 1000, (Pr * psh * pr) / 1000 / eta / 10] }),
          N: Q(L`the minimum number of modules to supply $${target}\,\mathrm{kWh}$ per day on average`, N, 'modules', { absTol: 0.5, tol: 0, method: 'Divide the daily target by the daily energy per module and round UP.', working: L`$${target}/${fmt(Ed, 4)}$`, steps: [L`$${target}/${fmt(Ed, 4)} = ${fmt(target / Ed, 4)}$ → round up to $${N}$`], distractors: [Math.floor(target / Ed) || N + 1, Math.ceil((target * 1000) / (Pr * psh)), N + 2] }),
        },
        mcq: 'Pr', short: 'Ed', long: ['Pr', 'Ed', 'N'],
      };
    }
    const H = rng.pick([20, 50, 80, 120, 200]), Qf = rng.pick([5, 10, 20, 40, 60]), eta = rng.pick([0.85, 0.88, 0.9, 0.92]), Pt = rng.pick([10, 20, 50]);
    const P = (eta * 1000 * 9.81 * Qf * H) / 1e6, Qreq = (Pt * 1e6) / (eta * 1000 * 9.81 * H), Eday = P * 24;
    const sP = L`P = \eta\rho g Q H = ${eta}(1000)(9.81)(${Qf})(${H}) = ${u(P, 'MW', 4)}`;
    return {
      params: { variant: v, H, Q: Qf, eta, Pt },
      intro: L`A hydroelectric plant has a net head of $${H}\,\mathrm{m}$, a flow of $${Qf}\,\mathrm{m^3/s}$ and an overall (turbine × generator) efficiency of $${eta}$. Take $\rho = 1000\,\mathrm{kg/m^3}$ and $g = 9.81\,\mathrm{m/s^2}$.`,
      concept: 'Hydro power P = ηρgQH: the rate of loss of gravitational potential energy of the water, times the conversion efficiency.',
      quantities: {
        P: Q('the electrical output', P, 'MW', { method: L`$P = \eta\rho g Q H$.`, working: `$${sP}$`, steps: [`$${sP}$`], distractors: [P / eta, (1000 * 9.81 * Qf * H) / 1e6 * eta * eta, eta * Qf * H / 1e3] }),
        Qreq: Q(L`the flow required for an output of $${Pt}\,\mathrm{MW}$ at the same head`, Qreq, 'm³/s', { method: L`Rearrange $Q = P/(\eta\rho g H)$.`, working: L`$${Pt}\times10^6/(${eta}\times1000\times9.81\times${H})$`, steps: [L`$Q = \dfrac{${Pt}\times10^6}{${eta}(1000)(9.81)(${H})} = ${u(Qreq, 'm^3/s', 4)}$`], distractors: [(Pt * 1e6) / (1000 * 9.81 * H), Qreq * eta * eta, (Pt * 1e6 * eta) / (1000 * 9.81 * H) * 1.2] }),
        Eday: Q('the energy generated in 24 hours at the original flow', Eday, 'MWh', { method: 'Energy = power × time.', working: `$${sP}$`, steps: [`$${sP}$`, L`$E = ${fmt(P, 4)}\times24 = ${u(Eday, 'MWh', 4)}$`], distractors: [P, P * 24 * 3.6, P * 8760] }),
      },
      mcq: 'P', short: 'Qreq', long: ['P', 'Qreq', 'Eday'],
    };
  },
};

// ---------------------------------------------------------------- Storage
const storage = {
  id: 'energy.storage.pumped-battery', course: 'energy', topic: 'storage', title: 'Pumped hydro and battery storage',
  scenario(rng) {
    if (rng.chance(0.5)) {
      const V = rng.pick([1, 2, 5, 10]) * 1e6, H = rng.pick([150, 250, 300, 400, 500]), ep = rng.pick([0.85, 0.88, 0.9]), eg = rng.pick([0.88, 0.9, 0.92]), Pg = rng.pick([250, 500, 1000]);
      const E = (1000 * 9.81 * V * H) / 3.6e9, Eout = E * eg, rt = ep * eg, Ein = E / ep, hours = Eout / Pg;
      const sE = L`E = \rho g V H = (1000)(9.81)(${fmt(V)})(${H}) = ${fmt(E * 3.6e9, 4)}\,\mathrm{J} = ${u(E, 'MWh', 4)}`;
      return {
        params: { variant: 'phes', V, H, ep, eg, Pg },
        intro: L`A pumped-hydro scheme moves $${fmt(V)}\,\mathrm{m^3}$ of water between reservoirs with an average head of $${H}\,\mathrm{m}$. Pumping efficiency is $${ep}$ and generating efficiency is $${eg}$. Take $\rho = 1000\,\mathrm{kg/m^3}$, $g = 9.81\,\mathrm{m/s^2}$.`,
        concept: 'Stored gravitational energy = ρgVH (1 MWh = 3.6 × 10⁹ J). Round-trip efficiency = pumping efficiency × generating efficiency.',
        quantities: {
          E: Q('the gravitational energy stored in the upper reservoir', E, 'MWh', { method: L`$E = \rho g V H$, converted to MWh.`, working: `$${sE}$`, steps: [`$${sE}$`], distractors: [E * 3.6, E * 1000, E * eg] }),
          Eout: Q('the electrical energy delivered when it is all released', Eout, 'MWh', { method: 'Multiply the stored energy by the generating efficiency.', working: `$${sE}$`, steps: [`$${sE}$`, L`$E_{out} = ${eg}\times${fmt(E, 4)} = ${u(Eout, 'MWh', 4)}$`], distractors: [E * rt, E, E / eg] }),
          Ein: Q('the electrical energy needed to pump the water up', Ein, 'MWh', { method: 'Divide the stored energy by the pumping efficiency.', working: `$${sE}$`, steps: [`$${sE}$`, L`$E_{in} = ${fmt(E, 4)}/${ep} = ${u(Ein, 'MWh', 4)}$`], distractors: [E * ep, E / rt, E] }),
          hours: Q(L`how long the scheme can generate at $${Pg}\,\mathrm{MW}$`, hours, 'h', { method: 'Delivered energy ÷ generating power.', working: `$E_{out}/P$`, steps: [L`$t = ${fmt(Eout, 4)}/${Pg} = ${u(hours, 'h', 4)}$`], distractors: [E / Pg, (Eout / Pg) * 60, Ein / Pg] }),
          rt: Q('the round-trip efficiency', rt, '', { method: 'Product of pumping and generating efficiencies.', working: L`$${ep}\times${eg}$`, steps: [L`$\eta_{rt} = ${ep}\times${eg} = ${fmt(rt, 4)}$`], distractors: [(ep + eg) / 2, eg, ep * eg * eg] }),
        },
        mcq: 'rt', short: 'E', long: ['E', 'Ein', 'Eout', 'hours'],
      };
    }
    const C = rng.pick([10, 13.5, 20, 100]), dod = rng.pick([0.8, 0.9, 1]), eta = rng.pick([0.9, 0.92, 0.95]), Pl = rng.pick([2, 3, 5, 10]) * (C >= 100 ? 5 : 1);
    const usable = C * dod, deliver = usable * eta, t = deliver / Pl, cycles = rng.pick([3000, 4000, 6000]), life = (C * dod * cycles) / 1000;
    return {
      params: { variant: 'battery', C, dod, eta, Pl, cycles },
      intro: L`A battery has a nameplate capacity of $${C}\,\mathrm{kWh}$, is operated to a maximum depth of discharge of $${fmt(dod * 100, 6)}\%$, and has a discharge efficiency (battery to AC output) of $${eta}$. It supplies a constant AC load of $${Pl}\,\mathrm{kW}$.`,
      concept: 'Usable energy = nameplate × depth of discharge; delivered energy = usable × discharge efficiency; time = delivered energy ÷ load power. Lifetime throughput ≈ usable energy per cycle × cycle life.',
      quantities: {
        usable: Q('the usable stored energy', usable, 'kWh', { method: 'Nameplate × depth of discharge.', working: L`$${C}\times${dod}$`, steps: [L`$E_{use} = ${C}\times${dod} = ${u(usable, 'kWh', 4)}$`], distractors: [C, C * eta, C * dod * eta] }),
        t: Q('how long the battery can supply the load from full charge', t, 'h', { method: 'Usable energy × efficiency ÷ load power.', working: L`$${fmt(usable)}\times${eta}/${Pl}$`, steps: [L`$t = \dfrac{${fmt(usable)}\times${eta}}{${Pl}} = ${u(t, 'h', 4)}$`], distractors: [C / Pl, usable / Pl, (usable / eta) / Pl] }),
        life: Q(L`the lifetime energy throughput over $${cycles}$ full (to the stated DoD) cycles`, life, 'MWh', { method: 'Usable energy per cycle × number of cycles.', working: L`$${fmt(usable)}\times${cycles}$ kWh`, steps: [L`$${fmt(usable)}\times${cycles} = ${fmt(usable * cycles, 4)}\,\mathrm{kWh} = ${u(life, 'MWh', 4)}$`], distractors: [(C * cycles) / 1000, life * eta, life * 1000] }),
      },
      mcq: 't', short: 'usable', long: ['usable', 't', 'life'],
    };
  },
};

// ---------------------------------------------------------------- Capacity factor
const capacityFactor = {
  id: 'energy.capacity-factor.annual', course: 'energy', topic: 'capacity-factor', title: 'Capacity factor and annual energy',
  scenario(rng) {
    const tech = rng.pick([{ n: 'wind farm', cf: [0.3, 0.35, 0.4] }, { n: 'solar farm', cf: [0.2, 0.22, 0.25] }, { n: 'gas peaking plant', cf: [0.05, 0.1, 0.15] }]);
    const P = rng.pick([50, 100, 150, 200, 400]), cf = rng.pick(tech.cf), E = P * H8760 * cf; // MWh
    const home = rng.pick([5, 6, 7]); // MWh/yr per home
    const homes = Math.floor(E / home + 1e-9); // guard against 459899.99999 style float error
    const E2 = Math.round(E * rng.pick([0.9, 1.1]) / 1000) * 1000, cf2 = E2 / (P * H8760);
    return {
      params: { P, cf, home, E2 },
      intro: L`A $${P}\,\mathrm{MW}$ ${tech.n} operates with an annual capacity factor of $${cf}$.`,
      concept: 'Capacity factor = actual energy produced ÷ (rated power × hours in the period). A year has 8760 hours.',
      quantities: {
        E: Q('the annual energy generated', E / 1000, 'GWh', { method: L`$E = P\times8760\times CF$.`, working: L`$${P}\times8760\times${cf}$ MWh`, steps: [L`$E = ${P}\times8760\times${cf} = ${fmt(E, 5)}\,\mathrm{MWh} = ${u(E / 1000, 'GWh', 4)}$`], distractors: [(P * H8760) / 1000, (P * 365 * cf) / 1000, (P * H8760 * (1 - cf)) / 1000] }),
        homes: Q(L`how many homes, each using $${home}\,\mathrm{MWh}$ per year, this could supply on an annual-energy basis`, homes, 'homes', { tol: 0.005, method: 'Annual energy ÷ annual consumption per home (round down).', working: L`$${fmt(E, 5)}/${home}$`, steps: [L`$${fmt(E, 5)}\,\mathrm{MWh}/${home} = ${fmt(E / home, 5)}$ → $${homes}$ homes`], distractors: [(P * H8760) / home, (P * 1000) / home, homes * 24] }),
        cf2: Q(L`the capacity factor in a year when it generates $${fmt(E2 / 1000)}\,\mathrm{GWh}$`, cf2, '', { method: L`$CF = E/(P\times8760)$.`, working: L`$${E2}/(${P}\times8760)$`, steps: [L`$CF = \dfrac{${E2}}{${P}\times8760} = ${fmt(cf2, 4)}$`], distractors: [E2 / (P * 8760) * 24, E2 / (P * 365 * 24 * 1000), cf] }),
      },
      mcq: 'E', short: 'cf2', long: ['E', 'homes', 'cf2'],
      written: { prompt: `Why is the capacity factor of a ${tech.n} well below 1?`, model: tech.n === 'gas peaking plant' ? 'Peakers are dispatched only during high-demand or high-price periods because their fuel cost is high; they are available most of the time but deliberately run few hours.' : `The resource is variable: ${tech.n === 'wind farm' ? 'wind speed is often below rated (output ∝ v³) or below cut-in' : 'there is no output at night and reduced output in the morning, evening and cloudy weather'}, plus availability losses for maintenance and curtailment.`, rubric: tech.n === 'gas peaking plant' ? ['Dispatched only at peak demand/high prices', 'High marginal (fuel) cost', 'Availability ≠ utilisation'] : ['Variable resource below rated output much of the time', tech.n === 'wind farm' ? 'Cubic dependence on wind speed / cut-in' : 'Night-time and sun angle/cloud', 'Maintenance outages and/or curtailment'] },
    };
  },
};

// ---------------------------------------------------------------- LCOE
const lcoe = {
  id: 'energy.lcoe.crf', course: 'energy', topic: 'lcoe', title: 'Levelised cost of electricity',
  scenario(rng) {
    const P = rng.pick([50, 100, 200]), capex = rng.pick([1500, 2000, 2500, 3000]), om = rng.pick([30, 40, 50]), r = rng.pick([0.05, 0.06, 0.07, 0.08]), n = rng.pick([20, 25, 30]), cf = rng.pick([0.25, 0.3, 0.35, 0.4]);
    const C = capex * P * 1000, OM = om * P * 1000, E = P * H8760 * cf; // AUD, AUD/yr, MWh/yr
    const crf = (r * (1 + r) ** n) / ((1 + r) ** n - 1), ann = C * crf, L1 = (ann + OM) / E;
    const sC = L`CRF = \dfrac{r(1+r)^n}{(1+r)^n - 1} = \dfrac{${r}(${1 + r})^{${n}}}{(${1 + r})^{${n}} - 1} = ${fmt(crf, 4)}`;
    return {
      params: { P, capex, om, r, n, cf },
      intro: L`A $${P}\,\mathrm{MW}$ renewable plant costs $${capex}\,\mathrm{AUD/kW}$ to build, has fixed O&M of $${om}\,\mathrm{AUD/kW}$ per year, no fuel cost, a ${n}-year life, a discount rate of $${fmt(r * 100, 6)}\%$ and a capacity factor of $${cf}$.`,
      concept: 'LCOE = (annualised capital + annual O&M + fuel) ÷ annual energy. Annualise capital with the capital recovery factor CRF = r(1+r)ⁿ/((1+r)ⁿ − 1), which is equivalent to dividing the present value of costs by the present value of energy.',
      quantities: {
        crf: Q('the capital recovery factor', crf, '', { method: 'CRF formula with r and n.', working: `$${sC}$`, steps: [`$${sC}$`], distractors: [1 / n, r, (1 + r) ** n / n] }),
        E: Q('the annual energy output', E / 1000, 'GWh', { method: 'Rated power × 8760 × CF.', working: L`$${P}\times8760\times${cf}$`, steps: [L`$E = ${P}\times8760\times${cf} = ${fmt(E, 5)}\,\mathrm{MWh}$`], distractors: [(P * H8760) / 1000, (P * 365 * cf) / 1000] }),
        L1: Q('the LCOE', L1, 'AUD/MWh', { method: 'Annualise the capital cost with the CRF, add O&M, divide by annual energy.', working: `$${sC}$`, steps: [L`Capital $= ${capex}\times${fmt(P * 1000, 6)} = ${fmt(C, 4)}\,\mathrm{AUD}$, O&M $= ${fmt(OM, 4)}\,\mathrm{AUD/yr}$`, `$${sC}$`, L`$E = ${fmt(E, 5)}\,\mathrm{MWh/yr}$`, L`$LCOE = \dfrac{${fmt(C, 4)}\times${fmt(crf, 4)} + ${fmt(OM, 4)}}{${fmt(E, 5)}} = ${u(L1, 'AUD/MWh', 4)}$`], distractors: [(C / n + OM) / E, (ann + OM) / (P * H8760), ann / E] }),
      },
      mcq: 'crf', short: 'L1', long: ['crf', 'E', 'L1'],
      written: { prompt: 'Explain why the LCOE of capital-intensive renewables is especially sensitive to the discount rate.', model: 'Almost all of their lifetime cost is paid up-front as capital, while the energy (revenue) arrives over decades. A higher discount rate raises the CRF (the annual repayment on the capital), so LCOE rises roughly in proportion; fuel-heavy plants spread costs over time and are less sensitive.', rubric: ['Costs are front-loaded (capital), benefits spread over time', 'Higher r increases CRF / annualised capital', 'Contrast with fuel-dominated plants'] },
    };
  },
};

// ---------------------------------------------------------------- Emissions
const emissions = {
  id: 'energy.emissions.intensity', course: 'energy', topic: 'emissions', title: 'CO₂ emissions intensity from fuel chemistry',
  scenario(rng) {
    const F = rng.pick([
      { n: 'natural gas (treat as pure methane, CH₄)', hv: 50.0, cfrac: 12 / 16, short: 'gas' },
      { n: 'black coal with 70% carbon by mass', hv: 25.0, cfrac: 0.7, short: 'coal' },
      { n: 'black coal with 65% carbon by mass', hv: 24.0, cfrac: 0.65, short: 'coal' },
    ]);
    const eta = F.short === 'gas' ? rng.pick([0.35, 0.5, 0.55]) : rng.pick([0.33, 0.36, 0.38]);
    const co2PerKg = F.cfrac * (44 / 12), EF = co2PerKg / F.hv; // kg CO2 per MJ fuel
    const I = (EF * 3600) / eta / 1000; // t/MWh
    const Eann = rng.pick([1, 2, 3, 4]) * 1e6, annual = (I * Eann) / 1e6, price = rng.pick([25, 40, 60]);
    return {
      params: { cfrac: F.cfrac, hv: F.hv, eta, Eann, price },
      intro: L`A power station burns ${F.n} with a heating value of $${F.hv}\,\mathrm{MJ/kg}$, at a net efficiency of $${fmt(eta * 100, 6)}\%$. Assume complete combustion (all carbon → CO₂). Use molar masses C = 12, O = 16, H = 1 g/mol.`,
      concept: 'Each kg of carbon burned forms 44/12 kg of CO₂. Emission factor (kg CO₂/MJ fuel) = carbon mass fraction × 44/12 ÷ heating value; intensity per MWh electric = factor × 3600 MJ/MWh ÷ efficiency.',
      quantities: {
        co2: Q('the mass of CO₂ produced per kg of fuel', co2PerKg, 'kg', { method: 'Carbon mass per kg fuel × 44/12.', working: L`$${fmt(F.cfrac, 4)}\times44/12$`, steps: [L`$m_{CO_2} = ${fmt(F.cfrac, 4)}\times\dfrac{44}{12} = ${u(co2PerKg, 'kg', 4)}$ per kg fuel`], distractors: [F.cfrac, F.cfrac * (12 / 44), co2PerKg * 2] }),
        I: Q('the CO₂ intensity of the electricity', I, 't/MWh', { method: 'kg CO₂ per MJ of fuel, × 3600 MJ per MWh, ÷ efficiency.', working: L`$EF = ${fmt(co2PerKg, 4)}/${F.hv} = ${fmt(EF, 4)}\,\mathrm{kg/MJ}$`, steps: [L`$EF = ${fmt(co2PerKg, 4)}/${F.hv} = ${fmt(EF * 1000, 4)}\,\mathrm{kg/GJ}$`, L`$I = \dfrac{${fmt(EF, 4)}\times3600}{${eta}} = ${fmt(I * 1000, 4)}\,\mathrm{kg/MWh} = ${u(I, 't/MWh', 4)}$`], distractors: [EF * 3.6, (EF * 3600 * eta) / 1000, (F.cfrac * 3600) / F.hv / eta / 1000] }),
        annual: Q(L`the annual emissions for $${fmt(Eann / 1e6)}\,\mathrm{TWh}$ of generation`, annual, 'Mt', { method: 'Intensity × energy.', working: L`$${fmt(I, 4)}\,\mathrm{t/MWh}\times${fmt(Eann)}\,\mathrm{MWh}$`, steps: [L`$${fmt(I, 4)}\times${fmt(Eann)} = ${fmt(annual * 1e6, 4)}\,\mathrm{t} = ${u(annual, 'Mt', 4)}$`], distractors: [annual * eta, annual / 1000, annual * 3.6] }),
        cost: Q(L`the carbon cost per MWh at $${price}\,\mathrm{AUD/t}$ CO₂`, I * price, 'AUD/MWh', { method: 'Intensity × carbon price.', working: L`$${fmt(I, 4)}\times${price}$`, steps: [L`$${fmt(I, 4)}\times${price} = ${u(I * price, 'AUD/MWh', 4)}$`], distractors: [price, (I * price) / eta, I * price * 1000] }),
      },
      mcq: 'co2', short: 'I', long: ['co2', 'I', 'annual', 'cost'],
    };
  },
};

export const ENERGY_GENERATORS = [chain, heatRate, renewables, storage, capacityFactor, lcoe, emissions];
