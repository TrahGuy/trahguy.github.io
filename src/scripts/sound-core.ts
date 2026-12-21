// The sound rules that need no page, kept apart so they can be tested without a browser: the cues, their files and
// longest lengths, the two sets of them (the game pages' arcade sounds and the home's quiet cinematic ones), how often
// a hover sound may play, and the remembered mute, read and written without throwing.

export type Cue =
  | 'jingle' | 'click' | 'hover' | 'whoosh' | 'back'                // the game pages
  | 'press' | 'tick' | 'glide' | 'open' | 'close' | 'toggle';       // the home

export const CUES: readonly Cue[] = ['jingle', 'click', 'hover', 'whoosh', 'back', 'press', 'tick', 'glide', 'open', 'close', 'toggle'];

/** Where each cue's file is served. */
export const CUE_FILE: Record<Cue, string> = {
  jingle: '/sound/jingle.mp3',
  click: '/sound/click.mp3',
  hover: '/sound/hover.mp3',
  whoosh: '/sound/whoosh.mp3',
  back: '/sound/back.mp3',
  press: '/sound/press.mp3',
  tick: '/sound/tick.mp3',
  glide: '/sound/glide.mp3',
  open: '/sound/open.mp3',
  close: '/sound/close.mp3',
  toggle: '/sound/toggle.mp3',
};

/** The longest each cue may be audible, in seconds. */
export const MAX_SECONDS: Record<Cue, number> = {
  jingle: 1.5, click: 0.15, hover: 0.1, whoosh: 0.6, back: 0.4,
  press: 0.15, tick: 0.1, glide: 0.45, open: 0.25, close: 0.25, toggle: 0.2,
};

/** A page's sounds: the cues its first click fetches, which one a plain click and a hover play, which one says that
    sound is back on, and how often the hover sound may play. */
export interface Sounds { cues: readonly Cue[]; click: Cue; hover: Cue; on: Cue; hoverGapMs: number }

export const SOUNDS: Record<'arcade' | 'cinematic', Sounds> = {
  arcade: { cues: ['jingle', 'click', 'hover', 'whoosh', 'back'], click: 'click', hover: 'hover', on: 'click', hoverGapMs: 120 },
  cinematic: { cues: ['press', 'tick', 'glide', 'open', 'close', 'toggle'], click: 'press', hover: 'tick', on: 'toggle', hoverGapMs: 400 },
};

/** The sounds a page asks for in its body's data-sounds: the home's cinematic set, and the arcade set for anything else. */
export function soundsFor(v: string | null | undefined): Sounds {
  return v === 'cinematic' ? SOUNDS.cinematic : SOUNDS.arcade;
}

/** The storage key that remembers mute: '1' while muted. */
export const MUTE_KEY = 'mr-muted';

/** A cue named in a data-cue attribute, or null for anything else. */
export function parseCue(v: string | null | undefined): Cue | null {
  return (CUES as readonly string[]).includes(v ?? '') ? (v as Cue) : null;
}

/** Whether a hover sound may play now, given when one last played (null: never) and the page's gap. */
export function hoverAllowed(now: number, last: number | null, gapMs = SOUNDS.arcade.hoverGapMs): boolean {
  return last === null || now - last >= gapMs;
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
