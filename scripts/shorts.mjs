// Make both bonus levels' posters and menu strips from their signed-off frames, the same way every time.
//   node scripts/shorts.mjs
// Reads the masters, src/og-source/<level>/<slug>.png (1080 × 1920, never served), and writes:
// - public/shorts/<slug>.webp, each clip's poster, 540 × 960. The WebP quality starts at 80 and steps down by 5 until
//   the file fits its level's cap; it stops at 50 rather than ship a blurred poster.
//   Lamplight Pixels (60,000 B): the master at exactly half size, with each 2 × 2 block of pixels averaged into one
//   (as its clips are scaled), so every art pixel stays whole.
//   Claude Code Videos (36,000 B, since its page shows eight posters): the master resized to 540 × 960.
// - src/assets/cards/<level>/strip.png, each bonus tile's picture: its four frames in order, side by side, each framed
//   in ink like the link previews (scripts/og.mjs), on a transparent background.
// sharp writes no metadata unless asked to.
import { mkdirSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import sharp from 'sharp';

const master = (level, slug) => `src/og-source/${level}/${slug}.png`;
const LEVELS = [
  {
    level: 'lamplight-pixels',
    slugs: ['the-pool', 'one-log', 'greenhouse', 'ice-cream-truck'],   // the bonus level's order
    posterBytes: 60_000,
    pixelArt: true,
    strip: ['the-pool', 'one-log', 'greenhouse', 'ice-cream-truck'].map(slug => master('lamplight-pixels', slug)),
  },
  {
    level: 'ai-videos',
    slugs: ['blip-freeze-dance', 'blip-last-slice', 'blip-penguin-impostor', 'blip-on-my-way', 'stage-street', 'stage-opening'],
    posterBytes: 36_000,
    pixelArt: false,
    // One frame per kind of work, as signed off; The Pool's is the first level's own master.
    strip: [master('ai-videos', 'blip-freeze-dance'), master('ai-videos', 'blip-penguin-impostor'),
      master('lamplight-pixels', 'the-pool'), master('ai-videos', 'stage-street')],
  },
];
const INK = '#1f1147', BORDER = 14, RADIUS = 28, LIP = 16;   // the link previews' frame, as in scripts/og.mjs
const TALL = { width: 342, height: 608 }, GAP = 32;          // each strip picture inside its frame: 9:16
const POSTER = { width: 540, height: 960 };

/** The master at exactly half size, as raw pixels: each 2 × 2 block averaged into one. */
async function half(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info, w = width / 2, h = height / 2, row = width * channels;
  const out = Buffer.alloc(w * h * channels);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < channels; c++) {
    const i = 2 * y * row + 2 * x * channels + c;
    out[(y * w + x) * channels + c] = (data[i] + data[i + channels] + data[i + row] + data[i + row + channels] + 2) >> 2;
  }
  return { data: out, raw: { width: w, height: h, channels } };
}

/** A master's poster pixels, ready for the WebP encoder: averaged in whole blocks for pixel art, resized otherwise. */
async function posterPixels(file, pixelArt) {
  if (!pixelArt) return () => sharp(file).removeAlpha().resize(POSTER);
  const { data, raw } = await half(file);
  return () => sharp(data, { raw });
}

const FRAME = { width: TALL.width + 2 * BORDER, height: TALL.height + 2 * BORDER };
const svg = (width, height, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);
const inkBox = (x, y) => `<rect x="${x}" y="${y}" width="${FRAME.width}" height="${FRAME.height}" rx="${RADIUS}" fill="${INK}"/>`;
const corners = svg(TALL.width, TALL.height, `<rect width="${TALL.width}" height="${TALL.height}" rx="${RADIUS - BORDER}"/>`);

for (const { level, slugs, posterBytes, pixelArt, strip: masters } of LEVELS) {
  for (const slug of slugs) {
    const out = `public/shorts/${slug}.webp`, pixels = await posterPixels(master(level, slug), pixelArt);
    let quality = 80;
    for (;;) {
      await pixels().webp({ quality }).toFile(out);
      if (statSync(out).size <= posterBytes) break;
      if (quality <= 50) throw new Error(`${out} is still over ${posterBytes} B at quality ${quality}`);
      quality -= 5;
    }
    console.log(`poster: ${out}, quality ${quality}, ${statSync(out).size} B`);
  }

  const W = masters.length * FRAME.width + (masters.length - 1) * GAP, H = FRAME.height + LIP;
  const lefts = masters.map((_, i) => i * (FRAME.width + GAP));
  const frames = svg(W, H, lefts.map(x => inkBox(x, LIP)).join('') + lefts.map(x => inkBox(x, 0)).join(''));   // lips first
  const pictures = [];
  for (const [i, file] of masters.entries()) {
    const input = await sharp(file).resize(TALL).ensureAlpha()
      .composite([{ input: corners, blend: 'dest-in' }]).png().toBuffer();
    pictures.push({ input, left: lefts[i] + BORDER, top: BORDER });
  }
  const strip = `src/assets/cards/${level}/strip.png`;
  mkdirSync(dirname(strip), { recursive: true });
  await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: frames }, ...pictures]).png().toFile(strip);
  console.log(`strip: ${strip}, ${W} × ${H}, ${statSync(strip).size} B`);
}
