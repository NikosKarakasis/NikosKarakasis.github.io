// Renders project cards from projects.json into #projects-grid.
// To add a project, edit projects.json only (see README).

/** Create an element with optional class and text. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Build one card. Optional fields (image, highlight, repo, demo) are simply left out when missing. */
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

  const body = el('div', 'project-body');
  body.append(el('h3', 'project-title', p.title));
  if (p.highlight) body.append(el('p', 'project-highlight', p.highlight));
  body.append(el('p', 'project-summary', p.summary));

  if (Array.isArray(p.tags) && p.tags.length) {
    const tags = el('ul', 'project-tags');
    tags.setAttribute('aria-label', 'Technologies');
    p.tags.forEach((t) => tags.append(el('li', 'tag', t)));
    body.append(tags);
  }

  const links = [['repo', 'Code'], ['demo', 'Live demo']].filter(([key]) => p[key]);
  if (links.length) {
    const row = el('div', 'project-links');
    for (const [key, label] of links) {
      const a = el('a', `project-link project-link--${key}`, label);
      a.href = p[key];
      a.target = '_blank';
      a.rel = 'noopener';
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
    container.replaceChildren(el('p', 'load-error', 'Projects could not be loaded right now. You can see them all on GitHub.'));
  }
}

const grid = document.getElementById('projects-grid');
if (grid) loadProjects(grid);
