// One-off practice question on a chosen topic (from the dashboard or a readiness list). Counts as revision.
import { pickQuestion, availableTypes } from '../sources.js';
import { newSlot } from '../engine.js';
import { recentQuestionIds } from '../weekly.js';
import { renderQuestion } from './question.js';
import { courseOf, topicName } from './week.js';

export function renderPractice(app, root, courseId, topicId, fresh) {
  const s = app.state;
  const cur = s.practice;
  if (fresh || !cur || cur.courseId !== courseId || cur.topicId !== topicId) {
    const types = availableTypes(courseId, topicId);
    const type = types[Math.floor(Math.random() * types.length)] || 'mcq';
    const q = pickQuestion(courseId, topicId, type, recentQuestionIds(s));
    if (!q) { root.innerHTML = '<div class="card"><p>No questions are available for this topic yet.</p><a href="#/dashboard">Back to dashboard</a></div>'; return; }
    s.practice = { courseId, topicId, slot: newSlot(q) };
    app.save();
    history.replaceState(null, '', `#/practice/${courseId}/${topicId}`);
  }
  const c = courseOf(s, courseId);
  renderQuestion(app, root, { week: app.currentWeek }, {
    mode: 'revision', getSlot: () => s.practice.slot, backHref: '#/dashboard', backLabel: 'Dashboard',
    courseLabel: { code: c.code, name: c.name, topic: `${topicName(s, courseId, topicId)} · practice` },
    nextLabel: 'Another question on this topic →',
    onNext: () => app.go(`#/practice/${courseId}/${topicId}/new`),
  });
}
