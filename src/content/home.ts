// The home page below its street: the making-of, what he can do, the older work and the contact, in the words of the
// tier 5 copy (23 and 24 Dec 2026). Then the older clips, each with the name and credit line the player
// shows, as approved on 22 Dec 2026: names and lengths come from the content files that already hold them.
import { bonus } from './bonus';
import { copy } from './copy';
import { purok } from './episodes';
import { headline, picture } from './growth';
import { videos } from './videos';

export const making = {
  title: ['From draft', 'to finished'],
  drag: 'Drag to compare.',
  how: 'Claude Code builds each scene to my direction. I watch, listen and send it back until it’s right.',
  draft: 'Rough draft',
  finished: 'Finished',
  draftAlt: 'Tito Baloy brags in the elevator with his thumb on his chest while Isko looks up. In the draft, a chair stands in the way.',
  alt: 'The same moment, finished: the chair is gone.',
  notesTitle: 'Three notes I gave:',
  notes: [
    { said: '“The accent sounds off.”', done: 'Two finished episodes got new voices.' },
    { said: '“‘Dose’ sounds like ‘dos’.”', done: 'Twelve was being heard as two, so the line was voiced again.' },
    { said: '“Show his strength.”', done: 'A meter drains while Tito does the wrong thing, so the lesson works even with the sound off.' },
  ],
} as const;

/** What he can do, in the approved resume's words. `proof` is the part of the words this page proves, and `href` where. */
export const skills = {
  title: 'What I can do',
  list: [
    { name: 'Video', before: '', proof: 'Creative direction, episode briefs, review notes, quality control, short-form editing', href: '#episodes', rest: '' },
    { name: 'AI production', before: '', proof: 'Video workflows with Claude Code, AI voiceovers', href: '#process', rest: '' },
    { name: 'Channels', before: 'YouTube publishing, ', proof: 'social media management', href: '#growth', rest: ', thumbnails with AI image tools' },
    { name: 'Roblox', before: '', proof: 'Game design, playtesting, Luau with AI coding assistants', href: '#games', rest: '' },
  ],
  english: 'English: C1 (Advanced)',
} as const;

export const contact = {
  title: 'Need someone to run an animated series?',
  when: 'Available part-time or full-time · Philippines (UTC+8)',
  button: 'Write to me',
  profile: 'My OnlineJobs.ph profile',
  resume: 'Download my resume (PDF)',
  pages: [
    { label: 'Sa Purok Namin page', href: purok.page },
    { label: 'Kaya Pala page', href: 'https://www.facebook.com/titobaloykayapala/' },
  ],
  photo: { src: '/home/photo.webp', alt: 'Michael Romero, smiling, in a white shirt, a dark vest and a tie' },
} as const;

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
const tall = (slug: string, name: string, seconds: number, credit: string, alt: string): HomeClip =>
  ({ src: `/shorts/${slug}.mp4`, name, seconds, credit, width: 540, height: 960, still: `/shorts/${slug}.webp`, alt });

export const clips = {
  door: tall('blip-fake-door', 'Never Paint a Fake Door', 9,
    'Pick a Blip · 28.5K views on this Short from Nov 23 to Dec 20, 2026. I briefed the animation, reviewed the timing and approved the cut.',
    'A fox beside a blue door painted on a brick wall'),
  blip: tall('blip-freeze-dance', clip('blip-freeze-dance').name, clip('blip-freeze-dance').seconds,
    'Pick a Blip · A dance-floor puzzle with a replay. I directed Claude Code and reviewed the animation and timing.',
    'An owl, a fox and a frog frozen on a dance floor under the words WHO MOVED?'),
  pool: { ...tall('the-pool', short('the-pool').youtubeTitle, short('the-pool').seconds,
    'Lamplight Pixels · I set the format and look, directed the AI production and approved the final cut.',
    'An empty indoor pool under the words Stay one year, and you get to wake up.'), still: '/home/pool-small.webp' },
  greenhouse: tall('greenhouse', short('greenhouse').youtubeTitle, short('greenhouse').seconds,
    'Lamplight Pixels · AI agents wrote and rendered this Short to my brief. I reviewed and published the final cut. The voice is AI-generated.',
    'A greenhouse in the snow at night, under the words Read it. Ten degrees inside. Minus twelve out.'),
  slice: tall('blip-last-slice', clip('blip-last-slice').name, clip('blip-last-slice').seconds,
    'Pick a Blip · All four voices in one kitchen scene. I directed Claude Code and reviewed each cut.',
    'A fox, a frog and a snail eyeing the last slice of pizza, under the words Last slice is mine!'),
  street: tall('stage-street', clip('stage-street').name, clip('stage-street').seconds,
    '3D stage tests · No sound · Claude Code wrote the scripts that build the stage and render the frames. I chose the look and compared the stills against the style reference.',
    'A man beside a boy on a red bicycle'),
  reel: { src: '/reel/reel-720p.mp4', name: 'Roblox game reel', seconds: 43, credit: copy.reelLines.join(' '),
    width: 1280, height: 720 },
} satisfies Record<string, HomeClip>;

/** A series of the older work: its line, the page that holds the rest of it, two clips and, where it has them, its channel's views. */
interface Series {
  name: string;
  line: string;
  href: string;
  clips: (keyof typeof clips)[];
  views?: { number: string; what: string; source: string };
}

export const work = {
  title: 'More work',
  series: [
    { name: 'Pick a Blip', line: 'Animal comedy with the same four characters in every episode', href: '/ai-videos/#pick-a-blip', clips: ['door', 'blip'],
      views: { number: '45.5K', what: 'channel views', source: 'YouTube Studio, Nov\u00a023\u00a0–\u00a0Dec\u00a020,\u00a02026.' } },
    { name: 'Lamplight Pixels', line: 'Pixel-art stories', href: '/lamplight-pixels/', clips: ['pool', 'greenhouse'] },
    { name: 'Claude Code videos', line: 'Short pieces and 3D tests', href: '/ai-videos/', clips: ['slice', 'street'] },
  ] as Series[],
  games: 'Roblox games',
} as const;

/** The home's link preview (scripts/og.mjs draws it); the missing-page answer shares it. */
export const preview = {
  ogImage: picture,
  ogImageAlt: `${headline} views on one episode, in cloth letters on a washing line, beside Mercy, who stands in the lit doorway of her small house at dawn`,
};
