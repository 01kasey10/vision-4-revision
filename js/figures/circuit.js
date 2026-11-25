// Minimal inline-SVG schematic toolkit. All strokes use currentColor so figures follow the theme.
// Components are drawn between two points on a horizontal or vertical line; leads fill the gap.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** "R_1 = 2 kΩ" -> SVG text with subscripts. */
function richText(s) {
  return esc(s).replace(/_\{([^}]*)\}|_(\w)/g, (_, a, b) => `<tspan baseline-shift="sub" font-size="75%">${a ?? b}</tspan>`);
}

export function text(x, y, s, anchor = 'middle', extra = '') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="middle" class="fig-text" ${extra}>${richText(s)}</text>`;
}

export function wire(...pts) {
  return `<polyline fill="none" points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
}

export const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`;
export const terminal = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="var(--bg)"/>`;

// Generic two-terminal placement: body of length `len` centred between (x1,y1) and (x2,y2).
// `draw(len)` returns SVG for the body drawn horizontally from (0,0) to (len,0).
function twoTerminal(x1, y1, x2, y2, len, draw, label, labelSide = 1) {
  const dx = x2 - x1, dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const a = (L - len) / 2;
  let out = `<g transform="translate(${x1},${y1}) rotate(${ang})">`;
  out += `<line x1="0" y1="0" x2="${a}" y2="0"/><line x1="${a + len}" y1="0" x2="${L}" y2="0"/>`;
  out += `<g transform="translate(${a},0)">${draw(len)}</g></g>`;
  if (label) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const vertical = Math.abs(dy) > Math.abs(dx);
    if (vertical) out += text(mx + labelSide * 22, my, label, labelSide > 0 ? 'start' : 'end');
    else out += text(mx, my - labelSide * 20, label);
  }
  return out;
}

export function resistor(x1, y1, x2, y2, label, side = 1) {
  return twoTerminal(x1, y1, x2, y2, 40, (len) => {
    const n = 6, w = len / n;
    let d = 'M0,0';
    for (let i = 0; i < n; i++) d += ` L${w * i + w / 4},${i % 2 ? 7 : -7} L${w * i + (3 * w) / 4},${i % 2 ? -7 : 7}`;
    d += ` L${len},0`;
    return `<path fill="none" d="${d.replace(/L(\S+),(\S+) L/g, 'L$1,$2 L')}"/>`;
  }, label, side);
}

export function capacitor(x1, y1, x2, y2, label, side = 1) {
  return twoTerminal(x1, y1, x2, y2, 12, (len) =>
    `<line x1="0" y1="0" x2="0" y2="0"/><line x1="0" y1="-12" x2="0" y2="12" stroke-width="2.5"/><line x1="${len}" y1="-12" x2="${len}" y2="12" stroke-width="2.5"/>`, label, side);
}

export function inductor(x1, y1, x2, y2, label, side = 1) {
  return twoTerminal(x1, y1, x2, y2, 40, (len) => {
    let d = 'M0,0';
    for (let i = 0; i < 4; i++) d += ` a5,5 0 0 1 10,0`;
    return `<path fill="none" d="${d}"/>`;
  }, label, side);
}

/** Voltage source: + terminal at (x2,y2). */
export function vsource(x1, y1, x2, y2, label, side = -1, ac = false) {
  return twoTerminal(x1, y1, x2, y2, 36, (len) => {
    const r = len / 2;
    const inner = ac
      ? `<path fill="none" d="M${r - 9},0 q4.5,-9 9,0 t9,0"/>`
      : `<text x="${len - 9}" y="0" text-anchor="middle" dominant-baseline="middle" class="fig-sym" transform="rotate(90 ${len - 9} 0)">+</text>` +
        `<text x="9" y="0" text-anchor="middle" dominant-baseline="middle" class="fig-sym" transform="rotate(90 9 0)">−</text>`;
    return `<circle cx="${r}" cy="0" r="${r}" fill="var(--bg)"/>${inner}`;
  }, label, side);
}

/** Current source: arrow points from (x1,y1) towards (x2,y2). */
export function isource(x1, y1, x2, y2, label, side = 1) {
  return twoTerminal(x1, y1, x2, y2, 36, (len) => {
    const r = len / 2;
    return `<circle cx="${r}" cy="0" r="${r}" fill="var(--bg)"/><line x1="${r - 10}" y1="0" x2="${r + 8}" y2="0"/><path d="M${r + 10},0 l-7,-5 v10 z" fill="currentColor"/>`;
  }, label, side);
}

/** Diode: anode at (x1,y1), cathode at (x2,y2). `zener` adds the bent cathode bar. */
export function diode(x1, y1, x2, y2, label, side = 1, zener = false) {
  return twoTerminal(x1, y1, x2, y2, 20, (len) =>
    `<path d="M0,-9 L${len - 2},0 L0,9 z" fill="var(--bg)"/>` +
    (zener ? `<path fill="none" d="M${len + 3},-12 L${len - 2},-9 L${len - 2},9 L${len - 7},12"/>` : `<line x1="${len - 2}" y1="-10" x2="${len - 2}" y2="10" stroke-width="2.2"/>`),
    label, side);
}

export function ground(x, y) {
  return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 8}"/><line x1="${x - 12}" y1="${y + 8}" x2="${x + 12}" y2="${y + 8}"/>` +
    `<line x1="${x - 7}" y1="${y + 13}" x2="${x + 7}" y2="${y + 13}"/><line x1="${x - 2.5}" y1="${y + 18}" x2="${x + 2.5}" y2="${y + 18}"/>`;
}

/** Switch between two points that closes at t = 0 (drawn open with arrow). */
export function switchClose(x1, y1, x2, y2, label = 't = 0') {
  return twoTerminal(x1, y1, x2, y2, 30, (len) =>
    `<circle cx="0" cy="0" r="2.5" fill="currentColor"/><circle cx="${len}" cy="0" r="2.5" fill="currentColor"/><line x1="0" y1="0" x2="${len - 3}" y2="-14"/>` +
    `<path fill="none" d="M${len / 2 - 6},-22 a12,12 0 0 1 12,8" /><path d="M${len / 2 + 7},-12 l-1,-7 l-5,4 z" fill="currentColor"/>`, label, 1.6);
}

/**
 * Op-amp triangle with its apex (output) at (x + 70, y). Inputs at (x, y−15) and (x, y+15).
 * `invTop` true puts the inverting (−) input on top.
 * Returns {svg, inTop:[x,y], inBot:[x,y], out:[x,y]}
 */
export function opamp(x, y, invTop = true) {
  const svg = `<path d="M${x},${y - 35} L${x},${y + 35} L${x + 70},${y} z" fill="var(--bg)"/>` +
    `<text x="${x + 10}" y="${y - 15}" class="fig-sym" dominant-baseline="middle">${invTop ? '−' : '+'}</text>` +
    `<text x="${x + 10}" y="${y + 15}" class="fig-sym" dominant-baseline="middle">${invTop ? '+' : '−'}</text>`;
  return { svg, inTop: [x, y - 15], inBot: [x, y + 15], out: [x + 70, y] };
}

/** NPN BJT symbol with base at (x,y). Returns pins {c:[..], e:[..]}. */
export function npn(x, y) {
  const bx = x + 20;
  const svg = `<line x1="${x}" y1="${y}" x2="${bx}" y2="${y}"/><line x1="${bx}" y1="${y - 16}" x2="${bx}" y2="${y + 16}" stroke-width="2.5"/>` +
    `<line x1="${bx}" y1="${y - 7}" x2="${bx + 20}" y2="${y - 22}"/><line x1="${bx}" y1="${y + 7}" x2="${bx + 20}" y2="${y + 22}"/>` +
    `<path d="M${bx + 20},${y + 22} l-9,-1.5 l4,-6 z" fill="currentColor"/>` +
    `<circle cx="${bx + 7}" cy="${y}" r="24" fill="none" stroke-width="1"/>`;
  return { svg, c: [bx + 20, y - 22], e: [bx + 20, y + 22] };
}

/** N-channel enhancement MOSFET with gate at (x,y). Returns pins {d, s}. */
export function nmos(x, y) {
  const gx = x + 18, cx = gx + 7;
  const svg = `<line x1="${x}" y1="${y}" x2="${gx}" y2="${y}"/><line x1="${gx}" y1="${y - 16}" x2="${gx}" y2="${y + 16}" stroke-width="2.2"/>` +
    `<line x1="${cx}" y1="${y - 18}" x2="${cx}" y2="${y - 8}" stroke-width="2.2"/><line x1="${cx}" y1="${y - 5}" x2="${cx}" y2="${y + 5}" stroke-width="2.2"/><line x1="${cx}" y1="${y + 8}" x2="${cx}" y2="${y + 18}" stroke-width="2.2"/>` +
    `<line x1="${cx}" y1="${y - 13}" x2="${cx + 20}" y2="${y - 13}"/><line x1="${cx + 20}" y1="${y - 13}" x2="${cx + 20}" y2="${y - 26}"/>` +
    `<line x1="${cx}" y1="${y + 13}" x2="${cx + 20}" y2="${y + 13}"/><line x1="${cx + 20}" y1="${y + 13}" x2="${cx + 20}" y2="${y + 26}"/>` +
    `<line x1="${cx}" y1="${y}" x2="${cx + 20}" y2="${y}"/><line x1="${cx + 20}" y1="${y}" x2="${cx + 20}" y2="${y + 13}"/>` +
    `<path d="M${cx + 1},${y} l8,-4 v8 z" fill="currentColor"/>`;
  return { svg, d: [cx + 20, y - 26], s: [cx + 20, y + 26] };
}

export function svg(width, height, body, title = 'Circuit diagram') {
  // Pad the viewBox so labels placed outside the drawing area (e.g. left of a source) are not clipped.
  const px = 70, py = 12;
  return `<svg class="figure" viewBox="${-px} ${-py} ${width + 2 * px} ${height + 2 * py}" width="${width + 2 * px}" height="${height + 2 * py}" role="img" aria-label="${esc(title)}" ` +
    `stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><title>${esc(title)}</title>${body}</svg>`;
}
