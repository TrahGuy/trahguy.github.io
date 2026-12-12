// Every external URL in the built site, once each and sorted: the list for the phone check before publishing.
//   npm run links   (after npm run build)
import { globSync, readFileSync } from 'node:fs';
import { parse } from 'node-html-parser';

const SITE = 'https://trahguy.github.io';
const urls = new Set();
for (const file of globSync('dist/**/*.html')) {
  const doc = parse(readFileSync(file, 'utf8'));
  for (const attr of ['href', 'src', 'poster'])
    for (const el of doc.querySelectorAll(`[${attr}]`)) urls.add(el.getAttribute(attr));
  for (const el of doc.querySelectorAll('[srcset]'))
    for (const candidate of el.getAttribute('srcset').split(',')) urls.add(candidate.trim().split(/\s+/)[0]);
}
// mailto: links count: the phone check taps them too. The site's own absolute URLs (canonical, og:url) do not.
const external = [...urls].filter(u => u && /^(https?:|mailto:|\/\/)/i.test(u) && u !== SITE && !u.startsWith(`${SITE}/`));
for (const u of external.sort()) console.log(u);
