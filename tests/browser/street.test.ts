// Kaya Pala Street in headless Chrome: on a laptop the page's scroll moves it sideways, on a phone it is a row to swipe,
// and with reduced motion or no script it is that same row. Keyboard focus always brings a place into view.
import type { Page } from 'puppeteer-core';
import { episodes } from '../../src/content/episodes';
import { disconnect, open } from './helpers';

afterAll(disconnect);

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Waits for two drawn frames: the street takes its place with the first one after a scroll. */
const drawn = (page: Page) => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const state = () => {
  const street = document.querySelector<HTMLElement>('.street')!, row = document.querySelector('.places')!;
  return {
    pinned: getComputedStyle(document.querySelector('.pin')!).position === 'sticky',
    pinTop: Math.round(document.querySelector('.pin')!.getBoundingClientRect().top),
    trackLeft: Math.round(document.querySelector('.track')!.getBoundingClientRect().left),
    travel: street.offsetHeight - innerHeight, top: street.offsetTop,
    rowScrolls: row.scrollWidth > row.clientWidth, sideways: document.documentElement.scrollWidth > innerWidth,
  };
};

test('on a laptop the street stays put while the page scrolls, and moves along one step for each step down', async () => {
  const { page, errors, close } = await open('/', { width: 1440, height: 900 });
  try {
    const { top, travel, pinned, sideways } = await page.evaluate(state);
    expect([pinned, sideways, travel > 900]).toEqual([true, false, true]);
    for (const part of [0, 0.5, 1]) {
      await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), top + travel * part);
      await drawn(page);
      const at = await page.evaluate(state);
      expect(at.pinTop, `pinned at ${part}`).toBe(0);
      expect(Math.abs(at.trackLeft + travel * part), `moved along at ${part}`).toBeLessThanOrEqual(2);
    }
    const last = await page.$eval('.place:last-child', e => e.getBoundingClientRect().right);
    expect(last, 'the last place ends on the screen').toBeLessThanOrEqual(1440);
    expect(errors).toEqual([]);
  } finally {
    await close();
  }
});

test('by keyboard, the trailer and then each place come fully into view as focus reaches them, and the page never slips sideways', async () => {
  const { page, close } = await open('/', { width: 1440, height: 900 });
  try {
    await page.focus('.skipstreet');
    // The page scrolls down to it smoothly: let it arrive.
    await page.evaluate(() => new Promise<void>(r => { let last = -1; const t = setInterval(() => { if (scrollY === last) { clearInterval(t); r(); } last = scrollY; }, 100); }));
    for (const clip of ['trailer', ...episodes.map(e => e.slug)]) {
      await page.keyboard.press('Tab');
      await sleep(300);
      const at = await page.evaluate(() => {
        const a = document.activeElement!, r = a.getBoundingClientRect();
        return { clip: a.getAttribute('data-clip'), whole: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, slip: [scrollX, document.querySelector('.pin')!.scrollLeft] };
      });
      expect(at).toEqual({ clip, whole: true, slip: [0, 0] });
    }
  } finally {
    await close();
  }
});

test('closing the player leaves the street where it was', async () => {
  const { page, close } = await open('/', { width: 1440, height: 900 });
  try {
    const { top } = await page.evaluate(state);
    await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), top + 640);
    await sleep(200);
    await page.click('.place:nth-child(2) a');
    expect(await page.$eval('dialog.viewer', d => (d as HTMLDialogElement).open)).toBe(true);
    await page.keyboard.press('Escape');
    await sleep(400);
    expect(await page.evaluate(() => [document.querySelector<HTMLDialogElement>('dialog.viewer')!.open, scrollY, document.activeElement?.getAttribute('data-clip')]))
      .toEqual([false, top + 640, 'elevator']);
  } finally {
    await close();
  }
});

test.each([['a phone', { width: 390, height: 844 }], ['a laptop with reduced motion', { width: 1440, height: 900, reducedMotion: true }]])(
  'on %s the street is a row that takes you to its last place, and the page itself does not move sideways', async (_, opts) => {
    const { page, close } = await open('/', opts);
    try {
      const { pinned, rowScrolls, sideways } = await page.evaluate(state);
      expect([pinned, sideways]).toEqual([false, false]);
      expect(rowScrolls, 'more places than fit').toBe(true);
      await page.$eval('.places', r => r.scrollTo({ left: r.scrollWidth, behavior: 'instant' }));
      await sleep(400);
      expect(await page.$eval('.place:last-child', e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })).toBe(true);
    } finally {
      await close();
    }
  });

test('without script the street is that same row, and each place is a plain link', async () => {
  const { page, close } = await open('/', { width: 1440, height: 900 });
  try {
    await page.setJavaScriptEnabled(false);
    await page.reload({ waitUntil: 'load' });
    await page.setJavaScriptEnabled(true);   // only so the check itself can run: the page loaded without its scripts
    expect(await page.$$eval('.place a', as => as.map(a => new URL((a as HTMLAnchorElement).href).pathname))).toEqual(episodes.map(e => `/episodes/${e.slug}.mp4`));
    expect(await page.$eval('[data-mute]', b => (b as HTMLElement).hidden), 'the script did not run').toBe(true);
  } finally {
    await close();
  }
});

test('on a phone the floating sound button never covers "Skip the street", however far the page is scrolled', async () => {
  for (const [width, height] of [[375, 812], [390, 844], [360, 740], [320, 640], [768, 1024]]) {
    const { page, close } = await open('/', { width, height });
    try {
      await page.waitForSelector('[data-mute]:not([hidden])', { timeout: 2000 });
      const gap = await page.evaluate(() => document.querySelector('[data-mute]')!.getBoundingClientRect().left
        - document.querySelector('.pin > .skipstreet')!.getBoundingClientRect().right);
      expect(gap, `beside each other at ${width} px`).toBeGreaterThanOrEqual(8);   // side by side, so no scroll makes them meet
    } finally {
      await close();
    }
  }
});

test('on a phone everything to tap in the opening, the walk and the street is big enough for a thumb', async () => {
  const { page, close } = await open('/', { width: 390, height: 844 });
  try {
    const small = await page.evaluate(() => [...document.querySelectorAll('.opening a, .opening button, .growth a, .street a')].filter(e => window.__look.visible(e))
      .filter(e => { const r = e.getBoundingClientRect(); return r.height < 40 || r.width < 40; }).map(e => e.textContent!.trim()));
    expect(small).toEqual([]);
  } finally {
    await close();
  }
});
