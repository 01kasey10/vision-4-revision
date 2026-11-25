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

/** Hover/focus tooltips for any element with data-tip inside root (one shared tooltip element). */
export function bindTooltips(root) {
  let tip = document.getElementById('v4r-tooltip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'v4r-tooltip'; tip.className = 'tooltip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  const show = (el, x, y) => { tip.textContent = el.dataset.tip; tip.classList.add('show'); tip.style.left = `${Math.min(x + 14, innerWidth - tip.offsetWidth - 8)}px`; tip.style.top = `${y + 14}px`; };
  root.addEventListener('mousemove', (e) => { const el = e.target.closest('[data-tip]'); if (el) show(el, e.clientX, e.clientY); else tip.classList.remove('show'); });
  root.addEventListener('mouseleave', () => tip.classList.remove('show'));
}
