// Motion, page switching and the home's player, read in headless Chrome against the built site: the slide to a game
// page and back, the pop-in on the game pages, stillness with motion turned off, and the player that each clip link
// opens on the home.
// "Guard" marks a check the site already passed when it was written: each was proven once with a deliberate break.
import type { Page } from 'puppeteer-core';
import { clips } from '../../src/content/home';
import { levels } from '../../src/content/levels';
import { disconnect, open } from './helpers';

declare global {
  interface Window { __marker?: string; __dirs?: string[] }
}

afterAll(disconnect);

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * Clicks a link the way a reader taps it: scrolled to the middle of the screen first, then a moment for any pop-in to
 * settle (a panel that pops in moves while it enters, so a click on its first frame can miss).
 */
async function tap(page: Page, selector: string) {
  await page.$eval(selector, e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(150);
  await page.click(selector);
}

/** The player's state: open or not, its heading and credit line, its video's file and whether it plays. */
const player = (page: Page) => page.evaluate(() => {
  const d = document.querySelector<HTMLDialogElement>('dialog.viewer')!, v = d.querySelector('video')!;
  return { open: d.open, name: d.querySelector('h2')!.textContent, credit: d.querySelector('.credits')!.textContent,
    src: v.src && new URL(v.src).pathname, playing: !v.paused && v.currentTime > 0.2, focus: document.activeElement?.className ?? '' };
});

const playing = (page: Page) => page
  .waitForFunction(() => { const v = document.querySelector<HTMLVideoElement>('dialog.viewer video')!; return !v.paused && v.currentTime > 0.2; },
    { timeout: 8000 }).then(() => true, () => false);

test("a game card slides to its page without a reload, and BACK TO MENU slides back to the home's games", async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    await page.evaluate(() => {
      window.__marker = 'kept';
      window.__dirs = [];
      document.addEventListener('astro:before-swap', e => window.__dirs!.push((e as Event & { direction: string }).direction));
    });
    await tap(page, '#games li a');
    await page.waitForFunction(p => location.pathname === p, {}, levels[0].path);
    await page.waitForSelector('.level-end a[href="/#games"]');
    // A click during the slide is lost, and on a busy computer the slide takes longer: wait until it has ended.
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-astro-transition'));
    await tap(page, '.level-end a[href="/#games"]');
    await page.waitForFunction(() => location.pathname === '/' && document.querySelector('#games') !== null);
    await sleep(400);
    expect(await page.evaluate(() => [window.__marker, window.__dirs])).toEqual(['kept', ['forward', 'back']]);
  } finally {
    await close();
  }
});

test('with motion on, a panel below the screen pops in as it scrolls into view', async () => {
  const { page, close } = await open(levels[0].path, { width: 1280, height: 800 });
  try {
    const panel = () => page.evaluate(() => {
      const e = document.querySelector('.level-end.pop')!;
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return { animation: s.animationName, opacity: Number(s.opacity), wholly: r.top >= 0 && r.bottom <= innerHeight };
    });
    // A scroll-driven animation takes hold with the page's first drawn frame; read before it, the panel still looks shown.
    const drawn = () => page.evaluate(async () => { for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r)); });
    await drawn();
    expect(await panel(), 'the level end, below the screen').toEqual({ animation: 'pop', opacity: 0, wholly: false });
    await page.evaluate(() => document.querySelector('.level-end.pop')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await drawn();
    expect(await panel(), 'the level end, scrolled in').toEqual({ animation: 'pop', opacity: 1, wholly: true });
  } finally {
    await close();
  }
});

// Guard: nothing moved before the motion step either.
// No words rest half-faded where a reader stops: a pop finishes within a short scroll (12-12).
test('with motion on, a panel whose top has reached the middle of the screen has popped in fully', async () => {
  const half: string[] = [];
  for (const [width, height] of [[1280, 800], [375, 667]] as const) {
    for (const path of levels.map(l => l.path)) {
      const selector = '.write-up';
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

test('with motion turned off nothing animates: no hover, transition or page slide', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800, reducedMotion: true });
  try {
    // Every animation the page holds, finished ones too.
    const running = () => page.evaluate(() => document.getAnimations()
      .map(a => `${(a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? 'an animation'} (${a.playState})`));
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await sleep(200);
    expect(await running(), 'after scrolling to the bottom').toEqual([]);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'scrolling to a section').toBe('auto');
    await page.hover('#games li a');
    expect(await running(), 'hovering a game card').toEqual([]);
    const durations = await page.evaluate(() => [...document.querySelectorAll('a.trailer, #games li img, .place img, .shot img, .print, .bar a')]
      .flatMap(e => getComputedStyle(e).transitionDuration.split(', ')));
    expect([...new Set(durations)], 'transitions').toEqual(['0s']);
    await page.click('#games li a');
    for (let i = 0; i < 6; i++) {
      expect(await running(), 'switching to the game page').toEqual([]);
      await sleep(50);
    }
    await page.waitForFunction(p => location.pathname === p, {}, levels[0].path);
    expect(await running(), 'on the game page').toEqual([]);
  } finally {
    await close();
  }
});

test('before a tap the home loads no video; a clip link opens the player, which plays only that clip', async () => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) {
    const { page, requests, errors, close } = await open('/', { width, height });
    try {
      await page.evaluate(async () => {   // every lazy picture asks for its file
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 120)); }
        scrollTo({ top: 0, behavior: 'instant' });
      });
      await page.waitForNetworkIdle({ idleTime: 300 });
      const videos = () => requests.map(u => new URL(u).pathname).filter(p => /\.(mp4|vtt)$/.test(p));
      expect(videos(), `before a tap at ${width} px`).toEqual([]);
      await tap(page, 'a[data-clip="door"]');
      expect(await playing(page), 'the clip plays').toBe(true);
      expect(await player(page)).toMatchObject({ open: true, name: clips.door.name, credit: clips.door.credit, src: clips.door.src });
      expect([...new Set(videos())], 'only its file').toEqual([clips.door.src]);
      expect(errors, 'page errors').toEqual([]);
    } finally {
      await close();
    }
  }
});

test('by keyboard: Enter on a clip link opens the player on its Close button; Escape stops and unloads the clip, and focus comes back', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    await page.focus('a[data-clip="door"]');
    await page.keyboard.press('Enter');
    expect(await playing(page), 'the clip plays').toBe(true);
    expect(await player(page)).toMatchObject({ open: true, name: clips.door.name, focus: 'close' });
    await page.keyboard.press('Escape');
    // The dialog's close event comes a moment after it shuts: wait for its handler, not just for the dialog.
    await page.waitForFunction(() => {
      const d = document.querySelector<HTMLDialogElement>('dialog.viewer')!, v = d.querySelector('video')!;
      return !d.open && v.paused && !v.hasAttribute('src');
    }, { timeout: 3000 }).catch(() => {});
    const after = await page.evaluate(() => {
      const v = document.querySelector<HTMLVideoElement>('dialog.viewer video')!;
      return { paused: v.paused, src: v.getAttribute('src'), focus: document.activeElement?.getAttribute('data-clip') === 'door' };
    });
    expect(after).toEqual({ paused: true, src: null, focus: true });
  } finally {
    await close();
  }
});

test('the reel opens in a wide player; the close button and a tap on the dim backdrop close it', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    await tap(page, 'a[data-clip="reel"]');
    expect(await playing(page), 'the reel plays').toBe(true);
    expect(await page.evaluate(() => {
      const v = document.querySelector<HTMLVideoElement>('dialog.viewer video')!;
      return [document.querySelector('dialog.viewer .player')!.classList.contains('wide'), v.width, v.height];
    })).toEqual([true, 1280, 720]);
    await page.click('dialog.viewer .close');
    await page.waitForFunction(() => !document.querySelector<HTMLDialogElement>('dialog.viewer')!.open, { timeout: 2000 });
    await tap(page, 'a[data-clip="street"]');
    expect(await player(page)).toMatchObject({ open: true, name: clips.street.name });
    expect(await page.evaluate(() => document.querySelector('dialog.viewer .player')!.classList.contains('wide')), 'a tall clip').toBe(false);
    await page.mouse.click(5, 5);   // the backdrop, outside the player
    await page.waitForFunction(() => !document.querySelector<HTMLDialogElement>('dialog.viewer')!.open, { timeout: 2000 });
  } finally {
    await close();
  }
});
