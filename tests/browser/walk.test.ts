// The opening and the walk in headless Chrome: what the first screen holds, and the footprints that press into the path
// as the page scrolls, one for every 100,000 views.
import type { Page } from 'puppeteer-core';
import { EACH, prints } from '../../src/content/growth';
import { disconnect, open } from './helpers';

afterAll(disconnect);

const SIZES = [[1440, 900], [390, 844]] as const;

/** The footprints that show and those that don't, with where each stands on the screen, and the count beside them. */
const walk = (page: Page) => page.evaluate(() => {
  const all = [...document.querySelectorAll('.print')].map(p => ({ shows: getComputedStyle(p).opacity === '1', top: p.getBoundingClientRect().top / innerHeight }));
  return { shown: all.filter(p => p.shows).map(p => p.top), hidden: all.filter(p => !p.shows).map(p => p.top), count: document.querySelector('.count b')!.textContent };
});
const scrollPart = async (page: Page, part: number) => {
  await page.evaluate(p => { const g = document.querySelector<HTMLElement>('.growth')!; scrollTo({ top: p && g.offsetTop - innerHeight + (g.offsetHeight + innerHeight) * p, behavior: 'instant' }); }, part);
  // Three drawn frames: the scroll, the prints it reaches, and their pressing in begun. Then until that ends, 350 ms each.
  await page.evaluate(async () => { for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r)); });
  await page.waitForFunction(() => !document.getAnimations().some(a => a instanceof CSSTransition && a.playState === 'running'), { timeout: 5000 });
};

test('the first screen holds the number, what it counts and both buttons, and leaves her face free', async () => {
  for (const [width, height] of SIZES) {
    const { page, close } = await open('/', { width, height, reducedMotion: true });
    try {
      const { outside, onFace } = await page.evaluate(() => {
        const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const her = box('.scene .mercy'), face = { left: her.left + her.width * 0.24, right: her.left + her.width * 0.69, top: her.top + her.height * 0.05, bottom: her.top + her.height * 0.27 };
        const parts = ['.nametag', '.says', '.clothes', '.counts', '.proof', '.watch', '.write', '.bar nav'].map(s => [s, box(s)] as const);
        return { outside: parts.filter(([, r]) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).map(([s]) => s),
          onFace: parts.filter(([, r]) => r.left < face.right && r.right > face.left && r.top < face.bottom && r.bottom > face.top).map(([s]) => s) };
      });
      expect([outside, onFace], `at ${width} px`).toEqual([[], []]);
    } finally {
      await close();
    }
  }
});

test('the first screen names the show, and a tap on the name goes to its page and leaves the episode alone', async () => {
  for (const [width, height] of SIZES) {
    const { page, requests, close } = await open('/', { width, height, reducedMotion: true });
    try {
      const { lines, underlined, gap } = await page.evaluate(() => {
        const strip = document.querySelector('.opening .counts')!, texts = document.createTreeWalker(strip, NodeFilter.SHOW_TEXT);
        const lines: string[] = [];
        let end = Infinity;
        while (texts.nextNode()) for (const w of texts.currentNode.textContent!.matchAll(/\S+/g)) {
          const r = document.createRange();
          r.setStart(texts.currentNode, w.index);
          r.setEnd(texts.currentNode, w.index + w[0].length);
          const { left, right } = r.getBoundingClientRect();
          if (left < end) lines.push(w[0]); else lines[lines.length - 1] += ` ${w[0]}`;   // a word further left than the last one ends begins a line
          end = right;
        }
        return { lines, underlined: [...strip.querySelectorAll('a')].map(a => getComputedStyle(a).textDecorationLine),
          gap: document.querySelector('.scene .mercy')!.getBoundingClientRect().left - strip.getBoundingClientRect().right };
      });
      expect([lines, underlined], `at ${width} px`).toEqual([width < 640 ? ['views on one episode', 'of Sa Purok Namin'] : ['views on one episode of Sa Purok Namin'], ['underline']]);
      if (width >= 640) expect(gap, 'the strip ends before Mercy').toBeGreaterThan(0);
      await page.evaluate(() => addEventListener('click', e => { document.title = `left alone: ${!e.defaultPrevented}`; e.preventDefault(); }));   // the test stays here
      await page.click('.opening .counts a');
      await new Promise(r => setTimeout(r, 300));
      expect(await page.evaluate(() => [document.title, document.querySelectorAll('dialog[open]').length])).toEqual(['left alone: true', 0]);
      expect(requests.filter(u => /\.(mp4|vtt)$/.test(u))).toEqual([]);
    } finally {
      await close();
    }
  }
});

test('leaves frame the opening on a laptop and part as the page scrolls; a phone, whose picture has none, never loads them', async () => {
  for (const [width, height] of SIZES) {
    const { page, close } = await open('/', { width, height });
    try {
      const leaves = () => page.evaluate(() => ['::before', '::after'].map(e => { const s = getComputedStyle(document.querySelector('.scene picture')!, e); return s.content === 'none' ? null : parseFloat(s.translate) || 0; }));
      const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map(r => new URL(r.name).pathname).filter(p => p.includes('leaf')).sort());
      const still = await leaves();
      await page.evaluate(async () => { scrollTo({ top: innerHeight, behavior: 'instant' }); for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r)); });
      const [left, right] = await leaves();
      if (width < 640) { expect([loaded, still, left, right]).toEqual([[], [null, null], null, null]); continue; }
      expect(loaded).toEqual(['/dawn/leaf-left.webp', '/dawn/leaf-right.webp']);
      expect(still).toEqual([0, 0]);
      expect(left! < -15 && right! > 15, `apart by ${left} and ${right} px`).toBe(true);
    } finally {
      await close();
    }
  }
});

test('wherever the page stops, the footprints come to rest: none keeps going in and out', async () => {
  for (const [width, height] of SIZES) {
    const { page, close } = await open('/', { width, height });
    try {
      const restless = await page.evaluate(async () => {
        const frames = async (n: number) => { for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r)); };
        const growth = document.querySelector<HTMLElement>('.growth')!, from = growth.offsetTop - innerHeight * 0.7, tall = document.querySelector<HTMLElement>('.walk')!.offsetHeight, stops = 30;
        let changes = 0;
        new MutationObserver(list => { changes += list.length; }).observe(growth, { subtree: true, attributeFilter: ['class'] });
        const found: string[] = [];
        for (let i = 0; i < stops; i++) {
          scrollTo({ top: Math.round(from + tall * i / stops), behavior: 'instant' });
          await frames(5);   // the scroll, and the prints it reaches
          changes = 0;
          await frames(10);
          if (changes) found.push(`stop ${i + 1}: ${changes} times in 10 frames`);
        }
        return found;
      });
      expect(restless, `at ${width} px`).toEqual([]);
    } finally {
      await close();
    }
  }
});

test('a footprint presses in as it rises above the lower part of the screen, the count climbs with it, and scrolling back lifts it', async () => {
  for (const [width, height] of SIZES) {
    const { page, errors, close } = await open('/', { width, height });
    try {
      const pressed: number[] = [];
      for (const part of [0, 0.35, 0.5, 0.65, 1, 0.5, 0]) {
        await scrollPart(page, part);
        const { shown, hidden, count } = await walk(page), at = `${part} of the walk at ${width} px`;
        expect(shown.filter(top => top > 0.75), `${at}: pressed too low on the screen`).toEqual([]);
        expect(hidden.filter(top => top < 0.68), `${at}: missing where the visitor looks`).toEqual([]);
        expect(count, at).toBe((shown.length * EACH).toLocaleString('en-US'));
        pressed.push(shown.length);
      }
      const [start, a, b, c, end, back, top] = pressed;
      expect([start, end, back, top], `at ${width} px: ${pressed}`).toEqual([0, prints, b, 0]);
      expect(a > 0 && b > a && c > b, `at ${width} px: ${pressed}`).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      await close();
    }
  }
});

test('with less motion, and without script, every footprint and the whole count are there from the start', async () => {
  const whole = { shown: prints, count: (prints * EACH).toLocaleString('en-US') };
  const seen = async (page: Page) => { const { shown, count } = await walk(page); return { shown: shown.length, count }; };
  const { page, close } = await open('/', { width: 1440, height: 900, reducedMotion: true });
  try {
    expect(await seen(page), 'less motion').toEqual(whole);
  } finally {
    await close();
  }
  const plain = await open('/', { width: 1440, height: 900 });
  try {
    await plain.page.setJavaScriptEnabled(false);
    await plain.page.reload({ waitUntil: 'load' });
    await plain.page.setJavaScriptEnabled(true);   // only so the check itself can run: the page loaded without its scripts
    expect(await seen(plain.page), 'without script').toEqual(whole);
  } finally {
    await plain.close();
  }
});

test('every footprint can be counted: nothing lies over it, but for its edges', async () => {   // each stands for 100,000 views
  for (const [width, height] of [...SIZES, [768, 1024], [320, 640]] as const) {
    const { page, close } = await open('/', { width, height, reducedMotion: true });
    try {
      const covered = await page.evaluate(async () => {
        for (const e of document.querySelectorAll<HTMLElement>('.onward, .mute-slot')) e.style.visibility = 'hidden';   // these two pass over the whole walk
        // A picture covers what lies under its paint, not under its empty corners.
        const paint = new Map<Element, CanvasRenderingContext2D>();
        for (const img of document.querySelectorAll<HTMLImageElement>('.thing img')) {
          img.loading = 'eager';
          await img.decode();
          const canvas = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight }), g = canvas.getContext('2d', { willReadFrequently: true })!;
          g.drawImage(img, 0, 0);
          paint.set(img, g);
        }
        const solid = (e: Element, x: number, y: number) => {
          const g = paint.get(e);
          if (!g) return !e.matches('.thing, .on');   // the two boxes that only hold the others
          const thing = e.closest<HTMLElement>('.thing')!, r = thing.getBoundingClientRect(), a = -parseFloat(getComputedStyle(thing).rotate) * Math.PI / 180 || 0;
          const dx = x - (r.left + r.right) / 2, dy = y - (r.top + r.bottom) / 2;
          return g.getImageData(((dx * Math.cos(a) - dy * Math.sin(a)) / thing.offsetWidth + 0.5) * g.canvas.width, ((dx * Math.sin(a) + dy * Math.cos(a)) / thing.offsetHeight + 0.5) * g.canvas.height, 1, 1).data[3] > 25;
        };
        return [...document.querySelectorAll('.print')].flatMap((p, i) => {
          p.scrollIntoView({ block: 'center', behavior: 'instant' });
          const r = p.getBoundingClientRect(), off = Math.min(r.width, r.height) / 5;
          const over = [[0, 0], [-off, 0], [off, 0], [0, -off], [0, off]].map(([dx, dy]) => [(r.left + r.right) / 2 + dx, (r.top + r.bottom) / 2 + dy]).map(([x, y]) => document.elementsFromPoint(x, y)
            .find(e => !e.closest('.print') && e.closest('.thing, .hang, .cloth, .scale, .source') && solid(e, x, y))?.closest('.thing, .hang, .cloth, .scale, .source')?.getAttribute('class')).filter(Boolean);
          return over.length ? [`${i + 1}: ${[...new Set(over)].join(', ')}`] : [];
        });
      });
      expect(covered, `at ${width} px`).toEqual([]);
    } finally {
      await close();
    }
  }
});

test("every number along the path and its label lie inside the screen, and the tape's label keeps to one line", async () => {
  for (const [width, height] of [...SIZES, [768, 1024], [320, 640]] as const) {
    const { page, close } = await open('/', { width, height, reducedMotion: true });
    try {
      const at = await page.evaluate(() => {
        const words = document.createRange();
        words.selectNodeContents(document.querySelector('.tape .strip')!);
        return { outside: [...document.querySelectorAll('.thing b, .thing .strip, .scale')].filter(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth; }).map(e => e.textContent),
          lines: words.getClientRects().length };
      });
      expect(at, `at ${width} px`).toEqual({ outside: [], lines: 1 });
    } finally {
      await close();
    }
  }
});

test('the count and the way past the walk stay on the screen all along it, big enough to tap and clear of the sound button', async () => {
  for (const [width, height] of [...SIZES, [768, 1024], [360, 740], [320, 640]] as const) {
    const { page, close } = await open('/', { width, height, reducedMotion: true });
    try {
      await page.waitForSelector('[data-mute]:not([hidden])', { timeout: 2000 });
      for (const part of [0.45, 0.7]) {
        await page.evaluate(p => { const g = document.querySelector<HTMLElement>('.growth')!; scrollTo({ top: g.offsetTop + g.offsetHeight * p - innerHeight / 2, behavior: 'instant' }); }, part);
        const at = await page.evaluate(() => {
          const [link, count, mute] = ['.onward a', '.count', '[data-mute]'].map(s => document.querySelector(s)!.getBoundingClientRect());
          return { seen: [link, count].every(r => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight), tall: link.height,
            clear: [link, count].every(r => r.right + 8 <= mute.left || r.top >= mute.bottom + 8 || r.bottom + 8 <= mute.top) };
        });
        expect(at.seen, `on the screen at ${width} px`).toBe(true);
        expect(at.tall, `at ${width} px`).toBeGreaterThanOrEqual(40);
        expect(at.clear, `clear of the sound button at ${width} px`).toBe(true);
      }
    } finally {
      await close();
    }
  }
});

test('the red thread is sewn while its cloth rises, and to its end by the time the whole cloth is on the screen', async () => {
  for (const [width, height] of SIZES) {
    const { page, close } = await open('/', { width, height });
    try {
      /** How much of the thread is still cut away on its right, in %, with the cloth's top so far down the screen. */
      const cut = async (down: number) => {
        await page.evaluate(d => {
          const c = document.querySelector('.cloth')!.getBoundingClientRect();
          scrollTo({ top: scrollY + c.top - (d === 0 ? (innerHeight - c.height) / 2 : innerHeight * d), behavior: 'instant' });
        }, down);
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        return page.evaluate(() => {
          const seam = [...document.querySelectorAll('.seam')].find(e => e.getClientRects().length)!;
          return parseFloat(getComputedStyle(seam).clipPath.match(/inset\(\S+ (?:calc\()?([\d.]+)%/)?.[1] ?? '0');
        });
      };
      expect(await cut(0.85), `as it comes in at ${width} px`).toBeGreaterThan(50);
      expect(await cut(0), `in the middle of the screen at ${width} px`).toBe(0);
    } finally {
      await close();
    }
  }
});
