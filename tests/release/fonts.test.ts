import { createHash } from 'node:crypto';
import { globSync, readFileSync } from 'node:fs';
import { allCss, cssUrls, FONT_SHA256 } from './helpers';

const sha256 = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

test('the two source fonts are the Roblox copies, unmodified', () => {
  expect(Object.keys(FONT_SHA256)).toEqual(['LuckiestGuy-Regular.ttf', 'FredokaOne-Regular.ttf']);
  for (const [name, hash] of Object.entries(FONT_SHA256)) expect(sha256(`src/assets/fonts/${name}`), name).toBe(hash);
});

test('the site serves both fonts, each byte-identical to its source', () => {
  expect(new Set(globSync('dist/**/*.{ttf,otf,woff,woff2}').map(sha256))).toEqual(new Set(Object.values(FONT_SHA256)));
});

test('the fonts come from this site, swap in, and back the two font variables', () => {
  const css = allCss();
  expect(cssUrls(css).filter(u => /^(https?:)?\/\//i.test(u))).toEqual([]);
  expect(css.match(/font-display:\s*swap/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  expect(css).toMatch(/--font-display:[^;}]*Luckiest Guy/);
  expect(css).toMatch(/--font-label:[^;}]*Fredoka One/);
});

test('each font ships with its licence, its copyright notice as the font itself gives it', () => {
  const apache = readFileSync('public/fonts/LICENSE-LuckiestGuy.txt', 'utf8');
  expect(apache).toContain('Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence.');
  expect(apache).toContain('Version 2.0, January 2004');
  const ofl = readFileSync('public/fonts/OFL-FredokaOne.txt', 'utf8');
  expect(ofl).toContain('Copyright (c) 2011 Milena B Brandao (milenabbrandao@gmail.com), with Reserved Font Name "Fredoka"');
  expect(ofl).toContain('SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007');
});
