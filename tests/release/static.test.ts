import { globSync, statSync } from 'node:fs';
import { parse } from 'node-html-parser';
import { copy } from '../../src/content/copy';
import { allCss, distHtmlFiles, jsImports, loadPage, read, resolveDist, SITE } from './helpers';

/** Every literal time (ms or s) written inside a transition or transition-duration declaration. */
function literalTransitionTimes(css: string): string[] {
  const times: string[] = [];
  for (const decl of css.matchAll(/(?<![\w-])transition(?:-duration)?\s*:\s*([^;}]*)/g))
    for (const t of decl[1].matchAll(/(?<![\w.-])\d*\.?\d+m?s\b/g)) times.push(t[0]);
  return times;
}

const src = read('src/styles/global.css');
const files = (pattern: string) => globSync(pattern).map(f => f.replaceAll('\\', '/')).sort();

test('literalTransitionTimes finds literal times and skips var(--dur)', () => {
  expect(literalTransitionTimes('a{transition:color .2s ease,opacity 150ms}b{transition-duration:1s}'))
    .toEqual(['.2s', '150ms', '1s']);
  expect(literalTransitionTimes('a{transition:color var(--dur) ease;--transition-x:3s;transition-delay:2s}')).toEqual([]);
});

test("ships only the router, the one script, and the home's one line that lays the page out before them", () => {   // design: ClientRouter plus one small sound script
  const astro = files('src/**/*.astro');
  expect(astro.filter(f => read(f).includes('<script'))).toEqual(['src/layouts/Base.astro']);
  expect(read('src/layouts/Base.astro').match(/<script\b/g)).toHaveLength(2);
  expect(read('src/layouts/Base.astro')).toMatch(/import\s+['"]\.\.\/scripts\/sound(\.ts)?['"]/);
  expect(astro.filter(f => /\bClientRouter\b/.test(read(f)))).toEqual(['src/layouts/Base.astro']);
  // Not in a module, which would run after the router: the router reads the scroll position first thing, and so would do
  // the home's whole first layout inside a script, 120 ms that a phone then spends blocked.
  const plain = distHtmlFiles().flatMap(f => parse(read(f)).querySelectorAll('script:not([type])').map(s => [f, s.text, s.nextElementSibling === null]));
  expect(plain).toEqual([['dist/index.html', 'document.body.offsetHeight', true]]);
  for (const f of distHtmlFiles()) for (const s of parse(read(f)).querySelectorAll('script[type]')) {
    expect([f, s.getAttribute('type')]).toEqual([f, 'module']);
    const src = s.getAttribute('src');
    if (src) expect(src, f).toMatch(/^\/_astro\/[^/]+\.js$/);
  }
});

// Guard: no page carried any script before the router and the one script came in.
test('a page loads 30,000 B of script or less', () => {
  expect(distHtmlFiles().length).toBeGreaterThan(0);
  for (const f of distHtmlFiles()) {
    const urlPath = '/' + f.replace(/^dist\//, '').replace(/index\.html$/, '');
    const counted: string[] = [];
    let bytes = 0;
    /** A built script, by its site path, and every file it imports statically: each file once. */
    const add = (path: string) => {
      if (counted.includes(path)) return;
      const file = resolveDist(path);
      if (!file) throw new Error(`${f}: ${path} is not in dist/`);
      counted.push(path);
      bytes += statSync(file).size;
      for (const dep of jsImports(read(file))) add(new URL(dep, SITE + path).pathname);
    };
    for (const s of parse(read(f)).querySelectorAll('script')) {
      const src = s.getAttribute('src');
      if (src) add(new URL(src, SITE + urlPath).pathname);
      else bytes += Buffer.byteLength(s.rawText);   // an inline script's own text
    }
    expect(bytes, `${f}: ${counted.join(', ') || 'inline only'}`).toBeLessThanOrEqual(30_000);
  }
});

// Guard: before any script, every way forward was a plain link and every script-only button was hidden. On the home
// (22 Dec 2026) each clip link opens its clip's file, which the script turns into the player.
test('without script, every way forward is a plain link, and script-only buttons stay hidden', () => {   // Review Focus 4
  const clipLinks = loadPage('/').querySelectorAll('a[data-clip]');
  expect(clipLinks.length).toBeGreaterThanOrEqual(8);
  for (const a of clipLinks) expect(resolveDist(a.getAttribute('href') ?? ''), a.getAttribute('data-clip') ?? '').not.toBeNull();
  for (const f of distHtmlFiles()) {
    const doc = parse(read(f));
    for (const b of doc.querySelectorAll('button[data-mute], button[data-hold], button.trailer-play, button.clip-play')) expect([f, b.hasAttribute('hidden')]).toEqual([f, true]);
    for (const a of doc.querySelectorAll('a[data-cue]')) expect(a.getAttribute('href'), f).toBeTruthy();
  }
});

test('BACK TO MENU plays the back blip on every page that shows it', () => {   // the 404's as well as the levels'
  const backs = distHtmlFiles().flatMap(f => parse(read(f)).querySelectorAll('a')
    .filter(a => a.text.trim() === copy.level.back)
    .map(a => [f, a.getAttribute('data-cue') ?? null]));
  expect(backs.length, 'BACK TO MENU links: the three levels, both bonus levels and the 404').toBe(6);
  expect(backs.filter(([, cue]) => cue !== 'back')).toEqual([]);
});

test("motion: keyframes only for the pop-in, the opening, the red thread, the street and Astro's page transitions, and nothing loops", () => {
  const css = allCss();
  const names = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(m => m[1]);
  expect(names).toContain('pop');
  expect(names.filter(n => !['pop', 'swing', 'rise', 'near', 'part', 'sew', 'along'].includes(n) && !/^astro[A-Z]/.test(n))).toEqual([]);
  expect(css).not.toMatch(/\binfinite\b/);
  expect(literalTransitionTimes(css)).toEqual([]);
  expect(src).toMatch(/--dur:\s*120ms/); expect(src).toMatch(/prefers-reduced-motion:\s*reduce\)\s*{[^}]*--dur:\s*0s/);
});

test('the pop-in runs only with motion on, and only where scroll-driven animation is supported', () => {   // Review Focus 4
  expect(src).toMatch(/@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*{\s*@supports\s*\(animation-timeline:\s*view\(\)\)\s*{\s*\.pop\s*{[^}]*animation:\s*pop\b[^}]*animation-timeline:\s*view\(\)/);
  expect(src.match(/\banimation(-name)?\s*:/g)).toHaveLength(1);   // the pop rule is the stylesheet's only animation
});

test("the built CSS keeps the pop-in's timeline in its own declaration", () => {   // Chrome drops an animation shorthand that holds one
  const css = allCss();
  expect(css).toMatch(/[{;]\s*animation-timeline:\s*view\(\)/);   // a declaration, not the @supports test
  expect((css.match(/(?<![\w-])animation:[^;}]*/g) ?? []).filter(d => /\b(view|scroll)\(/.test(d))).toEqual([]);
});

test('keyboard focus is visible', () => expect(src).toMatch(/:focus-visible\s*{[^}]*outline/));

test('contact links can wrap', () => expect(src).toMatch(/\.contact a\s*{[^}]*overflow-wrap:\s*anywhere/));   // Review Focus 5

test('every image has alt text', () => {
  for (const f of distHtmlFiles()) for (const img of parse(read(f)).querySelectorAll('img'))
    expect(img.getAttribute('alt')?.trim(), `an <img> in ${f}`).toBeTruthy();
});

test('every video on every page has a width and a height, so nothing shifts while it loads', () => {   // Global Constraints
  let videos = 0;
  for (const f of distHtmlFiles()) for (const v of parse(read(f)).querySelectorAll('video')) {
    videos += 1;
    expect([f, v.getAttribute('width'), v.getAttribute('height')]).toEqual([f, expect.stringMatching(/^\d+$/), expect.stringMatching(/^\d+$/)]);
  }
  expect(videos).toBeGreaterThan(0);   // the reel, at least: the check must see what it guards
});

// Maykel keeps every tool but Claude Code off the site (12-21): no built page, script or stylesheet names one, in any
// letter case, whether in its words, ids, classes, alt texts or comments. The resume PDF is outside this rule for now.
test('no built page, script or stylesheet names OpenMontage, ElevenLabs, Blender, EEVEE, ffmpeg or CapCut', () => {
  const built = ['dist/**/*.html', 'dist/**/*.js', 'dist/**/*.css'].flatMap(p => files(p));
  expect(built.filter(f => f.endsWith('.html')).length, 'built pages').toBeGreaterThanOrEqual(7);
  expect(built.flatMap(f => (read(f).match(/openmontage|elevenlabs|blender|eevee|ffmpeg|capcut/gi) ?? []).map(m => `${f}: ${m}`)))
    .toEqual([]);
});
