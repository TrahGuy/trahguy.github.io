import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import SocialRow from '../../src/components/SocialRow.astro';
import SocialPage from '../../src/pages/social-media/[...index].astro';
import type { Platform } from '../../src/content/social';
import { parse } from 'node-html-parser';

// A made-up channel: every URL points at example.com, never at a real account.
const yt: Platform = {
  name: 'YouTube',
  channelName: 'Fixture Channel',
  channelUrl: 'https://example.com/fixture-channel',
  about: 'Short gameplay videos from my own games.',
  growth: {
    metric: 'Followers', from: '120', to: '1,450', start: '2026-06-01', end: '2026-12-01',
    shot: { src: '/social/youtube-growth.webp', width: 900, height: 560, alt: 'Followers chart, June to December 2026' },
  },
  posts: [{
    url: 'https://example.com/fixture-post',
    thumb: { src: '/social/youtube-post-1.webp', width: 360, height: 640, alt: 'A short: the guardian chase' },
    metric: 'Engaged views', value: '3,200', start: '2026-11-01', end: '2026-11-30',
  }],
};

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create({ astroConfig: { site: 'https://trahguy.github.io', trailingSlash: 'always' } });
});

test('a platform row: growth with its screenshot, linked best posts, and nothing embedded', async () => {
  const html = await container.renderToString(SocialRow, { props: { platform: yt } });
  expect(html).toMatch(/<section class="platform" id="youtube">/);
  expect(html).toMatch(/<h2>YouTube: <a href="https:\/\/example\.com\/fixture-channel">Fixture Channel<\/a><\/h2>/);
  expect(html).toContain('Short gameplay videos from my own games.');
  expect(html).toContain('Followers from 120 to 1,450, 1 Jun 2026 to 1 Dec 2026');
  expect(html).toContain(`href="${yt.channelUrl}"`);
  expect(html).toContain(`href="${yt.posts[0].url}"`);
  expect(html).toContain('Engaged views: 3,200, 1 Nov 2026 to 30 Nov 2026');
  expect(html).not.toMatch(/<script|<iframe/);
  // Every picture is lazy, sized (no layout shift) and described.
  const imgs = html.match(/<img\b[^>]*>/g) ?? [];
  expect(imgs).toHaveLength(2);
  for (const img of imgs) {
    for (const attr of ['loading="lazy"', 'decoding="async"', 'width="', 'height="', 'alt="']) expect(img).toContain(attr);
  }
  expect(html.indexOf('class="growth"')).toBeLessThan(html.indexOf(yt.growth!.shot.src));
});

test('the page: a heading, one row per platform it is given, and the task list only when there is one', async () => {
  const request = new Request('https://trahguy.github.io/social-media/');
  const html = await container.renderToString(SocialPage, { request, props: { platforms: [yt], tasks: ['Planning', 'Editing in CapCut'] } });
  expect(html).toMatch(/<h1 class="halo">Social media<\/h1>/);   // in the game look: outlined lettering on the sky,
  const page = parse(html);
  expect(page.querySelectorAll('.page-head a.tag').map(a => [a.text, a.getAttribute('href')]))   // a tag per platform,
    .toEqual([['YouTube', '#youtube']]);
  expect(page.querySelectorAll('section.platform').map(s => s.parentNode.classList.contains('panel')))   // rows on panels
    .toEqual([true]);
  expect(page.querySelector('#what-i-do')!.classList.contains('panel')).toBe(true);
  expect(html).toContain('What I do');
  expect(html).toContain('<li>Editing in CapCut</li>');

  const noTasks = await container.renderToString(SocialPage, { request, props: { platforms: [yt], tasks: [] } });
  expect(noTasks).not.toContain('What I do');
});

test("the page's head uses the plan's title and description for its link preview", async () => {
  const request = new Request('https://trahguy.github.io/social-media/');
  const head = parse(await container.renderToString(SocialPage, { request, props: { platforms: [yt], tasks: [] } }));
  expect(head.querySelector('meta[property="og:title"]')!.getAttribute('content')).toBe('Social media: growth on my own channels');
  expect(head.querySelector('meta[name="description"]')!.getAttribute('content'))
    .toBe('Dated growth on my own channels, with screenshots and my best posts.');
});
