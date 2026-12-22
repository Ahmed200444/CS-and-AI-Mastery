import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCsv } from '../../src/ml/index.js';

const csvPath = fileURLToPath(new URL('../../data/cafe_days.csv', import.meta.url));
export const cafe = parseCsv(readFileSync(csvPath, 'utf8'));
export const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
