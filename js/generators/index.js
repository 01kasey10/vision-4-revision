// Registry of all question generators. Add new generator arrays here.
import { makeRng } from '../rng.js';
import { build } from './builder.js';
import { ELECTRONICS_GENERATORS } from './electronics.js';
import { CALCULUS_GENERATORS } from './calculus.js';
import { PHYSICS_GENERATORS } from './physics.js';
import { MECHANICS_GENERATORS } from './mechanics.js';
import { LINALG_GENERATORS } from './linalg.js';
import { ENERGY_GENERATORS } from './energy.js';
import { THERMO_GENERATORS } from './thermo.js';
import { SIGNALS_GENERATORS } from './signals.js';
import { ARCH_GENERATORS } from './arch.js';
import { ASTRO_GENERATORS } from './astro.js';
import { GGM_GENERATORS } from './ggm.js';
import { PREVIEW_GENERATORS } from './preview.js';

export const GENERATORS = [
  ...ELECTRONICS_GENERATORS, ...CALCULUS_GENERATORS, ...PHYSICS_GENERATORS, ...MECHANICS_GENERATORS, ...LINALG_GENERATORS, ...ENERGY_GENERATORS, ...THERMO_GENERATORS, ...SIGNALS_GENERATORS, ...ARCH_GENERATORS, ...ASTRO_GENERATORS, ...GGM_GENERATORS,
  ...PREVIEW_GENERATORS, // upcoming-course previews (course ids from js/data/upcoming.js)
];
export const GENERATOR_BY_ID = new Map(GENERATORS.map((g) => [g.id, g]));

export function generatorsFor(courseId, topicId) {
  return GENERATORS.filter((g) => g.course === courseId && g.topic === topicId);
}

/** Deterministically produce a question of `type` from generator `gen` with `seed`. */
export function generate(gen, type, seed) {
  const rng = makeRng(seed);
  const scen = gen.scenario(rng);
  return build(gen, scen, type, seed, rng);
}

/** For verification: the raw scenario (params + every quantity's answer) for a seed. */
export function scenarioDump(gen, seed) {
  const scen = gen.scenario(makeRng(seed));
  const quantities = {};
  for (const [k, q] of Object.entries(scen.quantities)) {
    quantities[k] = q.kind === 'choice' ? { kind: 'choice', correct: q.correct, options: q.options }
      : q.kind === 'text' ? { kind: 'text', accepted: q.accepted }
      : { kind: 'numeric', value: q.value, unit: q.unit };
  }
  return { genId: gen.id, seed, params: scen.params, quantities };
}
