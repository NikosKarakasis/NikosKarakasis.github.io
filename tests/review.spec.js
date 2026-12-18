// Regression tests for the Task 9 review findings (design, mobile/accessibility).
const { test, expect } = require('@playwright/test');

/** WCAG contrast ratio of an element's text color over its nearest opaque background. */
async function contrast(locator) {
  return locator.evaluate((node) => {
    const parse = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    let bg = null;
    for (let n = node; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c.length >= 3 && (c.length === 3 || c[3] > 0.9)) { bg = c; break; }
    }
    bg = bg || [255, 255, 255];
    const fg = parse(getComputedStyle(node).color);
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });
}

const CONTRAST_TARGETS = [
  '.flow span.hi',                 // "decision tree" chip
  '.anno.now .mono',               // hero "now" label
  '.bar-label b.delta',            // "61% lower"
];
for (const scheme of ['light', 'dark']) {
  test(`small accent text meets 4.5:1 contrast (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('index.html');
    await page.waitForSelector('.project-card');
    for (const sel of CONTRAST_TARGETS) {
      const loc = page.locator(sel).first();
      if (await loc.count()) expect(await contrast(loc), `${sel} in ${scheme}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test(`primary button hover text meets 4.5:1 (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('index.html');
    const btn = page.locator('.btn.primary').first();
    await btn.hover();
    await page.waitForTimeout(100);
    expect(await contrast(btn)).toBeGreaterThanOrEqual(4.5);
  });
}

test('no visible text smaller than 11px on a 375px phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const url of ['index.html', 'cv.html', 'blog.html']) {
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    const tiny = await page.evaluate(() => {
      const out = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const t = walker.currentNode;
        if (!t.textContent.trim()) continue;
        const el = t.parentElement;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        if (size < 11) out.push(`${size}px ${el.className || el.tagName}: ${t.textContent.trim().slice(0, 30)}`);
      }
      return [...new Set(out)];
    });
    expect(tiny, url).toEqual([]);
  }
});

for (const width of [320, 375, 1280]) {
  test(`hero chart labels do not overlap at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('index.html');
    const boxes = await page.evaluate(() => {
      const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { s, x: b.left, y: b.top, w: b.width, h: b.height }; };
      return ['.plot-head', '.anno.now', '.anno.next', '.axis-label.x', '.axis-label.y', '.plot-area'].map(r);
    });
    const [head, now, next, ax, ay, area] = boxes;
    const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
                              Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    for (const [a, b] of [[next, head], [now, ax], [next, ay], [now, ay], [now, next]]) {
      expect(overlap(a, b), `${a.s} vs ${b.s}`).toBe(0);
    }
    expect(now.y + now.h, '.anno.now stays inside the plot').toBeLessThanOrEqual(area.y + area.h);
  });
}

test('content containers are not aria-live (no whole-page announcements)', async ({ page }) => {
  await page.goto('index.html');
  await expect(page.locator('#projects-grid[aria-live]')).toHaveCount(0);
  await page.goto('post.html?slug=hello-world');
  await expect(page.locator('#post[aria-live]')).toHaveCount(0);
});

test('project links have distinct accessible names', async ({ page }) => {
  await page.goto('index.html');
  await page.waitForSelector('.project-card');
  const names = await page.locator('.project-card a.repo').evaluateAll((as) => as.map((a) => a.getAttribute('aria-label') || a.textContent));
  expect(new Set(names).size).toBe(names.length);
});

test('not-found post sets a matching page title', async ({ page }) => {
  await page.goto('post.html?slug=nope');
  await expect(page.locator('#post')).toContainText('Post not found');
  await expect(page).toHaveTitle(/Post not found/);
});

test('code blocks in posts are keyboard-focusable', async ({ page }) => {
  await page.goto('post.html?slug=hello-world');
  await expect(page.locator('#post pre').first()).toHaveAttribute('tabindex', '0');
});

test('current page is marked in the nav', async ({ page }) => {
  for (const [url, href] of [['blog.html', 'blog.html'], ['cv.html', 'cv.html']]) {
    await page.goto(url);
    await expect(page.locator(`nav.links a[href="${href}"]`)).toHaveAttribute('aria-current', 'page');
  }
});

test('CV sheet keeps side gutters on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('cv.html');
  const box = await page.locator('#cv').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(8);
  expect(375 - (box.x + box.width)).toBeGreaterThanOrEqual(8);
});

test('contact section shows email and LinkedIn, no phone number', async ({ page }) => {
  await page.goto('index.html');
  await expect(page.locator('#contact a[href^="mailto:nikoskarakasis.101@gmail.com"]')).toHaveCount(1);
  await expect(page.locator('#contact a[href*="linkedin.com/in/nikos-k"]')).toHaveCount(1);
  expect(await page.locator('body').innerText()).not.toMatch(/\(?305\)?[-\s.]?582/);
});
