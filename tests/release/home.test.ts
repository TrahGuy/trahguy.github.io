// The home page, tier 6, read from the built page: Mercy's door and the big number, the walk past the growth, the street
// of episodes, one scene from draft to finished, what he can do, the older work with its dated views, the contact and the
// player. The words are those of his copy (23, 24 and 29 Dec 2026), typed here on purpose: a change to them should fail
// until it is approved. The growth numbers are not typed: src/content/growth.ts holds them, and its own test checks them.
import { parse, type HTMLElement } from 'node-html-parser';
import { episodes } from '../../src/content/episodes';
import { headline, prints, readings, short, since, source, things, time } from '../../src/content/growth';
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

test("the opening: his name as the page's one h1, his title and the sentence he chose (29 Dec 2026)", () => {
  expect(texts('h1')).toEqual(['Michael Romero']);
  expect(text('.opening .role')).toBe('AI Animation Producer');   // the stylesheet shows it in capitals
  expect(text('.opening .says')).toBe('I direct, AI builds, and millions watch.');
});

test('the big number, always on one episode of a named show: what it counts, how fast it came and from how many followers', () => {
  const p = doc.querySelector('.opening .number')!;
  expect(normalize(p.querySelector('.visually-hidden')!.text)).toBe(headline);   // real words, for a screen reader and a search
  expect(p.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  expect(p.querySelectorAll('.letter')).toHaveLength(headline.length);
  expect(text('.opening .counts')).toBe('views on one episode of Sa Purok Namin');
  expect(doc.querySelectorAll('.opening .counts a').map(a => [normalize(a.text), a.attributes])).toEqual([['Sa Purok Namin', { href: 'https://www.facebook.com/sapuroknamin' }]]);   // a plain link, like the contact's
  expect(text('.opening .proof')).toBe(`in ${time}, with no ads, on a page that had 92 followers`);
});

test("the opening's two ways on: Watch the episode with its length, then Write to me", () => {
  expect(doc.querySelectorAll('.opening .go a').map(a => normalize(a.text))).toEqual(['Watch the episode · 2:46', 'Write to me']);
  expect(doc.querySelector('.opening .write')!.getAttribute('href')).toBe('mailto:maykelromero95@gmail.com');
});

test('the skip link comes first, then the top bar: Episodes, Growth, How it’s made, More work, Contact and the sound switch', () => {
  expect(link(doc.querySelector('a, button')!)).toEqual(['Skip to videos', '#episodes']);
  const bar = doc.querySelector('.opening header')!;
  expect(bar.querySelectorAll('a').map(link)).toEqual([['Episodes', '#episodes'], ['Growth', '#growth'],
    ['How it’s made', '#process'], ['More work', '#work'], ['Contact', '#contact']]);
  expect(bar.querySelectorAll('button[data-mute]')).toHaveLength(1);
});

test('the walk: a footprint for every 100,000 views, the count beside a way past it, and each number in its words', () => {
  const s = doc.querySelector('#growth')!;
  expect(normalize(s.querySelector('h2')!.text)).toBe('Growth');
  expect(s.querySelectorAll('.print')).toHaveLength(prints);
  expect(normalize(s.querySelector('.scale')!.text)).toBe('1 footprint = 100,000 views');
  expect(normalize(s.querySelector('.count')!.text)).toBe(`${(prints * 100_000).toLocaleString('en-US')} views`);   // the whole walk, before any script counts it
  expect(link(s.querySelector('.onward a')!)).toEqual(['Skip to the episodes', '#episodes']);
  expect(s.querySelectorAll('.thing').map(t => normalize(t.text))).toEqual([`${things[0].number} people reached`, `${things[1].number} of views came from non-followers`,
    `${things[2].number} views that lasted a minute or more`, `${things[3].number} reactions`, `92 to ${things[4].number} followers in ${time}`]);
  expect(normalize(s.querySelector('.source')!.text)).toBe(source);
});

test('the first days as a sewn thread, once for a laptop and once for a phone, and every reading in a table', () => {
  const last = readings.at(-1)!;
  const s = doc.querySelector('#growth .cloth')!;
  expect(normalize(s.querySelector('h3')!.text)).toBe(`The first ${time}`);
  expect(s.querySelectorAll('svg[role=img]').map(g => g.getAttribute('aria-label'))).toEqual(Array(2).fill(
    `Views of the episode: 1,786 after 2 hours, 1.97M after 18 hours, 3.05M after 1 day, ${short(last.views)} after ${since(last)}`));
  expect(s.querySelectorAll('tbody tr').map(r => r.querySelectorAll('th, td').map(c => normalize(c.text))))
    .toEqual(readings.map(r => [`${r.h} h ${r.m} min`, r.views.toLocaleString('en-US')]));
});

test('the street: the show, what its name means, and the way past it', () => {
  expect(['.gate h2', '.gate .meaning', '.gate .about'].map(text)).toEqual(['Kaya Pala, starring Tito Baloy', 'Kaya pala means: so that’s why!',
    'Tito Baloy is wrong about everything. A calm narrator sets him right, and you learn something true in about a minute.']);
  expect(link(doc.querySelector('.street .skipstreet')!)).toEqual(['Skip the street', '#process']);
});

test("the street's gate also holds the trailer with its length, and the line that opened the page before (23 Dec 2026)", () => {
  expect(text('.gate .same')).toBe('The same characters come back in every episode.');
  expect(doc.querySelectorAll('.gate a').map(a => normalize(a.text))).toEqual(['Play the trailer · 0:30']);
});

test("the street's six places, in order, each with its sign, both titles, what it teaches and its length", () => {
  const place = (e: HTMLElement) => ['.sign', '.en', '.tl', '.learn', '.runs'].map(s => normalize(e.querySelector(s)!.text));
  expect(doc.querySelectorAll('.street .place').map(place)).toEqual([
    ['Beach', 'I’m Stronger Than the Sea!', 'Mas malakas ako sa dagat!', 'What to do when a rip current pulls you out.', '1:00'],
    ['Elevator', 'We’re Running Out of Air!', 'Mauubusan tayo ng hangin!', 'What to do when you’re stuck in an elevator.', '1:01'],
    ['Jeepney', 'Somebody Pushed Me!', 'May tumulak sa’kin!', 'Why you fall forward when the driver brakes.', '1:14'],
    ['Quicksand', 'Pull Me Out!', 'Hilahin mo ’ko!', 'How to get out of quicksand.', '1:00'],
    ['Videoke', 'I Have the Voice of an Angel!', 'Boses anghel ako!', 'Why your voice sounds different in a recording.', '1:23'],
    ['Desert', 'We’re in the Sahara!', 'Nasa Sahara na tayo!', 'How leaves in a plastic bag give you a little water.', '1:01'],
  ]);
  expect(doc.querySelectorAll('.street .place a').map(a => a.getAttribute('aria-label'))).toEqual([
    'Play I’m Stronger Than the Sea! (1:00)', 'Play We’re Running Out of Air! (1:01)', 'Play Somebody Pushed Me! (1:14)',
    'Play Pull Me Out! (1:00)', 'Play I Have the Voice of an Angel! (1:23)', 'Play We’re in the Sahara! (1:01)']);
  for (const e of doc.querySelectorAll('.street .tl')) expect(e.getAttribute('lang')).toBe('tl');   // read out as Tagalog
});

test('the blocks come in the approved order, with the contact as the page footer', () => {
  expect(doc.querySelectorAll('main > section').map(s => s.id)).toEqual(['top', 'growth', 'episodes', 'process', 'skills', 'work']);
  expect(doc.querySelectorAll('body > footer').map(f => f.id)).toEqual(['contact']);
});

test('from draft to finished: what the slider shows, then his three notes and what each one changed', () => {
  const s = doc.querySelector('#process')!;
  expect(normalize(s.querySelector('h2')!.text)).toBe('From draft to finished');
  expect(normalize(s.querySelector('.lead')!.text)).toBe('Drag to compare. Claude Code builds each scene to my direction. I watch, listen and send it back until it’s right.');
  expect(normalize(s.querySelector('h3')!.text)).toBe('Three notes I gave:');
  expect(s.querySelectorAll('.notes li').map(li => ['b', 'span'].map(e => normalize(li.querySelector(e)!.text)))).toEqual([
    ['“The accent sounds off.”', 'Two finished episodes got new voices.'],
    ['“‘Dose’ sounds like ‘dos’.”', 'Twelve was being heard as two, so the line was voiced again.'],
    ['“Show his strength.”', 'A meter drains while Tito does the wrong thing, so the lesson works even with the sound off.'],
  ]);
  expect(s.querySelectorAll('figure').map(f => [normalize(f.querySelector('figcaption')!.text), f.querySelector('img')!.getAttribute('src')]))
    .toEqual([['Rough draft', '/making/draft.webp'], ['Finished', '/making/final.webp']]);
  const slider = s.querySelector('input[type=range]')!;   // the browser's own control, so the arrow keys move it
  expect(['min', 'max', 'value', 'aria-label'].map(a => slider.getAttribute(a))).toEqual(['0', '100', '50', 'Drag to compare. Rough draft / Finished']);
});

test("Pick a Blip's channel views stand beside it: one number, what it counts, and where and when it was read", () => {
  expect(doc.querySelectorAll('#work article').map(a => [normalize(a.querySelector('h3')!.text), ...a.querySelectorAll('.views > *').map(e => normalize(e.text))])).toEqual([
    ['Pick a Blip', '45.5K', 'channel views', 'YouTube Studio, Nov 23 – Dec 20, 2026.'], ['Lamplight Pixels'], ['Claude Code videos']]);
  // Kaya Pala's follower count and the other apps' numbers stay off the site; followers are named only for Sa Purok Namin.
  expect(normalize(doc.text)).not.toMatch(/25\s?K/i);
  expect(normalize(doc.text).match(/\S+ followers|\S*-followers/gi)).toEqual(['92 followers', 'non-followers', `${things[4].number} followers`]);
});

test("what he can do, in the resume's words, each linked to the part of the page that shows it", () => {
  const s = doc.querySelector('#skills')!;
  expect(normalize(s.querySelector('h2')!.text)).toBe('What I can do');
  expect(s.querySelectorAll('li').map(li => [normalize(li.querySelector('h3')!.text), normalize(li.querySelector('p')!.text)])).toEqual([
    ['Video', 'Creative direction, episode briefs, review notes, quality control, short-form editing'],
    ['AI production', 'Video workflows with Claude Code, AI voiceovers'],
    ['Channels', 'YouTube publishing, social media management, thumbnails with AI image tools'],
    ['Roblox', 'Game design, playtesting, Luau with AI coding assistants'],
  ]);
  expect(s.querySelectorAll('a').map(a => a.getAttribute('href'))).toEqual(['#episodes', '#process', '#growth', '#games']);
  expect(normalize(s.querySelectorAll('a')[2].text)).toBe('social media management');   // the growth proves that part only
  expect(normalize(s.querySelector('.english')!.text)).toBe('English: C1 (Advanced)');
});

test('more work: three series, each with its line, its page and two clips', () => {
  const s = doc.querySelector('#work')!;
  expect(normalize(s.querySelector('h2')!.text)).toBe('More work');
  expect(s.querySelectorAll('article').map(a => [...link(a.querySelector('h3 a')!), normalize(a.querySelector('p')!.text)])).toEqual([
    ['Pick a Blip', '/ai-videos/#pick-a-blip', 'Animal comedy with the same four characters in every episode'],
    ['Lamplight Pixels', '/lamplight-pixels/', 'Pixel-art stories'],
    ['Claude Code videos', '/ai-videos/', 'Short pieces and 3D tests'],
  ]);
  expect(s.querySelectorAll('a.shot').map(a => [a.getAttribute('data-clip'), a.getAttribute('aria-label'), normalize(a.text)])).toEqual([
    ['door', 'Play Never Paint a Fake Door (0:09)', '0:09'], ['blip', 'Play Freeze Dance Detective (0:11)', '0:11'],
    ['pool', 'Play Stay One Year: The Pool (1:16)', '1:16'], ['greenhouse', 'Play Build a greenhouse with no heater (0:33)', '0:33'],
    ['slice', 'Play The Last Slice (0:12)', '0:12'], ['street', 'Play Street scene (0:05)', '0:05'],
  ]);
});

test("Roblox games: the reel's button, then each game leading to its page", () => {
  const s = doc.querySelector('#games')!;
  expect(normalize(s.querySelector('h3')!.text)).toBe('Roblox games');
  const reel = s.querySelector('a[data-clip="reel"]')!;
  expect([normalize(reel.text), reel.getAttribute('href'), reel.hasAttribute('data-wide')]).toEqual(['Game reel · 0:43', '/reel/reel-720p.mp4', true]);
  expect(s.querySelectorAll('li a').map(a => [a.getAttribute('href'), normalize(a.text), a.querySelector('img')!.getAttribute('alt')]))
    .toEqual(levels.map(l => [l.path, l.tileTitle, l.project.media[0].alt]));
  expect(levels.map(l => l.tileTitle)).toEqual(['Steal a Sprout', 'Happy Duck Arcade', 'Office Mayhem update']);
});

test('the player: one dialog whose video waits for a tap, and every clip link carries its file, name and credit', () => {
  const players = doc.querySelectorAll('dialog');
  expect(players).toHaveLength(1);
  const v = players[0].querySelector('video')!;
  expect([v.hasAttribute('controls'), v.hasAttribute('playsinline'), v.hasAttribute('autoplay'), v.getAttribute('preload'),
    v.hasAttribute('src'), v.querySelectorAll('source').length]).toEqual([true, true, false, 'none', false, 0]);
  const links = doc.querySelectorAll('a[data-clip]:not([data-subtitles])');
  expect(new Set(links.map(a => a.getAttribute('data-clip')))).toEqual(new Set(Object.keys(clips)));
  for (const a of links) {
    const c = clips[a.getAttribute('data-clip') as keyof typeof clips];
    expect([a.getAttribute('href'), a.getAttribute('data-name'), a.getAttribute('data-credit'), a.getAttribute('data-cue'),
      a.getAttribute('data-astro-prefetch')]).toEqual([c.src, c.name, c.credit, 'open', 'false']);
    expect(resolveDist(c.src), c.src).not.toBeNull();
  }
});

test('the trailer and the six episodes open in the player with their English subtitles and what he did', () => {
  const links = doc.querySelectorAll('.street a[data-subtitles]');
  expect(links.map(a => [a.getAttribute('data-clip'), a.getAttribute('data-name')])).toEqual([
    ['trailer', 'Kaya Pala, starring Tito Baloy'], ...episodes.map(e => [e.slug, e.title])]);
  expect(episodes).toHaveLength(6);
  for (const a of links) {
    const slug = a.getAttribute('data-clip');
    expect(['href', 'data-subtitles', 'data-credit', 'data-cue', 'data-astro-prefetch'].map(n => a.getAttribute(n))).toEqual([
      `/episodes/${slug}.mp4`, `/episodes/${slug}.en.vtt`,
      'In Tagalog with English subtitles. The voices are AI voices. I directed it and approved the final cut.', 'open', 'false']);
    const poster = a.getAttribute('data-poster');
    expect(poster).toBe(`/episodes/${slug}.webp`);
    for (const file of [a.getAttribute('href')!, a.getAttribute('data-subtitles')!, poster!]) expect(resolveDist(file), file).not.toBeNull();
  }
});

test("Mercy's episode opens in the player with its English subtitles, and says that its voices are AI voices and what he did", () => {
  const a = doc.querySelector('.opening a.watch')!;
  expect(['data-clip', 'data-name', 'data-credit', 'data-cue', 'data-astro-prefetch'].map(n => a.getAttribute(n))).toEqual(['mercy',
    'Sa Purok Namin: Someone Comes Home to Mercy', 'In Tagalog with English subtitles. The voices are AI voices. I directed it and approved the final cut.', 'open', 'false']);
  expect(['href', 'data-poster', 'data-subtitles'].map(n => a.getAttribute(n))).toEqual(['mp4', 'webp', 'en.vtt'].map(end => `/purok/mercy.${end}`));
  for (const file of ['href', 'data-poster', 'data-subtitles'].map(n => a.getAttribute(n)!)) expect(resolveDist(file), file).not.toBeNull();
});

test('nothing on the page plays by itself: the one video is the player, which waits for a tap', () => {
  expect(doc.querySelectorAll('video')).toHaveLength(1);
  expect(doc.querySelectorAll('[data-hold], video[autoplay]')).toEqual([]);
});

test("the player's credit lines, as approved; the reel keeps its disclosure word for word", () => {
  expect(Object.fromEntries(Object.entries(clips).map(([k, c]) => [k, `${c.name} | ${c.credit}`]))).toEqual({
    door: 'Never Paint a Fake Door | Pick a Blip · 28.5K views on this Short from Nov 23 to Dec 20, 2026. I briefed the animation, reviewed the timing and approved the cut.',
    blip: 'Freeze Dance Detective | Pick a Blip · A dance-floor puzzle with a replay. I directed Claude Code and reviewed the animation and timing.',
    slice: 'The Last Slice | Pick a Blip · All four voices in one kitchen scene. I directed Claude Code and reviewed each cut.',
    street: 'Street scene | 3D stage tests · No sound · Claude Code wrote the scripts that build the stage and render the frames. I chose the look and compared the stills against the style reference.',
    greenhouse: 'Build a greenhouse with no heater | Lamplight Pixels · AI agents wrote and rendered this Short to my brief. I reviewed and published the final cut. The voice is AI-generated.',
    pool: 'Stay One Year: The Pool | Lamplight Pixels · I set the format and look, directed the AI production and approved the final cut.',
    reel: 'Roblox game reel | Narration: my own voice, cloned with AI. The reel was cut with AI video tools from my own gameplay footage. The Office Mayhem shots show the live game my update shipped in.',
  });
});

test('the numbers show as words only: every picture on the page is a still, a game picture or his photo', () => {
  for (const img of doc.querySelectorAll('img')) expect(img.getAttribute('src')).toMatch(/^\/(home|shorts|dawn|episodes|making|_astro)\//);
  for (const source of doc.querySelectorAll('picture source')) expect(source.getAttribute('srcset')).toMatch(/^\/(dawn|_astro)\//);
});

test('the contact: his photo, the question, when he is free, the button with his email, four links, and Back to top', () => {
  const f = doc.querySelector('footer#contact')!;
  expect([normalize(f.querySelector('h2')!.text), normalize(f.querySelector('.when')!.text)])
    .toEqual(['Need someone to run an animated series?', 'Available part-time or full-time · Philippines (UTC+8)']);
  expect(f.querySelectorAll('img').map(i => [i.getAttribute('src'), i.getAttribute('alt')]))
    .toEqual([['/home/photo.webp', 'Michael Romero, smiling, in a white shirt, a dark vest and a tie']]);
  expect(f.querySelectorAll('a').map(link)).toEqual([[`Write to me ${inputs.email}`, `mailto:${inputs.email}`],
    ['My OnlineJobs.ph profile', inputs.oljProfileUrl], ['Download my resume (PDF)', '/resume/Michael-Romero-Resume.pdf'],
    ['Sa Purok Namin page', 'https://www.facebook.com/sapuroknamin'], ['Kaya Pala page', 'https://www.facebook.com/titobaloykayapala/'],
    ['Back to top ↑', '#top']]);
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
    const email = f === 'dist/index.html' ? 'Write to me maykelromero95@gmail.com' : 'maykelromero95@gmail.com';   // the home's is a button
    expect([f, words]).toEqual([f, [email, 'My OnlineJobs.ph profile', 'Download my resume (PDF)']]);
  }
});

test('the missing-page answer shares the home preview, in the same words', () => {
  const shared = (d: typeof doc) => ['og:image', 'og:image:alt'].map(p => d.querySelector(`meta[property="${p}"]`)!.getAttribute('content'));
  expect(shared(parse(read('dist/404.html')))).toEqual(shared(doc));
});
