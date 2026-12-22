import { importIfExists } from './paths.mjs';

export const MODULE_IDS = ['welcome', 'python-basics', 'numpy', 'pandas-basics', 'matplotlib', 'ml-pipeline', 'linear-regression', 'logistic', 'knn-scaling', 'compare-practice'];
export const TIMELINE_IDS = ['welcome', 'python-basics', 'numpy', 'pandas-basics', 'matplotlib', 'break', 'ml-pipeline', 'linear-regression', 'logistic', 'knn-scaling', 'compare-practice'];
export const BLOCK_TYPES = new Set(['text', 'callout', 'code', 'lab', 'diagram', 'quiz', 'exercise', 'links']);
export const REQUIRED = {
  text: ['id', 'type', 'body'],
  callout: ['id', 'type', 'tone', 'title', 'body'],
  code: ['id', 'type', 'title', 'lang', 'code'],
  lab: ['id', 'type', 'labId', 'title', 'intro', 'steps'],
  diagram: ['id', 'type', 'name', 'caption', 'alt'],
  quiz: ['id', 'type', 'questions'],
  exercise: ['id', 'type', 'prompt', 'hints', 'solution', 'selfCheck'],
  links: ['id', 'type', 'title', 'items'],
};
export const TONES = new Set(['tip', 'warn', 'why']);
export const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

let cached;
/** Returns {modules, timeline} or null when src/content/index.js is not delivered yet. */
export async function loadContent() {
  if (cached !== undefined) return cached;
  const mod = await importIfExists('src/content/index.js');
  cached = mod ? { modules: mod.modules, timeline: mod.timeline } : null;
  return cached;
}
export const moduleList = (c) => (Array.isArray(c.modules) ? c.modules : Object.values(c.modules));
export const timelineList = (c) => (Array.isArray(c.timeline) ? c.timeline : c.timeline.items || c.timeline.entries || []);

/** Collect every string value (path, value) of a block, depth-first. */
export function* strings(value, path = '') {
  if (typeof value === 'string') yield [path, value];
  else if (Array.isArray(value)) for (let i = 0; i < value.length; i++) yield* strings(value[i], `${path}[${i}]`);
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) yield* strings(v, path ? `${path}.${k}` : k);
}
