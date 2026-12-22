// Fake browser storage + cache-busted module import for DOM-free logic tests.
import { pathToFileURL } from 'node:url';
import { p, exists } from './paths.mjs';

export function memoryStorage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
    _dump: () => Object.fromEntries(m),
  };
}
export function blockedStorage() {
  const boom = () => { throw new DOMException('The operation is insecure.', 'SecurityError'); };
  return { getItem: boom, setItem: boom, removeItem: boom, clear: boom, key: boom, get length() { boom(); } };
}
export function quotaStorage(initial = {}) {
  const s = memoryStorage(initial);
  s.setItem = () => { throw new DOMException('quota', 'QuotaExceededError'); };
  return s;
}

let n = 0;
/** Install `storage` as globalThis.localStorage, then import the module fresh (no module cache). */
export async function importWithStorage(relPath, storage) {
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  // store.js reads window.localStorage; give it a minimal window
  Object.defineProperty(globalThis, 'window', { value: { localStorage: storage }, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: memoryStorage(), configurable: true, writable: true });
  if (!exists(relPath)) return null;
  return import(pathToFileURL(p(relPath)).href + `?fresh=${++n}`);
}

const pick = (mod, names) => {
  for (const nm of names) {
    if (typeof mod[nm] === 'function') return mod[nm].bind(mod);
    for (const holder of [mod.store, mod.default]) if (holder && typeof holder[nm] === 'function') return holder[nm].bind(holder);
  }
  return null;
};
/** Resolve the store API by tolerated names; the exact required names are documented in QA-PLAN.md. */
export function storeApi(mod) {
  return {
    load: pick(mod, ['loadState', 'load', 'readState', 'init', 'initStore']),
    validate: pick(mod, ['validateState', 'sanitizeState', 'sanitize', 'validate', 'normalizeState', 'parseState']),
    save: pick(mod, ['saveState', 'save', 'persist', 'commit']),
    reset: pick(mod, ['resetProgress', 'reset', 'resetState', 'clearProgress']),
    get: pick(mod, ['getState', 'state', 'get', 'snapshot']),
    markDone: pick(mod, ['markDone', 'setDone', 'markBlockDone', 'toggleDone']),
  };
}
export const STORE_KEY = 'csai_pyml_workshop_v1';
export { pick };
