// Draw the link-preview images in the game look: each picture framed in ink on the sky.
//   node scripts/og.mjs
// Rewrites public/og/home.jpg and one preview per level page, the same way every time: 1200 × 630 JPEG, sRGB, no
// text, no metadata (sharp writes none unless asked to). The home picture's source sits in src/og-source/, outside
// src/assets, so the site's image glob never serves it; each level uses its project's first still.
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
