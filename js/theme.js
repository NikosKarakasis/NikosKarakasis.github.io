// Theme toggle: flips <html data-theme> and remembers the choice in localStorage("theme").
// The initial theme is set by a tiny inline script in each page's <head> (avoids a flash).
const root = document.documentElement;
const btn = document.getElementById('theme-toggle');

function sync() {
  const dark = root.dataset.theme === 'dark';
  const label = btn.querySelector('.label');
  if (label) label.textContent = dark ? 'light' : 'dark';
  btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
}

if (btn) {
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch { /* private mode: theme just won't persist */ }
    sync();
  });
  sync();
}
