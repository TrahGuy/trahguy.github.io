// The home page as approved on 22 Dec 2026, read from the built page: its opening screen, Pick a Blip's dated
// results, the selected work, how a series runs, Lamplight Pixels, the Roblox games, the contact and the player. The
// words are the approved ones, typed here on purpose: a change to them should fail until it is approved.
import { parse, type HTMLElement } from 'node-html-parser';
import { clips } from '../../src/content/home';
import { inputs } from '../../src/content/inputs';
import { levels } from '../../src/content/levels';
import { distHtmlFiles, loadPage, normalize, read, resolveDist } from './helpers';

let doc: HTMLElement;
const text = (selector: string) => normalize(doc.querySelector(selector)!.text);
const texts = (selector: string) => doc.querySelectorAll(selector).map(e => normalize(e.text));
const link = (a: HTMLElement) => [normalize(a.text), a.getAttribute('href')];

beforeAll(() => {
  doc = loadPage('/');
});

test('the opening screen: his role, his name as the page\'s one h1, and the line under it', () => {
  expect(texts('h1')).toEqual(['Michael Romero']);
  expect(text('.hero .role')).toBe('Short-form video producer');   // the stylesheet shows it in capitals
  expect(text('.hero .lede'))
    .toBe('I produce animated series for YouTube Shorts. I set the look, direct AI production and review every cut before I publish.');
});

test("the opening screen's two buttons: Play Lamplight Pixels with its length, then Selected work", () => {
  const [watch, down] = doc.querySelectorAll('.hero .actions a');
  expect([normalize(watch.text), watch.getAttribute('aria-label'), watch.getAttribute('href')]).toEqual(['Play Lamplight Pixels 0:12',
    'Play Lamplight Pixels: The ice cream truck plays its song at sunset (0:12)', '/shorts/ice-cream-truck.mp4']);
  expect([...link(down), down.getAttribute('aria-label')]).toEqual(['Selected work', '#work', 'Selected work']);
});

test("the Pick a Blip card: the channel's views with their dates, and a thumbnail that plays the top Short", () => {
  const card = doc.querySelector('.hero aside.proof')!;
  expect(card.getAttribute('aria-label')).toBe('Pick a Blip result');
  expect(link(card.querySelector('a.result')!)).toEqual(['Pick a Blip / YouTube 45.5K channel views Nov 23 – Dec 20, 2026', '#blip']);
  const thumb = card.querySelector('a.proofplay')!;
  expect([thumb.getAttribute('aria-label'), thumb.getAttribute('href')])
    .toEqual(['Play Never Paint a Fake Door, the top Pick a Blip Short (0:09)', '/shorts/blip-fake-door.mp4']);
});

test('the skip link comes first, then the top bar: his name, Videos, Games, Process, Contact and the sound switch', () => {
  expect(link(doc.querySelector('a, button')!)).toEqual(['Skip to videos', '#blip']);
  const bar = doc.querySelector('.hero header')!;
  expect(bar.querySelectorAll('a').map(link)).toEqual([['Michael Romero', '#top'], ['Videos', '#blip'], ['Games', '#games'],
    ['Process', '#process'], ['Contact', '#contact']]);
  expect(bar.querySelector('a.reach')!.getAttribute('aria-label')).toBe('Contact Michael');
  expect(bar.querySelectorAll('button[data-mute]')).toHaveLength(1);
});

test('the blocks come in the approved order, with the contact as the page footer', () => {
  expect(doc.querySelectorAll('main > section').map(s => s.id)).toEqual(['top', 'blip', 'work', 'process', 'lamplight', 'games']);
  expect(doc.querySelectorAll('body > footer').map(f => f.id)).toEqual(['contact']);
});

test('Pick a Blip: the story, his part, three numbers with their labels and dates, and two clips', () => {
  const s = doc.querySelector('#blip')!;
  expect(normalize(s.querySelector('h2')!.text)).toBe('Pick a Blip');
  expect(normalize(s.querySelector('.label')!.text)).toBe('Series spotlight / YouTube Shorts');
  expect(s.querySelectorAll('.caseCopy > p').map(p => normalize(p.text))).toEqual([
    'A fox paints a fake door on a brick wall and waits for his friend to walk into it. The prank drew 28.5K views in 28 days, making it my top Short for that period.',
    'I write the briefs and direct Claude Code to animate the same cast across episodes. I review the timing of the jokes, voices and sound effects before I approve each cut.',
  ]);
  expect(s.querySelectorAll('.stats > div').map(d => [normalize(d.querySelector('strong')!.text), normalize(d.querySelector('span')!.text)]))
    .toEqual([['45.5K', 'Channel views'], ['28.5K', 'Top Short views'], ['59.8%', 'Stayed to watch, all Shorts']]);
  expect(normalize(s.querySelector('.source')!.text)).toBe('All three from YouTube Studio, Nov 23 – Dec 20, 2026. “Stayed to watch” is the share of Shorts views that weren’t swiped away. It isn’t a completion rate.');
  expect(s.querySelectorAll('.pair a.shot').map(a => [a.getAttribute('data-clip'), normalize(a.text), a.getAttribute('aria-label')]))
    .toEqual([['door', '0:09 Never Paint a Fake Door', 'Play Never Paint a Fake Door (0:09)'],
      ['blip', '0:11 Freeze Dance Detective', 'Play Freeze Dance Detective (0:11)']]);
});

test('Selected work: All videos, then three clips, each with its series and kind', () => {
  const s = doc.querySelector('#work')!;
  expect(normalize(s.querySelector('h2')!.text)).toBe('Selected work');
  expect(link(s.querySelector('a.textlink')!)).toEqual(['All videos', '/ai-videos/']);
  expect(s.querySelectorAll('a.shot').map(a => [a.getAttribute('data-clip'), normalize(a.text)])).toEqual([
    ['greenhouse', '0:33 Lamplight Pixels / Cozy build Build a greenhouse with no heater'],
    ['slice', '0:12 Pick a Blip / Gag The Last Slice'],
    ['street', '0:05 3D stage tests / No sound Street scene'],
  ]);
});

test("How I run a series: the sentence, then seven steps, each his or the AI's", () => {
  const s = doc.querySelector('#process')!;
  expect([normalize(s.querySelector('.label')!.text), normalize(s.querySelector('h2')!.text)]).toEqual(['Process', 'How I run a series']);
  expect(s.querySelectorAll('p').map(p => normalize(p.text))).toEqual(["I make videos by directing Claude Code. I write the brief and set the look, it writes and runs the code that draws, animates and assembles each video, and I check every cut and send it back until it's right."]);
  expect(s.querySelectorAll('ol.steps li').map(li => [normalize(li.querySelector('b')!.text), normalize(li.querySelector('.what')!.text),
    normalize(li.querySelector('.who')!.text)])).toEqual([
    ['1', 'Write the brief: the idea, the look, the format', 'ME'],
    ['2', 'Write the code that builds the scene and the animation', 'AI'],
    ['3', 'Render the frames, voices, captions and sound', 'AI'],
    ['4', 'Watch every cut and send back notes', 'ME'],
    ['5', 'Fix and render again', 'AI'],
    ['6', 'Approve the final cut', 'ME'],
    ['7', 'Publish it and track how it performs', 'ME'],
  ]);
});

test("Lamplight Pixels: the premise, his part, two dated numbers, See all four Shorts, and The Pool's card", () => {
  const s = doc.querySelector('#lamplight')!;
  expect([normalize(s.querySelector('.label')!.text), normalize(s.querySelector('h2')!.text)])
    .toEqual(['Story Shorts / YouTube and Facebook', 'Lamplight Pixels']);
  expect(s.querySelectorAll('.caseCopy > p').map(p => normalize(p.text))).toEqual([
    'What if you spent a year at a swimming pool where it’s always 3 AM? That’s the premise of The Pool, one of 28 Shorts I published on my channel by December 12, 2026.',
    'I set the format and visual style. AI agents write and render each Short from my brief. I review the cuts, request changes, publish the final version and track how viewers respond.',
  ]);
  expect(s.querySelectorAll('.stats > div').map(d => normalize(d.text)))
    .toEqual(['1.4K Views on The Pool Dec 12, 2026', '68.5% Stayed to watch The Pool Nov 2026']);
  expect(link(s.querySelector('a.textlink')!)).toEqual(['See all four Shorts', '/lamplight-pixels/']);
  const pool = s.querySelector('a.pool')!;
  expect([pool.getAttribute('aria-label'), normalize(pool.text), pool.getAttribute('href')])
    .toEqual(['Play Stay One Year: The Pool (1:16)', 'The Pool 1:16', '/shorts/the-pool.mp4']);
});

test("Roblox games: the reel's button, then each game's card leading to its page with its credit line", () => {
  const s = doc.querySelector('#games')!;
  expect(normalize(s.querySelector('h2')!.text)).toBe('Roblox games');
  const reel = s.querySelector('a[data-clip="reel"]')!;
  expect([normalize(reel.text), reel.getAttribute('href'), reel.hasAttribute('data-wide')]).toEqual(['Game reel · 0:43', '/reel/reel-720p.mp4', true]);
  expect(s.querySelectorAll('.shots a.shot').map(a => [a.getAttribute('href'), normalize(a.querySelector('.minor')!.text),
    normalize(a.querySelector('.name')!.text), a.querySelector('img')!.getAttribute('alt')]))
    .toEqual(levels.map(l => [l.path, l.tileLine, l.tileTitle, l.project.media[0].alt]));
  expect(levels.map(l => l.tileLine)).toEqual(['Built end to end · Oct 2026', '49 minigames · Nov to Dec 2026', "My part of a live game's update · Oct to Nov 2026"]);
});

test('the player: one dialog whose video waits for a tap, and every clip link carries its file, name and credit', () => {
  const players = doc.querySelectorAll('dialog');
  expect(players).toHaveLength(1);
  const v = players[0].querySelector('video')!;
  expect([v.hasAttribute('controls'), v.hasAttribute('playsinline'), v.hasAttribute('autoplay'), v.getAttribute('preload'),
    v.hasAttribute('src'), v.querySelectorAll('source').length]).toEqual([true, true, false, 'none', false, 0]);
  const links = doc.querySelectorAll('a[data-clip]');
  expect(new Set(links.map(a => a.getAttribute('data-clip')))).toEqual(new Set(Object.keys(clips)));
  for (const a of links) {
    const c = clips[a.getAttribute('data-clip') as keyof typeof clips];
    expect([a.getAttribute('href'), a.getAttribute('data-name'), a.getAttribute('data-credit'), a.getAttribute('data-cue'),
      a.getAttribute('data-astro-prefetch')]).toEqual([c.src, c.name, c.credit, 'open', 'false']);
    expect(resolveDist(c.src), c.src).not.toBeNull();
  }
});

test("the player's credit lines, as approved; the reel keeps its disclosure word for word", () => {
  expect(Object.fromEntries(Object.entries(clips).map(([k, c]) => [k, `${c.name} | ${c.credit}`]))).toEqual({
    sunset: 'The ice cream truck plays its song at sunset. | Lamplight Pixels · I set the look and briefed AI agents to write and render this pixel-art Short. I reviewed and published the cut.',
    door: 'Never Paint a Fake Door | Pick a Blip · 28.5K views on this Short from Nov 23 to Dec 20, 2026. I briefed the animation, reviewed the timing and approved the cut.',
    blip: 'Freeze Dance Detective | Pick a Blip · A dance-floor puzzle with a replay. I directed Claude Code and reviewed the animation and timing.',
    slice: 'The Last Slice | Pick a Blip · All four voices in one kitchen scene. I directed Claude Code and reviewed each cut.',
    street: 'Street scene | 3D stage tests · No sound · Claude Code wrote the scripts that build the stage and render the frames. I chose the look and compared the stills against the style reference.',
    greenhouse: 'Build a greenhouse with no heater | Lamplight Pixels · AI agents wrote and rendered this Short to my brief. I reviewed and published the final cut. The voice is AI-generated.',
    pool: 'Stay One Year: The Pool | Lamplight Pixels · I set the format and look, directed the AI production and approved the final cut.',
    reel: 'Roblox game reel | Narration: my own voice, cloned with AI. The reel was cut with AI video tools from my own gameplay footage. The Office Mayhem shots show the live game my update shipped in.',
  });
});

test('the numbers show as words only: every picture on the page is a clip still or a game picture', () => {
  for (const img of doc.querySelectorAll('img')) expect(img.getAttribute('src')).toMatch(/^\/(home|shorts|_astro)\//);
  for (const source of doc.querySelectorAll('picture source')) expect(source.getAttribute('srcset')).toMatch(/^\/(home|_astro)\//);
});

test('the contact: the heading, his email, his OnlineJobs.ph profile, his resume, and Back to top', () => {
  const f = doc.querySelector('footer#contact')!;
  expect([normalize(f.querySelector('.label')!.text), normalize(f.querySelector('h2')!.text)]).toEqual(['Michael Romero / Philippines', 'Planning a series?']);
  expect(f.querySelectorAll('a').map(link)).toEqual([[inputs.email, `mailto:${inputs.email}`],
    ['My OnlineJobs.ph profile', inputs.oljProfileUrl], ['Download my resume (PDF)', '/resume/Michael-Romero-Resume.pdf'], ['Back to top ↑', '#top']]);
});

test("the level pages' top bar keeps his name, and leads to the home's Games section", () => {
  const name = loadPage(levels[0].path).querySelector('header.topbar a.name')!;
  expect(link(name)).toEqual(['Michael Romero (Maykel)', '/#games']);
});

test('every page has one mute button, hidden until the script runs', () => {
  expect(distHtmlFiles().length).toBeGreaterThan(0);
  for (const f of distHtmlFiles()) {
    const b = parse(read(f)).querySelectorAll('button[data-mute]');
    expect([f, b.length, b[0]?.hasAttribute('hidden'), b[0]?.getAttribute('aria-pressed'), normalize(b[0]?.text ?? '')])
      .toEqual([f, 1, true, 'false', 'Mute']);
  }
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
    const words = [`mailto:${inputs.email}`, String(inputs.oljProfileUrl), '/resume/Michael-Romero-Resume.pdf']
      .map(h => normalize(c.querySelector(`a[href="${h}"]`)!.text));
    expect([f, words]).toEqual([f, ['maykelromero95@gmail.com', 'My OnlineJobs.ph profile', 'Download my resume (PDF)']]);
  }
});

test("the home preview's alt text calls the stolen sprout a pod, as the rest of the site does", () => {
  expect(doc.querySelector('meta[property="og:image:alt"]')!.getAttribute('content'))
    .toBe('My avatar running off with a stolen sprout pod while a giant brick guardian chases, in Steal a Sprout');
});
