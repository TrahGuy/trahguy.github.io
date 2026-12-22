// The home page's clips and process, as approved on 22 Dec 2026. Each clip plays in the home's player: its file, the
// name and credit line the player shows, its length, and the still on its tile with what that still shows. Names,
// lengths and the first six steps come from the content files that already hold them.
import { bonus, type Step } from './bonus';
import { copy } from './copy';
import { videos } from './videos';

export interface HomeClip {
  src: string;          // the video file
  name: string;         // the player's heading
  seconds: number;      // its full length, in whole seconds
  credit: string;       // the line under the video
  width: number;        // its frame, so the player keeps its shape while it loads
  height: number;
  still?: string;       // the picture on its tile
  alt?: string;         // what that picture shows
}

const short = (slug: string) => bonus.shorts.find(s => s.slug === slug)!;
const clip = (slug: string) => videos.series.flatMap(s => s.clips).find(c => c.slug === slug)!;
const tall = (src: string, name: string, seconds: number, credit: string, still: string, alt: string): HomeClip =>
  ({ src, name, seconds, credit, width: 540, height: 960, still, alt });

export const clips = {
  sunset: tall('/shorts/ice-cream-truck.mp4', short('ice-cream-truck').youtubeTitle, short('ice-cream-truck').seconds,
    'Lamplight Pixels · I set the look and briefed AI agents to write and render this pixel-art Short. I reviewed and published the cut.',
    '/home/sunset.webp', 'An ice cream truck on a street at sunset, with a man in a dark suit on the sidewalk'),
  door: tall('/shorts/blip-fake-door.mp4', 'Never Paint a Fake Door', 9,
    'Pick a Blip · 28.5K views on this Short from Nov 23 to Dec 20, 2026. I briefed the animation, reviewed the timing and approved the cut.',
    '/shorts/blip-fake-door.webp', 'A fox beside a blue door painted on a brick wall'),
  blip: tall('/shorts/blip-freeze-dance.mp4', clip('blip-freeze-dance').name, clip('blip-freeze-dance').seconds,
    'Pick a Blip · A dance-floor puzzle with a replay. I directed Claude Code and reviewed the animation and timing.',
    '/shorts/blip-freeze-dance.webp', 'An owl, a fox and a frog frozen on a dance floor under the words WHO MOVED?'),
  slice: tall('/shorts/blip-last-slice.mp4', clip('blip-last-slice').name, clip('blip-last-slice').seconds,
    'Pick a Blip · All four voices in one kitchen scene. I directed Claude Code and reviewed each cut.',
    '/shorts/blip-last-slice.webp', 'A fox, a frog and a snail eyeing the last slice of pizza, under the words Last slice is mine!'),
  street: tall('/shorts/stage-street.mp4', clip('stage-street').name, clip('stage-street').seconds,
    '3D stage tests · No sound · Claude Code wrote the scripts that build the stage and render the frames. I chose the look and compared the stills against the style reference.',
    '/shorts/stage-street.webp', 'A man beside a boy on a red bicycle'),
  greenhouse: tall('/shorts/greenhouse.mp4', short('greenhouse').youtubeTitle, short('greenhouse').seconds,
    'Lamplight Pixels · AI agents wrote and rendered this Short to my brief. I reviewed and published the final cut. The voice is AI-generated.',
    '/shorts/greenhouse.webp', 'A greenhouse in the snow at night, under the words Read it. Ten degrees inside. Minus twelve out.'),
  pool: tall('/shorts/the-pool.mp4', short('the-pool').youtubeTitle, short('the-pool').seconds,
    'Lamplight Pixels · I set the format and look, directed the AI production and approved the final cut.',
    '/home/pool.webp', 'An empty indoor pool under the words Stay one year, and you get to wake up.'),
  reel: { src: '/reel/reel-720p.mp4', name: 'Roblox game reel', seconds: 43, credit: copy.reelLines.join(' '),
    width: 1280, height: 720 },
} satisfies Record<string, HomeClip>;

/** How a series runs: the Claude Code Videos page's six steps, then publishing, which is his too. */
export const steps: Step[] = [...videos.process.steps, { label: 'Publish it and track how it performs', who: 'ME' }];

/** The process section's words: the Claude Code Videos page's first sentence. */
export const processLine = videos.writeUp[0];

/** The home's link preview (scripts/og.mjs draws it); the missing-page answer shares it. */
export const preview = {
  ogImage: '/og/michael-romero-video-producer.jpg',
  ogImageAlt: 'Michael Romero, Short-form Video Producer, beside a pixel-art street at sunset with a man in a dark suit on the sidewalk',
};
