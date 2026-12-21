// Bonus level 2's clips, read in headless Chrome against the built site: eight clips in three series, each playing
// inline from its own button, one at a time across the series; none downloads before its tap; a clip with no sound
// plays and says so; and the page holds on a phone and on a direct visit.
// "Guard" marks a check the site already passed when it was written: each was proven once with a deliberate break.
import type { Page } from 'puppeteer-core';
import { bonus } from '../../src/content/bonus';
import { videos } from '../../src/content/videos';
import { disconnect, open } from './helpers';

declare global {
  interface Window { __clip?: HTMLVideoElement }
}

afterAll(disconnect);

const clips = videos.series.flatMap(s => s.clips);
const slugs = clips.map(c => c.slug);
const video = (slug: string) => `figure#${slug} video`;
const button = (slug: string) => `figure#${slug} button.clip-play`;
/** Waits up to `ms` for the video to be playing, or paused; false if it never is. */
const until = (page: Page, selector: string, state: 'playing' | 'paused', ms = 2000) => page
  .waitForFunction((s, paused) => document.querySelector<HTMLVideoElement>(s)!.paused === paused, { timeout: ms },
    selector, state === 'paused')
  .then(() => true, () => false);

// Guard. Motion off, so every panel is read at rest, at its full size.
test('at 375 px the clips sit 2 per row, each format tag stays on one line, and nothing is wider than the screen', async () => {
  const { page, close } = await open(videos.path, { width: 375, height: 667, reducedMotion: true });
  try {
    const { rows, parts, scrollWidth, innerWidth } = await page.evaluate(() => ({
      // Each series' clips, each as its top and left edge.
      rows: [...document.querySelectorAll('section.series')].map(s => [...s.querySelectorAll('figure.clip')].map(f => {
        const r = f.getBoundingClientRect();
        return { top: Math.round(r.top + scrollY), left: Math.round(r.left) };
      })),
      // The parts with the longest words: the head, the steps, each series' heading and lines, the clip cards and their
      // format tags, and the level's end. `spills` is words running past their own part's edge.
      parts: [...document.querySelectorAll('.project-head > *, .write-up p, .process li, .series, .series h2, .series .lines p, '
        + 'figure.clip, figure.clip .format, figure.clip figcaption > *, .series > .btn, .level-end a')].map(e => {
        const r = e.getBoundingClientRect();
        return { what: `${e.tagName.toLowerCase()}.${e.className} "${e.textContent!.trim().slice(0, 24)}"`, left: r.left, right: r.right,
          spills: e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1 };
      }),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth,
    }));
    expect(rows.map(r => r.length), 'clips in each series').toEqual(videos.series.map(s => s.clips.length));
    for (const series of rows) {
      for (let i = 0; i < series.length; i += 2) expect(series[i + 1].top, 'two per row').toBe(series[i].top);
      for (let i = 2; i < series.length; i += 2) expect(series[i].top, 'each row under the one before').toBeGreaterThan(series[i - 2].top);
      expect(new Set(series.map(c => c.left)).size, 'two left edges').toBe(2);
    }
    expect(scrollWidth, 'nothing wider than the screen').toBeLessThanOrEqual(innerWidth);
    expect(parts.length, 'the parts read').toBeGreaterThan(50);
    expect(parts.filter(p => p.left < 0 || p.right > innerWidth || p.spills), 'parts past the screen, or words past their part').toEqual([]);
    // Each format tag on one line, as each line box has its own top: STAY ONE YEAR took two here until 12-21.
    const tags = await page.evaluate(() => [...document.querySelectorAll('figure.clip .format')].map(e => {
      const range = document.createRange();
      range.selectNodeContents(e);
      return [e.textContent!.trim(), new Set([...range.getClientRects()].map(r => Math.round(r.top))).size];
    }));
    expect(tags.filter(([, lines]) => lines !== 1), 'format tags on more than one line').toEqual([]);
    expect(tags).toHaveLength(6);
  } finally {
    await close();
  }
});

// The count is a plain ink tag: a green dot marks a status, and the Lamplight Pixels page keeps the dot on its own.
test('the count tag carries no dot, and the Lamplight Pixels status keeps its dot', async () => {
  const before = async (path: string, selector: string) => {
    const { page, close } = await open(path, { width: 1280, height: 800 });
    try {
      return await page.$eval(selector, e => [e.textContent!.trim(), getComputedStyle(e, '::before').content]);
    } finally {
      await close();
    }
  };
  expect(await before(videos.path, '#ai-videos .project-head .count'), 'the count').toEqual([videos.count, 'none']);
  const [status, dot] = await before(bonus.path, '.project-head .status');
  expect([status, dot.includes('●')], 'the Lamplight Pixels status').toEqual([bonus.status, true]);
});

// Guard.
test.each([[1280, 800], [375, 667]])('no clip is downloaded before its play button is tapped, at %i × %i px', async (width, height) => {
  const { page, requests, close } = await open(videos.path, { width, height });
  try {
    // Scroll through the page, so every lazy file is asked for.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
        scrollTo(0, y);
        await new Promise(r => setTimeout(r, 100));
      }
    });
    await page.waitForNetworkIdle({ idleTime: 300 });
    expect(requests.filter(u => u.includes('/shorts/')).map(u => new URL(u).pathname).sort(), 'from /shorts/: the eight posters, and no clip')
      .toEqual(slugs.map(s => `/shorts/${s}.webp`).sort());
  } finally {
    await close();
  }
});

// Guard.
test('starting a clip in one series pauses a clip playing in another', async () => {
  const { page, close } = await open(videos.path, { width: 1280, height: 800 });
  try {
    await page.click(button('blip-freeze-dance'));
    expect(await until(page, video('blip-freeze-dance'), 'playing'), 'the first series: Freeze Dance plays').toBe(true);
    await page.click(button('the-pool'));
    expect(await until(page, video('the-pool'), 'playing'), 'the second series: The Pool plays').toBe(true);
    expect(await until(page, video('blip-freeze-dance'), 'paused'), 'Freeze Dance pauses').toBe(true);
    await page.click(button('stage-opening'));
    expect(await until(page, video('stage-opening'), 'playing'), 'the third series: the opening shot plays').toBe(true);
    expect(await until(page, video('the-pool'), 'paused'), 'The Pool pauses').toBe(true);
  } finally {
    await close();
  }
});

test('Enter on a clip button plays it and moves focus to the clip', async () => {
  const { page, close } = await open(videos.path, { width: 1280, height: 800 });
  try {
    await page.focus(button('blip-last-slice'));
    await page.keyboard.press('Enter');
    expect(await until(page, video('blip-last-slice'), 'playing'), 'the clip plays').toBe(true);
    expect(await page.evaluate(s => document.activeElement === document.querySelector(s), video('blip-last-slice')), 'focus is on the clip')
      .toBe(true);
  } finally {
    await close();
  }
});

// Guard.
test('a silent clip plays, and its card says NO SOUND', async () => {
  const { page, close } = await open(videos.path, { width: 1280, height: 800 });
  try {
    // Only the clips whose files have no sound say so.
    expect(await page.evaluate(() => [...document.querySelectorAll('figure.clip')].filter(f => f.querySelector('.silent')).map(f => f.id)))
      .toEqual(clips.filter(c => c.silent).map(c => c.slug));
    await page.click(button('stage-street'));
    expect(await until(page, video('stage-street'), 'playing'), 'the clip plays within 2 s').toBe(true);
    const moves = await page.waitForFunction(s => document.querySelector<HTMLVideoElement>(s)!.currentTime > 0.2, { timeout: 3000 },
      video('stage-street')).then(() => true, () => false);
    expect(moves, 'its picture moves').toBe(true);
    expect(await page.evaluate(() => {
      const note = document.querySelector('figure#stage-street .silent')!;
      return [note.textContent!.trim(), window.__look.visible(note)];
    }), 'its card').toEqual(['NO SOUND', true]);
  } finally {
    await close();
  }
});

test('with the site muted, a clip still plays with its own sound', async () => {
  const { page, close } = await open(videos.path, { width: 1280, height: 800 });
  try {
    const pressed = () => page.$eval('button[data-mute]', b => b.getAttribute('aria-pressed'));
    for (let i = 0; i < 2 && (await pressed()) !== 'true'; i++) await page.click('button[data-mute]');
    expect(await pressed(), 'the site is muted').toBe('true');
    await page.click(button('blip-on-my-way'));
    expect(await until(page, video('blip-on-my-way'), 'playing'), 'the clip plays').toBe(true);
    expect(await page.$eval(video('blip-on-my-way'), v => [(v as HTMLVideoElement).muted, (v as HTMLVideoElement).volume > 0]),
      'its own sound').toEqual([false, true]);
  } finally {
    await close();
  }
});

test('leaving the page stops a playing clip', async () => {
  const { page, close } = await open(videos.path, { width: 1280, height: 800 });
  try {
    await page.click(button('blip-penguin-impostor'));
    expect(await until(page, video('blip-penguin-impostor'), 'playing'), 'the clip plays').toBe(true);
    await page.evaluate(s => { window.__clip = document.querySelector<HTMLVideoElement>(s)!; }, video('blip-penguin-impostor'));
    await page.click('.level-end a[href="/#games"]');
    await page.waitForFunction(() => location.pathname === '/', { timeout: 5000 });
    const stopped = await page.waitForFunction(() => window.__clip!.paused, { timeout: 2000 }).then(() => true, () => false);
    expect(stopped, 'the clip stops').toBe(true);
  } finally {
    await close();
  }
});

// Guard. Review Focus 5: arriving straight from a job application, on a phone, with no menu visit before it. Each
// visit is a fresh browser context: nothing cached.
test.each([['BACK TO MENU', '#games'], ['CONTACT ME', '#contact']])(
  'a direct visit shows the head card and the first poster, and %s leads where it says', async (label, place) => {
    const { page, requests, errors, close } = await open(videos.path, { width: 375, height: 667 });
    try {
      const head = await page.evaluate(() => ['.level-badge', 'h1', '.project-head .count'].map(s => {
        const e = document.querySelector(`#ai-videos ${s}`)!;
        return [e.textContent!.trim(), window.__look.visible(e)];
      }));
      expect(head, 'the head card').toEqual([[videos.badge, true], [videos.title, true], [videos.count, true]]);

      // The first clip's poster: the page asked for it itself, it is the right picture, and its frame has a size.
      const first = `/shorts/${slugs[0]}.webp`;
      await page.waitForNetworkIdle({ idleTime: 300 });
      expect(requests.filter(u => u.endsWith(first)), 'the page asked for the first poster').toHaveLength(1);
      expect(await page.evaluate(async s => {
        const v = document.querySelector<HTMLVideoElement>(s)!, picture = new Image();
        picture.src = v.poster;
        await picture.decode();
        return { poster: new URL(v.poster).pathname, size: [picture.naturalWidth, picture.naturalHeight], shows: window.__look.visible(v),
          wide: v.getBoundingClientRect().width > 100 };
      }, video(slugs[0])), 'the first poster').toEqual({ poster: first, size: [540, 960], shows: true, wide: true });

      const link = `.level-end a[href="/${place}"]`;
      expect(await page.$eval(link, a => a.textContent!.trim())).toBe(label);
      await page.click(link);
      await page.waitForFunction(h => location.pathname === '/' && location.hash === h, { timeout: 5000 }, place);
      const lands = await page.waitForFunction(h => {
        const r = document.querySelector(h)!.getBoundingClientRect();
        return r.top < innerHeight && r.bottom > 0;
      }, { timeout: 3000 }, place).then(() => true, () => false);
      expect(lands, `${place} is on screen`).toBe(true);
      expect(errors, 'page errors').toEqual([]);
    } finally {
      await close();
    }
  });
