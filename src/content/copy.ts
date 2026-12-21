// The site's fixed wording, typed once. Pages and components read it from here.
export const copy = {
  name: 'Michael Romero (Maykel)',
  roleLine: 'Roblox game developer who makes the videos with AI tools',
  proofLine:
    'Three Roblox projects shipped Oct to Dec 2026: a 49-minigame arcade, a steal-and-hatch game built end to end, and an update for a live game.',
  bonusLine: 'Plus two bonus levels: videos I make with Claude Code, and Lamplight Pixels, my pixel-art Shorts channel.',   // the menu intro's second line
  reelLines: [
    'Narration: my own voice, cloned with ElevenLabs. The reel was cut with AI video tools from my own gameplay footage.',
    'The Office Mayhem shots show the live game my update shipped in.',
  ],
  title: {
    tagline: ['Roblox Game &', 'Content Producer'],   // the line breaks only between these two
    start: 'START',
    skip: 'Skip to menu',
    trailer: 'WATCH TRAILER · 0:43',
    resume: 'Resume (PDF)',
    contact: 'Contact',
  },
  socialLink: { label: 'Social media', href: '/social-media/' },   // shown only once that page is built
  level: {
    badge: 'LEVEL',
    enter: 'ENTER',
    next: 'NEXT LEVEL',
    back: 'BACK TO MENU',
    contact: 'CONTACT ME',
    notFound: 'Level not found',
  },
  // The menu's HUD: real stats only, each one true of the three projects (12-12: "Real stats only").
  hud: [
    { value: '3', label: 'projects live on Roblox' },
    { value: '49', label: 'minigames in one arcade' },
    { value: 'Oct 2026', label: 'first game live' },
  ],
  player: 'Player 1 · from the Philippines · full-time',
  howIWork: {
    ai: 'AI assistants draft and refactor Luau; I own design, integration, debugging, playtesting and QA, and can explain every system I ship.',
    testing: 'I test every build on PC and phone screens.',
    changeNotes: 'I keep clear notes on every change.',   // shown only when inputs.confirmsChangeNotes is true
  },
  cardLabels: {
    status: 'Live on Roblox',   // a plain label: the site links to no game (Maykel, 12-12: "dont add links")
    officeMayhemTitle: 'What I built for the Office Mayhem update',
    thumbnails: 'Made with AI image tools, picked and placed by me',
  },
} as const;
