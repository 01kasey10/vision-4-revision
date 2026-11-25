// Small DOM helpers shared by the views.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderMath(el) {
  if (window.renderMathInElement) {
    window.renderMathInElement(el, {
      delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
      throwOnError: false, strict: 'ignore',
    });
  }
}

let toastTimer;
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

export const pct = (x) => `${Math.round(x * 100)}%`;
export const TYPE_LABEL = { mcq: 'Multiple choice', short: 'Short answer', long: 'Long answer' };
export const TYPE_SHORT = { mcq: 'MCQ', short: 'Short', long: 'Long' };

export function scoreClass(score) {
  if (score >= 0.75) return 'good';
  if (score > 0) return 'mid';
  return 'bad';
}
