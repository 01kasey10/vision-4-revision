// Pure state machine for answering a question. A "slot" wraps a question with its attempt state.
// All functions mutate and return the slot; the UI re-renders from it.
import { CONFIG } from './config.js';
import { checkShort } from './checker.js';
import { scoreSimple, scoreLong } from './scoring.js';

export function newSlot(q) {
  const slot = { q, status: 'new', attempts: 0, hints: 0, wrong: [], gaveUp: false, correct: false, score: null, lastFeedback: null };
  if (q.type === 'long') {
    slot.parts = q.parts.map((p) => (p.kind === 'written'
      ? { kind: 'written', response: '', revealed: false, ticks: p.rubric.map(() => false), done: false }
      : { kind: 'numeric', attempts: 0, correct: false, done: false, wrong: [], lastFeedback: null }));
  }
  return slot;
}

const maxA = () => CONFIG.scoring.maxAttempts;
export const attemptsLeft = (s) => maxA() - s.attempts;
export const hintsLeft = (s) => Math.min(CONFIG.scoring.maxHints, s.q.hints.length) - s.hints;

function touch(slot) { if (slot.status === 'new') slot.status = 'active'; }

function finish(slot) {
  slot.status = 'done';
  if (slot.q.type === 'long') {
    slot.score = scoreLong({
      parts: slot.parts.map((p) => (p.kind === 'written'
        ? { kind: 'written', hit: p.ticks.filter(Boolean).length, total: p.ticks.length }
        : { kind: 'numeric', correct: p.correct, attempts: p.attempts })),
      hints: slot.hints, gaveUp: slot.gaveUp,
    });
    slot.correct = !slot.gaveUp && slot.parts.every((p) => p.kind === 'written' || p.correct);
  } else {
    slot.score = scoreSimple({ correct: slot.correct, attempts: slot.attempts, hints: slot.hints, gaveUp: slot.gaveUp });
  }
  return slot;
}

export function useHint(slot) {
  if (slot.status === 'done' || hintsLeft(slot) <= 0) return slot;
  touch(slot);
  slot.hints += 1;
  return slot;
}

export function giveUp(slot) {
  if (slot.status === 'done') return slot;
  slot.gaveUp = true;
  slot.correct = false;
  return finish(slot);
}

export function answerMcq(slot, index) {
  if (slot.status === 'done' || slot.q.type !== 'mcq' || slot.wrong.includes(index)) return slot;
  touch(slot);
  slot.attempts += 1;
  if (index === slot.q.answerIndex) { slot.correct = true; slot.lastFeedback = 'correct'; return finish(slot); }
  slot.wrong.push(index);
  slot.lastFeedback = 'wrong';
  if (slot.attempts >= maxA()) return finish(slot);
  return slot;
}

/** Returns slot; slot.lastFeedback is 'correct' | 'wrong' | 'unparsed'. Unparseable input does not use an attempt. */
export function answerShort(slot, input) {
  if (slot.status === 'done' || slot.q.type !== 'short') return slot;
  const r = checkShort(input, slot.q.answer);
  if (!r.parsed) { slot.lastFeedback = 'unparsed'; return slot; }
  touch(slot);
  slot.attempts += 1;
  if (r.ok) { slot.correct = true; slot.lastFeedback = 'correct'; return finish(slot); }
  slot.wrong.push(String(input));
  slot.lastFeedback = 'wrong';
  if (slot.attempts >= maxA()) return finish(slot);
  return slot;
}

function maybeFinishLong(slot) {
  if (slot.parts.every((p) => p.done)) finish(slot);
  return slot;
}

export function answerPart(slot, i, input) {
  if (slot.status === 'done') return slot;
  const part = slot.parts[i], def = slot.q.parts[i];
  if (!part || part.done || part.kind !== 'numeric') return slot;
  const r = checkShort(input, def.answer);
  if (!r.parsed) { part.lastFeedback = 'unparsed'; return slot; }
  touch(slot);
  part.attempts += 1;
  if (r.ok) { part.correct = true; part.done = true; part.lastFeedback = 'correct'; }
  else {
    part.wrong.push(String(input));
    part.lastFeedback = 'wrong';
    if (part.attempts >= maxA()) part.done = true;
  }
  // Long-answer "attempts" for display = total numeric attempts
  slot.attempts = slot.parts.reduce((s, p) => s + (p.attempts || 0), 0);
  return maybeFinishLong(slot);
}

export function revealWritten(slot, i, response = '') {
  const part = slot.parts?.[i];
  if (!part || part.kind !== 'written' || slot.status === 'done') return slot;
  touch(slot);
  part.response = response;
  part.revealed = true;
  return slot;
}

export function submitWritten(slot, i, ticks) {
  const part = slot.parts?.[i];
  if (!part || part.kind !== 'written' || !part.revealed || part.done || slot.status === 'done') return slot;
  part.ticks = part.ticks.map((_, k) => Boolean(ticks[k]));
  part.done = true;
  return maybeFinishLong(slot);
}

/** History record for a finished slot. */
export function historyEntry(slot, { week, mode = 'revision', at = new Date().toISOString() } = {}) {
  const q = slot.q;
  return { qid: q.id, courseId: q.courseId, topicId: q.topicId, type: q.type, score: slot.score, attempts: slot.attempts,
    hints: slot.hints, gaveUp: slot.gaveUp, at, week, mode };
}
