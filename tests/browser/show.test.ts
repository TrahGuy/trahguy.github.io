// The show itself in headless Chrome: an episode's English subtitles in the player, and the draft-to-finished slider by
// mouse, by keyboard and without script.
import type { Page } from 'puppeteer-core';
import { episodes } from '../../src/content/episodes';
import { disconnect, open } from './helpers';

afterAll(disconnect);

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

test("Mercy's episode opens with its English subtitles on, fetched only then, and they say what is said at that moment", async () => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) {
    const { page, requests, errors, close } = await open('/', { width, height });
    try {
      const asked = () => [...new Set(requests.map(u => new URL(u).pathname).filter(p => /\.(mp4|vtt)$/.test(p)))].sort();
      expect(asked(), 'before a tap').toEqual([]);
      await page.focus('.opening a.watch');
      await page.keyboard.press('Enter');
      expect(await subtitles(page), `at ${width} px`).toMatchObject({ count: 1, mode: 'showing', language: 'en', fits: true });
      const words = (at: number) => page.evaluate(async at => {
        const v = document.querySelector<HTMLVideoElement>('dialog.viewer video')!;
        v.pause();
        if (Math.abs(v.currentTime - at) > 0.01) await new Promise(r => { v.addEventListener('seeked', r, { once: true }); v.currentTime = at; });
        await new Promise(r => setTimeout(r, 60));
        return [...v.textTracks[0].activeCues!].map(c => (c as VTTCue).text.replace(/\n/g, ' '));
      }, at);
      expect(await words(2)).toEqual(['Every night, a man comes home to Mercy.']);   // the first line
      expect(await words(40)).toEqual([]);                                          // nobody speaks
      expect(await words(87.6)).toEqual(["That's you."]);                           // the line the story turns on
      expect(asked()).toEqual(['/purok/mercy.en.vtt', '/purok/mercy.mp4']);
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
