// The sound rules that need no page, kept apart so they can be tested without a browser: the five cues, their files
// and longest lengths, how often the hover blip may play, and the remembered mute, read and written without throwing.

export type Cue = 'jingle' | 'click' | 'hover' | 'whoosh' | 'back';

export const CUES: readonly Cue[] = ['jingle', 'click', 'hover', 'whoosh', 'back'];

/** Where each cue's file is served. */
export const CUE_FILE: Record<Cue, string> = {
  jingle: '/sound/jingle.mp3',
  click: '/sound/click.mp3',
  hover: '/sound/hover.mp3',
  whoosh: '/sound/whoosh.mp3',
  back: '/sound/back.mp3',
};

/** The longest each cue may be audible, in seconds. */
export const MAX_SECONDS: Record<Cue, number> = { jingle: 1.5, click: 0.15, hover: 0.1, whoosh: 0.6, back: 0.4 };

/** The hover blip plays at most once in this many milliseconds. */
export const HOVER_GAP_MS = 120;

/** The storage key that remembers mute: '1' while muted. */
export const MUTE_KEY = 'mr-muted';

/** A cue named in a data-cue attribute, or null for anything else. */
export function parseCue(v: string | null | undefined): Cue | null {
  return (CUES as readonly string[]).includes(v ?? '') ? (v as Cue) : null;
}

/** Whether the hover blip may play now, given when it last played (null: never). */
export function hoverAllowed(now: number, last: number | null): boolean {
  return last === null || now - last >= HOVER_GAP_MS;
}

/** Whether the visitor muted the sound: false when there is no storage, when it throws, or for any value but '1'. */
export function readMuted(store: Pick<Storage, 'getItem'> | null): boolean {
  try {
    return store?.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Remembers the muted state; never throws, so blocked storage costs only the memory between visits. */
export function writeMuted(store: Pick<Storage, 'setItem'> | null, muted: boolean): void {
  try {
    store?.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Storage refused: the visit keeps its state in memory.
  }
}
