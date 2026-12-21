import { parse, type HTMLElement } from 'node-html-parser';
import { bonus } from '../../src/content/bonus';
import { copy } from '../../src/content/copy';
import { inputs } from '../../src/content/inputs';
import { levels } from '../../src/content/levels';
import { projects } from '../../src/content/projects';
import { platforms } from '../../src/content/social';
import { videos } from '../../src/content/videos';
import { isSocialReady } from '../../src/lib/readiness';
import { bySlug, distHtmlFiles, loadPage, normalize, read } from './helpers';

let doc: HTMLElement;
let t: string;
/** Every <a> whose text is exactly this. */
const links = (text: string) => doc.querySelectorAll('a').filter(a => normalize(a.text) === text);

beforeAll(() => {
  doc = loadPage('/');
  t = normalize(doc.querySelector('body')!.text);
});

test('title screen: the logo is the h1 "Michael Romero", outlined, with the tagline and START under it', () => {
  const h1 = doc.querySelector('h1')!;
  expect([normalize(h1.text), h1.classList.contains('halo')]).toEqual(['Michael Romero', true]);
  expect(normalize(doc.querySelector('#title .tagline')!.text)).toBe('Roblox Game & Content Producer');
  expect(links('START').map(a => a.getAttribute('href'))).toEqual(['#menu']);
});

test('title screen: Skip to menu comes first; Resume (PDF) and Contact sit at the bottom', () => {
  const first = doc.querySelector('a, button')!;
  expect([normalize(first.text), first.getAttribute('href')]).toEqual(['Skip to menu', '#menu']);
  expect(links('Resume (PDF)')[0].getAttribute('href')).toBe('/resume/Michael-Romero-Resume.pdf');
  expect(links('Contact')[0].getAttribute('href')).toBe('#contact');
});

test('the trailer: the reel as before, and its play button hidden until the script shows it', () => {
  const play = doc.querySelector('figure#reel button.trailer-play')!;
  expect([normalize(play.text), play.hasAttribute('hidden')]).toEqual(['WATCH TRAILER · 0:43', true]);
});

test('the name stays "Michael Romero (Maykel)" in the <title>, and in the level pages\' top bar, which leads to the menu', () => {
  expect(doc.querySelector('title')!.text.startsWith('Michael Romero (Maykel)')).toBe(true);
  const name = loadPage(levels[0].path).querySelector('header.topbar a.name')!;
  expect([normalize(name.text), name.getAttribute('href')]).toEqual(['Michael Romero (Maykel)', '/#menu']);
});

test('every page has one mute button, hidden until the script runs', () => {
  expect(distHtmlFiles().length).toBeGreaterThan(0);
  for (const f of distHtmlFiles()) {
    const b = parse(read(f)).querySelectorAll('button[data-mute]');
    expect([f, b.length, b[0]?.hasAttribute('hidden'), b[0]?.getAttribute('aria-pressed'), normalize(b[0]?.text ?? '')])
      .toEqual([f, 1, true, 'false', 'Mute']);
  }
});

test('the blocks come in the design order', () => {
  expect(doc.querySelectorAll('main > section').map(e => e.id)).toEqual(['title', 'menu']);
});

test("the menu's intro: the site's subheading as its focusable heading, then the summary sentence and the bonus line", () => {
  const h = doc.querySelector('#menu h2#menu-title')!;
  expect([normalize(h.text), h.getAttribute('tabindex')]).toEqual([copy.roleLine, '-1']);
  expect(doc.querySelectorAll('#menu .intro p').map(p => normalize(p.text))).toEqual([copy.proofLine, copy.bonusLine]);
});

test('the HUD: real stats only, each one tied to the projects', () => {   // anti-goal: no inflated number
  expect(doc.querySelectorAll('#menu .hud li').map(li => normalize(li.text)))
    .toEqual(['3 projects live on Roblox', '49 minigames in one arcade', 'Oct 2026 first game live']);
  expect(String(projects.length)).toBe('3');
  expect(bySlug('happy-duck-arcade').writeUp[0]).toContain('49 minigame');
  expect(bySlug('steal-a-sprout').when).toBe('Oct 2026');
});

test('the reel waits for a tap and loads nothing before it', () => {
  const v = doc.querySelector('figure#reel video')!;
  expect(v.hasAttribute('controls') && v.hasAttribute('playsinline') && !v.hasAttribute('autoplay')).toBe(true);
  expect([v.getAttribute('preload'), v.getAttribute('poster'), v.querySelector('source')!.getAttribute('src')])
    .toEqual(['none', '/reel/reel-poster.webp', '/reel/reel-720p.mp4']);
  expect([v.getAttribute('width'), v.getAttribute('height')]).toEqual(['1280', '720']);
});

test('the reel caption discloses the cloned voice and the AI edit', () => {
  expect(normalize(doc.querySelector('figure#reel figcaption')!.text)).toBe('Narration: my own voice, cloned with ElevenLabs. The reel was cut with AI video tools from my own gameplay footage. The Office Mayhem shots show the live game my update shipped in.');
});

test('the menu tiles: three levels in order, each a link to its page with its badge, words, status and ENTER', () => {
  const tiles = doc.querySelectorAll('#menu ul.tiles > li > a.tile').filter(a => !a.classList.contains('bonus'));
  expect(tiles.map(a => a.getAttribute('href'))).toEqual(levels.map(l => l.path));
  tiles.forEach((a, i) => {
    const l = levels[i];
    expect([a.querySelector('.lvl'), a.querySelector('h3'), a.querySelector('.line'), a.querySelector('.status'), a.querySelector('.enter')]
      .map(e => normalize(e!.text))).toEqual([String(l.n), l.tileTitle, l.tileLine, 'Live on Roblox', 'ENTER']);
    const img = a.querySelector('img')!;
    expect([img.getAttribute('alt'), img.getAttribute('loading')]).toEqual([l.project.media[0].alt, 'lazy']);
  });
  if (!isSocialReady(platforms)) expect(links('Social media')).toEqual([]);
});

test('two bonus tiles, last in the list, in order', () => {
  const items = doc.querySelectorAll('#menu ul.tiles > li');
  expect(items.map(li => li.classList.contains('bonus'))).toEqual([false, false, false, true, true]);
  expect(items.slice(3).map(li => li.querySelector('a.tile.bonus')?.getAttribute('href'))).toEqual([bonus.path, videos.path]);
});

test('the first bonus tile: a link to the bonus level with its badge, words, status, strip and ENTER', () => {
  const a = doc.querySelectorAll('#menu ul.tiles > li')[3].querySelector('a.tile.bonus')!;
  expect([a.getAttribute('href'), a.getAttribute('data-cue')]).toEqual([bonus.path, 'whoosh']);
  expect([a.querySelector('.badge'), a.querySelector('h3'), a.querySelector('.line'), a.querySelector('.status'), a.querySelector('.enter')]
    .map(e => normalize(e!.text))).toEqual(['BONUS LEVEL', 'Lamplight Pixels', bonus.tileLine, bonus.status, 'ENTER']);
  const img = a.querySelector('img')!;
  expect([img.getAttribute('alt'), img.getAttribute('loading')]).toEqual([bonus.stripAlt, 'lazy']);
});

test('the second bonus tile: its badge, title, line, strip and ENTER', () => {
  const [first, a] = doc.querySelectorAll('#menu ul.tiles > li.bonus > a.tile.panel.bonus');
  expect([a.getAttribute('href'), a.getAttribute('data-cue')]).toEqual([videos.path, 'whoosh']);
  expect([a.querySelector('.badge'), a.querySelector('h3'), a.querySelector('.line'), a.querySelector('.enter')]
    .map(e => normalize(e!.text))).toEqual(['BONUS LEVEL 2', 'Claude Code Videos', '8 videos · 3 series · made with Claude Code', 'ENTER']);
  expect(a.querySelectorAll('.line span').map(s => normalize(s.text))).toEqual(['8 videos ·', '3 series ·', 'made with Claude Code']);
  const img = a.querySelector('img')!;
  expect([img.getAttribute('alt'), img.getAttribute('loading')]).toEqual([videos.stripAlt, 'lazy']);
  // The same parts in the same order as the first bonus tile's, less the status line: the design gives it none.
  const parts = (tile: HTMLElement) => tile.childNodes.filter(n => n.nodeType === 1)
    .map(n => [(n as HTMLElement).rawTagName, (n as HTMLElement).getAttribute('class') ?? ''].join('.'));
  expect(parts(first)).toEqual(['span.badge', 'picture.', 'h3.', 'p.line', 'p.status', 'span.btn enter']);
  expect(parts(a)).toEqual(parts(first).filter(p => p !== 'p.status'));
});

test('How I work, with the change-notes line only when he confirmed it', () => {
  expect(t).toContain('AI assistants draft and refactor Luau; I own design, integration, debugging, playtesting and QA, and can explain every system I ship.');
  expect(t).toContain('I test every build on PC and phone screens.');
  expect(t.includes('I keep clear notes on every change')).toBe(inputs.confirmsChangeNotes === true);
});

test('the player card, in full: photo, name, player line, About, How I work, Rate and hours, Contact', () => {
  const card = doc.querySelector('#menu #player')!;
  expect(normalize(card.querySelector('h3')!.text)).toBe('Michael Romero');
  expect(normalize(card.querySelector('.player-line')!.text)).toBe('Player 1 · from the Philippines · full-time');
  expect(card.querySelectorAll('h4').map(h => normalize(h.text))).toEqual(['How I work', 'Rate and hours', 'Contact']);
  expect(normalize(card.querySelector('.face')!.text)).toBe('');   // no note under the photo (12-12)
  expect(card.querySelectorAll('figcaption')).toHaveLength(0);
});

test('the player card shows his photo: AVIF and WebP at 240 and 480 px wide, loaded lazily, with its alt text (12-12)', () => {
  const picture = doc.querySelector('#player .face picture');
  expect(picture).not.toBeNull();
  const sources = picture!.querySelectorAll('source');
  expect(sources.map(s => s.getAttribute('type'))).toEqual(['image/avif', 'image/webp']);
  const widths = (srcset?: string) => (srcset ?? '').split(',').map(c => c.trim().split(/\s+/)[1]);
  for (const s of sources) expect(widths(s.getAttribute('srcset'))).toEqual(['240w', '480w']);
  const img = picture!.querySelector('img')!;
  expect([img.getAttribute('alt'), img.getAttribute('loading')]).toEqual(['Photo of Michael Romero', 'lazy']);
});

test('the player card holds the About paragraph once, ending with his hobbies (12-12)', () => {
  const card = doc.querySelector('#player')!;
  // The card's own paragraphs, less the player line: the ones in How I work, Rate and hours and Contact don't count.
  const about = card.querySelectorAll('p').filter(p => !p.classList.contains('player-line') && p.closest('section') === card);
  expect(about.length).toBe(1);
  expect(normalize(about[0].text)).toMatch(/guitar, gaming and gardening\.$/);
});

test('rate and hours: the daily overlap he chose (12-11: "10pm–2am")', () => {
  expect(normalize(doc.querySelector('#rate-hours')!.text))
    .toContain('Hours: flexible, with a fixed daily overlap of 10pm–2am PHT (9am–1pm US Eastern from November to mid-March, 10am–2pm the rest of the year).');
});

test('rate and hours: the monthly rate from his saved OnlineJobs.ph profile (12-11)', () => {
  expect(normalize(doc.querySelector('#rate-hours')!.text)).toContain('Full-time monthly rate: PHP 51,040 (about US$800)');
});

// Guard: the footer already offered all three on every page.
test("every page offers his email, OnlineJobs.ph profile and resume in its #contact", () => {
  for (const f of distHtmlFiles()) {
    const c = parse(read(f)).querySelector('#contact')!;
    expect([f, ['mailto:maykelromero95@gmail.com', 'https://www.onlinejobs.ph/jobseekers/info/3295188',
      '/resume/Michael-Romero-Resume.pdf'].every(h => c.querySelector(`a[href="${h}"]`))]).toEqual([f, true]);
  }
});

test('the contact links keep their words on every page: the email itself, the profile and the resume', () => {
  expect(distHtmlFiles().length).toBeGreaterThan(0);
  for (const f of distHtmlFiles()) {
    const c = parse(read(f)).querySelector('#contact')!;
    expect([f, c.querySelectorAll('ul.contact-links a').map(a => normalize(a.text))])
      .toEqual([f, ['maykelromero95@gmail.com', 'My OnlineJobs.ph profile', 'Download my resume (PDF)']]);
  }
});

test("the home preview's alt text calls the stolen sprout a pod, as the rest of the site does", () => {
  expect(doc.querySelector('meta[property="og:image:alt"]')!.getAttribute('content'))
    .toBe('My avatar running off with a stolen sprout pod while a giant brick guardian chases, in Steal a Sprout');
});
