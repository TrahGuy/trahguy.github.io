import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

// Scratch files live in node_modules/.cache (never committed) and are overwritten on every run.
const dir = 'node_modules/.cache/strip-image-test';
const phone = `${dir}/phone.jpg`;

const strip = (...args: string[]) =>
  spawnSync(process.execPath, ['scripts/strip-image.mjs', ...args], { encoding: 'utf8' });

beforeAll(async () => {
  mkdirSync(dir, { recursive: true });
  // A 40x20 "phone photo" stored sideways: EXIF orientation 6 means "turn 90 degrees clockwise to view",
  // with a camera make, a GPS position and an XMP creator, like a real phone file.
  await sharp({ create: { width: 40, height: 20, channels: 3, background: '#2BB3A6' } })
    .jpeg()
    .withExif({
      IFD0: { Make: 'TestPhone', Model: 'Fixture' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '14/1 35/1 0/1' },
    })
    .withMetadata({ orientation: 6 })
    .withXmp('<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
      + '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator>Fixture</dc:creator>'
      + '</rdf:Description></rdf:RDF></x:xmpmeta>')
    .toFile(phone);
});

test('the fixture really carries orientation, EXIF and XMP', async () => {
  const m = await sharp(phone).metadata();
  expect([m.orientation, m.exif !== undefined, m.xmp !== undefined]).toEqual([6, true, true]);
});

test('strips EXIF, GPS and XMP, and keeps the photo upright', async () => {
  const r = strip(phone, `${dir}/out.jpg`);
  expect(r.status, r.stderr).toBe(0);
  const m = await sharp(`${dir}/out.jpg`).metadata();
  expect([m.exif, m.xmp, m.iptc, m.orientation]).toEqual([undefined, undefined, undefined, undefined]);
  expect([m.width, m.height]).toEqual([20, 40]);
});

test('--max-width shrinks a wide image and never enlarges one', async () => {
  expect(strip(phone, `${dir}/small.jpg`, '--max-width', '10').status).toBe(0);
  expect(strip(phone, `${dir}/same.jpg`, '--max-width', '100').status).toBe(0);
  const small = await sharp(`${dir}/small.jpg`).metadata();
  const same = await sharp(`${dir}/same.jpg`).metadata();
  expect([small.width, small.height, same.width, same.height]).toEqual([10, 20, 20, 40]);
});

test('writes the format its out file names', async () => {
  expect(strip(phone, `${dir}/out.webp`).status).toBe(0);
  expect(strip(phone, `${dir}/out.png`).status).toBe(0);
  expect((await sharp(`${dir}/out.webp`).metadata()).format).toBe('webp');
  expect((await sharp(`${dir}/out.png`).metadata()).format).toBe('png');
});

test('refuses an out file it cannot name a format for', () => {
  const r = strip(phone, `${dir}/out.gif`);
  expect(r.status).not.toBe(0);
  expect(r.stderr).toMatch(/out\.gif/);
});

// --blur: a 200x100 fixture of 8-pixel black and white stripes. A blurred box turns an even grey, while every pixel
// outside the boxes keeps its exact stripe value.
const stripes = `${dir}/stripes.png`;
const stripeAt = (x: number) => (Math.floor(x / 8) % 2 ? 255 : 0);

beforeAll(async () => {
  const raw = Buffer.alloc(200 * 100 * 3);
  for (let y = 0; y < 100; y++) for (let x = 0; x < 200; x++) raw.fill(stripeAt(x), (y * 200 + x) * 3, (y * 200 + x) * 3 + 3);
  await sharp(raw, { raw: { width: 200, height: 100, channels: 3 } }).png().toFile(stripes);
});

/** The red channel of a decoded image, read as px(x, y). */
async function pixels(file: string) {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, px: (x: number, y: number) => data[(y * info.width + x) * info.channels] };
}
/** The largest step between side-by-side pixels in a box: small once the stripes are blurred away. */
function largestStep(px: (x: number, y: number) => number, x0: number, y0: number, w: number, h: number) {
  let max = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w - 1; x++) max = Math.max(max, Math.abs(px(x, y) - px(x + 1, y)));
  return max;
}

test('--blur blurs every box it is given and leaves every other pixel exactly as it was', async () => {
  const r = strip(stripes, `${dir}/blurred.png`, '--blur', '10,10,60,40', '--blur', '120,30,50,50');
  expect(r.status, r.stderr).toBe(0);
  const { px } = await pixels(`${dir}/blurred.png`);
  expect(largestStep(px, 20, 20, 40, 20)).toBeLessThan(40);     // inside the first box
  expect(largestStep(px, 130, 40, 30, 30)).toBeLessThan(40);    // inside the second box
  for (const [x, y] of [[5, 5], [100, 50], [80, 5], [190, 95], [119, 60], [170, 30]]) expect(px(x, y), `${x},${y}`).toBe(stripeAt(x));
});

test('--blur boxes are measured on the original, before --max-width shrinks it', async () => {
  // On the original this box spans x 150-189. Read on the shrunk, 100-wide image it would run off the edge.
  const r = strip(stripes, `${dir}/blurred-small.png`, '--blur', '150,10,40,40', '--max-width', '100');
  expect(r.status, r.stderr).toBe(0);
  const { width, px } = await pixels(`${dir}/blurred-small.png`);
  expect(width).toBe(100);
  expect(largestStep(px, 78, 8, 14, 10)).toBeLessThan(40);      // the box, at half size: x 75-94, y 5-24
  expect(largestStep(px, 10, 8, 40, 10)).toBeGreaterThan(150);  // stripes left of it are still sharp
});

test('--blur refuses a box that runs off the image instead of blurring part of it', () => {
  const r = strip(stripes, `${dir}/never.png`, '--blur', '190,90,20,20');
  expect(r.status).toBe(2);
  expect(r.stderr).toMatch(/190,90,20,20 runs off/);
});

test('--blur refuses a box that is not four whole numbers', () => {
  for (const bad of ['1,2,3', '1,2,3,x', '-1,0,5,5', '0,0,0,5']) {
    const r = strip(stripes, `${dir}/never.png`, '--blur', bad);
    expect(r.status, bad).toBe(2);
    expect(r.stderr, bad).toContain(`"${bad}"`);
  }
});
