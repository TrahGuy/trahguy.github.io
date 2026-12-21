import { bonus } from '../../src/content/bonus';
import { clipName } from '../../src/content/clip';
import { videos } from '../../src/content/videos';

const clips = videos.series.flatMap(s => s.clips);

test("the page's own words: its address, badge, title, counts and labels, as the design words them, and no tools line", () => {
  const { path, badge, title, count, tileLine, ogTitle, description, labels } = videos;
  expect({ path, badge, title, count, tileLine, ogTitle, description, labels }).toEqual({
    path: '/ai-videos/',
    badge: 'BONUS LEVEL 2',
    title: 'Claude Code Videos',
    count: '8 videos · 3 series',
    tileLine: '8 videos · 3 series · made with Claude Code',
    ogTitle: 'Bonus level 2: Claude Code Videos',
    description: 'Videos I make by directing Claude Code: an animated comedy series, story Shorts from my YouTube channel, and 3D stage tests.',
    labels: { watch: 'WATCH', views: 'views', silent: 'NO SOUND' },
  });
  expect(videos.description.length).toBeLessThanOrEqual(160);   // a link preview shows no more
  expect('tools' in videos, 'the tools line came off the page on 12-21').toBe(false);
});

test("the write-up and the six steps, each his or the AI's", () => {
  expect({
    writeUp: videos.writeUp, heading: videos.process.heading, steps: videos.process.steps.map(s => [s.label, s.who]),
  }).toEqual({
    writeUp: [
      "I make videos by directing Claude Code. I write the brief and set the look, it writes and runs the code that draws, animates and assembles each video, and I check every cut and send it back until it's right.",
      'Here are eight videos from three kinds of work: an animated comedy series, story Shorts from my YouTube channel, and my first 3D stage tests.',
    ],
    heading: 'HOW A VIDEO GETS MADE',
    steps: [
      ['Write the brief: the idea, the look, the format', 'ME'],
      ['Write the code that builds the scene and the animation', 'AI'],
      ['Render the frames, voices, captions and sound', 'AI'],
      ['Watch every cut and send back notes', 'ME'],
      ['Fix and render again', 'AI'],
      ['Approve the final cut', 'ME'],
    ],
  });
});

test('three series in order, with their tags, titles and lines', () => {
  expect(videos.series.map(s => ({ id: s.id, tag: s.tag, title: s.title ?? null, lines: s.lines }))).toEqual([
    {
      id: 'pick-a-blip', tag: 'ANIMATED COMEDY SERIES', title: 'Pick a Blip',
      lines: [
        'Short animal comedies for vertical video, with the same four characters in every episode: a fox, an owl, a frog and a snail.',
        "Claude Code renders each episode in code, with 2.5D puppets, lip sync, captions and timed sound effects. I write the briefs, review the timing of each joke and approve the final cut. Pick a Blip recorded 45.5K YouTube views from November 23 through December 20, 2026. Its most watched Short in that period, Never Paint a Fake Door, drew 28.5K views.",
      ],
    },
    {
      id: 'lamplight-pixels', tag: 'STORY SHORTS', title: 'Lamplight Pixels',
      lines: [
        'My pixel-art Shorts channel on YouTube: 28 Shorts since Nov 2026. AI agents write and render each Short to my briefs. The pixel art is drawn in code and the voices are AI-generated. I set the formats and the look and approve every cut.',
      ],
    },
    {
      id: 'stage-tests', tag: '3D STAGE TESTS', title: null,
      lines: [
        'My 3D work is new: these two short tests are from Dec 2026. They show drawn character cards standing on a 3D stage, for an animated story series in progress.',
        'Claude Code wrote the scripts that build the stage, the light and the cast shadows, place the cards and render the frames. I chose the look, compared the stills against the style reference and approved the final cut.',
      ],
    },
  ]);
});

test('the clips, in order: each with its tag, title, length and line, and the two stage tests silent at 24 fps', () => {
  expect(clips.map(c => [c.slug, c.tag ?? null, c.title, c.seconds, c.line ?? null, c.silent ?? false, c.fps ?? 30])).toEqual([
    ['blip-freeze-dance', 'PUZZLE', 'Freeze Dance Detective', 11, 'Who moved? A dance-floor puzzle with a replay.', false, 30],
    ['blip-last-slice', 'GAG', 'The Last Slice', 12, 'All four voices in one kitchen scene.', false, 30],
    ['blip-penguin-impostor', 'PUZZLE', 'The Penguin Impostor', 12, 'One of these penguins is not a penguin.', false, 30],
    ['blip-on-my-way', 'WARM', 'On My Way', 16, 'A snail crosses a room in a thunderstorm.', false, 30],
    ['the-pool', 'STAY ONE YEAR', 'The Pool', 76, null, false, 30],
    ['greenhouse', 'COZY BUILD', 'Build a greenhouse with no heater', 33, null, false, 30],
    ['stage-street', null, 'Street scene', 5, null, true, 24],
    ['stage-opening', null, 'Opening shot', 7, null, true, 24],
  ]);
});

test('each clip is named for its play button and its label: its own title, or its YouTube title, then its length', () => {
  expect(clips.map(clipName)).toEqual([
    'Freeze Dance Detective (0:11)', 'The Last Slice (0:12)', 'The Penguin Impostor (0:12)', 'On My Way (0:16)',
    'Stay One Year: The Pool (1:16)', 'Build a greenhouse with no heater (0:33)',
    'Street scene (0:05)', 'Opening shot (0:07)',
  ]);
});

test("the Lamplight Pixels clips are bonus's own: its numbers, read from one place, and no other clip claims any", () => {
  const lamplight = videos.series[1];
  const short = (slug: string) => bonus.shorts.find(s => s.slug === slug)!;
  expect({
    numbers: lamplight.clips.map(c => [c.slug, c.views ?? null, c.stat ?? null]),
    withNumbers: clips.filter(c => c.views !== undefined || c.stat !== undefined).map(c => c.slug),
    more: lamplight.more,
    sinceWhen: lamplight.lines[0].includes(bonus.stats.split(' · ')[0]),   // "28 Shorts since Nov 2026", as its own page says
  }).toEqual({
    numbers: ['the-pool', 'greenhouse'].map(slug => [slug, short(slug).views, short(slug).stat ?? null]),
    withNumbers: ['the-pool', 'greenhouse'],
    more: { label: 'SEE ALL FOUR', href: '/lamplight-pixels/' },
    sinceWhen: true,
  });
});

test('the two alt texts, word for word as signed off with the four frames', () => {
  expect([videos.stripAlt, videos.ogImageAlt]).toEqual([
    'Four videos made with Claude Code side by side: an owl, a fox and a frog frozen on a dance floor under the words WHO MOVED?, an owl facing a line-up of four penguins, a pool rules sign with rule two scratched out, and a man beside a boy on a red bicycle in a street of houses',
    'Frames from four videos made with Claude Code: three animals frozen on a dance floor, an owl facing four penguins, a pool rules sign, and a man beside a boy on a red bicycle',
  ]);
});

test('eight clips, eight different slugs, and the count says 8 and 3', () => {
  expect([clips.length, new Set(clips.map(c => c.slug)).size, videos.series.length, videos.count])
    .toEqual([8, 8, 3, `${clips.length} videos · ${videos.series.length} series`]);
});
