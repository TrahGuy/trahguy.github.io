// The sounds in headless Chrome against the built site. The home plays its quiet cinematic set and the game pages
// their arcade set: nothing loads before the first click, the first click loads that page's set only, mute stops every
// download, cuts a sound short and is remembered across pages and visits, blocked storage breaks nothing, one sound
// plays at a time, and none plays over a video.
import type { Page } from 'puppeteer-core';
import { bonus } from '../../src/content/bonus';
import { levels } from '../../src/content/levels';
import { CUE_FILE, SOUNDS } from '../../src/scripts/sound-core';
import { disconnect, open } from './helpers';

declare global {
  interface Window { __sounds: { n: number; at: number; what: 'start' | 'stop'; seconds?: number }[]; __playingAt?: number }
}

afterAll(disconnect);

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** The paths of the requests made under /sound/, in order. */
const sounds = (requests: string[]) => requests.map(u => new URL(u).pathname).filter(p => p.startsWith('/sound/'));

/** Logs every sound the page starts and stops, and when a video starts playing, before any page script runs. */
const PROBE = `window.__sounds = [];
  const start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop;
  let n = 0;
  AudioBufferSourceNode.prototype.start = function (...a) {
    this.__n = n++;
    window.__sounds.push({ n: this.__n, at: performance.now(), what: 'start', seconds: this.buffer && this.buffer.duration });
    return start.apply(this, a);
  };
  AudioBufferSourceNode.prototype.stop = function (...a) {
    window.__sounds.push({ n: this.__n, at: performance.now(), what: 'stop' });
    return stop.apply(this, a);
  };
  document.addEventListener('playing', () => { window.__playingAt ??= performance.now(); }, true);`;

const log = (page: Page) => page.evaluate(() => window.__sounds);
const starts = async (page: Page, count: number) => page
  .waitForFunction(c => window.__sounds.filter(s => s.what === 'start').length >= c, { timeout: 3000 }, count).then(() => true, () => false);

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

/** Clicks a link as a reader taps it: in the middle of the screen, after any pop-in settles. */
async function tap(page: Page, selector: string) {
  await page.$eval(selector, e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(150);
  await page.click(selector);
}

test('nothing is downloaded before the first click: hovering, tabbing and scrolling fetch no sound', async () => {
  for (const path of ['/', levels[0].path]) {   // a direct visit to a level page too: Review Focus 3
    const { page, requests, close } = await open(path, { width: 1280, height: 800 });
    try {
      for (const el of await page.$$('[data-cue]')) {
        if (!await el.isVisible()) continue;
        // The street slides with the page's scroll, so a place further along is reached by going there first, as a reader does.
        if (await el.evaluate(e => e.closest('.place') !== null)) {
          await el.focus();
          await sleep(150);
        }
        await el.hover();
      }
      for (let i = 0; i < 10; i++) await page.keyboard.press('Tab');
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await sleep(500);
      expect(sounds(requests), path).toEqual([]);
    } finally {
      await close();
    }
  }
});

test("the first click fetches that page's set only: the cinematic six on the home, the arcade five on a game page", async () => {
  for (const [path, selector, set] of [['/', '.bar a[href="#process"]', SOUNDS.cinematic], [levels[0].path, 'header.topbar a.name', SOUNDS.arcade]] as const) {
    const { page, requests, close } = await open(path, { width: 1280, height: 800 });
    try {
      await page.click(selector);
      for (const until = Date.now() + 2000; sounds(requests).length < set.cues.length && Date.now() < until;) await sleep(50);
      await sleep(200);   // and nothing more after them
      expect(sounds(requests).sort(), path).toEqual(set.cues.map(c => CUE_FILE[c]).sort());
    } finally {
      await close();
    }
  }
});

test('muted, clicks fetch nothing', async () => {
  const { page, requests, close } = await open('/', { width: 1280, height: 800, reducedMotion: true });   // jumps, so clicks land
  try {
    await clickMute(page);
    await page.click('.bar a[href="#process"]');
    await page.click('a[data-clip="door"]');
    await sleep(1000);
    expect(sounds(requests)).toEqual([]);
  } finally {
    await close();
  }
});

test('mute is remembered across pages and visits, from the home to a game page and back', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    await clickMute(page);
    expect(await pressed(page), 'after the click').toBe('true');
    await tap(page, '#games li a');
    await page.waitForFunction(p => location.pathname === p, {}, levels[0].path);
    expect(await pressed(page), 'on the game page the card led to').toBe('true');
    await page.reload({ waitUntil: 'load' });
    expect(await pressed(page), 'after a reload').toBe('true');
    const again = await page.browserContext().newPage();
    await again.goto(new URL('/', page.url()).href, { waitUntil: 'load' });
    expect(await pressed(again), 'a new page on "/"').toBe('true');
  } finally {
    await close();
  }
});

test('the mute button draws its state: the speaker with its waves, crossed out once pressed, on the home and a game page', async () => {
  for (const path of ['/', levels[0].path]) {
    const { page, close } = await open(path, { width: 1280, height: 800 });
    try {
      const drawn = () => page.$$eval('[data-mute] svg', svgs => svgs
        .filter(s => getComputedStyle(s).display !== 'none').map(s => s.getAttribute('class')));
      expect(await pressed(page)).toBe('false');
      expect(await drawn(), `sound on, ${path}`).toEqual(['sound-on']);
      await clickMute(page);
      expect(await drawn(), `muted, ${path}`).toEqual(['sound-off']);
    } finally {
      await close();
    }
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

test("turning sound back on plays the home's toggle cue, and muting cuts a sound short", async () => {
  const { page, close } = await open('/', { width: 1280, height: 800, init: PROBE, reducedMotion: true });
  try {
    await clickMute(page);
    await clickMute(page);   // sound back on
    expect(await starts(page, 1), 'a cue plays').toBe(true);
    const [first] = await log(page);
    const [toggle, press] = await page.evaluate(async files => {
      const audio = new OfflineAudioContext(1, 1, 44100);
      return Promise.all(files.map(async f => (await audio.decodeAudioData(await (await fetch(f)).arrayBuffer())).duration));
    }, [CUE_FILE.toggle, CUE_FILE.press]);
    // Decoded at two sample rates, the same file's length differs in the fifth decimal.
    expect(first.seconds, 'the toggle cue, by its length').toBeCloseTo(toggle, 3);
    expect(Math.abs(toggle - press), 'a length only the toggle cue has').toBeGreaterThan(0.01);
    // Muted from inside the page as the click's cue starts: it lasts an eighth of a second, and could end on the way there.
    await page.evaluate(async () => {
      const begun = () => window.__sounds.filter(s => s.what === 'start').length;
      const before = begun(), asked = performance.now();
      document.querySelector<HTMLElement>('.bar a[href="#process"]')!.click();
      while (begun() === before && performance.now() - asked < 3000) await new Promise(r => setTimeout(r));
      document.querySelector<HTMLElement>('[data-mute]')!.click();
    });
    expect(await starts(page, 2), 'the click plays').toBe(true);
    const after = await log(page);
    const last = after.filter(s => s.what === 'start').at(-1)!;
    expect(after.some(s => s.what === 'stop' && s.n === last.n), 'muting stops the cue still sounding').toBe(true);
  } finally {
    await close();
  }
});

test('one sound at a time: a new click stops the cue still sounding', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800, init: PROBE, reducedMotion: true });
  try {
    await page.click('.bar a[href="#process"]');
    expect(await starts(page, 1), 'the first click plays').toBe(true);
    await page.click('.bar a[href="#episodes"]');
    expect(await starts(page, 2), 'the second click plays').toBe(true);
    const events = await log(page);
    const second = events.filter(s => s.what === 'start')[1];
    const stop = events.find(s => s.what === 'stop' && s.n === 0);
    const firstEnds = events[0].at + events[0].seconds! * 1000;
    // Either the first cue had already ended, or it was stopped before the second began.
    expect(firstEnds <= second.at || (stop !== undefined && stop.at <= second.at), JSON.stringify(events)).toBe(true);
  } finally {
    await close();
  }
});

test("no cue sounds over a video: one still sounding stops as the video starts, and none starts while it plays", async () => {
  const home = await open('/', { width: 1280, height: 800, init: PROBE });
  try {
    await home.page.$eval('a[data-clip="door"]', e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await home.page.click('a[data-clip="door"]');
    await home.page.waitForFunction(() => window.__playingAt !== undefined, { timeout: 8000 });
    await sleep(300);
    const events = await log(home.page);
    const playingAt = await home.page.evaluate(() => window.__playingAt!);
    for (const s of events.filter(e => e.what === 'start')) {
      const stop = events.find(e => e.what === 'stop' && e.n === s.n);
      const ends = Math.min(s.at + s.seconds! * 1000, stop?.at ?? Infinity);
      expect(ends, `cue ${s.n} ends by the time the video plays`).toBeLessThanOrEqual(playingAt + 50);
    }
  } finally {
    await home.close();
  }
  const { page, close } = await open(bonus.path, { width: 1280, height: 800, init: PROBE });
  try {
    const buttons = await page.$$('figure.clip button.clip-play');
    await buttons[0].click();
    await page.waitForFunction(() => window.__playingAt !== undefined, { timeout: 8000 });
    await sleep(300);
    const before = (await log(page)).filter(s => s.what === 'start').length;
    await page.$eval('.level-end a', a => a.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.hover('.level-end a');
    await sleep(300);
    expect((await log(page)).filter(s => s.what === 'start').length, 'no hover blip while the clip plays').toBe(before);
  } finally {
    await close();
  }
});
