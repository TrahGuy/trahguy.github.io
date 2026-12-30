// The growth of Sa Purok Namin's first episode. Every number the home shows about it lives here and nowhere else: the
// opening's big number, the footprints, the cloth things along the path and the chart. All are Facebook Insights.
// To bring them up to date: add the new reading at the end of `readings`, then correct each exact count with its label,
// and the source line. tests/unit/growth.test.ts holds every label to its exact count, and the words to the time. If the
// headline changed, build, run scripts/og.mjs for a new link preview, and build again.

/** One look at Insights: the time since the episode was posted, and its views so far. */
export interface Reading {
  h: number;
  m: number;
  views: number;
  button?: boolean;   // a button with its label on the chart; the others show theirs when pointed at
}

export const POSTED = Date.UTC(2026, 11, 27, 11, 14);   // 27 Dec 2026, 7:14 PM in the Philippines

export const readings: Reading[] = [
  { h: 2, m: 23, views: 1_786, button: true },
  { h: 17, m: 48, views: 1_973_899, button: true },
  { h: 19, m: 7, views: 2_207_996 },
  { h: 25, m: 24, views: 3_054_495, button: true },
  { h: 38, m: 26, views: 3_572_392 },
  { h: 46, m: 40, views: 3_698_860 },
  { h: 49, m: 32, views: 3_745_226 },
  { h: 62, m: 13, views: 3_900_248, button: true },
];

const last = readings.at(-1)!;
export const views = last.views;
export const EACH = 100_000;                       // views to one footprint
export const prints = Math.floor(views / EACH);

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** The time that passed, in whole days and in words. It rounds up, so it never makes the growth look faster than it was; three hours are let go. */
export function days(hours: number): string {
  const n = Math.max(1, Math.ceil((hours - 3) / 24));
  return `${WORDS[n - 1] ?? n} day${n === 1 ? '' : 's'}`;
}

export const time = days(last.h + last.m / 60);   // "three days"
export const before = '92';                       // the page's followers when the episode went up

export const headline = '3.9M';
export const source = 'Facebook Insights, Dec 27 to 30, 2026';

/** The home's link preview, drawn by scripts/og.mjs. It has the number in its name, so a new number can't keep the old picture. */
export const picture = `/og/mercys-door-${headline.toLowerCase()}.jpg`;

/** The cloth things along the path. `exact` is what `number` stands for; `from` is where the followers started. */
export const things = [
  { key: 'shirt', number: '3.2M', exact: 3_265_751, words: 'people reached', alt: 'A striped shirt on a washing line' },
  { key: 'dress', number: '99.7%', exact: 3_867_939 / (3_867_939 + 10_659) * 100, words: 'of views came from non-followers', alt: 'A yellow checked dress beside it' },
  { key: 'fan', number: '1.55M', exact: 1_551_532, words: 'views that lasted a minute or more', alt: 'A round woven fan' },
  { key: 'pocket', number: '79K', exact: 79_533, words: 'reactions', alt: 'A sewn pocket with three cloth hearts in it' },
  { key: 'tape', from: before, number: '8.2K', exact: 8_234, words: `followers in ${time}`, alt: 'A yellow measuring tape' },
] as const;

/** A reading's label on the chart: "18 hours", "2 days". */
export function since({ h, m }: Pick<Reading, 'h' | 'm'>): string {
  const hours = h + m / 60;
  const [n, unit] = hours < 24 ? [Math.round(hours), 'hour'] : [Math.round(hours / 24), 'day'];
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
}

/** Views on the chart: three figures from a million up, the exact count below. */
export const short = (n: number) => (n < 1e6 ? n.toLocaleString('en-US') : `${(n / 1e6).toPrecision(3)}M`);
