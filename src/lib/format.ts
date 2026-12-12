import type { Visit } from '../content/projects';
import type { Growth } from '../content/social';

// Fixed English abbreviations, so the build machine's locale never changes the text.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-06-01" -> "1 Jun 2026". */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const [year, month, day] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
  // Only a real calendar day: Date.UTC rolls 30 Feb over to 2 Mar, so the month and day must come back unchanged.
  const date = new Date(Date.UTC(year, month - 1, day));
  if (!m || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error(`formatDate: not a YYYY-MM-DD date: "${iso}"`);
  }
  return `${day} ${MONTHS[month - 1]} ${m[1]}`;
}

function minutesOf(hhmm: string): number {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error(`hoursLine: not a 24 h HH:MM time: "${hhmm}"`);
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Minutes after midnight (any integer; wraps) -> "9am", "8:30pm", "12am", "12pm". */
function clock(minutes: number): string {
  const t = ((minutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(t / 60);
  const min = t % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const suffix = h24 < 12 ? 'am' : 'pm';
  return min === 0 ? `${h12}${suffix}` : `${h12}:${String(min).padStart(2, '0')}${suffix}`;
}

function range(start: number, end: number, hoursBehindPht: number): string {
  const shift = hoursBehindPht * 60;
  return `${clock(start - shift)}–${clock(end - shift)}`;
}

/**
 * A PHT overlap window, with US Eastern times: EST (UTC-5, early November to mid-March) is PHT minus 13 h, and EDT
 * (UTC-4, the rest of the year) is PHT minus 12 h. The wording names the months, as Maykel chose on 12-12.
 */
export function hoursLine(start: string, end: string): string {
  const s = minutesOf(start);
  const e = minutesOf(end);
  return `Hours: flexible, with a fixed daily overlap of ${range(s, e, 0)} PHT `
    + `(${range(s, e, 13)} US Eastern from November to mid-March, ${range(s, e, 12)} the rest of the year).`;
}

/** A count is never shown without its metric and date. */
export function visitLine(v: Visit | null): string | null {
  if (!v) return null;
  const line = `${v.count} ${v.metric} as of ${formatDate(v.asOf)}`;
  return v.note ? `${line}, ${v.note}` : line;
}

export function growthLine(g: Growth): string {
  return `${g.metric} from ${g.from} to ${g.to}, ${formatDate(g.start)} to ${formatDate(g.end)}`;
}

/** A "·" line in parts that keep their dots, so a page can keep each part whole: "a · b" → ["a ·", "b"]. */
export function dotParts(line: string): string[] {
  return line.split(' · ').map((part, i, all) => (i < all.length - 1 ? `${part} ·` : part));
}
