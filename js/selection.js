import { CONFIG } from './config.js';

/**
 * Per-topic stats from history entries ({courseId, topicId, score, mode}).
 * Returns Map key "course/topic" -> {count, lifetime, recent}
 */
export function topicStats(history, mode = 'revision') {
  const by = new Map();
  for (const h of history) {
    if ((h.mode || 'revision') !== mode) continue;
    const k = `${h.courseId}/${h.topicId}`;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(h.score);
  }
  const out = new Map();
  const N = CONFIG.selection.recentWindow;
  for (const [k, scores] of by) {
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    out.set(k, { count: scores.length, lifetime: mean(scores), recent: mean(scores.slice(-N)) });
  }
  return out;
}

/** Selection weight of a topic: course_weight × (1 + boost × (1 − recent_accuracy)). */
export function topicWeight(courseWeight, stat) {
  const c = CONFIG.selection;
  const recent = stat && stat.count > 0 ? stat.recent : c.unattemptedAccuracy;
  return courseWeight * (1 + c.accuracyBoost * (1 - recent));
}

/**
 * Pick up to `n` topics, each from a different course, by weighted sampling without replacement.
 * @param courses  [{id, weight, topics:[{id}]}]
 * @param stats    Map from topicStats()
 * @param rand     () => [0,1)
 * @param available (courseId, topicId) => boolean — only topics with question content are eligible
 */
export function pickTopics(courses, stats, rand, available = () => true, n = CONFIG.selection.topicsPerSet) {
  const chosen = [];
  const usedCourses = new Set();
  for (let k = 0; k < n; k++) {
    const pool = [];
    for (const c of courses) {
      if (usedCourses.has(c.id) || !(c.weight > 0)) continue;
      for (const t of c.topics) {
        if (!available(c.id, t.id)) continue;
        pool.push({ courseId: c.id, topicId: t.id, w: topicWeight(c.weight, stats.get(`${c.id}/${t.id}`)) });
      }
    }
    if (!pool.length) break;
    const total = pool.reduce((s, p) => s + p.w, 0);
    let r = rand() * total;
    let pick = pool[pool.length - 1];
    for (const p of pool) { r -= p.w; if (r < 0) { pick = p; break; } }
    chosen.push({ courseId: pick.courseId, topicId: pick.topicId });
    usedCourses.add(pick.courseId);
  }
  return chosen;
}
