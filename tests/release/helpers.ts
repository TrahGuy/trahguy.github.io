import { execFileSync } from 'node:child_process';
import { globSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { parse, type HTMLElement } from 'node-html-parser';
import { projects, type Project } from '../../src/content/projects';

export const SITE = 'https://trahguy.github.io';

/** The project with this slug; throws when there is none, so a typo fails loudly. */
export function bySlug(slug: string): Project {
  const project = projects.find(p => p.slug === slug);
  if (!project) throw new Error(`no project with slug ${slug}`);
  return project;
}

export const read = (file: string): string => readFileSync(file, 'utf8');

/** Collapse runs of whitespace to one space and trim. */
export const normalize = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** Every built page, as dist/... paths with forward slashes. */
export function distHtmlFiles(): string[] {
  return globSync('dist/**/*.html').map(f => f.replaceAll('\\', '/')).sort();
}

export function loadPage(urlPath: string): HTMLElement {
  const file = resolveDist(urlPath);
  if (!file) throw new Error(`no built page for ${urlPath}`);
  return parse(read(file));
}

/**
 * True when this repo-relative file exists with exactly this case. Each part is matched against readdirSync, because
 * GitHub's Linux build is case-sensitive and existsSync on Windows is not.
 */
export function existsExactCase(path: string): boolean {
  let at = '';
  for (const part of path.split('/')) {   // every part, the first one included
    let entries: string[];
    try {
      entries = readdirSync(at || '.');
    } catch {
      return false;
    }
    if (!entries.includes(part)) return false;
    at = at ? `${at}/${part}` : part;
  }
  return statSync(at).isFile();
}

/** The paths that aren't on disk under exactly that name: missing, or spelled with a different case. */
export function notOnDiskAsNamed(paths: string[]): string[] {
  return paths.filter(p => !existsExactCase(p));
}

/** The files a commit would take: the tracked ones, plus untracked ones git doesn't ignore. */
export function committableFiles(): string[] {
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' })
    .split('\0').filter(Boolean).sort();
}

type MetadataSort = { refused: string[]; images: string[]; videos: string[]; audio: string[]; fonts: string[] };

/**
 * What the metadata guard does with each file, by its extension in any case: refuse the formats the site never serves
 * (phone and camera originals, and raw sound renders), read pictures with sharp, probe MP4s and sound files with
 * ffprobe, and match fonts against their sources. Everything else is left alone.
 */
export function sortForMetadata(paths: string[]): MetadataSort {
  const sorted: MetadataSort = { refused: [], images: [], videos: [], audio: [], fonts: [] };
  for (const p of paths) {
    const ext = /\.([^./]+)$/.exec(p)?.[1].toLowerCase() ?? '';
    if (['heic', 'heif', 'dng', 'tif', 'tiff', 'mov', 'wav', 'aif', 'aiff'].includes(ext)) sorted.refused.push(p);
    else if (['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'].includes(ext)) sorted.images.push(p);
    else if (ext === 'mp4') sorted.videos.push(p);
    else if (['mp3', 'ogg', 'oga', 'opus', 'm4a', 'aac', 'flac'].includes(ext)) sorted.audio.push(p);
    else if (['ttf', 'otf', 'woff', 'woff2'].includes(ext)) sorted.fonts.push(p);
  }
  return sorted;
}

/** The two game fonts as Roblox ships them (its content/fonts folder), by file name, Luckiest Guy first. */
export const FONT_SHA256: Record<string, string> = {
  'LuckiestGuy-Regular.ttf': '27642d3c0ef4bb18602b9b525df500d60f0c2c83b47f50512dd3aa48de0ea1a4',
  'FredokaOne-Regular.ttf': '08a0193637baffaa1d9926085fe2a2716c1ce06136b74a9627e61663649c0f37',
};

/** Every url(...) target in some CSS, in order, with its quotes and spaces stripped; data: URIs are left out. */
export function cssUrls(css: string): string[] {
  return [...css.matchAll(/\burl\(\s*(['"]?)(.*?)\1\s*\)/g)].map(m => m[2]).filter(u => !/^data:/i.test(u));
}

/** The relative paths a built script imports statically (`import … from "./x.js"`, `import "./x.js"`), not import(). */
export function jsImports(js: string): string[] {
  return [...js.matchAll(/\bimport\s*(?:[\w$*{},\s]+?\s*from\s*)?(['"])(\.\.?\/[^'"]+)\1/g)].map(m => m[2]);
}

type Tags = Record<string, string>;
/**
 * The tag names in ffprobe's JSON beyond the encoder and handler names and the defaults every MP4 has: its file-type
 * brands and a stream's language. Anything else (a date, a place, a device) is metadata about how it was made.
 */
export function unexpectedTags(probe: { format?: { tags?: Tags }; streams?: { tags?: Tags }[] }): string[] {
  const allowed = new Set(['encoder', 'handler_name', 'major_brand', 'minor_version', 'compatible_brands', 'language']);
  return [probe.format?.tags ?? {}, ...(probe.streams ?? []).map(st => st.tags ?? {})]
    .flatMap(tags => Object.keys(tags))
    .filter(name => !allowed.has(name));
}

/** True for a URL on this site: a root-relative path or an absolute URL on the site's own address. */
function isInternal(url: string): boolean {
  return (url.startsWith('/') && !url.startsWith('//')) || url === SITE || url.startsWith(`${SITE}/`);
}

/** href, src, poster, every srcset candidate, og:image, og:url and twitter:image, kept only when they point at this site. */
export function internalUrls(doc: HTMLElement): string[] {
  const urls: string[] = [];
  for (const attr of ['href', 'src', 'poster'])
    for (const el of doc.querySelectorAll(`[${attr}]`)) urls.push(el.getAttribute(attr) ?? '');
  for (const el of doc.querySelectorAll('[srcset]'))
    for (const candidate of (el.getAttribute('srcset') ?? '').split(','))
      urls.push(candidate.trim().split(/\s+/)[0]);
  for (const prop of ['og:image', 'og:url'])
    for (const el of doc.querySelectorAll(`meta[property="${prop}"]`)) urls.push(el.getAttribute('content') ?? '');
  for (const el of doc.querySelectorAll('meta[name="twitter:image"]')) urls.push(el.getAttribute('content') ?? '');
  return urls.filter(isInternal);
}

/**
 * Every URL in any attribute that points at Roblox: roblox.com, any of its subdomains, or a ro.blox.com share link.
 * Absolute and protocol-relative URLs are read from every attribute (href, src, each srcset candidate, a meta refresh's
 * content, ...), in any letter case.
 */
export function robloxUrls(doc: HTMLElement): string[] {
  const found: string[] = [];
  for (const el of doc.querySelectorAll('*'))
    for (const value of Object.values(el.attributes))
      for (const [url, host] of value.matchAll(/(?:https?:)?\/\/(?:[^/?#\s"'<>,@]*@)?([^/?#\s"'<>,:@]+)[^\s"'<>,]*/gi)) {
        const name = host.toLowerCase().replace(/\.$/, '');
        if (/(^|\.)roblox\.com$/.test(name) || name === 'ro.blox.com') found.push(url);
      }
  return found;
}

/**
 * The dist/ file a site URL serves, or null. Each path part is matched against readdirSync with exact case,
 * because GitHub Pages is case-sensitive and existsSync on Windows is not.
 */
export function resolveDist(url: string): string | null {
  let path = url.startsWith(SITE) ? url.slice(SITE.length) : url;
  path = path.split('#')[0].split('?')[0] || '/';
  if (!path.startsWith('/')) return null;
  if (path.endsWith('/')) path += 'index.html';
  let at = 'dist';
  for (const part of decodeURIComponent(path).split('/').filter(Boolean)) {
    let entries: string[];
    try {
      entries = readdirSync(at);
    } catch {
      return null;
    }
    if (!entries.includes(part)) return null;
    at = `${at}/${part}`;
  }
  return statSync(at).isFile() ? at : null;
}

/** Every built stylesheet plus every inline <style>. */
export function allCss(): string {
  const files = globSync('dist/**/*.css').map(f => read(f));
  const inline = distHtmlFiles().flatMap(f => parse(read(f)).querySelectorAll('style').map(s => s.text));
  return [...files, ...inline].join('\n');
}
