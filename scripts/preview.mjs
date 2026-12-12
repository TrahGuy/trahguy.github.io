// Serve the built site with `astro preview`, for Lighthouse (port 4321) and the browser checks (port 4322).
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { assertPortFree } from './port.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(url, ms) {
  const until = Date.now() + ms;
  for (;;) {
    try { if ((await fetch(url)).ok) return; } catch {}
    if (Date.now() > until) throw new Error(`${url} did not answer within ${ms} ms`);
    await sleep(250);
  }
}

/**
 * Starts `astro preview` on the port and resolves once it answers. Refuses a port that's already taken, so a caller
 * never measures a server it didn't start. stop() ends the server this call started.
 * @param {number} port
 * @returns {Promise<{ base: string, stop(): void }>}
 */
export async function startPreview(port) {
  await assertPortFree(port);
  // Astro's CLI is wherever its package.json says (bin/astro.mjs in Astro 7, not astro.js).
  const astroBin = JSON.parse(readFileSync('node_modules/astro/package.json', 'utf8')).bin.astro;
  const child = spawn(process.execPath, [`node_modules/astro/${astroBin}`, 'preview', '--port', String(port)], {
    stdio: 'ignore', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
  const base = `http://localhost:${port}`;
  try {
    await waitFor(`${base}/`, 20_000);
  } catch (e) {
    child.kill();
    throw e;
  }
  return { base, stop: () => child.kill() };
}
