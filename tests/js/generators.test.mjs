// Structural tests for every generator: valid shape, KaTeX renders, MCQ integrity, determinism,
// and the correct answer (rounded to 3 s.f. as a student would type it) is accepted by the checker.
// Answer *correctness* is verified independently in tests/py/test_generators.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERATORS, generate, scenarioDump } from '../../js/generators/index.js';
import { DEFAULT_COURSES } from '../../js/data/courses.js';
import { DEFAULT_UPCOMING } from '../../js/data/upcoming.js';
import { checkShort, parseNumber } from '../../js/checker.js';
import { CONFIG } from '../../js/config.js';
import { renderAll, questionStrings } from './helpers.mjs';

const SEEDS = Number(process.env.V4R_JS_SEEDS || 80);
const studentRound = (v) => Number(v.toPrecision(3)).toString();

test('generator ids are unique and map to real course topics', () => {
  assert.equal(new Set(GENERATORS.map((g) => g.id)).size, GENERATORS.length);
  for (const g of GENERATORS) {
    const c = [...DEFAULT_COURSES, ...DEFAULT_UPCOMING].find((x) => x.id === g.course);
    assert.ok(c, `${g.id}: unknown course ${g.course}`);
    assert.ok(c.topics.some((t) => t.id === g.topic), `${g.id}: unknown topic ${g.topic}`);
  }
});

for (const g of GENERATORS) {
  test(`generator ${g.id}`, () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const dump = scenarioDump(g, seed);
      for (const type of ['mcq', 'short', 'long']) {
        const q = generate(g, type, seed);
        const where = `${g.id} ${type} seed ${seed}`;
        assert.deepEqual(q, generate(g, type, seed), `${where}: not deterministic`);
        assert.equal(q.type, type);
        assert.equal(q.hints.length, 3, `${where}: needs 3 hints`);
        assert.ok(q.hints.every((h) => typeof h === 'string' && h.length > 3), `${where}: empty hint`);
        assert.ok(q.solution.length >= 1, `${where}: no solution`);
        const blob = questionStrings(q).join(' ');
        assert.ok(!/undefined|NaN|Infinity|\[object/.test(blob), `${where}: bad token in text`);
        const noise = blob.match(/\d\.?\d*(0{6,}[1-9]|9{6,}\d)/);
        assert.ok(!noise, `${where}: floating-point noise in text: ${noise?.[0]}`);
        renderAll(q);

        if (type === 'mcq') {
          assert.equal(q.choices.length, 4, `${where}: needs 4 choices`);
          assert.equal(new Set(q.choices).size, 4, `${where}: duplicate choices ${q.choices}`);
          assert.ok(q.answerIndex >= 0 && q.answerIndex < 4);
          // Numeric MCQ: no distractor may fall inside the answer tolerance.
          const qk = Object.values(dump.quantities).find((x) => x.kind === 'numeric');
          const nums = q.choices.map((c) => parseNumber(c.replace(/\$/g, '').replace(/\\times 10\^\{(-?\d+)\}/, 'e$1').replace(/\s.*$/, '')));
          if (nums.every(Number.isFinite) && qk) {
            const correct = nums[q.answerIndex];
            nums.forEach((v, i) => {
              if (i !== q.answerIndex) assert.ok(Math.abs(v - correct) > CONFIG.checking.relTol * Math.abs(correct), `${where}: distractor ${v} within tolerance of ${correct}`);
            });
          }
        }
        if (type === 'short') {
          if (q.answer.kind === 'text') {
            assert.ok(q.answer.accepted.length && q.answer.accepted.every((a) => checkShort(a, q.answer).ok), `${where}: accepted answer not accepted`);
          } else {
            assert.ok(q.answer && Number.isFinite(q.answer.value), `${where}: answer not finite`);
            assert.ok(checkShort(studentRound(q.answer.value), q.answer).ok, `${where}: 3 s.f. answer ${studentRound(q.answer.value)} rejected (true ${q.answer.value})`);
          }
        }
        if (type === 'long') {
          assert.ok(q.parts.length >= 2, `${where}: long needs ≥2 parts`);
          for (const p of q.parts) {
            if (p.kind === 'numeric' && p.answer.kind === 'text') {
              assert.ok(checkShort(p.answer.accepted[0], p.answer).ok);
            } else if (p.kind === 'numeric') {
              assert.ok(Number.isFinite(p.answer.value));
              assert.ok(checkShort(studentRound(p.answer.value), p.answer).ok, `${where} ${p.label}: 3 s.f. answer rejected`);
            } else {
              assert.ok(p.model && p.rubric.length >= 2, `${where}: written part needs model + ≥2 rubric points`);
            }
          }
        }
      }
    }
  });
}
