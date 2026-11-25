// Persistent app state in localStorage, plus JSON export/import.
import { CONFIG } from './config.js';
import { DEFAULT_COURSES } from './data/courses.js';
import { DEFAULT_UPCOMING } from './data/upcoming.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

export function defaultState() {
  return {
    app: 'vision-4-revision', version: CONFIG.stateVersion, createdAt: new Date().toISOString(),
    settings: { theme: 'auto' },
    courses: clone(DEFAULT_COURSES),
    upcoming: clone(DEFAULT_UPCOMING),
    upcomingInitialised: true,
    graduated: [],
    weeks: {},
    history: [],
    flags: [],
    preview: { history: [], sets: {} },
    practice: null,
  };
}

/** Fill in missing fields from older/partial states. */
export function migrate(s) {
  const d = defaultState();
  const out = { ...d, ...s };
  out.settings = { ...d.settings, ...(s.settings || {}) };
  out.preview = { ...d.preview, ...(s.preview || {}) };
  for (const k of ['weeks']) if (typeof out[k] !== 'object' || !out[k]) out[k] = {};
  for (const k of ['history', 'flags', 'courses', 'upcoming', 'graduated']) if (!Array.isArray(out[k])) out[k] = d[k];
  if (!Array.isArray(out.preview.history)) out.preview.history = [];
  if (typeof out.preview.sets !== 'object' || !out.preview.sets) out.preview.sets = {};
  // States saved before upcoming courses existed get the defaults once.
  if (!s.upcomingInitialised) { out.upcoming = d.upcoming; out.upcomingInitialised = true; }
  out.version = CONFIG.stateVersion;
  return out;
}

export function validateImport(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('File is not a JSON object.');
  if (obj.app !== 'vision-4-revision') throw new Error('This does not look like a Vision 4 Revision backup.');
  if (!Array.isArray(obj.history) || typeof obj.weeks !== 'object') throw new Error('Backup is missing history/weeks data.');
  if (typeof obj.version !== 'number' || obj.version > CONFIG.stateVersion) throw new Error('Backup is from a newer version of the app.');
  return migrate(obj);
}

function storage() {
  try { const s = globalThis.localStorage; s.setItem('__v4r_test', '1'); s.removeItem('__v4r_test'); return s; } catch { return null; }
}

export function loadState() {
  const s = storage();
  if (!s) return defaultState();
  const raw = s.getItem(CONFIG.storageKey);
  if (!raw) return defaultState();
  try { return migrate(JSON.parse(raw)); } catch (e) { console.error('Corrupt saved state; starting fresh (old copy kept under .corrupt)', e); s.setItem(CONFIG.storageKey + '.corrupt', raw); return defaultState(); }
}

export function saveState(state) {
  const s = storage();
  if (!s) return false;
  try { s.setItem(CONFIG.storageKey, JSON.stringify(state)); return true; } catch (e) { console.error('Save failed', e); return false; }
}

export const storageAvailable = () => storage() !== null;

export function exportFilename(date = new Date()) {
  return `vision4revision-backup-${date.toISOString().slice(0, 10)}.json`;
}
