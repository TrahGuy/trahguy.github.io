// One clip, as a clip card draws it on either bonus level: its shape, and how its length and its name read.
export interface Clip {
  slug: string;        // its files: /shorts/<slug>.mp4, and its poster /shorts/<slug>.webp
  title: string;       // the card title
  name: string;        // what the play button and the video's label call it
  seconds: number;     // its full length, in whole seconds
  tag?: string;        // its format
  line?: string;       // one line under the title
  views?: string;      // as YouTube shows them publicly
  stat?: string;       // a dated number of its own
  silent?: true;       // the file has no audio stream; the card says so
  fps?: 24;            // 30 unless set
}

/** Whole seconds as m:ss: 76 is "1:16". */
export function lengthLabel(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** A clip's name for screen readers: its name without a final period, then its length, as "Name (m:ss)". */
export function clipName(clip: Clip): string {
  return `${clip.name.replace(/\.$/, '')} (${lengthLabel(clip.seconds)})`;
}
