import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { notOnDiskAsNamed } from './helpers';

test('the case checker flags a path that the disk spells differently, or that is missing', () => {
  expect(notOnDiskAsNamed(['package.json', 'PACKAGE.json', 'src/content/projects.ts', 'src/Content/projects.ts',
    'SRC/content/projects.ts', 'no/such/file.ts'])).toEqual(['PACKAGE.json', 'src/Content/projects.ts', 'SRC/content/projects.ts', 'no/such/file.ts']);
});

test('every file git tracks is on disk under the same name, case included', () => {   // Review Focus 1
  // GitHub's Linux build checks out git's names; Windows lets a case-only rename slip past git and the local build.
  const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  expect(tracked.length).toBeGreaterThan(50);
  expect(notOnDiskAsNamed(tracked)).toEqual([]);
});

test('.superpowers/ stays out of every commit, whatever is inside it', () => {
  // git check-ignore exits 0 only when the path is ignored.
  expect(() => execFileSync('git', ['check-ignore', '-q', '--no-index', '.superpowers/notes.md'])).not.toThrow();
});

test("the GitHub build turns off Astro's telemetry, as local runs do", () => {
  const wf = readFileSync('.github/workflows/deploy.yml', 'utf8');
  const step = wf.slice(wf.indexOf('uses: withastro/action@'), wf.indexOf('\n  deploy:'));
  expect(step).toMatch(/^ {8}env:\r?\n {10}ASTRO_TELEMETRY_DISABLED: 1(\s|$)/m);   // the step's own env, not a comment
});
