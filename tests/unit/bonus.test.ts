import { bonus, clipName, lengthLabel } from '../../src/content/bonus';
import { copy } from '../../src/content/copy';

test('the bonus level: its address, labels and dates, as the design words them', () => {
  expect([bonus.path, bonus.badge, bonus.title, bonus.tileLine, bonus.since, bonus.status, bonus.ogTitle]).toEqual([
    '/lamplight-pixels/', 'BONUS LEVEL', 'Lamplight Pixels', 'My pixel-art Shorts channel · since Nov 2026',
    'Since Nov 2026', 'Live on YouTube and Facebook', 'Bonus level: Lamplight Pixels',
  ]);
  expect(copy.bonusLine).toBe('Plus two bonus levels: videos I make with Claude Code, and Lamplight Pixels, my pixel-art Shorts channel.');
});

test('the write-up: four paragraphs of 100 to 200 words, and the description is its first sentence', () => {
  expect(bonus.writeUp).toEqual([
    'Lamplight Pixels is my pixel-art Shorts channel on YouTube and Facebook: cozy rooms built one line at a time, and tiny eerie stories told by lamplight.',
    'I run it like a showrunner: I set the formats and the look, AI agents in OpenMontage write and render each Short to my briefs, and I approve every cut and post it.',
    'The pixel art is drawn in code. The voices come from ElevenLabs, and the music is synthesized in code or licensed from Pixabay.',
    "Here are four of the most-watched, one from each format: a year at a pool where it's always 3 AM, one log read two ways, a greenhouse with no heater, and an ice cream truck at sunset.",
  ]);
  const words = bonus.writeUp.join(' ').split(/\s+/).length;
  expect(words).toBeGreaterThanOrEqual(100);
  expect(words).toBeLessThanOrEqual(200);
  expect(bonus.description).toBe(bonus.writeUp[0]);
  expect(bonus.description.length).toBeLessThanOrEqual(160);
});

test("the process strip: five steps in order, each his or the AI's", () => {
  expect(bonus.process.heading).toBe('HOW A SHORT GETS MADE');
  expect(bonus.process.steps.map(s => [s.label, s.who])).toEqual([
    ['BRIEF', 'ME'], ['SCRIPT', 'AI'], ['PIXEL ART AND SOUND IN CODE', 'AI'], ['REVIEW', 'ME'], ['POST AND TRACK', 'ME'],
  ]);
});

test('the four Shorts: one per format, most-viewed first, with their lengths and dated numbers', () => {
  expect(bonus.shorts.map(s => [s.slug, s.tag, s.title, s.seconds, s.views, s.stat ?? null])).toEqual([
    ['the-pool', 'STAY ONE YEAR', 'The Pool', 76, '1.4K', '68.5% stayed to watch (Nov 2026)'],
    ['one-log', 'COZY OR HORROR?', 'One log, two ways to read it', 67, '1.3K', null],
    ['greenhouse', 'COZY BUILD', 'Build a greenhouse with no heater', 33, '1.2K', null],
    ['ice-cream-truck', 'LIMINAL CLIP', 'The ice cream truck plays its song at sunset.', 12, '1.1K', null],
  ]);
  expect(bonus.shorts.map(s => s.youtubeTitle)).toEqual(['Stay One Year: The Pool',
    'Cozy or Horror? One log, two ways to read it', 'Build a greenhouse with no heater',
    'The ice cream truck plays its song at sunset.']);
  expect(bonus.stats).toBe('28 Shorts since Nov 2026 · views on YouTube, Dec 2026');
});

test('lengths read as m:ss, and each clip is named by its YouTube title and length', () => {
  expect([76, 67, 33, 12, 0, 600].map(lengthLabel)).toEqual(['1:16', '1:07', '0:33', '0:12', '0:00', '10:00']);
  expect(bonus.shorts.map(clipName)).toEqual(['Stay One Year: The Pool (1:16)',
    'Cozy or Horror? One log, two ways to read it (1:07)', 'Build a greenhouse with no heater (0:33)',
    'The ice cream truck plays its song at sunset (0:12)']);
});

test('the two channel buttons go to the channel addresses, exactly', () => {
  expect(bonus.channels).toEqual([
    { label: 'YOUTUBE CHANNEL', href: 'https://www.youtube.com/@lamplightpixels' },
    { label: 'FACEBOOK PAGE', href: 'https://www.facebook.com/lamplightpixels' },
  ]);
});

test('the two alt texts, word for word as signed off with the four frames', () => {
  expect([bonus.stripAlt, bonus.ogImageAlt]).toEqual([
    "Four Lamplight Pixels Shorts side by side: a pool rules sign with rule two scratched out, a split screen of a ranger's cabin and a fire tower at night, a greenhouse in the snow, and an ice cream truck on a street at sunset",
    "Frames from four Lamplight Pixels Shorts: a pool rules sign, a ranger's cabin and a fire tower, a greenhouse in the snow, and an ice cream truck at sunset",
  ]);
});
