import type { ImageMetadata } from 'astro';

// Every image under src/assets, keyed by its path from the project root.
const files = import.meta.glob<ImageMetadata>('/src/assets/**/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });

/** Widths for a srcset up to w. Never ask for a width above the file's own: Astro would not enlarge it, and the
    srcset would overstate it. */
export const widthsFor = (w: number) => [...[480, 960, 1440].filter(x => x < w), w];

/** The image at src/assets/<relPath>, ready for <Picture>. Throws when there's no such file. */
export function image(relPath: string): ImageMetadata {
  const found = files[`/src/assets/${relPath}`];
  if (!found) throw new Error(`image: no file at src/assets/${relPath}`);
  return found;
}
