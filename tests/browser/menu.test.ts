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
    expect(tiles, 'tiles').toHaveLength(5);
    expect(new Set(tiles.map(t => t!.left)).size, 'one left edge').toBe(1);
    for (let i = 1; i < tiles.length; i++) expect(tiles[i]!.top, `tile ${i + 1} under tile ${i}`).toBeGreaterThan(tiles[i - 1]!.top);
    expect([face !== null, name !== null], 'the photo and the name').toEqual([true, true]);
    expect(face!.bottom, 'the photo above the name').toBeLessThanOrEqual(name!.top);
  } finally {
    await close();
  }
});

// Motion off: below the fold the scroll-driven pop holds each tile at its first frame, scaled about its own centre,
// so a wide tile's edges would sit further in than a narrow one's. The tiles are read at rest.
test('at 1280 px the three level tiles share one row, and each bonus tile spans them below, one under the other', async () => {
  const { page, close } = await open('/', { width: 1280, height: 800, reducedMotion: true });
  try {
    const boxes = await page.evaluate(() => [...document.querySelectorAll('#menu .tile')].map(t => {
      const r = t.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, bonus: t.classList.contains('bonus') };
    }));
    const row = boxes.filter(b => !b.bonus), wide = boxes.filter(b => b.bonus);
    expect([row.length, wide.length], 'level tiles, then bonus tiles').toEqual([3, 2]);
    expect(new Set(row.map(b => b.top)).size, 'one row').toBe(1);
    expect(wide[0].top, 'below the row').toBeGreaterThan(row[0].top);
    expect(wide[1].top, 'the second bonus tile under the first').toBeGreaterThanOrEqual(wide[0].bottom);
    for (const tile of wide) {
      expect(Math.abs(tile.left - row[0].left), 'from the first tile').toBeLessThanOrEqual(1);
      expect(Math.abs(tile.right - row[2].right), 'to the third').toBeLessThanOrEqual(1);
    }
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
      expect(lines, 'the player line and five tile lines').toHaveLength(6);
      for (const l of lines) {
        expect(l.lines.length, l.text).toBe(l.text.split(' · ').length);
        for (const n of l.lines) expect(n, `${l.text} at ${width} px`).toBeLessThan(1.5);
      }
    } finally {
      await close();
    }
  }
});

// Motion off, so each tile is read at rest. A tile's last words keep the gap above ENTER, with a status line or without.
test('every tile keeps its words clear of ENTER, with a status line or without one', async () => {
  for (const width of [375, 1280]) {
    const { page, close } = await open('/', { width, height: 800, reducedMotion: true });
    try {
      const gaps = await page.evaluate(() => [...document.querySelectorAll('#menu .tile')].map(t => {
        const enter = t.querySelector('.enter')!, words = enter.previousElementSibling!;
        return { words: words.className, gap: enter.getBoundingClientRect().top - words.getBoundingClientRect().bottom };
      }));
      expect(gaps.map(g => g.words), 'the last words before ENTER').toEqual(['status', 'status', 'status', 'status', 'line']);
      for (const g of gaps) expect(g.gap, `under the ${g.words} line at ${width} px`).toBeGreaterThanOrEqual(12);
    } finally {
      await close();
    }
  }
});
