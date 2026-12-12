import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import RateHours from '../../src/components/RateHours.astro';

test('RateHours shows each line only when its input is set', async () => {
  const c = await AstroContainer.create();
  const html = await c.renderToString(RateHours, { props: { monthlyRate: 'US$600', overlap: { start: '22:00', end: '02:00' } } });
  expect(html).toContain('Full-time monthly rate: US$600');
  expect(html).toContain('Hours: flexible, with a fixed daily overlap of 10pm–2am PHT (9am–1pm US Eastern from November to mid-March, 10am–2pm the rest of the year).');

  const rateOnly = await c.renderToString(RateHours, { props: { monthlyRate: 'US$600', overlap: null } });
  expect(rateOnly).toContain('Full-time monthly rate: US$600');
  expect(rateOnly).not.toContain('Hours:');

  const empty = await c.renderToString(RateHours, { props: { monthlyRate: null, overlap: null } });
  expect(empty).not.toMatch(/monthly rate/i);
  expect(empty).not.toContain('Hours:');
  expect(empty).toContain('id="rate-hours"');   // the section itself always renders
});
