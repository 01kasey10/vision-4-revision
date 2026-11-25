import { validateImport, exportFilename, defaultState, storageAvailable } from '../state.js';
import { esc, toast, TYPE_SHORT, renderMath } from '../ui.js';
import { courseOf, topicName } from './week.js';
import { addCourse, removeCourse, resetCourses, addUpcoming, removeUpcoming, graduate, uniqueId } from '../manage.js';
import { hasContent } from '../sources.js';
import { fmt } from '../generators/util.js';

export function downloadJSON(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/** Editable topic list. Existing topics keep their id when renamed (history and questions stay linked). */
function topicEditor(courseId, topics, withContent = true) {
  return `<div class="topic-editor" data-owner="${esc(courseId)}">
    ${topics.map((t) => `<div class="row topic-line" data-id="${esc(t.id)}" style="margin:4px 0">
      <input type="text" value="${esc(t.name)}" style="flex:1" aria-label="Topic name">
      ${withContent ? (hasContent(courseId, t.id) ? '<span class="badge good">has questions</span>' : '<span class="badge">no questions</span>') : ''}
      <button class="ghost small danger" data-remove-topic title="Remove topic">✕</button></div>`).join('')}
    <div class="row" style="margin-top:6px"><input type="text" class="new-topic" placeholder="New topic name" style="flex:1"><button class="small" data-add-topic>Add topic</button></div>
  </div>`;
}

function readTopicEditor(el) {
  const lines = [...el.querySelectorAll('.topic-line')];
  const out = lines.map((l) => ({ id: l.dataset.id, name: l.querySelector('input').value.trim() })).filter((t) => t.name);
  return out;
}

function prereqPicker(state, selected) {
  const sel = new Set(selected.map((p) => `${p.courseId}/${p.topicId}`));
  return `<div class="prereq-picker">${state.courses.map((c) => {
    const n = c.topics.filter((t) => sel.has(`${c.id}/${t.id}`)).length;
    return `<details><summary class="small">${esc(c.name)} ${n ? `<span class="badge">${n} selected</span>` : ''}</summary>
      <div style="padding:4px 0 6px 18px">${c.topics.map((t) => `<label class="small" style="display:block"><input type="checkbox" value="${esc(c.id)}/${esc(t.id)}" ${sel.has(`${c.id}/${t.id}`) ? 'checked' : ''}> ${esc(t.name)}</label>`).join('')}</div></details>`;
  }).join('')}</div>`;
}

const readPrereqs = (el) => [...el.querySelectorAll('.prereq-picker input:checked')].map((i) => { const [courseId, topicId] = i.value.split('/'); return { courseId, topicId }; });

function answerSummary(snap) {
  if (!snap) return '';
  if (snap.choices) return `<b>Correct option:</b> ${snap.choices[snap.answerIndex]}`;
  if (snap.answer) return `<b>Answer:</b> ${snap.answer.kind === 'text' ? esc(snap.answer.accepted.join(' / ')) : `$${fmt(snap.answer.value, 4)}$ ${esc(snap.answer.unit || '')}`}`;
  if (snap.parts) return snap.parts.map((p) => `<b>${p.label}</b> ${p.kind === 'written' ? 'written (self-marked)' : p.answer.kind === 'text' ? esc(p.answer.accepted[0]) : `$${fmt(p.answer.value, 4)}$ ${esc(p.answer.unit || '')}`}`).join('<br>');
  return '';
}

let reopen = null;

export function renderSettings(app, root) {
  const s = app.state;
  const flags = s.flags.slice().reverse();
  root.innerHTML = `
    <h1>Settings</h1>
    <div class="card">
      <h2>Appearance</h2>
      <div class="row"><label for="theme">Theme</label>
        <select id="theme"><option value="auto">Match system</option><option value="light">Light</option><option value="dark">Dark</option></select></div>
    </div>

    <div class="card" id="courses">
      <h2>Revision courses</h2>
      <p class="small muted">Relevance weight 0–4 (higher = picked more often; 0 excludes the course). Topics marked "no questions" are never selected until questions exist for them. Renaming a topic keeps its history.</p>
      ${s.courses.map((c) => `<details class="course-block" data-course="${esc(c.id)}">
        <summary><b>${esc(c.name)}</b><span class="muted small">${esc(c.code)} · weight ${c.weight} · ${c.topics.length} topics</span></summary>
        <div style="padding:10px 0 6px 18px">
          <div class="row" style="margin-bottom:8px">
            <label class="small">Name <input type="text" class="c-name" value="${esc(c.name)}"></label>
            <label class="small">Code <input type="text" class="c-code" value="${esc(c.code)}" style="width:170px"></label>
            <label class="small">Weight <input type="number" class="c-weight" value="${c.weight}" min="0" max="10" step="0.5" style="width:80px"></label>
          </div>
          ${topicEditor(c.id, c.topics)}
          <div class="row" style="margin-top:10px"><button class="primary small" data-save-course>Save course</button><span class="spacer"></span><button class="danger small" data-delete-course>Delete course…</button></div>
        </div></details>`).join('')}
      <details class="course-block"><summary><b>Add a revision course</b></summary>
        <div style="padding:10px 0 6px 18px" id="add-course">
          <div class="row" style="margin-bottom:8px"><label class="small">Name <input type="text" class="n-name"></label><label class="small">Code <input type="text" class="n-code"></label>
            <label class="small">Weight <input type="number" class="n-weight" value="2" min="0" max="10" step="0.5" style="width:80px"></label></div>
          <label class="small">Topics (one per line)<textarea class="n-topics"></textarea></label>
          <button class="primary small" data-add-course style="margin-top:8px">Add course</button>
        </div></details>
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="small" id="reset-courses">Reset courses to defaults…</button></div>
    </div>

    <div class="card" id="upcoming-settings">
      <h2>Upcoming courses</h2>
      <p class="small muted">Prerequisite topics drive the readiness score. Once you've completed a course, "graduate" it into your revision courses with a relevance weight.</p>
      ${s.upcoming.map((u) => `<details class="course-block" data-up="${esc(u.id)}">
        <summary><b>${esc(u.name)}</b><span class="muted small">${esc(u.code)} · ${u.prereqs.length} prerequisite${u.prereqs.length === 1 ? "" : "s"}</span></summary>
        <div style="padding:10px 0 6px 18px">
          <div class="row" style="margin-bottom:8px"><label class="small">Name <input type="text" class="u-name" value="${esc(u.name)}"></label>
            <label class="small">Code <input type="text" class="u-code" value="${esc(u.code)}" style="width:140px"></label></div>
          <label class="small">Description<textarea class="u-desc" style="min-height:60px">${esc(u.description || '')}</textarea></label>
          <h3 style="margin-top:10px">Topics</h3>${topicEditor(u.id, u.topics, false)}
          <h3 style="margin-top:10px">Prerequisite topics</h3>${prereqPicker(s, u.prereqs)}
          <div class="row" style="margin-top:10px"><button class="primary small" data-save-up>Save</button>
            <span class="spacer"></span>
            <label class="small">Weight <input type="number" class="g-weight" value="3" min="0" max="10" step="0.5" style="width:70px"></label>
            <button class="small" data-graduate>Graduate to revision…</button>
            <button class="danger small" data-delete-up>Delete…</button></div>
        </div></details>`).join('')}
      <details class="course-block"><summary><b>Add an upcoming course</b></summary>
        <div style="padding:10px 0 6px 18px" id="add-up">
          <div class="row" style="margin-bottom:8px"><label class="small">Name <input type="text" class="n-name"></label><label class="small">Code <input type="text" class="n-code"></label></div>
          <label class="small">Description<textarea class="n-desc" style="min-height:60px"></textarea></label>
          <label class="small">Topics (one per line)<textarea class="n-topics"></textarea></label>
          <h3 style="margin-top:8px">Prerequisite topics</h3>${prereqPicker(s, [])}
          <button class="primary small" data-add-up style="margin-top:8px">Add upcoming course</button>
        </div></details>
    </div>

    <div class="card" id="flags">
      <h2>Flagged questions <span class="badge">${flags.length}</span></h2>
      ${flags.length ? flags.map((f) => `<details class="course-block" data-flag="${esc(f.qid)}">
        <summary><span class="badge ${f.kind === 'unclear' ? 'mid' : 'bad'}">${f.kind === 'unclear' ? 'Unclear' : 'Wrong'}</span>
          <b>${esc(courseOf(s, f.courseId).name)}</b><span class="small muted">${esc(topicName(s, f.courseId, f.topicId))} · ${TYPE_SHORT[f.type] || f.type} · ${esc(f.at.slice(0, 10))}</span></summary>
        <div style="padding:8px 0 6px 18px">
          <p class="small muted">${esc(f.genId ? `Generator ${f.genId}, seed ${f.seed}` : `Bank question ${f.bankId}`)}</p>
          <div class="model flag-math"><div class="muted small">Question</div>${f.snapshot?.prompt || ''}
            ${f.snapshot?.choices ? `<ol type="A">${f.snapshot.choices.map((c) => `<li>${c}</li>`).join('')}</ol>` : ''}
            ${f.snapshot?.parts ? `<ul>${f.snapshot.parts.map((p) => `<li><b>${p.label}</b> ${p.prompt}</li>`).join('')}</ul>` : ''}
            <div style="margin-top:8px">${answerSummary(f.snapshot)}</div></div>
          ${f.snapshot?.solution ? `<details><summary class="small">Worked solution</summary><ol class="flag-math">${f.snapshot.solution.map((x) => `<li>${x}</li>`).join('')}</ol></details>` : ''}
          <label class="small">Your note<textarea class="f-note" style="min-height:50px">${esc(f.note || '')}</textarea></label>
          <div class="row" style="margin-top:6px"><button class="small" data-save-flag>Save note</button><span class="spacer"></span><button class="small" data-resolve-flag>Mark resolved (remove)</button></div>
        </div></details>`).join('') : '<p class="muted">Nothing flagged. Use “Flag as wrong/unclear” on any question.</p>'}
      ${flags.length ? '<div class="row" style="margin-top:10px"><span class="spacer"></span><button class="small" id="export-flags">Export flagged questions (JSON)</button></div>' : ''}
    </div>

    <div class="card">
      <h2>Backup</h2>
      <p class="muted">All progress is stored in this browser only${storageAvailable() ? '' : ' (<b>storage is currently unavailable</b>)'}. Export regularly to keep a backup file; importing replaces all current data.</p>
      <div class="row">
        <button class="primary" id="export">Export data (JSON)</button>
        <label class="btn" for="import-file">Import from file…</label>
        <input type="file" id="import-file" accept="application/json,.json" hidden>
        <span class="spacer"></span>
        <button class="danger" id="reset">Reset all data…</button>
      </div>
      <p class="small muted" style="margin-top:12px">${s.history.length} revision answers · ${s.preview.history.length} preview answers · ${Object.keys(s.weeks).length} week(s) · ${s.flags.length} flagged question(s)</p>
    </div>`;
  renderMath(root.querySelector('#flags'));

  const theme = root.querySelector('#theme');
  theme.value = s.settings.theme;
  theme.addEventListener('change', () => { s.settings.theme = theme.value; app.applyTheme(); app.save(); });

  // Restore open sections / scroll position after a re-render triggered by an edit below.
  if (reopen) {
    for (const id of reopen.open) root.querySelector(`details[data-course="${CSS.escape(id)}"], details[data-up="${CSS.escape(id)}"], details[data-flag="${CSS.escape(id)}"]`)?.setAttribute('open', '');
    const y = reopen.y;
    reopen = null;
    requestAnimationFrame(() => scrollTo(0, y));
  }
  const openState = () => [...root.querySelectorAll('details[open]')].map((d) => d.dataset.course || d.dataset.up || d.dataset.flag).filter(Boolean);
  // Re-render through the router: it replaces the root element, so this view's listeners are never duplicated.
  const rerender = (msg) => {
    reopen = { open: openState(), y: scrollY };
    app.save();
    if (msg) toast(msg);
    app.rerender();
  };

  root.addEventListener('click', async (e) => {
    const t = e.target;
    // ---- topic editors
    if (t.closest('[data-remove-topic]')) {
      const line = t.closest('.topic-line');
      if (confirm(`Remove topic "${line.querySelector('input').value}"? Its past answers stay in your history.`)) line.remove();
      return;
    }
    if (t.closest('[data-add-topic]')) {
      const ed = t.closest('.topic-editor'), inp = ed.querySelector('.new-topic'), name = inp.value.trim();
      if (!name) return;
      const taken = [...ed.querySelectorAll('.topic-line')].map((l) => l.dataset.id);
      const div = document.createElement('div');
      div.className = 'row topic-line'; div.dataset.id = uniqueId(name, taken); div.style.margin = '4px 0';
      div.innerHTML = `<input type="text" value="${esc(name)}" style="flex:1"><span class="badge">new</span><button class="ghost small danger" data-remove-topic>✕</button>`;
      ed.insertBefore(div, inp.parentElement);
      inp.value = '';
      return;
    }
    // ---- revision courses
    const cb = t.closest('[data-course]');
    if (t.closest('[data-save-course]') && cb) {
      const c = s.courses.find((x) => x.id === cb.dataset.course);
      c.name = cb.querySelector('.c-name').value.trim() || c.name;
      c.code = cb.querySelector('.c-code').value.trim();
      c.weight = Math.max(0, Number(cb.querySelector('.c-weight').value) || 0);
      c.topics = readTopicEditor(cb.querySelector('.topic-editor'));
      return rerender('Course saved.');
    }
    if (t.closest('[data-delete-course]') && cb) {
      const c = s.courses.find((x) => x.id === cb.dataset.course);
      if (confirm(`Delete "${c.name}" from your revision courses? Its history is kept (it will reappear if you re-add a course with id "${c.id}").`)) { removeCourse(s, c.id); rerender('Course deleted.'); }
      return;
    }
    if (t.closest('[data-add-course]')) {
      const box = root.querySelector('#add-course'), name = box.querySelector('.n-name').value.trim();
      if (!name) return alert('Please give the course a name.');
      addCourse(s, { name, code: box.querySelector('.n-code').value.trim(), weight: box.querySelector('.n-weight').value, topicsText: box.querySelector('.n-topics').value });
      return rerender('Course added. Add questions for its topics (see QUESTION_SCHEMA.md) so they can be selected.');
    }
    if (t.closest('#reset-courses')) {
      if (confirm('Reset the revision course list, topics and weights to the defaults? (History is kept; graduated courses will be removed from the list.)')) { resetCourses(s); rerender('Courses reset.'); }
      return;
    }
    // ---- upcoming courses
    const ub = t.closest('[data-up]');
    if (t.closest('[data-save-up]') && ub) {
      const u = s.upcoming.find((x) => x.id === ub.dataset.up);
      u.name = ub.querySelector('.u-name').value.trim() || u.name;
      u.code = ub.querySelector('.u-code').value.trim();
      u.description = ub.querySelector('.u-desc').value.trim();
      u.topics = readTopicEditor(ub.querySelector('.topic-editor'));
      u.prereqs = readPrereqs(ub);
      return rerender('Upcoming course saved.');
    }
    if (t.closest('[data-graduate]') && ub) {
      const u = s.upcoming.find((x) => x.id === ub.dataset.up), w = ub.querySelector('.g-weight').value;
      if (!confirm(`Graduate ${u.code} ${u.name} into your revision courses with weight ${w}? Topics with questions will start appearing in weekly sets.`)) return;
      try { graduate(s, u.id, w); rerender(`${u.name} is now a revision course.`); } catch (err) { alert(err.message); }
      return;
    }
    if (t.closest('[data-delete-up]') && ub) {
      const u = s.upcoming.find((x) => x.id === ub.dataset.up);
      if (confirm(`Delete upcoming course "${u.name}"? Its preview history is kept.`)) { removeUpcoming(s, u.id); rerender('Upcoming course deleted.'); }
      return;
    }
    if (t.closest('[data-add-up]')) {
      const box = root.querySelector('#add-up'), name = box.querySelector('.n-name').value.trim();
      if (!name) return alert('Please give the course a name.');
      addUpcoming(s, { name, code: box.querySelector('.n-code').value.trim(), description: box.querySelector('.n-desc').value.trim(), topicsText: box.querySelector('.n-topics').value, prereqs: readPrereqs(box) });
      return rerender('Upcoming course added.');
    }
    // ---- flags
    const fb = t.closest('[data-flag]');
    if (t.closest('[data-save-flag]') && fb) {
      const f = s.flags.find((x) => x.qid === fb.dataset.flag);
      f.note = fb.querySelector('.f-note').value.trim();
      return rerender('Note saved.');
    }
    if (t.closest('[data-resolve-flag]') && fb) {
      s.flags = s.flags.filter((x) => x.qid !== fb.dataset.flag);
      return rerender('Flag removed.');
    }
    if (t.closest('#export-flags')) { downloadJSON({ app: 'vision-4-revision', kind: 'flags', exportedAt: new Date().toISOString(), flags: s.flags }, `vision4revision-flags-${new Date().toISOString().slice(0, 10)}.json`); return; }
    // ---- backup
    if (t.closest('#export')) { downloadJSON(s, exportFilename()); toast('Backup downloaded.'); return; }
    if (t.closest('#reset')) {
      if (!confirm('Delete ALL progress, history, flags and course edits from this browser? Export a backup first if unsure.')) return;
      if (!confirm('Are you sure? This cannot be undone.')) return;
      app.state = defaultState();
      app.save(); app.applyTheme(); toast('All data reset.'); app.go('#/');
    }
  });

  root.querySelector('#import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const imported = validateImport(JSON.parse(await file.text()));
      if (!confirm(`Replace all current data with this backup (${imported.history.length} answers, ${Object.keys(imported.weeks).length} weeks)?`)) return;
      app.state = imported;
      app.save(); app.applyTheme(); toast('Backup imported.'); app.go('#/');
    } catch (err) {
      alert('Import failed: ' + err.message);
    } finally { e.target.value = ''; }
  });
}
