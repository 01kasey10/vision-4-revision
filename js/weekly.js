// Weekly cycle: creating sets, progress and streaks. Pure functions over the app state.
import { CONFIG } from './config.js';
import { weekKey, shiftWeek } from './time.js';
import { topicStats, pickTopics } from './selection.js';
import { hasContent, pickQuestion } from './sources.js';
import { newSlot } from './engine.js';

export function recentQuestionIds(state) {
  return new Set(state.history.slice(-CONFIG.selection.avoidRepeatBankWindow * 5).map((h) => h.qid));
}

/** Build a new set of topics (each from a different course) with one question per type. */
export function makeSet(state, rand = Math.random) {
  const stats = topicStats(state.history);
  const topics = pickTopics(state.courses, stats, rand, hasContent);
  const recent = recentQuestionIds(state);
  const items = topics.map(({ courseId, topicId }) => ({
    courseId, topicId,
    slots: CONFIG.selection.questionTypes
      .map((type) => pickQuestion(courseId, topicId, type, recent, rand))
      .filter(Boolean)
      .map((q) => { recent.add(q.id); return newSlot(q); }),
  }));
  return { createdAt: new Date().toISOString(), items };
}

/** Ensure the current week exists (creating its first set). Returns the week key. */
export function ensureWeek(state, now = new Date(), rand = Math.random) {
  const key = weekKey(now);
  if (!state.weeks[key]) {
    const set = makeSet(state, rand);
    // Normally 9; smaller only if fewer than 3 courses have question content.
    const coreSize = set.items.reduce((n, it) => n + it.slots.length, 0);
    state.weeks[key] = { sets: [set], minimum: Math.min(CONFIG.week.minimumQuestions, coreSize) };
  }
  return key;
}

export function allSlots(week) {
  return week.sets.flatMap((s) => s.items.flatMap((it) => it.slots));
}

export function setComplete(set) {
  return set.items.every((it) => it.slots.every((s) => s.status === 'done'));
}

export function completedInWeek(state, key, mode = 'revision') {
  return state.history.filter((h) => h.week === key && (h.mode || 'revision') === mode).length;
}

/** The weekly minimum for a given week (stored when the week was created). */
export function weekMinimum(state, key) {
  const m = state.weeks[key]?.minimum;
  return m > 0 ? m : CONFIG.week.minimumQuestions;
}

export function minimumMet(state, key) {
  return completedInWeek(state, key) >= weekMinimum(state, key);
}

/** "More questions" is offered once the weekly minimum is met and every existing set is finished. */
export function canAddSet(state, key) {
  const w = state.weeks[key];
  return Boolean(w) && minimumMet(state, key) && w.sets.every(setComplete);
}

/** Consecutive weeks meeting the minimum, ending this week (if met) or last week. */
export function streak(state, key) {
  let k = minimumMet(state, key) ? key : shiftWeek(key, -1);
  let n = 0;
  while (minimumMet(state, k)) { n += 1; k = shiftWeek(k, -1); }
  return n;
}
