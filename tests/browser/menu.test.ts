// The home's layout on a desktop, a tablet and a phone, read in headless Chrome against the built site: what its first
// screen holds before any scrolling, how the process steps fall into rows, and where the sound switch sits.
import { disconnect, open } from './helpers';

afterAll(disconnect);

test.each([[1440, 900], [390, 844]])('at %i × %i the first screen holds his name, both featured clips, Games, Contact and the sound switch',
  async (width, height) => {
    const { page, close } = await open('/', { width, height });
    try {
      await page.waitForSelector('[data-mute]:not([hidden])', { timeout: 2000 });
      const boxes = await page.evaluate(() => ['h1', 'a.watch', 'a.proofplay', '.masthead a[href="#games"]', '.masthead a.reach', '.masthead [data-mute]']
        .map(s => {
          const e = document.querySelector(s)!, r = e.getBoundingClientRect();
          return { s, top: r.top, bottom: r.bottom, shown: window.__look.visible(e) };
        }));
      for (const b of boxes) expect([b.s, b.shown, b.top >= 0, b.bottom <= height]).toEqual([b.s, true, true, true]);
    } finally {
      await close();
    }
  });

test('the process: seven steps in one row on a laptop, four to a row on a tablet, one per row on a phone', async () => {
  for (const [width, perRow] of [[1440, 7], [1024, 4], [390, 1]] as const) {
    const { page, close } = await open('/', { width, height: 900, reducedMotion: true });
    try {
      const tops = await page.evaluate(() => [...document.querySelectorAll('.steps li')].map(li => Math.round(li.getBoundingClientRect().top)));
      expect(tops, `${width} px`).toHaveLength(7);
      expect(tops.filter(t => t === tops[0]).length, `steps in the first row at ${width} px`).toBe(perRow);
    } finally {
      await close();
    }
  }
});

test('on a phone the sound switch floats in a corner, and the last link on the page stays clear of it', async () => {
  const { page, close } = await open('/', { width: 390, height: 844 });
  try {
    await page.waitForSelector('[data-mute]:not([hidden])', { timeout: 2000 });
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await new Promise(r => setTimeout(r, 200));
    const at = await page.evaluate(() => {
      const box = (s: string) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; };
      return { mute: box('.masthead [data-mute]'), back: box('footer .base a'), position: getComputedStyle(document.querySelector('.masthead .mute-slot')!).position };
    });
    expect(at.position).toBe('fixed');
    const overlap = at.mute.left < at.back.right && at.back.left < at.mute.right && at.mute.top < at.back.bottom && at.back.top < at.mute.bottom;
    expect(overlap, JSON.stringify(at)).toBe(false);
  } finally {
    await close();
  }
});
