// The sound rules that need no page: which cues exist, where their files are, the two sets (the game pages' arcade
// cues and the home's cinematic ones), how often a hover sound may play, and how the muted state is read and written
// when storage misbehaves.
import { CUE_FILE, CUES, hoverAllowed, MAX_SECONDS, parseCue, readMuted, SOUNDS, soundsFor, writeMuted } from '../../src/scripts/sound-core';

test('cues: the five arcade sounds and the six cinematic ones, at their files and limits', () => {
  expect(CUES).toEqual(['jingle', 'click', 'hover', 'whoosh', 'back', 'press', 'tick', 'glide', 'open', 'close', 'toggle']);
  expect(CUES.map(c => [CUE_FILE[c], MAX_SECONDS[c]])).toEqual([
    ['/sound/jingle.mp3', 1.5], ['/sound/click.mp3', 0.15], ['/sound/hover.mp3', 0.1], ['/sound/whoosh.mp3', 0.6], ['/sound/back.mp3', 0.4],
    ['/sound/press.mp3', 0.15], ['/sound/tick.mp3', 0.1], ['/sound/glide.mp3', 0.45], ['/sound/open.mp3', 0.25], ['/sound/close.mp3', 0.25],
    ['/sound/toggle.mp3', 0.2],
  ]);
});

test('the two sets split the cues between them, and a page gets the arcade set unless it asks for the cinematic one', () => {
  expect([...SOUNDS.arcade.cues, ...SOUNDS.cinematic.cues]).toEqual(CUES);
  expect([SOUNDS.arcade.click, SOUNDS.arcade.hover, SOUNDS.arcade.on]).toEqual(['click', 'hover', 'click']);
  expect([SOUNDS.cinematic.click, SOUNDS.cinematic.hover, SOUNDS.cinematic.on]).toEqual(['press', 'tick', 'toggle']);
  expect([soundsFor('cinematic'), soundsFor('arcade'), soundsFor(undefined), soundsFor('loud')])
    .toEqual([SOUNDS.cinematic, SOUNDS.arcade, SOUNDS.arcade, SOUNDS.arcade]);
});

test('parseCue accepts the cue names only', () => {
  expect(['jingle', 'whoosh', 'open', 'toggle', 'boom', '', null, undefined].map(parseCue))
    .toEqual(['jingle', 'whoosh', 'open', 'toggle', null, null, null, null]);
});

test('the arcade hover blip plays at most once every 120 ms, the cinematic tick once every 400 ms', () => {
  expect([hoverAllowed(1000, null), hoverAllowed(1119, 1000), hoverAllowed(1120, 1000)]).toEqual([true, false, true]);
  const gap = SOUNDS.cinematic.hoverGapMs;
  expect([gap, hoverAllowed(1399, 1000, gap), hoverAllowed(1400, 1000, gap)]).toEqual([400, false, true]);
});

test('mute is read and written safely, even when storage throws', () => {   // Review Focus 5
  const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  expect([readMuted({ getItem: () => '1' }), readMuted({ getItem: () => '0' }), readMuted({ getItem: () => null }), readMuted(null), readMuted(throwing)])
    .toEqual([true, false, false, false, false]);
  expect(() => writeMuted(throwing, true)).not.toThrow();
  const saved: Record<string, string> = {};
  writeMuted({ setItem: (k, v) => { saved[k] = v; } }, true);
  expect(saved).toEqual({ 'mr-muted': '1' });
});
