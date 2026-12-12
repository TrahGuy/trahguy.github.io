import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { readFileSync } from 'node:fs';
import ProjectCard from '../../src/components/ProjectCard.astro';
import type { Project } from '../../src/content/projects';

// A made-up card. The game URL in the Roblox test below is a placeholder that points at no real game.
const fixture: Project = {
  slug: 'happy-duck-arcade',
  title: 'Fixture title',
  when: 'Nov 2026',
  writeUp: ['First paragraph.', 'Second paragraph.'],
  media: [],
  visits: null,
};

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});
// Each card is now a level page's body, so it always renders with its level number.
const render = (project: Project, level: 1 | 2 | 3 = 2) =>
  container.renderToString(ProjectCard, { props: { project, level } });

test('the heading block: LEVEL n, the title as the outlined h1, when, and the status label', async () => {
  const html = await render(fixture);
  expect(html).toMatch(/<article class="project" id="happy-duck-arcade"/);
  expect(html).toContain('<p class="level-badge">LEVEL 2</p>');
  expect(html).toContain('<h1 class="halo">Fixture title</h1>');
  expect(html).toContain('<p class="when">Nov 2026</p>');
  expect(html).toContain('<p class="status">Live on Roblox</p>');
});

test('the visit line shows only when visits are set', async () => {
  expect(await render({ ...fixture, visits: null })).not.toContain('class="visits"');
  expect(await render({ ...fixture, visits: { count: '12,400', metric: 'visits', asOf: '2026-12-15' } }))
    .toContain('12,400 visits as of 15 Dec 2026');
});

test('a card links to no Roblox page, even when its data names one (12-12: "dont add links")', async () => {
  const html = await render({ ...fixture, playUrl: 'https://www.roblox.com/games/0/fixture' } as Project);
  expect(html).not.toMatch(/roblox\.com/i);
  expect(html).not.toMatch(/Play on Roblox/i);
  expect(html).toContain('<p class="status">Live on Roblox</p>');   // the label stays, unlinked
});

test('parts, thumbnails and media show only when the card has them', async () => {
  const bare = await render(fixture);
  // A class by name: a panel may also carry pop, the pop-in.
  for (const cls of ['media', 'parts', 'thumbnails']) expect(bare).not.toMatch(new RegExp(`class="${cls}[ "]`));

  const full = await render({
    ...fixture,
    parts: ['Part one', 'Part two'],
    thumbnails: { files: [], label: 'Label text' },
    media: [{ kind: 'still', file: 'happy-duck-arcade-01.jpg', alt: 'A still' }],
  });
  expect(full).toContain('<li>Part one</li>');
  // The parts are the write-up's list of systems: inside it, right after the first paragraph.
  const at = (s: string) => full.indexOf(s);
  expect(at('class="write-up')).toBeLessThan(at('First paragraph.'));
  expect(at('First paragraph.')).toBeLessThan(at('class="parts"'));
  expect(at('class="parts"')).toBeLessThan(at('Second paragraph.'));
  expect(full).toContain('Label text');
  expect(at('class="media"')).toBeGreaterThan(-1);
  expect(at('class="media"')).toBeLessThan(at('class="write-up'));
});

test('a card has no video branch: no loop is approved, and one comes back only with its width and height', () => {
  expect(readFileSync('src/components/ProjectCard.astro', 'utf8')).not.toMatch(/<video\b/);
});

test('stills: AVIF and WebP, the first eager on any level and the rest lazy, and a caption under a still that has one', async () => {
  const html = await render({
    ...fixture,   // happy-duck-arcade: not the first project, which alone had an eager still before the level pages
    media: [
      { kind: 'still', file: 'happy-duck-arcade-01.jpg', alt: 'First still', caption: 'Final test build, 24 Oct 2026' },
      { kind: 'still', file: 'happy-duck-arcade-02.jpg', alt: 'Second still' },
    ],
  }, 3);
  const imgs = html.match(/<img\b[^>]*>/g) ?? [];
  expect(imgs).toHaveLength(2);
  expect(imgs[0]).toContain('loading="eager"');
  expect(imgs[0]).toContain('fetchpriority="high"');
  expect(imgs[1]).toContain('loading="lazy"');
  expect(imgs[1]).not.toContain('fetchpriority');
  expect(html.match(/<source\b[^>]*type="image\/(avif|webp)"/g)).toHaveLength(4);
  // The caption sits right under its own picture, and only there.
  expect(html.match(/<figcaption>/g)).toHaveLength(1);
  const caption = html.indexOf('<figcaption>Final test build, 24 Oct 2026</figcaption>');
  expect(caption).toBeGreaterThan(html.indexOf('alt="First still"'));
  expect(caption).toBeLessThan(html.indexOf('alt="Second still"'));
});