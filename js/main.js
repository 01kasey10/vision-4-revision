// App shell: state, routing, theme. Views live in ./views/.
import { loadState, saveState, storageAvailable } from './state.js';
import { loadBanks } from './bank.js';
import { ensureWeek } from './weekly.js';
import { weekKey } from './time.js';
import { $, $$, toast } from './ui.js';
import { renderWeek } from './views/week.js';
import { renderQuestion } from './views/question.js';
import { renderSettings } from './views/settings.js';
import { renderDashboard } from './views/dashboard.js';
import { renderUpcoming, renderPreviewQuestion } from './views/upcoming.js';
import { renderPractice } from './views/practice.js';

window.__v4rStarted = true;

export const app = {
  state: loadState(),
  root: null,
  currentWeek: null,
  save() { if (!saveState(this.state)) toast('Could not save — browser storage unavailable. Use Export to keep a backup.'); },
  go(hash) { if (location.hash === hash) route(); else location.hash = hash; },
  rerender() { route(); },
  applyTheme() {
    const t = this.state.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
  },
};

function route() {
  app.currentWeek = ensureWeek(app.state);
  app.save();
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const name = parts[0] || 'week';
  const navName = { q: 'week', preview: 'upcoming', practice: 'dashboard' }[name] || name;
  $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === navName));
  // Replace the root element so listeners from the previous view are dropped.
  const fresh = app.root.cloneNode(false);
  app.root.replaceWith(fresh);
  app.root = fresh;
  window.scrollTo(0, 0);
  if (name === 'q') renderQuestion(app, fresh, { week: parts[1], set: +parts[2], item: +parts[3], slot: +parts[4] });
  else if (name === 'settings') renderSettings(app, fresh);
  else if (name === 'dashboard') renderDashboard(app, fresh);
  else if (name === 'upcoming') renderUpcoming(app, fresh);
  else if (name === 'preview') renderPreviewQuestion(app, fresh, parts[1], +parts[2]);
  else if (name === 'practice') renderPractice(app, fresh, parts[1], parts[2], parts[3] === 'new');
  else renderWeek(app, fresh);
}

async function start() {
  app.root = $('#app');
  app.applyTheme();
  $('#theme-toggle').addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark' ||
      (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    app.state.settings.theme = dark ? 'light' : 'dark';
    app.applyTheme();
    app.save();
  });
  await loadBanks();
  if (!storageAvailable()) toast('Browser storage is unavailable: progress will not persist. Use Export.');
  window.addEventListener('hashchange', route);
  // Roll over to the new week if the tab is left open across Monday 00:00 Sydney time.
  setInterval(() => { if (weekKey() !== app.currentWeek && !/^#\/(q|preview|practice)\//.test(location.hash)) route(); }, 60_000);
  route();
}

// KaTeX scripts are `defer`red and module scripts run after deferred scripts, so KaTeX is ready here.
start();
