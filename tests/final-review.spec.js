// Regression tests for the final whole-branch review findings.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const projects = JSON.parse(fs.readFileSync(path.join(ROOT, 'projects.json'), 'utf8'));

test('.nojekyll exists so GitHub Pages serves posts/*.md as-is', () => {
  expect(fs.existsSync(path.join(ROOT, '.nojekyll'))).toBe(true);
});

const LONG = 'A'.repeat(90);
const longPost = { slug: 'long-post', title: `Unbroken${LONG}Title`, date: '2026-12-17', summary: `Summary${LONG}` };
const longMd = `# Long post\n\nSee https://example.com/${'very-long-path-segment'.repeat(8)}/${LONG}\n\n| Column one | Column two | Column three | Column four | Column five | Column six |\n|---|---|---|---|---|---|\n| ${LONG} | b | c | d | e | f |\n`;

async function routeLongPost(page) {
  await page.route('**/posts.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([longPost]) }));
  await page.route('**/posts/long-post.md', (r) => r.fulfill({ contentType: 'text/markdown', body: longMd }));
}

for (const url of ['post.html?slug=long-post', 'blog.html', 'index.html']) {
  test(`${url}: long URL, table and unbroken title do not scroll sideways at 375px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await routeLongPost(page);
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    if (url.startsWith('post')) await expect(page.locator('#post table')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
}

test('card parts with unbroken long text do not scroll sideways at 375px', async ({ page }) => {
  const long = {
    id: 'long-everything', title: `Title${LONG}`, summary: `Summary${LONG}`, kind: `Kind${LONG}`, tags: [`Tag${LONG}`],
    stats: [{ value: `V${LONG}`, label: `L${LONG}` }],
    figure: { type: 'flow', caption: `Cap${LONG}`, note: `Note${LONG}`, steps: [`Step${LONG}`, 'ok'], finding: `F${LONG}` },
  };
  const bars = { ...long, id: 'long-bars', figure: { type: 'bars', caption: 'c', bars: [{ label: `L${LONG}`, value: `V${LONG}`, width: 50 }] } };
  const pts = { ...long, id: 'long-points', figure: { type: 'points', caption: 'c', points: [`P${LONG}`] } };
  await page.route('**/projects.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([...projects, long, bars, pts]) }));
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('index.html');
  await expect(page.locator('.project-card[data-id="long-points"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('CV marks itself as failed (not ready) when projects cannot be drawn', async ({ page }) => {
  await page.route('**/projects.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ id: 'x', title: 'X', summary: 's', tags: 'not-a-list' }]) }));
  await page.goto('cv.html');
  await expect(page.locator('html')).toHaveAttribute('data-cv-ready', 'error');
});
