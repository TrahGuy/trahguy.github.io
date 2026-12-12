// The sound rules that need no page: which cues exist, where their files are, how often the hover blip may play,
// and how the muted state is read and written when storage misbehaves.
import { CUE_FILE, CUES, hoverAllowed, MAX_SECONDS, parseCue, readMuted, writeMuted } from '../../src/scripts/sound-core';

test('cues: the five sounds at their files and limits', () => {
  expect(CUES).toEqual(['jingle', 'click', 'hover', 'whoosh', 'back']);
  expect(CUES.map(c => [CUE_FILE[c], MAX_SECONDS[c]])).toEqual([
    ['/sound/jingle.mp3', 1.5], ['/sound/click.mp3', 0.15], ['/sound/hover.mp3', 0.1], ['/sound/whoosh.mp3', 0.6], ['/sound/back.mp3', 0.4],
  ]);
});

test('parseCue accepts the five names only', () => {
  expect(['jingle', 'whoosh', 'boom', '', null, undefined].map(parseCue)).toEqual(['jingle', 'whoosh', null, null, null, null]);
});

test('the hover blip plays at most once every 120 ms', () => {
  expect([hoverAllowed(1000, null), hoverAllowed(1119, 1000), hoverAllowed(1120, 1000)]).toEqual([true, false, true]);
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
