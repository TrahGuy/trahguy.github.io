// Draw the link-preview images in the game look: each picture framed in ink on the sky.
//   node scripts/og.mjs
// Rewrites public/og/home.jpg, one preview per level page and the bonus level's, the same way every time: 1200 × 630
// JPEG, sRGB, no text, no metadata (sharp writes none unless asked to). The home picture's source sits in
// src/og-source/, outside src/assets, so the site's image glob never serves it; each level uses its project's first
// still; the bonus level's shows its four Shorts' frames (src/og-source/lamplight-pixels/) as 9:16 pictures in a row.
import sharp from 'sharp';

const W = 1200, H = 630;
const INK = '#1f1147';
const BORDER = 14, RADIUS = 28, LIP = 16;    // the frame's ink border, its outer corner radius, and the ink lip below it
const FRAME = { width: 940, height: 541 };   // border included, so the picture inside is 912 × 513: 16:9
const PICTURE = { width: FRAME.width - 2 * BORDER, height: FRAME.height - 2 * BORDER };
const left = (W - FRAME.width) / 2, top = Math.round((H - FRAME.height - LIP) / 2);

const PREVIEWS = {
  'public/og/home.jpg': 'src/og-source/home.jpg',
  'public/og/steal-a-sprout.jpg': 'src/assets/cards/steal-a-sprout/steal-a-sprout-01.jpg',
  'public/og/happy-duck-arcade.jpg': 'src/assets/cards/happy-duck-arcade/happy-duck-arcade-02.jpg',
  'public/og/office-mayhem-update.jpg': 'src/assets/cards/office-mayhem/office-mayhem-01.jpg',
};

const svg = (width, height, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);

// The title screen's sky, starting from the top left corner: #86dcff, through #2f86ff, to #3b2fc0.
const sky = svg(W, H, `<defs><radialGradient id="sky" cx="0" cy="0" r="1.25"><stop offset="0" stop-color="#86dcff"/>`
  + `<stop offset=".44" stop-color="#2f86ff"/><stop offset="1" stop-color="#3b2fc0"/></radialGradient></defs>`
  + `<rect width="${W}" height="${H}" fill="url(#sky)"/>`);
const inkBox = y => `<rect x="${left}" y="${y}" width="${FRAME.width}" height="${FRAME.height}" rx="${RADIUS}" fill="${INK}"/>`;
const frame = svg(W, H, inkBox(top + LIP) + inkBox(top));   // the lip, then the frame drawn over it
const corners = svg(PICTURE.width, PICTURE.height,
  `<rect width="${PICTURE.width}" height="${PICTURE.height}" rx="${RADIUS - BORDER}"/>`);

for (const [out, source] of Object.entries(PREVIEWS)) {
  const picture = await sharp(source).resize({ ...PICTURE, fit: 'cover' }).ensureAlpha()
    .composite([{ input: corners, blend: 'dest-in' }]).png().toBuffer();
  await sharp(sky)
    .composite([{ input: frame }, { input: picture, left: left + BORDER, top: top + BORDER }])
    .toColourspace('srgb').jpeg({ quality: 85, mozjpeg: true }).toFile(out);
  console.log(`og: ${out} from ${source}`);
}

// The bonus level's preview: its four Shorts' frames as 9:16 pictures in a row, each framed like the others.
const SHORTS = ['the-pool', 'one-log', 'greenhouse', 'ice-cream-truck'];   // the bonus level's order
const TALL = { width: 225, height: 400 }, GAP = 32;                         // each picture inside its frame: 9:16
const TALL_FRAME = { width: TALL.width + 2 * BORDER, height: TALL.height + 2 * BORDER };
const tallTop = Math.round((H - TALL_FRAME.height - LIP) / 2);
const tallLefts = SHORTS.map((_, i) =>
  (W - SHORTS.length * TALL_FRAME.width - (SHORTS.length - 1) * GAP) / 2 + i * (TALL_FRAME.width + GAP));
const tallBox = (x, y) =>
  `<rect x="${x}" y="${y}" width="${TALL_FRAME.width}" height="${TALL_FRAME.height}" rx="${RADIUS}" fill="${INK}"/>`;
const tallFrames = svg(W, H, tallLefts.map(x => tallBox(x, tallTop + LIP)).join('') + tallLefts.map(x => tallBox(x, tallTop)).join(''));
const tallCorners = svg(TALL.width, TALL.height, `<rect width="${TALL.width}" height="${TALL.height}" rx="${RADIUS - BORDER}"/>`);
const tallPictures = [];
for (const [i, slug] of SHORTS.entries()) {
  const input = await sharp(`src/og-source/lamplight-pixels/${slug}.png`).resize(TALL).ensureAlpha()
    .composite([{ input: tallCorners, blend: 'dest-in' }]).png().toBuffer();
  tallPictures.push({ input, left: tallLefts[i] + BORDER, top: tallTop + BORDER });
}
await sharp(sky)
  .composite([{ input: tallFrames }, ...tallPictures])
  .toColourspace('srgb').jpeg({ quality: 85, mozjpeg: true }).toFile('public/og/lamplight-pixels.jpg');
console.log('og: public/og/lamplight-pixels.jpg from src/og-source/lamplight-pixels/');
