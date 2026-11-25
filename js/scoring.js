import { CONFIG } from './config.js';

const clamp = (x) => Math.max(CONFIG.scoring.minScore, Math.min(CONFIG.scoring.maxScore, x));

/**
 * Score for an MCQ or short-answer question.
 * @param {object} r {correct:boolean, attempts:number (attempts used, ≥1), hints:number, gaveUp:boolean}
 */
export function scoreSimple({ correct, attempts, hints, gaveUp }) {
  const s = CONFIG.scoring;
  if (gaveUp || !correct) return 0;
  return clamp(s.maxScore - s.hintPenalty * hints - s.attemptPenalty * (attempts - 1));
}

/**
 * Score for a multi-part long answer.
 * Each part earns a part score in [0,1]:
 *   numeric part: 1 − attemptPenalty × (extra attempts), or 0 if never correct
 *   written part: fraction of rubric points ticked
 * Question score = mean(part scores) − hintPenalty × hints, clamped; 0 if gave up.
 * @param {object} r {parts:[{kind:'numeric', correct, attempts} | {kind:'written', hit, total}], hints, gaveUp}
 */
export function scoreLong({ parts, hints, gaveUp }) {
  const s = CONFIG.scoring;
  if (gaveUp || !parts.length) return 0;
  const partScores = parts.map((p) => {
    if (p.kind === 'written') return p.total > 0 ? p.hit / p.total : 0;
    if (!p.correct) return 0;
    return Math.max(0, 1 - s.attemptPenalty * (p.attempts - 1));
  });
  const mean = partScores.reduce((a, b) => a + b, 0) / partScores.length;
  return clamp(mean - s.hintPenalty * hints);
}
