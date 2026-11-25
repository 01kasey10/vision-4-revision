// Shared helpers for generators: number formatting, unit-prefix choice, LaTeX tag.
export const L = String.raw;

/** Round to `sig` significant figures, returning a Number. */
export function sig(x, n = 3) {
  if (x === 0 || !Number.isFinite(x)) return x;
  return Number(x.toPrecision(n));
}

/** Format a number for display (LaTeX-safe). Trailing zeros trimmed; scientific notation for extremes. */
export function fmt(x, n = 3) {
  if (typeof x !== 'number') return String(x);
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e6 || ax < 1e-3) {
    const e = Math.floor(Math.log10(ax));
    let m = sig(x / 10 ** e, n);
    let ee = e;
    if (Math.abs(m) >= 10) { m = sig(m / 10, n); ee += 1; }
    return `${m}\\times 10^{${ee}}`;
  }
  const r = sig(x, n);
  // Avoid "1.2e+3"-style output from toString for numbers that are within range.
  let s = Math.abs(r) >= 1e21 ? r.toExponential() : String(r);
  if (s.includes('e')) s = r.toFixed(Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(r)))));
  return s;
}

/** Plain-text number (no LaTeX) for MCQ options and unit labels. */
export function fmtPlain(x, n = 3) {
  return fmt(x, n).replace(/\\times 10\^\{(-?\d+)\}/, '×10^$1').replace(/^-/, '−');
}

/** Engineering prefix selection for a value in base units. Returns {value, prefix, scale}. */
export function engPrefix(x) {
  const ax = Math.abs(x);
  const table = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'μ'], [1e-9, 'n'], [1e-12, 'p']];
  for (const [s, p] of table) if (ax >= s * 0.9999) return { value: x / s, prefix: p, scale: s };
  return { value: x / 1e-12, prefix: 'p', scale: 1e-12 };
}

/** Format a quantity with an engineering prefix: eng(0.0047,'F') -> "4.7 mF" (plain text). */
export function eng(x, unit, n = 3) {
  const { value, prefix } = engPrefix(x);
  return `${fmt(value, n)} ${prefix}${unit}`;
}

/** LaTeX for a quantity with unit, e.g. q(4.7,'k\\Omega') -> "4.7\\,\\mathrm{k\\Omega}" */
export function u(x, unitLatex, n = 3) {
  return `${typeof x === 'number' ? fmt(x, n) : x}\\,\\mathrm{${unitLatex}}`;
}

/** LaTeX form of an engineering quantity in base units: ue(0.0047,'A') -> "4.7\\,\\mathrm{mA}" */
export function ue(x, unit, n = 3) {
  const { value, prefix } = engPrefix(x);
  const p = prefix === 'μ' ? '\\mu ' : prefix;
  return `${fmt(value, n)}\\,\\mathrm{${p}${unit}}`;
}

export const deg = (rad) => (rad * 180) / Math.PI;
export const rad = (d) => (d * Math.PI) / 180;
export const par = (...rs) => 1 / rs.reduce((s, r) => s + 1 / r, 0);

/** Standard E12 resistor-style values in [lo, hi]. */
export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
export function e12(rng, decades = [1e3]) {
  return Number((rng.pick(E12) * rng.pick(decades)).toPrecision(2));
}

/** Format a polynomial-like linear combination of LaTeX terms with signs, e.g. terms([[3,'x^2'],[-2,'x'],[5,'']]) */
export function poly(terms) {
  let s = '';
  for (const [c, t] of terms) {
    if (c === 0) continue;
    const sign = c < 0 ? '-' : '+';
    const ac = Math.abs(c);
    const coef = t && ac === 1 ? '' : fmt(ac);
    s += s ? ` ${sign} ${coef}${t}` : `${c < 0 ? '-' : ''}${coef}${t}`;
  }
  return s || '0';
}

/** Coefficient in front of a symbol: coef(1,'x')='x', coef(-1,'x')='-x', coef(3,'x')='3x' */
export const coef = (c, t) => (c === 1 ? t : c === -1 ? `-${t}` : `${fmt(c)}${t}`);
