// Unit tests for checking, scoring, selection, time and state. Run: node --test tests/js
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNumber, numericMatches, checkShort } from '../../js/checker.js';
import { scoreSimple, scoreLong } from '../../js/scoring.js';
import { topicWeight, pickTopics, topicStats } from '../../js/selection.js';
import { weekKey, shiftWeek } from '../../js/time.js';
import { makeRng } from '../../js/rng.js';
import { defaultState, validateImport, migrate } from '../../js/state.js';
import { CONFIG } from '../../js/config.js';

const close = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

test('parseNumber handles plain, scientific, arithmetic and constants', () => {
  close(parseNumber('4.7'), 4.7);
  close(parseNumber(' -3.2e-3 '), -3.2e-3);
  close(parseNumber('1.2×10^-3'), 1.2e-3);
  close(parseNumber('1/3'), 1 / 3);
  close(parseNumber('2*pi'), 2 * Math.PI);
  close(parseNumber('π/4'), Math.PI / 4);
  close(parseNumber('sqrt(2)'), Math.SQRT2);
  close(parseNumber('e^2'), Math.E ** 2);
  close(parseNumber('−5'), -5); // unicode minus
  close(parseNumber('2^-1'), 0.5);
  close(parseNumber('(1+2)*3'), 9);
  close(parseNumber('1,250'), 1250);
  for (const bad of ['', 'abc', '3 V', '1/', '(2', 'alert(1)']) assert.ok(Number.isNaN(parseNumber(bad)), bad);
});

test('numeric tolerance is ±2% relative by default with an absolute floor', () => {
  assert.equal(CONFIG.checking.relTol, 0.02);
  assert.ok(numericMatches(101.9, 100));
  assert.ok(numericMatches(98.1, 100));
  assert.ok(!numericMatches(102.1, 100));
  assert.ok(numericMatches(0, 0));
  assert.ok(numericMatches(0.004, 0, { absTol: 0.01 }));
  assert.ok(!numericMatches(NaN, 1));
});

test('checkShort numeric and text answers', () => {
  const num = { kind: 'numeric', value: 2.5, tol: 0.02 };
  assert.deepEqual(checkShort('2.51', num), { ok: true, parsed: true });
  assert.deepEqual(checkShort('2.6', num), { ok: false, parsed: true });
  assert.deepEqual(checkShort('two', num), { ok: false, parsed: false });
  const txt = { kind: 'text', accepted: ['Saddle point', 'saddle'] };
  assert.ok(checkShort('  SADDLE  point. ', txt).ok);
  assert.ok(checkShort('saddle', txt).ok);
  assert.ok(!checkShort('minimum', txt).ok);
});

test('scoring rules from the spec', () => {
  assert.equal(scoreSimple({ correct: true, attempts: 1, hints: 0, gaveUp: false }), 1);
  close(scoreSimple({ correct: true, attempts: 1, hints: 2, gaveUp: false }), 0.8);
  close(scoreSimple({ correct: true, attempts: 2, hints: 0, gaveUp: false }), 0.75);
  close(scoreSimple({ correct: true, attempts: 3, hints: 3, gaveUp: false }), 0.2);
  assert.equal(scoreSimple({ correct: false, attempts: 3, hints: 0, gaveUp: false }), 0);
  assert.equal(scoreSimple({ correct: true, attempts: 1, hints: 0, gaveUp: true }), 0);
  // minimum 0
  assert.equal(scoreSimple({ correct: true, attempts: 3, hints: 9, gaveUp: false }), 0);
});

test('long-answer scoring: mean of parts minus hint penalty; written parts = rubric fraction', () => {
  const parts = [
    { kind: 'numeric', correct: true, attempts: 1 },   // 1
    { kind: 'numeric', correct: true, attempts: 2 },   // 0.75
    { kind: 'numeric', correct: false, attempts: 3 },  // 0
    { kind: 'written', hit: 2, total: 4 },             // 0.5
  ];
  close(scoreLong({ parts, hints: 0, gaveUp: false }), 2.25 / 4);
  close(scoreLong({ parts, hints: 1, gaveUp: false }), 2.25 / 4 - 0.1);
  assert.equal(scoreLong({ parts, hints: 0, gaveUp: true }), 0);
  close(scoreLong({ parts: [{ kind: 'written', hit: 3, total: 3 }], hints: 0, gaveUp: false }), 1);
});

test('topic weight = course_weight × (1 + 1.5 × (1 − recent)); unattempted uses 0.3', () => {
  close(topicWeight(4, undefined), 4 * (1 + 1.5 * 0.7));
  close(topicWeight(2, { count: 5, recent: 1 }), 2);
  close(topicWeight(3, { count: 5, recent: 0 }), 3 * 2.5);
});

test('topicStats computes lifetime and last-10 recent accuracy per topic, by mode', () => {
  const h = [];
  for (let i = 0; i < 15; i++) h.push({ courseId: 'a', topicId: 't', score: i < 5 ? 0 : 1 });
  h.push({ courseId: 'a', topicId: 't', score: 0, mode: 'preview' });
  const s = topicStats(h).get('a/t');
  assert.equal(s.count, 15);
  close(s.lifetime, 10 / 15);
  close(s.recent, 1);
});

const COURSES = [
  { id: 'A', weight: 4, topics: [{ id: 'a1' }, { id: 'a2' }] },
  { id: 'B', weight: 1, topics: [{ id: 'b1' }] },
  { id: 'C', weight: 2, topics: [{ id: 'c1' }, { id: 'c2' }, { id: 'c3' }] },
  { id: 'D', weight: 3, topics: [{ id: 'd1' }] },
];

test('pickTopics: picks 3 topics from 3 different courses and honours availability', () => {
  const rng = makeRng(42);
  for (let i = 0; i < 500; i++) {
    const p = pickTopics(COURSES, new Map(), rng.next);
    assert.equal(p.length, 3);
    assert.equal(new Set(p.map((x) => x.courseId)).size, 3);
  }
  const onlyA = pickTopics(COURSES, new Map(), rng.next, (c) => c === 'A');
  assert.equal(onlyA.length, 1);
  const none = pickTopics(COURSES, new Map(), rng.next, () => false);
  assert.equal(none.length, 0);
});

test('pickTopics: first pick frequency is proportional to topic weight', () => {
  const rng = makeRng(7);
  const stats = new Map([['A/a1', { count: 10, recent: 1 }], ['A/a2', { count: 10, recent: 0 }]]);
  const counts = {};
  const N = 40000;
  for (let i = 0; i < N; i++) {
    const [first] = pickTopics(COURSES, stats, rng.next, () => true, 1);
    const k = `${first.courseId}/${first.topicId}`;
    counts[k] = (counts[k] || 0) + 1;
  }
  const w = { 'A/a1': 4, 'A/a2': 10, 'B/b1': 2.05, 'C/c1': 4.1, 'C/c2': 4.1, 'C/c3': 4.1, 'D/d1': 6.15 };
  const tot = Object.values(w).reduce((a, b) => a + b, 0);
  for (const [k, wk] of Object.entries(w)) {
    const expected = wk / tot, got = counts[k] / N;
    assert.ok(Math.abs(got - expected) < 0.01, `${k}: expected ${expected.toFixed(3)} got ${got.toFixed(3)}`);
  }
});

test('weekKey: weeks start Monday 00:00 Australia/Sydney (incl. DST)', () => {
  // AEDT (UTC+11) in November
  assert.equal(weekKey(new Date('2026-11-22T12:59:00Z')), '2026-11-16'); // Sun 23:59 Sydney
  assert.equal(weekKey(new Date('2026-11-22T13:00:00Z')), '2026-11-23'); // Mon 00:00 Sydney
  assert.equal(weekKey(new Date('2026-11-29T12:00:00Z')), '2026-11-23'); // Sun 23:00 Sydney
  // AEST (UTC+10) in June
  assert.equal(weekKey(new Date('2026-06-14T13:59:00Z')), '2026-06-08'); // Sun 23:59
  assert.equal(weekKey(new Date('2026-06-14T14:00:00Z')), '2026-06-15'); // Mon 00:00
  // Across the DST change (first Sunday in October 2026 = 4 Oct) and the year boundary
  assert.equal(weekKey(new Date('2026-10-04T12:00:00Z')), '2026-09-28');
  assert.equal(weekKey(new Date('2026-10-04T13:00:00Z')), '2026-10-05');
  assert.equal(weekKey(new Date('2027-01-01T00:00:00Z')), '2026-12-28');
  assert.equal(shiftWeek('2026-01-05', -1), '2025-12-29');
  assert.equal(shiftWeek('2026-11-23', 2), '2026-12-07');
});

test('state: export → import round trip; junk rejected', () => {
  const s = defaultState();
  s.history.push({ qid: 'x', courseId: 'elec', topicId: 'kvl-kcl', type: 'mcq', score: 1, week: '2026-11-23' });
  const back = validateImport(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.history, s.history);
  assert.throws(() => validateImport({}), /does not look like/);
  assert.throws(() => validateImport(null));
  assert.throws(() => validateImport({ ...s, version: 999 }), /newer/);
  const m = migrate({ app: 'vision-4-revision', version: 1, history: [], weeks: {} });
  assert.ok(Array.isArray(m.flags) && m.courses.length === 13);
});
