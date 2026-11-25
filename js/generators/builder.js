// Turns a generator "scenario" into a concrete question of a requested type.
//
// A scenario is { params, intro, figure?, concept, quantities, mcq, short, long, written? } where
//   quantities[key] = {
//     label:  noun phrase used in the question ("the current through $R_2$")
//     kind:   'numeric' (default) | 'choice' | 'text'
//     value:  numeric answer in display units        (numeric)
//     unit:   display unit, plain text ("mA", "Ω", "°", "")
//     tol, absTol: optional tolerance overrides
//     options, correct: option strings + correct index (choice; MCQ only)
//     accepted: accepted strings (text; short answer)
//     method: hint-2 text (method / first step)
//     working: hint-3 text (near-complete working)
//     steps: worked-solution lines (HTML + KaTeX)
//     distractors: plausible wrong values (numeric MCQs)
//   }
//   mcq / short: quantity key used for that type; long: array of quantity keys (2–4 parts);
//   written: optional { prompt, model, rubric:[...] } appended as the last long-answer part.
//   ask: optional {mcq?, short?, long?} custom prompt lead-ins overriding the default "Find …".
//   intro: string, or {mcq, short, long} when the context differs per question type.
import { CONFIG } from '../config.js';
import { fmt } from './util.js';

const LABELS = ['(a)', '(b)', '(c)', '(d)', '(e)', '(f)'];

function numericOption(v, unit) {
  return `$${fmt(v)}$${unit ? ' ' + unit : ''}`;
}

/** Choose 3 distractors that differ from the answer and each other by at least the configured gap. */
export function pickDistractors(correct, candidates, rng, n = 3) {
  const gap = CONFIG.checking.mcqDistractorMinGap;
  const chosen = [];
  const far = (a, b) => Math.abs(a - b) > gap * Math.max(Math.abs(a), Math.abs(b), 1e-12);
  const ok = (v) => Number.isFinite(v) && far(v, correct) && chosen.every((c) => far(v, c)) &&
    fmt(v) !== fmt(correct) && chosen.every((c) => fmt(c) !== fmt(v));
  for (const v of candidates) { if (chosen.length >= n) break; if (ok(v)) chosen.push(v); }
  const fallbacks = rng.shuffle([2, 0.5, 1.5, 0.75, 1.25, 3, 1 / 3, 0.8, 1.2, 10, 0.1]);
  for (const f of fallbacks) { if (chosen.length >= n) break; const v = correct === 0 ? f : correct * f; if (ok(v)) chosen.push(v); }
  return chosen;
}

function hintsFor(scen, keys) {
  const qs = keys.map((k) => scen.quantities[k]);
  const multi = keys.length > 1;
  const join = (field) => qs.map((q, i) => (multi ? `<b>${LABELS[i]}</b> ` : '') + q[field]).join('<br>');
  return [scen.concept, join('method'), join('working')];
}

function solutionFor(scen, keys, written) {
  const multi = keys.length > 1 || written;
  const out = [];
  keys.forEach((k, i) => {
    const q = scen.quantities[k];
    if (multi) out.push(`<b>${LABELS[i]}</b> ${capitalise(q.label)}`);
    out.push(...q.steps);
  });
  if (written) {
    out.push(`<b>${LABELS[keys.length]}</b> Model answer`);
    out.push(written.model);
  }
  return out;
}

const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function answerObj(q) {
  if (q.kind === 'text') return { kind: 'text', accepted: q.accepted };
  return { kind: 'numeric', value: q.value, unit: q.unit || '', tol: q.tol ?? CONFIG.checking.relTol, absTol: q.absTol ?? CONFIG.checking.absTolFloor };
}

/** Human-readable final answer for a quantity. */
export function answerText(q) {
  if (q.kind === 'choice') return q.options[q.correct];
  if (q.kind === 'text') return q.accepted[0];
  return `$${fmt(q.value, 4)}$${q.unit ? ' ' + q.unit : ''}`;
}

export function build(gen, scen, type, seed, rng) {
  const base = {
    id: `${gen.id}:${type}:${seed}`,
    source: 'gen', genId: gen.id, seed, courseId: gen.course, topicId: gen.topic, type,
    figure: scen.figure || '',
  };
  const ask = scen.ask || {};
  const intro = typeof scen.intro === 'object' ? scen.intro[type] || '' : scen.intro;
  if (type === 'mcq') {
    const q = scen.quantities[scen.mcq];
    let choices, answerIndex;
    if (q.kind === 'choice') {
      const order = rng.shuffle(q.options.map((_, i) => i));
      choices = order.map((i) => q.options[i]);
      answerIndex = order.indexOf(q.correct);
    } else {
      const ds = pickDistractors(q.value, q.distractors || [], rng);
      const vals = rng.shuffle([q.value, ...ds]);
      choices = vals.map((v) => numericOption(v, q.unit));
      answerIndex = vals.indexOf(q.value);
    }
    return {
      ...base,
      prompt: `${intro} ${ask.mcq || q.question || `Which of the following is ${q.label}?`}`,
      choices, answerIndex,
      hints: hintsFor(scen, [scen.mcq]),
      solution: [...solutionFor(scen, [scen.mcq]), `<b>Answer:</b> ${answerText(q)}`],
    };
  }
  if (type === 'short') {
    const q = scen.quantities[scen.short];
    const unitNote = q.kind === 'numeric' || !q.kind ? (q.unit ? ` Give your answer in ${q.unit}.` : '') : '';
    return {
      ...base,
      prompt: `${intro} ${ask.short || `Find ${q.label}.`}${unitNote}`,
      answer: answerObj(q),
      hints: hintsFor(scen, [scen.short]),
      solution: [...solutionFor(scen, [scen.short]), `<b>Answer:</b> ${answerText(q)}`],
    };
  }
  // long
  const keys = scen.long;
  const parts = keys.map((k, i) => {
    const q = scen.quantities[k];
    return {
      label: LABELS[i], kind: 'numeric',
      prompt: `${capitalise(q.prompt || `find ${q.label}`)}.`,
      answer: answerObj(q),
    };
  });
  if (scen.written) {
    parts.push({ label: LABELS[keys.length], kind: 'written', prompt: scen.written.prompt, model: scen.written.model, rubric: scen.written.rubric });
  }
  const hints = hintsFor(scen, keys);
  if (scen.written?.hint) hints[1] += `<br><b>${LABELS[keys.length]}</b> ${scen.written.hint}`;
  return {
    ...base,
    prompt: `${intro}${ask.long ? ' ' + ask.long : ''}`,
    parts,
    hints,
    solution: solutionFor(scen, keys, scen.written),
  };
}
