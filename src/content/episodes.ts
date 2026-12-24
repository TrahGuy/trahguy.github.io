// Kaya Pala Street: the opening's words, the trailer and the episodes, in street order. To add an episode, add one entry
// here and its three files in public/episodes/ (<slug>.mp4, <slug>.en.vtt, <slug>.webp): the street grows by one place.
// The words come from Maykel's approved copy (23 Dec 2026).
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
  line: 'I direct, AI builds, and the same characters come back in every episode.',
  trailer: 'Play the trailer',
  trailerSeconds: 30,
  write: 'Write to me',
  alt: 'Tito Baloy, a big man with a thick moustache and a gold tooth, boasts with one finger up outside a store at night. The boy beside him, Isko, frowns and looks away.',
  // The moving scene, laid over the still once the page has loaded (src/scripts/opening.ts). A silent loop. The stills
  // (public/street/opening.webp and opening-phone.webp) are its own first frame, so nothing jumps when it starts.
  scene: { wide: '/street/opening.mp4', phone: '/street/opening-phone.mp4' },
  pause: 'Pause the moving picture',
} as const;

export const show = {
  name: 'Kaya Pala,',
  starring: 'starring Tito Baloy',
  meaning: 'Kaya pala means: so that’s why!',
  about: 'Tito Baloy is wrong about everything. A calm narrator sets him right, and you learn something true in about a minute.',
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
