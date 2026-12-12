// The menu's three levels: one per project, in the projects' order, each with its own page.
import { bonus } from './bonus';
import { projects, type Project } from './projects';

export interface Level {
  n: 1 | 2 | 3;
  page: 'steal-a-sprout' | 'happy-duck-arcade' | 'office-mayhem-update';   // the address part
  path: string;          // `/game-development/${page}/`
  tileTitle: string;
  tileLine: string;      // ends with the project's own dates
  description: string;   // the page's meta description: the write-up's opening words
  project: Project;
}

const level = (n: Level['n'], page: Level['page'], tileTitle: string, tileLine: string, description: string): Level =>
  ({ n, page, path: `/game-development/${page}/`, tileTitle, tileLine, description, project: projects[n - 1] });

export const levels: Level[] = [
  level(1, 'steal-a-sprout', 'Steal a Sprout', 'Built end to end · Oct 2026',
    'Steal a Sprout is a steal-and-hatch Roblox game I built end to end.'),
  level(2, 'happy-duck-arcade', 'Happy Duck Arcade', '49 minigames · Nov to Dec 2026',
    'Happy Duck Arcade is a Roblox arcade hub I built from November to December 2026.'),
  level(3, 'office-mayhem-update', 'Office Mayhem update', "My part of a live game's update · Oct to Nov 2026",
    '+1 Yeet the Computer is a live Roblox game with real players. Office Mayhem was an update for it, live since 28 Oct 2026.'),
];

/** The level after this one, or null after the last. */
export function nextLevel(level: Level): Level | null {
  return levels[level.n] ?? null;   // levels[n] is level n + 1
}

/** Where NEXT LEVEL goes from this level: the next level's page, or the bonus level after the last. */
export function nextPath(level: Level): string {
  return nextLevel(level)?.path ?? bonus.path;
}
