// Chooses a concrete question for (course, topic, type) from generators and bank questions.
import { CONFIG } from './config.js';
import { generatorsFor, generate } from './generators/index.js';
import { bankFor, bankToQuestion } from './bank.js';
import { randomSeed } from './rng.js';

/** Does this topic have any content at all (so it can be selected)? */
export function hasContent(courseId, topicId) {
  return generatorsFor(courseId, topicId).length > 0 || bankFor(courseId, topicId).length > 0;
}

/** Types available for the topic. */
export function availableTypes(courseId, topicId) {
  const gens = generatorsFor(courseId, topicId);
  return CONFIG.selection.questionTypes.filter((t) => gens.length > 0 || bankFor(courseId, topicId, t).length > 0);
}

/**
 * Pick a question. Generators are preferred; bank questions are used when there is no generator
 * (or randomly mixed in when both exist). Recently seen bank questions are avoided where possible.
 * @param recentIds Set of question ids seen recently
 */
export function pickQuestion(courseId, topicId, type, recentIds = new Set(), rand = Math.random) {
  const gens = generatorsFor(courseId, topicId);
  let bank = bankFor(courseId, topicId, type);
  if (!bank.length && !gens.length) {
    // Fall back to any type the topic does have (keeps the weekly set complete).
    bank = bankFor(courseId, topicId);
  }
  const fresh = bank.filter((q) => !recentIds.has(`bank:${q.id}`));
  const bankPool = fresh.length ? fresh : bank;
  const useBank = bankPool.length && (!gens.length || rand() < bankPool.length / (bankPool.length + 3 * gens.length));
  if (useBank) return bankToQuestion(bankPool[Math.floor(rand() * bankPool.length)]);
  if (!gens.length) return null;
  const gen = gens[Math.floor(rand() * gens.length)];
  return generate(gen, type, randomSeed());
}
