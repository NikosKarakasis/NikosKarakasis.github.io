// Prints cv.html to cv.pdf (A4) with headless Chromium. Run: npm run cv
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 8124;
const URL = `http://localhost:${PORT}/cv.html`;

/** Wait until our static server answers (no fixed sleep; slow disks are fine). */
async function waitForServer(tries = 50) {
  for (let i = 0; i < tries; i++) {
    try { if ((await fetch(URL)).ok) return; } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error(`Static server did not start on port ${PORT}`);
}

const server = spawn('python3', ['-m', 'http.server', String(PORT)], { stdio: 'ignore' });
server.on('exit', (code) => { if (code) console.error(`Port ${PORT} may be busy (server exited with ${code}).`); });
try {
  await waitForServer();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-cv-ready]');
  if (await page.getAttribute('html', 'data-cv-ready') !== 'true') {
    await browser.close();
    throw new Error('cv.html could not draw the projects (check projects.json). cv.pdf was NOT changed.');
  }
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: 'cv.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log('Wrote cv.pdf');
} finally {
  server.kill();
}
