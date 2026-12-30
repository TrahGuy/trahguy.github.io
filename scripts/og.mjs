// Draw the link-preview images: the home's is its own opening, the others are in the game look, each picture framed in
// ink on the sky.
//   node scripts/og.mjs   (after npm run build; then build again, so dist/ gets the new pictures)
// Rewrites the home's preview, one per level page and one per bonus level, the same way every time: 1200 × 630 JPEG,
// sRGB, no metadata (sharp writes none unless asked to). The home's is photographed from the built page in Chrome, in the
// page's own Segoe UI: run this on Windows, which has it. Three older home previews stay served, because links shared
// before still show them: home.jpg (until 22 Dec 2026), michael-romero-video-producer.jpg (until tier 5) and
// kaya-pala-street.jpg (until tier 6). home.jpg's source sits in src/og-source/, outside src/assets, so the site's image
// glob never serves it; each level uses its project's first still; each bonus level's shows four of its clips' frames
// (src/og-source/<level>/) as 9:16 pictures in a row.
import { Launcher } from 'chrome-launcher';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { headline, picture } from '../src/content/growth.ts';
import { startPreview } from './preview.mjs';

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

// The home's preview: the number and Mercy's door, as the page itself shows them, so the two can't differ. What a picture
// can't use is left out (the menu, the buttons, the show's name, half of the last line), and the words are larger, because a chat shows it small.
const preview = await startPreview(4323);
const chrome = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || Launcher.getInstallations()[0], headless: true });
try {
  const page = await chrome.newPage();
  await page.setViewport({ width: W, height: H });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);   // the letters hang still
  await page.goto(`${preview.base}/`, { waitUntil: 'load' });
  const shown = await page.$eval('.opening .number', e => e.textContent.trim());
  if (shown !== headline) throw new Error(`og: the built page still shows ${shown}, not ${headline}; run npm run build first`);
  await page.$eval('.opening .proof', e => { e.textContent = e.textContent.split(', on ')[0]; });
  await page.addStyleTag({ content: `.bar,.says,.go,.counts span{display:none!important} .opening{--u:.8px} .opening h1{font-size:39px} .role{font-size:17px}
    .number{margin-top:34px} .counts{margin-top:20px;font-size:45px} .proof{font-size:32px}` });
  await sharp(await page.screenshot({ type: 'png' })).toColourspace('srgb')
    .jpeg({ quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(`public${picture}`);
  console.log(`og: public${picture} from the built home page`);
} finally {
  await chrome.close();
  preview.stop();
}

for (const [out, source] of Object.entries(PREVIEWS)) {
  const picture = await sharp(source).resize({ ...PICTURE, fit: 'cover' }).ensureAlpha()
    .composite([{ input: corners, blend: 'dest-in' }]).png().toBuffer();
  await sharp(sky)
    .composite([{ input: frame }, { input: picture, left: left + BORDER, top: top + BORDER }])
    .toColourspace('srgb').jpeg({ quality: 85, mozjpeg: true }).toFile(out);
  console.log(`og: ${out} from ${source}`);
}

// A bonus level's preview: four of its clips' frames as 9:16 pictures in a row, each framed like the others.
const master = (level, slug) => `src/og-source/${level}/${slug}.png`;
const ROWS = {
  // Lamplight Pixels: its four Shorts, in the bonus level's order.
  'public/og/lamplight-pixels.jpg':
    ['the-pool', 'one-log', 'greenhouse', 'ice-cream-truck'].map(slug => master('lamplight-pixels', slug)),
  // Claude Code Videos: one frame per kind of work, the four on its menu strip (scripts/shorts.mjs).
  'public/og/ai-videos.jpg': [master('ai-videos', 'blip-freeze-dance'), master('ai-videos', 'blip-penguin-impostor'),
    master('lamplight-pixels', 'the-pool'), master('ai-videos', 'stage-street')],
};
const TALL = { width: 225, height: 400 }, GAP = 32;   // each picture inside its frame: 9:16
const TALL_FRAME = { width: TALL.width + 2 * BORDER, height: TALL.height + 2 * BORDER };
const tallTop = Math.round((H - TALL_FRAME.height - LIP) / 2);
const tallBox = (x, y) =>
  `<rect x="${x}" y="${y}" width="${TALL_FRAME.width}" height="${TALL_FRAME.height}" rx="${RADIUS}" fill="${INK}"/>`;
const tallCorners = svg(TALL.width, TALL.height, `<rect width="${TALL.width}" height="${TALL.height}" rx="${RADIUS - BORDER}"/>`);

for (const [out, masters] of Object.entries(ROWS)) {
  const tallLefts = masters.map((_, i) =>
    (W - masters.length * TALL_FRAME.width - (masters.length - 1) * GAP) / 2 + i * (TALL_FRAME.width + GAP));
  const tallFrames = svg(W, H, tallLefts.map(x => tallBox(x, tallTop + LIP)).join('') + tallLefts.map(x => tallBox(x, tallTop)).join(''));
  const tallPictures = [];
  for (const [i, file] of masters.entries()) {
    const input = await sharp(file).resize(TALL).ensureAlpha()
      .composite([{ input: tallCorners, blend: 'dest-in' }]).png().toBuffer();
    tallPictures.push({ input, left: tallLefts[i] + BORDER, top: tallTop + BORDER });
  }
  await sharp(sky)
    .composite([{ input: tallFrames }, ...tallPictures])
    .toColourspace('srgb').jpeg({ quality: 85, mozjpeg: true }).toFile(out);
  console.log(`og: ${out} from ${masters.length} frames in src/og-source/`);
}
