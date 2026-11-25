import { validateImport, exportFilename, defaultState, storageAvailable } from '../state.js';
import { esc, toast, TYPE_SHORT } from '../ui.js';
import { courseOf, topicName } from './week.js';

export function downloadJSON(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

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
      <p class="small muted" style="margin-top:12px">${s.history.length} revision answers recorded · ${Object.keys(s.weeks).length} week(s) · ${s.flags.length} flagged question(s)</p>
    </div>
    <div class="card">
      <h2>Flagged questions</h2>
      ${flags.length ? `<table><thead><tr><th>When</th><th>Question</th><th>Issue</th><th>Note</th></tr></thead><tbody>
        ${flags.map((f) => `<tr><td class="small">${esc(f.at.slice(0, 10))}</td>
          <td><b>${esc(courseOf(s, f.courseId).name)}</b> · ${esc(topicName(s, f.courseId, f.topicId))} · ${TYPE_SHORT[f.type] || f.type}<br>
          <span class="small muted">${esc(f.genId ? `generator ${f.genId}, seed ${f.seed}` : `bank ${f.bankId}`)}</span></td>
          <td>${f.kind === 'unclear' ? 'Unclear' : 'Wrong'}</td><td>${esc(f.note) || '<span class="muted">—</span>'}</td></tr>`).join('')}
        </tbody></table>` : '<p class="muted">Nothing flagged. Use “Flag as wrong/unclear” on any question.</p>'}
      <p class="small muted">Full review (with the question text and solution) arrives in build stage 3; flags are already included in exports.</p>
    </div>`;

  const theme = root.querySelector('#theme');
  theme.value = s.settings.theme;
  theme.addEventListener('change', () => { s.settings.theme = theme.value; app.applyTheme(); app.save(); });

  root.querySelector('#export').addEventListener('click', () => { downloadJSON(s, exportFilename()); toast('Backup downloaded.'); });

  root.querySelector('#import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const imported = validateImport(JSON.parse(await file.text()));
      if (!confirm(`Replace all current data with this backup (${imported.history.length} answers, ${Object.keys(imported.weeks).length} weeks)?`)) return;
      app.state = imported;
      app.save();
      app.applyTheme();
      toast('Backup imported.');
      app.go('#/');
    } catch (err) {
      alert('Import failed: ' + err.message);
    } finally { e.target.value = ''; }
  });

  root.querySelector('#reset').addEventListener('click', () => {
    if (!confirm('Delete ALL progress, history and flags from this browser? Export a backup first if unsure.')) return;
    if (!confirm('Are you sure? This cannot be undone.')) return;
    app.state = defaultState();
    app.save();
    app.applyTheme();
    toast('All data reset.');
    app.go('#/');
  });
}
