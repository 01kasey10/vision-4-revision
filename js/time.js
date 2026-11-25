import { CONFIG } from './config.js';

// Returns {y, m, d, wd} for the given instant in the configured time zone (wd: 0=Mon … 6=Sun).
function zonedParts(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday);
  return { y: +parts.year, m: +parts.month, d: +parts.day, wd };
}

const iso = (dt) => dt.toISOString().slice(0, 10);

/** Week key = the local (Sydney) date of the Monday starting the week, e.g. "2026-11-23". */
export function weekKey(date = new Date(), timeZone = CONFIG.week.timeZone) {
  const { y, m, d, wd } = zonedParts(date, timeZone);
  const monday = new Date(Date.UTC(y, m - 1, d - wd));
  return iso(monday);
}

export function shiftWeek(key, deltaWeeks) {
  const [y, m, d] = key.split('-').map(Number);
  return iso(new Date(Date.UTC(y, m - 1, d + 7 * deltaWeeks)));
}

export function formatWeek(key) {
  const [y, m, d] = key.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  const end = new Date(Date.UTC(y, m - 1, d + 6));
  const f = (dt) => dt.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${f(start)} – ${f(end)} ${end.getUTCFullYear()}`;
}
