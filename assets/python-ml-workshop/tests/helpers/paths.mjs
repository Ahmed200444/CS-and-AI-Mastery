import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// WORKSHOP_ROOT lets QA self-test the suite against a fixture tree; default = this repo.
export const ROOT = process.env.WORKSHOP_ROOT ? resolve(process.env.WORKSHOP_ROOT) : resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const p = (...parts) => join(ROOT, ...parts);
export const exists = (...parts) => existsSync(p(...parts));
export const read = (...parts) => readFileSync(p(...parts), 'utf8');

/** All files under a repo-relative dir matching ext (skips node_modules/dist/__pycache__). */
export function walk(rel, ext) {
  const out = [];
  const start = p(rel);
  if (!existsSync(start)) return out;
  (function rec(d) {
    for (const n of readdirSync(d)) {
      if (n === 'node_modules' || n === 'dist' || n === '__pycache__') continue;
      const f = join(d, n);
      if (statSync(f).isDirectory()) rec(f);
      else if (!ext || f.endsWith(ext)) out.push(f);
    }
  })(start);
  return out.sort();
}
export const rel = (f) => f.slice(ROOT.length + 1).replaceAll('\\', '/');

/** Import a repo module, or null if the file is missing. Throws if present but broken (fail loudly). */
export async function importIfExists(relPath, bust = '') {
  if (!existsSync(p(relPath))) return null;
  return import(pathToFileURL(p(relPath)).href + bust);
}

export const MISSING = (what) => `SKIP: ${what} does not exist yet (owner has not delivered)`;
