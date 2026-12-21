import { asClip, bonus, clipName as shortName, lengthLabel as bonusLengthLabel } from '../../src/content/bonus';
import { clipName, lengthLabel, type Clip } from '../../src/content/clip';

test('lengths read as m:ss', () => {
  expect([5, 11, 76].map(lengthLabel)).toEqual(['0:05', '0:11', '1:16']);
});

test('a clip is named by its name and its length', () => {
  const lastSlice: Clip = { slug: 'blip-last-slice', title: 'The Last Slice', name: 'The Last Slice', seconds: 12 };
  expect(clipName(lastSlice)).toBe('The Last Slice (0:12)');
});

test('a name loses one final period before its length, so each Short keeps the label its own page gives it', () => {
  const truck: Clip = { slug: 'ice-cream-truck', title: 'T.', name: 'The ice cream truck plays its song at sunset.', seconds: 12 };
  expect(clipName(truck)).toBe('The ice cream truck plays its song at sunset (0:12)');
  expect(clipName({ ...truck, name: 'Wait..' })).toBe('Wait. (0:12)');
  expect(bonus.shorts.map(s => clipName(asClip(s)))).toEqual(bonus.shorts.map(shortName));
});

test("the Lamplight Pixels page reads lengths with this same function, not a copy of its own", () => {
  expect(bonusLengthLabel).toBe(lengthLabel);
});
