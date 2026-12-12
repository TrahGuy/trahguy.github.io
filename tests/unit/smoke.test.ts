import config from '../../astro.config.mjs';

test('builds for the GitHub Pages user site', () => {
  expect(config.site).toBe('https://trahguy.github.io');
  expect(config.trailingSlash).toBe('always');
});
