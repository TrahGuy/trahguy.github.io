// The game sounds in headless Chrome against the built site: nothing loads before the first click, the first click
// loads all five, mute stops every download and is remembered, and blocked storage breaks nothing.
import type { Page } from 'puppeteer-core';
import { levels } from '../../src/content/levels';
import { CUE_FILE, CUES } from '../../src/scripts/sound-core';
import { disconnect, open } from './helpers';

afterAll(disconnect);

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** The paths of the requests made under /sound/, in order. */
const sounds = (requests: string[]) => requests.map(u => new URL(u).pathname).filter(p => p.startsWith('/sound/'));

/** The mute button's aria-pressed, once the page's script has shown the button. */
async function pressed(page: Page) {
  await page.waitForSelector('[data-mute]:not([hidden])', { timeout: 2000 });
  return page.$eval('[data-mute]', b => b.getAttribute('aria-pressed'));
}

/** Clicks the mute button, once the page's script has shown it. */
async function clickMute(page: Page) {
  await page.waitForSelector('[data-mute]:not([hidden])', { timeout: 2000 });
  await page.click('[data-mute]');
}

/** Clicks a link as a reader taps it: in the middle of the screen, after the pop-in settles. */
async function tap(page: Page, selector: string) {
  await page.$eval(selector, e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(150);
  await page.click(selector);
}

test('nothing is downloaded before the first click: hovering, tabbing and scrolling fetch no sound', async () => {
  for (const path of ['/', levels[0].path]) {   // a direct visit to a level page too: Review Focus 3
    const { page, requests, close } = await open(path, { width: 1280, height: 800 });
    try {
      for (const el of await page.$$('[data-cue]')) if (await el.isVisible()) await el.hover();
      for (let i = 0; i < 10; i++) await page.keyboard.press('Tab');
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await sleep(500);
      expect(sounds(requests), path).toEqual([]);
    } finally {
      await close();
    }
  }
});

test('the first click fetches the five sounds, so the check sees what it guards', async () => {
  const { page, requests, close } = await open('/', { width: 1280, height: 800 });
  try {
    await page.click('.title-screen .start');
    for (const until = Date.now() + 2000; sounds(requests).length < CUES.length && Date.now() < until;) await sleep(50);
    await sleep(200);   // and nothing more after them
    expect(sounds(requests).sort()).toEqual(CUES.map(c => CUE_FILE[c]).sort());
  } finally {
    await close();
  }
});

test('muted, clicks fetch nothing', async () => {
  const { page, requests, close } = await open('/', { width: 1280, height: 800 });
  try {
    await clickMute(page);
    await page.click('.title-screen .start');
    await sleep(1000);
    expect(sounds(requests)).toEqual([]);
  } finally {
    await close();
  }
});

test('mute is remembered across pages and visits', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    await clickMute(page);
    expect(await pressed(page), 'after the click').toBe('true');
    await tap(page, '#menu .tile');
    await page.waitForFunction(p => location.pathname === p, {}, levels[0].path);
    expect(await pressed(page), 'on the level ENTER led to').toBe('true');
    await page.reload({ waitUntil: 'load' });
    expect(await pressed(page), 'after a reload').toBe('true');
    const again = await page.browserContext().newPage();
    await again.goto(new URL('/', page.url()).href, { waitUntil: 'load' });
    expect(await pressed(again), 'a new page on "/"').toBe('true');
  } finally {
    await close();
  }
});

test('the mute button draws its state: the speaker with its waves, crossed out once pressed', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    const drawn = () => page.$$eval('[data-mute] svg', svgs => svgs
      .filter(s => getComputedStyle(s).display !== 'none').map(s => s.getAttribute('class')));
    expect(await pressed(page)).toBe('false');
    expect(await drawn(), 'sound on').toEqual(['sound-on']);
    await clickMute(page);
    expect(await drawn(), 'muted').toEqual(['sound-off']);
  } finally {
    await close();
  }
});

test('with storage blocked, mute still toggles and nothing throws', async () => {   // Review Focus 5
  const { page, errors, close } = await open('/', { width: 1280, height: 800, blockStorage: true });
  try {
    await clickMute(page);
    expect([await pressed(page), errors]).toEqual(['true', []]);
  } finally {
    await close();
  }
});
