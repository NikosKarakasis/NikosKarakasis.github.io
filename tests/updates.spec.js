// Dec 17 updates: year dots on the hero chart, readable bar charts, cross-page Contact link.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { collectErrors } = require('./helpers');

const timeline = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'timeline.json'), 'utf8'));

test.describe('hero year dots', () => {
  test('one dot per timeline.json entry, named by its year', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('index.html');
    const dots = page.locator('.plot .yr-dot');
    await expect(dots).toHaveCount(timeline.length);
    for (const [i, y] of timeline.entries()) {
      await expect(dots.nth(i)).toHaveAccessibleName(new RegExp(y.year));
    }
    expect(errors).toEqual([]);
  });

  test('hovering a dot shows that year\'s classes and projects', async ({ page }) => {
    await page.goto('index.html');
    const panel = page.locator('#yr-panel');
    await expect(panel).toBeHidden();
    const last = timeline[timeline.length - 1];
    await page.locator('.yr-dot').last().hover();
    await expect(panel).toBeVisible();
    await expect(panel).toContainText(last.year);
    for (const c of last.classes) await expect(panel).toContainText(c);
    for (const p of last.projects) await expect(panel).toContainText(p);
    await page.mouse.move(5, 5);
    await expect(panel).toBeHidden();
  });

  test('keyboard: focus opens the popup, Escape closes it', async ({ page }) => {
    await page.goto('index.html');
    const first = page.locator('.yr-dot').first();
    await first.focus();
    await expect(page.locator('#yr-panel')).toBeVisible();
    await expect(page.locator('#yr-panel')).toContainText(timeline[0].classes[0]);
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('#yr-panel')).toBeHidden();
  });

  for (const width of [320, 375, 1280]) {
    test(`popup stays inside the screen at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('index.html');
      for (const i of [0, timeline.length - 1]) {
        await page.locator('.yr-dot').nth(i).click();
        const box = await page.locator('#yr-panel').boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
    });
  }
});

test.describe('project bar charts', () => {
  test('Seoul bars show both real errors in plain words, plus a takeaway', async ({ page }) => {
    await page.goto('index.html');
    const fig = page.locator('.project-card[data-id="seoul-bike-forecasting"] figure');
    await expect(fig).toContainText('190');
    await expect(fig).toContainText('87');
    await expect(fig.locator('.finding')).toContainText('54%');
  });

  test('Real Hourly bars have a takeaway line', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('.project-card[data-id="real-hourly"] figure .finding')).toContainText('53%');
  });

  test('Seoul summary says one hour ahead (lag features), not a week', async ({ page }) => {
    await page.goto('index.html');
    const card = page.locator('.project-card[data-id="seoul-bike-forecasting"]');
    await expect(card).toContainText('one hour ahead');
    await expect(card).not.toContainText('week ahead');
  });
});

test.describe('Contact link from other pages', () => {
  for (const from of ['cv.html', 'blog.html']) {
    test(`from ${from}, one click lands on Contact even when data loads slowly`, async ({ page }) => {
      for (const f of ['projects.json', 'posts.json']) {
        await page.route(`**/${f}`, async (route) => {
          await new Promise((r) => setTimeout(r, 700));
          await route.continue();
        });
      }
      await page.goto(from);
      await page.locator('header nav a', { hasText: 'Contact' }).click();
      await expect(page.locator('#projects-grid .project-card').first()).toBeVisible();
      await page.waitForTimeout(400);
      await expect(page.locator('#contact h2')).toBeInViewport();
    });
  }
});

test('about photo is the new square headshot', async ({ page }) => {
  await page.goto('index.html');
  const size = await page.locator('.about-photo').evaluate((img) => [img.naturalWidth, img.naturalHeight]);
  expect(size).toEqual([360, 360]);
});
