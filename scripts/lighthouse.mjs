// Lighthouse on every built page, mobile defaults, in one headless Chrome on a throwaway profile.
//   npm run lh   (after npm run build)
// Fails unless LCP <= 2500 ms, CLS <= 0.1, TBT <= 200 ms and accessibility scores 1. Reports go to .lighthouse/.
//
// Every page is measured in one headless Chrome, warmed first by a discarded run on home; each run still starts with
// Lighthouse's own cache and storage reset, as a first visit does. In a freshly launched Chrome, home sometimes carries
// one long main-thread task that Lighthouse can't attribute: the same build read a TBT of 535 to 823 ms for a quarter
// of an hour, then 43 to 105 ms, while inside that quarter of an hour a Chrome that had loaded the page once read 23 to
// 41 ms (December 2026). A warmed Chrome measures the page rather than the machine's moment.
import { spawnSync } from 'node:child_process';
import { globSync, mkdirSync, readFileSync } from 'node:fs';
import { launch } from 'chrome-launcher';
import { startPreview } from './preview.mjs';

const PORT = 4321;
const LIMITS = { lcp: 2500, cls: 0.1, tbt: 200 };

const pages = globSync('dist/**/index.html').map(f => f.replaceAll('\\', '/')).sort()
  .map(f => '/' + f.replace(/^dist\//, '').replace(/index\.html$/, ''));
if (pages.length === 0) {
  console.error('lighthouse: no built pages; run npm run build first');
  process.exit(2);
}

// Measure only the preview this script starts: startPreview refuses a port another server holds.
let preview;
try {
  preview = await startPreview(PORT);
} catch (e) {
  console.error(`lighthouse: ${e.message}`);
  process.exit(2);
}

mkdirSync('.lighthouse', { recursive: true });
const rows = [];
let failed = false;
let chrome;
try {
  chrome = await launch({ chromeFlags: ['--headless=new'] });
  /** One Lighthouse run on a page, in the shared Chrome; its report, read back from disk. */
  const lighthouse = (page, out) => {
    const run = spawnSync(process.execPath, ['node_modules/lighthouse/cli/index.js', `${preview.base}${page}`,
      '--only-categories=performance,accessibility', '--output=json', '--output=html', `--output-path=${out}`,
      `--port=${chrome.port}`, '--no-enable-error-reporting', '--quiet'], { stdio: 'inherit', timeout: 240_000 });
    if (run.status !== 0) throw new Error(`lighthouse failed on ${page} (exit ${run.status ?? run.signal})`);
    return JSON.parse(readFileSync(`${out}.report.json`, 'utf8'));
  };
  lighthouse('/', '.lighthouse/warm-up');   // discarded: it only warms the browser
  for (const page of pages) {
    const name = page === '/' ? 'home' : page.replaceAll('/', '');
    const report = lighthouse(page, `.lighthouse/${name}`);
    const lcp = report.audits['largest-contentful-paint'].numericValue;
    const cls = report.audits['cumulative-layout-shift'].numericValue;
    const tbt = report.audits['total-blocking-time'].numericValue;
    const a11y = report.categories.accessibility.score;
    const perf = report.categories.performance.score;
    const ok = lcp <= LIMITS.lcp && cls <= LIMITS.cls && tbt <= LIMITS.tbt && a11y === 1;
    if (!ok) failed = true;
    rows.push({ page, 'LCP ms': Math.round(lcp), CLS: Number(cls.toFixed(3)), 'TBT ms': Math.round(tbt),
      accessibility: a11y, performance: perf, result: ok ? 'pass' : 'FAIL' });
  }
} finally {
  await chrome?.kill();
  preview.stop();
}
console.table(rows);
if (failed) {
  console.error(`lighthouse: a page missed a limit (LCP <= ${LIMITS.lcp} ms, CLS <= ${LIMITS.cls}, TBT <= ${LIMITS.tbt} ms, accessibility 1)`);
  process.exit(1);
}
