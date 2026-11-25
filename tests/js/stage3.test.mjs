// Dashboard statistics, readiness, preview sets, graduation and course editing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, migrate } from '../../js/state.js';
import { courseStats, topicRows, weakestTopics, weeklyCounts, readiness, previewStats } from '../../js/stats.js';
import { makePreviewSet, graduate, addCourse, updateCourse, addUpcoming, parseTopics, slugify, uniqueId, previewTopics } from '../../js/manage.js';
import { ensureWeek, makeSet } from '../../js/weekly.js';
import { answerMcq, answerShort, historyEntry } from '../../js/engine.js';
import { makeRng } from '../../js/rng.js';
import { CONFIG } from '../../js/config.js';

const H = (courseId, topicId, score, week = '2026-11-23', mode = 'revision') => ({ courseId, topicId, score, week, mode, type: 'mcq' });
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} != ${b}`);

test('courseStats: lifetime over all answers, recent over the last 10 in the course', () => {
  const s = defaultState();
  for (let i = 0; i < 12; i++) s.history.push(H('elec', 'kvl-kcl', i < 2 ? 0 : 1));
  s.history.push(H('elec', 'kvl-kcl', 0, '2026-11-23', 'preview')); // ignored
  const e = courseStats(s).find((c) => c.id === 'elec');
  assert.equal(e.count, 12); close(e.lifetime, 10 / 12); close(e.recent, 1);
  assert.equal(courseStats(s).find((c) => c.id === 'mech').count, 0);
});

test('topicRows: weights follow the formula and first-pick probabilities sum to 1', () => {
  const s = defaultState();
  s.history.push(H('elec', 'opamps', 1));
  const rows = topicRows(s);
  close(rows.reduce((a, r) => a + r.probability, 0), 1);
  const op = rows.find((r) => r.courseId === 'elec' && r.topicId === 'opamps');
  close(op.weight, 4 * (1 + CONFIG.selection.accuracyBoost * 0));
  const other = rows.find((r) => r.courseId === 'elec' && r.topicId === 'diodes');
  close(other.weight, 4 * (1 + CONFIG.selection.accuracyBoost * (1 - CONFIG.selection.unattemptedAccuracy)));
  // weight 0 course is excluded
  s.courses.find((c) => c.id === 'astro').weight = 0;
  assert.ok(topicRows(s).filter((r) => r.courseId === 'astro').every((r) => r.weight === 0 && r.probability === 0));
});

test('weakestTopics: lowest recent accuracy first, only attempted topics, max 5', () => {
  const s = defaultState();
  const pairs = [['elec', 'opamps', 0.9], ['calc', 'limits', 0.2], ['mech', 'torsion', 0.5], ['sig', 'laplace', 0.1], ['phys', 'waves', 0.7], ['thermo', 'carnot', 0.3]];
  for (const [c, t, sc] of pairs) s.history.push(H(c, t, sc));
  const w = weakestTopics(s, 5);
  assert.deepEqual(w.map((r) => r.topicId), ['laplace', 'limits', 'carnot', 'torsion', 'waves']);
});

test('weeklyCounts: 12 weeks ending this week, counting revision answers only', () => {
  const s = defaultState();
  s.history.push(H('elec', 'opamps', 1, '2026-11-23'), H('elec', 'opamps', 1, '2026-11-23'), H('elec', 'opamps', 1, '2026-11-16'), H('elec', 'opamps', 1, '2026-11-23', 'preview'));
  const w = weeklyCounts(s, '2026-11-23', 12);
  assert.equal(w.length, 12);
  assert.equal(w[11].week, '2026-11-23'); assert.equal(w[11].count, 2);
  assert.equal(w[10].count, 1); assert.equal(w[0].week, '2026-09-07');
});

test('readiness: mean of prerequisite recent accuracy, unattempted = 0, ranked weakest first', () => {
  const s = defaultState();
  const u = { id: 'x', prereqs: [{ courseId: 'elec', topicId: 'opamps' }, { courseId: 'calc', topicId: 'limits' }, { courseId: 'mech', topicId: 'torsion' }] };
  s.history.push(H('elec', 'opamps', 1), H('calc', 'limits', 0.5));
  const r = readiness(s, u);
  close(r.score, (1 + 0.5 + CONFIG.readiness.unattemptedAccuracy) / 3);
  assert.deepEqual(r.items.map((i) => i.topicId), ['torsion', 'limits', 'opamps']);
  assert.ok(r.items.every((i) => i.available));
});

test('every default upcoming course has preview content and valid prerequisites', () => {
  const s = defaultState();
  assert.equal(s.upcoming.length, 5);
  for (const u of s.upcoming) {
    assert.equal(previewTopics(u).length, 3, `${u.code} should have 3 preview topics`);
    for (const p of u.prereqs) assert.ok(s.courses.find((c) => c.id === p.courseId)?.topics.some((t) => t.id === p.topicId), `${u.code}: bad prereq ${p.courseId}/${p.topicId}`);
  }
});

test('preview sets: 3 questions of different types, tracked separately from revision', () => {
  const s = defaultState();
  const u = s.upcoming.find((x) => x.id === 'fluids');
  const set = makePreviewSet(s, u, makeRng(4).next);
  assert.equal(set.slots.length, 3);
  assert.deepEqual(set.slots.map((x) => x.q.type).sort(), ['long', 'mcq', 'short']);
  assert.equal(new Set(set.slots.map((x) => x.q.topicId)).size, 3);
  const mcq = set.slots.find((x) => x.q.type === 'mcq');
  answerMcq(mcq, mcq.q.answerIndex);
  s.preview.history.push(historyEntry(mcq, { week: '2026-11-23', mode: 'preview' }));
  assert.deepEqual(previewStats(s, 'fluids'), { count: 1, accuracy: 1 });
  assert.equal(courseStats(s).reduce((a, c) => a + c.count, 0), 0, 'preview answers never reach revision stats');
});

test('graduation moves an upcoming course into revision; its preview topics become selectable', () => {
  const s = defaultState();
  const c = graduate(s, 'wind', 3);
  assert.equal(c.weight, 3);
  assert.ok(!s.upcoming.some((u) => u.id === 'wind'));
  assert.equal(s.graduated[0].id, 'wind');
  assert.ok(s.courses.some((x) => x.id === 'wind'));
  // only wind and one other course? force selection to wind by zeroing all other weights
  for (const x of s.courses) if (x.id !== 'wind') x.weight = 0;
  const set = makeSet(s, makeRng(9).next);
  assert.equal(set.items.length, 1);
  assert.equal(set.items[0].courseId, 'wind');
  assert.ok(['resource', 'shear', 'control'].includes(set.items[0].topicId));
  assert.throws(() => graduate(s, 'nope', 2));
  assert.throws(() => graduate(s, 'grid', -1));
});

test('course editing: renaming keeps topic ids, new topics get unique slugs', () => {
  const s = defaultState();
  assert.equal(slugify('Fluid Mechanics & Hydraulics!'), 'fluid-mechanics-hydraulics');
  assert.equal(uniqueId('elec', ['elec', 'elec-2']), 'elec-3');
  const topics = parseTopics('Limits\nNew thing\nNew thing', s.courses.find((c) => c.id === 'calc').topics);
  assert.equal(topics[0].id, 'limits');
  assert.equal(topics[1].id, 'new-thing'); assert.equal(topics[2].id, 'new-thing-2');
  const c = addCourse(s, { name: 'Control Systems', code: 'ENGN3223', weight: 2, topicsText: 'Root locus\nPID' });
  assert.equal(c.id, 'engn3223'); assert.equal(c.topics.length, 2);
  updateCourse(s, 'engn3223', { weight: -3 });
  assert.equal(c.weight, 0);
  const u = addUpcoming(s, { name: 'Control Systems', code: 'ENGN3223', topicsText: 'A' });
  assert.notEqual(u.id, c.id, 'upcoming ids must not clash with course ids');
});

test('migration: states saved before Stage 3 receive default upcoming courses once', () => {
  const old = { app: 'vision-4-revision', version: 1, history: [], weeks: {}, upcoming: [] };
  const m = migrate(old);
  assert.equal(m.upcoming.length, 5);
  assert.ok(m.upcomingInitialised);
  m.upcoming = [];
  assert.equal(migrate(JSON.parse(JSON.stringify(m))).upcoming.length, 0, 'deleting all upcoming courses sticks');
  assert.deepEqual(m.preview.sets, {});
});

test('a full week flow still works with practice/preview state present', () => {
  const s = defaultState();
  const key = ensureWeek(s, new Date('2026-11-25T00:00:00Z'), makeRng(5).next);
  const slot = s.weeks[key].sets[0].items[0].slots[1];
  answerShort(slot, slot.q.answer.kind === 'text' ? slot.q.answer.accepted[0] : String(slot.q.answer.value));
  assert.equal(slot.score, 1);
});
