import { copy } from './copy';

export interface Visit { count: string; metric: string; asOf: string; note?: string }   // asOf: YYYY-MM-DD
// Stills only: no card loop is approved, and one would come back with its width and height.
// caption: shown under the picture, e.g. the date of a test-build capture.
export interface Media { kind: 'still'; file: string; alt: string; caption?: string }
export interface Project {
  slug: 'steal-a-sprout' | 'happy-duck-arcade' | 'office-mayhem';
  title: string;
  when: string;
  writeUp: string[];
  parts?: string[];
  media: Media[];
  visits: Visit | null;
  // files: under src/assets/thumbnails/, each with alt text that reads out the words in the picture.
  thumbnails?: { files: { file: string; alt: string }[]; label: string };
}

// The game page shows these cards in this order: the project he owned most completely comes first.
export const projects: Project[] = [
  {
    slug: 'steal-a-sprout',
    title: 'Steal a Sprout',
    when: 'Oct 2026',
    writeUp: [
      'Steal a Sprout is a steal-and-hatch Roblox game I built end to end. I designed it and took it from the first idea to a live game in October 2026.',
      'Players sneak up on sleeping guardians, steal their pods and escape when the guardians wake and give chase. Back on their plots, the stolen sprouts hatch into pets that earn income. Around that loop I built biomes, a day/night cycle, an obby, a reward spin wheel, a shop, an index and player tools.',
      "I also recorded and edited the gameplay into short TikTok-style videos, and made the game's thumbnails with AI image tools. The game is live on Roblox.",
    ],
    // Signed off by Maykel on 12-11 ("Use all your picks"): frames 432, 648 and 840 of his own footage.
    media: [
      { kind: 'still', file: 'steal-a-sprout-01.jpg', alt: 'My avatar mid-escape in front of the brick guardian that chases it across the sand' },
      { kind: 'still', file: 'steal-a-sprout-02.jpg', alt: 'My avatar on a checkpoint pad in the Mushroom Springs obby, with floating islands above' },
      { kind: 'still', file: 'steal-a-sprout-03.jpg', alt: 'The prize wheel, with pods, speed boosts, cash, income and training prizes' },
    ],
    visits: null,
    // His pick of the AI-made thumbnails (12-11); the label is his own wording and shows with them.
    thumbnails: {
      files: [
        { file: 'sprout-thumb-01.jpg', alt: 'Thumbnail with the words Steal and Run: an avatar runs off with a pod while a leafy guardian follows' },
        { file: 'sprout-thumb-02.jpg', alt: 'Thumbnail with the words Beat the Obby: an avatar leaps between floating grass islands' },
        { file: 'sprout-thumb-03.jpg', alt: 'Thumbnail with the words Collect Them All: an avatar shows off creature cards from Rare to Mythic' },
        { file: 'sprout-thumb-04.jpg', alt: 'Thumbnail with the words You, Rain Egg, $85,000/s: an avatar flees a storm guardian with a stolen egg' },
      ],
      label: copy.cardLabels.thumbnails,
    },
  },
  {
    slug: 'happy-duck-arcade',
    title: 'Happy Duck Arcade',
    when: 'Nov to Dec 2026',
    writeUp: [
      'Happy Duck Arcade is a Roblox arcade hub I built from November to December 2026. The challenge was scope: one hall with 49 minigame cabinets, and every game feeding the same tickets and rewards.',
      'Players choose a cabinet, play games such as Slide Run, High Dive, Hoop Shot, Skee Roll and Mini Golf, and earn tickets on shared results cards with scores, bests and stars. Around the games I added the reward loop: a prize counter, pets, daily rewards, quests and a Golden Hour double-ticket bonus.',
      'I tested every game on PC and on two phone profiles, a Samsung A06 and an iPhone 14, and published regular updates. The arcade is live on Roblox.',
    ],
    // Signed off by Maykel on 12-11: PC captures from 27 Nov 2026. Mini Golf leads, so the two wider stills share a row.
    media: [
      { kind: 'still', file: 'happy-duck-arcade-02.jpg', alt: 'Mini Golf: hole 1 of 3, The Hill, with the ball on a neon green and the Putt button' },
      { kind: 'still', file: 'happy-duck-arcade-01.jpg', alt: 'Hoop Shot: a glowing hoop, the power bar and the aim slider, with the tip to shoot in the green' },
      { kind: 'still', file: 'happy-duck-arcade-03.jpg', alt: 'Slide Run: my avatar slides down a neon track through coins, just after a gate' },
    ],
    visits: null,
  },
  {
    slug: 'office-mayhem',
    title: copy.cardLabels.officeMayhemTitle,
    when: 'Oct to Nov 2026',
    writeUp: [
      '+1 Yeet the Computer is a live Roblox game with real players. Office Mayhem was an update for it, live since 28 Oct 2026. Other people worked on the update too, so this card covers only the parts I built, working in Team Create from October to November 2026:',
      'Because the game was already live, each change reached real players, so I tested my parts on PC and phone screens before they went out.',
    ],
    parts: [
      'The rebuilt shop, the 25-computer backpack and the rebirth panel',
      'The phone HUD and the restyled daily and playtime rewards',
      "The Intern-to-CEO rank titles above players' heads, tied to rebirths",
      'The gym makeover',
    ],
    // Signed off by Maykel on 12-11 ("Use c1, c2, c4"): captures from the final test pass, before the 28 Oct launch.
    media: [
      { kind: 'still', file: 'office-mayhem-01.jpg', alt: 'The rebuilt shop on PC: Packs, Passes and Boosts tabs above income and power packs', caption: 'Final test build, 24 Oct 2026' },
      { kind: 'still', file: 'office-mayhem-02.jpg', alt: 'The rebirth panel on a phone, moving the rank from Intern to Temp, with the Rebirth Now button', caption: 'Final test build, 24 Oct 2026' },
      { kind: 'still', file: 'office-mayhem-03.jpg', alt: 'The restyled playtime rewards on a phone, from the first tier up to the 120-minute mega reward', caption: 'Final test build, 24 Oct 2026' },
    ],
    visits: null,
  },
];
