import { CONFIG } from '../config.js';
import { courseStats, topicRows, weakestTopics, weeklyCounts, overall } from '../stats.js';
import { streak } from '../weekly.js';
import { formatWeek } from '../time.js';
import { esc, pct, bindTooltips } from '../ui.js';

const fmtPct = (x) => (x === null || x === undefined ? '—' : pct(x));

/** Grouped horizontal bars: recent (series 1) and lifetime (series 2) accuracy per course. */
function courseChart(rows) {
  const W = 640, rowH = 34, top = 6, left = 210, right = 54, barH = 11, gap = 2;
  const H = top + rows.length * rowH + 22;
  const x = (v) => left + v * (W - left - right);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Accuracy per course: recent versus lifetime">`;
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    s += `<line class="gridline" x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${H - 20}"/><text x="${x(t)}" y="${H - 6}" text-anchor="middle">${t * 100}%</text>`;
  }
  rows.forEach((r, i) => {
    const y = top + i * rowH + 4;
    s += `<text class="lbl" x="${left - 10}" y="${y + barH + 1}" text-anchor="end">${esc(r.name)}</text>`;
    if (!r.count) { s += `<text x="${left + 4}" y="${y + barH + 1}">no answers yet</text>`; return; }
    const bars = [['recent', r.recent, 'var(--series-1)', y], ['lifetime', r.lifetime, 'var(--series-2)', y + barH + gap]];
    for (const [k, v, col, yy] of bars) {
      const w = Math.max(2, x(v) - left);
      const tip = `${esc(r.name)} — ${k}: ${pct(v)} (${r.count} answer${r.count === 1 ? '' : 's'})`;
      s += `<path class="bar" data-tip="${tip}" fill="${col}" d="M${left},${yy} h${w - 3} a3,3 0 0 1 3,3 v${barH - 6} a3,3 0 0 1 -3,3 h${-(w - 3)} z"/>`;
      s += `<text class="val" x="${left + w + 5}" y="${yy + barH - 1.5}">${pct(v)}</text>`;
    }
  });
  return s + '</svg>';
}

/** Weekly answered counts (last 12 weeks) with the weekly minimum as a dashed reference line. */
function weeklyChart(data) {
  const W = 640, H = 200, left = 34, right = 10, top = 14, bottom = 30;
  const maxV = Math.max(CONFIG.week.minimumQuestions + 3, ...data.map((d) => d.count));
  const bw = (W - left - right) / data.length;
  const y = (v) => top + (1 - v / maxV) * (H - top - bottom);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Questions answered per week">`;
  const step = maxV > 30 ? 10 : 5;
  for (let v = 0; v <= maxV; v += step) s += `<line class="gridline" x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}"/><text x="${left - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  data.forEach((d, i) => {
    const x0 = left + i * bw + bw * 0.18, w = bw * 0.64, h = y(0) - y(d.count);
    const tip = `Week of ${esc(formatWeek(d.week))}: ${d.count} answered (minimum ${d.minimum})`;
    if (d.count > 0) s += `<path class="bar" data-tip="${tip}" fill="var(--series-1)" d="M${x0},${y(0)} v${-(h - 4)} a4,4 0 0 1 4,-4 h${w - 8} a4,4 0 0 1 4,4 v${h - 4} z"/>`;
    s += `<rect class="hit" data-tip="${tip}" x="${left + i * bw}" y="${top}" width="${bw}" height="${H - top - bottom}"/>`;
    const [, m, dd] = d.week.split('-');
    s += `<text x="${x0 + w / 2}" y="${H - 12}" text-anchor="middle">${+dd}/${+m}</text>`;
  });
  const last = data[data.length - 1];
  s += `<text class="val" x="${left + (data.length - 1) * bw + bw / 2}" y="${y(last.count) - 5}" text-anchor="middle">${last.count}</text>`;
  const ym = y(last.minimum);
  s += `<line x1="${left}" x2="${W - right}" y1="${ym}" y2="${ym}" stroke="var(--text)" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.7"/>`;
  s += `<text class="lbl" x="${W - right}" y="${ym - 5}" text-anchor="end">weekly minimum</text>`;
  return s + '</svg>';
}

function badge(v) {
  if (v === null) return '<span class="badge">—</span>';
  return `<span class="badge ${v >= 0.75 ? 'good' : v >= 0.5 ? 'mid' : 'bad'}">${pct(v)}</span>`;
}

export function renderDashboard(app, root) {
  const s = app.state;
  const o = overall(s), cs = courseStats(s), rows = topicRows(s), weak = weakestTopics(s, 5), wk = weeklyCounts(s, app.currentWeek, 12);
  const st = streak(s, app.currentWeek);

  let h = `<h1>Dashboard</h1>
  <div class="grid-4" style="margin-bottom:18px">
    <div class="card stat"><span class="v">${o.count}</span><span class="l">revision questions answered</span></div>
    <div class="card stat"><span class="v">${fmtPct(o.lifetime)}</span><span class="l">lifetime accuracy</span></div>
    <div class="card stat"><span class="v">${fmtPct(o.recent)}</span><span class="l">accuracy, last ${CONFIG.selection.recentWindow * 3} answers</span></div>
    <div class="card stat"><span class="v">${st}</span><span class="l">week streak</span></div>
  </div>
  <div class="two-col">
    <div class="card"><h2>Accuracy by course</h2>
      <div class="legend"><span><i style="background:var(--series-1)"></i>Recent (last ${CONFIG.selection.recentWindow})</span><span><i style="background:var(--series-2)"></i>Lifetime</span></div>
      ${courseChart(cs)}</div>
    <div class="card"><h2>Weakest topics</h2>
      ${weak.length ? `<table><thead><tr><th>Topic</th><th class="num">Recent</th><th></th></tr></thead><tbody>${weak.map((r) => `<tr>
        <td><b>${esc(r.topicName)}</b><br><span class="small muted">${esc(r.courseName)} · ${r.count} answered</span></td><td class="num">${badge(r.recent)}</td>
        <td><button class="small" data-practice="${r.courseId}/${r.topicId}">Practise</button></td></tr>`).join('')}</tbody></table>`
      : '<p class="muted">Answer some questions to see your weakest topics here.</p>'}
      <p class="small muted" style="margin-top:10px">Weaker topics are automatically picked more often: weight = course weight × (1 + ${CONFIG.selection.accuracyBoost} × (1 − recent accuracy)).</p>
    </div>
  </div>
  <div class="card"><h2>Questions answered per week</h2>${weeklyChart(wk)}</div>
  <div class="card"><h2>All topics</h2>
    <p class="small muted">"Pick chance" is the probability the topic is the first topic chosen for a new set, given current weights and accuracy.</p>`;
  for (const c of cs) {
    const tr = rows.filter((r) => r.courseId === c.id);
    h += `<details class="course-block"><summary><b>${esc(c.name)}</b><span class="muted small">${esc(c.code)} · weight ${c.weight} · ${c.count} answered</span>
      <span class="spacer"></span>${badge(c.recent)}</summary>
      <table style="margin-top:6px"><thead><tr><th>Topic</th><th class="num">Answered</th><th class="num">Lifetime</th><th class="num">Recent</th><th class="num">Selection weight</th><th class="num">Pick chance</th><th></th></tr></thead><tbody>
      ${tr.map((r) => `<tr><td>${esc(r.topicName)}${r.content ? '' : ' <span class="badge">no questions</span>'}</td><td class="num">${r.count}</td>
        <td class="num">${r.lifetime === null ? '—' : `<span class="meter"><span style="width:${r.lifetime * 100}%"></span></span>${pct(r.lifetime)}`}</td>
        <td class="num">${fmtPct(r.recent)}</td><td class="num">${r.weight ? r.weight.toFixed(2) : '—'}</td><td class="num">${r.probability ? (r.probability * 100).toFixed(1) + '%' : '—'}</td>
        <td>${r.content ? `<button class="ghost small" data-practice="${r.courseId}/${r.topicId}">Practise</button>` : ''}</td></tr>`).join('')}
      </tbody></table></details>`;
  }
  h += `</div>`;
  root.innerHTML = h;
  bindTooltips(root);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-practice]');
    if (b) app.go(`#/practice/${b.dataset.practice}/new`);
  });
}
