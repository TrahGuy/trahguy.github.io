// Re-encode an image with no metadata (EXIF, GPS, XMP, IPTC), keeping it upright.
//   node scripts/strip-image.mjs <in> <out> [--max-width N] [--blur x,y,w,h ...]
// The out file's extension picks the format. sharp writes no metadata unless it is asked to.
// --blur (repeatable) blurs a box, in pixels of the upright original, before any resizing: use it over every name
// that must not be readable, such as commenters in a screenshot.
import { extname } from 'node:path';
import sharp from 'sharp';

const FORMATS = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.webp': 'webp', '.avif': 'avif' };

function fail(message) {
  console.error(`strip-image: ${message}`);
  process.exit(2);
}

const positional = [];
const boxes = [];
let maxWidth;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--max-width') {
    maxWidth = Number(args[++i]);
    if (!Number.isInteger(maxWidth) || maxWidth < 1) fail(`--max-width needs a whole number of pixels, not "${args[i]}"`);
  } else if (args[i] === '--blur') {
    const spec = args[++i] ?? '';
    const box = spec.split(',').map(s => (/^\d+$/.test(s.trim()) ? Number(s) : NaN));
    if (box.length !== 4 || box.some(n => !Number.isInteger(n)) || box[2] < 1 || box[3] < 1)
      fail(`--blur needs x,y,w,h in whole pixels, with w and h at least 1, not "${spec}"`);
    boxes.push(box);
  } else {
    positional.push(args[i]);
  }
}
if (positional.length !== 2) fail('usage: node scripts/strip-image.mjs <in> <out> [--max-width N] [--blur x,y,w,h ...]');

const [input, output] = positional;
const format = FORMATS[extname(output).toLowerCase()];
if (!format) fail(`no image format for the out file ${output}`);

// rotate() with no angle applies the EXIF orientation, so a phone photo stays upright once its EXIF is gone.
let image = sharp(input).rotate();

if (boxes.length > 0) {
  // Blur on the upright, full-size pixels, then start a fresh pipeline: sharp would otherwise resize before compositing,
  // and the boxes would land in the wrong place.
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  const raw = { raw: { width: info.width, height: info.height, channels: info.channels } };
  const patches = [];
  for (const [left, top, width, height] of boxes) {
    if (left + width > info.width || top + height > info.height)
      fail(`--blur box ${left},${top},${width},${height} runs off the ${info.width}x${info.height} image`);
    // Strong enough that text the height of the box can't be read: the blur radius grows with the box.
    const sigma = Math.max(8, Math.round(Math.min(width, height) / 3));
    patches.push({ input: await sharp(data, raw).extract({ left, top, width, height }).blur(sigma).png().toBuffer(), left, top });
  }
  image = sharp(await sharp(data, raw).composite(patches).png().toBuffer());
}

if (maxWidth) image = image.resize({ width: maxWidth, withoutEnlargement: true });
image = format === 'png' ? image.png() : image.toFormat(format, { quality: 90 });
await image.toFile(output);
