export interface Shot { src: string; width: number; height: number; alt: string }   // src under /social/
export interface Growth { metric: string; from: string; to: string; start: string; end: string; shot: Shot }
export interface Post { url: string; thumb: Shot; metric: string; value: string; start: string; end: string }
export interface Platform {
  name: 'TikTok' | 'YouTube' | 'Facebook' | 'Instagram';
  channelName: string;
  channelUrl: string;
  about: string;
  growth: Growth | null;
  posts: Post[];
}

// Empty until his dated screenshots arrive; the Social media page stays unbuilt until one platform is ready.
export const platforms: Platform[] = [];

// Empty until he confirms which tasks he does.
export const tasks: string[] = [];
