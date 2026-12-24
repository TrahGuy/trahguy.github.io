// The show itself in headless Chrome: the opening's moving scene, an episode's English subtitles in the player, and the
// draft-to-finished slider by mouse, by keyboard and without script.
import type { Page } from 'puppeteer-core';
import { episodes, opening } from '../../src/content/episodes';
import { disconnect, open } from './helpers';

afterAll(disconnect);

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const isScene = (u: string) => (Object.values(opening.scene) as string[]).includes(new URL(u).pathname);
const moving = (page: Page) => page.$eval('video.moving', v => !(v as HTMLVideoElement).paused);
const movingIs = (page: Page, on: boolean) => page.waitForFunction(
  want => { const v = document.querySelector<HTMLVideoElement>('video.moving')!; return v.classList.contains('on') && !v.paused === want; }, { timeout: 8000 }, on)
  .then(() => true, () => false);

test('the opening moves on its own, and rests while it is off the screen, while the player is open and while it is held', async () => {
  const { page, errors, close } = await open('/', { width: 1440, height: 900 });
  try {
    expect(await movingIs(page, true), 'starts by itself').toBe(true);
    await page.evaluate(() => document.querySelector('#work')!.scrollIntoView({ behavior: 'instant' }));
    expect(await movingIs(page, false), 'rests off the screen').toBe(true);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    expect(await movingIs(page, true), 'goes on').toBe(true);
    await page.click('a.trailer');
    expect(await movingIs(page, false), 'rests behind the player').toBe(true);
    await page.keyboard.press('Escape');
    expect(await movingIs(page, true), 'goes on once the player is closed').toBe(true);
    await page.click('[data-hold]');
    expect([await movingIs(page, false), await page.$eval('[data-hold]', b => b.getAttribute('aria-pressed'))], 'held').toEqual([true, 'true']);
    await page.evaluate(() => document.querySelector('#work')!.scrollIntoView({ behavior: 'instant' }));
    await sleep(200);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await sleep(300);
    expect(await moving(page), 'stays held').toBe(false);
    await page.click('[data-hold]');
    expect(await movingIs(page, true), 'let go').toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await close();
  }
});

test('the still and the moving scene fill exactly the same place, also when a phone is turned on its side', async () => {
  const { page, close } = await open('/', { width: 1440, height: 900 });
  try {
    for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [390, 844], [844, 390], [375, 812]]) {
      await page.setViewport({ width, height });
      expect(await movingIs(page, true), `plays at ${width} px`).toBe(true);
      const at = await page.evaluate(() => {
        const [still, scene] = ['.scene img', 'video.moving'].map(s => document.querySelector(s)!.getBoundingClientRect());
        const file = (u: string) => u.split('/').pop()!.split('.')[0];
        return { off: Math.max(...(['left', 'top', 'right', 'bottom'] as const).map(k => Math.abs(still[k] - scene[k]))),
          same: file(document.querySelector<HTMLImageElement>('.scene img')!.currentSrc) === file(document.querySelector<HTMLVideoElement>('video.moving')!.currentSrc) };
      });
      expect(at.same, `the same picture at ${width} px`).toBe(true);
      expect(at.off, `at ${width} px`).toBeLessThanOrEqual(1);
    }
  } finally {
    await close();
  }
});

test.each([['less motion', { reducedMotion: true }],
  ['less data', { init: `Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' } });` }],
  ['a slow connection', { init: `Object.defineProperty(navigator, 'connection', { value: { effectiveType: '3g' } });` }]])(
  'with %s the opening stays a still: no moving scene is downloaded, and there is nothing to pause', async (_, opts) => {
    const { page, requests, close } = await open('/', { width: 390, height: 844, ...opts });
    try {
      await sleep(1000);
      expect(requests.filter(isScene)).toEqual([]);
      expect(await page.$eval('[data-hold]', b => (b as HTMLElement).hidden)).toBe(true);
      expect(await page.$eval('.scene img', i => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    } finally {
      await close();
    }
  });

/** The player's subtitles: whether they show, how big they are beside the picture, and the words at a moment. */
const subtitles = (page: Page) => page.evaluate(async () => {
  const v = document.querySelector<HTMLVideoElement>('dialog.viewer video')!, tracks = v.textTracks;
  for (let i = 0; i < 80 && (v.readyState < 1 || !tracks[0]?.cues?.length); i++) await new Promise(r => setTimeout(r, 100));
  const { width, height, top, bottom } = v.getBoundingClientRect(), box = v.closest('dialog')!.getBoundingClientRect();
  return { count: v.querySelectorAll('track').length, mode: tracks[0]?.mode, language: tracks[0]?.language, cues: tracks[0]?.cues?.length ?? 0,
    size: parseFloat(getComputedStyle(v, '::cue').fontSize) / height, shape: width / height, fits: box.top >= 0 && box.bottom <= innerHeight && top >= 0 && bottom <= innerHeight };
});

test('an episode opens with its English subtitles on; turned off, they stay off for the next one; closing takes them away', async () => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) {
    const { page, requests, errors, close } = await open('/', { width, height });
    try {
      const [first, second] = episodes;
      await page.focus(`a[data-clip="${first.slug}"]`);
      await page.keyboard.press('Enter');
      const on = await subtitles(page);
      expect(on, `at ${width} px`).toMatchObject({ count: 1, mode: 'showing', language: 'en', fits: true });
      expect(on.cues).toBeGreaterThan(5);
      expect(on.shape).toBeCloseTo(9 / 16, 2);
      await page.$eval('dialog.viewer video', v => { (v as HTMLVideoElement).textTracks[0].mode = 'hidden'; });   // as the video's own menu does
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog.viewer video')!.hasAttribute('src'), { timeout: 3000 });
      expect(await page.$$eval('dialog.viewer track', t => t.length), 'closed').toBe(0);
      await page.focus(`a[data-clip="${second.slug}"]`);
      await page.keyboard.press('Enter');
      expect(await subtitles(page), 'the next one').toMatchObject({ count: 1, mode: 'hidden' });
      const files = requests.map(u => new URL(u).pathname).filter(p => p.startsWith('/episodes/') && !p.endsWith('.webp'));
      expect([...new Set(files)].sort(), 'only what was opened').toEqual([first, second].flatMap(e => [`/episodes/${e.slug}.en.vtt`, `/episodes/${e.slug}.mp4`]).sort());
      expect(errors).toEqual([]);
    } finally {
      await close();
    }
  }
});

test('the slider follows the mouse and the arrow keys, and its line sits where the two pictures meet', async () => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) {
    const { page, close } = await open('/', { width, height, reducedMotion: true });
    try {
      await page.$eval('.compare', e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('.compare img')].every(i => i.complete && i.naturalWidth > 0));
      const at = () => page.evaluate(() => {
        const p = document.querySelector('.compare .was')!.getBoundingClientRect(), e = document.querySelector('.edge')!.getBoundingClientRect();
        const inset = getComputedStyle(document.querySelector('.compare .now')!).clipPath.match(/[\d.]+%/)?.[0] ?? '';
        return { edge: ((e.left + e.right) / 2 - p.left) / p.width * 100, cut: parseFloat(inset), value: Number(document.querySelector<HTMLInputElement>('[data-compare]')!.value) };
      });
      const box = await page.$eval('.compare .was', e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
      expect((await at()).value).toBe(50);
      await page.mouse.move(box.x + box.w / 2, box.y + box.h * 0.7);   // anywhere along the line, not only on the knob
      await page.mouse.down();
      await page.mouse.move(box.x + box.w * 0.2, box.y + box.h * 0.6, { steps: 6 });
      await page.mouse.up();
      const dragged = await at();
      expect(Math.abs(dragged.edge - 20), `dragged to a fifth at ${width} px: ${JSON.stringify(dragged)}`).toBeLessThanOrEqual(2);
      expect(Math.abs(dragged.edge - dragged.cut)).toBeLessThanOrEqual(1);
      await page.keyboard.press('ArrowRight');
      expect((await at()).value).toBe(dragged.value + 1);
      await page.keyboard.press('End');
      expect(await at()).toMatchObject({ value: 100, cut: 100 });
      expect(await page.$eval('[data-compare]', e => getComputedStyle(e).touchAction), 'a finger can still scroll the page over it').toBe('pan-y');
    } finally {
      await close();
    }
  }
});

test('without script the draft and the finished picture stand side by side, both whole, with no slider', async () => {
  const { page, close } = await open('/', { width: 1440, height: 900 });
  try {
    await page.setJavaScriptEnabled(false);
    await page.reload({ waitUntil: 'load' });
    // Turning scripts back on would change the stylesheet's own (scripting) test, so the browser's inspector reads this.
    const cdp = await page.createCDPSession();
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    const style = async (selector: string, name: string) => {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      return (await cdp.send('CSS.getComputedStyleForNode', { nodeId })).computedStyle.find(p => p.name === name)!.value;
    };
    const box = async (selector: string) => {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      const { border } = (await cdp.send('DOM.getBoxModel', { nodeId })).model;
      return { left: border[0], top: border[1], right: border[2] };
    };
    const [was, now] = [await box('.compare .was'), await box('.compare .now')];
    expect({ apart: was.right <= now.left, level: was.top === now.top, clip: await style('.compare .now', 'clip-path'), slider: await style('[data-compare]', 'display') })
      .toEqual({ apart: true, level: true, clip: 'none', slider: 'none' });
  } finally {
    await close();
  }
});
