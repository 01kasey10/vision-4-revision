// Bank questions: shape conversion, KaTeX rendering, answer-engine compatibility, and topic coverage.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setBank, bankToQuestion, bankFor } from '../../js/bank.js';
import { newSlot, answerMcq, answerShort, answerPart, revealWritten, submitWritten } from '../../js/engine.js';
import { hasContent } from '../../js/sources.js';
import { generatorsFor } from '../../js/generators/index.js';
import { DEFAULT_COURSES } from '../../js/data/courses.js';
import { renderAll } from './helpers.mjs';

const DIR = new URL('../../data/banks/', import.meta.url);
const index = JSON.parse(fs.readFileSync(new URL('index.json', DIR)));
const all = index.files.flatMap((f) => {
  const d = JSON.parse(fs.readFileSync(new URL(f, DIR)));
  return d.questions.map((q) => ({ ...q, courseId: d.courseId }));
});
setBank(all);

test('every bank question renders and can be answered correctly for full marks', () => {
  for (const b of all) {
    const q = bankToQuestion(b);
    renderAll(q);
    const s = newSlot(q);
    if (q.type === 'mcq') answerMcq(s, q.answerIndex);
    else if (q.type === 'short') answerShort(s, q.answer.kind === 'text' ? q.answer.accepted[0] : String(q.answer.value));
    else {
      q.parts.forEach((p, i) => {
        if (p.kind === 'written') { revealWritten(s, i, ''); submitWritten(s, i, p.rubric.map(() => true)); }
        else answerPart(s, i, p.answer.kind === 'text' ? p.answer.accepted[0] : String(p.answer.value));
      });
    }
    assert.equal(s.status, 'done', `${b.id} did not finish`);
    assert.equal(s.score, 1, `${b.id} correct answer did not score 1`);
  }
});

test('every topic of every course has question content', () => {
  const missing = [];
  for (const c of DEFAULT_COURSES) for (const t of c.topics) if (!hasContent(c.id, t.id)) missing.push(`${c.id}/${t.id}`);
  assert.deepEqual(missing, []);
});

test('topics without a generator have at least 3 bank questions (one per weekly slot)', () => {
  for (const c of DEFAULT_COURSES) for (const t of c.topics) {
    if (generatorsFor(c.id, t.id).length) continue;
    assert.ok(bankFor(c.id, t.id).length >= 3, `${c.id}/${t.id} has only ${bankFor(c.id, t.id).length} bank questions`);
  }
});
