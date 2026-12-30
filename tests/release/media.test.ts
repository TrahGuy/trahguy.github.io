import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import sharp from 'sharp';
import { bonus } from '../../src/content/bonus';
import { episodes, mercy, show } from '../../src/content/episodes';
import { clips, preview } from '../../src/content/home';
import { inputs } from '../../src/content/inputs';
import { projects, type Media } from '../../src/content/projects';
import { videos as bonus2 } from '../../src/content/videos';
import { CUE_FILE, CUES } from '../../src/scripts/sound-core';
import { bySlug, committableFiles, existsExactCase, FONT_SHA256, sortForMetadata, unexpectedTags } from './helpers';

const sha256 = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

/** The top-level MP4 boxes in file order: a 4-byte big-endian size, then a 4-byte type; size 1 = a 64-bit size follows. */
function topLevelAtoms(file: string): string[] {
  const size = statSync(file).size;
  const fd = openSync(file, 'r');
  const head = Buffer.alloc(16);
  const atoms: string[] = [];
  try {
    for (let pos = 0; pos + 8 <= size;) {
      head.fill(0);
      readSync(fd, head, 0, 16, pos);
      let len = head.readUInt32BE(0);
      if (len === 1) len = Number(head.readBigUInt64BE(8));
      else if (len === 0) len = size - pos;   // the last box runs to the end of the file
      if (len < 8) throw new Error(`bad box size ${len} at byte ${pos} of ${file}`);
      atoms.push(head.toString('latin1', 4, 8));
      pos += len;
    }
  } finally {
    closeSync(fd);
  }
  return atoms;
}

/** What ffprobe says of a file: `acodec` is null when it has no audio stream, and `fps` is its average frame rate. */
interface Probe { width: number; height: number; vcodec: string; acodec: string | null; duration: number; fps: number }

function ffprobe(file: string): Probe {
  const out = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file],
    { encoding: 'utf8' }));
  const video = out.streams.find((s: { codec_type: string }) => s.codec_type === 'video');
  const audio = out.streams.find((s: { codec_type: string }) => s.codec_type === 'audio');
  const [frames, perSeconds] = String(video.avg_frame_rate).split('/').map(Number);   // "30/1"
  return {
    width: video.width, height: video.height, vcodec: video.codec_name,
    acodec: audio ? audio.codec_name : null, duration: Number(out.format.duration), fps: frames / perSeconds,
  };
}

async function dims(file: string): Promise<[number, number]> {
  const m = await sharp(file).metadata();
  return [m.width, m.height];
}

test('reel copy is a small 720p faststart MP4', () => {
  const f = 'public/reel/reel-720p.mp4', p = ffprobe(f), atoms = topLevelAtoms(f);
  expect(statSync(f).size).toBeLessThanOrEqual(10_000_000);
  expect([p.width, p.height, p.vcodec, p.acodec]).toEqual([1280, 720, 'h264', 'aac']);
  expect(p.duration).toBeGreaterThan(42.8); expect(p.duration).toBeLessThan(43.1);
  expect(atoms).toContain('moov');
  expect(atoms.indexOf('moov')).toBeLessThan(atoms.indexOf('mdat'));
});

test('the reel poster has the right size', async () => {
  expect(await dims('public/reel/reel-poster.webp')).toEqual([1280, 720]);
});

// The Pool's cap is Maykel's exception of 12-12: under 10 MB its tile dither smooths away.
const clipCap = (slug: string) => (slug === 'the-pool' ? 18_000_000 : 10_000_000);

test('each Short is a 540 × 960 faststart MP4 within its cap, as long as its label says', () => {
  for (const s of bonus.shorts) {
    const f = `public/shorts/${s.slug}.mp4`, p = ffprobe(f), atoms = topLevelAtoms(f);
    expect(statSync(f).size, f).toBeLessThanOrEqual(clipCap(s.slug));
    expect([p.width, p.height, p.vcodec, p.acodec], f).toEqual([540, 960, 'h264', 'aac']);
    expect(p.duration, f).toBeGreaterThan(s.seconds - 0.1);
    expect(p.duration, f).toBeLessThan(s.seconds + 1);
    expect(atoms.indexOf('moov'), f).toBeGreaterThanOrEqual(0);
    expect(atoms.indexOf('moov'), f).toBeLessThan(atoms.indexOf('mdat'));
  }
});

test('each poster is a 540 × 960 WebP of 60,000 B or less, and each master is the full 1080 × 1920 frame', async () => {
  for (const s of bonus.shorts) {
    const f = `public/shorts/${s.slug}.webp`;
    expect([(await sharp(f).metadata()).format, ...(await dims(f))], f).toEqual(['webp', 540, 960]);
    expect(statSync(f).size, f).toBeLessThanOrEqual(60_000);
    expect(await dims(`src/og-source/lamplight-pixels/${s.slug}.png`), s.slug).toEqual([1080, 1920]);
  }
});

test('the menu strip: the four frames side by side, at most 1600 px wide, and its alt texts say what they show', async () => {
  const [w, h] = await dims('src/assets/cards/lamplight-pixels/strip.png');
  expect(w).toBeLessThanOrEqual(1600);
  expect(w / h).toBeGreaterThan(2);
  for (const alt of [bonus.stripAlt, bonus.ogImageAlt]) expect(alt.split(' ').length, alt).toBeGreaterThanOrEqual(5);
});

// Bonus level 2's own clips: the ones that aren't Lamplight Pixels Shorts, which the tests above already cover.
const newClips = bonus2.series.flatMap(s => s.clips).filter(c => !bonus.shorts.some(s => s.slug === c.slug));

test('each new clip is a 540 × 960 faststart H.264 MP4 of 10,000,000 B or less, as long as its label says, at its own frame rate', () => {
  expect(newClips).toHaveLength(6);
  for (const c of newClips) {
    const f = `public/shorts/${c.slug}.mp4`, p = ffprobe(f), atoms = topLevelAtoms(f);
    expect(statSync(f).size, f).toBeLessThanOrEqual(10_000_000);
    expect([p.width, p.height, p.vcodec], f).toEqual([540, 960, 'h264']);
    expect(p.acodec, f).toBe(c.silent ? null : 'aac');   // no audio stream only where the content says so
    expect(p.fps, f).toBe(c.fps ?? 30);
    expect(p.duration, f).toBeGreaterThan(c.seconds - 0.1);
    expect(p.duration, f).toBeLessThan(c.seconds + 1);
    expect(atoms.indexOf('moov'), f).toBeGreaterThanOrEqual(0);
    expect(atoms.indexOf('moov'), f).toBeLessThan(atoms.indexOf('mdat'));
  }
});

test('each new poster is a 540 × 960 WebP of 36,000 B or less, and each new master is the full 1080 × 1920 frame', async () => {
  expect(newClips).toHaveLength(6);
  for (const c of newClips) {
    const f = `public/shorts/${c.slug}.webp`;
    expect([(await sharp(f).metadata()).format, ...(await dims(f))], f).toEqual(['webp', 540, 960]);
    expect(statSync(f).size, f).toBeLessThanOrEqual(36_000);
    expect(await dims(`src/og-source/ai-videos/${c.slug}.png`), c.slug).toEqual([1080, 1920]);
  }
});

// The home's own clip and pictures (22 Dec 2026): the top Pick a Blip Short as he uploaded it, its poster, and two
// pixel-art stills, each kept pixel for pixel.
test("the home's new clip: the top Pick a Blip Short, a 9:16 faststart H.264 MP4 with sound, as long as its label says", () => {
  const f = 'public/shorts/blip-fake-door.mp4', p = ffprobe(f), atoms = topLevelAtoms(f);
  expect(statSync(f).size).toBeLessThanOrEqual(10_000_000);
  expect([p.width / p.height, p.vcodec, p.acodec]).toEqual([9 / 16, 'h264', 'aac']);
  expect(p.duration).toBeGreaterThan(clips.door.seconds - 0.1);
  expect(p.duration).toBeLessThan(clips.door.seconds + 1);
  expect(atoms.indexOf('moov')).toBeGreaterThanOrEqual(0);
  expect(atoms.indexOf('moov')).toBeLessThan(atoms.indexOf('mdat'));
});

test("its poster is a 540 × 960 WebP of 36,000 B or less from the full 1080 × 1920 frame; the home's stills are 540 × 960 WebPs", async () => {
  const poster = 'public/shorts/blip-fake-door.webp';
  expect([(await sharp(poster).metadata()).format, ...(await dims(poster))]).toEqual(['webp', 540, 960]);
  expect(statSync(poster).size).toBeLessThanOrEqual(36_000);
  expect(await dims('src/og-source/ai-videos/blip-fake-door.png')).toEqual([1080, 1920]);
  for (const f of ['public/home/sunset.webp', 'public/home/sunset-phone.webp', 'public/home/pool.webp'])
    expect([(await sharp(f).metadata()).format, ...(await dims(f))], f).toEqual(['webp', 540, 960]);
  expect(await dims('public/home/pool-small.webp')).toEqual([360, 640]);   // the same still, small, for its tile
});

// Kaya Pala Street (tier 5): the episodes, their subtitles and posters, the slider's pair, the opening and his photo.
/** The cues of a .vtt: when each starts and ends, in seconds, its settings and its words. */
const cuesOf = (file: string) => [...readFileSync(file, 'utf8').replace(/\r/g, '').matchAll(/^([\d:.]+) --> ([\d:.]+)(.*)\n((?:.+\n?)+)/gm)]
  .map(([, from, to, settings, words]) => ({ from: clock(from), to: clock(to), settings: settings.trim(), words: words.trim() }));
const clock = (t: string) => t.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);

test('each episode is a 720 × 1280 faststart H.264 MP4 with sound, 15,000,000 B or less, as long as its label says', () => {
  expect(episodes).toHaveLength(6);
  for (const e of [...episodes, { slug: 'trailer', seconds: show.trailerSeconds }]) {
    const f = `public/episodes/${e.slug}.mp4`, p = ffprobe(f), atoms = topLevelAtoms(f);
    expect(statSync(f).size, f).toBeLessThanOrEqual(15_000_000);
    expect([p.width, p.height, p.vcodec, p.acodec], f).toEqual([720, 1280, 'h264', 'aac']);
    expect(Math.round(p.duration), f).toBe(e.seconds);
    expect(atoms.indexOf('moov'), f).toBeGreaterThanOrEqual(0);
    expect(atoms.indexOf('moov'), f).toBeLessThan(atoms.indexOf('mdat'));
  }
});

test('each episode has English subtitles: in order, inside the video, never two at once, and low in the picture', () => {
  for (const video of [...episodes.map(e => `episodes/${e.slug}`), 'episodes/trailer', `purok/${mercy.slug}`]) {
    const f = `public/${video}.en.vtt`, cues = cuesOf(f), { duration } = ffprobe(`public/${video}.mp4`);
    expect(readFileSync(f, 'utf8').startsWith('WEBVTT'), f).toBe(true);
    expect(cues.length, f).toBeGreaterThan(5);
    cues.forEach((c, i) => {
      expect(c.from, `${f}: ${c.words}`).toBeGreaterThanOrEqual(i ? cues[i - 1].to : 0);
      expect(c.to, `${f}: ${c.words}`).toBeGreaterThan(c.from);
      expect(c.settings, `${f}: ${c.words}`).toContain('line:80%');   // clear of the Tagalog captions in the picture
      expect(c.words.replace(/\s+/g, ' ').length / (c.to - c.from), `${f}: time to read ${c.words}`).toBeLessThanOrEqual(24);   // letters a second
      for (const line of c.words.split('\n')) expect(line.length, `${f}: ${line}`).toBeLessThanOrEqual(34);
    });
    expect(cues.at(-1)!.to, f).toBeLessThanOrEqual(duration + 0.05);
  }
});

test("Mercy's subtitles also translate the message on Aling Puring's phone, both times the film shows it", () => {
  const message = cuesOf(`public/purok/${mercy.slug}.en.vtt`).filter(c => /to your wife/.test(c.words));
  expect(message.map(c => c.words.replace('\n', ' '))).toEqual(Array(2).fill('"Tonyo, a man comes home to your wife."'));
  [[45.46, 48.04], [104.46, 107.04]].forEach(([from, to], i) => {   // while the phone is in the picture
    expect(message[i].from).toBeGreaterThanOrEqual(from);
    expect(message[i].to).toBeLessThanOrEqual(to);
  });
});

test('the episode posters, the slider pair and his photo have their sizes', async () => {
  for (const slug of [...episodes.map(e => e.slug), 'trailer']) {
    const f = `public/episodes/${slug}.webp`;
    expect([(await sharp(f).metadata()).format, ...(await dims(f))], f).toEqual(['webp', 720, 1280]);
    expect(statSync(f).size, f).toBeLessThanOrEqual(100_000);
  }
  for (const f of ['public/making/draft.webp', 'public/making/final.webp']) {
    expect([(await sharp(f).metadata()).format, ...(await dims(f))], f).toEqual(['webp', 1080, 1920]);
    expect(statSync(f).size, f).toBeLessThanOrEqual(350_000);
  }
  expect(await dims('public/home/photo.webp')).toEqual([560, 700]);
  expect(statSync('public/home/photo.webp').size).toBeLessThanOrEqual(60_000);
});

test("Mercy's episode is a 720 × 1280 faststart H.264 MP4 with sound, 40,000,000 B or less, as long as its label says, and its poster fits it", async () => {
  const f = `public/purok/${mercy.slug}.mp4`, p = ffprobe(f), atoms = topLevelAtoms(f), poster = `public/purok/${mercy.slug}.webp`;
  expect(statSync(f).size).toBeLessThanOrEqual(40_000_000);   // GitHub refuses a file of 100 MB, and warns from 50
  expect([p.width, p.height, p.vcodec, p.acodec]).toEqual([720, 1280, 'h264', 'aac']);
  expect(Math.round(p.duration)).toBe(mercy.seconds);
  expect(atoms.indexOf('moov')).toBeGreaterThanOrEqual(0);
  expect(atoms.indexOf('moov')).toBeLessThan(atoms.indexOf('mdat'));
  expect([(await sharp(poster).metadata()).format, ...(await dims(poster))]).toEqual(['webp', 720, 1280]);
  expect(statSync(poster).size).toBeLessThanOrEqual(60_000);
});

test('the second strip: four frames side by side, at most 1600 px wide, and its alt texts say what they show', async () => {
  const [w, h] = await dims('src/assets/cards/ai-videos/strip.png');
  expect(w).toBeLessThanOrEqual(1600);
  expect(w / h).toBeGreaterThan(2);
  for (const alt of [bonus2.stripAlt, bonus2.ogImageAlt]) expect(alt.split(' ').length, alt).toBeGreaterThanOrEqual(5);
});

test("the home's link preview: 1200 × 630, 300,000 B or less, in daylight", async () => {
  const f = `public${preview.ogImage}`;
  expect(await dims(f), f).toEqual([1200, 630]);
  expect(statSync(f).size, f).toBeLessThanOrEqual(300_000);
  const sky = await sharp(await sharp(f).extract({ left: 1160, top: 0, width: 40, height: 40 }).png().toBuffer()).greyscale().stats();
  expect(sky.channels[0].mean, f).toBeGreaterThan(120);
});

test("the home's two previews before it stay served, because links shared then still show them: 1200 × 630, dark behind the name", async () => {
  for (const f of ['public/og/kaya-pala-street.jpg', 'public/og/michael-romero-video-producer.jpg']) {
    expect(await dims(f), f).toEqual([1200, 630]);
    expect(statSync(f).size, f).toBeLessThanOrEqual(300_000);
    const corner = await sharp(await sharp(f).extract({ left: 0, top: 0, width: 40, height: 40 }).png().toBuffer()).greyscale().stats();
    expect(corner.channels[0].mean, f).toBeLessThan(40);
  }
});

// home.jpg, the home's preview until 22 Dec 2026, stays served: links shared before then still show it.
test('the other link previews: 1200 × 630, 300,000 B or less, framed on the sky', async () => {
  for (const name of ['home', 'steal-a-sprout', 'happy-duck-arcade', 'office-mayhem-update', 'lamplight-pixels', 'ai-videos']) {
    const f = `public/og/${name}.jpg`;
    expect(await dims(f), f).toEqual([1200, 630]);
    expect(statSync(f).size, f).toBeLessThanOrEqual(300_000);
    const corner = await sharp(f).extract({ left: 0, top: 0, width: 1, height: 1 }).raw().toBuffer();
    [0x86, 0xdc, 0xff].forEach((want, i) => expect(Math.abs(corner[i] - want), `${f} corner`).toBeLessThanOrEqual(24));
  }
});

/** What a PDF still says about its making beyond Title and Author: Info keys, catalog XMP, document XMP fields. */
function pdfMetadataProblems(pdf: string): string[] {
  const problems: string[] = [];
  // Both kept keys must be readable as plain bytes, so a compressed Info dictionary can't hide the others.
  if (!pdf.includes('/Title') || !pdf.includes('/Author')) problems.push('Title or Author not readable');
  for (const key of ['/Subject', '/Keywords', '/Creator', '/Producer', '/CreationDate', '/ModDate'])
    if (pdf.includes(key)) problems.push(key);
  const at = pdf.search(/\/Type\s*\/Catalog/);
  if (at < 0) problems.push('catalog not readable');
  else if (pdf.slice(pdf.lastIndexOf(' obj', at), pdf.indexOf('endobj', at)).includes('/Metadata'))
    problems.push('document XMP (catalog /Metadata)');
  // Word gives each embedded font an XMP rights flag; any XMP left must carry no document properties.
  for (const packet of pdf.match(/<\?xpacket begin=[\s\S]*?<\?xpacket end=[^>]*>/g) ?? [])
    if (/dc:|xmp:(?:Create|Modify|Metadata)Date|xmp:CreatorTool|pdf:|xmpMM:|photoshop:|exif:/.test(packet))
      problems.push('XMP with document properties');
  return problems;
}

test('the resume PDF keeps only its Title and Author', () => {   // Review Focus 2, for the PDF
  const pdf = readFileSync('public/resume/Michael-Romero-Resume.pdf').toString('latin1');
  expect(pdf.startsWith('%PDF-')).toBe(true);
  expect(pdfMetadataProblems(pdf)).toEqual([]);
  // The Info dictionary's own values: the bookmarks have a /Title each too.
  const id = pdf.match(/\/Info\s+(\d+)\s+0\s+R/)![1];
  const info = pdf.match(new RegExp(`[\\r\\n]${id} 0 obj([\\s\\S]*?)endobj`))![1];
  const fields = [...info.matchAll(/\/(\w+)\s*\(((?:[^()\\]|\\[\s\S]|\([^()]*\))*)\)/g)].map(m => [m[1], pdfLiteral(m[2])]);
  expect(fields).toEqual([['Title', 'Michael Romero - Resume'], ['Author', 'Michael Romero']]);
});

test('the metadata guard sorts files by what it must do with them, whatever the case of the extension', () => {
  expect(sortForMetadata([
    'src/assets/about/IMG_1234.HEIC', 'src/assets/about/raw.dng', 'scan.TIFF', 'notes/clip.MOV', 'a.heif', 'b.tif',
    'public/og/home.jpg', 'src/assets/about/PHOTO.JPG', 'x.jpeg', 'y.PNG', 'z.webp', 'w.avif', 'anim.GIF',
    'public/reel/reel-720p.mp4', 'CLIP.MP4',
    'README.md', 'src/pages/index.astro', 'public/favicon.svg', 'Makefile',
    'sfx/jingle-take1.WAV', 'c.aif', 'd.AIFF',
    'public/sound/click.mp3', 'e.OGG', 'f.oga', 'g.opus', 'h.m4a', 'i.aac', 'j.FLAC',
    'src/assets/fonts/LuckiestGuy-Regular.ttf', 'k.OTF', 'l.woff', 'm.woff2', 'public/fonts/OFL-FredokaOne.txt',
  ])).toEqual({
    refused: ['src/assets/about/IMG_1234.HEIC', 'src/assets/about/raw.dng', 'scan.TIFF', 'notes/clip.MOV', 'a.heif', 'b.tif',
      'sfx/jingle-take1.WAV', 'c.aif', 'd.AIFF'],
    images: ['public/og/home.jpg', 'src/assets/about/PHOTO.JPG', 'x.jpeg', 'y.PNG', 'z.webp', 'w.avif', 'anim.GIF'],
    videos: ['public/reel/reel-720p.mp4', 'CLIP.MP4'],
    audio: ['public/sound/click.mp3', 'e.OGG', 'f.oga', 'g.opus', 'h.m4a', 'i.aac', 'j.FLAC'],
    fonts: ['src/assets/fonts/LuckiestGuy-Regular.ttf', 'k.OTF', 'l.woff', 'm.woff2'],
  });
});

test('a video may carry only its encoder and handler names, plus the MP4 type and language defaults', () => {
  const reel = {   // ffprobe's tags for the reel as committed
    format: { tags: { major_brand: 'isom', minor_version: '512', compatible_brands: 'isomiso2avc1mp41', encoder: 'Lavf63.1.100' } },
    streams: [{ tags: { language: 'und', handler_name: 'VideoHandler', encoder: 'Lavc63.1.100 libx264' } },
      { tags: { language: 'und', handler_name: 'SoundHandler' } }],
  };
  expect(unexpectedTags(reel)).toEqual([]);
  const phone = {   // what a phone video brings: when, where and on what it was shot (values made up)
    format: { tags: { major_brand: 'qt  ', creation_time: '2026-01-01T00:00:00Z', 'com.apple.quicktime.location.ISO6709': '+00.0000+000.0000/', 'com.apple.quicktime.make': 'Phone' } },
    streams: [{ tags: { handler_name: 'Core Media Video', creation_time: '2026-01-01T00:00:00Z' } }],
  };
  expect(unexpectedTags(phone)).toEqual(['creation_time', 'com.apple.quicktime.location.ISO6709', 'com.apple.quicktime.make', 'creation_time']);
});

test('nothing a commit would take carries metadata about where or how it was made', async () => {   // Review Focus 2
  const { refused, images, videos, audio, fonts } = sortForMetadata(committableFiles().filter(f => existsSync(f)));
  expect(refused, 'phone and camera originals, and raw sound renders, which the site never serves').toEqual([]);
  // The scan must see the files it guards, or it passes on nothing.
  expect(images).toEqual(expect.arrayContaining(['public/og/home.jpg', 'public/reel/reel-poster.webp',
    'src/assets/cards/steal-a-sprout/steal-a-sprout-01.jpg', 'src/assets/thumbnails/sprout-thumb-01.jpg',
    'src/assets/about/photo.jpg', 'public/shorts/the-pool.webp', 'src/assets/cards/lamplight-pixels/strip.png',
    'src/og-source/lamplight-pixels/the-pool.png', 'public/shorts/blip-last-slice.webp',
    'src/assets/cards/ai-videos/strip.png', 'src/og-source/ai-videos/blip-last-slice.png']));
  // A colour profile can name the device or app that made a picture, so none may stay: strip-image.mjs converts the
  // pixels to sRGB and writes no profile.
  for (const f of images) {
    const m = await sharp(f).metadata();
    expect([f, m.exif, m.xmp, m.iptc, m.icc]).toEqual([f, undefined, undefined, undefined, undefined]);
  }
  expect(videos).toContain('public/reel/reel-720p.mp4');
  expect(videos).toContain('public/shorts/the-pool.mp4');
  expect(videos).toContain('public/shorts/stage-street.mp4');
  expect(videos).toEqual(expect.arrayContaining(['public/purok/mercy.mp4', 'public/episodes/trailer.mp4', 'public/episodes/beach.mp4']));
  expect(images).toEqual(expect.arrayContaining(['public/home/photo.webp', 'public/episodes/beach.webp', 'public/making/final.webp']));
  for (const f of videos) {
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format_tags:stream_tags', '-of', 'json', f],
      { encoding: 'utf8' }));
    expect([f, unexpectedTags(probe)]).toEqual([f, []]);
  }
  // Fonts ship unmodified, so each must be byte-identical to one of the two Roblox copies.
  expect(fonts).toEqual(expect.arrayContaining(['src/assets/fonts/LuckiestGuy-Regular.ttf', 'src/assets/fonts/FredokaOne-Regular.ttf']));
  for (const f of fonts) expect([f, Object.values(FONT_SHA256).includes(sha256(f))]).toEqual([f, true]);
  expect(audio).toEqual(expect.arrayContaining(CUES.map(c => `public${CUE_FILE[c]}`)));   // the five game sounds
  for (const f of audio) {
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format_tags:stream_tags', '-of', 'json', f],
      { encoding: 'utf8' }));
    expect([f, unexpectedTags(probe)]).toEqual([f, []]);
  }
});

test('his photo is an sRGB JPEG, 960 × 1200, with no colour profile left in it (12-12)', async () => {
  const f = 'src/assets/about/photo.jpg';
  expect(existsExactCase(f), f).toBe(true);
  const m = await sharp(f).metadata();
  expect([m.format, m.width, m.height, m.space, m.hasProfile, m.icc]).toEqual(['jpeg', 960, 1200, 'srgb', false, undefined]);
});

/** A still lives under src/assets/cards/<slug>/, exact case included. */
function mediaPathExists(slug: string, m: Media): boolean {
  return existsExactCase(`src/assets/cards/${slug}/${m.file}`);
}

test('cards carry their signed-off media', () => {
  for (const s of ['steal-a-sprout', 'happy-duck-arcade']) expect(bySlug(s).media.length).toBeGreaterThanOrEqual(1);
  const thumbs = bySlug('steal-a-sprout').thumbnails;
  expect(thumbs?.label).toBe('Made with AI image tools, picked and placed by me');
  expect(thumbs?.files.length).toBeGreaterThanOrEqual(1);   // the label never shows without a picture
  for (const p of projects) for (const m of p.media) expect(mediaPathExists(p.slug, m), `${p.slug}: ${m.file}`).toBe(true);
  for (const t of thumbs?.files ?? []) expect(existsExactCase(`src/assets/thumbnails/${t.file}`), t.file).toBe(true);
});

test('card stills and thumbnails are at most 1600 px wide, and every picture says what it shows', async () => {
  const files = sortForMetadata(committableFiles()).images.filter(f => /^src\/assets\/(cards|thumbnails)\//.test(f));
  expect(files.length).toBeGreaterThanOrEqual(1);
  for (const f of files) expect((await dims(f))[0], f).toBeLessThanOrEqual(1600);
  const alts = [...projects.flatMap(p => p.media.map(m => m.alt)), ...(bySlug('steal-a-sprout').thumbnails?.files ?? []).map(t => t.alt)];
  for (const alt of alts) expect(alt.split(' ').length, alt).toBeGreaterThanOrEqual(5);
});

test('Office Mayhem shows his three signed-off test-build shots, each captioned with its date', () => {
  const media = bySlug('office-mayhem').media;
  expect(media.map(m => m.file)).toEqual(['office-mayhem-01.jpg', 'office-mayhem-02.jpg', 'office-mayhem-03.jpg']);
  for (const m of media) expect(m.caption, m.file).toBe('Final test build, 24 Oct 2026');
});

/** A PDF literal string with its backslash escapes decoded (PDF 32000-1, 7.3.4.2): pypdf writes ':' as \072. */
function pdfLiteral(s: string): string {
  const named: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' };
  return s.replace(/\\([0-7]{1,3}|[nrtbf()\\]|\r?\n)/g,
    (_, e: string) => /^[0-7]/.test(e) ? String.fromCharCode(parseInt(e, 8) & 0xff) : named[e] ?? '');
}

test('the resume links to his email and this site, and to nothing else', () => {
  const pdf = readFileSync('public/resume/Michael-Romero-Resume.pdf').toString('latin1');
  const uris = [...pdf.matchAll(/\/URI\s*\(((?:[^()\\]|\\[\s\S])*)\)/g)].map(m => pdfLiteral(m[1]));
  expect(uris).toEqual([`mailto:${inputs.email}`, 'https://trahguy.github.io/']);
  expect(inputs.email).toBe('maykelromero95@gmail.com');
});

test('the resume keeps its accessibility tags: a structure tree, Marked true and its language', () => {
  const pdf = readFileSync('public/resume/Michael-Romero-Resume.pdf').toString('latin1');
  const at = pdf.search(/\/Type\s*\/Catalog/);
  expect(at).toBeGreaterThanOrEqual(0);
  const catalog = pdf.slice(pdf.lastIndexOf(' obj', at), pdf.indexOf('endobj', at));
  expect(catalog).toMatch(/\/StructTreeRoot\s+\d+\s+\d+\s+R/);
  expect(catalog).toMatch(/\/MarkInfo\s*<<[^>]*\/Marked\s+true/);
  const lang = catalog.match(/\/Lang\s*\(((?:[^()\\]|\\[\s\S])*)\)/);
  expect(lang && pdfLiteral(lang[1])).toBe('en-US');
});

test('pictures that share a row on a wide screen have the same shape, within 2%', async () => {
  for (const p of projects) {
    // The grid's rule: with an odd count the first picture spans the card, and the rest pair up in order.
    for (let i = p.media.length % 2; i + 1 < p.media.length; i += 2) {
      const [a, b] = await Promise.all([p.media[i], p.media[i + 1]].map(m => dims(`src/assets/cards/${p.slug}/${m.file}`)));
      const [ra, rb] = [a[0] / a[1], b[0] / b[1]];
      expect(Math.abs(ra - rb) / Math.max(ra, rb), `${p.slug}: ${p.media[i].file} beside ${p.media[i + 1].file}`).toBeLessThan(0.02);
    }
  }
});
