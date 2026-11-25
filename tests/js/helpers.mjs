import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const katex = require('../../vendor/katex/katex.min.js');

/** Extract math segments delimited by $$…$$ or $…$ from a string. Throws on unbalanced delimiters. */
export function mathSegments(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    if (s.startsWith('$$', i)) {
      const j = s.indexOf('$$', i + 2);
      if (j < 0) throw new Error('Unbalanced $$ in: ' + s);
      out.push({ tex: s.slice(i + 2, j), display: true }); i = j + 2;
    } else if (s[i] === '$') {
      const j = s.indexOf('$', i + 1);
      if (j < 0) throw new Error('Unbalanced $ in: ' + s);
      out.push({ tex: s.slice(i + 1, j), display: false }); i = j + 1;
    } else i++;
  }
  return out;
}

/** All display strings of a question (prompt, choices, parts, hints, solution). */
export function questionStrings(q) {
  const s = [q.prompt, ...(q.hints || []), ...(q.solution || [])];
  if (q.choices) s.push(...q.choices);
  if (q.parts) for (const p of q.parts) { s.push(p.prompt); if (p.model) s.push(p.model); if (p.rubric) s.push(...p.rubric); }
  return s;
}

export function renderAll(q) {
  for (const str of questionStrings(q)) {
    for (const seg of mathSegments(str)) {
      katex.renderToString(seg.tex, { throwOnError: true, displayMode: seg.display, strict: 'ignore' });
    }
  }
}
