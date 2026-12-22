// Code blocks: tiny Python highlighter (DOM nodes only), Copy button with a textarea-free fallback.
import { el, inline } from './dom.js';
import { runPanel } from './runner.js';

const KEYWORDS = 'and|as|assert|break|class|continue|def|del|elif|else|except|False|finally|for|from|if|import|in|is|lambda|None|not|or|pass|raise|return|True|try|while|with|yield';
const TOKEN_RE = new RegExp(`(#[^\\n]*)|("""[\\s\\S]*?"""|"[^"\\n]*"|'[^'\\n]*')|\\b(${KEYWORDS})\\b|\\b(\\d+(?:\\.\\d+)?)\\b`, 'g');
const CLASS_OF = ['tok-comment', 'tok-string', 'tok-keyword', 'tok-number'];
const COPY_RESET_MS = 2000;

/** Turn source text into a DocumentFragment of text and <span class="tok-*"> nodes. */
export function highlight(source) {
  const frag = document.createDocumentFragment();
  let last = 0;
  for (const m of source.matchAll(TOKEN_RE)) {
    if (m.index > last) frag.append(source.slice(last, m.index));
    const group = [m[1], m[2], m[3], m[4]].findIndex((g) => g !== undefined);
    frag.append(el('span', { class: CLASS_OF[group], text: m[0] }));
    last = m.index + m[0].length;
  }
  if (last < source.length) frag.append(source.slice(last));
  return frag;
}

function selectContents(node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

async function copyText(codeNode, text, announce) {
  try {
    if (!navigator.clipboard || !window.isSecureContext) throw new Error('clipboard unavailable');
    await navigator.clipboard.writeText(text);
    return 'Copied';
  } catch {
    selectContents(codeNode);
    announce('Copy is not available here. The code is selected: press Ctrl+C (or Cmd+C) to copy it.');
    return 'Selected: press Ctrl+C';
  }
}

/** A <pre><code> with a Copy button. Used by code blocks and exercises. */
export function codeBox(source, { announce, label = 'Python code', lang = 'python' } = {}) {
  const code = el('code', { class: `lang-${lang}` });
  code.append(lang === 'python' ? highlight(source) : source);
  const pre = el('pre', { class: 'code-pre', tabindex: '0', role: 'region', 'aria-label': label }, code);
  const status = el('span', { class: 'copy-status', 'aria-hidden': 'true' });
  let timer = null;
  const button = el('button', {
    type: 'button',
    class: 'btn btn-small',
    onclick: async () => {
      status.textContent = await copyText(code, source, announce);
      if (status.textContent === 'Copied') announce('Code copied to the clipboard.');
      clearTimeout(timer);
      timer = setTimeout(() => { status.textContent = ''; }, COPY_RESET_MS);
    },
  }, 'Copy', el('span', { class: 'sr-only', text: ` ${label}` }));
  return el('div', { class: 'code-box' }, el('div', { class: 'code-tools' }, button, status), pre);
}

/** Full code block: heading (passed in), box, how-to-run note, captured output. */
export function renderCode(block, { head, announce, loadCsv }) {
  const label = block.title ? `${block.title} (${block.lang || 'python'})` : 'Python code';
  return el('div', { class: 'code-block' },
    head,
    codeBox(block.code || '', { announce, label, lang: block.lang || 'python' }),
    block.run && loadCsv ? runPanel(block.code || '', { announce, loadCsv, label: block.title || 'Python code' }) : null,
    block.note ? el('p', { class: 'code-note' }, el('strong', { text: 'How to run: ' }), inline(block.note)) : null,
    block.output ? el('div', { class: 'code-output' },
      el('p', { class: 'code-output-label', text: 'Output captured by running this code in Python' }),
      el('pre', { class: 'code-pre', tabindex: '0', role: 'region', 'aria-label': 'Captured output' }, el('code', { text: block.output }))) : null);
}
