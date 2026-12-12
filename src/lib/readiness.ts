import type { Inputs } from '../content/inputs';
import type { Platform } from '../content/social';

// Declaration order of Inputs; missingInputs reports in this order.
const INPUT_KEYS: (keyof Inputs)[] = ['email', 'oljProfileUrl', 'monthlyRate', 'overlap', 'photo', 'confirmsChangeNotes'];

/** Every input still null, in declaration order. */
export function missingInputs(i: Inputs): string[] {
  return INPUT_KEYS.filter(k => i[k] === null);
}

/** Platforms with dated growth and at least one best post, in their given order. */
export function readyPlatforms(ps: Platform[]): Platform[] {
  return ps.filter(p => p.growth !== null && p.posts.length > 0);
}

export function isSocialReady(ps: Platform[]): boolean {
  return readyPlatforms(ps).length > 0;
}
