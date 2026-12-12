// Make the bonus level's posters and the menu's bonus strip from its four signed-off frames, the same way every time.
//   node scripts/shorts.mjs
// Reads the masters, src/og-source/lamplight-pixels/<slug>.png (1080 × 1920, never served), and writes:
// - public/shorts/<slug>.webp, each clip's poster: its master at exactly half size, 540 × 960, with each 2 × 2 block of
//   pixels averaged into one (as the clips are scaled), so every art pixel stays whole. The WebP quality starts at 80
//   and steps down by 5 until the file is 60,000 B or less; it stops at 50 rather than ship a blurred poster.
// - src/assets/cards/lamplight-pixels/strip.png, the bonus tile's picture: the four in order, side by side, each framed
//   in ink like the link previews (scripts/og.mjs), on a transparent background.
// sharp writes no metadata unless asked to.
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

const SLUGS = ['the-pool', 'one-log', 'greenhouse', 'ice-cream-truck'];   // the bonus level's order
const master = slug => `src/og-source/lamplight-pixels/${slug}.png`;
const POSTER_BYTES = 60_000;
const INK = '#1f1147', BORDER = 14, RADIUS = 28, LIP = 16;   // the link previews' frame, as in scripts/og.mjs
const TALL = { width: 342, height: 608 }, GAP = 32;          // each strip picture inside its frame: 9:16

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

for (const slug of SLUGS) {
  const out = `public/shorts/${slug}.webp`, { data, raw } = await half(master(slug));
  let quality = 80;
  for (;;) {
    await sharp(data, { raw }).webp({ quality }).toFile(out);
    if (statSync(out).size <= POSTER_BYTES) break;
    if (quality <= 50) throw new Error(`${out} is still over ${POSTER_BYTES} B at quality ${quality}`);
    quality -= 5;
  }
  console.log(`poster: ${out}, quality ${quality}, ${statSync(out).size} B`);
}

const FRAME = { width: TALL.width + 2 * BORDER, height: TALL.height + 2 * BORDER };
const W = SLUGS.length * FRAME.width + (SLUGS.length - 1) * GAP, H = FRAME.height + LIP;
const lefts = SLUGS.map((_, i) => i * (FRAME.width + GAP));
const svg = (width, height, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);
const inkBox = (x, y) => `<rect x="${x}" y="${y}" width="${FRAME.width}" height="${FRAME.height}" rx="${RADIUS}" fill="${INK}"/>`;
const frames = svg(W, H, lefts.map(x => inkBox(x, LIP)).join('') + lefts.map(x => inkBox(x, 0)).join(''));   // lips first
const corners = svg(TALL.width, TALL.height, `<rect width="${TALL.width}" height="${TALL.height}" rx="${RADIUS - BORDER}"/>`);
const pictures = [];
for (const [i, slug] of SLUGS.entries()) {
  const input = await sharp(master(slug)).resize(TALL).ensureAlpha()
    .composite([{ input: corners, blend: 'dest-in' }]).png().toBuffer();
  pictures.push({ input, left: lefts[i] + BORDER, top: BORDER });
}
mkdirSync('src/assets/cards/lamplight-pixels', { recursive: true });
const strip = 'src/assets/cards/lamplight-pixels/strip.png';
await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: frames }, ...pictures]).png().toFile(strip);
console.log(`strip: ${strip}, ${W} × ${H}, ${statSync(strip).size} B`);
