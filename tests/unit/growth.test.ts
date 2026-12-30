// The growth numbers: each label the page shows is held to its exact count, and the words to the time that had passed.
import { EACH, days, headline, POSTED, prints, readings, short, since, source, things, views } from '../../src/content/growth';
import { letters } from '../../src/content/letters';

/** What a short label says, and one unit of its last digit: 3.7M is 3,700,000, give or take 100,000. */
function read(label: string) {
  const [, whole, dot = '', unit = ''] = label.match(/^([\d,]+)(\.\d+)?([KM%]?)$/)!;
  const size = { K: 1e3, M: 1e6 }[unit] ?? 1;
  return { says: Number(whole.replaceAll(',', '') + dot) * size, unit: size / 10 ** Math.max(dot.length - 1, 0) };
}

test('the readings run forward in time, and the views never fall', () => {
  const hours = readings.map(r => r.h + r.m / 60);
  expect(hours).toEqual(hours.toSorted((a, b) => a - b));
  expect(readings.map(r => r.views)).toEqual(readings.map(r => r.views).toSorted((a, b) => a - b));
  expect(views).toBe(readings.at(-1)!.views);
});

test('one footprint for every 100,000 views, and none for a part of it', () => {
  expect(EACH).toBe(100_000);
  expect(prints * EACH).toBeLessThanOrEqual(views);
  expect((prints + 1) * EACH).toBeGreaterThan(views);
});

test('every label is true to its exact count, to within one unit of its last digit', () => {
  expect(things.map(t => t.number)).toHaveLength(5);
  for (const { number, exact } of [{ number: headline, exact: views }, ...things]) {
    const { says, unit } = read(number);
    expect(Math.abs(says - exact), `${number} for ${exact}`).toBeLessThanOrEqual(unit);
  }
});

test('the big number has a cloth letter for every character', () => {
  for (const c of headline) expect(letters[c], c).toBeDefined();
});

test('the days in words: rounded up, with three hours of grace', () => {
  expect([20, 26, 27, 28, 49.5, 51, 52, 72, 76, 240].map(days)).toEqual(['one day', 'one day', 'one day', 'two days', 'two days', 'two days', 'three days', 'three days', 'four days', '10 days']);
});

test("the chart's labels: the time since posting, and the views in three figures", () => {
  expect([{ h: 2, m: 23 }, { h: 17, m: 48 }, { h: 25, m: 24 }, { h: 49, m: 32 }].map(since)).toEqual(['2 hours', '18 hours', '1 day', '2 days']);
  expect([1_786, 1_973_899, 3_054_495, 3_745_226, 10_170_000].map(short)).toEqual(['1,786', '1.97M', '3.05M', '3.75M', '10.2M']);
});

test('the chart names four readings, the first and the last among them', () => {
  expect(readings.filter(r => r.button)).toHaveLength(4);
  expect([readings[0].button, readings.at(-1)!.button]).toEqual([true, true]);
});

test('the source line ends on the day of the last reading, in the Philippines', () => {
  const last = readings.at(-1)!;
  const day = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', day: 'numeric', year: 'numeric' })
    .formatToParts(POSTED + (last.h * 60 + last.m) * 60_000);
  const part = (type: string) => day.find(p => p.type === type)!.value;
  expect(source).toMatch(new RegExp(`^Facebook Insights, .* ${part('day')}, ${part('year')}$`));
});
