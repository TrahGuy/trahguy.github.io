// Bonus level 2, Claude Code Videos: the videos Maykel makes by directing Claude Code. Every word, series and clip that
// its page and its menu tile show, typed once. Where each number comes from: a clip's length is its file's, in whole
// seconds; "15 episodes are approved" counts the series' approved episodes on 21 Dec 2026; the two Lamplight Pixels
// clips, with their views and the dated stat, are bonus.ts's own Shorts, read from there and never typed twice.
import { asClip, bonus, type Step } from './bonus';
import type { Clip } from './clip';

export type SeriesId = 'pick-a-blip' | 'lamplight-pixels' | 'blender-stage';

export interface Series {
  id: SeriesId;
  tag: string;                              // the kind of work
  title?: string;                           // the series' name, where it has one
  lines: string[];                          // what it is, and who did what
  clips: Clip[];
  more?: { label: string; href: string };   // a button to the rest of the series
}

const writeUp = [
  "I make videos by directing Claude Code. I write the brief and set the look, it writes and runs the code that draws, animates and assembles each video, and I check every cut and send it back until it's right.",
  'Here are eight videos from three kinds of work: an animated comedy series, story Shorts from my YouTube channel, and my first Blender stage tests.',
] as const;

const steps: Step[] = [   // in order, each his or the AI's
  { label: 'Write the brief: the idea, the look, the format', who: 'ME' },
  { label: 'Write the code that builds the scene and the animation', who: 'AI' },
  { label: 'Render the frames, voices, captions and sound', who: 'AI' },
  { label: 'Watch every cut and send back notes', who: 'ME' },
  { label: 'Fix and render again', who: 'AI' },
  { label: 'Approve the final cut', who: 'ME' },
];

/** A clip whose play button calls it by its card title. */
const titled = (clip: Omit<Clip, 'name'>): Clip => ({ ...clip, name: clip.title });

const series: Series[] = [
  {
    id: 'pick-a-blip',
    tag: 'ANIMATED COMEDY SERIES',
    title: 'Pick a Blip',
    lines: [
      'Short animal comedies for vertical video, with the same four characters in every episode: a fox, an owl, a frog and a snail.',
      "Claude Code renders each episode in code, with 2.5D puppets, lip sync, captions and timed sound effects. I write the briefs, review every cut and approve the final one. 15 episodes are approved so far; the series isn't posted on a channel yet.",
    ],
    clips: [   // two formats and one warm story, on four different sets; the second has all four voices
      titled({ slug: 'blip-freeze-dance', tag: 'PUZZLE', title: 'Freeze Dance Detective', seconds: 11,
        line: 'Who moved? A dance-floor puzzle with a replay.' }),
      titled({ slug: 'blip-last-slice', tag: 'GAG', title: 'The Last Slice', seconds: 12,
        line: 'All four voices in one kitchen scene.' }),
      titled({ slug: 'blip-penguin-impostor', tag: 'PUZZLE', title: 'The Penguin Impostor', seconds: 12,
        line: 'One of these penguins is not a penguin.' }),
      titled({ slug: 'blip-on-my-way', tag: 'WARM', title: 'On My Way', seconds: 16,
        line: 'A snail crosses a room in a thunderstorm.' }),
    ],
  },
  {
    id: 'lamplight-pixels',
    tag: 'STORY SHORTS',
    title: 'Lamplight Pixels',
    lines: [
      'My pixel-art Shorts channel on YouTube: 28 Shorts since Nov 2026. AI agents write and render each Short to my briefs. The pixel art is drawn in code and the voices come from ElevenLabs. I set the formats and the look and approve every cut.',
    ],
    clips: ['the-pool', 'greenhouse'].map(slug => asClip(bonus.shorts.find(s => s.slug === slug)!)),   // the files already on the site
    more: { label: 'SEE ALL FOUR', href: bonus.path },
  },
  {
    id: 'blender-stage',
    tag: 'BLENDER STAGE TESTS',
    lines: [
      'My Blender work is new: these two short tests are from Dec 2026. They show drawn character cards standing on a 3D stage, for an animated story series in progress.',
      'Claude Code wrote the Blender Python that builds the stage, the light and the cast shadows, places the cards and renders the frames (Blender 5.2, EEVEE). I chose the look, compared the stills against the style reference and approved the final cut.',
    ],
    clips: [   // rendered at 24 frames a second, with no sound in the files
      titled({ slug: 'stage-street', title: 'Street scene', seconds: 5, silent: true, fps: 24 }),
      titled({ slug: 'stage-opening', title: 'Opening shot', seconds: 7, silent: true, fps: 24 }),
    ],
  },
];

export const videos = {
  path: '/ai-videos/',
  badge: 'BONUS LEVEL 2',
  title: 'Claude Code Videos',
  count: '8 videos · 3 series',                               // under the title
  tileLine: '8 videos · 3 series · made with Claude Code',   // the menu tile's line
  ogTitle: 'Bonus level 2: Claude Code Videos',               // the link preview's title
  // The page's meta description, a sentence of its own: 160 characters or less, as a link preview shows no more.
  description: 'Videos I make by directing Claude Code: an animated comedy series, story Shorts from my YouTube channel, and Blender stage tests.',
  writeUp,
  process: { heading: 'HOW A VIDEO GETS MADE', steps },
  series,
  tools: 'Claude Code · OpenMontage · ElevenLabs · Blender · ffmpeg · CapCut',   // only what the shown videos used
  // A clip's play button: WATCH · m:ss; its count: 1.4K views; and the word on a clip whose file has no sound.
  labels: { watch: 'WATCH', views: 'views', silent: 'NO SOUND' },
  // The pictures' alt texts, signed off with the four frames (21 Dec 2026): the menu strip's, then the link preview's.
  stripAlt: 'Four videos made with Claude Code side by side: an owl, a fox and a frog frozen on a dance floor under the words WHO MOVED?, an owl facing a line-up of four penguins, a pool rules sign with rule two scratched out, and a man beside a boy on a red bicycle in a street of houses',
  ogImageAlt: 'Frames from four videos made with Claude Code: three animals frozen on a dance floor, an owl facing four penguins, a pool rules sign, and a man beside a boy on a red bicycle',
} as const;
