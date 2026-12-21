// The look, read in headless Chrome against the built site. Each test.each row opens its own page.
// "Guard" marks a check the site already passed when it was written: each was proven once with a deliberate break.
import { inject } from 'vitest';
import { builtPages, disconnect, open } from './helpers';

const SIZES = [[320, 640], [375, 667], [1280, 800]] as const;
// The home has its own cinematic look (22 Dec 2026): the game look's lettering rules hold on every other page.
const arcadePages = () => builtPages().filter(p => p !== '/');

afterAll(disconnect);

describe.each(SIZES)('at %i × %i', (width, height) => {
  test.each(arcadePages())('%s: outlined lettering is 24 px or more, with an ink outline of 4 px and 0.16 em or more', async path => {
    const { page, close } = await open(path, { width, height });
    try {
      const halos = await page.evaluate(() => [...document.querySelectorAll('.halo')]
        .filter(e => window.__look.visible(e))
        .map(e => {
          const s = getComputedStyle(e);
          return { text: e.textContent!.trim(), size: parseFloat(s.fontSize), stroke: parseFloat(s.webkitTextStrokeWidth),
            order: s.paintOrder, colour: s.webkitTextStrokeColor };
        }));
      expect(halos.length, 'outlined pieces').toBeGreaterThanOrEqual(1);
      for (const h of halos) {
        expect(h.size, h.text).toBeGreaterThanOrEqual(24);
        expect(h.stroke, h.text).toBeGreaterThanOrEqual(Math.max(4, 0.16 * h.size));
        expect([h.order.startsWith('stroke'), h.colour], h.text).toEqual([true, 'rgb(31, 17, 71)']);
      }
    } finally {
      await close();
    }
  });

  test.each(arcadePages())('%s: only outlined lettering sits on a backdrop', async path => {   // Review Focus 1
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

test.each(arcadePages())('%s: words are in capitals exactly where the display font is', async path => {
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
