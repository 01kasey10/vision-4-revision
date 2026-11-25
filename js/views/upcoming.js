import { readiness, previewStats } from '../stats.js';
import { previewTopics, makePreviewSet } from '../manage.js';
import { esc, pct, TYPE_SHORT } from '../ui.js';
import { renderQuestion } from './question.js';

function readinessBadge(score) {
  if (score === null) return '<span class="badge">—</span>';
  const cls = score >= 0.75 ? 'good' : score >= 0.5 ? 'mid' : 'bad';
  return `<span class="badge ${cls}" style="font-size:1rem;padding:3px 12px">${pct(score)}</span>`;
}

export function renderUpcoming(app, root) {
  const s = app.state;
  let h = `<h1>Upcoming courses</h1>
    <p class="muted">Readiness is the average of your recent accuracy on each course's prerequisite topics (never-practised topics count as 0%). Preview questions introduce each course's opening concepts and are tracked separately from your revision statistics.</p>`;
  if (!s.upcoming.length) h += `<div class="card"><p>No upcoming courses. Add one in <a href="#/settings">Settings</a>.</p></div>`;
  for (const u of s.upcoming) {
    const r = readiness(s, u), ps = previewStats(s, u.id), pts = previewTopics(u), set = s.preview.sets?.[u.id];
    const done = set ? set.slots.filter((x) => x.status === 'done').length : 0;
    h += `<div class="card" id="up-${esc(u.id)}">
      <div class="row"><span class="course-tag">${esc(u.code)}</span><h2 style="margin:0">${esc(u.name)}</h2><span class="spacer"></span>
        <span class="muted small">Readiness</span>${readinessBadge(r.score)}</div>
      <p style="margin:10px 0">${esc(u.description || '')}</p>
      <div class="two-col">
        <div>
          <h3>Likely topics</h3>
          <ul style="margin:0 0 10px;padding-left:1.2em">${u.topics.map((t) => `<li>${esc(t.name)}${pts.some((p) => p.id === t.id) ? ' <span class="badge">preview</span>' : ''}</li>`).join('')}</ul>
          <h3>Preview</h3>
          ${pts.length ? `<p class="small muted">${ps.count ? `${ps.count} preview question${ps.count === 1 ? '' : 's'} answered · ${pct(ps.accuracy)} accuracy` : 'Not started.'}</p>
            <div class="row">${set && done < set.slots.length ? `<button class="primary" data-go="#/preview/${esc(u.id)}/${set.slots.findIndex((x) => x.status !== 'done')}">Continue preview (${done}/${set.slots.length})</button>` : ''}
            <button ${set && done < set.slots.length ? '' : 'class="primary"'} data-newpreview="${esc(u.id)}">${set ? 'New preview set' : 'Start preview'}</button></div>
            ${set ? `<div class="tiles" style="margin-top:10px">${set.slots.map((sl, i) => `<button class="tile ${sl.status === 'done' ? `done ${sl.score === 0 ? 'zero' : sl.score < 0.75 ? 'low' : ''}` : sl.status}" data-go="#/preview/${esc(u.id)}/${i}"><span class="t">${TYPE_SHORT[sl.q.type]}</span><span class="s">${sl.status === 'done' ? pct(sl.score) : sl.status === 'active' ? 'In progress' : 'Start'}</span></button>`).join('')}</div>` : ''}`
          : '<p class="small muted">No preview questions for this course yet (they can be added as a question bank with this course\'s id).</p>'}
        </div>
        <div>
          <h3>Revise these first</h3>
          ${r.items.length ? `<table><tbody>${r.items.map((it) => `<tr><td><b>${esc(it.topicName)}</b><br><span class="small muted">${esc(it.courseName)} · ${it.count ? `${it.count} answered` : 'not practised yet'}</span></td>
            <td class="num">${it.count ? pct(it.accuracy) : '—'}</td>
            <td>${it.available ? `<button class="small" data-practice="${esc(it.courseId)}/${esc(it.topicId)}">Practise</button>` : '<span class="badge">unavailable</span>'}</td></tr>`).join('')}</tbody></table>`
          : '<p class="small muted">No prerequisites set (edit in Settings).</p>'}
        </div>
      </div>
    </div>`;
  }
  if (s.graduated?.length) {
    h += `<div class="card"><h2>Graduated</h2><p class="small muted">These are now part of your revision courses.</p><ul>${s.graduated.map((g) => `<li>${esc(g.code)} ${esc(g.name)} <span class="muted small">(${esc(g.graduatedAt.slice(0, 10))})</span></li>`).join('')}</ul></div>`;
  }
  root.innerHTML = h;
  root.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) return app.go(go.dataset.go);
    const p = e.target.closest('[data-practice]');
    if (p) return app.go(`#/practice/${p.dataset.practice}/new`);
    const np = e.target.closest('[data-newpreview]');
    if (np) {
      const u = s.upcoming.find((x) => x.id === np.dataset.newpreview);
      makePreviewSet(s, u);
      app.save();
      app.go(`#/preview/${u.id}/0`);
    }
  });
}

/** One preview question (same question flow; results go to state.preview.history). */
export function renderPreviewQuestion(app, root, upId, index) {
  const s = app.state, u = s.upcoming.find((x) => x.id === upId), set = s.preview.sets?.[upId];
  if (!u || !set || !set.slots[index]) { root.innerHTML = '<div class="card"><p>Preview question not found.</p><a href="#/upcoming">Back to upcoming courses</a></div>'; return; }
  const nextIdx = () => { for (let k = 1; k <= set.slots.length; k++) { const j = (index + k) % set.slots.length; if (set.slots[j].status !== 'done') return j; } return null; };
  renderQuestion(app, root, { week: app.currentWeek }, {
    mode: 'preview', getSlot: () => set.slots[index], backHref: `#/upcoming`, backLabel: `Upcoming · ${u.code} preview`,
    courseLabel: { code: u.code, name: u.name, topic: u.topics.find((t) => t.id === set.slots[index].q.topicId)?.name },
    nextLabel: nextIdx() === null ? 'Back to upcoming courses' : 'Next preview question →',
    onNext: () => { const j = nextIdx(); app.go(j === null ? '#/upcoming' : `#/preview/${upId}/${j}`); },
  });
}
