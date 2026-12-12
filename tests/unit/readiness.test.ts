import { isSocialReady, missingInputs, readyPlatforms } from '../../src/lib/readiness';
import { projects } from '../../src/content/projects';
import type { Inputs } from '../../src/content/inputs';
import type { Growth, Platform, Post, Shot } from '../../src/content/social';

const full: Inputs = {
  email: 'me@example.com',
  oljProfileUrl: 'https://www.onlinejobs.ph/jobseekers/info/1',
  monthlyRate: 'US$600',
  overlap: { start: '22:00', end: '02:00' },
  photo: 'photo.jpg',
  confirmsChangeNotes: true,
};

const shot: Shot = { src: '/social/growth.webp', width: 900, height: 600, alt: 'Follower graph for the channel' };
const growth: Growth = { metric: 'Followers', from: '120', to: '1,450', start: '2026-06-01', end: '2026-12-01', shot };
const post: Post = {
  url: 'https://www.youtube.com/watch?v=example', thumb: shot, metric: 'Engaged views', value: '3,200',
  start: '2026-11-01', end: '2026-11-30',
};
const tiktokNoGrowth: Platform = {
  name: 'TikTok', channelName: 'tiktok-example', channelUrl: 'https://www.tiktok.com/@example', about: 'Short clips',
  growth: null, posts: [post],
};
const youtubeFull: Platform = {
  name: 'YouTube', channelName: 'youtube-example', channelUrl: 'https://www.youtube.com/@example', about: 'Game videos',
  growth, posts: [post],
};
const facebookNoPosts: Platform = {
  name: 'Facebook', channelName: 'facebook-example', channelUrl: 'https://www.facebook.com/example', about: 'A page',
  growth, posts: [],
};

describe('missingInputs', () => {
  test('nothing is missing once every input is in: the gate asks for no Play links (12-12: "dont add links")', () => {
    expect(missingInputs(full)).toEqual([]);
  });
  test('names the null inputs in declaration order', () => {
    expect(missingInputs({ ...full, email: null, photo: null })).toEqual(['email', 'photo']);
    const none: Inputs = {
      email: null, oljProfileUrl: null, monthlyRate: null, overlap: null, photo: null, confirmsChangeNotes: null,
    };
    expect(missingInputs(none))
      .toEqual(['email', 'oljProfileUrl', 'monthlyRate', 'overlap', 'photo', 'confirmsChangeNotes']);
  });
  test('an unanswered change-notes claim is missing; a "no" is an answer', () => {
    expect(missingInputs({ ...full, confirmsChangeNotes: null })).toEqual(['confirmsChangeNotes']);
    expect(missingInputs({ ...full, confirmsChangeNotes: false })).toEqual([]);
  });
});

describe('social readiness', () => {
  test('a platform is ready only with growth and at least one post, and order is kept', () => {
    expect(readyPlatforms([tiktokNoGrowth, youtubeFull, facebookNoPosts])).toEqual([youtubeFull]);
  });
  test('the page is ready once one platform is', () => {
    expect(isSocialReady([])).toBe(false);
    expect(isSocialReady([tiktokNoGrowth, facebookNoPosts])).toBe(false);
    expect(isSocialReady([tiktokNoGrowth, youtubeFull])).toBe(true);
  });
});

describe('project data', () => {
  test('cards come in the design order, under the Office Mayhem title', () => {
    expect(projects.map(p => p.slug)).toEqual(['steal-a-sprout', 'happy-duck-arcade', 'office-mayhem']);
    expect(projects[2].title).toBe('What I built for the Office Mayhem update');
  });
});
