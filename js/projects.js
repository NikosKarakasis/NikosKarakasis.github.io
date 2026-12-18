// Renders project cards from projects.json into #projects-grid.
// To add a project, edit projects.json only (see README for every field).

/** Create an element with optional class and text (text is never parsed as HTML). */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

const TONES = ['c1', 'c2', 'ghost'];
const clampWidth = (w) => Math.min(100, Math.max(0, Number(w) || 0));

/** Horizontal bars: [{label, value, width 0-100, tone c1|c2|ghost, valueTone?}], plus an optional one-line `takeaway`. */
function barsFigure(fig) {
  const wrap = el('div', 'bars');
  for (const b of fig.bars || []) {
    const row = el('div', 'bar-row');
    const label = el('div', 'bar-label');
    label.append(el('span', null, b.label), el('b', b.valueTone === 'delta' ? 'delta' : null, b.value));
    const track = el('div', 'track');
    const fill = el('div', `fill ${TONES.includes(b.tone) ? b.tone : 'c1'}`);
    fill.style.width = `${clampWidth(b.width)}%`;
    track.append(fill);
    row.append(label, track);
    wrap.append(row);
  }
  const out = [wrap];
  if (fig.takeaway) out.push(el('p', 'finding', fig.takeaway));
  return out;
}

/** Pipeline of steps; the last step is highlighted. Optional `finding` line below. */
function flowFigure(fig) {
  const flow = el('div', 'flow');
  (fig.steps || []).forEach((s, i, all) => {
    if (i) flow.append(el('i'));
    flow.append(el('span', i === all.length - 1 ? 'hi' : null, s));
  });
  const out = [flow];
  if (fig.finding) out.push(el('div', 'finding', fig.finding));
  return out;
}

/** Bullet points with an optional illustration image. */
function pointsFigure(fig) {
  const wrap = el('div', 'pose');
  if (fig.image) {
    const img = el('img');
    img.src = fig.image;
    img.alt = '';
    wrap.append(img);
  }
  const ul = el('ul');
  (fig.points || []).forEach((p) => ul.append(el('li', null, p)));
  wrap.append(ul);
  return [wrap];
}

const FIGURES = { bars: barsFigure, flow: flowFigure, points: pointsFigure };

function figureFor(p) {
  const draw = p.figure && FIGURES[p.figure.type];
  if (!draw) return null;
  const fig = el('figure', 'fig');
  const cap = el('figcaption', 'fig-cap mono');
  cap.append(el('span', null, p.figure.caption || ''), el('span', null, p.figure.note || ''));
  fig.append(cap, ...draw(p.figure));
  return fig;
}

/** Build one card. Every field except id/title/summary is optional and simply left out when missing. */
function projectCard(p) {
  const card = el('article', 'project-card');
  card.dataset.id = p.id;

  if (p.image) {
    const img = el('img', 'project-image');
    img.src = p.image;
    img.alt = p.imageAlt || `Screenshot of ${p.title}`;
    img.loading = 'lazy';
    card.append(img);
  }
  const fig = figureFor(p);
  if (fig) card.append(fig);

  const body = el('div', 'body');
  const head = el('div');
  head.append(el('h3', null, p.title));
  if (p.kind) head.append(el('span', 'kind mono', p.kind));
  body.append(head, el('p', null, p.summary));

  if (Array.isArray(p.stats) && p.stats.length) {
    const stats = el('div', 'stats');
    for (const s of p.stats) {
      const cell = el('div');
      cell.append(el('b', s.tone === 'delta' ? 'delta' : null, s.value), el('span', null, s.label));
      stats.append(cell);
    }
    body.append(stats);
  }

  if (Array.isArray(p.tags) && p.tags.length) {
    const tags = el('ul', 'tags');
    tags.setAttribute('aria-label', 'Technologies');
    p.tags.forEach((t) => tags.append(el('li', null, t)));
    body.append(tags);
  }

  const links = [['repo', 'View the code on GitHub'], ['demo', 'Live demo']].filter(([key]) => p[key]);
  if (links.length) {
    const row = el('div', 'project-links');
    for (const [key, label] of links) {
      const a = el('a', 'repo', label);
      a.href = p[key];
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', `${label}: ${p.title}`);
      row.append(a);
    }
    body.append(row);
  }

  card.append(body);
  return card;
}

/** Replace the container's contents with one card per project. */
export function renderProjects(container, projects) {
  container.replaceChildren(...projects.map(projectCard));
  const count = document.getElementById('projects-count');
  if (count) count.textContent = `${projects.length} ${projects.length === 1 ? 'entry' : 'entries'}`;
}

/** Fetch projects.json and render it; shows a friendly message if anything fails. */
export async function loadProjects(container, url = 'projects.json') {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const projects = await res.json();
    if (!Array.isArray(projects)) throw new Error('projects.json must be a list');
    renderProjects(container, projects);
  } catch (err) {
    console.warn('Could not load projects:', err);
    const msg = el('p', 'load-error', 'Projects could not be loaded right now. ');
    const a = el('a', null, 'See them on GitHub.');
    a.href = 'https://github.com/NikosKarakasis';
    msg.append(a);
    container.replaceChildren(msg);
  }
}

const grid = document.getElementById('projects-grid');
if (grid) loadProjects(grid);
