// The sounds as shipped files: how long each is audible, how loud it peaks, and what public/sound holds. The game
// pages' arcade cues peak near full scale; the home's cinematic ones sit far lower, well under its videos.
import { execFileSync } from 'node:child_process';
import { globSync, statSync } from 'node:fs';
import { CUE_FILE, CUES, MAX_SECONDS, type Cue } from '../../src/scripts/sound-core';

const RATE = 44100;
const AUDIBLE = 10 ** (-50 / 20);   // −50 dBFS

/** A file's samples, decoded by ffmpeg: mono, 44.1 kHz, 32-bit float. */
function decode(file: string): Float32Array {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), 'pipe:1'],
    { maxBuffer: 64 * 1024 * 1024 });
  const bytes = new Uint8Array(raw);   // a copy, so the floats start on a 4-byte boundary
  return new Float32Array(bytes.buffer, 0, bytes.length / 4);
}

/** Seconds from the first sample above −50 dBFS to the last one. */
function audibleSeconds(samples: Float32Array): number {
  let first = -1;
  let last = -1;
  for (let i = 0; i < samples.length; i++) {
    if (Math.abs(samples[i]) > AUDIBLE) {
      if (first < 0) first = i;
      last = i;
    }
  }
  return first < 0 ? 0 : (last - first + 1) / RATE;
}

/** The loudest sample in dBFS, found with a loop: spreading a long array into Math.max overflows the stack. */
function peakDb(samples: Float32Array): number {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  return 20 * Math.log10(peak);
}

test.each(CUES)('%s: audible for no longer than its limit', cue => {
  expect(audibleSeconds(decode(`public${CUE_FILE[cue]}`))).toBeLessThanOrEqual(MAX_SECONDS[cue]);
});

/** Each cue's peak, in dBFS: the arcade hover blip is very soft, and the home's cues are quiet (22 Dec 2026). */
const PEAK_DB: Record<Cue, [number, number]> = {
  jingle: [-6, -1], click: [-6, -1], hover: [-18, -10], whoosh: [-6, -1], back: [-6, -1],
  press: [-12, -8], tick: [-28, -24], glide: [-20, -16], open: [-20, -16], close: [-22, -18], toggle: [-14, -10],
};

test.each(CUES)('%s: never clips, and sits at its level', cue => {
  const peak = peakDb(decode(`public${CUE_FILE[cue]}`));
  const [low, high] = PEAK_DB[cue];
  expect(peak).toBeGreaterThanOrEqual(low);
  expect(peak).toBeLessThanOrEqual(high);
});

test('the sounds together stay under 150,000 B, and public/sound holds nothing else', () => {
  expect(globSync('public/sound/*').map(f => '/' + f.replaceAll('\\', '/').replace(/^public\//, '')).sort())
    .toEqual(CUES.map(c => CUE_FILE[c]).sort());
  expect(CUES.reduce((sum, c) => sum + statSync(`public${CUE_FILE[c]}`).size, 0)).toBeLessThan(150_000);
});
