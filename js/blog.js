// Blog: lists posts from posts.json and renders one Markdown post (post.html?slug=...).
// To write a post, add posts/<slug>.md and one entry in posts.json (see README).
import { marked } from './vendor/marked.esm.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Format "2026-12-17" as "17 Dec 2026" without timezone surprises. */
function formatDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return iso || '';
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

async function fetchPosts(url = 'posts.json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const posts = await res.json();
  if (!Array.isArray(posts)) throw new Error('posts.json must be a list');
  return posts;
}

/** Fill a <ul> with one li.post-item per post (newest first, as listed). `limit` caps the count. */
export async function loadPostList(container, limit) {
  try {
    const posts = await fetchPosts();
    const shown = limit ? posts.slice(0, limit) : posts;
    container.replaceChildren(...shown.map((p) => {
      const li = el('li', 'post-item');
      const a = el('a', 'post-link', p.title);
      a.href = `post.html?slug=${encodeURIComponent(p.slug)}`;
      const time = el('time', 'post-date', formatDate(p.date));
      time.dateTime = p.date || '';
      li.append(time, a);
      if (p.summary) li.append(el('p', 'post-summary', p.summary));
      return li;
    }));
    if (!shown.length) container.replaceChildren(el('li', 'post-empty', 'No posts yet. Check back soon.'));
  } catch (err) {
    console.warn('Could not load posts:', err);
    container.replaceChildren(el('li', 'load-error', 'Posts could not be loaded right now.'));
  }
}

function notFound(container) {
  const back = el('a', 'back-link', '← Back to all posts');
  back.href = 'blog.html';
  document.title = 'Post not found | Nikos Karakasis';
  container.replaceChildren(el('h1', null, 'Post not found'), el('p', null, "That post doesn't exist (or was moved)."), back);
}

/** Render posts/<slug>.md into the container. Only slugs listed in posts.json are fetched. */
export async function loadPost(container, slug) {
  try {
    const posts = await fetchPosts();
    const meta = posts.find((p) => p.slug === slug);
    if (!slug || !meta) return notFound(container);
    const res = await fetch(`posts/${encodeURIComponent(meta.slug)}.md`);
    if (!res.ok) return notFound(container);
    const article = el('div', 'post-content');
    article.innerHTML = marked.parse(await res.text());
    // Wide code blocks scroll sideways; make them reachable by keyboard.
    article.querySelectorAll('pre').forEach((pre) => { pre.tabIndex = 0; pre.setAttribute('aria-label', 'Code sample'); });
    const time = el('time', 'post-date', formatDate(meta.date));
    time.dateTime = meta.date || '';
    const back = el('a', 'back-link', '← All posts');
    back.href = 'blog.html';
    container.replaceChildren(time, article, back);
    document.title = `${meta.title} | Nikos Karakasis`;
  } catch (err) {
    console.warn('Could not load post:', err);
    notFound(container);
  }
}

const list = document.getElementById('posts-list');
if (list) loadPostList(list, Number(list.dataset.limit) || undefined);
const post = document.getElementById('post');
if (post) loadPost(post, new URLSearchParams(location.search).get('slug'));
