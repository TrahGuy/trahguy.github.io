// Motion and page switching, read in headless Chrome against the built site: START, scrolling, the pop-in, the level
// slides, the trailer, and stillness with motion turned off.
// "Guard" marks a check the site already passed when it was written: each was proven once with a deliberate break.
import type { Page } from 'puppeteer-core';
import { levels } from '../../src/content/levels';
import { disconnect, open } from './helpers';

declare global {
  interface Window { __marker?: string; __dirs?: string[] }
}

afterAll(disconnect);

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Whether the element is wholly inside the viewport. */
const onScreen = (page: Page, selector: string) => page.evaluate(s => {
  const r = document.querySelector(s)?.getBoundingClientRect();
  return !!r && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
}, selector);

/**
 * Clicks a link the way a reader taps it: scrolled to the middle of the screen first, then a moment for the pop-in to
 * settle (a panel that pops in moves while it enters, so a click on its first frame can miss).
 */
async function tap(page: Page, selector: string) {
  await page.$eval(selector, e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(150);
  await page.click(selector);
}

/** Waits up to `ms` for the menu heading to take focus; false if it never does. */
const menuTitleFocused = (page: Page, ms: number) => page
  .waitForFunction(() => document.activeElement?.id === 'menu-title', { timeout: ms, polling: 'raf' })
  .then(() => true, () => false);

test('START by click: within 600 ms the menu heading has focus and is on screen', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    await page.click('a[data-start]');
    expect(await menuTitleFocused(page, 600), 'the menu heading has focus within 600 ms').toBe(true);
    expect(await onScreen(page, '#menu-title'), 'the menu heading is on screen').toBe(true);
  } finally {
    await close();
  }
});

test('START by keyboard: Tab to START, Enter, and the menu heading has focus', async () => {   // Review Focus 2
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    const onStart = () => page.evaluate(() => document.activeElement?.hasAttribute('data-start') ?? false);
    for (let i = 0; i < 10 && !(await onStart()); i++) await page.keyboard.press('Tab');
    expect(await onStart(), 'Tab reaches START').toBe(true);
    await page.keyboard.press('Enter');
    expect(await menuTitleFocused(page, 1000), 'the menu heading has focus').toBe(true);
    expect(await onScreen(page, '#menu-title'), 'the menu heading is on screen').toBe(true);
  } finally {
    await close();
  }
});

// Guard: the menu sat right under the title screen before any script.
test('scrolling alone reaches the menu', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    await page.mouse.move(640, 400);
    for (let i = 0; i < 10 && !(await onScreen(page, '#menu-title')); i++) {
      await page.mouse.wheel({ deltaY: 400 });
      await sleep(200);
    }
    expect(await onScreen(page, '#menu-title')).toBe(true);
  } finally {
    await close();
  }
});

test('a direct visit to /#menu shows every panel on screen at full opacity', async () => {   // Review Focus 3
  const { page, close } = await open('/#menu', { width: 1280, height: 800 });
  try {
    const shown = await page.evaluate(() => [...document.querySelectorAll('.pop')]
      .filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; })
      .map(e => ({ what: e.className, opacity: getComputedStyle(e).opacity })));
    expect(shown.length, 'panels wholly on screen').toBeGreaterThan(0);
    expect(shown.filter(s => s.opacity !== '1')).toEqual([]);
  } finally {
    await close();
  }
});

test('ENTER slides to its level without a reload, and BACK TO MENU slides back', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    await page.evaluate(() => {
      window.__marker = 'kept';
      window.__dirs = [];
      document.addEventListener('astro:before-swap', e => window.__dirs!.push((e as Event & { direction: string }).direction));
    });
    await tap(page, '#menu .tile');
    await page.waitForFunction(p => location.pathname === p, {}, levels[0].path);
    await page.waitForSelector('.level-end a[href="/#menu"]');
    await sleep(400);   // let the slide finish
    await tap(page, '.level-end a[href="/#menu"]');
    await page.waitForFunction(() => location.pathname === '/' && document.querySelector('#menu') !== null);
    await sleep(400);
    expect(await page.evaluate(() => [window.__marker, window.__dirs])).toEqual(['kept', ['forward', 'back']]);
  } finally {
    await close();
  }
});

test('with motion on, a panel below the screen pops in as it scrolls into view', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    const tile = () => page.evaluate(() => {
      const li = document.querySelector('#menu .tiles > li.pop')!;
      const r = li.getBoundingClientRect();
      const s = getComputedStyle(li);
      return { animation: s.animationName, opacity: Number(s.opacity), wholly: r.top >= 0 && r.bottom <= innerHeight };
    });
    expect(await tile(), 'the first tile, under the title screen').toEqual({ animation: 'pop', opacity: 0, wholly: false });
    await page.evaluate(() => document.querySelector('#menu .tiles > li.pop')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await sleep(100);
    expect(await tile(), 'the first tile, scrolled in').toEqual({ animation: 'pop', opacity: 1, wholly: true });
  } finally {
    await close();
  }
});

// Guard: nothing moved before the motion step either.
// No words rest half-faded where a reader stops: a pop finishes within a short scroll (12-12).
test('with motion on, a panel whose top has reached the middle of the screen has popped in fully', async () => {
  const half: string[] = [];
  for (const [width, height] of [[1280, 800], [375, 667]] as const) {
    for (const [path, selector] of [['/', '#player'], ['/', '#levels > li.pop'], [levels[0].path, '.write-up']] as const) {
      const { page, close } = await open(path, { width, height });
      try {
        const seen = await page.$eval(selector, async el => {
          // Where the panel's top edge sits in the page, read with its animation off: a pop moves and scales it.
          const panel = el as HTMLElement;
          panel.style.animation = 'none';
          const top = panel.getBoundingClientRect().top + scrollY;
          panel.style.animation = '';
          scrollTo({ top: top - innerHeight / 2, behavior: 'instant' });
          await new Promise(r => setTimeout(r, 200));
          const s = getComputedStyle(panel);
          return { fromMiddle: Math.round((top - scrollY - innerHeight / 2) * 10) / 10, opacity: s.opacity,
            transform: s.transform, translate: s.translate, scale: s.scale };
        });
        const whole = Math.abs(seen.fromMiddle) <= 1 && seen.opacity === '1' && seen.transform === 'none'
          && /^(none|0px( 0px){0,2})$/.test(seen.translate) && /^(none|1( 1){0,2})$/.test(seen.scale);
        if (!whole) half.push(`${width} × ${height} ${path} ${selector}: ${JSON.stringify(seen)}`);
      } finally {
        await close();
      }
    }
  }
  expect(half).toEqual([]);
});

test('with motion turned off nothing animates: no pop-in, bounce or page slide', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800, reducedMotion: true });
  try {
    // Every animation the page holds, finished ones too: a scroll-driven pop whose panel has fully entered is finished,
    // yet it still holds its panel's look through its fill, so it counts.
    const running = () => page.evaluate(() => document.getAnimations()
      .map(a => `${(a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? 'an animation'} (${a.playState})`));
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await sleep(200);
    expect(await running(), 'after scrolling to the bottom').toEqual([]);
    await page.hover('#menu .tile');
    expect(await running(), 'hovering a tile').toEqual([]);
    // A button lists one duration per property it moves; every one is 0s.
    const durations = await page.evaluate(() => getComputedStyle(document.querySelector('.btn')!).transitionDuration.split(', '));
    expect([...new Set(durations)], "a button's transition").toEqual(['0s']);
    await page.click('#menu .tile');
    for (let i = 0; i < 6; i++) {
      expect(await running(), 'switching to the level').toEqual([]);
      await sleep(50);
    }
    await page.waitForFunction(p => location.pathname === p, {}, levels[0].path);
    expect(await running(), 'on the level').toEqual([]);
  } finally {
    await close();
  }
});

test('the trailer button plays the reel inline and gets out of the way', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    expect(await page.evaluate(() => window.__look.visible(document.querySelector('button.trailer-play')!)), 'the button shows').toBe(true);
    // While the button shows, the reel's own controls are off, as in v2: they'd show through around the button.
    const controls = () => page.evaluate(() => document.querySelector<HTMLVideoElement>('#reel video')!.controls);
    expect(await controls(), "the reel's controls while the button shows").toBe(false);
    await page.click('button.trailer-play');
    const playing = await page
      .waitForFunction(() => !document.querySelector<HTMLVideoElement>('#reel video')!.paused, { timeout: 2000 })
      .then(() => true, () => false);
    expect(playing, 'the reel plays within 2 s').toBe(true);
    expect(await page.evaluate(() => document.querySelector('button.trailer-play')!.hasAttribute('hidden')), 'the button hides').toBe(true);
    expect(await controls(), "the reel's controls once it plays").toBe(true);
  } finally {
    await close();
  }
});

// The reel's frame clips anything drawn outside it, so a ring drawn outside the button's edge would not show.
test("the trailer button's focus rings sit inside its edge, where the frame doesn't clip them", async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    await page.focus('button.trailer-play');
    const ring = await page.evaluate(() => {
      const b = document.querySelector('button.trailer-play')!, c = getComputedStyle(b);
      return { shows: b.matches(':focus-visible'), outerEdge: parseFloat(c.outlineOffset) + parseFloat(c.outlineWidth),
        halo: c.boxShadow };
    });
    expect(ring.shows, 'the focus ring shows').toBe(true);
    expect(ring.outerEdge, "the ink ring's outer edge, measured out from the button's edge").toBeLessThanOrEqual(0);
    expect(ring.halo, 'the white ring is drawn inside').toContain('inset');
  } finally {
    await close();
  }
});
