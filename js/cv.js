// Fills the CV's "Projects" section from projects.json, so the CV and the site never disagree.
function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined && text !== null) n.textContent = text;
  return n;
}

async function loadCvProjects(container) {
  try {
    const res = await fetch('projects.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const projects = await res.json();
    container.replaceChildren(...projects.map((p) => {
      const item = el('div', 'cv-item');
      const head = el('div', 'cv-item-head');
      head.append(el('h3', null, p.title));
      if (p.kind) head.append(el('span', 'cv-meta', p.kind));
      item.append(head, el('p', null, p.summary));
      if (Array.isArray(p.tags) && p.tags.length) item.append(el('p', 'cv-tags', p.tags.join(' · ')));
      else if (p.tags) throw new Error(`"tags" of ${p.id} must be a list`);
      return item;
    }));
    document.documentElement.dataset.cvReady = 'true'; // the PDF script waits for this
  } catch (err) {
    console.warn('Could not load projects for the CV:', err);
    container.replaceChildren(el('p', 'load-error', 'Projects could not be loaded.'));
    document.documentElement.dataset.cvReady = 'error'; // makes `npm run cv` fail instead of printing this
  }
}

const box = document.getElementById('cv-projects');
if (box) loadCvProjects(box);
