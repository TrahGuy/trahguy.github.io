import { existsSync } from 'node:fs';
import { platforms } from '../../src/content/social';
import { isSocialReady, readyPlatforms } from '../../src/lib/readiness';
import { loadPage } from './helpers';

test('the page and its links follow readiness', () => {
  const built = existsSync('dist/social-media/index.html');
  expect(built).toBe(isSocialReady(platforms));
  if (built) expect(loadPage('/social-media/').querySelectorAll('section.platform').map(s => s.id))
    .toEqual(readyPlatforms(platforms).map(p => p.name.toLowerCase()));
});
