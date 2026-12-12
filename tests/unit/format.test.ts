import { dotParts, formatDate, growthLine, hoursLine, visitLine } from '../../src/lib/format';
import type { Shot } from '../../src/content/social';

const shot: Shot = { src: '/social/youtube-growth.webp', width: 900, height: 600, alt: 'Subscriber graph for the channel' };

describe('formatDate', () => {
  test('writes the day, an English month abbreviation and the year', () => {
    expect(formatDate('2026-06-01')).toBe('1 Jun 2026');
    expect(formatDate('2026-12-15')).toBe('15 Dec 2026');
  });
  test('refuses anything but a real YYYY-MM-DD date', () => {
    expect(() => formatDate('2026-13-01')).toThrow();
    expect(() => formatDate('15 Dec 2026')).toThrow();
  });
});

describe('hoursLine (Review Focus 4: midnight and US daylight saving)', () => {
  test('a PHT window that crosses midnight', () => {
    expect(hoursLine('22:00', '02:00')).toBe('Hours: flexible, with a fixed daily overlap of 10pm–2am PHT (9am–1pm US Eastern from November to mid-March, 10am–2pm the rest of the year).');
  });
  test('a PHT daytime window that lands overnight in the US', () => {
    expect(hoursLine('09:00', '17:00')).toBe('Hours: flexible, with a fixed daily overlap of 9am–5pm PHT (8pm–4am US Eastern from November to mid-March, 9pm–5am the rest of the year).');
  });
  test('minutes only when they are not :00, and noon and midnight as 12pm and 12am', () => {
    expect(hoursLine('21:30', '00:00')).toBe('Hours: flexible, with a fixed daily overlap of 9:30pm–12am PHT (8:30am–11am US Eastern from November to mid-March, 9:30am–12pm the rest of the year).');
  });
  test('refuses a time that is not 24 h HH:MM', () => {
    expect(() => hoursLine('25:00', '02:00')).toThrow();
    expect(() => hoursLine('10pm', '02:00')).toThrow();
  });
});

describe('visitLine', () => {
  test('no visit count, no line', () => {
    expect(visitLine(null)).toBeNull();
  });
  test('a count always carries its metric and date', () => {
    expect(visitLine({ count: '12,400', metric: 'visits', asOf: '2026-12-15' })).toBe('12,400 visits as of 15 Dec 2026');
  });
  test('a note follows the date', () => {
    expect(visitLine({ count: '1.2M', metric: 'visits', asOf: '2026-12-15', note: 'for the whole game, not only my update' }))
      .toBe('1.2M visits as of 15 Dec 2026, for the whole game, not only my update');
  });
});

describe('growthLine', () => {
  test('names the metric, both values and both dates', () => {
    expect(growthLine({ metric: 'Followers', from: '120', to: '1,450', start: '2026-06-01', end: '2026-12-01', shot }))
      .toBe('Followers from 120 to 1,450, 1 Jun 2026 to 1 Dec 2026');
  });
});

test('formatDate refuses days the month does not have', () => {
  for (const bad of ['2026-02-30', '2026-11-31', '2026-02-29']) expect(() => formatDate(bad), bad).toThrow(/not a YYYY-MM-DD date/);
  expect(formatDate('2028-02-29')).toBe('29 Feb 2028');   // a leap year
});

describe('dotParts', () => {
  test('splits a "·" line into parts that keep their dots, so the words read the same', () => {
    expect(dotParts('Player 1 · from the Philippines · full-time')).toEqual(['Player 1 ·', 'from the Philippines ·', 'full-time']);
    expect(dotParts('Built end to end · Oct 2026')).toEqual(['Built end to end ·', 'Oct 2026']);
    expect(dotParts('Live on Roblox')).toEqual(['Live on Roblox']);
  });
});
