// Bridge to the site's shared Python runner (window.CSAIPythonRunner). This file never starts a second runtime.
import { el } from './dom.js';

const DATA_PATH = 'data/cafe_days.csv';
const PLOT_MARK = 'PMW_PLOT:';

const shared = () => (typeof window === 'undefined' ? null : window.CSAIPythonRunner || null);
export const runnerAvailable = () => Boolean(shared()?.runSource) && window.crossOriginIsolated === true;

/** Python that puts the workshop CSV where the snippets expect it and clears plots from an earlier run. */
export function setupSource(csvText) {
  return [
    'import os, glob, warnings',
    // Older pandas prints an install notice about pyarrow on first import; it is noise for learners.
    "warnings.filterwarnings('ignore', message=r'\\s*Pyarrow will become')",
    "os.environ['MPLBACKEND'] = 'agg'",
    "os.makedirs('data', exist_ok=True)",
    `with open('${DATA_PATH}', 'w', encoding='utf-8') as f:`,
    `    _ = f.write(${JSON.stringify(csvText)})`,
    "for p in glob.glob('**/*.png', recursive=True):",
    '    os.remove(p)',
  ].join('\n');
}

const PLOT_SOURCE = [
  'import base64, glob',
  "for p in sorted(glob.glob('**/*.png', recursive=True))[:1]:",
  `    print('${PLOT_MARK}' + base64.b64encode(open(p, 'rb').read()).decode())`,
].join('\n');

/** Extract a safe data: URL from the plot step's output, or null. */
export function plotUrl(text) {
  const m = new RegExp(`${PLOT_MARK}([A-Za-z0-9+/=]+)`).exec(String(text || ''));
  return m ? `data:image/png;base64,${m[1]}` : null;
}

const SETUP_FAILED = 'The Python runner could not start here. Copy the code and run it on your own computer instead.';

/** Run + status + output area for one code block. */
export function runPanel(source, { announce, loadCsv, label }) {
  const status = el('span', { class: 'run-status', 'aria-live': 'off' });
  const terminal = el('div', { class: 'run-terminal' });
  const picture = el('div', { class: 'run-picture' });
  const button = el('button', { type: 'button', class: 'btn btn-small btn-primary' }, 'Run code', el('span', { class: 'sr-only', text: `: ${label}` }));
  const say = (msg) => { status.textContent = msg; announce(msg); };
  const run = async () => {
    if (!runnerAvailable()) { say(SETUP_FAILED); return; }
    button.disabled = true;
    terminal.replaceChildren();
    picture.replaceChildren();
    say('Starting Python. The first run downloads the libraries and can take a while.');
    try {
      const runner = shared();
      const setup = await runner.runSource(setupSource(await loadCsv()), {});
      if (setup.error) throw new Error('setup failed');
      const result = await runner.runSource(source, { outputElement: terminal, trigger: button });
      if (result.cancelled) { say('Run cancelled.'); return; }
      if (!result.error && source.includes('savefig')) {
        const url = plotUrl((await runner.runSource(PLOT_SOURCE, {})).text);
        if (url) picture.append(el('img', { class: 'run-image', src: url, alt: `Plot drawn by: ${label}` }));
      }
      say(result.error ? 'Python stopped with an error. Read the last line of the output first.' : 'Finished.');
    } catch {
      say(SETUP_FAILED);
    } finally {
      button.disabled = false;
    }
  };
  button.addEventListener('click', run);
  return el('div', { class: 'run-panel' }, el('div', { class: 'run-row' }, button, status), terminal, picture);
}
