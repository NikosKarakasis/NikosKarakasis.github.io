// Prints cv.html to cv.pdf (A4) with headless Chromium. Run: npm run cv
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 8124;
const server = spawn('python3', ['-m', 'http.server', String(PORT)], { stdio: 'ignore' });
try {
  await sleep(800);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(`http://localhost:${PORT}/cv.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-cv-ready="true"]');
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: 'cv.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log('Wrote cv.pdf');
} finally {
  server.kill();
}
