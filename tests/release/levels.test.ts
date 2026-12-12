import type { HTMLElement } from 'node-html-parser';
import { levels, nextLevel } from '../../src/content/levels';
import { loadPage, normalize, resolveDist } from './helpers';

// Each project now has its own level page, so each card check reads the page that card lives on.
let sprout: HTMLElement;
let arcade: HTMLElement;
let mayhem: HTMLElement;

beforeAll(() => {
  [sprout, arcade, mayhem] = levels.map(l => loadPage(l.path));
});

test('/game-development/ is retired: no page is built there', () => {
  expect(resolveDist('/game-development/')).toBeNull();
});

describe.each(levels)('level $n page', level => {
  let doc: HTMLElement;
  beforeAll(() => { doc = loadPage(level.path); });

  test('one card: LEVEL n, its title as the one outlined h1, its dates and its status', () => {
    expect(doc.querySelectorAll('article.project').map(c => c.id)).toEqual([level.project.slug]);
    expect(normalize(doc.querySelector('.level-badge')!.text)).toBe(`LEVEL ${level.n}`);
    expect(doc.querySelectorAll('h1').map(h => [normalize(h.text), h.classList.contains('halo')]))
      .toEqual([[level.project.title, true]]);
    expect(normalize(doc.querySelector('article.project .when')!.text)).toBe(level.project.when);
    expect(normalize(doc.querySelector('article.project .status')!.text)).toBe('Live on Roblox');
  });

  test('its card: a write-up of 100 to 200 words, its status, and its media first', () => {
    const c = doc.querySelector('article.project')!;
    const writeUp = c.querySelector('.write-up')!.text;
    const words = normalize(writeUp).split(' ').length;
    expect(words, c.id).toBeGreaterThanOrEqual(100);
    expect(words, c.id).toBeLessThanOrEqual(200);
    expect(writeUp, `${c.id}: two sentences run together`).not.toMatch(/[.!?][A-Z]/);
    expect(c.querySelector('.status')!.text.trim()).toBe('Live on Roblox');
    const h = c.innerHTML;
    // A class by name: the write-up may also carry pop, the pop-in.
    if (h.includes('class="media"')) expect(h.indexOf('class="media"')).toBeLessThan(h.indexOf('class="write-up'));
    expect(h.indexOf('class="write-up'), c.id).toBeGreaterThan(-1);
  });

  test('stills: AVIF and WebP; the first is eager and high priority, the rest lazy', () => {
    const [first, ...rest] = doc.querySelectorAll('article.project img');
    expect([first.getAttribute('loading'), first.getAttribute('fetchpriority')]).toEqual(['eager', 'high']);
    for (const img of rest) expect([img.getAttribute('loading'), img.hasAttribute('fetchpriority')]).toEqual(['lazy', false]);
    for (const pic of doc.querySelectorAll('article.project picture'))
      expect(pic.querySelectorAll('source').map(s => s.getAttribute('type'))).toEqual(['image/avif', 'image/webp']);
    for (const img of [first, ...rest]) expect(img.getAttribute('alt')!.length).toBeGreaterThan(0);
  });

  test('the end: BACK TO MENU, then NEXT LEVEL, or CONTACT ME on the last level', () => {
    const next = nextLevel(level);
    expect(doc.querySelectorAll('.level-end a').map(a => [normalize(a.text), a.getAttribute('href')])).toEqual([
      ['BACK TO MENU', '/#menu'], next ? ['NEXT LEVEL', next.path] : ['CONTACT ME', '/#contact'],
    ]);
  });

  test('the page never loads the reel', () => expect(doc.toString()).not.toContain('/reel/'));
});

test('Steal a Sprout: built end to end, and its thumbnails carry the AI label', () => {
  expect(normalize(sprout.querySelector('#steal-a-sprout')!.text)).toMatch(/built end to end/i);
  expect(normalize(sprout.querySelector('#steal-a-sprout .thumbnails')!.text))
    .toContain('Made with AI image tools, picked and placed by me');
});

test('Happy Duck Arcade: 49 shows the scope, and at least three minigames are named', () => {
  const text = normalize(arcade.querySelector('#happy-duck-arcade')!.text);
  expect(text).toContain('49');
  expect(['Slide Run', 'High Dive', 'Hoop Shot', 'Skee Roll', 'Mini Golf'].filter(g => text.includes(g)).length)
    .toBeGreaterThanOrEqual(3);
});

test('Office Mayhem: its title, the game, the launch date and his parts, with no scripter named', () => {
  const card = mayhem.querySelector('#office-mayhem')!;
  const m = normalize(card.text);
  expect(card.querySelector('h1')!.text.trim()).toBe('What I built for the Office Mayhem update');
  for (const s of ['+1 Yeet the Computer', '28 Oct 2026', 'shop', '25-computer backpack', 'rebirth panel', 'phone HUD',
    'daily and playtime rewards', 'Intern-to-CEO rank titles', 'gym makeover']) expect(m).toContain(s);
  expect(m).not.toMatch(/scripter/i);
});

test('the Steal a Sprout thumbnails sit under their label', () => {
  const box = sprout.querySelector('#steal-a-sprout .thumbnails')!;
  expect(box.innerHTML.indexOf('class="label"')).toBeLessThan(box.innerHTML.indexOf('<picture'));
  expect(box.querySelectorAll('img').length).toBeGreaterThanOrEqual(1);
});

test('Office Mayhem: the parts list sits inside the write-up, and no part is said twice on the card', () => {
  const card = mayhem.querySelector('#office-mayhem')!;
  expect(card.querySelector('.write-up ul.parts')).not.toBeNull();
  const text = normalize(card.text);
  for (const key of ['shop', '25-computer', 'rebirth panel', 'phone HUD', 'daily and playtime rewards', 'Intern', 'gym'])
    expect(text.split(key).length - 1, key).toBe(1);
});

test('Steal a Sprout says "built end to end" once, without restating it', () => {
  const text = normalize(sprout.querySelector('#steal-a-sprout .write-up')!.text);
  expect(text.match(/end to end|from scratch|the whole thing/gi)).toEqual(['end to end']);
});

test('Office Mayhem: each test-build picture carries its date right under it', () => {
  const figures = mayhem.querySelectorAll('#office-mayhem .media figure');
  expect(figures.length).toBe(3);
  for (const f of figures) {
    expect(f.querySelector('picture')).not.toBeNull();
    expect(normalize(f.querySelector('figcaption')!.text)).toBe('Final test build, 24 Oct 2026');
  }
});

test("Steal a Sprout says its thumbnails were made with AI image tools, in the resume's words", () => {
  const text = normalize(sprout.querySelector('#steal-a-sprout .write-up')!.text);
  expect(text).toContain("I also recorded and edited the gameplay into short TikTok-style videos, and made the game's thumbnails with AI image tools.");
  expect(text).not.toMatch(/produced/);
});
