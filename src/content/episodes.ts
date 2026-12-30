// The opening's words, Mercy's episode, and Kaya Pala Street: its trailer and its episodes, in street order. To add an
// episode to the street, add one entry here and its three files in public/episodes/ (<slug>.mp4, <slug>.en.vtt,
// <slug>.webp): the street grows by one place. The words come from Maykel's approved copy (23 and 29 Dec 2026).
import { before, time } from './growth';

export interface Episode {
  slug: string;      // its files: /episodes/<slug>.mp4, .en.vtt (English subtitles) and .webp (poster)
  sign: string;      // the sign over its door
  title: string;     // the English title
  tagalog: string;   // the Tagalog title, small below
  line: string;      // what it teaches
  seconds: number;
  glow: string;      // the colour of its light
  alt: string;       // what the poster shows
}

export const opening = {
  role: 'AI Animation Producer',
  line: 'I direct, AI builds, and millions watch.',
  counts: 'views on one episode',
  proof: `in ${time}, with no ads, on a page that had ${before} followers`,
  watch: 'Watch the episode',
  write: 'Write to me',
  door: 'A small house at dawn, with a tin roof, a blue bucket at the water pump and a light behind its open door',
  mercy: 'Mercy, in a blue flowered dress with a measuring tape around her neck, stands in the doorway and looks up at you',
} as const;

// The show the number belongs to. The first screen names it and links its page, and so does the contact (home.ts).
export const purok = { name: 'Sa Purok Namin', page: 'https://www.facebook.com/sapuroknamin' } as const;

// The first episode of Sa Purok Namin. Its files: public/purok/mercy.mp4, mercy.en.vtt (English subtitles) and mercy.webp
// (poster).
export const mercy = {
  slug: 'mercy',
  name: 'Sa Purok Namin: Someone Comes Home to Mercy',
  seconds: 166,
  credit: 'In Tagalog with English subtitles. The voices are AI voices. I directed it and approved the final cut.',
} as const;

export const show = {
  name: 'Kaya Pala,',
  starring: 'starring Tito Baloy',
  meaning: 'Kaya pala means: so that’s why!',
  about: 'Tito Baloy is wrong about everything. A calm narrator sets him right, and you learn something true in about a minute.',
  same: 'The same characters come back in every episode.',
  trailer: 'Play the trailer',
  trailerSeconds: 30,
  skip: 'Skip the street',
  credit: 'In Tagalog with English subtitles. The voices are AI voices. I directed it and approved the final cut.',
} as const;

export const episodes: Episode[] = [
  { slug: 'beach', sign: 'Beach', title: 'I’m Stronger Than the Sea!', tagalog: 'Mas malakas ako sa dagat!',
    line: 'What to do when a rip current pulls you out.', seconds: 60, glow: '#35d6cf',
    alt: 'Tito Baloy points at the sky on a sunny beach while Isko looks at him sideways' },
  { slug: 'elevator', sign: 'Elevator', title: 'We’re Running Out of Air!', tagalog: 'Mauubusan tayo ng hangin!',
    line: 'What to do when you’re stuck in an elevator.', seconds: 61, glow: '#ffb84d',
    alt: 'Tito Baloy panics in a dark elevator, his hair on end, while Isko pinches his nose' },
  { slug: 'jeepney', sign: 'Jeepney', title: 'Somebody Pushed Me!', tagalog: 'May tumulak sa’kin!',
    line: 'Why you fall forward when the driver brakes.', seconds: 74, glow: '#ff5a6e',
    alt: 'Tito Baloy stands on the street with a fried egg on his face and one egg left in his tray, beside Isko' },
  { slug: 'quicksand', sign: 'Quicksand', title: 'Pull Me Out!', tagalog: 'Hilahin mo ’ko!',
    line: 'How to get out of quicksand.', seconds: 60, glow: '#9bd44a',
    alt: 'Tito Baloy, waist-deep in quicksand, shouts while Isko watches from the bank' },
  { slug: 'videoke', sign: 'Videoke', title: 'I Have the Voice of an Angel!', tagalog: 'Boses anghel ako!',
    line: 'Why your voice sounds different in a recording.', seconds: 83, glow: '#c084ff',
    alt: 'Tito Baloy sings into a microphone outside a store at night while Isko leans away and squints' },
  { slug: 'desert', sign: 'Desert', title: 'We’re in the Sahara!', tagalog: 'Nasa Sahara na tayo!',
    line: 'How leaves in a plastic bag give you a little water.', seconds: 61, glow: '#ff8f3f',
    alt: 'Tito Baloy throws his arms up and sweats among sand dunes while Isko looks at him' },
];
