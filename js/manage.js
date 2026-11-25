// State operations for Settings / Upcoming courses: editing courses and topics, previews, graduation.
import { CONFIG } from './config.js';
import { pickQuestion, hasContent } from './sources.js';
import { newSlot } from './engine.js';
import { DEFAULT_COURSES } from './data/courses.js';
import { recentQuestionIds } from './weekly.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

export function slugify(name) {
  return String(name).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 40) || 'item';
}

/** A slug for `name` that is not in `taken` (adds -2, -3, … if needed). */
export function uniqueId(name, taken) {
  const base = slugify(name);
  let id = base, n = 2;
  while (taken.includes(id)) id = `${base}-${n++}`;
  return id;
}

/** Parse "one topic per line" text into [{id, name}], keeping ids of names that already exist. */
export function parseTopics(text, existing = []) {
  const names = String(text).split('\n').map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const name of names) {
    const old = existing.find((t) => t.name === name);
    out.push(old ? { ...old } : { id: uniqueId(name, [...existing.map((t) => t.id), ...out.map((t) => t.id)]), name });
  }
  return out;
}

// ---------------------------------------------------------------- revision courses
export function addCourse(state, { name, code, weight = 1, topicsText = '' }) {
  const id = uniqueId(code || name, [...state.courses.map((c) => c.id), ...state.upcoming.map((u) => u.id)]);
  const course = { id, code: code || '', name, weight: Number(weight) || 0, topics: parseTopics(topicsText) };
  state.courses.push(course);
  return course;
}

export function updateCourse(state, id, { name, code, weight, topicsText }) {
  const c = state.courses.find((x) => x.id === id);
  if (!c) throw new Error('Unknown course');
  if (name !== undefined) c.name = name;
  if (code !== undefined) c.code = code;
  if (weight !== undefined) c.weight = Math.max(0, Number(weight) || 0);
  if (topicsText !== undefined) c.topics = parseTopics(topicsText, c.topics);
  return c;
}

export function removeCourse(state, id) {
  state.courses = state.courses.filter((c) => c.id !== id);
}

export function resetCourses(state) {
  state.courses = clone(DEFAULT_COURSES);
}

// ---------------------------------------------------------------- upcoming courses
export function addUpcoming(state, { name, code, description = '', topicsText = '', prereqs = [] }) {
  const id = uniqueId(code || name, [...state.courses.map((c) => c.id), ...state.upcoming.map((u) => u.id)]);
  const u = { id, code: code || '', name, description, topics: parseTopics(topicsText), previewTopics: [], prereqs };
  state.upcoming.push(u);
  return u;
}

export function updateUpcoming(state, id, { name, code, description, topicsText, prereqs }) {
  const u = state.upcoming.find((x) => x.id === id);
  if (!u) throw new Error('Unknown upcoming course');
  if (name !== undefined) u.name = name;
  if (code !== undefined) u.code = code;
  if (description !== undefined) u.description = description;
  if (topicsText !== undefined) u.topics = parseTopics(topicsText, u.topics);
  if (prereqs !== undefined) u.prereqs = prereqs;
  return u;
}

export function removeUpcoming(state, id) {
  state.upcoming = state.upcoming.filter((u) => u.id !== id);
}

/** Move a completed upcoming course into the revision course list with the given relevance weight. */
export function graduate(state, id, weight) {
  const u = state.upcoming.find((x) => x.id === id);
  if (!u) throw new Error('Unknown upcoming course');
  const w = Number(weight);
  if (!(w >= 0)) throw new Error('Weight must be a number ≥ 0');
  const courseId = state.courses.some((c) => c.id === u.id) ? uniqueId(u.id, state.courses.map((c) => c.id)) : u.id;
  const course = { id: courseId, code: u.code, name: u.name, weight: w, topics: clone(u.topics) };
  state.courses.push(course);
  state.upcoming = state.upcoming.filter((x) => x.id !== id);
  state.graduated = [...(state.graduated || []), { id: u.id, code: u.code, name: u.name, graduatedAt: new Date().toISOString() }];
  return course;
}

/** Topics of an upcoming course that have preview content. */
export function previewTopics(u) {
  return u.topics.filter((t) => hasContent(u.id, t.id));
}

/** Build a preview set: up to one question per preview topic, rotating through mcq / short / long. */
export function makePreviewSet(state, u, rand = Math.random) {
  const topics = previewTopics(u);
  if (!topics.length) return null;
  const types = CONFIG.selection.questionTypes;
  const recent = recentQuestionIds(state);
  const start = Math.floor(rand() * types.length);
  const slots = [];
  const n = Math.max(3, topics.length >= 3 ? 3 : topics.length);
  for (let i = 0; i < n; i++) {
    const t = topics[i % topics.length];
    const q = pickQuestion(u.id, t.id, types[(start + i) % types.length], recent, rand);
    if (q) { recent.add(q.id); slots.push(newSlot(q)); }
  }
  const set = { createdAt: new Date().toISOString(), slots };
  state.preview.sets = state.preview.sets || {};
  state.preview.sets[u.id] = set;
  return set;
}
