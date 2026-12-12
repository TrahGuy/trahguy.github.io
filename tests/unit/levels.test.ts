import { levels, nextLevel, nextPath } from '../../src/content/levels';
import { projects } from '../../src/content/projects';

test('three levels in the menu order, at the design addresses', () => {
  expect(levels.map(l => [l.n, l.project.slug, l.path])).toEqual([
    [1, 'steal-a-sprout', '/game-development/steal-a-sprout/'],
    [2, 'happy-duck-arcade', '/game-development/happy-duck-arcade/'],
    [3, 'office-mayhem', '/game-development/office-mayhem-update/'],
  ]);
  expect(levels.map(l => l.project)).toEqual(projects);
});

test("tile words are the design's, and each line ends with its project's dates", () => {
  expect(levels.map(l => [l.tileTitle, l.tileLine])).toEqual([
    ['Steal a Sprout', 'Built end to end · Oct 2026'],
    ['Happy Duck Arcade', '49 minigames · Nov to Dec 2026'],
    ['Office Mayhem update', "My part of a live game's update · Oct to Nov 2026"],
  ]);
  for (const l of levels) expect(l.tileLine.endsWith(` · ${l.project.when}`), l.page).toBe(true);
});

test("each description is the write-up's own opening words, 160 characters or less", () => {
  for (const l of levels) {
    expect(l.project.writeUp[0].startsWith(l.description), l.page).toBe(true);
    expect(l.description.length, l.page).toBeLessThanOrEqual(160);
  }
});

test('next level: 1 to 2 to 3, and none after 3', () => {
  expect(levels.map(l => nextLevel(l)?.n ?? null)).toEqual([2, 3, null]);
});

test('after Level 3 the next stop is the bonus level', () => {
  expect(levels.map(nextPath)).toEqual(['/game-development/happy-duck-arcade/', '/game-development/office-mayhem-update/', '/lamplight-pixels/']);
});
