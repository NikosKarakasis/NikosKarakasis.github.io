// Site-wide checks from brief/05-the-check.md (lines 1, 5, 7, 8, 10).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { collectErrors } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const posts = JSON.parse(fs.readFileSync(path.join(ROOT, 'posts.json'), 'utf8'));
const PAGES = ['index.html', 'blog.html', 'cv.html', ...posts.map((p) => `post.html?slug=${p.slug}`)];

for (const url of PAGES) {
  test(`${url}: zero console errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });

  test(`${url}: no horizontal scroll at 375px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test(`${url}: every internal link and image resolves`, async ({ page, request, baseURL }) => {
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    const targets = await page.evaluate(() => [
      ...[...document.querySelectorAll('a[href]')].map((a) => a.href),
      ...[...document.querySelectorAll('img[src]')].map((i) => i.src),
      ...[...document.querySelectorAll('link[rel="stylesheet"], link[rel="icon"]')].map((l) => l.href),
    ]);
    const origin = new URL(baseURL).origin;
    const internal = [...new Set(targets.filter((t) => t.startsWith(origin)).map((t) => t.split('#')[0]))];
    const broken = [];
    for (const t of internal) {
      const status = (await request.get(t)).status();
      if (status !== 200) broken.push(`${status} ${t}`);
    }
    expect(broken).toEqual([]);
  });
}

test('index.html page weight (excluding project images) is under 1 MB', async ({ page }) => {
  let bytes = 0;
  page.on('response', async (res) => {
    if (res.url().includes('/assets/img/projects/')) return;
    try { bytes += (await res.body()).length; } catch { /* redirects have no body */ }
  });
  await page.goto('index.html');
  await page.waitForLoadState('networkidle');
  console.log(`index.html weight: ${bytes} bytes`);
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThan(1_000_000);
});

test('no absolute or machine-specific paths in site files', () => {
  const skip = new Set(['node_modules', 'tests', 'design', '.git', '.superpowers', 'brief', 'test-results', 'playwright-report', 'scripts', 'vendor']);
  const bad = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      if (skip.has(name)) continue;
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) { walk(full); continue; }
      if (!/\.(html|css|js|json|md)$/.test(name) || name === 'package.json' || name === 'package-lock.json') continue;
      fs.readFileSync(full, 'utf8').split('\n').forEach((line, i) => {
        if (/C:\\|\/mnt\/|\/home\/|(src|href)="\/(?!\/)|url\(\/(?!\/)/.test(line)) bad.push(`${path.relative(ROOT, full)}:${i + 1}`);
      });
    }
  };
  walk(ROOT);
  expect(bad).toEqual([]);
});
