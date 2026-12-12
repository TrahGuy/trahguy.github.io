import { readFileSync } from 'node:fs';
import { contrastRatio } from '../../src/lib/contrast';

/** Each `--name: #hex` in the first :root block of a stylesheet. */
function cssVars(file: string): Record<string, string> {
  const root = /:root\s*{([^}]*)}/.exec(readFileSync(file, 'utf8'));
  if (!root) throw new Error(`no :root block in ${file}`);
  return Object.fromEntries([...root[1].matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)].map(m => [m[1], m[2]]));
}

test('contrastRatio uses WCAG 2.x relative luminance', () => {
  expect(contrastRatio('#F4EAD5', '#0F1416')).toBeCloseTo(15.53, 1);
  expect(contrastRatio('#2BB3A6', '#0F1416')).toBeCloseTo(7.16, 1);
  expect(contrastRatio('#F4EAD5', '#2BB3A6')).toBeCloseTo(2.17, 1);
  expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  expect(contrastRatio('#0F1416', '#F4EAD5')).toBeCloseTo(15.53, 1);   // the order of the two colours doesn't matter
});

test('palette pairs pass AA', () => {   // a pair for every text colour, on the fill it really sits on
  const v = cssVars('src/styles/global.css');
  const pairs: [string, string, number][] = [
    ['--text', '--surface', 4.5], ['--muted', '--surface', 4.5], ['--link', '--surface', 4.5],
    ['--on-ink', '--ink', 4.5], ['--hud', '--ink', 4.5], ['--logo', '--ink', 4.5],
    ['--on-accent', '--accent', 4.5], ['--on-accent', '--accent-hover', 4.5],
    ['--text', '--enter', 4.5], ['--text', '--enter-top', 4.5],
    ['--text', '--system', 4.5], ['--text', '--system-top', 4.5], ['--text', '--logo', 4.5],
  ];
  for (const [fg, bg, min] of pairs) {
    expect(v[fg], `${fg} is set`).toMatch(/^#/); expect(v[bg], `${bg} is set`).toMatch(/^#/);
    expect(contrastRatio(v[fg], v[bg]), `${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
  }
});

test('the focus ring shows on every background: an ink ring with a white ring outside it', () => {   // Review Focus 2
  const v = cssVars('src/styles/global.css');
  for (const t of ['--focus', '--focus-halo']) expect(v[t], `${t} is set`).toMatch(/^#/);
  for (const bg of ['--bg', '--sky', '--sky-mid', '--night', '--surface', '--ink', '--accent', '--enter', '--system']) {
    expect(v[bg], `${bg} is set`).toMatch(/^#/);
    expect(Math.max(contrastRatio(v['--focus'], v[bg]), contrastRatio(v['--focus-halo'], v[bg])), bg)
      .toBeGreaterThanOrEqual(3);
  }
});
