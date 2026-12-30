import type { HTMLElement } from 'node-html-parser';
import { bonus } from '../../src/content/bonus';
import { headline } from '../../src/content/growth';
import { videos } from '../../src/content/videos';
import sharp from 'sharp';
import { loadPage, resolveDist, SITE } from './helpers';

const pages = [
  {
    path: '/',
    title: 'Michael Romero · AI Animation Producer',
    ogTitle: 'AI Animation Producer',
    description: 'AI animation producer in the Philippines. I direct animated series with the same characters in every episode, from the first idea to the final cut.',
    // The number is in the picture's name: when the growth moves on, this fails until scripts/og.mjs has drawn it again.
    ogImage: `/og/mercys-door-${headline.toLowerCase()}.jpg`,
    ogImageAlt: `${headline} views on one episode, in cloth letters on a washing line, beside Mercy, who stands in the lit doorway of her small house at dawn`,
  },
  // The level pages: each preview shows its project's first still, and says what it shows in that still's words.
  {
    path: '/game-development/steal-a-sprout/',
    title: 'Steal a Sprout · Michael Romero (Maykel)',
    ogTitle: 'Level 1: Steal a Sprout',
    description: 'Steal a Sprout is a steal-and-hatch Roblox game I built end to end.',
    ogImage: '/og/steal-a-sprout.jpg',
    ogImageAlt: 'My avatar mid-escape in front of the brick guardian that chases it across the sand',
  },
  {
    path: '/game-development/happy-duck-arcade/',
    title: 'Happy Duck Arcade · Michael Romero (Maykel)',
    ogTitle: 'Level 2: Happy Duck Arcade',
    description: 'Happy Duck Arcade is a Roblox arcade hub I built from November to December 2026.',
    ogImage: '/og/happy-duck-arcade.jpg',
    ogImageAlt: 'Mini Golf: hole 1 of 3, The Hill, with the ball on a neon green and the Putt button',
  },
  {
    path: '/game-development/office-mayhem-update/',
    title: 'Office Mayhem update · Michael Romero (Maykel)',
    ogTitle: 'Level 3: Office Mayhem update',
    description: '+1 Yeet the Computer is a live Roblox game with real players. Office Mayhem was an update for it, live since 28 Oct 2026.',
    ogImage: '/og/office-mayhem-update.jpg',
    ogImageAlt: 'The rebuilt shop on PC: Packs, Passes and Boosts tabs above income and power packs',
  },
  // The bonus level: its preview shows the four Shorts' frames, in the words signed off with them.
  {
    path: '/lamplight-pixels/',
    title: 'Lamplight Pixels · Michael Romero (Maykel)',
    ogTitle: 'Bonus level: Lamplight Pixels',
    description: 'Lamplight Pixels is my pixel-art Shorts channel on YouTube: cozy rooms built one line at a time, and tiny eerie stories told by lamplight.',
    ogImage: '/og/lamplight-pixels.jpg',
    ogImageAlt: bonus.ogImageAlt,
  },
  // Bonus level 2: its preview shows four of its videos' frames, in the words signed off with them.
  {
    path: '/ai-videos/',
    title: 'Claude Code Videos · Michael Romero (Maykel)',
    ogTitle: 'Bonus level 2: Claude Code Videos',
    description: 'Videos I make by directing Claude Code: an animated comedy series, story Shorts from my YouTube channel, and 3D stage tests.',
    ogImage: '/og/ai-videos.jpg',
    ogImageAlt: videos.ogImageAlt,
  },
];

describe.each(pages)('the head of $path', p => {
  let doc: HTMLElement;
  const meta = (prop: string) => doc.querySelector(`meta[property="${prop}"]`)?.getAttribute('content');
  beforeAll(() => { doc = loadPage(p.path); });

  test('title, description and link-preview text', () => {
    expect(doc.querySelector('title')?.text).toBe(p.title);
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(p.description);
    expect(meta('og:description')).toBe(p.description);
    expect(meta('og:description')!.length).toBeLessThanOrEqual(160);
    expect(meta('og:title')).toBe(p.ogTitle);
    expect(meta('og:title')).not.toMatch(/Michael|Romero|Maykel/);
    expect(meta('og:site_name')).toBe('Michael Romero (Maykel)');
    expect(meta('og:type')).toBe('website');
  });

  test('canonical address and preview image', () => {
    expect(meta('og:url')).toBe(`${SITE}${p.path}`);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`${SITE}${p.path}`);
    expect(meta('og:image')).toBe(`${SITE}${p.ogImage}`);
    expect([meta('og:image:width'), meta('og:image:height')]).toEqual(['1200', '630']);
    expect(meta('og:image:alt')).toBe(p.ogImageAlt);
  });

  test('the X card: a large picture, with the same words and picture as the link preview', () => {
    const card = (name: string) => doc.querySelectorAll(`meta[name="twitter:${name}"]`).map(m => m.getAttribute('content'));
    expect(['card', 'title', 'description', 'image', 'image:alt'].map(card)).toEqual(
      [['summary_large_image'], [p.ogTitle], [p.description], [`${SITE}${p.ogImage}`], [p.ogImageAlt]]);
  });

  test('the preview picture is in the build, at the size its tags give', async () => {
    const m = await sharp(resolveDist(p.ogImage)!).metadata();
    expect([m.format, m.width, m.height]).toEqual(['jpeg', 1200, 630]);
  });

  test('language', () => {
    expect(doc.querySelector('html')?.getAttribute('lang')).toBe('en');
  });
});
