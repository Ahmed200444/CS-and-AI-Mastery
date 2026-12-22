// Minimal CSV parser. Supports quoted fields ("a,b", "" escapes) but not newlines inside quotes.
// Numbers are parsed, empty cells become null, everything else stays a string.

function splitLine(line, lineNo) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch !== '"') cur += ch;
      else if (line[i + 1] === '"') { cur += '"'; i += 1; } else inQuotes = false;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
  }
  if (inQuotes) throw new Error(`parseCsv: unterminated quote on line ${lineNo}`);
  out.push(cur);
  return out;
}

const NUMBER_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

function parseCell(raw) {
  const s = raw.trim();
  if (s === '') return null;
  return NUMBER_RE.test(s) ? Number(s) : s;
}

/** parseCsv(text) -> { columns: string[], rows: Array<{[col]: number|string|null}> } */
export function parseCsv(text) {
  if (typeof text !== 'string') throw new TypeError('parseCsv: text must be a string');
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/).filter((l) => l.trim() !== '');
  if (lines.length === 0) throw new Error('parseCsv: input is empty');
  const columns = splitLine(lines[0], 1).map((c) => c.trim());
  if (new Set(columns).size !== columns.length) throw new Error('parseCsv: duplicate column names in header');
  const rows = lines.slice(1).map((line, i) => {
    const cells = splitLine(line, i + 2);
    if (cells.length !== columns.length) {
      throw new Error(`parseCsv: line ${i + 2} has ${cells.length} fields, expected ${columns.length}`);
    }
    const row = {};
    columns.forEach((c, j) => { row[c] = parseCell(cells[j]); });
    return Object.freeze(row);
  });
  return Object.freeze({ columns: Object.freeze(columns), rows: Object.freeze(rows) });
}
