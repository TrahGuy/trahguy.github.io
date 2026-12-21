import type { HTMLElement } from 'node-html-parser';
import { bonus } from '../../src/content/bonus';
import { clipName, lengthLabel } from '../../src/content/clip';
import { videos } from '../../src/content/videos';
import { dotParts } from '../../src/lib/format';
import { loadPage, normalize, resolveDist } from './helpers';

let doc: HTMLElement;
beforeAll(() => { doc = loadPage(videos.path); });

const text = (el: HTMLElement | null) => (el ? normalize(el.text) : null);
const clips = videos.series.flatMap(s => s.clips);

test('one card: BONUS LEVEL 2, the title as the one outlined h1, and the count', () => {
  expect(doc.querySelectorAll('article.project').map(c => c.id)).toEqual(['ai-videos']);
  expect(text(doc.querySelector('.level-badge'))).toBe('BONUS LEVEL 2');
  expect(doc.querySelectorAll('h1').map(h => [normalize(h.text), h.classList.contains('halo')])).toEqual([['Claude Code Videos', true]]);
  expect(text(doc.querySelector('article.project .project-head .status'))).toBe('8 videos · 3 series');
});

test("the write-up's two paragraphs and the six steps, each tagged ME or AI", () => {
  expect(doc.querySelectorAll('article.project .write-up p').map(p => normalize(p.text))).toEqual(videos.writeUp);
  expect(text(doc.querySelector('section.process h2'))).toBe('HOW A VIDEO GETS MADE');
  const steps = doc.querySelectorAll('section.process ol > li').map(li => [text(li.querySelector('.step')), text(li.querySelector('.who'))]);
  expect(steps).toEqual(videos.process.steps.map(s => [s.label, s.who]));
  expect(steps).toHaveLength(6);
});

test('three series in order, each with its heading, lines and clips', () => {
  const sections = doc.querySelectorAll('article.project > section.series');
  expect(sections.map(s => s.id)).toEqual(videos.series.map(s => s.id));
  for (const [i, s] of videos.series.entries()) {
    const section = sections[i];
    // A series' name is its heading, under its kind of work; a series with no name is headed by its kind alone.
    expect([text(section.querySelector('.kind')), section.querySelectorAll('h2').map(h => normalize(h.text))], s.id)
      .toEqual([s.title ? s.tag : null, [s.title ?? s.tag]]);
    expect(section.querySelectorAll('.lines p').map(p => normalize(p.text)), s.id).toEqual(s.lines);
    const cards = section.querySelectorAll('ul.clips > li > figure.clip');
    expect(cards.map(c => c.id), s.id).toEqual(s.clips.map(c => c.slug));
    expect(cards.map(c => ['.format', 'figcaption h3', '.line', '.views', '.stat', '.silent'].map(sel => text(c.querySelector(sel)))), s.id)
      .toEqual(s.clips.map(c => [c.tag ?? null, c.title, c.line ?? null, c.views ? `${c.views} views` : null, c.stat ?? null,
        c.silent ? 'NO SOUND' : null]));
  }
});

test('every clip waits for play: nothing but its poster before it, and never autoplay, loop or muted', () => {
  expect(doc.querySelectorAll('video')).toHaveLength(8);
  for (const c of clips) {
    const v = doc.querySelector(`figure#${c.slug} video`)!, src = v.querySelector('source')!;
    expect(['controls', 'playsinline', 'autoplay', 'loop', 'muted'].map(a => v.hasAttribute(a)), c.slug).toEqual([true, true, false, false, false]);
    expect([v.getAttribute('preload'), v.getAttribute('poster'), src.getAttribute('src'), src.getAttribute('type')], c.slug)
      .toEqual(['none', `/shorts/${c.slug}.webp`, `/shorts/${c.slug}.mp4`, 'video/mp4']);
    expect([v.getAttribute('width'), v.getAttribute('height'), v.getAttribute('aria-label')], c.slug).toEqual(['540', '960', clipName(c)]);
    expect([resolveDist(`/shorts/${c.slug}.webp`), resolveDist(`/shorts/${c.slug}.mp4`)], c.slug)
      .toEqual([`dist/shorts/${c.slug}.webp`, `dist/shorts/${c.slug}.mp4`]);
    const b = doc.querySelector(`figure#${c.slug} button.clip-play`)!;
    expect([b.getAttribute('type'), b.hasAttribute('hidden'), b.getAttribute('data-cue'), normalize(b.text)], c.slug)
      .toEqual(['button', true, 'click', `WATCH · ${lengthLabel(c.seconds)} ${c.name}`]);
  }
});

test('SEE ALL FOUR leads to the Lamplight Pixels page, and it is the only link inside a series', () => {
  expect(doc.querySelectorAll('section.series a').map(a => [normalize(a.text), a.getAttribute('href'), a.getAttribute('data-cue')]))
    .toEqual([['SEE ALL FOUR', bonus.path, 'whoosh']]);
  expect(doc.querySelectorAll('section#lamplight-pixels a')).toHaveLength(1);
});

test('the page ends with BACK TO MENU and CONTACT ME, and has no NEXT LEVEL', () => {
  expect(doc.querySelectorAll('.level-end a').map(a => [normalize(a.text), a.getAttribute('href')]))
    .toEqual([['BACK TO MENU', '/#menu'], ['CONTACT ME', '/#contact']]);
  expect(doc.querySelectorAll('a').map(a => normalize(a.text))).not.toContain('NEXT LEVEL');
});

test('the tools line, word for word, breaking only between tools', () => {
  expect(text(doc.querySelector('article.project .tools'))).toBe('Claude Code · OpenMontage · ElevenLabs · Blender · ffmpeg · CapCut');
  expect(doc.querySelectorAll('article.project .tools span').map(s => normalize(s.text))).toEqual(dotParts(videos.tools));
});

test('the page links nowhere outside the site', () => {
  const hrefs = doc.querySelectorAll('#ai-videos a[href]').map(a => a.getAttribute('href')!);
  expect(hrefs.length).toBeGreaterThanOrEqual(1);
  expect(hrefs.filter(h => !h.startsWith('/') || h.startsWith('//'))).toEqual([]);
});
