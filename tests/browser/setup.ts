// Once per run: serve dist/ on port 4322 and start headless Chrome. The tests connect to that browser.
import { existsSync } from 'node:fs';
import { Launcher } from 'chrome-launcher';
import puppeteer from 'puppeteer-core';
import type { TestProject } from 'vitest/node';
import { startPreview } from '../../scripts/preview.mjs';
import { levels } from '../../src/content/levels';

declare module 'vitest' {
  export interface ProvidedContext {
    ws: string;     // the browser's DevTools endpoint
    base: string;   // the preview server, e.g. http://localhost:4322
  }
}

export default async function setup(project: TestProject) {
  if (!existsSync('dist/index.html')) throw new Error('run npm run build first');
  const preview = await startPreview(4322);
  try {
    const browser = await puppeteer.launch({
      executablePath: process.env.CHROME_PATH || Launcher.getInstallations()[0],
      headless: true,
      // Nothing under test may reach another site: every host but localhost fails to resolve.
      args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'],
    });
    // A freshly launched headless Chrome stalls for most of a second on the first long scroll of its life, whatever the
    // page (no frame for 0.8 s, with no long task on the page); after that it scrolls at 60 frames a second. So it
    // scrolls one level page through here, and a timed check measures the site, not the browser's start-up.
    const warm = await browser.newPage();
    try {
      await warm.setViewport({ width: 1280, height: 800 });
      await warm.goto(`${preview.base}${levels[0].path}`, { waitUntil: 'load' });
      await warm.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
          scrollTo(0, y);
          await new Promise(r => requestAnimationFrame(() => setTimeout(r, 50)));
        }
      });
    } finally {
      await warm.close();
    }
    project.provide('ws', browser.wsEndpoint());
    project.provide('base', preview.base);
    return async () => {
      await browser.close();
      preview.stop();
    };
  } catch (e) {
    preview.stop();
    throw e;
  }
}
