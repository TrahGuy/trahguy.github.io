import { parse } from 'node-html-parser';
import { bonus } from '../../src/content/bonus';
import { source } from '../../src/content/growth';
import { inputs } from '../../src/content/inputs';
import { levels } from '../../src/content/levels';
import { videos } from '../../src/content/videos';
import { distHtmlFiles, internalUrls, read, resolveDist, robloxUrls, SITE } from './helpers';

test('the checks below see the built pages', () => {
  expect(distHtmlFiles()).toEqual(
    expect.arrayContaining(['dist/index.html', ...levels.map(l => `dist${l.path}index.html`), `dist${bonus.path}index.html`,
      `dist${videos.path}index.html`]));
});

test('internal URLs resolve with exact case', () => {   // Review Focus 1
  for (const f of distHtmlFiles()) for (const u of internalUrls(parse(read(f))))
    expect(resolveDist(u), `${u} in ${f}`).not.toBeNull();
});

test('resolveDist is case-exact', () => {
  expect(resolveDist('/og/home.jpg')).not.toBeNull(); expect(resolveDist('/OG/home.jpg')).toBeNull();
  expect(resolveDist('/og/Home.jpg')).toBeNull();
  expect(resolveDist('https://trahguy.github.io/game-development/steal-a-sprout/#steal-a-sprout'))
    .toBe('dist/game-development/steal-a-sprout/index.html');
  expect(resolveDist('/game-development/steal-a-sprout')).toBeNull();   // a folder is not a page, even with one inside
});

test('internalUrls keeps only this site', () => {
  const doc = parse(`<a href="/a/"></a><a href="//cdn.example.com/x.js"></a><a href="mailto:me@example.com"></a>
    <a href="https://trahguy.github.io.example.com/x"></a><img src="https://trahguy.github.io/og/home.jpg"
    srcset="/_astro/a.webp 240w, /_astro/b.webp 480w"><meta property="og:url" content="https://trahguy.github.io/">`);
  expect(internalUrls(doc).sort()).toEqual(
    ['/_astro/a.webp', '/_astro/b.webp', '/a/', 'https://trahguy.github.io/', 'https://trahguy.github.io/og/home.jpg']);
});

test('robloxUrls finds every link to Roblox, and nothing else', () => {
  const doc = parse(`<a href="https://www.roblox.com/games/1/x">a</a><a href="//roblox.com/x">b</a>
    <a href="https://ro.blox.com/Ebh5">c</a><img src="/og/home.jpg" srcset="/a.webp 240w, https://web.roblox.com/b.png 480w">
    <meta http-equiv="refresh" content="0; url=https://www.roblox.com/home"><a href="HTTPS://WWW.ROBLOX.COM/">d</a>
    <a href="https://notroblox.com/">e</a><a href="https://roblox.com.example.com/">f</a><a href="/roblox/">g</a>
    <a href="mailto:me@example.com">h</a><p>Live on Roblox, roblox.com</p>`);
  expect(robloxUrls(doc).sort()).toEqual(['//roblox.com/x', 'HTTPS://WWW.ROBLOX.COM/', 'https://ro.blox.com/Ebh5',
    'https://web.roblox.com/b.png', 'https://www.roblox.com/games/1/x', 'https://www.roblox.com/home']);
});

test('no built page links to Roblox (12-12: "dont add links")', () => {
  expect(distHtmlFiles().length).toBeGreaterThan(0);
  for (const f of distHtmlFiles()) expect([f, robloxUrls(parse(read(f)))]).toEqual([f, []]);
});

test('fragment links land on an element', () => {
  for (const f of distHtmlFiles()) {
    const doc = parse(read(f));
    for (const a of doc.querySelectorAll('a[href*="#"]')) {
      const href = a.getAttribute('href') ?? '';
      const [path, id] = href.split('#');
      if (!id || (path !== '' && !path.startsWith('/'))) continue;
      const target = path === '' ? doc : parse(read(resolveDist(path) ?? f));
      expect(target.querySelector(`[id="${id}"]`), `${href} in ${f}`).not.toBeNull();
    }
  }
});

// His two shows' pages: Sa Purok Namin's from the approved plan (29 Dec 2026), Kaya Pala's from his approved copy (23 Dec 2026).
const PUROK = 'https://www.facebook.com/sapuroknamin';
const KAYA_PALA = 'https://www.facebook.com/titobaloykayapala/';

test("the site links out to exactly five places: his email, his profile, the YouTube channel and his two shows' pages", () => {
  const out = new Set<string>();
  for (const f of distHtmlFiles()) for (const a of parse(read(f)).querySelectorAll('a[href]')) {
    const href = a.getAttribute('href')!;
    if (/^(https?:|mailto:)/i.test(href) && !href.startsWith(SITE)) out.add(href);
  }
  expect([...out].sort()).toEqual([`mailto:${inputs.email}`, String(inputs.oljProfileUrl),
    'https://www.youtube.com/@lamplightpixels', PUROK, KAYA_PALA].sort());
});

test("Facebook appears only on the home: the show named on the first screen, where the growth numbers come from, and the links to his two shows' pages, by their addresses", () => {
  // The older link went to a page that was renamed and is a different show now (removed 24 Dec 2026).
  for (const f of distHtmlFiles()) expect([f, read(f).match(/[^"\s>]*facebook[^"\s<]*/gi) ?? []]).toEqual([f, f === 'dist/index.html' ? [PUROK, 'Facebook', PUROK, KAYA_PALA] : []]);
  expect(read('dist/index.html')).toContain(source);   // "Facebook Insights" and its dates
});
