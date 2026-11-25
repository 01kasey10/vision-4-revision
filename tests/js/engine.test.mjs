// Question-flow state machine and weekly-cycle tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSlot, answerMcq, answerShort, answerPart, useHint, giveUp, revealWritten, submitWritten, historyEntry } from '../../js/engine.js';
import { ensureWeek, makeSet, streak, canAddSet, completedInWeek, weekMinimum } from '../../js/weekly.js';
import { defaultState } from '../../js/state.js';
import { makeRng } from '../../js/rng.js';
import { shiftWeek } from '../../js/time.js';

const hints = ['h1', 'h2', 'h3'];
const mcq = () => ({ id: 'm', type: 'mcq', choices: ['a', 'b', 'c', 'd'], answerIndex: 2, hints, solution: ['s'] });
const short = () => ({ id: 's', type: 'short', answer: { kind: 'numeric', value: 10, unit: 'V', tol: 0.02 }, hints, solution: ['s'] });
const long = () => ({
  id: 'l', type: 'long', hints, solution: ['s'],
  parts: [
    { label: '(a)', kind: 'numeric', prompt: 'p', answer: { kind: 'numeric', value: 1, tol: 0.02 } },
    { label: '(b)', kind: 'numeric', prompt: 'p', answer: { kind: 'numeric', value: 2, tol: 0.02 } },
    { label: '(c)', kind: 'written', prompt: 'p', model: 'm', rubric: ['r1', 'r2', 'r3', 'r4'] },
  ],
});

test('MCQ: first-attempt correct scores 1', () => {
  const s = answerMcq(newSlot(mcq()), 2);
  assert.equal(s.status, 'done'); assert.equal(s.score, 1);
});

test('MCQ: wrong then right with a hint = 1 − 0.25 − 0.1', () => {
  const s = newSlot(mcq());
  useHint(s); answerMcq(s, 0); answerMcq(s, 0); /* repeat ignored */ answerMcq(s, 2);
  assert.equal(s.attempts, 2); assert.ok(Math.abs(s.score - 0.65) < 1e-12);
});

test('MCQ: three wrong answers ends with 0', () => {
  const s = newSlot(mcq());
  answerMcq(s, 0); answerMcq(s, 1); answerMcq(s, 3);
  assert.equal(s.status, 'done'); assert.equal(s.score, 0); assert.equal(s.correct, false);
  answerMcq(s, 2); assert.equal(s.score, 0); // no changes after done
});

test('Short: unparseable input does not use an attempt; tolerance applies', () => {
  const s = newSlot(short());
  answerShort(s, 'ten volts');
  assert.equal(s.attempts, 0); assert.equal(s.lastFeedback, 'unparsed');
  answerShort(s, '11'); answerShort(s, '9.9');
  assert.equal(s.status, 'done'); assert.equal(s.score, 0.75);
});

test('Hints capped at 3; give up scores 0', () => {
  const s = newSlot(short());
  for (let i = 0; i < 5; i++) useHint(s);
  assert.equal(s.hints, 3);
  giveUp(s);
  assert.equal(s.status, 'done'); assert.equal(s.score, 0); assert.ok(s.gaveUp);
});

test('Long: per-part attempts, written self-mark, combined score', () => {
  const s = newSlot(long());
  answerPart(s, 0, '1.01');            // part a correct first time → 1
  answerPart(s, 1, '5'); answerPart(s, 1, '6'); answerPart(s, 1, '7'); // part b fails → 0
  assert.equal(s.status, 'active');
  assert.equal(submitWritten(s, 2, [true, true, true, true]).parts[2].done, false, 'must reveal before self-marking');
  revealWritten(s, 2, 'my answer');
  submitWritten(s, 2, [true, false, true, false]); // 0.5
  assert.equal(s.status, 'done');
  assert.ok(Math.abs(s.score - (1 + 0 + 0.5) / 3) < 1e-12);
  const h = historyEntry(s, { week: '2026-11-23' });
  assert.equal(h.type, 'long'); assert.equal(h.week, '2026-11-23');
});

test('Long: hint penalty applies once to the whole question', () => {
  const s = newSlot(long());
  useHint(s); useHint(s);
  answerPart(s, 0, '1'); answerPart(s, 1, '2'); revealWritten(s, 2); submitWritten(s, 2, [1, 1, 1, 1]);
  assert.ok(Math.abs(s.score - 0.8) < 1e-12);
});

test('Weekly: core set has distinct courses and one question of each type per topic', () => {
  const st = defaultState();
  const rng = makeRng(3);
  const key = ensureWeek(st, new Date('2026-11-25T00:00:00Z'), rng.next);
  assert.equal(key, '2026-11-23');
  const set = st.weeks[key].sets[0];
  const courses = set.items.map((i) => i.courseId);
  assert.equal(new Set(courses).size, courses.length);
  assert.equal(courses.length, 3, 'every course has content, so a set has 3 topics');
  for (const it of set.items) assert.deepEqual(it.slots.map((s) => s.q.type), ['mcq', 'short', 'long']);
  // Re-running ensureWeek in the same week does not create another set
  ensureWeek(st, new Date('2026-11-27T00:00:00Z'), rng.next);
  assert.equal(st.weeks[key].sets.length, 1);
});

test('Weekly: More-questions availability and streaks', () => {
  const st = defaultState();
  const key = ensureWeek(st, new Date('2026-11-25T00:00:00Z'), makeRng(1).next);
  assert.equal(canAddSet(st, key), false);
  const add = (week, n) => { for (let i = 0; i < n; i++) st.history.push({ week, score: 1, mode: 'revision' }); };
  // finish every slot in the set
  for (const it of st.weeks[key].sets[0].items) for (const s of it.slots) { s.status = 'done'; }
  const min = weekMinimum(st, key);
  assert.equal(min, Math.min(9, st.weeks[key].sets[0].items.length * 3));
  add(key, min - 1);
  assert.equal(canAddSet(st, key), false, 'minimum not yet met');
  add(key, 1);
  assert.equal(completedInWeek(st, key), min);
  assert.equal(canAddSet(st, key), true);
  st.weeks[key].sets.push(makeSet(st, makeRng(2).next));
  assert.equal(canAddSet(st, key), false, 'new set must be finished first');
  // streak: this week + previous 2 weeks met, week before that not
  add(shiftWeek(key, -1), 9); add(shiftWeek(key, -2), 12); add(shiftWeek(key, -3), 5);
  assert.equal(streak(st, key), 3);
  // if this week is not yet met, the streak still counts the previous run
  const st2 = defaultState();
  for (let i = 0; i < 9; i++) st2.history.push({ week: shiftWeek(key, -1), score: 1 });
  assert.equal(streak(st2, key), 1);
  // preview answers never count towards the weekly minimum
  for (let i = 0; i < 9; i++) st2.history.push({ week: key, score: 1, mode: 'preview' });
  assert.equal(completedInWeek(st2, key), 0);
});
