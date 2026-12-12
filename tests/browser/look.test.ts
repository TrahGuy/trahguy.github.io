// The look, read in headless Chrome against the built site. Each test.each row opens its own page.
// "Guard" marks a check the site already passed when it was written: each was proven once with a deliberate break.
import { inject } from 'vitest';
import { builtPages, disconnect, open } from './helpers';

const SIZES = [[320, 640], [375, 667], [1280, 800]] as const;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

afterAll(disconnect);

describe.each(SIZES)('at %i × %i', (width, height) => {
  test.each(builtPages())('%s: outlined lettering is 24 px or more, with an ink outline of 4 px and 0.16 em or more', async path => {
    const { page, close } = await open(path, { width, height });
    try {
      const halos = await page.evaluate(() => [...document.querySelectorAll('.halo')]
        .filter(e => window.__look.visible(e))
        .map(e => {
          const s = getComputedStyle(e);
          return { text: e.textContent!.trim(), size: parseFloat(s.fontSize), stroke: parseFloat(s.webkitTextStrokeWidth),
            order: s.paintOrder, colour: s.webkitTextStrokeColor };
        }));
      expect(halos.length, 'outlined pieces').toBeGreaterThanOrEqual(path === '/' ? 3 : 1);   // "/": logo, tagline, START
      for (const h of halos) {
        expect(h.size, h.text).toBeGreaterThanOrEqual(24);
        expect(h.stroke, h.text).toBeGreaterThanOrEqual(Math.max(4, 0.16 * h.size));
        expect([h.order.startsWith('stroke'), h.colour], h.text).toEqual([true, 'rgb(31, 17, 71)']);
      }
    } finally {
      await close();
    }
  });

  test.each(builtPages())('%s: only outlined lettering sits on a backdrop', async path => {   // Review Focus 1
    const { page, close } = await open(path, { width, height });
    try {
      const offenders = await page.evaluate(() => {
        const look = window.__look;
        return [...document.body.querySelectorAll('*')]
          .filter(el => look.ownText(el) && look.visible(el) && !look.halo(el))
          .filter(el => {
            // Walking up from the words: a fill must come before any backdrop, or the root.
            for (let e: Element | null = el; e && e !== document.documentElement; e = e.parentElement) {
              if (e.classList.contains('backdrop')) return true;
              if (look.fill(e)) return false;
            }
            return true;
          })
          .map(el => look.ownText(el));
      });
      expect(offenders).toEqual([]);
    } finally {
      await close();
    }
  });
});

// Guard.
test.each(builtPages())('%s: no sideways scroll at 320 px, or at 640 px (1280 px at 200% zoom)', async path => {
  for (const [width, height] of [[320, 640], [640, 400]]) {
    const { page, close } = await open(path, { width, height });
    try {
      const [scrollWidth, innerWidth] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(scrollWidth, `at ${width} px`).toBeLessThanOrEqual(innerWidth);
    } finally {
      await close();
    }
  }
});

test.each(builtPages())('%s: words are in capitals exactly where the display font is', async path => {
  for (const [width, height] of [[1280, 800], [375, 667]]) {
    const { page, close } = await open(path, { width, height });
    try {
      const wrong = await page.evaluate(() => {
        const first = (fonts: string) => fonts.split(',')[0].trim().replace(/^["']|["']$/g, '');
        const display = first(getComputedStyle(document.documentElement).getPropertyValue('--font-display'));
        return [...document.body.querySelectorAll('*')]
          .filter(el => window.__look.ownText(el) && window.__look.visible(el))
          .map(el => {
            const s = getComputedStyle(el);
            return { text: window.__look.ownText(el).slice(0, 40), display: first(s.fontFamily) === display, capitals: s.textTransform === 'uppercase' };
          })
          .filter(e => e.display !== e.capitals)
          .map(e => `${e.display ? 'display font in small letters' : 'capitals in another font'}: ${e.text}`);
      });
      expect(wrong, `at ${width} px`).toEqual([]);
    } finally {
      await close();
    }
  }
});

test('the title screen fades into the menu: no line where they meet, at 1280 and 375', async () => {
  for (const [width, height] of [[1280, 800], [375, 667]]) {
    const { page, close } = await open('/', { width, height, reducedMotion: true });
    try {
      // The seam in the middle of the screen; then, from a screenshot, the rows 3 px above it and 3 px below it.
      const seam = await page.evaluate(() => {
        const title = document.querySelector('.title-screen')!;
        scrollTo({ top: title.getBoundingClientRect().bottom + scrollY - innerHeight / 2, behavior: 'instant' });
        return title.getBoundingClientRect().bottom;
      });
      await sleep(100);
      const png = await page.screenshot({ encoding: 'base64' });
      // The screenshot is read in a blank tab, so the page under test runs nothing extra.
      const blank = await page.browserContext().newPage();
      const step = await blank.evaluate(async (png, above, below) => {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const canvas = new OffscreenCanvas(img.width, img.height);
        const g = canvas.getContext('2d')!;
        g.drawImage(img, 0, 0);
        const [a, b] = [g.getImageData(0, above, img.width, 1).data, g.getImageData(0, below, img.width, 1).data];
        let worst = 0;
        for (let i = 0; i < a.length; i += 4) for (let k = 0; k < 3; k++) worst = Math.max(worst, Math.abs(a[i + k] - b[i + k]));
        return worst;
      }, png, Math.floor(seam) - 3, Math.ceil(seam) + 2);
      expect(step, `at ${width} px: the largest colour step across the seam, out of 255`).toBeLessThanOrEqual(6);
    } finally {
      await close();
    }
  }
});

test("the title screen's tags grow with browser zoom: at 200% none is smaller than at 100%", async () => {   // WCAG 1.4.4
  /** Each tag on the title screen with its font size in CSS pixels: at 200% zoom one CSS pixel is two on the screen. */
  const tags = async (width: number, height: number) => {
    const { page, close } = await open('/', { width, height });
    try {
      return await page.evaluate(() => [...document.querySelectorAll('.title-screen .tag')]
        .map(t => ({ tag: t.textContent!.trim(), px: parseFloat(getComputedStyle(t).fontSize) })));
    } finally {
      await close();
    }
  };
  const full = await tags(1280, 800);
  const zoomed = await tags(640, 400);   // 1280 × 800 at 200%
  expect(full.length, 'tags').toBeGreaterThan(0);
  expect(zoomed.map(t => t.tag)).toEqual(full.map(t => t.tag));
  expect(zoomed.flatMap((t, i) => t.px < full[i].px ? [`${t.tag}: ${t.px} px at 200%, ${full[i].px} px at 100%`] : []))
    .toEqual([]);
});

// Guard.
test.each(builtPages())('%s: every link and button outside running text is 24 × 24 px or more at 375 px', async path => {
  const { page, close } = await open(path, { width: 375, height: 667 });
  try {
    const small = await page.evaluate(() => [...document.querySelectorAll('a, button')]
      .filter(e => window.__look.visible(e) && !e.closest('p'))
      .map(e => {
        const r = e.getBoundingClientRect();
        return { what: e.textContent!.trim() || e.outerHTML.slice(0, 80), width: r.width, height: r.height };
      })
      .filter(t => t.width < 24 || t.height < 24));
    expect(small).toEqual([]);
  } finally {
    await close();
  }
});

test('the title screen fits the first 375 × 667 screen: logo, tagline, START, then the trailer', async () => {
  const { page, close } = await open('/', { width: 375, height: 667 });
  try {
    const boxes = await page.evaluate(() => ['.logo', '.tagline', '.start', '#reel video'].map(s => {
      const r = document.querySelector(s)?.getBoundingClientRect();
      return { s, top: r ? r.top + scrollY : -1, bottom: r ? r.bottom + scrollY : -1 };
    }));
    expect(boxes.filter(b => b.top < 0).map(b => b.s), 'missing').toEqual([]);
    for (const b of boxes) expect(b.bottom, b.s).toBeLessThanOrEqual(667);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].top, `${boxes[i].s} under ${boxes[i - 1].s}`).toBeGreaterThan(boxes[i - 1].top);
  } finally {
    await close();
  }
});

test('the tagline breaks only between "Roblox Game &" and "Content Producer"', async () => {
  for (const width of [320, 375, 1280]) {
    const { page, close } = await open('/', { width, height: 800 });
    try {
      const rects = await page.evaluate(() => [...document.querySelectorAll('.tagline span')].map(s => s.getClientRects().length));
      expect(rects, `at ${width} px`).toEqual([1, 1]);
    } finally {
      await close();
    }
  }
});

// Guard.
test('nothing is requested from another site', async () => {
  const base = inject('base');
  for (const path of builtPages()) {
    const { page, requests, close } = await open(path, { width: 1280, height: 800 });
    try {
      // Scroll through the page, so every lazy picture asks for its file.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
          scrollTo(0, y);
          await new Promise(r => setTimeout(r, 100));
        }
      });
      await page.waitForNetworkIdle({ idleTime: 300 });
      expect(requests.length, path).toBeGreaterThan(0);
      expect(requests.filter(u => !u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')), path).toEqual([]);
    } finally {
      await close();
    }
  }
});

// A page shorter than the screen ends with its ink footer at the bottom, so no sky shows under it (12-12).
test('on the 404, shorter than the screen, the ink footer sits at the bottom of the screen', async () => {
  for (const [width, height] of [[1280, 800], [375, 667]] as const) {
    const { page, close } = await open('/404.html', { width, height });
    try {
      const at = await page.evaluate(() => ({
        footerBottom: Math.round(document.querySelector('footer.contact')!.getBoundingClientRect().bottom + scrollY),
        pageHeight: document.documentElement.scrollHeight,
      }));
      expect(at, `at ${width} × ${height}`).toEqual({ footerBottom: height, pageHeight: height });
    } finally {
      await close();
    }
  }
});
