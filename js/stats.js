// Pure statistics for the dashboard and upcoming-course readiness.
import { CONFIG } from './config.js';
import { topicStats, topicWeight } from './selection.js';
import { hasContent } from './sources.js';
import { shiftWeek } from './time.js';

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const revisionOnly = (history) => history.filter((h) => (h.mode || 'revision') === 'revision');

/** Per-course accuracy: lifetime = mean of all scores; recent = mean of the course's last N scores. */
export function courseStats(state) {
  const hist = revisionOnly(state.history);
  const N = CONFIG.selection.recentWindow;
  return state.courses.map((c) => {
    const scores = hist.filter((h) => h.courseId === c.id).map((h) => h.score);
    return { id: c.id, code: c.code, name: c.name, weight: c.weight, count: scores.length, lifetime: mean(scores), recent: mean(scores.slice(-N)) };
  });
}

/**
 * Per-topic rows with accuracy, current selection weight and the probability that the topic is the
 * FIRST pick of a new set (later picks in a set exclude the chosen course).
 */
export function topicRows(state) {
  const stats = topicStats(state.history);
  const rows = [];
  for (const c of state.courses) {
    for (const t of c.topics) {
      const s = stats.get(`${c.id}/${t.id}`);
      const content = hasContent(c.id, t.id);
      rows.push({
        courseId: c.id, courseCode: c.code, courseName: c.name, topicId: t.id, topicName: t.name, content,
        count: s?.count || 0, lifetime: s ? s.lifetime : null, recent: s ? s.recent : null,
        weight: content && c.weight > 0 ? topicWeight(c.weight, s) : 0,
      });
    }
  }
  const total = rows.reduce((a, r) => a + r.weight, 0);
  for (const r of rows) r.probability = total ? r.weight / total : 0;
  return rows;
}

/** The n attempted topics with the lowest recent accuracy (ties: more attempts first). */
export function weakestTopics(state, n = 5) {
  return topicRows(state).filter((r) => r.count > 0).sort((a, b) => a.recent - b.recent || b.count - a.count).slice(0, n);
}

/** Revision questions answered in each of the last `weeks` weeks (oldest first), ending with `currentKey`. */
export function weeklyCounts(state, currentKey, weeks = 12) {
  const out = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const key = shiftWeek(currentKey, -i);
    const count = revisionOnly(state.history).filter((h) => h.week === key).length;
    out.push({ week: key, count, minimum: state.weeks[key]?.minimum ?? CONFIG.week.minimumQuestions });
  }
  return out;
}

export function overall(state) {
  const scores = revisionOnly(state.history).map((h) => h.score);
  return { count: scores.length, lifetime: mean(scores), recent: mean(scores.slice(-CONFIG.selection.recentWindow * 3)) };
}

/**
 * Readiness for an upcoming course = mean "accuracy" over its prerequisite topics, where accuracy is the
 * topic's recent accuracy (unattempted topics count as CONFIG.readiness.unattemptedAccuracy).
 * Returns {score (0–1), items: prereqs ranked weakest first}.
 */
export function readiness(state, upcoming) {
  const stats = topicStats(state.history);
  const items = upcoming.prereqs.map((p) => {
    const course = state.courses.find((c) => c.id === p.courseId);
    const topic = course?.topics.find((t) => t.id === p.topicId);
    const s = stats.get(`${p.courseId}/${p.topicId}`);
    const acc = s && s.count > 0 ? s.recent : CONFIG.readiness.unattemptedAccuracy;
    return { ...p, courseCode: course?.code || p.courseId, courseName: course?.name || p.courseId, topicName: topic?.name || p.topicId,
      count: s?.count || 0, accuracy: acc, available: Boolean(course && topic && hasContent(p.courseId, p.topicId)) };
  });
  const score = items.length ? mean(items.map((i) => i.accuracy)) : null;
  const ranked = items.slice().sort((a, b) => a.accuracy - b.accuracy || a.count - b.count);
  return { score, items: ranked };
}

/** Preview accuracy for an upcoming course (separate from revision stats). */
export function previewStats(state, upcomingId) {
  const scores = (state.preview?.history || []).filter((h) => h.courseId === upcomingId).map((h) => h.score);
  return { count: scores.length, accuracy: mean(scores) };
}
