const { test, expect } = require('@playwright/test');

const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme);

test('toggle switches the theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('index.html');
  expect(await theme(page)).toBe('light');
  await page.click('#theme-toggle');
  expect(await theme(page)).toBe('dark');
  await page.click('#theme-toggle');
  expect(await theme(page)).toBe('light');
});

test('theme choice persists after reload and across pages', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('index.html');
  await page.click('#theme-toggle');
  await page.reload();
  expect(await theme(page)).toBe('dark');
  await page.goto('blog.html');
  expect(await theme(page)).toBe('dark');
});

test('first visit follows the OS color scheme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('index.html');
  expect(await theme(page)).toBe('dark');
});

test('every page has the toggle and the main sections exist on index', async ({ page }) => {
  for (const url of ['index.html', 'blog.html', 'post.html?slug=hello-world']) {
    await page.goto(url);
    await expect(page.locator('#theme-toggle')).toBeVisible();
  }
  await page.goto('index.html');
  for (const id of ['about', 'projects', 'blog', 'contact']) await expect(page.locator(`#${id}`)).toHaveCount(1);
});

test('nav links stay reachable on a phone (375px)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('index.html');
  await expect(page.locator('nav.links a[href$="#projects"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
