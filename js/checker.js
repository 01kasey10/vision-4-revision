import { CONFIG } from './config.js';

/**
 * Parse a user-entered number. Accepts plain numbers, scientific notation (1.2e-3, 1.2×10^-3),
 * simple arithmetic (+ − * / ^ and parentheses) and the constants pi/π and e, plus sqrt().
 * Returns NaN if the input is not understood. No eval().
 */
export function parseNumber(input) {
  if (typeof input !== 'string') return NaN;
  let s = input.trim().toLowerCase()
    .replace(/[−–]/g, '-')        // unicode minus / en dash
    .replace(/×\s*10\s*\^/g, 'e')           // 1.2×10^-3
    .replace(/x\s*10\s*\^/g, 'e')
    .replace(/[×·]/g, '*')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/,/g, '')
    .replace(/\s+/g, '');
  if (!s) return NaN;
  let i = 0;
  const peek = () => s[i];
  function parseExpr() {
    let v = parseTerm();
    while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = parseTerm(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  function parseTerm() {
    let v = parseUnary();
    while (peek() === '*' || peek() === '/') { const op = s[i++]; const r = parseUnary(); v = op === '*' ? v * r : v / r; }
    return v;
  }
  function parseUnary() {
    if (peek() === '-') { i++; return -parseUnary(); }
    if (peek() === '+') { i++; return parseUnary(); }
    return parsePow();
  }
  function parsePow() {
    const base = parseAtom();
    if (peek() === '^') { i++; return Math.pow(base, parseUnary()); }
    return base;
  }
  function parseAtom() {
    if (peek() === '(') { i++; const v = parseExpr(); if (s[i++] !== ')') throw new Error('paren'); return v; }
    if (s.startsWith('sqrt', i)) { i += 4; return Math.sqrt(parseAtom()); }
    if (s.startsWith('pi', i)) { i += 2; return Math.PI; }
    const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
    if (m) { i += m[0].length; return parseFloat(m[0]); }
    if (peek() === 'e') { i++; return Math.E; }
    throw new Error('unexpected');
  }
  try {
    const v = parseExpr();
    return i === s.length ? v : NaN;
  } catch { return NaN; }
}

/** Numeric comparison with relative tolerance (default from config) and an absolute floor. */
export function numericMatches(user, expected, { relTol = CONFIG.checking.relTol, absTol = CONFIG.checking.absTolFloor } = {}) {
  if (!Number.isFinite(user) || !Number.isFinite(expected)) return false;
  return Math.abs(user - expected) <= Math.max(relTol * Math.abs(expected), absTol);
}

export function normaliseText(s) {
  return String(s).trim().toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, ' ').replace(/[.]$/, '');
}

/** Check a short answer. `answer` is {kind:'numeric', value, tol?, absTol?} or {kind:'text', accepted:[...]} */
export function checkShort(input, answer) {
  if (answer.kind === 'numeric') {
    const v = parseNumber(input);
    if (Number.isNaN(v)) return { ok: false, parsed: false };
    return { ok: numericMatches(v, answer.value, { relTol: answer.tol ?? CONFIG.checking.relTol, absTol: answer.absTol ?? CONFIG.checking.absTolFloor }), parsed: true };
  }
  const n = normaliseText(input);
  if (!n) return { ok: false, parsed: false };
  return { ok: answer.accepted.some((a) => normaliseText(a) === n), parsed: true };
}
