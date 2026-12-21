import puppeteer, { type Browser, type Page } from 'puppeteer-core';
import { inject } from 'vitest';
import { bonus } from '../../src/content/bonus';
import { levels } from '../../src/content/levels';
import { videos } from '../../src/content/videos';

export interface Opened {
  page: Page;
  requests: string[];   // every request URL, in order
  errors: string[];     // every page error
  close(): Promise<void>;
}

interface Look {
  visible(el: Element): boolean;
  halo(el: Element): boolean;
  fill(el: Element): boolean;
  ownText(el: Element): string;
}

declare global {
  interface Window {
    __look: Look;
  }
}

/** Every page the site builds: home, each level, both bonus levels, and the 404. */
export const builtPages = (): string[] => ['/', ...levels.map(l => l.path), bonus.path, videos.path, '/404.html'];

// The in-page helpers, defined before any page script runs.
const LOOK = `window.__look = {
  // It has a client rect inside the page and isn't visibility: hidden.
  visible(el) {
    if (getComputedStyle(el).visibility !== 'visible') return false;
    const d = document.documentElement;
    return [...el.getClientRects()].some(r => r.width > 0 && r.height > 0 && r.bottom + scrollY > 0
      && r.right + scrollX > 0 && r.top + scrollY < d.scrollHeight && r.left + scrollX < d.scrollWidth);
  },
  // Inside big outlined lettering.
  halo: el => el.closest('.halo') !== null,
  // An opaque background-color, or any background-image, on an element without .backdrop.
  fill(el) {
    if (el.classList.contains('backdrop')) return false;
    const s = getComputedStyle(el);
    const c = s.backgroundColor.match(/[\\d.]+/g);
    return (c !== null && (c.length < 4 || Number(c[3]) === 1)) || s.backgroundImage !== 'none';
  },
  // The words that sit directly in the element, not in its children.
  ownText: el => [...el.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent).join('').trim(),
};`;

// Storage that refuses every use, as a browser with storage turned off does.
const BLOCK_STORAGE = `for (const name of ['localStorage', 'sessionStorage'])
  Object.defineProperty(window, name, { get() { throw new DOMException('storage is blocked', 'SecurityError'); } });`;

let browser: Promise<Browser> | undefined;
const connected = () => (browser ??= puppeteer.connect({ browserWSEndpoint: inject('ws') }));

/** Opens a built page in a fresh browser context, so storage and cache start empty, once its fonts are in. */
export async function open(
  path: string,
  opts: { width?: number; height?: number; reducedMotion?: boolean; blockStorage?: boolean; init?: string } = {},
): Promise<Opened> {
  const context = await (await connected()).createBrowserContext();
  const page = await context.newPage();
  const requests: string[] = [];
  const errors: string[] = [];
  page.on('request', r => requests.push(r.url()));
  page.on('pageerror', e => errors.push(String(e)));
  await page.setViewport({ width: opts.width ?? 1280, height: opts.height ?? 800 });
  if (opts.reducedMotion) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  if (opts.blockStorage) await page.evaluateOnNewDocument(BLOCK_STORAGE);
  if (opts.init) await page.evaluateOnNewDocument(opts.init);   // a test's own probe, set before any page script runs
  await page.evaluateOnNewDocument(LOOK);
  await page.goto(inject('base') + path, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; });
  return { page, requests, errors, close: () => context.close() };
}

/** Drops this file's connection to the shared browser (the global teardown closes the browser itself). */
export async function disconnect() {
  if (browser) await (await browser).disconnect();
  browser = undefined;
}
