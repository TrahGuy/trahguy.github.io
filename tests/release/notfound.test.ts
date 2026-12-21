import { existsSync } from 'node:fs';
import { parse } from 'node-html-parser';
import { normalize, read } from './helpers';

test('a missing address lands on "Level not found", with one way back: BACK TO MENU, to the home\'s Games section', () => {
  // GitHub Pages serves dist/404.html for any address the site doesn't have.
  expect(existsSync('dist/404.html')).toBe(true);
  const main = parse(read('dist/404.html')).querySelector('main')!;
  const h1 = main.querySelector('h1')!;
  expect([normalize(h1.text), h1.classList.contains('halo')]).toEqual(['Level not found', true]);
  expect(main.querySelectorAll('a').map(a => [a.getAttribute('href'), normalize(a.text)]))
    .toEqual([['/#games', 'BACK TO MENU']]);
  expect(normalize(main.text)).not.toMatch(/coming soon/i);
  for (const tag of ['img', 'picture', 'video']) expect(main.querySelectorAll(tag)).toHaveLength(0);
});

test('the 404 page claims no address of its own, and asks not to be indexed', () => {
  // GitHub serves it at every missing address, and at /404.html with a 200 status.
  const head = parse(read('dist/404.html')).querySelector('head')!;
  expect(head.querySelector('link[rel="canonical"]')).toBeNull();
  expect(head.querySelector('meta[property="og:url"]')).toBeNull();
  expect(head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
});
