const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { collectErrors } = require('./helpers');

const projects = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'projects.json'), 'utf8'));
const extra = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'projects-extra.json'), 'utf8'));

/** Serve projects.json with the fixture appended, without touching the real file. */
async function withExtraProject(page) {
  await page.route('**/projects.json', (route) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify([...projects, extra]) }));
}

test('one card per projects.json entry', async ({ page }) => {
  await page.goto('index.html');
  await expect(page.locator('#projects-grid .project-card')).toHaveCount(projects.length);
  for (const p of projects) {
    await expect(page.locator(`.project-card[data-id="${p.id}"]`)).toContainText(p.title);
  }
});

test('adding an entry to projects.json adds a card with no HTML change', async ({ page }) => {
  await withExtraProject(page);
  await page.goto('index.html');
  await expect(page.locator('#projects-grid .project-card')).toHaveCount(projects.length + 1);
  await expect(page.locator(`.project-card[data-id="${extra.id}"]`)).toContainText(extra.title);
});

test('card without image, repo or demo has no image and no dead link', async ({ page }) => {
  await withExtraProject(page);
  await page.goto('index.html');
  const card = page.locator(`.project-card[data-id="${extra.id}"]`);
  await expect(card).toBeVisible();
  await expect(card.locator('img')).toHaveCount(0);
  for (const href of await card.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
    expect(href && href !== '#').toBeTruthy();
  }
});

test('long title and tag wrap at 375px (no horizontal scroll)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await withExtraProject(page);
  await page.goto('index.html');
  await expect(page.locator(`.project-card[data-id="${extra.id}"]`)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('malformed projects.json shows a friendly message, no page error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/projects.json', (route) => route.fulfill({ contentType: 'application/json', body: '{oops' }));
  await page.goto('index.html');
  await expect(page.locator('#projects-grid .load-error')).toBeVisible();
  expect(errors).toEqual([]);
});

test('cards draw their figure and stats from projects.json', async ({ page }) => {
  await page.goto('index.html');
  for (const p of projects.filter((x) => x.figure)) {
    const card = page.locator(`.project-card[data-id="${p.id}"]`);
    await expect(card.locator('.fig')).toBeVisible();
    await expect(card.locator('.fig-cap')).toContainText(p.figure.caption);
    if (p.figure.type === 'bars') await expect(card.locator('.fig .fill')).toHaveCount(p.figure.bars.length);
  }
  for (const p of projects.filter((x) => x.stats)) {
    await expect(page.locator(`.project-card[data-id="${p.id}"] .stats > div`)).toHaveCount(p.stats.length);
  }
});

test('a bars figure with a bad width is clamped, not overflowing', async ({ page }) => {
  const bad = { ...extra, id: 'bad-bars', figure: { type: 'bars', caption: 'fig. x', bars: [{ label: 'Too wide', value: '?', width: 500 }] } };
  await page.route('**/projects.json', (route) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify([...projects, bad]) }));
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('index.html');
  await expect(page.locator('.project-card[data-id="bad-bars"] .fill')).toHaveAttribute('style', /width: 100%/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
