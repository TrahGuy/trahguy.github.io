import { statSync } from 'node:fs';
import { cssUrls, distHtmlFiles, jsImports, loadPage, read, resolveDist, SITE } from './helpers';

const LIMIT = 500_000;

/**
 * What a first visit to a page downloads before any scrolling: the HTML; its stylesheets and every url() in them or in
 * its inline styles (fonts, background pictures); its font preloads; its scripts and module preloads, with every file
 * they import statically; every <img> not marked lazy, in the largest of the sizes it offers any screen; every picture
 * inside a drawing; and every video poster. Each file
 * counts once, as its site path. Throws on a file that isn't in dist/, so a broken path, or a file from another site, can't shrink the total.
 */
function pageWeight(htmlFile: string): { total: number; counted: string[] } {
  const urlPath = '/' + htmlFile.replace(/^dist\//, '').replace(/index\.html$/, '');
  const doc = loadPage(urlPath);
  let total = statSync(htmlFile).size;
  const counted: string[] = [];
  /** Count the file a URL names, resolved against the site path that names it. `added` is false for a repeat. */
  const count = (url: string, from: string) => {
    const resolved = new URL(url, SITE + from);
    const path = resolved.origin === SITE ? resolved.pathname : resolved.href;
    const file = resolveDist(path);
    if (!file) throw new Error(`${urlPath}: ${url} is not in dist/`);
    const added = !counted.includes(path);
    if (added) { counted.push(path); total += statSync(file).size; }
    return { file, path, added };
  };
  const attr = (selector: string, name: string) => doc.querySelectorAll(selector).map(e => e.getAttribute(name) ?? '');

  for (const href of attr('link[rel="stylesheet"]', 'href')) {
    const sheet = count(href, urlPath);
    for (const u of cssUrls(read(sheet.file))) count(u, sheet.path);
  }
  for (const css of [...doc.querySelectorAll('style').map(s => s.text), ...attr('[style]', 'style')])
    for (const u of cssUrls(css)) count(u, urlPath);
  for (const href of attr('link[rel="preload"][as="font"]', 'href')) count(href, urlPath);
  const scripts = [...attr('script[src]', 'src'), ...attr('link[rel="modulepreload"]', 'href')].map(u => count(u, urlPath));
  for (const script of scripts)   // for…of also visits the imports pushed while it runs
    for (const dep of jsImports(read(script.file))) {
      const imported = count(dep, script.path);
      if (imported.added) scripts.push(imported);
    }
  const bytes = (url: string) => { const file = resolveDist(new URL(url, SITE + urlPath).pathname); if (!file) throw new Error(`${urlPath}: ${url} is not in dist/`); return statSync(file).size; };
  for (const img of doc.querySelectorAll('img').filter(i => i.getAttribute('loading') !== 'lazy')) {
    const offers = [img, ...(img.closest('picture')?.querySelectorAll('source') ?? [])].flatMap(e => (e.getAttribute('srcset') ?? '').split(',').map(s => s.trim().split(/\s+/)[0]).filter(Boolean));
    count([img.getAttribute('src') ?? '', ...offers].reduce((a, b) => (bytes(b) > bytes(a) ? b : a)), urlPath);
  }
  for (const cloth of attr('svg image', 'href')) count(cloth, urlPath);
  for (const poster of attr('video[poster]', 'poster')) count(poster, urlPath);
  return { total, counted };
}

test('the budget counts scripts: the home page includes the router', () => {
  expect(pageWeight('dist/index.html').counted.some(u => u.endsWith('.js'))).toBe(true);
});

test("the budget counts what it should: a bonus level includes its clips' posters", () => {
  expect(pageWeight('dist/lamplight-pixels/index.html').counted).toContain('/shorts/the-pool.webp');
});

test("the home's first download holds the door, Mercy, a laptop's leaves and the number's four cloths, the two game fonts, and no other picture or video", () => {
  const { counted } = pageWeight('dist/index.html');
  expect(counted.filter(u => /\.(ttf|otf|woff2?)$/i.test(u))).toHaveLength(2);
  expect(counted.filter(u => /\.(webp|jpe?g|png|avif|mp4)$/.test(u)).sort())
    .toEqual(['door-2400', 'green', 'leaf-left', 'leaf-right', 'mercy-742', 'navy', 'purple', 'red'].map(f => `/dawn/${f}.webp`));
});

test(`every page's first download is ${LIMIT.toLocaleString('en-US')} bytes or less`, () => {
  const pages = distHtmlFiles();
  expect(pages.length).toBeGreaterThanOrEqual(2);
  for (const page of pages) {
    const { total, counted } = pageWeight(page);
    expect(total, `${page}: ${total} bytes (HTML plus ${counted.join(', ') || 'nothing else'})`).toBeLessThanOrEqual(LIMIT);
  }
});

test('cssUrls reads every url() target, quoted or not, and skips data: URIs', () => {
  expect(cssUrls('a{background:url(/_astro/dots.svg)}@font-face{src:url("/_astro/fonts/a.ttf") format("truetype")}'
    + "b{background:url('data:image/png;base64,AAAA')}c{background:url( '../x.webp' )}"))
    .toEqual(['/_astro/dots.svg', '/_astro/fonts/a.ttf', '../x.webp']);
});

test('jsImports reads static imports only', () => {
  expect(jsImports('import{a as b}from"./chunk.Ab1.js";import"./side.js";const m=()=>import("./lazy.js");'))
    .toEqual(['./chunk.Ab1.js', './side.js']);
});

test('the budget counts the game fonts: a level page includes both font files', () => {
  expect(pageWeight('dist/game-development/steal-a-sprout/index.html').counted.filter(u => /\.(ttf|otf|woff2?)$/i.test(u))).toHaveLength(2);
});
