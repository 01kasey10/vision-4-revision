// Loads question-bank JSON files listed in data/banks/index.json. See QUESTION_SCHEMA.md.
let BANK = [];

export async function loadBanks(base = './data/banks/') {
  try {
    const idx = await (await fetch(base + 'index.json', { cache: 'no-cache' })).json();
    const files = await Promise.all(idx.files.map(async (f) => {
      try { return await (await fetch(base + f, { cache: 'no-cache' })).json(); } catch (e) { console.warn('Bank failed to load', f, e); return null; }
    }));
    BANK = files.filter(Boolean).flatMap((file) => file.questions.map((q) => ({ ...q, courseId: q.courseId || file.courseId })));
  } catch (e) {
    console.warn('No question banks loaded', e);
    BANK = [];
  }
  return BANK;
}

export const setBank = (qs) => { BANK = qs; };
export const bankFor = (courseId, topicId, type) => BANK.filter((q) => q.courseId === courseId && q.topicId === topicId && (!type || q.type === type));

/** Convert a bank entry into the runtime question shape (same as generator output). */
export function bankToQuestion(q) {
  const base = { id: `bank:${q.id}`, source: 'bank', bankId: q.id, courseId: q.courseId, topicId: q.topicId, type: q.type,
    prompt: q.prompt, figure: q.figure || '', hints: q.hints, solution: q.solution };
  if (q.type === 'mcq') return { ...base, choices: q.choices, answerIndex: q.answerIndex };
  if (q.type === 'short') return { ...base, answer: q.answer };
  return { ...base, parts: q.parts };
}
