// Footprints along a line: evenly spaced, left and right in turn, toes the way the line goes.
import { laptop, phone } from '../../src/content/walk';
import { prints } from '../../src/content/growth';
import { steps, type Point } from '../../src/lib/steps';

const down: Point[] = [[50, 0], [50, 30], [50, 100]];
const winding: Point[] = [[70, 0], [40, 30], [45, 60], [70, 85], [50, 120]];
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

test('as many prints as asked for, left and right in turn', () => {
  expect(steps(winding, 37, 2).map(s => s.left)).toEqual(Array.from({ length: 37 }, (_, i) => i % 2 === 0));
});

test('straight down the page the toes point down, and the left foot falls on the right of the line', () => {
  const [a, b] = steps(down, 10, 2);
  expect(a).toEqual({ x: 52, y: 5, turn: 180, left: true });
  expect(b).toEqual({ x: 48, y: 15, turn: 180, left: false });
});

test('across the page to the right, the toes point right', () => {
  expect(steps([[0, 50], [50, 50], [100, 50]], 4, 0)[1]).toMatchObject({ x: 37.5, y: 50, turn: 90 });
});

test('on a winding line the prints keep the same distance, and each one points at the next', () => {
  const s = steps(winding, 40, 0);
  const gaps = s.slice(1).map((b, i) => gap(s[i], b));
  expect(Math.max(...gaps) / Math.min(...gaps)).toBeLessThan(1.06);
  for (const [i, b] of s.slice(1).entries()) {
    const to = Math.atan2(b.x - s[i].x, -(b.y - s[i].y)) * 180 / Math.PI;
    expect(Math.abs((to - s[i].turn + 540) % 360 - 180), `print ${i}`).toBeLessThan(20);
  }
});

test.each([['laptop', laptop], ['phone', phone]])('on a %s every print is on the page, and each step leads further down it', (_, walk) => {
  const s = steps(walk.line, prints, walk.apart);
  expect(s).toHaveLength(prints);
  for (const p of s) {
    expect(p.x).toBeGreaterThan(4);
    expect(p.x).toBeLessThan(96);
    expect(p.y).toBeGreaterThan(0);
    expect(p.y).toBeLessThan(walk.height);
  }
  const middle = steps(walk.line, prints, 0).map(p => p.y);
  expect(middle).toEqual(middle.toSorted((a, b) => a - b));
});
