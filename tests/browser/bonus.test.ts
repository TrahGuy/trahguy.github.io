// The bonus level's clips, read in headless Chrome against the built site: each plays inline from its own button,
// one at a time and with its own sound; none downloads before its tap; and they sit 4 in a row on a computer and 2
// per row on a phone.
// "Guard" marks a check the site already passed when it was written: each was proven once with a deliberate break.
import type { Page } from 'puppeteer-core';
import { inject } from 'vitest';
import { bonus } from '../../src/content/bonus';
import { disconnect, open } from './helpers';

declare global {
  interface Window { __clip?: HTMLVideoElement }
}

afterAll(disconnect);

const video = (slug: string) => `figure#${slug} video`;
const button = (slug: string) => `figure#${slug} button.clip-play`;
/** Waits up to `ms` for the video to be playing, or paused; false if it never is. */
const until = (page: Page, selector: string, state: 'playing' | 'paused', ms = 2000) => page
  .waitForFunction((s, paused) => document.querySelector<HTMLVideoElement>(s)!.paused === paused, { timeout: ms },
    selector, state === 'paused')
  .then(() => true, () => false);

test("a clip's button plays it inline and gets out of the way", async () => {
  const { page, close } = await open(bonus.path, { width: 1280, height: 800 });
  try {
    expect(await page.evaluate(s => window.__look.visible(document.querySelector(s)!), button('the-pool')), 'the button shows')
      .toBe(true);
    // While the button shows, the clip's own controls are off, as the trailer's are: they'd show through around it.
    const controls = () => page.evaluate(s => document.querySelector<HTMLVideoElement>(s)!.controls, video('the-pool'));
    expect(await controls(), "the clip's controls while the button shows").toBe(false);
    await page.click(button('the-pool'));
    expect(await until(page, video('the-pool'), 'playing'), 'the clip plays within 2 s').toBe(true);
    expect(await page.evaluate(s => document.querySelector(s)!.hasAttribute('hidden'), button('the-pool')), 'the button hides')
      .toBe(true);
    expect(await controls(), "the clip's controls once it plays").toBe(true);
  } finally {
    await close();
  }
});

test('starting a clip pauses the one playing', async () => {
  const { page, close } = await open(bonus.path, { width: 1280, height: 800 });
  try {
    await page.click(button('the-pool'));
    expect(await until(page, video('the-pool'), 'playing'), 'The Pool plays').toBe(true);
    await page.click(button('ice-cream-truck'));
    expect(await until(page, video('ice-cream-truck'), 'playing'), 'the ice cream truck plays').toBe(true);
    expect(await until(page, video('the-pool'), 'paused'), 'The Pool pauses').toBe(true);
  } finally {
    await close();
  }
});

// Guard.
test.each([[1280, 800], [375, 667]])('no clip is downloaded before its play button is tapped, at %i × %i px', async (width, height) => {
  const { page, requests, close } = await open(bonus.path, { width, height });
  try {
    // Scroll through the page, as "nothing is requested from another site" does, so every lazy file is asked for.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
        scrollTo(0, y);
        await new Promise(r => setTimeout(r, 100));
      }
    });
    await page.waitForNetworkIdle({ idleTime: 300 });
    expect(requests.filter(u => /\/shorts\/[^/]+\.mp4/.test(u)), 'clips').toEqual([]);
    expect(requests.filter(u => /\/shorts\/[^/]+\.webp/.test(u)), 'posters').toHaveLength(4);
  } finally {
    await close();
  }
});

// Guard.
test('at 1280 px the clips sit 4 in a row', async () => {
  const { page, close } = await open(bonus.path, { width: 1280, height: 800 });
  try {
    const tops = await page.evaluate(() => [...document.querySelectorAll('figure.clip')].map(f => f.getBoundingClientRect().top));
    expect(tops, 'clips').toHaveLength(4);
    expect(new Set(tops).size, 'one row').toBe(1);
  } finally {
    await close();
  }
});

// Guard.
test('at 375 px the clips sit 2 per row and nothing is wider than the screen', async () => {
  const { page, close } = await open(bonus.path, { width: 375, height: 667 });
  try {
    const { boxes, scrollWidth, innerWidth } = await page.evaluate(() => ({
      boxes: [...document.querySelectorAll('figure.clip')].map(f => {
        const r = f.getBoundingClientRect();
        return { top: r.top, left: r.left };
      }),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth,
    }));
    expect(boxes, 'clips').toHaveLength(4);
    const [a, a2, b, b2] = boxes.map(x => x.top);
    expect([a2, b2], 'two per row').toEqual([a, b]);
    expect(b, 'the second row under the first').toBeGreaterThan(a);
    expect(new Set(boxes.map(x => x.left)).size, 'two left edges').toBe(2);
    expect(scrollWidth, 'nothing wider than the screen').toBeLessThanOrEqual(innerWidth);
  } finally {
    await close();
  }
});

test('Enter on a clip button plays it and moves focus to the clip', async () => {
  const { page, close } = await open(bonus.path, { width: 1280, height: 800 });
  try {
    await page.focus(button('the-pool'));
    await page.keyboard.press('Enter');
    expect(await until(page, video('the-pool'), 'playing'), 'the clip plays').toBe(true);
    expect(await page.evaluate(s => document.activeElement === document.querySelector(s), video('the-pool')), 'focus is on the clip')
      .toBe(true);
  } finally {
    await close();
  }
});

// The clip's frame clips anything drawn outside it, so a ring drawn outside the button's edge would not show.
test("a clip button's focus rings sit inside its edge, where its frame doesn't clip them", async () => {
  const { page, close } = await open(bonus.path, { width: 1280, height: 800 });
  try {
    await page.focus(button('the-pool'));
    const ring = await page.evaluate(s => {
      const b = document.querySelector(s)!, c = getComputedStyle(b);
      return { shows: b.matches(':focus-visible'), outerEdge: parseFloat(c.outlineOffset) + parseFloat(c.outlineWidth),
        halo: c.boxShadow };
    }, button('the-pool'));
    expect(ring.shows, 'the focus ring shows').toBe(true);
    expect(ring.outerEdge, "the ink ring's outer edge, measured out from the button's edge").toBeLessThanOrEqual(0);
    expect(ring.halo, 'the white ring is drawn inside').toContain('inset');
  } finally {
    await close();
  }
});

test('with the site muted, a clip still plays with its own sound', async () => {
  const { page, close } = await open(bonus.path, { width: 1280, height: 800 });
  try {
    const pressed = () => page.$eval('button[data-mute]', b => b.getAttribute('aria-pressed'));
    for (let i = 0; i < 2 && (await pressed()) !== 'true'; i++) await page.click('button[data-mute]');
    expect(await pressed(), 'the site is muted').toBe('true');
    await page.click(button('the-pool'));
    expect(await until(page, video('the-pool'), 'playing'), 'the clip plays').toBe(true);
    expect(await page.$eval(video('the-pool'), v => [(v as HTMLVideoElement).muted, (v as HTMLVideoElement).volume > 0]),
      'its own sound').toEqual([false, true]);
  } finally {
    await close();
  }
});

test('leaving the page stops a playing clip', async () => {
  const { page, close } = await open(bonus.path, { width: 1280, height: 800 });
  try {
    await page.click(button('the-pool'));
    expect(await until(page, video('the-pool'), 'playing'), 'the clip plays').toBe(true);
    await page.evaluate(s => { window.__clip = document.querySelector<HTMLVideoElement>(s)!; }, video('the-pool'));
    await page.click('.level-end a[href="/#games"]');
    await page.waitForFunction(() => location.pathname === '/', { timeout: 5000 });
    const stopped = await page.waitForFunction(() => window.__clip!.paused, { timeout: 2000 }).then(() => true, () => false);
    expect(stopped, 'the clip stops').toBe(true);
  } finally {
    await close();
  }
});

test('playing a clip asks nothing of another site', async () => {
  const base = inject('base');
  const { page, requests, close } = await open(bonus.path, { width: 1280, height: 800 });
  try {
    await page.click(button('ice-cream-truck'));
    expect(await until(page, video('ice-cream-truck'), 'playing'), 'the clip plays').toBe(true);
    // To its end, or 3 s.
    await page.waitForFunction(s => document.querySelector<HTMLVideoElement>(s)!.ended, { timeout: 3000 }, video('ice-cream-truck'))
      .catch(() => {});
    expect(requests.filter(u => !u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:'))).toEqual([]);
  } finally {
    await close();
  }
});
