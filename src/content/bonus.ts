// The bonus level, Lamplight Pixels: Maykel's pixel-art Shorts channel. Every word, number and Short that its page and
// its menu tile show, typed once. Each number carries its date: views are as YouTube shows them publicly, read 12 Dec 2026.
import { lengthLabel, type Clip } from './clip';

export type ShortSlug = 'the-pool' | 'one-log' | 'greenhouse' | 'ice-cream-truck';

export interface Short {
  slug: ShortSlug;        // its files: /shorts/<slug>.mp4, and its poster /shorts/<slug>.webp
  tag: string;            // its format
  title: string;          // the card title: its YouTube title without what the tag already says
  youtubeTitle: string;
  seconds: number;        // its full length, in whole seconds
  views: string;          // as YouTube shows them publicly
  stat?: string;          // a dated number of its own
}

export interface Step { label: string; who: 'ME' | 'AI' }

const writeUp = [
  'Lamplight Pixels is my pixel-art Shorts channel on YouTube and Facebook: cozy rooms built one line at a time, and tiny eerie stories told by lamplight.',
  'I run it like a showrunner: I set the formats and the look, AI agents in OpenMontage write and render each Short to my briefs, and I approve every cut and post it.',
  'The pixel art is drawn in code. The voices come from ElevenLabs, and the music is synthesized in code or licensed from Pixabay.',
  "Here are four of the most-watched, one from each format: a year at a pool where it's always 3 AM, one log read two ways, a greenhouse with no heater, and an ice cream truck at sunset.",
] as const;

const steps: Step[] = [   // in order, each his or the AI's
  { label: 'BRIEF', who: 'ME' },
  { label: 'SCRIPT', who: 'AI' },
  { label: 'PIXEL ART AND SOUND IN CODE', who: 'AI' },
  { label: 'REVIEW', who: 'ME' },
  { label: 'POST AND TRACK', who: 'ME' },
];

const shorts: Short[] = [   // one per format, most-viewed first, each already public
  { slug: 'the-pool', tag: 'STAY ONE YEAR', title: 'The Pool', youtubeTitle: 'Stay One Year: The Pool', seconds: 76,
    views: '1.4K', stat: '68.5% stayed to watch (Nov 2026)' },   // the stat: YouTube Studio, read 25 Nov 2026
  { slug: 'one-log', tag: 'COZY OR HORROR?', title: 'One log, two ways to read it',
    youtubeTitle: 'Cozy or Horror? One log, two ways to read it', seconds: 67, views: '1.3K' },
  { slug: 'greenhouse', tag: 'COZY BUILD', title: 'Build a greenhouse with no heater',
    youtubeTitle: 'Build a greenhouse with no heater', seconds: 33, views: '1.2K' },
  { slug: 'ice-cream-truck', tag: 'LIMINAL CLIP', title: 'The ice cream truck plays its song at sunset.',
    youtubeTitle: 'The ice cream truck plays its song at sunset.', seconds: 12, views: '1.1K' },
];

export const bonus = {
  path: '/lamplight-pixels/',
  badge: 'BONUS LEVEL',
  title: 'Lamplight Pixels',
  tileLine: 'My pixel-art Shorts channel · since Nov 2026',   // the menu tile's line
  since: 'Since Nov 2026',                                    // the card's date
  status: 'Live on YouTube and Facebook',
  ogTitle: 'Bonus level: Lamplight Pixels',                   // the link preview's title
  description: writeUp[0],                                    // the page's meta description: the first sentence
  writeUp,
  process: { heading: 'HOW A SHORT GETS MADE', steps },
  shorts,
  channels: [   // plain links that open in the same tab
    { label: 'YOUTUBE CHANNEL', href: 'https://www.youtube.com/@lamplightpixels' },
    { label: 'FACEBOOK PAGE', href: 'https://www.facebook.com/lamplightpixels' },
  ],
  stats: '28 Shorts since Nov 2026 · views on YouTube, Dec 2026',   // the public Shorts tab, read 12 Dec 2026
  labels: { watch: 'WATCH', views: 'views' },   // a clip's play button: WATCH · m:ss; its count: 1.4K views
  // The pictures' alt texts, signed off with the four frames (12-12): the menu strip's, then the link preview's.
  stripAlt: "Four Lamplight Pixels Shorts side by side: a pool rules sign with rule two scratched out, a split screen of a ranger's cabin and a fire tower at night, a greenhouse in the snow, and an ice cream truck on a street at sunset",
  ogImageAlt: "Frames from four Lamplight Pixels Shorts: a pool rules sign, a ranger's cabin and a fire tower, a greenhouse in the snow, and an ice cream truck at sunset",
} as const;

export { lengthLabel } from './clip';   // whole seconds as m:ss: 76 is "1:16"

/** A clip's name for screen readers: its YouTube title without a final period, then its length, as "Title (m:ss)". */
export function clipName(s: Short): string {
  return `${s.youtubeTitle.replace(/\.$/, '')} (${lengthLabel(s.seconds)})`;
}

/** A Short as a clip card draws it: its play button and its label call it by its YouTube title. */
export const asClip = ({ youtubeTitle, ...short }: Short): Clip => ({ ...short, name: youtubeTitle });
