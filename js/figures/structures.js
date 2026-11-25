// Beam, truss and support drawing helpers (inline SVG, theme-aware).
import { text, svg } from './circuit.js';

export const arrowDown = (x, y1, y2, label) =>
  `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2 - 6}" stroke-width="2"/><path d="M${x},${y2} l-5,-9 h10 z" fill="currentColor"/>` +
  (label ? text(x, y1 - 10, label) : '');

export const pin = (x, y) => `<path d="M${x},${y} l-11,16 h22 z" fill="var(--bg)"/><line x1="${x - 16}" y1="${y + 16}" x2="${x + 16}" y2="${y + 16}"/>` +
  [0, 1, 2, 3].map((i) => `<line x1="${x - 14 + i * 8}" y1="${y + 16}" x2="${x - 18 + i * 8}" y2="${y + 22}" stroke-width="1"/>`).join('');

export const roller = (x, y) => `<path d="M${x},${y} l-11,13 h22 z" fill="var(--bg)"/><circle cx="${x - 6}" cy="${y + 16}" r="3" fill="var(--bg)"/>` +
  `<circle cx="${x + 6}" cy="${y + 16}" r="3" fill="var(--bg)"/><line x1="${x - 16}" y1="${y + 20}" x2="${x + 16}" y2="${y + 20}"/>`;

/** Horizontal dimension line with end ticks and a centred label. */
export const dim = (x1, x2, y, label) =>
  `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke-width="1"/><line x1="${x1}" y1="${y - 5}" x2="${x1}" y2="${y + 5}" stroke-width="1"/>` +
  `<line x1="${x2}" y1="${y - 5}" x2="${x2}" y2="${y + 5}" stroke-width="1"/>` + text((x1 + x2) / 2, y + 12, label);

/**
 * Simply supported beam figure.
 * @param L span (m); loads: [{type:'point', a, label}] | [{type:'udl', a, b, label}]; dims: [[a,b,label]]
 */
export function beamFigure(L, loads, dims = [], title = 'Simply supported beam') {
  const W = 460, x0 = 40, sc = (W - 80) / L, y = 90;
  const X = (m) => x0 + m * sc;
  let b = `<rect x="${x0}" y="${y - 5}" width="${L * sc}" height="10" fill="var(--surface-2)"/>` + pin(X(0), y + 5) + roller(X(L), y + 5) +
    text(X(0), y + 46, 'A') + text(X(L), y + 46, 'B');
  for (const ld of loads) {
    if (ld.type === 'point') b += arrowDown(X(ld.a), y - 55, y - 6, ld.label);
    else {
      const n = Math.max(3, Math.round((ld.b - ld.a) * sc / 28));
      for (let i = 0; i <= n; i++) b += arrowDown(X(ld.a) + ((X(ld.b) - X(ld.a)) * i) / n, y - 32, y - 6);
      b += `<line x1="${X(ld.a)}" y1="${y - 32}" x2="${X(ld.b)}" y2="${y - 32}"/>` + text((X(ld.a) + X(ld.b)) / 2, y - 44, ld.label);
    }
  }
  dims.forEach(([a, c, label], i) => { b += dim(X(a), X(c), y + 62 + i * 26, label); });
  return svg(W, y + 80 + dims.length * 26, b, title);
}
