// Year dots on the home chart. Each dot is one entry in timeline.json; pointing at it,
// focusing it or tapping it opens a popup with that year's classes, projects and milestones.
// To add a year, append an entry to timeline.json (see README).

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// The solid line in index.html is the cubic curve M0 226 C 120 222, 200 196, 260 160
// in a 600 x 230 box; dots are placed on it in % so they follow the chart when it stretches.
const P = [[0, 226], [120, 222], [200, 196], [260, 160]];
function pointOnCurve(t) {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  const x = k.reduce((s, w, i) => s + w * P[i][0], 0);
  const y = k.reduce((s, w, i) => s + w * P[i][1], 0);
  return { left: (x / 600) * 100, top: (y / 230) * 100 };
}

function section(title, items) {
  if (!Array.isArray(items) || !items.length) return [];
  const ul = el('ul');
  items.forEach((it) => ul.append(el('li', null, it)));
  return [el('h4', 'mono', title), ul];
}

export function renderTimeline(area, years) {
  const panel = area.querySelector('#yr-panel');
  const dots = years.map((y, i) => {
    const dot = el('button', 'yr-dot');
    dot.type = 'button';
    if (i === years.length - 1) dot.classList.add('is-now');
    const { left, top } = pointOnCurve((i + 1) / years.length);
    dot.style.left = `${left}%`;
    dot.style.top = `${top}%`;
    dot.setAttribute('aria-label', `${y.year}: classes and projects`);
    dot.setAttribute('aria-controls', 'yr-panel');
    dot.setAttribute('aria-expanded', 'false');
    dot.append(el('span', 'yr-label mono', y.year));
    area.append(dot);
    return dot;
  });

  let open = -1;
  let closeTimer;

  function show(i) {
    clearTimeout(closeTimer);
    const y = years[i];
    const head = el('p', 'yr-head');
    head.append(el('b', null, y.year), document.createTextNode(y.title ? ` · ${y.title}` : ''));
    panel.replaceChildren(head, ...section('Classes', y.classes), ...section('Projects', y.projects), ...section('Milestones', y.milestones));
    panel.hidden = false;
    dots.forEach((d, j) => d.setAttribute('aria-expanded', String(j === i)));
    open = i;
    place(dots[i]);
  }

  // Above the dot, centered on it, but never past the chart's left or right edge.
  function place(dot) {
    const a = area.getBoundingClientRect();
    const d = dot.getBoundingClientRect();
    const w = panel.offsetWidth;
    const cx = d.left + d.width / 2 - a.left;
    const left = Math.min(Math.max(cx - w / 2, 0), Math.max(a.width - w, 0));
    panel.style.left = `${left}px`;
    panel.style.bottom = `${a.bottom - d.top + 6}px`;
  }

  function hide() {
    panel.hidden = true;
    dots.forEach((d) => d.setAttribute('aria-expanded', 'false'));
    open = -1;
  }
  const hideSoon = () => { clearTimeout(closeTimer); closeTimer = setTimeout(hide, 150); };

  dots.forEach((dot, i) => {
    dot.addEventListener('mouseenter', () => show(i));
    dot.addEventListener('mouseleave', () => { if (document.activeElement !== dot) hideSoon(); });
    dot.addEventListener('focus', () => show(i));
    dot.addEventListener('blur', hideSoon);
    dot.addEventListener('click', () => show(i));
  });
  panel.addEventListener('mouseenter', () => clearTimeout(closeTimer));
  panel.addEventListener('mouseleave', hideSoon);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open >= 0) hide(); });
  document.addEventListener('pointerdown', (e) => {
    if (open >= 0 && !panel.contains(e.target) && !dots.some((d) => d.contains(e.target))) hide();
  });
  addEventListener('resize', () => { if (open >= 0) place(dots[open]); });
}

export async function loadTimeline(area, url = 'timeline.json') {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const years = await res.json();
    if (!Array.isArray(years)) throw new Error('timeline.json must be a list');
    renderTimeline(area, years.filter((y) => y && y.year));
  } catch (err) {
    console.warn('Could not load the timeline:', err); // the chart still shows, just without dots
  }
}

const area = document.querySelector('.plot-area');
if (area && area.querySelector('#yr-panel')) loadTimeline(area);
