const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const posts = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'posts.json'), 'utf8'));

test('every post in posts.json is listed on blog.html', async ({ page }) => {
  await page.goto('blog.html');
  await expect(page.locator('#posts-list li.post-item')).toHaveCount(posts.length);
  for (const p of posts) await expect(page.locator('#posts-list')).toContainText(p.title);
});

test('a post renders its Markdown as HTML', async ({ page }) => {
  expect(posts.length).toBeGreaterThan(0);
  await page.goto(`post.html?slug=${posts[0].slug}`);
  await expect(page.locator('#post h1')).toBeVisible();
  // Text outside code blocks must not contain raw Markdown headings (code comments may start with '#').
  const text = await page.locator('#post').evaluate((n) => {
    const c = n.cloneNode(true); c.querySelectorAll('pre').forEach((p) => p.remove()); return c.innerText;
  });
  expect(text).not.toMatch(/^#{1,6} /m);
});

test('unknown slug shows "Post not found" and a link back, no page error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('post.html?slug=nope');
  await expect(page.locator('#post')).toContainText('Post not found');
  await expect(page.locator('#post a[href="blog.html"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('missing slug also shows "Post not found"', async ({ page }) => {
  await page.goto('post.html');
  await expect(page.locator('#post')).toContainText('Post not found');
});

test('malformed posts.json shows a friendly message, no page error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/posts.json', (route) => route.fulfill({ contentType: 'application/json', body: '{oops' }));
  await page.goto('blog.html');
  await expect(page.locator('#posts-list .load-error')).toBeVisible();
  expect(errors).toEqual([]);
});
