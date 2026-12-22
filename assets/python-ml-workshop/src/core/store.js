// Progress store. localStorage key "csai_pyml_workshop_v1" with an in-memory fallback.
// State is replaced, never mutated. No personal data is kept.
export const STORE_KEY = 'csai_pyml_workshop_v1';
// Rejects names that would touch an object's prototype instead of storing a value.
const KEY_RE = /^(?!(?:__proto__|constructor|prototype)$)[A-Za-z0-9:_\/-]{1,100}$/;
const ROUTE_RE = /^#\/[A-Za-z0-9\/_-]{0,100}$/;
const MAX_KEYS = 500;

const emptyState = () => ({ v: 1, done: {}, quiz: {}, labs: {}, last: null });

let state = emptyState();
let persistent = true;
const listeners = new Set();

function cleanFlags(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj).slice(0, MAX_KEYS)) {
    if (KEY_RE.test(k) && v === true) out[k] = true;
  }
  return out;
}

function cleanQuiz(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj).slice(0, MAX_KEYS)) {
    if (!KEY_RE.test(k) || !v || !Array.isArray(v.picked) || v.picked.length > 50) continue;
    const picked = v.picked.map((p) => (Number.isInteger(p) && p >= 0 && p < 20 ? p : null));
    const correct = Number.isInteger(v.correct) && v.correct >= 0 && v.correct <= 50 ? v.correct : 0;
    out[k] = { picked, correct };
  }
  return out;
}

/** Validate untrusted parsed JSON into a clean state (schema check). */
export function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return emptyState();
  const last = typeof raw.last === 'string' && ROUTE_RE.test(raw.last) ? raw.last : null;
  return { v: 1, done: cleanFlags(raw.done), quiz: cleanQuiz(raw.quiz), labs: cleanFlags(raw.labs), last };
}

function readStorage() {
  try {
    const text = window.localStorage.getItem(STORE_KEY);
    return text ? sanitize(JSON.parse(text)) : emptyState();
  } catch {
    persistent = false;
    return emptyState();
  }
}

function writeStorage() {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    persistent = false;
  }
}

function commit(next) {
  state = next;
  writeStorage();
  listeners.forEach((fn) => fn(state));
}

export function init() {
  state = readStorage();
  return state;
}
export const getState = () => state;
export const isPersistent = () => persistent;
export const isDone = (key) => state.done[key] === true;
export const labDone = (labId) => state.labs[labId] === true;
export const getQuiz = (key) => state.quiz[key] || null;
export const getLast = () => state.last;

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function markDone(key) {
  if (!KEY_RE.test(key) || state.done[key]) return;
  commit({ ...state, done: { ...state.done, [key]: true } });
}

export function markLab(labId) {
  if (!KEY_RE.test(labId) || state.labs[labId]) return;
  commit({ ...state, labs: { ...state.labs, [labId]: true } });
}

export function setQuiz(key, result) {
  if (!KEY_RE.test(key)) return;
  commit({ ...state, quiz: { ...state.quiz, [key]: result } });
}

export function clearQuiz(key) {
  const { [key]: _removed, ...rest } = state.quiz;
  commit({ ...state, quiz: rest });
}

export function setLast(route) {
  if (typeof route !== 'string' || !ROUTE_RE.test(route) || route === state.last) return;
  commit({ ...state, last: route });
}

export function reset() {
  commit(emptyState());
}
