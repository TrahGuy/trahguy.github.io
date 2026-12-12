// The menu hub's layout on a phone and on a desktop, read in headless Chrome against the built site.
import { disconnect, open } from './helpers';

afterAll(disconnect);

test('at 375 px the tiles stack in one column and the player card stacks', async () => {
  const { page, close } = await open('/', { width: 375, height: 667 });
  try {
    const { tiles, face, name } = await page.evaluate(() => {
      const box = (e: Element | null) => {
        const r = e?.getBoundingClientRect();
        return r ? { left: r.left, top: r.top + scrollY, bottom: r.bottom + scrollY } : null;
      };
      return {
        tiles: [...document.querySelectorAll('#menu .tile')].map(box),
        face: box(document.querySelector('#player .face')),
        name: box(document.querySelector('#player h3')),
      };
    });
    expect(tiles, 'tiles').toHaveLength(3);
    expect(new Set(tiles.map(t => t!.left)).size, 'one left edge').toBe(1);
    for (let i = 1; i < tiles.length; i++) expect(tiles[i]!.top, `tile ${i + 1} under tile ${i}`).toBeGreaterThan(tiles[i - 1]!.top);
    expect([face !== null, name !== null], 'the photo and the name').toEqual([true, true]);
    expect(face!.bottom, 'the photo above the name').toBeLessThanOrEqual(name!.top);
  } finally {
    await close();
  }
});

// Guard: the tiles already shared one row at 1280 px before the menu took this look.
test('at 1280 px the three tiles share one row', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800 });
  try {
    const tops = await page.evaluate(() => [...document.querySelectorAll('#menu .tile')].map(t => t.getBoundingClientRect().top));
    expect(tops, 'tiles').toHaveLength(3);
    expect(new Set(tops).size, 'one row').toBe(1);
  } finally {
    await close();
  }
});

test('the player line and the tile lines break only between their "·" parts', async () => {
  for (const width of [375, 1280]) {
    const { page, close } = await open('/', { width, height: 800 });
    try {
      // Each part's height in lines: 1 when it stayed whole.
      const lines = await page.evaluate(() => [...document.querySelectorAll('#player .player-line, #menu .tile .line')].map(p => {
        const line = parseFloat(getComputedStyle(p).lineHeight);
        return { text: p.textContent!.replace(/\s+/g, ' ').trim(),
          lines: [...p.querySelectorAll('span')].map(s => s.getBoundingClientRect().height / line) };
      }));
      expect(lines, 'the player line and three tile lines').toHaveLength(4);
      for (const l of lines) {
        expect(l.lines.length, l.text).toBe(l.text.split(' · ').length);
        for (const n of l.lines) expect(n, `${l.text} at ${width} px`).toBeLessThan(1.5);
      }
    } finally {
      await close();
    }
  }
});
