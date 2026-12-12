import { image } from '../../src/lib/images';

test('image() names the file it could not find', () => {
  expect(() => image('about/no-such-photo.jpg')).toThrow('src/assets/about/no-such-photo.jpg');
});
