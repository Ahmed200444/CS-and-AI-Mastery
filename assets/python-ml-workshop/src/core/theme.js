// Light/dark switch that shares the site's saved theme, so the choice follows the learner between pages.
const KEYS = ['cs-ai-mastery-theme', 'theme'];
const current = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

function save(theme) {
  try { KEYS.forEach((key) => window.localStorage.setItem(key, theme)); } catch { /* storage blocked: the theme still changes for this visit */ }
}

/** Wire the header button. Its text names the theme it switches to. */
export function initTheme(button) {
  if (!button) return;
  const paint = () => {
    const next = current() === 'dark' ? 'Light' : 'Dark';
    button.textContent = next;
    button.setAttribute('aria-label', `${next} theme`);
  };
  button.addEventListener('click', () => {
    const theme = current() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    save(theme);
    paint();
  });
  button.hidden = false;
  paint();
}
