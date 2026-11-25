import { CONFIG } from '../config.js';
import { formatWeek } from '../time.js';
import { completedInWeek, streak, canAddSet, makeSet, setComplete, minimumMet, weekMinimum } from '../weekly.js';
import { esc, pct, TYPE_SHORT } from '../ui.js';

export function courseOf(state, id) { return state.courses.find((c) => c.id === id) || { id, name: id, code: '', topics: [] }; }
export function topicName(state, courseId, topicId) {
  return courseOf(state, courseId).topics.find((t) => t.id === topicId)?.name || topicId;
}

export function renderWeek(app, root) {
  const s = app.state, key = app.currentWeek, week = s.weeks[key];
  const done = completedInWeek(s, key), min = weekMinimum(s, key);
  const st = streak(s, key);
  const weekScores = s.history.filter((h) => h.week === key && (h.mode || 'revision') === 'revision').map((h) => h.score);
  const avg = weekScores.length ? weekScores.reduce((a, b) => a + b, 0) / weekScores.length : null;
  const coursesInSet = new Set(week.sets[0].items.map((i) => i.courseId)).size;

  let html = `
    <div class="card">
      <div class="row"><h1 style="margin:0">This week</h1><span class="muted">${esc(formatWeek(key))}</span><span class="spacer"></span>
        <span class="pill">Resets Monday 00:00 Sydney time</span></div>
      <div class="grid-3" style="margin-top:18px">
        <div class="stat"><span class="v">${Math.min(done, min)} / ${min}</span><span class="l">weekly minimum${done > min ? ` (+${done - min} extra)` : ''}</span></div>
        <div class="stat"><span class="v">${st} week${st === 1 ? '' : 's'}</span><span class="l">streak${minimumMet(s, key) ? '' : ' (finish this week to extend)'}</span></div>
        <div class="stat"><span class="v">${avg === null ? '—' : pct(avg)}</span><span class="l">average score this week</span></div>
      </div>
      <div class="progress" style="margin-top:16px" role="progressbar" aria-valuemin="0" aria-valuemax="${min}" aria-valuenow="${Math.min(done, min)}"><div style="width:${Math.min(100, (done / min) * 100)}%"></div></div>
    </div>`;

  if (coursesInSet < CONFIG.selection.topicsPerSet) {
    html += `<div class="notice">Only ${coursesInSet} course${coursesInSet === 1 ? ' has' : 's have'} questions available so far, so this set has fewer than ${CONFIG.selection.topicsPerSet} topics. Check course weights in Settings (a weight of 0 excludes a course).</div>`;
  }

  week.sets.forEach((set, si) => {
    const complete = setComplete(set);
    const nDone = set.items.reduce((n, it) => n + it.slots.filter((x) => x.status === 'done').length, 0);
    const nAll = set.items.reduce((n, it) => n + it.slots.length, 0);
    html += `<div class="set-head"><h2 style="margin:0">${si === 0 ? 'Core set' : `Extra set ${si}`}</h2>
      <span class="muted small">${complete ? 'Complete' : `${nDone} of ${nAll} done`}</span></div><div class="card">`;
    set.items.forEach((it, ii) => {
      const c = courseOf(s, it.courseId);
      html += `<div class="topic-row"><div><span class="course-tag">${esc(c.code)}</span><b>${esc(c.name)}</b>
        <div class="muted">${esc(topicName(s, it.courseId, it.topicId))}</div></div><div class="tiles">`;
      it.slots.forEach((slot, k) => {
        const cls = slot.status === 'done' ? `done ${slot.score === 0 ? 'zero' : slot.score < 0.75 ? 'low' : ''}` : slot.status;
        const label = slot.status === 'done' ? pct(slot.score) : slot.status === 'active' ? 'In progress' : 'Start';
        html += `<button class="tile ${cls}" data-go="#/q/${key}/${si}/${ii}/${k}"><span class="t">${TYPE_SHORT[slot.q.type]}</span><span class="s">${label}</span></button>`;
      });
      html += `</div></div>`;
    });
    html += `</div>`;
  });

  const next = findNext(week);
  html += `<div class="row" style="margin-top:8px">`;
  if (next) html += `<button class="primary" data-go="#/q/${key}/${next.join('/')}">${done ? 'Continue' : 'Start revising'}</button>`;
  if (canAddSet(s, key)) html += `<button class="primary" id="more">More questions</button><span class="muted small">Generates another set of topics using the same rules.</span>`;
  else if (!next && !minimumMet(s, key)) html += `<span class="muted">Finish the core set to unlock more questions.</span>`;
  html += `</div>`;

  root.innerHTML = html;
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) app.go(b.dataset.go);
  });
  root.querySelector('#more')?.addEventListener('click', () => {
    week.sets.push(makeSet(s));
    app.save();
    app.go(`#/q/${key}/${week.sets.length - 1}/0/0`);
  });
}

/** First unfinished slot [set, item, slot] in reading order, optionally starting after `after`. */
export function findNext(week, after = null) {
  const order = [];
  week.sets.forEach((set, si) => set.items.forEach((it, ii) => it.slots.forEach((sl, k) => order.push([si, ii, k, sl]))));
  if (!order.length) return null;
  let start = 0;
  if (after) start = order.findIndex(([a, b, c]) => a === after[0] && b === after[1] && c === after[2]) + 1;
  for (let i = 0; i < order.length; i++) {
    const [a, b, c, sl] = order[(start + i) % order.length];
    if (sl.status !== 'done') return [a, b, c];
  }
  return null;
}
