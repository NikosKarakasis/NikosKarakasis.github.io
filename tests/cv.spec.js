const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

test('cv.pdf exists and is a real PDF', async () => {
  const file = path.join(ROOT, 'cv.pdf');
  expect(fs.existsSync(file)).toBe(true);
  expect(fs.readFileSync(file).subarray(0, 4).toString()).toBe('%PDF');
});

test('every CV download link on the site resolves', async ({ page, request }) => {
  for (const url of ['index.html', 'cv.html']) {
    await page.goto(url);
    const hrefs = await page.locator('a[href$="cv.pdf"]').evaluateAll((as) => as.map((a) => a.href));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const h of hrefs) expect((await request.get(h)).status()).toBe(200);
  }
});

test('cv.html shows the projects from projects.json', async ({ page }) => {
  const projects = JSON.parse(fs.readFileSync(path.join(ROOT, 'projects.json'), 'utf8'));
  await page.goto('cv.html');
  for (const p of projects) await expect(page.locator('#cv')).toContainText(p.title);
});

// Expected to FAIL until Nikos sends his real details (brief/05-the-check.md line 9).
test('CV has no leftover PLACEHOLDER text', async ({ page }) => {
  await page.goto('cv.html');
  expect(await page.locator('body').innerText()).not.toContain('PLACEHOLDER');
});
