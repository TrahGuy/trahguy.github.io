import type { HTMLElement } from 'node-html-parser';
import { bonus, clipName, lengthLabel } from '../../src/content/bonus';
import { videos } from '../../src/content/videos';
import { loadPage, normalize, resolveDist } from './helpers';

let doc: HTMLElement;
beforeAll(() => { doc = loadPage(bonus.path); });

test('one card: BONUS LEVEL, its title as the one outlined h1, since when, and its status', () => {
  expect(doc.querySelectorAll('article.project').map(c => c.id)).toEqual(['lamplight-pixels']);
  expect(normalize(doc.querySelector('.level-badge')!.text)).toBe('BONUS LEVEL');
  expect(doc.querySelectorAll('h1').map(h => [normalize(h.text), h.classList.contains('halo')])).toEqual([['Lamplight Pixels', true]]);
  expect(normalize(doc.querySelector('article.project .when')!.text)).toBe('Since Nov 2026');
  expect(normalize(doc.querySelector('article.project .status')!.text)).toBe('Live on YouTube and Facebook');
});

test('the channel buttons: YouTube, then Facebook, plain links in the same tab', () => {
  expect(doc.querySelectorAll('.channels a').map(a => [normalize(a.text), a.getAttribute('href'), a.getAttribute('target') ?? null]))
    .toEqual([['YOUTUBE CHANNEL', 'https://www.youtube.com/@lamplightpixels', null],
      ['FACEBOOK PAGE', 'https://www.facebook.com/lamplightpixels', null]]);
});

test('the write-up and the process strip, as written', () => {
  expect(doc.querySelectorAll('article.project .write-up p').map(p => normalize(p.text))).toEqual(bonus.writeUp);
  expect(normalize(doc.querySelector('section.process h2')!.text)).toBe('HOW A SHORT GETS MADE');
  expect(doc.querySelectorAll('section.process ol > li').map(li => [normalize(li.querySelector('.step')!.text), normalize(li.querySelector('.who')!.text)]))
    .toEqual(bonus.process.steps.map(s => [s.label, s.who]));
});

test('the clips: four cards in order, each with its tag, title and views, and the stat on The Pool only', () => {
  const cards = doc.querySelectorAll('ul.clips > li > figure.clip');
  expect(cards.map(c => c.id)).toEqual(bonus.shorts.map(s => s.slug));
  expect(cards.map(c => [normalize(c.querySelector('.format')!.text), normalize(c.querySelector('figcaption h3')!.text),
    normalize(c.querySelector('.views')!.text), c.querySelector('.stat') ? normalize(c.querySelector('.stat')!.text) : null]))
    .toEqual(bonus.shorts.map(s => [s.tag, s.title, `${s.views} views`, s.stat ?? null]));
});

test('each clip waits for a tap and loads nothing but its poster before it', () => {
  for (const s of bonus.shorts) {
    const v = doc.querySelector(`figure#${s.slug} video`)!, src = v.querySelector('source')!;
    expect(['controls', 'playsinline', 'autoplay', 'loop', 'muted'].map(a => v.hasAttribute(a)), s.slug).toEqual([true, true, false, false, false]);
    expect([v.getAttribute('preload'), v.getAttribute('poster'), src.getAttribute('src'), src.getAttribute('type')], s.slug)
      .toEqual(['none', `/shorts/${s.slug}.webp`, `/shorts/${s.slug}.mp4`, 'video/mp4']);
    expect([v.getAttribute('width'), v.getAttribute('height'), v.getAttribute('aria-label')], s.slug).toEqual(['540', '960', clipName(s)]);
    expect(resolveDist(`/shorts/${s.slug}.mp4`), s.slug).not.toBeNull();
  }
});

test("each clip's play button: hidden until the script shows it, with the click cue, its length and its Short's name", () => {
  for (const s of bonus.shorts) {
    const b = doc.querySelector(`figure#${s.slug} button.clip-play`)!;
    expect([b.getAttribute('type'), b.hasAttribute('hidden'), b.getAttribute('data-cue'), normalize(b.text)], s.slug)
      .toEqual(['button', true, 'click', `WATCH · ${lengthLabel(s.seconds)} ${s.youtubeTitle}`]);
  }
});

test('the stats line, then BACK TO MENU and NEXT LEVEL, and never the reel', () => {
  expect(normalize(doc.querySelector('article.project .stats')!.text)).toBe(bonus.stats);
  expect(doc.querySelectorAll('.level-end a').map(a => [normalize(a.text), a.getAttribute('href')]))
    .toEqual([['BACK TO MENU', '/#games'], ['NEXT LEVEL', '/ai-videos/']]);
  expect(doc.toString()).not.toContain('/reel/');
});

test("the Lamplight Pixels page's NEXT LEVEL leads to bonus level 2", () => {
  const next = doc.querySelectorAll('.level-end a').find(a => normalize(a.text) === 'NEXT LEVEL')!;
  expect([next.getAttribute('href'), next.getAttribute('data-cue'), next.classList.contains('enter')]).toEqual([videos.path, 'whoosh', true]);
  expect(resolveDist(videos.path)).toBe('dist/ai-videos/index.html');
});
