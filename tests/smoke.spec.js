const { test, expect } = require('@playwright/test');
const { collectErrors } = require('./helpers');

test('index loads with zero console errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('index.html');
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
  expect(await page.title()).toContain('Nikos');
});
